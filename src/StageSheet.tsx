import { useEffect, useLayoutEffect, useRef, useState, type Dispatch, type RefObject, type SetStateAction } from 'react';
import { DEFAULT_NAME, type Song } from './rules';

type Props = {
  name: string;
  songs: Song[];
  /** On a phone the sheet covers the list. On a computer it is always beside it. */
  isOpen: boolean;
  onClose: () => void;
  /** Also when the back button of the browser closes it. */
  onClosed: () => void;
};

/** `size` goes from 0, the smallest letters, to 1, the largest. `breaks` are the songs that start a page. */
type Fit = { size: number; breaks: number[] };

const SONGS_PER_PAGE = 20;
const SIZES = 16;
/** From here up the sheet is beside the list. The same width as in the styles. */
const BESIDE = '(min-width: 900px)';

export function StageSheet({ name, songs, isOpen, onClose, onClosed }: Props) {
  const model = useRef<HTMLElement>(null);
  const cover = useRef<HTMLElement>(null);
  const back = useRef<HTMLButtonElement>(null);
  const print = useRef<HTMLButtonElement>(null);
  const { size, breaks } = useFit(model, name, songs);

  useEffect(() => {
    if (!isOpen) return;
    cover.current?.scrollTo(0, 0);
    back.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    // The phone was turned or the window grew: nothing is covered any more, and there is no button to go back.
    const beside = matchMedia(BESIDE);
    const printButton = print.current;
    const onBeside = () => {
      if (beside.matches) onClose();
    };
    onBeside();
    document.addEventListener('keydown', onKey);
    beside.addEventListener('change', onBeside);
    return () => {
      document.removeEventListener('keydown', onKey);
      beside.removeEventListener('change', onBeside);
      if (beside.matches) printButton?.focus();
      else onClosed();
    };
  }, [isOpen, onClose, onClosed]);

  return (
    <aside ref={cover} className="sheet" aria-label="Folha de palco" data-open={isOpen || undefined} style={{ '--digits': String(songs.length).length }}>
      <div className="sheet-bar">
        <button ref={back} type="button" className="button back" onClick={onClose}>
          Voltar
        </button>
        <button ref={print} type="button" className="button main" disabled={songs.length === 0} onClick={() => window.print()}>
          Imprimir
        </button>
      </div>
      {breaks.map((start, index) => (
        <section key={start} className="paper" aria-label={`Página ${index + 1} de ${breaks.length}`} style={{ '--fit': size }}>
          <Page name={name} songs={songs} from={start} to={breaks[index + 1] ?? songs.length} number={breaks.length > 1 ? `${index + 1} de ${breaks.length}` : undefined} />
        </section>
      ))}
      {/* As wide as the real paper, to find out how much fits. */}
      <section ref={model} className="paper model" aria-hidden="true">
        <Page name={name} songs={songs} from={0} to={songs.length} number="1 de 2" />
      </section>
    </aside>
  );
}

type PageProps = { name: string; songs: Song[]; from: number; to: number; number: string | undefined };

function Page({ name, songs, from, to, number }: PageProps) {
  // The name that the app gives says nothing to the band.
  const title = name.trim() === DEFAULT_NAME ? '' : name.trim();
  return (
    <div>
      {(title || number) && (
        <header data-named={title !== '' || undefined}>
          {title && <h2>{title}</h2>}
          {number && <span>{number}</span>}
        </header>
      )}
      <ol>
        {songs.slice(from, to).map((song, index) => (
          <li key={song.id}>
            <b>{from + index + 1}</b>
            <span>
              {song.name}
              {song.note && <small> {song.note}</small>}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** The largest letters that keep the first 20 songs on one page. What does not fit even with the smallest goes to more pages. */
function useFit(model: RefObject<HTMLElement | null>, name: string, songs: Song[]) {
  const [fit, setFit] = useState<Fit>({ size: 1, breaks: [0] });
  const measured = useRef<{ name: string; songs: Song[] }>(undefined);
  // The text has to be on the page to be measured. This second render comes before anything is painted.
  useLayoutEffect(() => {
    const last = measured.current;
    // Most renders, as when a new song is being typed, change nothing on the sheet.
    if (last?.name === name && last.songs.length === songs.length && songs.every((song, index) => song === last.songs[index])) return;
    measured.current = { name, songs };
    measure(model.current, setFit);
  }, [model, name, songs]);
  useEffect(() => {
    // A font that arrives changes the size of the text.
    const onLoad = () => measure(model.current, setFit);
    document.fonts.addEventListener('loadingdone', onLoad);
    return () => document.fonts.removeEventListener('loadingdone', onLoad);
  }, [model]);
  return fit;
}

function measure(model: HTMLElement | null, setFit: Dispatch<SetStateAction<Fit>>) {
  // While it prints, the model has no size.
  if (!model?.offsetWidth) return;
  const found = findFit(model);
  setFit((old) => (old.size === found.size && old.breaks.join() === found.breaks.join() ? old : found));
}

function findFit(paper: HTMLElement): Fit {
  const rows = [...paper.querySelectorAll('li')];
  const page = paper.firstElementChild!;
  const { paddingTop, paddingBottom } = getComputedStyle(page);
  const top = page.getBoundingClientRect().top + parseFloat(paddingTop);
  const room = parseFloat(getComputedStyle(paper).minHeight) - parseFloat(paddingTop) - parseFloat(paddingBottom);
  // Song 21 goes to a page of its own.
  const last = rows.slice(0, SONGS_PER_PAGE).at(-1);
  if (!last) return { size: 1, breaks: [0] };
  const fits = (step: number) => {
    paper.style.setProperty('--fit', String(step / SIZES));
    return last.getBoundingClientRect().bottom - top <= room;
  };
  const largest = () => {
    let low = 0;
    let high = SIZES;
    while (low < high) {
      const middle = Math.ceil((low + high) / 2);
      if (fits(middle)) low = middle;
      else high = middle - 1;
    }
    return low;
  };

  // A page alone has no number, and then a setlist with no name has nothing above the songs.
  paper.dataset.alone = '';
  const alone = largest();
  if (rows.length <= SONGS_PER_PAGE && fits(alone)) return { size: alone / SIZES, breaks: [0] };

  delete paper.dataset.alone;
  const size = largest() / SIZES;
  paper.style.setProperty('--fit', String(size));
  const heading = rows[0]!.getBoundingClientRect().top - top;
  const breaks = [0];
  rows.forEach((row, index) => {
    const start = breaks.at(-1)!;
    const height = heading + row.getBoundingClientRect().bottom - rows[start]!.getBoundingClientRect().top;
    if (index > start && (index - start === SONGS_PER_PAGE || height > room)) breaks.push(index);
  });
  return { size, breaks };
}

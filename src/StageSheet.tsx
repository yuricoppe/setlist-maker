import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import type { Song } from './rules';

type Props = {
  name: string;
  songs: Song[];
  /** On a phone the sheet covers the list. On a computer it is always beside it. */
  isOpen: boolean;
  onClose: () => void;
};

/** `size` goes from 0, the smallest letters, to 1, the largest. `breaks` are the songs that start a page. */
type Fit = { size: number; breaks: number[] };

const SONGS_PER_PAGE = 20;
const SIZES = 16;

export function StageSheet({ name, songs, isOpen, onClose }: Props) {
  const model = useRef<HTMLElement>(null);
  const back = useRef<HTMLButtonElement>(null);
  const { size, breaks } = useFit(model);

  useEffect(() => {
    if (!isOpen) return;
    back.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  return (
    <aside className="sheet" aria-label="Folha de palco" data-open={isOpen || undefined}>
      <div className="sheet-bar">
        <button ref={back} type="button" className="button back" onClick={onClose}>
          Voltar
        </button>
        <button type="button" className="button main" disabled={songs.length === 0} onClick={() => window.print()}>
          Imprimir
        </button>
      </div>
      {breaks.map((start, index) => (
        <section key={start} className="paper" aria-label={`Página ${index + 1} de ${breaks.length}`} style={{ '--fit': size }}>
          <Page name={name} songs={songs} from={start} to={breaks[index + 1] ?? songs.length} />
        </section>
      ))}
      {/* As wide as the real paper, to find out how much fits. */}
      <section ref={model} className="paper model" aria-hidden="true">
        <Page name={name} songs={songs} from={0} to={songs.length} />
      </section>
    </aside>
  );
}

function Page({ name, songs, from, to }: { name: string; songs: Song[]; from: number; to: number }) {
  return (
    <div>
      <h2>{name}</h2>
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
function useFit(model: RefObject<HTMLElement | null>) {
  const [fit, setFit] = useState<Fit>({ size: 1, breaks: [0] });
  const measure = useRef(() => {
    // While it prints, the model has no size.
    if (!model.current?.offsetWidth) return;
    const found = findFit(model.current);
    setFit((old) => (old.size === found.size && old.breaks.join() === found.breaks.join() ? old : found));
  });
  // The text has to be on the page to be measured, and this second render comes before anything is painted.
  useLayoutEffect(() => measure.current());
  useEffect(() => {
    // A font that arrives changes the size of the text.
    const onLoad = () => measure.current();
    document.fonts.addEventListener('loadingdone', onLoad);
    return () => document.fonts.removeEventListener('loadingdone', onLoad);
  }, []);
  return fit;
}

const heightOf = (from: Element, to: Element) => to.getBoundingClientRect().bottom - from.getBoundingClientRect().top;

function findFit(paper: HTMLElement): Fit {
  const title = paper.querySelector('h2')!;
  const rows = [...paper.querySelectorAll('li')];
  const { paddingTop, paddingBottom } = getComputedStyle(title.parentElement!);
  const room = parseFloat(getComputedStyle(paper).minHeight) - parseFloat(paddingTop) - parseFloat(paddingBottom);
  // Song 21 goes to a page of its own and changes nothing on the first.
  const last = rows.slice(0, SONGS_PER_PAGE).at(-1) ?? title;
  const fits = (step: number) => {
    paper.style.setProperty('--fit', String(step / SIZES));
    return heightOf(title, last) <= room;
  };
  let fitting = 0;
  for (let step = SIZES / 2; step >= 1; step /= 2) if (fits(fitting + step)) fitting += step;
  // The halves add up to one less than the largest.
  if (fitting === SIZES - 1 && fits(SIZES)) fitting = SIZES;
  const size = fitting / SIZES;
  paper.style.setProperty('--fit', String(size));

  const [first] = rows;
  if (!first) return { size, breaks: [0] };
  const heading = first.getBoundingClientRect().top - title.getBoundingClientRect().top;
  const breaks = [0];
  rows.forEach((row, index) => {
    const start = breaks.at(-1)!;
    const isFull = index - start === SONGS_PER_PAGE || heading + heightOf(rows[start]!, row) > room;
    if (index > start && isFull) breaks.push(index);
  });
  return { size, breaks };
}

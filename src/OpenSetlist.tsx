import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { AddSong } from './AddSong';
import { DEFAULT_NAME, formatDuration, minutesOf, schedule, totalDuration, verdict, type Setlist } from './rules';
import { NumberSetting } from './NumberSetting';
import { SongRow } from './SongRow';
import { newId } from './storage';
import { VerdictIcon } from './VerdictIcon';

type Props = { setlist: Setlist; onChange: (update: (setlist: Setlist) => Setlist) => void; isSaved: boolean };

/** A second tap within this time belongs to the first one. */
const DOUBLE_TAP = 500;

export function OpenSetlist({ setlist, onChange, isSaved }: Props) {
  const { name, songs, interval, showTime } = setlist;
  const isEmpty = songs.length === 0;
  const [isAdding, setIsAdding] = useState(isEmpty);
  const [said, setSaid] = useState('');
  const adder = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const lastAdded = useRef(-Infinity);
  const total = totalDuration(songs, interval);
  const result = verdict(total, showTime);
  const rows = schedule(songs, interval, showTime);
  const showMinutes = showTime === undefined ? undefined : minutesOf(showTime);
  /** Announced even when it repeats the last text. */
  const say = (text: string) => setSaid((last) => (last === text ? `${text}\u00a0` : text));
  const firstOver = rows.find((row) => row.isOver);

  /** Applies a change and then brings the fields, at the end of the list, back into view. */
  const keepAdderInView = (change: () => void) => {
    flushSync(change);
    adder.current?.scrollIntoView({ block: 'end' });
  };
  const isSecondTap = () => performance.now() - lastAdded.current < DOUBLE_TAP;
  const add = (song: { name: string; duration?: number }) => {
    lastAdded.current = performance.now();
    keepAdderInView(() => onChange((old) => ({ ...old, songs: [...old.songs, { ...song, id: newId() }] })));
    say(`${song.name} adicionada, posição ${songs.length + 1} de ${songs.length + 1}`);
  };
  const toggleFields = () => {
    // The new song pushes this button under the finger.
    if (isSecondTap()) return;
    keepAdderInView(() => setIsAdding(!isAdding));
  };
  const close = () => {
    setIsAdding(false);
    toggle.current?.focus();
  };

  return (
    <div className="app">
      <div className="layout">
        <header className="top">
          <h1 className="hidden-text">Setlist Maker</h1>
          <input
            className="setlist-name"
            aria-label="Nome da setlist"
            autoComplete="off"
            value={name}
            onChange={(event) => onChange((old) => ({ ...old, name: event.target.value }))}
            onFocus={(event) => name === DEFAULT_NAME && event.target.select()}
            onBlur={() => name.trim() === '' && onChange((old) => ({ ...old, name: DEFAULT_NAME }))}
          />
          {/* data-live-announcer keeps React Aria from hiding it while a popover is open. */}
          <output className="result" aria-label="Resultado do tempo" data-live-announcer="true">
            {result && (
              <span className={`verdict ${result.kind}`} style={{ '--length': result.text.length }}>
                <VerdictIcon kind={result.kind} />
                <span>{result.text}</span>
              </span>
            )}
          </output>
          <div className="facts">
            <span>
              {minutesOf(total.seconds)} min{showMinutes !== undefined && ' de'}
            </span>
            <NumberSetting
              label="Tempo do show"
              unit="minutos"
              text={showMinutes === undefined ? 'Quanto tempo vocês têm de show?' : `${showMinutes} min`}
              name={showMinutes === undefined ? undefined : `${showMinutes} min, Tempo do show`}
              value={showMinutes}
              min={1}
              optional
              error="Não entendi esse tempo. Para 55 minutos, digite 55."
              onChange={(minutes) => onChange((old) => ({ ...old, showTime: minutes === undefined ? undefined : minutes * 60 }))}
              onError={say}
            />
            {total.missing > 0 && (
              <span>
                + {total.missing} {total.missing === 1 ? 'música' : 'músicas'} sem duração
              </span>
            )}
            <NumberSetting
              label="Intervalo"
              unit="segundos"
              text={`Intervalo ${formatDuration(interval)}`}
              value={interval}
              min={0}
              error="Não entendi esse intervalo. Para 30 segundos, digite 30."
              onChange={(seconds) => seconds !== undefined && onChange((old) => ({ ...old, interval: seconds }))}
              onError={say}
            />
          </div>
        </header>
        {!isSaved && (
          <p role="alert" className="warning">
            Suas mudanças não estão sendo salvas neste aparelho.
          </p>
        )}
        <main className="scroll">
          {isEmpty ? (
            <p className="empty">Sua setlist começa aqui. Digite a primeira música.</p>
          ) : (
            <ol className="songs" aria-label="Músicas">
              {rows.map((row) => (
                <SongRow key={row.song.id} row={row} interval={interval} endOfShow={row === firstOver ? showTime : undefined} />
              ))}
            </ol>
          )}
          <div ref={adder}>
            {(isAdding || isEmpty) && <AddSong onAdd={add} onError={say} isSecondTap={isSecondTap} onClose={isEmpty ? undefined : close} />}
            {!isEmpty && (
              <button ref={toggle} type="button" className="toggle" aria-expanded={isAdding} onClick={toggleFields}>
                {!isAdding && <span aria-hidden="true">+</span>}
                {isAdding ? 'Fechar' : 'Adicionar música'}
              </button>
            )}
          </div>
        </main>
        <output className="hidden-text" data-live-announcer="true">
          {said}
        </output>
      </div>
    </div>
  );
}

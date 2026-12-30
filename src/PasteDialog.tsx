import { useEffect, useId, useRef, useState } from 'react';
import { ModalDialog } from './ModalDialog';
import { countSongs, formatDuration, parseSetlistName, parseSongs, type Song } from './rules';

/** Longer than between two keys of a slow typist. */
const PAUSE = 1200;

type Props = {
  /** The text pasted into another field, if that is how the person got here. */
  pasted: string;
  /** `name` is the setlist's, when the text has it. */
  onAdd: (songs: Omit<Song, 'id'>[], name?: string) => void;
  onCancel: () => void;
  say: (text: string) => void;
};

/** The step between pasting a list and its songs entering the setlist. The text can be corrected here. */
export function PasteDialog({ pasted, onAdd, onCancel, say }: Props) {
  const [text, setText] = useState(pasted);
  /** The text after a paste or a pause. While the person types, "1." has no song yet, and that is no error. */
  const [settled, setSettled] = useState(pasted);
  const id = useId();
  const songs = parseSongs(text);
  const missing = songs.filter((song) => song.duration === undefined).length;
  const isWrong = settled === text && songs.length === 0 && text.trim() !== '';
  const count = countSongs(songs.length);
  const found = `${count} ${songs.length === 1 ? 'encontrada' : 'encontradas'}${missing > 0 ? `, ${missing} sem duração` : ''}`;
  const message = isWrong ? 'Não achei nenhuma música. Cole uma por linha.' : songs.length > 0 ? found : '';
  // A live region reads only what changes in it, not what it is born with.
  const sayOnOpen = useRef(() => say(message));
  useEffect(() => sayOnOpen.current(), []);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(text), PAUSE);
    return () => clearTimeout(timer);
  }, [text]);

  return (
    <ModalDialog title="Colar lista" isDismissable={false} onCancel={onCancel}>
      <form
        className="text-list"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          if (songs.length > 0) onAdd(songs, parseSetlistName(text));
        }}
      >
        <label className="field">
          Uma música por linha
          <textarea
            // With a list already pasted, the dialog takes the focus: a phone's keyboard would cover what was found.
            // oxlint-disable-next-line jsx-a11y/no-autofocus
            autoFocus={pasted === ''}
            value={text}
            autoComplete="off"
            aria-invalid={isWrong}
            aria-describedby={id}
            onChange={(event) => {
              setText(event.target.value);
              if ((event.nativeEvent as InputEvent).inputType === 'insertFromPaste') setSettled(event.target.value);
            }}
            onBlur={() => setSettled(text)}
          />
        </label>
        <div className="found">
          <output id={id} className={isWrong ? 'error' : undefined}>
            {message}
          </output>
          {songs.length > 0 && (
            // Focusable, so that the keyboard can scroll it.
            // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
            <ol aria-label="Músicas encontradas" tabIndex={0}>
              {songs.map((song, index) => (
                <li key={index}>
                  <span>
                    {song.name}
                    {song.note && <span className="note">{song.note}</span>}
                  </span>
                  {song.duration === undefined ? (
                    <span className="duration missing">sem duração</span>
                  ) : (
                    <span className="duration">{formatDuration(song.duration)}</span>
                  )}
                </li>
              ))}
            </ol>
          )}
        </div>
        <div className="buttons">
          <button className="button main" disabled={songs.length === 0}>
            Adicionar{songs.length > 0 && ` ${count}`}
          </button>
          <button type="button" className="button" onClick={onCancel}>
            Cancelar
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}

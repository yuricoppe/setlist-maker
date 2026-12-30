import { useId, useRef, useState, type ReactNode } from 'react';
import { formatDuration, isSongList, parseDuration, spellDuration } from './rules';

const NAME_ERROR = 'Digite o nome da música.';
const DURATION_ERROR = 'Não entendi essa duração. Para 3:45, digite 345.';

export type Draft = { name: string; duration: string };

type Options = {
  nameLabel: string;
  /** The text the fields start with. */
  initial?: Draft;
  onType?: (draft: Draft) => void;
  /** Several lines pasted into the name. Without it they become one line, as in any field. */
  onPasteList?: (text: string) => void;
  onError: (message: string) => void;
  /** Off where a message that comes with the tap on a button would move that button away. */
  checkOnBlur?: boolean;
};

type SongFields = {
  fields: ReactNode;
  /** The errors, or how the duration was read. */
  messages: ReactNode;
  hasName: boolean;
  /** What was typed, or null after showing what is wrong and going to it. */
  read: () => { name: string; duration?: number } | null;
  clear: () => void;
  focusName: () => void;
};

/** The name and the duration of a song, the same to add one and to edit one. */
export function useSongFields({ nameLabel, initial, onType, onPasteList, onError, checkOnBlur = true }: Options): SongFields {
  const [name, setName] = useState(initial?.name ?? '');
  const [duration, setDuration] = useState(initial?.duration ?? '');
  const [isNameWrong, setIsNameWrong] = useState(false);
  const [isDurationWrong, setIsDurationWrong] = useState(false);
  const nameInput = useRef<HTMLInputElement>(null);
  const durationInput = useRef<HTMLInputElement>(null);
  const id = useId();
  const seconds = parseDuration(duration);
  const hasName = name.trim() !== '';

  const read = () => {
    if (hasName && seconds !== null) return { name: name.trim(), duration: seconds };
    setIsNameWrong(!hasName);
    setIsDurationWrong(seconds === null);
    onError([!hasName && NAME_ERROR, seconds === null && DURATION_ERROR].filter(Boolean).join(' '));
    (hasName ? durationInput : nameInput).current?.focus();
    return null;
  };
  const clear = () => {
    setName('');
    setDuration('');
    onType?.({ name: '', duration: '' });
  };
  const focusName = () => nameInput.current?.focus();

  const fields = (
    <>
      <label className="field wide">
        {nameLabel}
        <input
          ref={nameInput}
          value={name}
          autoComplete="off"
          enterKeyHint="done"
          aria-invalid={isNameWrong}
          aria-describedby={`${id}-name`}
          onChange={(event) => {
            setName(event.target.value);
            setIsNameWrong(false);
            onType?.({ name: event.target.value, duration });
          }}
          onPaste={(event) => {
            const text = event.clipboardData.getData('text');
            if (!onPasteList || !isSongList(text)) return;
            event.preventDefault();
            onPasteList(text);
          }}
        />
      </label>
      <label className="field">
        Duração
        <input
          ref={durationInput}
          value={duration}
          autoComplete="off"
          inputMode="numeric"
          enterKeyHint="done"
          placeholder="3:45"
          aria-invalid={isDurationWrong}
          aria-describedby={`${id}-duration`}
          onChange={(event) => {
            setDuration(event.target.value);
            setIsDurationWrong(false);
            onType?.({ name, duration: event.target.value });
          }}
          onBlur={() => {
            if (seconds === null) setIsDurationWrong(checkOnBlur || isDurationWrong);
            else if (seconds !== undefined) setDuration(formatDuration(seconds));
          }}
        />
      </label>
    </>
  );
  const messages = (
    <div className="message">
      <p id={`${id}-name`} className="error">
        {isNameWrong && NAME_ERROR}
      </p>
      <p id={`${id}-duration`} className={isDurationWrong ? 'error' : undefined}>
        {isDurationWrong ? DURATION_ERROR : seconds ? spellDuration(seconds) : ''}
      </p>
    </div>
  );
  return { fields, messages, hasName, read, clear, focusName };
}

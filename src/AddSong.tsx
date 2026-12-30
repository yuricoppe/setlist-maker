import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { formatDuration, parseDuration, spellDuration } from './rules';

type Props = {
  onAdd: (song: { name: string; duration?: number }) => void;
  onError: (message: string) => void;
  /** Whether a tap now is the second of a double tap that already added a song. */
  isSecondTap: () => boolean;
  onClose?: () => void;
};

const NAME_ERROR = 'Digite o nome da música.';
const DURATION_ERROR = 'Não entendi essa duração. Para 3:45, digite 345.';

export function AddSong({ onAdd, onError, isSecondTap, onClose }: Props) {
  const [name, setName] = useState('');
  const [duration, setDuration] = useState('');
  const [isNameWrong, setIsNameWrong] = useState(false);
  const [isDurationWrong, setIsDurationWrong] = useState(false);
  const nameInput = useRef<HTMLInputElement>(null);
  const durationInput = useRef<HTMLInputElement>(null);
  const id = useId();
  const read = parseDuration(duration);

  useEffect(() => nameInput.current?.focus(), []);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const hasName = name.trim() !== '';
    if (!hasName && isSecondTap()) return;
    if (hasName && read !== null) {
      onAdd({ name: name.trim(), duration: read });
      setName('');
      setDuration('');
      nameInput.current?.focus();
      return;
    }
    setIsNameWrong(!hasName);
    setIsDurationWrong(read === null);
    onError([!hasName && NAME_ERROR, read === null && DURATION_ERROR].filter(Boolean).join(' '));
    (hasName ? durationInput : nameInput).current?.focus();
  };
  const closeOnEscape = (event: KeyboardEvent) => {
    if (event.key === 'Escape') onClose?.();
  };

  return (
    <form className="add" aria-label="Adicionar música" noValidate onSubmit={submit}>
      <label className="field wide">
        Música
        <input
          ref={nameInput}
          value={name}
          autoComplete="off"
          enterKeyHint="done"
          onKeyDown={closeOnEscape}
          aria-invalid={isNameWrong}
          aria-describedby={`${id}-name`}
          onChange={(event) => {
            setName(event.target.value);
            setIsNameWrong(false);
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
          onKeyDown={closeOnEscape}
          placeholder="3:45"
          aria-invalid={isDurationWrong}
          aria-describedby={`${id}-duration`}
          onChange={(event) => {
            setDuration(event.target.value);
            setIsDurationWrong(false);
          }}
          onBlur={() => {
            if (read === null) setIsDurationWrong(true);
            else if (read !== undefined) setDuration(formatDuration(read));
          }}
        />
      </label>
      <button className="button main" onKeyDown={closeOnEscape}>
        Adicionar
      </button>
      <div className="message">
        <p id={`${id}-name`} className="error">
          {isNameWrong && NAME_ERROR}
        </p>
        <p id={`${id}-duration`} className={isDurationWrong ? 'error' : undefined}>
          {isDurationWrong ? DURATION_ERROR : read ? spellDuration(read) : ''}
        </p>
      </div>
    </form>
  );
}

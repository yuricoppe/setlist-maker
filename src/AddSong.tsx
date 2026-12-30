import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { formatDuration, parseDuration, spellDuration } from './rules';

type Props = {
  onAdd: (song: { name: string; duration?: number }) => void;
  /** Whether a tap now is the second of a double tap that already added a song. */
  isSecondTap: () => boolean;
  onClose?: () => void;
};

const ERRORS = {
  name: 'Digite o nome da música.',
  duration: 'Não entendi essa duração. Para 3:45, digite 345.',
};

export function AddSong({ onAdd, isSecondTap, onClose }: Props) {
  const [name, setName] = useState('');
  const [duration, setDuration] = useState('');
  const [error, setError] = useState<keyof typeof ERRORS | null>(null);
  const nameInput = useRef<HTMLInputElement>(null);
  const durationInput = useRef<HTMLInputElement>(null);
  const messageId = useId();
  const read = parseDuration(duration);
  const message = error ? ERRORS[error] : read ? spellDuration(read) : '';

  useEffect(() => nameInput.current?.focus(), []);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (name.trim() === '') {
      if (isSecondTap()) return;
      setError('name');
      nameInput.current?.focus();
    } else if (read === null) {
      setError('duration');
      durationInput.current?.focus();
    } else {
      onAdd({ name: name.trim(), duration: read });
      setName('');
      setDuration('');
      setError(null);
      nameInput.current?.focus();
    }
  };

  const closeOnEscape = (event: KeyboardEvent) => {
    if (event.key === 'Escape') onClose?.();
  };

  return (
    <form
      className="add"
      aria-label="Adicionar música"
      noValidate
      onSubmit={submit}
    >
      <label className="field wide">
        Música
        <input
          ref={nameInput}
          value={name}
          autoComplete="off"
          enterKeyHint="next"
          onKeyDown={closeOnEscape}
          aria-invalid={error === 'name'}
          aria-describedby={error === 'name' ? messageId : undefined}
          onChange={(event) => {
            setName(event.target.value);
            if (error === 'name') setError(null);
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
          aria-invalid={error === 'duration'}
          aria-describedby={error === 'name' ? undefined : messageId}
          onChange={(event) => {
            setDuration(event.target.value);
            if (error === 'duration') setError(null);
          }}
          onBlur={() => {
            if (read === null) setError('duration');
            else if (read !== undefined) setDuration(formatDuration(read));
          }}
        />
      </label>
      <button className="button main" onKeyDown={closeOnEscape}>
        Adicionar
      </button>
      <p id={messageId} className={error ? 'message error' : 'message'}>
        {message}
      </p>
    </form>
  );
}

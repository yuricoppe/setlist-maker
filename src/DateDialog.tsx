import { useId, useRef, useState } from 'react';
import { ModalDialog } from './ModalDialog';

type Props = {
  setlist: string;
  date: string | undefined;
  onSave: (date: string | undefined) => void;
  onCancel: () => void;
  onError: (message: string) => void;
};

const HALF = 'Falta uma parte da data. Para ficar sem data, apague tudo.';
const SHORT_YEAR = 'Escreva o ano com quatro números, como 2027.';

export function DateDialog({ setlist, date, onSave, onCancel, onError }: Props) {
  const field = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');
  const id = useId();
  return (
    <ModalDialog title={`Data de ${setlist}`} onCancel={onCancel}>
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          const input = field.current!;
          // Half a date has no value either: only the browser knows that something was typed.
          // Some browsers read the year 27 as it is written.
          const found = !input.validity.valid ? HALF : input.value && input.value < '1900' ? SHORT_YEAR : '';
          if (!found) return onSave(input.value || undefined);
          setError(found);
          onError(found);
          input.focus();
        }}
      >
        <label className="field full">
          Data
          <input
            ref={field}
            type="date"
            max="9999-12-31"
            defaultValue={date}
            // The person opened this dialog for this field.
            // oxlint-disable-next-line jsx-a11y/no-autofocus
            autoFocus
            aria-invalid={error !== ''}
            aria-describedby={id}
            onInput={() => setError('')}
          />
        </label>
        <p id={id} className="message error">
          {error}
        </p>
        <div className="buttons">
          <button className="button main">Salvar</button>
          <button type="button" className="button" onClick={onCancel}>
            Cancelar
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}

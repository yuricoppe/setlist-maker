import { useId, useRef, useState } from 'react';
import { ModalDialog } from './ModalDialog';

type Props = {
  setlist: string;
  date: string | undefined;
  onSave: (date: string | undefined) => void;
  onCancel: () => void;
  onError: (message: string) => void;
};

const ERROR = 'Falta uma parte da data. Para ficar sem data, apague tudo.';

export function DateDialog({ setlist, date, onSave, onCancel, onError }: Props) {
  const field = useRef<HTMLInputElement>(null);
  const [isWrong, setIsWrong] = useState(false);
  const id = useId();
  return (
    <ModalDialog title={`Data de ${setlist}`} onCancel={onCancel}>
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          const input = field.current!;
          // Half a date has no value either: only the browser knows that something was typed.
          if (input.validity.valid) return onSave(input.value || undefined);
          setIsWrong(true);
          onError(ERROR);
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
            aria-invalid={isWrong}
            aria-describedby={id}
            onInput={() => setIsWrong(false)}
          />
        </label>
        <p id={id} className="message error">
          {isWrong && ERROR}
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

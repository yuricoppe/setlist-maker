import { useId } from 'react';
import { ModalDialog } from './ModalDialog';

/** For when the browser refuses to copy: the text, already selected, to copy by hand. */
export function CopyDialog({ text, onClose }: { text: string; onClose: () => void }) {
  const id = useId();
  return (
    <ModalDialog title="Copiar como texto" onCancel={onClose}>
      <div className="text-list">
        <p id={id}>O navegador não deixou copiar. O texto já está selecionado: é só copiar.</p>
        <label className="field">
          Setlist como texto
          <textarea
            // The person opened this dialog to copy from here.
            // oxlint-disable-next-line jsx-a11y/no-autofocus
            autoFocus
            readOnly
            value={text}
            aria-describedby={id}
            onFocus={(event) => event.target.select()}
          />
        </label>
        <div className="buttons">
          <button type="button" className="button" onClick={onClose}>
            Fechar
          </button>
        </div>
      </div>
    </ModalDialog>
  );
}

import { useId, useState } from 'react';
import { Dialog, Heading, Modal, ModalOverlay } from 'react-aria-components';
import { parseWholeNumber } from './rules';

type Props = {
  song: string;
  position: number;
  count: number;
  onMove: (position: number) => void;
  onCancel: () => void;
  onError: (message: string) => void;
};

export function MoveDialog({ song, position, count, onMove, onCancel, onError }: Props) {
  const [typed, setTyped] = useState(String(position));
  const [isWrong, setIsWrong] = useState(false);
  const id = useId();
  const error = `Escolha uma posição de 1 a ${count}.`;
  return (
    <ModalOverlay className="overlay" isOpen isDismissable onOpenChange={onCancel}>
      <Modal className="modal">
        <Dialog>
          <form
            className="dialog"
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              const chosen = parseWholeNumber(typed, 1);
              if (chosen && chosen <= count) return onMove(chosen);
              setIsWrong(true);
              onError(error);
              document.getElementById(id)?.focus();
            }}
          >
            <Heading slot="title">Mover {song}</Heading>
            <label className="field full">
              Posição, de 1 a {count}
              <input
                id={id}
                // The person opened this dialog to type here.
                // oxlint-disable-next-line jsx-a11y/no-autofocus
                autoFocus
                value={typed}
                inputMode="numeric"
                autoComplete="off"
                enterKeyHint="done"
                aria-invalid={isWrong}
                aria-describedby={`${id}-message`}
                onFocus={(event) => event.target.select()}
                onChange={(event) => {
                  setTyped(event.target.value);
                  setIsWrong(false);
                }}
              />
            </label>
            <p id={`${id}-message`} className="message error">
              {isWrong && error}
            </p>
            <div className="buttons">
              <button className="button main">Mover</button>
              <button type="button" className="button" onClick={onCancel}>
                Cancelar
              </button>
            </div>
          </form>
        </Dialog>
      </Modal>
    </ModalOverlay>
  );
}

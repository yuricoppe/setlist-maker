import type { ReactNode } from 'react';
import { Dialog, Heading, Modal, ModalOverlay } from 'react-aria-components';

type Props = {
  title: string;
  /** Off where a tap outside would lose what the person typed. */
  isDismissable?: boolean;
  onCancel: () => void;
  children: ReactNode;
};

/** Holds the rest of the app until it closes. Escape cancels. */
export function ModalDialog({ title, isDismissable = true, onCancel, children }: Props) {
  return (
    <ModalOverlay className="overlay" isOpen isDismissable={isDismissable} onOpenChange={onCancel}>
      <Modal className="modal">
        <Dialog className="dialog">
          <Heading slot="title">{title}</Heading>
          {children}
        </Dialog>
      </Modal>
    </ModalOverlay>
  );
}

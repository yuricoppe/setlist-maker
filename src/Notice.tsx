import type { ReactNode } from 'react';
import { IconButton } from './IconButton';

type Props = { children: ReactNode; action?: { name: string; onPress: () => void }; onDismiss: () => void };

/** Stays until the person acts on it: never on a timer. */
export function Notice({ children, action, onDismiss }: Props) {
  return (
    <div className="notice">
      <p>{children}</p>
      {action && (
        <button type="button" className="button main" onClick={action.onPress}>
          {action.name}
        </button>
      )}
      <IconButton className="dismiss" name="Dispensar" onPress={onDismiss}>
        ×
      </IconButton>
    </div>
  );
}

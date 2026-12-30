import { IconButton } from './IconButton';

export type HandleProps = {
  isHeld: boolean;
  /** The id of the text that explains the keys. */
  help: string;
  onPickUp: () => void;
  onStep: (by: -1 | 1) => void;
  onDrop: () => void;
  onCancel: () => void;
  /** The way without keys: a screen reader on a phone can press the handle, but has no arrows. */
  onAskPosition: () => void;
};

/** With the keyboard, Enter picks the song up and drops it. With the mouse, useListGestures drags it. */
export function SongHandle({ song, isHeld, help, onPickUp, onStep, onDrop, onCancel, onAskPosition }: HandleProps & { song: string }) {
  return (
    <IconButton
      className="handle"
      name={`Mover ${song}`}
      aria-pressed={isHeld}
      aria-describedby={help}
      onPress={({ pointerType }) => {
        if (pointerType === 'virtual') onAskPosition();
        if (pointerType !== 'keyboard') return;
        if (isHeld) onDrop();
        else onPickUp();
      }}
      onKeyDown={(event) => {
        if (!isHeld) return event.continuePropagation();
        if (event.key === 'ArrowUp') onStep(-1);
        else if (event.key === 'ArrowDown') onStep(1);
        else if (event.key === 'Escape') onCancel();
        else return event.continuePropagation();
        event.preventDefault();
      }}
      onBlur={() => isHeld && onDrop()}
    >
      <svg viewBox="0 0 20 20" aria-hidden="true">
        <path d="M4 7h12M4 13h12" />
      </svg>
    </IconButton>
  );
}

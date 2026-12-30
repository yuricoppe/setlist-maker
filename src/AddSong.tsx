import { useEffect, useRef } from 'react';
import { useSongFields } from './useSongFields';

type Props = {
  nameLabel: string;
  onAdd: (song: { name: string; duration?: number }) => void;
  onError: (message: string) => void;
  /** Whether a tap now is the second of a double tap that already added a song. */
  isSecondTap: () => boolean;
  onClose?: () => void;
};

export function AddSong({ nameLabel, onAdd, onError, isSecondTap, onClose }: Props) {
  const { fields, messages, hasName, read, clear, focusName } = useSongFields({ nameLabel, onError });
  const focusOnOpen = useRef(focusName);
  useEffect(() => focusOnOpen.current(), []);

  return (
    <form
      className="add"
      aria-label="Adicionar música"
      noValidate
      onKeyDownCapture={(event) => {
        if (event.key === 'Escape') onClose?.();
      }}
      onSubmit={(event) => {
        event.preventDefault();
        if (!hasName && isSecondTap()) return;
        const song = read();
        if (!song) return;
        clear();
        focusName();
        onAdd(song);
      }}
    >
      {fields}
      <button className="button main">Adicionar</button>
      {messages}
    </form>
  );
}

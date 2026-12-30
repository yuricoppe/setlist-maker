import { useEffect, useRef } from 'react';
import { useSongFields, type Draft } from './useSongFields';

type Props = {
  nameLabel: string;
  /** What was typed and not added yet. It outlives the fields. */
  draft: Draft;
  onType: (draft: Draft) => void;
  onAdd: (song: { name: string; duration?: number }) => void;
  onPasteList: (text: string) => void;
  onError: (message: string) => void;
  /** Whether a tap now is the second of a double tap that already added a song. */
  isSecondTap: () => boolean;
  onClose?: () => void;
};

export function AddSong({ nameLabel, draft, onType, onAdd, onPasteList, onError, isSecondTap, onClose }: Props) {
  const { fields, messages, hasName, read, clear, focusName } = useSongFields({ nameLabel, initial: draft, onType, onPasteList, onError });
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

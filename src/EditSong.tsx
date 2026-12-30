import { useEffect, useRef, useState } from 'react';
import { formatDuration, type Song } from './rules';
import { useSongFields } from './useSongFields';

type Props = {
  song: Song;
  onSave: (song: Omit<Song, 'id'>) => void;
  onCancel: () => void;
  onError: (message: string) => void;
};

/** Takes the place of the song on the list. */
export function EditSong({ song, onSave, onCancel, onError }: Props) {
  const { fields, messages, read, focusName } = useSongFields({
    nameLabel: 'Nome',
    initial: { name: song.name, duration: song.duration === undefined ? '' : formatDuration(song.duration) },
    onError,
    checkOnBlur: false,
  });
  const [note, setNote] = useState(song.note ?? '');
  const form = useRef<HTMLFormElement>(null);
  const focusOnOpen = useRef(focusName);
  useEffect(() => {
    focusOnOpen.current();
    form.current?.scrollIntoView({ block: 'nearest' });
  }, []);

  return (
    <form
      ref={form}
      className="edit"
      aria-label={`Editar ${song.name}`}
      noValidate
      onKeyDownCapture={(event) => {
        if (event.key === 'Escape') onCancel();
      }}
      onSubmit={(event) => {
        event.preventDefault();
        const edited = read();
        if (edited) onSave({ ...edited, note: note.trim() || undefined });
      }}
    >
      {fields}
      {messages}
      <label className="field full">
        Anotação
        <input value={note} autoComplete="off" enterKeyHint="done" onChange={(event) => setNote(event.target.value)} />
      </label>
      <button className="button main">Salvar</button>
      <button type="button" className="button" onClick={onCancel}>
        Cancelar
      </button>
    </form>
  );
}

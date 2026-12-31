import { SETLISTS } from './route';

export function DeletedSetlist({ onRestore }: { onRestore: () => void }) {
  return (
    <main className="app problem">
      <div role="alert">
        <h1>Esta setlist foi apagada em outra aba.</h1>
      </div>
      <div className="buttons">
        {/* What had the focus is gone. */}
        {/* oxlint-disable-next-line jsx-a11y/no-autofocus */}
        <button type="button" className="button main" autoFocus onClick={onRestore}>
          Restaurar
        </button>
        <a className="button" href={SETLISTS}>
          Minhas setlists
        </a>
      </div>
    </main>
  );
}

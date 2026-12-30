import { useEffect } from 'react';
import { onSavedElsewhere, type Loaded } from './storage';

type Props = { text: string; onStartOver: () => void; onChanged: (loaded: Loaded) => void };

export function UnreadableData({ text, onStartOver, onChanged }: Props) {
  // Another tab may start over first, or bring good data back.
  useEffect(() => onSavedElsewhere(onChanged), [onChanged]);
  const download = () => {
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'setlist-maker.json';
    link.click();
    // Some browsers read the address only after the click has ended.
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };
  return (
    <main className="app problem">
      <h1>Não consegui abrir suas setlists salvas.</h1>
      <p>Elas continuam guardadas neste aparelho. Se começar do zero, serão substituídas: baixe antes.</p>
      <div className="buttons">
        <button type="button" className="button main" onClick={download}>
          Baixar os dados
        </button>
        <button type="button" className="button" onClick={onStartOver}>
          Começar do zero
        </button>
      </div>
    </main>
  );
}

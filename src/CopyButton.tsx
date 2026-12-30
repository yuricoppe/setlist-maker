import { useEffect, useState } from 'react';

type Props = {
  text: string;
  isDisabled: boolean;
  onCopied: () => void;
  /** The browser may refuse: the text then has to be copied by hand. */
  onRefused: (button: HTMLElement) => void;
};

/** How long the button says that it copied. */
const COPIED_FOR = 2000;

export function CopyButton({ text, isDisabled, onCopied, onRefused }: Props) {
  /** Counts the copies, so that a second one starts the time again. */
  const [copies, setCopies] = useState(0);
  useEffect(() => {
    if (copies === 0) return;
    const timer = setTimeout(() => setCopies(0), COPIED_FOR);
    return () => clearTimeout(timer);
  }, [copies]);

  const copy = async (button: HTMLElement) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      onRefused(button);
      return;
    }
    setCopies((count) => count + 1);
    onCopied();
  };

  return (
    <button type="button" className="button copy" data-copied={(copies > 0 && !isDisabled) || undefined} disabled={isDisabled} onClick={(event) => void copy(event.currentTarget)}>
      {/* Both are always there, so that the button keeps its width. */}
      <span>Copiar como texto</span>
      <span>Copiado</span>
    </button>
  );
}

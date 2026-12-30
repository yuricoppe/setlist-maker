import { useEffect, useRef } from 'react';

/** Ctrl+Z, or Cmd+Z on a Mac: the button to undo comes after the whole list for who uses the keyboard. */
export function useUndoKey(isOn: boolean, undo: () => void) {
  const latest = useRef(undo);
  useEffect(() => {
    latest.current = undo;
  });
  useEffect(() => {
    if (!isOn) return;
    const onKey = (event: KeyboardEvent) => {
      const isUndo = (event.ctrlKey || event.metaKey) && !event.shiftKey && event.key.toLowerCase() === 'z';
      // In a field with text, the same keys undo the typing.
      if (!isUndo || (event.target instanceof HTMLInputElement && event.target.value !== '')) return;
      event.preventDefault();
      latest.current();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isOn]);
}

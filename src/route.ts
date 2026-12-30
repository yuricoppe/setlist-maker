/** The screens, in the part of the address after `#`, so that the back button goes from one to the other. */
import { useSyncExternalStore } from 'react';

export type Route = { screen: 'setlists' } | { screen: 'setlist'; id: string; isSheetOpen: boolean };

const SETLIST = /^#\/setlist\/([^/]+)(\/folha)?$/;

export const SETLISTS = '#/minhas-setlists';
export const setlistPath = (id: string) => `#/setlist/${id}`;
const sheetPath = (id: string) => `${setlistPath(id)}/folha`;

/** `null` for the bare address of the app, and for one it does not know. */
function read(hash: string): Route | null {
  if (hash === SETLISTS) return { screen: 'setlists' };
  const [, id, sheet] = SETLIST.exec(hash) ?? [];
  return id === undefined ? null : { screen: 'setlist', id, isSheetOpen: sheet !== undefined };
}

export function go(path: string) {
  // From here on, a screen that appears fades in. The first one does not.
  document.documentElement.dataset.moved = 'yes';
  location.hash = path;
}

/** The same place in the history, for an address that leads nowhere. */
export function replace(path: string) {
  history.replaceState(history.state, '', path);
  window.dispatchEvent(new HashChangeEvent('hashchange'));
}

export function openSheet(id: string) {
  history.pushState({ isFromList: true }, '', sheetPath(id));
  window.dispatchEvent(new HashChangeEvent('hashchange'));
}

/** Back to the list, whether the sheet was opened from it or from an address. */
export function closeSheet(id: string) {
  if ((history.state as { isFromList?: boolean } | null)?.isFromList) history.back();
  else replace(setlistPath(id));
}

function follow(onChange: () => void) {
  const onMove = () => {
    document.documentElement.dataset.moved = 'yes';
    onChange();
  };
  window.addEventListener('hashchange', onChange);
  window.addEventListener('popstate', onMove);
  return () => {
    window.removeEventListener('hashchange', onChange);
    window.removeEventListener('popstate', onMove);
  };
}

export function useRoute(): Route | null {
  return read(useSyncExternalStore(follow, () => location.hash));
}

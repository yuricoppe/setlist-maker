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

let isGoingBack = false;

/** Back to the list, whether the sheet was opened from it or from an address. */
export function closeSheet(id: string) {
  // Going back takes a moment, and a second Escape in it would leave the setlist too.
  if (isGoingBack) return;
  if ((history.state as { isFromList?: boolean } | null)?.isFromList) {
    isGoingBack = true;
    history.back();
  } else replace(setlistPath(id));
}

/** A second tap within this time, and this close, belongs to the first one. */
const DOUBLE_TAP = { time: 500, distance: 30 };

function follow(onChange: () => void) {
  let tap = { x: 0, y: 0, time: -Infinity };
  /** The address that the last tap led to. */
  let opened: string | null = null;
  const forget = () => {
    tap.time = -Infinity;
  };
  const onHash = () => {
    // The person has gone on to another screen some other way.
    if (opened !== null && opened !== location.hash) forget();
    opened = location.hash;
    onChange();
  };
  const onMove = () => {
    isGoingBack = false;
    document.documentElement.dataset.moved = 'yes';
    onHash();
  };
  /** The second of two taps would act on the screen that the first one opened. */
  const onClick = (event: MouseEvent) => {
    // By the keyboard.
    if (event.detail === 0) return;
    const { clientX: x, clientY: y, timeStamp: time } = event;
    const isDouble = time - tap.time < DOUBLE_TAP.time && Math.hypot(x - tap.x, y - tap.y) < DOUBLE_TAP.distance;
    if (isDouble && opened !== null) {
      event.preventDefault();
      return event.stopImmediatePropagation();
    }
    tap = { x, y, time };
    opened = null;
  };
  window.addEventListener('click', onClick, true);
  window.addEventListener('keydown', forget, true);
  window.addEventListener('hashchange', onHash);
  window.addEventListener('popstate', onMove);
  return () => {
    window.removeEventListener('click', onClick, true);
    window.removeEventListener('keydown', forget, true);
    window.removeEventListener('hashchange', onHash);
    window.removeEventListener('popstate', onMove);
  };
}

export function useRoute(): Route | null {
  return read(useSyncExternalStore(follow, () => location.hash));
}

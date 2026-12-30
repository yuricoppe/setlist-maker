/** Setlists in localStorage, with a version in the format (ADR 0002). */
import { DEFAULT_INTERVAL, DEFAULT_NAME, isDate, type Setlist, type Song } from './rules';

/** `openId` is the last setlist opened on this device, by any tab. */
export type Data = { openId?: string; setlists: Setlist[] };

export type Loaded =
  /** `discarded` is what the person chose to replace. */
  | { kind: 'ready'; data: Data; canSave: boolean; discarded?: string }
  /** Something is stored and this version cannot read it. It must not be overwritten without the person's say. */
  | { kind: 'unreadable'; text: string };

const KEY = 'setlist-maker';
/** Version 2 has dates, and may have no setlist. */
const VERSION = 2;

export function load(): Loaded {
  let text: string | null;
  try {
    text = localStorage.getItem(KEY);
  } catch {
    return { kind: 'ready', data: newData(), canSave: false };
  }
  if (text === null) return { kind: 'ready', data: newData(), canSave: true };
  const data = decode(text);
  return data ? { kind: 'ready', data, canSave: true } : { kind: 'unreadable', text };
}

/** Calls back when another tab saves, and when the person comes back to this one: a phone may not tell a page that was put to sleep. */
export function onSavedElsewhere(callback: (loaded: Loaded) => void): () => void {
  const read = () => {
    try {
      // Emptied from outside the app: what is on screen stays, and the next change saves it.
      if (localStorage.getItem(KEY) !== null) callback(load());
    } catch {
      // Blocked: there is nothing to follow.
    }
  };
  const onStorage = (event: StorageEvent) => {
    if (event.key === KEY) read();
  };
  const onVisible = () => {
    if (document.visibilityState === 'visible') read();
  };
  window.addEventListener('storage', onStorage);
  document.addEventListener('visibilitychange', onVisible);
  return () => {
    window.removeEventListener('storage', onStorage);
    document.removeEventListener('visibilitychange', onVisible);
  };
}

/** `failed` when storage is full or blocked. */
export type Saved = { kind: 'saved'; data: Data } | { kind: 'failed' } | { kind: 'unreadable'; text: string };

/** Saves what changed since `base`, the last data this tab saved or read, on top of what other tabs have saved. */
export function save(data: Data, base: Data, discarded?: string): Saved {
  try {
    const text = localStorage.getItem(KEY);
    let merged = data;
    if (text !== null && text !== discarded) {
      const stored = decode(text);
      if (!stored) return { kind: 'unreadable', text };
      merged = merge(base, data, stored);
    }
    localStorage.setItem(KEY, JSON.stringify({ version: VERSION, ...merged }));
    return { kind: 'saved', data: merged };
  } catch {
    return { kind: 'failed' };
  }
}

/** The changes from `base` to `mine` win over `theirs`, one setlist at a time. A setlist that did not change is the same object. */
export function merge(base: Data, mine: Data, theirs: Data): Data {
  const isMine = (setlist: Setlist) => !base.setlists.includes(setlist);
  const hasDeleted = ({ id }: Setlist) => base.setlists.some((each) => each.id === id) && !mine.setlists.some((each) => each.id === id);
  if (mine.openId === base.openId && !mine.setlists.some(isMine) && !base.setlists.some(hasDeleted)) return theirs;

  const changed = new Map(mine.setlists.filter(isMine).map((setlist) => [setlist.id, setlist]));
  const setlists = theirs.setlists.filter((setlist) => !hasDeleted(setlist)).map((setlist) => changed.get(setlist.id) ?? setlist);
  mine.setlists.forEach((setlist, index) => {
    if (isMine(setlist) && !setlists.some(({ id }) => id === setlist.id)) setlists.splice(index, 0, setlist);
  });
  return { openId: mine.openId === base.openId ? theirs.openId : mine.openId, setlists };
}

export function newData(): Data {
  const setlist = newSetlist();
  return { openId: setlist.id, setlists: [setlist] };
}

export const newSetlist = (): Setlist => ({ id: newId(), name: DEFAULT_NAME, interval: DEFAULT_INTERVAL, songs: [] });

/** Unique on this device. `crypto.randomUUID` needs HTTPS, which a phone on the local network does not get. */
export function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

function decode(text: string): Data | null {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isRecord(value) || (value.version !== 1 && value.version !== VERSION)) return null;
  const { openId, setlists } = value;
  if ((openId !== undefined && typeof openId !== 'string') || !Array.isArray(setlists) || !setlists.every(isSetlist)) return null;
  if (new Set(setlists.map(({ id }) => id)).size < setlists.length) return null;
  // The first version always had the open setlist.
  if (value.version === 1 && !setlists.some((setlist) => setlist.id === openId)) return null;
  return { openId, setlists };
}

/** The id is part of the address of the setlist. */
const ID = /^[\w-]+$/;

function isSetlist(value: unknown): value is Setlist {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    ID.test(value.id) &&
    typeof value.name === 'string' &&
    isSeconds(value.interval) &&
    (value.date === undefined || isDate(value.date)) &&
    (value.showTime === undefined || isWholeMinutes(value.showTime)) &&
    Array.isArray(value.songs) &&
    value.songs.every(isSong)
  );
}

function isSong(value: unknown): value is Song {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    (value.duration === undefined || isSeconds(value.duration)) &&
    (value.note === undefined || typeof value.note === 'string')
  );
}

const isSeconds = (value: unknown): value is number => Number.isSafeInteger(value) && Number(value) >= 0;

const isWholeMinutes = (value: unknown): boolean => isSeconds(value) && value > 0 && value % 60 === 0;

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

const GESTURES_KEY = 'setlist-maker-gestures';
export type Gesture = 'delete' | 'edit' | 'create' | 'move';
/** Kept in memory too, for when storage is blocked. */
const known = new Set<string>();

/** Whether the person has used this gesture, or has seen its hint. */
export function knowsGesture(gesture: Gesture): boolean {
  try {
    return known.has(gesture) || (localStorage.getItem(GESTURES_KEY) ?? '').split(' ').includes(gesture);
  } catch {
    return known.has(gesture);
  }
}

export function learnGesture(gesture: Gesture) {
  if (knowsGesture(gesture)) return;
  known.add(gesture);
  try {
    localStorage.setItem(GESTURES_KEY, `${localStorage.getItem(GESTURES_KEY) ?? ''} ${gesture}`.trim());
  } catch {
    // The hint may come back on the next visit. Nothing is lost.
  }
}

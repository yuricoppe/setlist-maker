/** Setlists in localStorage, with a version in the format (ADR 0002). */
import { DEFAULT_INTERVAL, DEFAULT_NAME, type Setlist, type Song } from './rules';

export type Data = { openId: string; setlists: Setlist[] };

export type Loaded =
  | { kind: 'ready'; data: Data; canSave: boolean }
  /** Something is stored and this version cannot read it. It must not be overwritten without the person's say. */
  | { kind: 'unreadable'; text: string };

const KEY = 'setlist-maker';
const VERSION = 1;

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

/** Whether it was saved. It fails when storage is full or blocked. */
export function save(data: Data): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify({ version: VERSION, ...data }));
    return true;
  } catch {
    return false;
  }
}

export function newData(): Data {
  const setlist: Setlist = { id: newId(), name: DEFAULT_NAME, interval: DEFAULT_INTERVAL, songs: [] };
  return { openId: setlist.id, setlists: [setlist] };
}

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
  if (!isRecord(value) || value.version !== VERSION) return null;
  const { openId, setlists } = value;
  if (typeof openId !== 'string' || !Array.isArray(setlists) || !setlists.every(isSetlist)) return null;
  return setlists.some((setlist) => setlist.id === openId) ? { openId, setlists } : null;
}

function isSetlist(value: unknown): value is Setlist {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    isSeconds(value.interval) &&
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

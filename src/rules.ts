/** The rules module: every rule of the product, with no interface. Times are in seconds. */

export type Song = { id: string; name: string; duration?: number; note?: string };

export type Setlist = { id: string; name: string; showTime?: number; interval: number; /** `2027-01-17` */ date?: string; songs: Song[] };

export type TotalDuration = {
  /** Known durations plus the intervals. Only a minimum while `missing` is above zero. */
  seconds: number;
  /** How many songs have no duration. */
  missing: number;
};

export type Verdict = { kind: 'over' | 'onTime' | 'left'; text: string };

export type ScheduledSong = {
  song: Song;
  start: number;
  /** A song before this one has no duration, so it starts at `start` or later. */
  startIsMinimum: boolean;
  /** It ends past the show time, or comes after one that does. */
  isOver: boolean;
  /** Where in the show it starts, from 0 to 1. */
  heat: number;
};

export const DEFAULT_INTERVAL = 30;
export const DEFAULT_NAME = 'Setlist sem nome';
const ON_TIME_UP_TO = 2 * 60;

/** Seconds, `undefined` for a blank text, or `null` when the text is not a duration. */
export function parseDuration(text: string): number | undefined | null {
  const value = text.trim();
  if (value === '') return undefined;
  const parts = /^([0-9]{1,2})[:. ]?([0-9]{2})$/.exec(value);
  const minutesOnly = /^[0-9]{1,2}$/.test(value);
  if (!parts && !minutesOnly) return null;
  const minutes = Number(minutesOnly ? value : parts?.[1]);
  const seconds = minutesOnly ? 0 : Number(parts?.[2]);
  const duration = minutes * 60 + seconds;
  return seconds < 60 && duration > 0 ? duration : null;
}

const isBold = (line: string) => /^\*.+\*$/s.test(line);

const LINE_END = /\r\n?|[\n\u2028\u2029]/;

const songWith = (name: string, duration: number | undefined, note: string): Omit<Song, 'id'> => ({
  name,
  ...(duration !== undefined && { duration }),
  ...(note !== '' && { note }),
});

const toLines = (text: string) =>
  text
    .split(LINE_END)
    // Chats and web pages add invisible characters, and `>` for a quote. The character that joins the parts of an emoji stays.
    .map((line) => line.replace(/(?!\u200d)[\p{Cf}\u3164]/gu, '').trim().replace(/^(?:> ?)+/, '').replace(MESSAGE_HEADER, '').trim())
    .filter((line) => line !== '');

/** `[20:31, 30/12/2026] Ana: `, before a message copied from a chat. */
const MESSAGE_HEADER = /^\[[0-9]{1,2}[:/][0-9:/, ]{4,24}(?:[AP]M)?\] [^:]+: /i;

/** Whether a pasted text is a list to check, and not the name of one song. */
export const isSongList = (text: string) => toLines(text).length > 1;

export const countSongs = (count: number) => `${count} ${count === 1 ? 'música' : 'músicas'}`;

/** The app copies the name of the setlist in bold, before the songs. In a list that is all in bold, the first is a song. */
const startsWithName = ([first, second]: string[]) => first !== undefined && second !== undefined && isBold(first) && !isBold(second);

/** The name that comes before the songs in the text that the app itself copied. */
export function parseSetlistName(text: string): string | undefined {
  const lines = toLines(text);
  const name = startsWithName(lines) ? lines[0]!.slice(1, -1).trim() : '';
  return IS_NAME.test(name) ? name : undefined;
}

/** A list pasted from a note or a chat, one song a line, `1. Name 3:45 note`, or the text that the app itself copied. */
export function parseSongs(text: string): Omit<Song, 'id'>[] {
  const lines = toLines(text);
  return lines.slice(startsWithName(lines) ? 1 : 0).flatMap((line) => parseMarked(line) ?? parseSong(isBold(line) ? line.slice(1, -1) : line) ?? []);
}

/** The setlist as the band reads it in a chat. `parseSongs` gives the same songs back. */
export function setlistText({ name, songs }: { name: string; songs: readonly Omit<Song, 'id'>[] }): string {
  const lines = songs.map((song, index) => {
    const end = `${song.duration === undefined ? '--:--' : formatDuration(song.duration)}${song.note ? ` ${song.note}` : ''}`;
    const line = `${index + 1}. ${song.name} ${end}`;
    const read = parseSong(line);
    const isSame = read?.name === song.name && read.duration === song.duration && (read.note ?? '') === (song.note ?? '');
    return isSame ? line : `${index + 1}.\u00a0${song.name.replaceAll(' ', '\u00a0')} ${end}`;
  });
  return [`*${nameOf({ name })}*`, ...lines].join('\n');
}

/** A line whose name would be read wrong, as "Live 4:20": its spaces do not break, up to the real duration. They look the same. */
const MARKED = /^[0-9]+\.\u00a0([^ ]+) +([0-9]{1,2}:[0-9]{2}|--:--)(?: +(.*))?$/;

function parseMarked(line: string): Omit<Song, 'id'> | undefined {
  const [, name, time, note] = MARKED.exec(line) ?? [];
  const duration = time === '--:--' ? undefined : parseDuration(time ?? '');
  if (name === undefined || duration === null) return undefined;
  return songWith(name.replaceAll('\u00a0', ' ').trim(), duration, note ?? '');
}

const IS_NAME = /[\p{L}\p{N}\p{Extended_Pictographic}]/u;
/** `1.`, `2)`, `3 -`, `4º` or `5` in an emoji, then a bullet or a check box. Not the start of `3.45` or of `22-20 Blues`. */
const NUMBERING = /^(?:[0-9]{1,3}(?: ?[.)–—-](?![0-9])|[ºª°]|\ufe0f?\u20e3) ?)?(?:(?:[*•·●○◦‣▪▫→☐☑✅✔–—-]|\[[ xX]?\])\ufe0f? ?)?/;
/** Only these two ways to write a duration, and `--:--` for none: other numbers may belong to the name. */
const DURATION = / [([]?([0-9]{1,2}[:.][0-9]{2}|--:--)(?: ?min)?[)\]]?[.,;]?(?= |$)/;

/** The same before the name, when none comes after it. */
const LEADING_DURATION = /^(?=\(.{0,9}\)|\[.{0,9}\]|[0-9])[([]?([0-9]{1,2}[:.][0-9]{2})(?: ?min)?[)\]]?[.,;]? (?:[–—|-] )?(?=(.+))/;

/** From here up, a time before a name is an hour of the day, as in "20:00 Passagem de som". */
const HOURS_FROM = 15 * 60;

/** `undefined` for a line with no name. */
function parseSong(line: string): Omit<Song, 'id'> | undefined {
  const rest = line.replace(/[\p{Cc}\s]+/gu, ' ').replace(NUMBERING, '').trim();
  if (!IS_NAME.test(rest)) return undefined;
  const match = DURATION.exec(rest);
  const duration = match?.[1] === '--:--' ? undefined : parseDuration(match?.[1] ?? '');
  const name = rest.slice(0, match?.index).replace(/(?: [–—|-]|[:,])$/, '');
  if (match && duration !== null && IS_NAME.test(name)) {
    return songWith(name, duration, rest.slice(match.index + match[0].length).replace(/^ (?:[–—|-] )?/, ''));
  }
  const [, time, after] = LEADING_DURATION.exec(rest) ?? [];
  const before = parseDuration(time ?? '');
  return after !== undefined && before && before < HOURS_FROM && IS_NAME.test(after) ? { name: after, duration: before } : { name: rest };
}

/** Show time and interval are typed as whole numbers. `null` when the text is not one the app accepts. */
export function parseWholeNumber(text: string, min: number): number | undefined | null {
  const value = text.trim();
  if (value === '') return undefined;
  return /^[0-9]{1,3}$/.test(value) && Number(value) >= min ? Number(value) : null;
}

/** `3:45` */
export function formatDuration(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

/** `3 min 45 s` */
export function spellDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  return [minutes > 0 && `${minutes} min`, seconds % 60 > 0 && `${seconds % 60} s`].filter(Boolean).join(' ');
}

/** The same songs with one of them at another index. Past an end, it stops at the end. */
export function moveSong(songs: readonly Song[], id: string, to: number): Song[] {
  const song = songs.find((each) => each.id === id);
  const others = songs.filter((each) => each !== song);
  return song ? others.toSpliced(Math.max(0, to), 0, song) : others;
}

/** `0h06`, never to be taken for a duration. */
export function formatStart(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  return `${Math.floor(minutes / 60)}h${String(minutes % 60).padStart(2, '0')}`;
}

export function totalDuration(songs: readonly Pick<Song, 'duration'>[], interval: number): TotalDuration {
  const known = songs.reduce((sum, song) => sum + (song.duration ?? 0), 0);
  return {
    seconds: known + interval * Math.max(0, songs.length - 1),
    missing: songs.filter((song) => song.duration === undefined).length,
  };
}

/** Whole minutes, rounded up so that the total and the time left always add up to the show time. */
export function minutesOf(seconds: number): number {
  return Math.ceil(seconds / 60);
}

/** Whether the setlist fits the show, or `null` while the show time is unknown. */
export function verdict(total: TotalDuration, showTime: number | undefined): Verdict | null {
  if (showTime === undefined) return null;
  const left = showTime - total.seconds;
  if (left < 0) return { kind: 'over', text: `Passa ${formatMinutes(minutesOf(-left))}` };
  const minutesLeft = Math.floor(left / 60);
  if (total.missing > 0) return { kind: 'left', text: `Sobram até ${formatMinutes(minutesLeft)}` };
  if (left <= ON_TIME_UP_TO) return { kind: 'onTime', text: 'No tempo' };
  return { kind: 'left', text: `Sobram ${formatMinutes(minutesLeft)}` };
}

/** With no show time, heat spans an hour, so that a new song does not recolour the ones above it. */
const HEAT_WITHOUT_SHOW_TIME = 60 * 60;

export function schedule(songs: readonly Song[], interval: number, showTime: number | undefined): ScheduledSong[] {
  const span = showTime ?? Math.max(HEAT_WITHOUT_SHOW_TIME, totalDuration(songs, interval).seconds);
  let start = 0;
  let startIsMinimum = false;
  let isOver = false;
  return songs.map((song) => {
    const end = start + (song.duration ?? 0);
    isOver ||= showTime !== undefined && end > showTime;
    const row = { song, start, startIsMinimum, isOver, heat: Math.min(1, start / span) };
    startIsMinimum ||= song.duration === undefined;
    start = end + interval;
    return row;
  });
}

function formatMinutes(minutes: number): string {
  return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)}h${String(minutes % 60).padStart(2, '0')}`;
}

/** The next show first, then the setlists with no date, then the past shows from the latest. `today` is written like a date. */
export function inShowOrder(setlists: readonly Setlist[], today: string): Setlist[] {
  const next = setlists.filter(({ date }) => date !== undefined && date >= today);
  const past = setlists.filter(({ date }) => date !== undefined && date < today);
  const byDate = (a: Setlist, b: Setlist) => a.date!.localeCompare(b.date!);
  return [...next.toSorted(byDate), ...setlists.filter(({ date }) => date === undefined), ...past.toSorted((a, b) => byDate(b, a))];
}

/** For another show: it has no date yet. */
export function copyOf(setlist: Setlist, id: string): Setlist {
  return { ...setlist, id, name: `${nameOf(setlist)} (cópia)`, date: undefined };
}

/** The name is blank while the person is changing it. */
export const nameOf = ({ name }: Pick<Setlist, 'name'>) => name.trim() || DEFAULT_NAME;

/** Nothing in it would be missed. */
export const isBlank = ({ name, songs, showTime }: Setlist) => name === DEFAULT_NAME && songs.length === 0 && showTime === undefined;

/** `15 músicas, passa 9 min` */
export function summary({ songs, interval, showTime }: Setlist): string {
  if (songs.length === 0) return 'sem músicas';
  const result = verdict(totalDuration(songs, interval), showTime)?.text;
  return countSongs(songs.length) + (result ? `, ${result.charAt(0).toLowerCase()}${result.slice(1)}` : '');
}

const DATE = /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/;
const daysOf = (date: string) => Date.parse(date) / 86_400_000;

export function isDate(value: unknown): value is string {
  if (typeof value !== 'string' || !DATE.test(value)) return false;
  const time = Date.parse(value);
  // Some days that do not exist, as February 30, are read as another one.
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(value);
}

const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

/** `17 jan`, with the year when it is more than half a year away. */
export function formatDate(date: string, today: string): string {
  const [, year, month, day] = DATE.exec(date)!;
  const isFar = Math.abs(daysOf(date) - daysOf(today)) > 183;
  return `${Number(day)} ${MONTHS[Number(month) - 1]}${isFar ? ` ${year}` : ''}`;
}

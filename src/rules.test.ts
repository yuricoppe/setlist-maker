import { describe, expect, test } from 'vitest';
import { copyOf, formatDate, formatDuration, inShowOrder, isDate, moveSong, parseDuration, parseSetlistName, parseSongs, setlistText, parseWholeNumber, schedule, summary, totalDuration, verdict } from './rules';

const songs = (...durations: (number | undefined)[]) =>
  durations.map((duration, i) => ({ id: String(i), name: `Música ${i}`, duration }));

const total = (seconds: number, missing = 0) => ({ seconds, missing });

describe('duration typed by a person', () => {
  test.each(['3:45', '3.45', '3 45', '345', ' 3:45 '])('%j is 3 min 45 s', (text) => {
    expect(parseDuration(text)).toBe(225);
  });

  test('one or two digits are minutes, and four digits are minutes and seconds', () => {
    expect(parseDuration('4')).toBe(4 * 60);
    expect(parseDuration('12')).toBe(12 * 60);
    expect(parseDuration('1230')).toBe(12 * 60 + 30);
  });

  test('a blank field is a song with no duration, not an error', () => {
    expect(parseDuration('  ')).toBeUndefined();
  });

  test.each(['3:75', '375', 'abc', '3:4', '0', '0:00', '-3', '1:02:03', '12345', '٣:٤٥', '3:45x', '9'.repeat(10_000)])(
    '%j is an error',
    (text) => {
      expect(parseDuration(text)).toBeNull();
    },
  );

  test('what the field shows reads back as the same duration', () => {
    for (let seconds = 1; seconds < 100 * 60; seconds += 7) {
      expect(parseDuration(formatDuration(seconds))).toBe(seconds);
    }
  });
});

test('show time and interval take whole numbers from their minimum up, and never cut a longer one short', () => {
  expect(parseWholeNumber(' 55 ', 1)).toBe(55);
  expect(parseWholeNumber('0', 0)).toBe(0);
  expect(parseWholeNumber(' ', 1)).toBeUndefined();
  for (const text of ['0', '1000', '-5', '5.5', '1h', 'abc']) expect(parseWholeNumber(text, 1)).toBeNull();
});

describe('total duration', () => {
  test('the interval counts only between songs', () => {
    expect(totalDuration([], 30).seconds).toBe(0);
    expect(totalDuration(songs(180), 30).seconds).toBe(180);
    expect(totalDuration(songs(180, 180, 180), 30).seconds).toBe(3 * 180 + 2 * 30);
  });

  test('a song with no duration is reported as missing, and its interval still counts', () => {
    expect(totalDuration(songs(180, undefined, 200), 30)).toEqual({ seconds: 440, missing: 1 });
  });
});

describe('verdict', () => {
  test('there is none without a show time', () => {
    expect(verdict(total(600), undefined)).toBeNull();
  });

  test('one second past the show time is already over', () => {
    expect(verdict(total(600), 600)).toMatchObject({ kind: 'onTime', text: 'No tempo' });
    expect(verdict(total(601), 600)).toMatchObject({ kind: 'over', text: 'Passa 1 min' });
  });

  test('on time goes up to two minutes left', () => {
    expect(verdict(total(480), 600)?.kind).toBe('onTime');
    expect(verdict(total(479), 600)).toMatchObject({ kind: 'left', text: 'Sobram 2 min' });
  });

  test('with a duration missing it never promises a fit', () => {
    expect(verdict(total(120, 1), 600)?.text).toBe('Sobram até 8 min');
    expect(verdict(total(540, 1), 600)?.text).toBe('Sobram até 1 min');
    expect(verdict(total(590, 1), 600)?.text).toBe('Sobram até 0 min');
  });

  test('a partial total that is already over is simply over', () => {
    expect(verdict(total(840, 2), 600)?.text).toBe('Passa 4 min');
  });
});

const heatOf = (...durations: number[]) => schedule(songs(...durations), 30, undefined).map((row) => row.heat);

describe('schedule', () => {
  test('each song starts after the ones before it and their intervals', () => {
    expect(schedule(songs(100, 200, 300), 30, undefined).map((row) => row.start)).toEqual([0, 130, 360]);
  });

  test('a start after a song with no duration is only a minimum', () => {
    expect(schedule(songs(100, undefined, 300), 30, undefined).map((row) => row.startIsMinimum)).toEqual([false, false, true]);
  });

  test('from the first song that ends past the show time, every song is over', () => {
    const rows = schedule(songs(300, 300, 60, undefined), 0, 599);
    expect(rows.map((row) => row.isOver)).toEqual([false, true, true, true]);
    expect(schedule(songs(300, 300), 0, 600).some((row) => row.isOver)).toBe(false);
  });

  test('heat rises along the show and stays between 0 and 1', () => {
    const heat = schedule(songs(300, 300, 300), 30, 400).map((row) => row.heat);
    expect(heat[0]).toBe(0);
    expect(heat[1]).toBeGreaterThan(0);
    expect(Math.max(...heat)).toBeLessThanOrEqual(1);
    expect(schedule(songs(undefined, undefined), 0, undefined).every((row) => row.heat === 0)).toBe(true);
  });

  test('with no show time, a new song leaves the heat of the others as it was, and a long show still fits the scale', () => {
    expect(heatOf(210, 210, 210).slice(0, 2)).toEqual(heatOf(210, 210));
    const long = heatOf(...Array.from({ length: 40 }, () => 210));
    expect(long.at(-1)).toBeGreaterThan(long.at(-2)!);
    expect(long.at(-1)).toBeLessThanOrEqual(1);
  });
});

const order = (id: string, to: number) => moveSong(songs(60, 60, 60, 60), id, to).map((song) => song.id).join('');

describe('order', () => {
  test('a moved song takes the position, and one past an end stops at the end', () => {
    expect(order('0', 2)).toBe('1203');
    expect(order('3', 1)).toBe('0312');
    expect(order('1', 9)).toBe('0231');
    expect(order('2', -1)).toBe('2013');
    expect(order('gone', 1)).toBe('0123');
  });
});

const read = (...lines: string[]) => parseSongs(lines.join('\n'));

describe('pasted list', () => {
  test('one song a line, with its duration and what comes after it as the note', () => {
    expect(read('Abertura 2:15', '', '  Asfalto Quente 3.18 capo na 2 ', 'Maré')).toEqual([
      { name: 'Abertura', duration: 135 },
      { name: 'Asfalto Quente', duration: 198, note: 'capo na 2' },
      { name: 'Maré' },
    ]);
    expect(parseSongs('Abertura 2:15\r\nMaré\rBis')).toHaveLength(3);
  });

  test.each(['1. Maré', '12) Maré', '3 - Maré', '4.Maré', '- Maré', '– Maré', '• Maré', '* Maré', '\u200e1. Maré', '▪️ Maré', '● Maré', '1️⃣ Maré', '1º Maré', '1) - Maré', '[ ] Maré', '✅ Maré'])('%j loses its numbering or bullet', (line) => {
    expect(read('Abertura', line)[1]).toEqual({ name: 'Maré' });
  });

  test.each(['Blink 182', '99 Luftballons', 'Quarto 345', '22-20 Blues', '1979', '3.45', 'Maré 3:75', 'Maré 1:02:30', 'Ré:3:45x'])('%j is all name', (line) => {
    expect(read(line)).toEqual([{ name: line }]);
  });

  test.each(['Maré - 3:45', 'Maré – 3:45', 'Maré (3:45)', 'Maré\t3:45', 'Maré: 3:45', 'Maré | 3:45', 'Maré 3:45 min', 'Maré 3:45min', 'Maré 3:45.'])('%j has a clean name and a duration', (line) => {
    expect(read(line)).toEqual([{ name: 'Maré', duration: 225 }]);
  });

  test('the text the app copies: the name of the setlist is not a song, and --:-- is no duration', () => {
    expect(read('*Sexta no bar*', '1. Abertura 2:15', '2. Maré --:-- em ré')).toEqual([{ name: 'Abertura', duration: 135 }, { name: 'Maré', note: 'em ré' }]);
    expect(read('Abertura', '*Bis*'), 'bold further down is a song').toEqual([{ name: 'Abertura' }, { name: 'Bis' }]);
  });

  test.each(['Maré 3:45, capo na 2', 'Maré 3:45 - capo na 2', 'Maré 3:45 min | capo na 2'])('%j has a clean note', (line) => {
    expect(read(line)).toEqual([{ name: 'Maré', duration: 225, note: 'capo na 2' }]);
  });

  test.each(['3:45 Maré', '3.45 - Maré', '1. (3:45) Maré', '3:45 min Maré'])('%j starts with its duration', (line) => {
    expect(read(line)).toEqual([{ name: 'Maré', duration: 225 }]);
  });

  test.each(['15:00 Montagem', '20:00 Passagem de som', '1. 21.30 - Show'])('%j starts with an hour of the day, not a duration', (line) => {
    expect(read(line)).toEqual([{ name: line.replace('1. ', '') }]);
  });

  test('the longest duration before a name ends where the hours start', () => {
    expect(read('14:59 Jam')).toEqual([{ name: 'Jam', duration: 899 }]);
  });

  test('what a chat puts before a message does not stay in the name', () => {
    expect(read('[20:31, 30/12/2026] Ana: *Sexta*', '1. Maré 3:45')).toEqual([{ name: 'Maré', duration: 225 }]);
    expect(read('> 1. Maré 3:45', '> 2. Bis')).toEqual([{ name: 'Maré', duration: 225 }, { name: 'Bis' }]);
    expect(read('[10:00, amanhã')).toEqual([{ name: '[10:00, amanhã' }]);
  });

  test('a list typed by hand in the shape the app copies is still cleaned', () => {
    expect(read('*Show*', '1. Maré - 3:45', '2. • Bis: 3:00 - capo')).toEqual([{ name: 'Maré', duration: 225 }, { name: 'Bis', duration: 180, note: 'capo' }]);
  });

  test('a duration after the name wins over one before it', () => {
    expect(read('4:20 3:45')).toEqual([{ name: '4:20', duration: 225 }]);
  });

  test('in a list all in bold, the first line is a song too', () => {
    expect(read('*Abertura*', '*Maré*')).toEqual([{ name: 'Abertura' }, { name: 'Maré' }]);
    expect(read('*Maré*')).toEqual([{ name: 'Maré' }]);
  });

  test('lines with no letter or number are not songs', () => {
    expect(read('---', '...', '*', '1.', '\u200b', '\u3164', '')).toEqual([]);
  });

  test('any text gives songs the app can keep, and soon', () => {
    const pieces = ['1. ', '- ', '*', ' ', '\t', '\n', '\r\n', '3:45', '99:59', '0:00', '--:--', '(', ')', ':', 'Maré', '182', '\0', '\ud83d', '🎸', '\u202e', '\\', '<b>'];
    let seed = 1;
    const next = (below: number) => (seed = (seed * 48271) % 2147483647) % below;
    for (let i = 0; i < 2000; i++) {
      for (const song of parseSongs(Array.from({ length: next(30) }, () => pieces[next(pieces.length)]).join(''))) {
        expect(song.name).toMatch(/\S/);
        expect(song.duration ?? 1).toBeGreaterThan(0);
      }
    }
    for (const piece of pieces) {
      const start = performance.now();
      parseSongs(`Maré${piece.repeat(100_000)}x`);
      expect(performance.now() - start, JSON.stringify(piece)).toBeLessThan(1000);
    }
  });
});

describe('the setlist as text', () => {
  const list = [{ name: 'Abertura', duration: 135 }, { name: 'Maré' }, { name: 'Bis', note: 'em ré' }, { name: 'Blink 182', duration: 222, note: 'capo na 2' }];
  const roundTrip = (played: typeof list, name = 'Sexta no bar') => parseSongs(setlistText({ name, songs: played }));

  test('is what the band reads in a chat', () => {
    expect(setlistText({ name: 'Sexta no bar', songs: list })).toBe('*Sexta no bar*\n1. Abertura 2:15\n2. Maré --:--\n3. Bis --:-- em ré\n4. Blink 182 3:42 capo na 2');
  });

  test('gives the same songs when pasted back, also through a chat that changes the line ends', () => {
    expect(roundTrip(list)).toEqual(list);
    expect(parseSongs(`\n${setlistText({ name: 'Sexta', songs: list }).replaceAll('\n', ' \r\n')}\n`)).toEqual(list);
  });

  test.each(['*Maré*\n*Bis*', 'Sexta\nMaré', '*Bis*', '', '** **\nMaré'])('%j has no setlist name', (text) => {
    expect(parseSetlistName(text)).toBeUndefined();
  });

  test.each(['Live 4:20', '4:20', 'A 1:00 2:00', 'Só --:--', 'Trem das 11.00', '7. Seconds', '99 Luftballons', '- Traço -', 'Pausa:', 'Solo -', '20:00 Passagem', '★', '?', '*Bis*', '3:45 Maré', '👩‍🎤'])('the song %j survives the trip', (name) => {
    const odd = [{ name, duration: 180 }, { name }, { name, duration: 200, note: '- solo em 2:10' }, { name, note: '3:00 x' }];
    expect(roundTrip(odd)).toEqual(odd);
    const [title, ...lines] = setlistText({ name: 'Sexta', songs: odd }).split('\n');
    expect(title).toBe('*Sexta*');
    expect(parseSongs(lines.toReversed().join('\n')), 'also with lines moved and the name taken out').toEqual(odd.toReversed());
    expect(parseSetlistName(setlistText({ name: 'Sexta', songs: odd }))).toBe('Sexta');
    expect(roundTrip(odd, '*'), 'whatever the name of the setlist').toEqual(odd);
  });
});

describe('several setlists', () => {
  const base = { id: 'a', name: 'Sexta no bar', interval: 30, songs: [{ id: 's', name: 'Maré', duration: 225, note: 'em ré' }] };

  test('the next show comes first, then the ones with no date, then the past ones from the latest', () => {
    const dates = ['2026-11-28', undefined, '2027-01-17', '2026-12-30', '2025-05-01', undefined, '2027-01-02'];
    const setlists = dates.map((date, index) => ({ ...base, id: String(index), date }));
    expect(inShowOrder(setlists, '2026-12-30').map(({ id }) => id)).toEqual(['3', '6', '2', '1', '5', '0', '4']);
  });

  test('a copy keeps everything but the date, and says that it is a copy', () => {
    const copy = copyOf({ ...base, showTime: 3300, date: '2027-01-02' }, 'b');
    expect(copy).toEqual({ ...base, id: 'b', name: 'Sexta no bar (cópia)', showTime: 3300 });
  });

  test.each([
    [{}, '1 música'],
    [{ showTime: 225 }, '1 música, no tempo'],
    [{ showTime: 60 }, '1 música, passa 3 min'],
    [{ showTime: 3300, songs: [{ id: 's', name: 'Maré' }] }, '1 música, sobram até 55 min'],
    [{ showTime: 3300, songs: [] }, 'sem músicas'],
  ])('%j is summed up as %j', (change, text) => {
    expect(summary({ ...base, ...change })).toBe(text);
  });

  test.each([
    ['2027-01-02', '2 jan'],
    ['2026-11-28', '28 nov'],
    ['2026-01-02', '2 jan 2026'],
    ['2028-01-02', '2 jan 2028'],
  ])('at the end of 2026, %s is written %j', (date, text) => {
    expect(formatDate(date, '2026-12-30')).toBe(text);
  });

  test.each(['', '2026-02-30', '2026-13-01', '2/1/2027', '12027-01-02', ' 2027-01-02', '0000-00-00', null, 5])('%j is not a date', (value) => {
    expect(isDate(value)).toBe(false);
  });
});

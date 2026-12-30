import { describe, expect, test } from 'vitest';
import { formatDuration, moveSong, parseDuration, parseWholeNumber, schedule, totalDuration, verdict } from './rules';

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

describe('order', () => {
  test('a moved song takes the position, and one past an end stops at the end', () => {
    const order = (id: string, to: number) => moveSong(songs(60, 60, 60, 60), id, to).map((song) => song.id).join('');
    expect(order('0', 2)).toBe('1203');
    expect(order('3', 1)).toBe('0312');
    expect(order('1', 9)).toBe('0231');
    expect(order('2', -1)).toBe('2013');
    expect(order('gone', 1)).toBe('0123');
  });
});

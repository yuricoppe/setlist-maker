import { expect, test } from 'vitest';
import { totalDuration } from './rules';

test('the interval counts only between songs', () => {
  const song = { duration: 180 };
  expect(totalDuration([], 30).seconds).toBe(0);
  expect(totalDuration([song], 30).seconds).toBe(180);
  expect(totalDuration([song, song, song], 30).seconds).toBe(3 * 180 + 2 * 30);
});

test('a song with no duration is reported as missing, and its interval still counts', () => {
  expect(totalDuration([{ duration: 180 }, {}, { duration: 200 }], 30)).toEqual({ seconds: 440, missing: 1 });
});

/** The rules module: every rule of the product, with no interface. Times are in seconds. */

export type TotalDuration = {
  /** Known durations plus the intervals. Only a minimum while `missing` is above zero. */
  seconds: number;
  /** How many songs have no duration. */
  missing: number;
};

export function totalDuration(songs: readonly { duration?: number }[], interval: number): TotalDuration {
  const known = songs.reduce((sum, song) => sum + (song.duration ?? 0), 0);
  return {
    seconds: known + interval * Math.max(0, songs.length - 1),
    missing: songs.filter((song) => song.duration === undefined).length,
  };
}

/** The colour of a moment of the show: three stretches between the four heat tokens. */
export function heatColour(heat: number): string {
  const stretch = Math.min(2, Math.floor(heat * 3));
  const progress = Math.round((heat * 3 - stretch) * 100);
  return `color-mix(in srgb, var(--color-heat-${stretch + 2}) ${progress}%, var(--color-heat-${stretch + 1}))`;
}

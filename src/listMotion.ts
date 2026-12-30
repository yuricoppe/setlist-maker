/** The motion of the list (docs/ux/design-system.md, Movimento). It only shows a change that has already happened. */

const SLIDE = { duration: 170, easing: 'cubic-bezier(.4,0,.8,.4)' };
const ARRIVE = { duration: 170, easing: 'cubic-bezier(.2,.8,.2,1)' };
const PAUSE = 120;
const GLIDE = { duration: 240, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards', id: 'glide' } as const;
const LAND = { duration: 300, easing: 'cubic-bezier(.3,1.35,.5,1)' };
const FADE = { duration: 250, id: 'fade' };
const OUT = 'translateX(-100%)';

export const isReduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const topOf = (element: Element) => element.getBoundingClientRect().top;

/** What moves on its own. The end of the show passes from song to song, so it is not part of any of them. */
function linesOf(list: HTMLElement) {
  const lines = new Map<string, HTMLElement>();
  // A song being carried follows the finger instead.
  for (const line of list.querySelectorAll<HTMLElement>('[data-song] > :last-child:not([data-carry]), .end-of-show, [data-after-songs]')) {
    lines.set(line.matches('.end-of-show') ? 'end of show' : (line.parentElement?.dataset.song ?? 'after songs'), line);
  }
  return lines;
}

/** Off screen nothing needs to move, and a list can be long. */
const isOnScreen = (top: number, height: number) => top + height > 0 && top < window.innerHeight;

/** The colours each band on screen is seen in, by song. */
function coloursOf(list: HTMLElement) {
  const bands = [...list.querySelectorAll<HTMLElement>('[data-song] .band')].filter((band) => {
    const { top, height } = band.getBoundingClientRect();
    return isOnScreen(top, height);
  });
  return new Map(
    bands.map((band) => {
      const { backgroundColor, color } = getComputedStyle(band);
      return [band.closest<HTMLElement>('[data-song]')!.dataset.song!, { band, seen: { backgroundColor, color } }];
    }),
  );
}

/** An element that changes places loses its CSS transitions, so its new colour would come at once. */
function fade(list: HTMLElement, before: ReturnType<typeof coloursOf>) {
  const moves = [...coloursOf(list)].map(([id, { band, seen }]) => ({ band, now: seen, seen: before.get(id)?.seen }));
  for (const { band, now, seen } of moves) {
    if (seen && (seen.backgroundColor !== now.backgroundColor || seen.color !== now.color)) band.animate([seen, {}], FADE);
  }
}

/** Applies a change, and lets every line travel from where it was seen to where it is now. */
export function glide(list: HTMLElement, change: () => void, delay = 0) {
  if (isReduced()) return change();
  const before = new Map([...linesOf(list)].map(([name, line]) => [name, topOf(line)]));
  const colours = coloursOf(list);
  change();
  for (const animation of list.getAnimations({ subtree: true })) if (animation.id === GLIDE.id || animation.id === FADE.id) animation.cancel();
  fade(list, colours);
  const after = linesOf(list);
  const moves = [...after].flatMap(([name, line]) => {
    const { top, height } = line.getBoundingClientRect();
    const from = before.get(name) ?? top;
    return isOnScreen(top, height) || isOnScreen(from, height) ? [{ line, distance: from - top }] : [];
  });
  for (const { line, distance } of moves) {
    if (distance !== 0) line.animate([{ transform: `translateY(${distance}px)` }, { transform: 'none' }], { ...GLIDE, delay });
  }
}

/** The song slides out to the left, its place stays empty for a moment, and only then the ones below move up. */
export function removeSong(list: HTMLElement, id: string, change: () => void) {
  const band = findSong(list, id)?.querySelector<HTMLElement>('.swipe');
  if (!band || isReduced()) return change();
  const top = topOf(band);
  const ghost = band.cloneNode(true) as HTMLElement;
  ghost.inert = true;
  for (const element of ghost.querySelectorAll('[id]')) element.removeAttribute('id');
  glide(list, change, SLIDE.duration + PAUSE);
  ghost.classList.add('leaving');
  ghost.style.top = `${top - topOf(list) + list.scrollTop}px`;
  list.append(ghost);
  const face = ghost.querySelector<HTMLElement>('.band')!;
  const animation = face.animate([{ transform: face.style.transform || 'none' }, { transform: OUT }], SLIDE);
  whenOver(animation, () => ghost.remove());
}

/** The opposite: the list opens the gap and the song comes back the way it left. */
export function returnSong(list: HTMLElement, id: string, change: () => void) {
  if (isReduced()) return change();
  glide(list, change);
  const band = findSong(list, id)?.querySelector('.band');
  band?.animate([{ transform: OUT }, { transform: 'none' }], { ...ARRIVE, delay: GLIDE.duration, fill: 'backwards' });
}

/** A band let go halfway through a swipe goes back to its place. */
export function settle(band: HTMLElement, onEnd: () => void) {
  const from = band.style.transform;
  band.style.transform = '';
  if (isReduced()) return onEnd();
  const animation = band.animate([{ transform: from }, { transform: 'none' }], ARRIVE);
  whenOver(animation, onEnd);
}

/** A song let go goes from where it was seen to its place, a little past it and back. */
export function land(line: HTMLElement, distance: number, size: number) {
  if (isReduced()) return delete line.dataset.carry;
  line.dataset.carry = 'landing';
  const animation = line.animate([{ transform: `translateY(${distance}px) scale(${size})` }, { transform: 'none' }], LAND);
  whenOver(animation, () => {
    // It may have been picked up again.
    if (line.dataset.carry === 'landing') delete line.dataset.carry;
  });
}

function whenOver(animation: Animation, then: () => void) {
  for (const event of ['finish', 'cancel']) animation.addEventListener(event, then, { once: true });
}

export function findSong(list: HTMLElement, id: string) {
  return list.querySelector<HTMLElement>(`[data-song="${CSS.escape(id)}"]`);
}

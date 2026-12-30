/** The motion of the list (docs/ux/design-system.md, Movimento). It only shows a change that has already happened. */

const SLIDE = { duration: 170, easing: 'cubic-bezier(.4,0,.8,.4)' };
const ARRIVE = { duration: 170, easing: 'cubic-bezier(.2,.8,.2,1)' };
const PAUSE = 120;
const GLIDE = { duration: 240, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards', id: 'glide' } as const;
const OUT = 'translateX(-100%)';

const isReduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const lines = (list: HTMLElement) => [...list.querySelectorAll<HTMLElement>('[data-song], [data-after-songs]')];
const topOf = (element: Element) => element.getBoundingClientRect().top;

/** Applies a change, and lets every line travel from where it was seen to where it is now. */
function glide(list: HTMLElement, change: () => void, delay: number) {
  const before = new Map(lines(list).map((line) => [line, topOf(line)]));
  change();
  const after = lines(list);
  for (const line of after) for (const animation of line.getAnimations()) if (animation.id === GLIDE.id) animation.cancel();
  const moves = after.map((line) => ({ line, distance: (before.get(line) ?? topOf(line)) - topOf(line) }));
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
  glide(list, change, 0);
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

function whenOver(animation: Animation, then: () => void) {
  for (const event of ['finish', 'cancel']) animation.addEventListener(event, then, { once: true });
}

export function findSong(list: HTMLElement, id: string) {
  return list.querySelector<HTMLElement>(`[data-song="${CSS.escape(id)}"]`);
}

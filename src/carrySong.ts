import { isReduced, land, topOf } from './listMotion';

const LIFTED = 1.04;
/** The size of a song that yields under a finger, the same as in styles.css. */
const YIELDED = 0.98;
/** Close to an edge the list scrolls, faster the closer, up to this many pixels a second. */
const EDGE = { size: 70, speed: 900 };
/** A finger that trembles where two songs trade places must not trade them back. */
const TREMBLE = 8;
const PAST_END = 8;

const middleOf = (element: HTMLElement) => element.offsetTop + element.offsetHeight / 2;

/**
 * A song that follows the finger or the mouse, while the others make room. The song only looks lifted: its place in
 * the list is the gap that shows where it will land. `onPlace` puts it in another place at once.
 */
export function carrySong(list: HTMLElement, song: HTMLElement, startY: number, onPlace: (to: number) => void) {
  // Without the end of the show, which may sit on top of this song.
  const line = song.lastElementChild as HTMLElement;
  const grabbedAt = startY - topOf(line);
  const full = isReduced() ? 1 : LIFTED;
  // On a short screen the whole page scrolls, not the list.
  const scroller = getComputedStyle(list).overflowY === 'visible' ? list.parentElement! : list;
  let y = startY;
  let hasMoved = false;
  let size = line.dataset.carry === 'pressed' && !isReduced() ? YIELDED : 1;
  /** A song picked up close to an edge scrolls the list only when it goes towards that edge, or comes back to it. */
  let hasLeftEdge = false;
  let last = performance.now();
  let traded = { from: -1, y: 0 };

  for (const animation of line.getAnimations()) animation.cancel();
  line.dataset.carry = 'carried';

  /** Where the song is drawn, from the top of what scrolls: under the finger, and only a little past the ends of the list. */
  const topInList = () => {
    const songs = song.parentElement!;
    const top = y - grabbedAt - topOf(list) + list.scrollTop;
    const lowest = songs.offsetTop + songs.offsetHeight - line.offsetHeight;
    return Math.max(songs.offsetTop - PAST_END, Math.min(lowest + PAST_END, top));
  };

  const scroll = (seconds: number) => {
    const area = scroller.getBoundingClientRect();
    const above = area.top + (Number.parseFloat(getComputedStyle(scroller).scrollPaddingTop) || 0) + EDGE.size - y;
    const below = y - (Math.min(area.bottom, window.innerHeight) - EDGE.size);
    const depth = Math.min(1, Math.max(above, below, 0) / EDGE.size);
    const direction = above > below ? -1 : 1;
    hasLeftEdge ||= depth === 0;
    if (!hasLeftEdge && (y - startY) * direction < TREMBLE) return;
    scroller.scrollTop += direction * depth * EDGE.speed * seconds;
  };
  const place = () => {
    const songs = [...song.parentElement!.querySelectorAll<HTMLElement>(':scope > [data-song]')];
    const at = songs.indexOf(song);
    const top = topInList();
    for (const to of [at - 1, at + 1]) {
      const other = songs[to]?.lastElementChild as HTMLElement | undefined;
      if (!other || (to === traded.from && Math.abs(y - traded.y) < TREMBLE)) continue;
      // The smaller of the two decides, so that a long song can also reach the ends.
      const reach = Math.min(line.offsetHeight, other.offsetHeight) / 2;
      const hasPassed = to < at ? top + reach < middleOf(other) : top + line.offsetHeight - reach > middleOf(other);
      if (!hasPassed) continue;
      traded = { from: at, y };
      return onPlace(to);
    }
  };
  const draw = (now: number) => {
    // Another tab may have deleted it.
    if (!song.isConnected) return;
    const seconds = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (hasMoved) {
      scroll(seconds);
      place();
    }
    size += (full - size) * (1 - Math.exp(-seconds / 0.07));
    line.style.transform = `translateY(${topInList() - line.offsetTop}px) scale(${size})`;
    frame = requestAnimationFrame(draw);
  };
  let frame = 0;
  draw(last);

  return {
    follow(to: number) {
      y = to;
      hasMoved ||= Math.abs(to - startY) > TREMBLE;
    },
    /** Lets go: after the change, the song lands from where it was seen. */
    drop(change: () => void) {
      cancelAnimationFrame(frame);
      delete list.dataset.carrying;
      if (!song.isConnected) return change();
      // On the screen, because the change may scroll the list.
      const onScreen = (top: number) => top + topOf(list) - list.scrollTop;
      const seen = onScreen(topInList());
      change();
      line.style.transform = '';
      land(line, seen - onScreen(line.offsetTop), size);
    },
  };
}

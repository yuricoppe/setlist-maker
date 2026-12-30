import { useEffect, useRef, type RefObject } from 'react';
import { settle } from './listMotion';

type Handlers = {
  onSwipeLeft: (id: string) => void;
  onSwipeRight: (id: string) => void;
  onTap: (id: string) => void;
  /** Absent when there is nothing to pull. */
  onPull?: () => void;
};

/** How far a finger goes before it means a swipe or a pull, and how far a swipe goes to count. */
const START = 10;
const SWIPE = 72;
/** The list follows the finger more slowly than it moves, up to a limit. */
const PULL = { ratio: 0.6, enough: 52, limit: 96 };

/**
 * Swipes on a song and pulls on the list. The browser keeps scrolling and zooming: a touch belongs to a gesture only
 * after it moves sideways, or down from the very top. Touch events, because only they can take over a scroll midway.
 */
export function useListGestures(list: RefObject<HTMLElement | null>, pull: RefObject<HTMLElement | null>, handlers: Handlers) {
  const latest = useRef(handlers);
  useEffect(() => {
    latest.current = handlers;
  });

  useEffect(() => {
    const element = list.current;
    const indicator = pull.current;
    if (!element || !indicator) return;

    let doing: 'nothing' | 'waiting' | 'swiping' | 'pulling' = 'nothing';
    let start = { x: 0, y: 0 };
    let moved = 0;
    let band: HTMLElement | null = null;
    let canPull = false;

    const songOf = (target: EventTarget | null) => (target as Element).closest<HTMLElement>('[data-song]')?.dataset.song;
    const isOnControl = (target: EventTarget | null) => (target as Element).closest('button, input, form') !== null;
    const isAtTop = () => element.scrollTop <= 0 && (element.parentElement?.scrollTop ?? 0) <= 0;
    const showPull = (height: number) => {
      indicator.style.height = `${height}px`;
      indicator.toggleAttribute('data-ready', height > PULL.enough);
    };

    const finish = (isCancelled: boolean) => {
      const was = doing;
      doing = 'nothing';
      if (was === 'pulling') {
        const isEnough = moved > PULL.enough;
        showPull(0);
        if (isEnough && !isCancelled) latest.current.onPull?.();
      }
      if (was !== 'swiping' || !band) return;
      const [face, line, id] = [band, band.parentElement!, songOf(band)!];
      if (moved < -SWIPE && !isCancelled) return latest.current.onSwipeLeft(id);
      settle(face, () => delete line.dataset.swipe);
      if (moved > SWIPE && !isCancelled) latest.current.onSwipeRight(id);
    };
    const onStart = (event: TouchEvent) => {
      const touch = event.touches[0]!;
      if (event.touches.length > 1) return finish(true);
      if (isOnControl(event.target)) return;
      doing = 'waiting';
      moved = 0;
      start = { x: touch.clientX, y: touch.clientY };
      band = (event.target as Element).closest('.band');
      canPull = latest.current.onPull !== undefined && isAtTop();
    };
    const onMove = (event: TouchEvent) => {
      if (doing === 'nothing') return;
      const x = event.touches[0]!.clientX - start.x;
      const y = event.touches[0]!.clientY - start.y;
      if (doing === 'waiting') {
        if (band && Math.abs(x) > START && Math.abs(x) > Math.abs(y)) doing = 'swiping';
        else if (canPull && y > START / 2 && y > Math.abs(x)) doing = 'pulling';
        else if (Math.abs(y) > START) doing = 'nothing';
      }
      if (doing === 'swiping') {
        moved = x;
        band!.style.transform = `translateX(${x}px)`;
        band!.parentElement!.dataset.swipe = x < 0 ? 'left' : 'right';
      }
      if (doing === 'pulling') {
        moved = Math.max(0, Math.min(PULL.limit, y * PULL.ratio));
        showPull(moved);
      }
      if ((doing === 'swiping' || doing === 'pulling') && event.cancelable) event.preventDefault();
    };
    const onEnd = () => finish(false);
    const onCancel = () => finish(true);
    const onClick = (event: MouseEvent) => {
      const isOnBand = (event.target as Element).closest('.swipe') !== null;
      const isSelectingText = getSelection()?.isCollapsed === false;
      if (isOnBand && !isOnControl(event.target) && !isSelectingText) latest.current.onTap(songOf(event.target)!);
    };

    element.addEventListener('touchstart', onStart, { passive: true });
    element.addEventListener('touchmove', onMove, { passive: false });
    element.addEventListener('touchend', onEnd);
    element.addEventListener('touchcancel', onCancel);
    element.addEventListener('click', onClick);
    return () => {
      element.removeEventListener('touchstart', onStart);
      element.removeEventListener('touchmove', onMove);
      element.removeEventListener('touchend', onEnd);
      element.removeEventListener('touchcancel', onCancel);
      element.removeEventListener('click', onClick);
    };
  }, [list, pull]);
}

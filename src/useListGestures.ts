import { useEffect, useRef, type RefObject } from 'react';
import { carrySong } from './carrySong';
import { settle } from './listMotion';

type Handlers = {
  onSwipeLeft: (id: string) => void;
  onSwipeRight: (id: string) => void;
  onTap: (id: string) => void;
  /** A song comes loose from the list. */
  onLift: () => void;
  /** A song that is held is over another place of the list. */
  onCarry: (id: string, to: number) => void;
  onDrop: (id: string, isByHandle: boolean) => void;
  onPutBack: () => void;
  /** Absent when there is nothing to pull. */
  onPull?: () => void;
};

/** How far a finger goes before it means a swipe or a pull, and how far a swipe goes to count. */
const START = 10;
const SWIPE = 72;
/** Holding still: the song first yields, as a sign, and then comes loose from the list. */
const HOLD = { sign: 120, lift: 350 };
/** The list follows the finger more slowly than it moves, up to a limit. */
const PULL = { ratio: 0.6, enough: 52, limit: 96 };

/**
 * Swipes on a song, pulls on the list and songs carried to another place, by holding them or by the handle with a mouse. The browser keeps scrolling and zooming: a touch belongs to a gesture only
 * after it moves sideways, or down from the very top, or stays still for a moment. Touch events, because only they can take over a scroll midway.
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

    let doing: 'nothing' | 'waiting' | 'swiping' | 'pulling' | 'carrying' = 'nothing';
    let start = { x: 0, y: 0 };
    let moved = 0;
    let band: HTMLElement | null = null;
    let canPull = false;
    let carried: { id: string; isByHandle: boolean; song: ReturnType<typeof carrySong> } | null = null;
    let timers: number[] = [];
    let ignoresClick = false;
    let mouse = new AbortController();

    const songOf = (target: EventTarget | null) => (target as Element).closest<HTMLElement>('[data-song]')?.dataset.song;
    const isOnControl = (target: EventTarget | null) => (target as Element).closest('button:not(.handle), input, form') !== null;
    const isAtTop = () => element.scrollTop <= 0 && (element.parentElement?.scrollTop ?? 0) <= 0;
    const showPull = (height: number) => {
      indicator.style.height = `${height}px`;
      indicator.toggleAttribute('data-ready', height > PULL.enough);
    };

    const stopWaiting = () => {
      for (const timer of timers) clearTimeout(timer);
      timers = [];
      const line = band?.parentElement;
      if (line?.dataset.carry === 'pressed') delete line.dataset.carry;
    };
    const lift = (row: HTMLElement, y: number, isByHandle: boolean) => {
      const id = row.dataset.song!;
      latest.current.onLift();
      doing = 'carrying';
      element.dataset.carrying = isByHandle ? 'handle' : 'touch';
      carried = { id, isByHandle, song: carrySong(element, row, y, (to) => latest.current.onCarry(id, to)) };
    };
    /** Letting go over the song is not a tap on it. */
    const ignoreClick = () => {
      ignoresClick = true;
      setTimeout(() => (ignoresClick = false));
    };
    const finish = (isCancelled: boolean) => {
      const was = doing;
      doing = 'nothing';
      stopWaiting();
      if (was === 'carrying' && carried) {
        const { id, isByHandle, song } = carried;
        carried = null;
        song.drop(() => (isCancelled ? latest.current.onPutBack() : latest.current.onDrop(id, isByHandle)));
        ignoreClick();
      }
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
      if (doing === 'carrying') return;
      if (isOnControl(event.target)) return;
      doing = 'waiting';
      moved = 0;
      start = { x: touch.clientX, y: touch.clientY };
      band = (event.target as Element).closest('.band');
      canPull = latest.current.onPull !== undefined && isAtTop();
      const row = band?.closest<HTMLElement>('.swipe')?.closest<HTMLElement>('[data-song]');
      if (!row) return;
      timers = [
        window.setTimeout(() => (band!.parentElement!.dataset.carry = 'pressed'), HOLD.sign),
        window.setTimeout(() => {
          navigator.vibrate?.(10);
          lift(row, start.y, false);
          stopWaiting();
        }, HOLD.lift),
      ];
    };
    const onMove = (event: TouchEvent) => {
      if (doing === 'nothing') return;
      const x = event.touches[0]!.clientX - start.x;
      const y = event.touches[0]!.clientY - start.y;
      if (doing === 'waiting') {
        if (band && Math.abs(x) > START && Math.abs(x) > Math.abs(y)) doing = 'swiping';
        else if (canPull && y > START / 2 && y > Math.abs(x)) doing = 'pulling';
        else if (Math.abs(y) > START) doing = 'nothing';
        if (doing !== 'waiting') stopWaiting();
      }
      if (doing === 'carrying') carried!.song.follow(event.touches[0]!.clientY);
      if (doing === 'swiping') {
        moved = x;
        band!.style.transform = `translateX(${x}px)`;
        band!.parentElement!.dataset.swipe = x < 0 ? 'left' : 'right';
      }
      if (doing === 'pulling') {
        moved = Math.max(0, Math.min(PULL.limit, y * PULL.ratio));
        showPull(moved);
      }
      if (doing !== 'nothing' && doing !== 'waiting' && event.cancelable) event.preventDefault();
    };
    const onEnd = (event: TouchEvent) => {
      if (doing === 'carrying' && event.cancelable) event.preventDefault();
      finish(false);
    };
    const onCancel = () => finish(true);
    const onMouseDown = (event: MouseEvent) => {
      const row = (event.target as Element).closest('.handle')?.closest<HTMLElement>('[data-song]');
      if (!row || event.button !== 0 || doing !== 'nothing') return;
      event.preventDefault();
      lift(row, event.clientY, true);
      // Until the button is up, even when Escape has already ended the drag.
      mouse = new AbortController();
      const options = { signal: mouse.signal, capture: true };
      const letGo = (isCancelled: boolean) => {
        mouse.abort();
        finish(isCancelled);
        ignoreClick();
      };
      const follow = (move: MouseEvent) => {
        // The button went up where the page could not see it.
        if (move.buttons === 0) letGo(true);
        else carried?.song.follow(move.clientY);
      };
      document.addEventListener('mousemove', follow, options);
      document.addEventListener('mouseup', () => letGo(false), options);
      document.addEventListener('keydown', (key) => key.key === 'Escape' && finish(true), options);
      window.addEventListener('blur', (blur) => blur.target === window && finish(true), options);
    };
    // Holding a finger still also asks the phone for its own menu.
    const onContextMenu = (event: Event) => {
      if (doing !== 'nothing') event.preventDefault();
    };
    const onClick = (event: MouseEvent) => {
      if (ignoresClick) return;
      const isOnBand = (event.target as Element).closest('.swipe') !== null;
      const isSelectingText = getSelection()?.isCollapsed === false;
      if (isOnBand && !isOnControl(event.target) && !isSelectingText) latest.current.onTap(songOf(event.target)!);
    };

    element.addEventListener('touchstart', onStart, { passive: true });
    element.addEventListener('touchmove', onMove, { passive: false });
    element.addEventListener('touchend', onEnd);
    element.addEventListener('touchcancel', onCancel);
    element.addEventListener('click', onClick);
    element.addEventListener('mousedown', onMouseDown);
    element.addEventListener('contextmenu', onContextMenu);
    return () => {
      mouse.abort();
      finish(true);
      element.removeEventListener('touchstart', onStart);
      element.removeEventListener('touchmove', onMove);
      element.removeEventListener('touchend', onEnd);
      element.removeEventListener('touchcancel', onCancel);
      element.removeEventListener('click', onClick);
      element.removeEventListener('mousedown', onMouseDown);
      element.removeEventListener('contextmenu', onContextMenu);
    };
  }, [list, pull]);
}

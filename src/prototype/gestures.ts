import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import type { Setlist } from './model';

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Neighbours glide with no overshoot (touching bands would show a slit); the dropped row lands with a small one. */
const GLIDE = { duration: 240, easing: 'cubic-bezier(.2,.8,.2,1)' }; const LAND = { duration: 300, easing: 'cubic-bezier(.3,1.35,.5,1)' };

/** Whatever changes the order or the height of the list, every line travels from where it was seen to where it is now. */
export function useGlide(scroll: RefObject<HTMLElement | null>, dep: unknown) {
  const was = useRef(new Map<Element, number>());
  useLayoutEffect(() => {
    const now = new Map<Element, number>(); const still = calm();
    const lines = [...(scroll.current?.querySelectorAll<HTMLElement>('.list > li') ?? [])];
    const seen = lines.map((el) => new DOMMatrix(getComputedStyle(el).transform).m42);
    lines.forEach((el, i) => {
      now.set(el, el.offsetTop); const old = was.current.get(el);
      if (still || old === undefined || old === el.offsetTop || /drag|drop/.test(el.dataset.mode ?? '')) return;
      el.getAnimations().forEach((a) => a.id === 'glide' && a.cancel());
      el.animate([{ transform: `translateY(${old + seen[i] - el.offsetTop}px)` }, { transform: 'none' }], { ...GLIDE, id: 'glide' });
    });
    was.current = now;
  }, [dep, scroll]);
}

/** Swipe a row (left deletes, right edits) and, when `hold` is on, hold and drag it to reorder. */
export function useRowGestures(el: HTMLElement | null, s: Setlist, id: string, onEdit: () => void, hold: boolean) {
  const [mode, setMode] = useState<'idle' | 'press' | 'left' | 'right' | 'drag' | 'drop'>('idle');
  const live = useRef({ s, onEdit }); live.current = { s, onEdit };
  useEffect(() => {
    if (!el) return;
    const face = { get style() { return (el.querySelector<HTMLElement>('.face') ?? el).style; } };
    let m: 'none' | 'wait' | 'swipe' | 'drag' = 'none', x0 = 0, y0 = 0, y = 0, dx = 0, grab = 0, timer = 0, soon = 0, raf = 0, size = 1; let landing: Animation | null = null;
    const list = () => el.closest<HTMLElement>('.list')!;
    const scroller = () => el.closest<HTMLElement>('.scroll')!;
    const paint = () => {
      if (m !== 'drag') return;
      const sc = scroller().getBoundingClientRect();
      if (y < sc.top + 70) scroller().scrollTop -= 6; else if (y > sc.bottom - 70) scroller().scrollTop += 6;
      const top = list().getBoundingClientRect().top + el.offsetTop;
      const lift = calm() ? 1 : +(getComputedStyle(el).getPropertyValue('--lift') || 1.03); size += (lift - size) * 0.22;
      el.style.transform = `translateY(${y - grab - top}px) scale(${size})`;
      const rows = [...list().querySelectorAll<HTMLElement>('[data-song]')];
      const at = rows.indexOf(el); const mid = y - grab + el.offsetHeight / 2; const base = list().getBoundingClientRect().top;
      let to = at;
      if (at > 0 && mid < base + rows[at - 1].offsetTop + rows[at - 1].offsetHeight / 2) to = at - 1;
      else if (at < rows.length - 1 && mid > base + rows[at + 1].offsetTop + rows[at + 1].offsetHeight / 2) to = at + 1;
      if (to !== at) live.current.s.act.move(id, to);
      raf = requestAnimationFrame(paint);
    };
    const startDrag = () => { m = 'drag'; setMode('drag'); size = calm() ? 1 : 0.98; grab = y - el.getBoundingClientRect().top; landing?.cancel(); navigator.vibrate?.(10); live.current.s.act.gesture('mover'); raf = requestAnimationFrame(paint); };
    const end = (cancel = false) => {
      clearTimeout(timer); clearTimeout(soon); cancelAnimationFrame(raf);
      if (m === 'swipe') {
        if (!cancel && dx < -72) {
          const gone = () => { live.current.s.act.gesture('apagar'); live.current.s.act.remove(id); };
          m = 'none'; if (calm()) return gone();
          face.style.transform = 'translateX(-100%)'; setTimeout(gone, 170); return;
        }
        face.style.transform = '';
        if (!cancel && dx > 72) { live.current.s.act.gesture('editar'); live.current.onEdit(); }
      }
      if (m === 'drag') {
        const from = el.style.transform; el.style.transform = ''; m = 'none'; dx = 0;
        if (calm()) return setMode('idle');
        setMode('drop'); const a = landing = el.animate([{ transform: from }, { transform: 'none' }], LAND);
        a.onfinish = () => { if (landing === a) { landing = null; setMode('idle'); } }; return;
      }
      m = 'none'; dx = 0; setMode('idle');
    };
    const skip = (t: EventTarget | null) => (t as HTMLElement).closest?.('button:not([data-handle]),input,form');
    const ts = (e: TouchEvent) => {
      if (skip(e.target) || e.touches.length > 1) return end(true);
      m = 'wait'; x0 = e.touches[0].clientX; y0 = y = e.touches[0].clientY;
      if (hold) soon = window.setTimeout(() => m === 'wait' && setMode('press'), 120);
      if (hold) timer = window.setTimeout(() => m === 'wait' && startDrag(), 350);
    };
    const tm = (e: TouchEvent) => {
      if (m === 'none') return;
      y = e.touches[0].clientY; dx = e.touches[0].clientX - x0;
      if (m === 'wait') {
        if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(y - y0)) { clearTimeout(timer); clearTimeout(soon); m = 'swipe'; }
        else if (Math.abs(y - y0) > 10) { clearTimeout(timer); clearTimeout(soon); m = 'none'; setMode('idle'); return; }
      }
      if (m === 'swipe') { face.style.transform = `translateX(${dx}px)`; setMode(dx < 0 ? 'left' : 'right'); }
      if ((m === 'swipe' || m === 'drag') && e.cancelable) e.preventDefault();
    };
    const te = () => end(); const tc = () => end(true);
    const md = (e: MouseEvent) => {
      if (!hold || !(e.target as HTMLElement).closest('[data-handle]')) return;
      e.preventDefault(); y = e.clientY; startDrag();
      const mm = (ev: MouseEvent) => { y = ev.clientY; };
      const mu = () => { end(); removeEventListener('mousemove', mm); removeEventListener('mouseup', mu); };
      addEventListener('mousemove', mm); addEventListener('mouseup', mu);
    };
    const cm = (e: Event) => { if (m !== 'none') e.preventDefault(); };
    el.addEventListener('touchstart', ts, { passive: true }); el.addEventListener('touchmove', tm, { passive: false });
    el.addEventListener('touchend', te); el.addEventListener('touchcancel', tc); el.addEventListener('mousedown', md); el.addEventListener('contextmenu', cm);
    return () => { clearTimeout(timer); clearTimeout(soon); cancelAnimationFrame(raf); el.removeEventListener('touchstart', ts); el.removeEventListener('touchmove', tm); el.removeEventListener('touchend', te); el.removeEventListener('touchcancel', tc); el.removeEventListener('mousedown', md); el.removeEventListener('contextmenu', cm); };
  }, [id, hold, el]);
  return mode;
}

/** Pull the list down past the top to create a Música there. */
export function usePull(ref: RefObject<HTMLElement | null>, onPull: () => void) {
  const [pull, setPull] = useState(0);
  const cb = useRef(onPull); cb.current = onPull;
  useEffect(() => {
    const el = ref.current; if (!el) return;
    let y0 = 0, x0 = 0, on = false, d = 0;
    const ts = (e: TouchEvent) => { on = el.scrollTop <= 0 && e.touches.length === 1; y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; d = 0; };
    const tm = (e: TouchEvent) => {
      if (!on || e.defaultPrevented) return;
      const dy = e.touches[0].clientY - y0;
      if (d === 0 && (dy < 6 || Math.abs(e.touches[0].clientX - x0) > dy)) { if (dy < -6) on = false; return; }
      d = Math.max(0, Math.min(96, dy * 0.6)); if (e.cancelable) e.preventDefault(); setPull(d);
    };
    const te = () => { if (on && d > 52) cb.current(); d = 0; on = false; setPull(0); };
    el.addEventListener('touchstart', ts, { passive: true }); el.addEventListener('touchmove', tm, { passive: false }); el.addEventListener('touchend', te); el.addEventListener('touchcancel', te);
    return () => { el.removeEventListener('touchstart', ts); el.removeEventListener('touchmove', tm); el.removeEventListener('touchend', te); el.removeEventListener('touchcancel', te); };
  }, [ref]);
  return pull;
}

import { useEffect } from 'react';

/**
 * Keeps the app inside the part of the screen that the phone's keyboard leaves free, so the verdict stays on top and
 * only the list scrolls. Safari on the iPhone lays the keyboard over the page instead of shrinking it.
 */
export function useVisibleArea() {
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const root = document.documentElement;
    let height = viewport.height;
    const isZoomed = () => Math.abs(viewport.scale - 1) > 0.01;
    const update = () => {
      const covered = window.innerHeight - viewport.height > 1;
      if (isZoomed() || !covered) {
        root.style.removeProperty('--visible-height');
        root.style.removeProperty('--visible-top');
        return;
      }
      root.style.setProperty('--visible-height', `${viewport.height}px`);
      root.style.setProperty('--visible-top', `${viewport.offsetTop}px`);
    };
    const resize = () => {
      update();
      const shrank = viewport.height < height;
      height = viewport.height;
      // Only for the keyboard opening. Zooming, turning the phone back or closing the keyboard must not move the list.
      if (!shrank || isZoomed()) return;
      document.activeElement?.closest('form')?.scrollIntoView({ block: 'nearest' });
    };
    viewport.addEventListener('resize', resize);
    viewport.addEventListener('scroll', update);
    return () => {
      viewport.removeEventListener('resize', resize);
      viewport.removeEventListener('scroll', update);
    };
  }, []);
}

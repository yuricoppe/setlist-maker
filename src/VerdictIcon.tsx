import type { Verdict } from './rules';

const SHAPES: Record<Verdict['kind'], { viewBox: string; path: string }> = {
  over: { viewBox: '8 0 8 24', path: 'M12 4v10M12 19.5v.01' },
  onTime: { viewBox: '0 0 24 24', path: 'M4 12.5l5.5 5.5L20 6.5' },
  left: { viewBox: '0 0 24 24', path: 'M12 5v14M5 12l7 7 7-7' },
};

export function VerdictIcon({ kind }: { kind: Verdict['kind'] }) {
  return (
    <svg viewBox={SHAPES[kind].viewBox} aria-hidden="true">
      <path d={SHAPES[kind].path} />
    </svg>
  );
}

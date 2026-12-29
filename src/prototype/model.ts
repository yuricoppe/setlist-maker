import { useMemo, useRef, useState } from 'react';

export type Song = { id: string; name: string; dur?: number; note?: string };
export type StateKey = keyof typeof STATES;
export const STATES = {
  passa: 'Passa', sobra: 'Sobram', notempo: 'No tempo', parcial: 'Parcial', semtempo: 'Sem tempo do show', vazia: 'Vazia', erro: 'Erro de duração',
  naosalvo: 'Não salvo', desfazer: 'Desfazer', editar: 'Em edição', colar: 'Conferência', colarvazio: 'Conferência sem músicas', mover: 'Mover para', copia: 'Cópia recusada',
  ilegivel: 'Dados ilegíveis', apagada: 'Apagada em outra aba',
} as const;

const D: [string, number, string?][] = [
  ['Abertura', 135], ['Noite de Neon', 222], ['Asfalto Quente', 198, 'capo na 2'], ['Último Trem pra Casa', 245], ['Segunda-feira', 210],
  ['Coração de Garagem', 263, 'emenda na próxima'], ['Volta e Meia', 187], ['O Dia em que a Cidade Inteira Parou pra Ouvir', 301], ['Maré', 226, 'afinar em ré'],
  ['Telhado', 214], ['Quarto 345', 239], ['Fio Desencapado', 192], ['Sal na Boca', 278, 'só voz e violão'], ['Corre', 205], ['Até o Sol Raiar', 305],
];
let n = 0;
const id = () => `s${++n}`;
const demo = (): Song[] => D.map(([name, dur, note]) => ({ id: id(), name, dur, note }));

export const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
export const human = (s: number) => { const m = Math.round(s / 60); return m < 60 ? `${m} min` : `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}`; };

export function parseDur(t: string): number | undefined | null {
  const v = t.trim();
  if (!v) return undefined;
  let m = v.match(/^(\d{1,3})[:. ](\d{2})$/) ?? v.match(/^(\d{1,2})(\d{2})$/);
  if (m) return +m[2] < 60 ? +m[1] * 60 + +m[2] : null;
  m = v.match(/^(\d{1,2})$/);
  return m && +m[1] ? +m[1] * 60 : null;
}
export function parseList(text: string): Omit<Song, 'id'>[] {
  return text.split('\n').map((l) => l.trim()).filter((l) => l && !/^\*.*\*$/.test(l)).map((l) => {
    const c = l.replace(/^(\d+\s*[.)-]\s*|[-•*]\s*)/, '');
    const m = c.match(/^(.+?)\s+[-–]?\s*(\d{1,2}[:.]\d{2}|--:--)(?:\s+(.*))?$/);
    return m ? { name: m[1], dur: parseDur(m[2]) ?? undefined, note: m[3] || undefined } : { name: c };
  }).filter((s) => s.name && /\p{L}|\d/u.test(s.name));
}

export function useSetlist(state: StateKey) {
  const [songs, setSongs] = useState<Song[]>(() => {
    if (state === 'vazia') return [];
    const s = demo();
    if (state === 'parcial') { delete s[3].dur; delete s[8].dur; delete s[11].dur; }
    return s;
  });
  const [limit, setLimit] = useState<number | undefined>(state === 'semtempo' || state === 'vazia' ? undefined : state === 'sobra' ? 70 : state === 'notempo' ? 65 : state === 'parcial' ? 60 : 55);
  const [gap, setGap] = useState(30);
  const [name, setName] = useState(state === 'vazia' ? 'Setlist sem nome' : 'Sexta no bar');
  const [undo, setUndo] = useState<{ song: Song; at: number } | null>(state === 'desfazer' ? { song: { id: id(), name: 'Bis Improvisado', dur: 200 }, at: 4 } : null);
  const [said, say] = useState('');
  const [hint, setHint] = useState('');
  const used = useRef(new Set<string>());

  const calc = useMemo(() => {
    let t = 0;
    const cap = limit === undefined ? undefined : limit * 60;
    const rows = songs.map((song, i) => {
      const start = t; const end = start + (song.dur ?? 0); t = end + (i < songs.length - 1 ? gap : 0);
      return { song, i, start, end, atLeast: songs.slice(0, i).some((x) => x.dur === undefined), over: cap !== undefined && end > cap };
    });
    // Once one Música is out, everything after it is out.
    const first = rows.findIndex((r) => r.over);
    if (first >= 0) rows.forEach((r, i) => (r.over = i >= first));
    const span = Math.max(cap ?? 0, limit === undefined ? t : 0, 1);
    return { rows: rows.map((r) => ({ ...r, heat: Math.min(1, r.start / span) })), total: t, missing: songs.filter((s) => s.dur === undefined).length, firstOver: first };
  }, [songs, limit, gap]);

  const verdict = useMemo(() => {
    if (limit === undefined) return null;
    const left = limit * 60 - calc.total;
    if (left < 0) return { kind: 'over' as const, word: 'Passa', value: human(Math.ceil(-left / 60) * 60) };
    if (left <= 120) return { kind: 'on' as const, word: calc.missing ? 'Sobram até' : 'No tempo', value: calc.missing ? human(Math.floor(left / 60) * 60) : '' };
    return { kind: 'left' as const, word: calc.missing ? 'Sobram até' : 'Sobram', value: human(Math.floor(left / 60) * 60) };
  }, [limit, calc]);

  const act = {
    add(s: Omit<Song, 'id'>[], at?: number) {
      setSongs((p) => { const c = [...p]; c.splice(at ?? p.length, 0, ...s.map((x) => ({ ...x, id: id() }))); return c; });
      setUndo(null); say(s.length === 1 ? `${s[0].name} adicionada, posição ${(at ?? songs.length) + 1} de ${songs.length + 1}` : `${s.length} músicas adicionadas`);
    },
    edit(i: string, s: Partial<Song>) { setSongs((p) => p.map((x) => (x.id === i ? { ...x, ...s } : x))); setUndo(null); },
    remove(i: string) { const at = songs.findIndex((x) => x.id === i); setUndo({ song: songs[at], at }); setSongs((p) => p.filter((x) => x.id !== i)); say(`${songs[at].name} saiu da setlist.`); },
    restore() { if (!undo) return; setSongs((p) => { const c = [...p]; c.splice(undo.at, 0, undo.song); return c; }); say(`${undo.song.name} voltou para a setlist`); setUndo(null); },
    move(i: string, to: number) {
      setSongs((p) => { const from = p.findIndex((x) => x.id === i); const c = [...p]; const [s] = c.splice(from, 1); c.splice(Math.max(0, Math.min(p.length - 1, to)), 0, s); return c; });
      const s = songs.find((x) => x.id === i); say(`${s?.name}, posição ${Math.max(0, Math.min(songs.length - 1, to)) + 1} de ${songs.length}`);
    },
    // A hint shows after the visible path, once, and never after the gesture was used.
    visible(g: 'apagar' | 'editar' | 'mover' | 'criar') {
      if (used.current.has(g)) return; used.current.add(g);
      setHint({ apagar: 'Dá para deslizar para a esquerda para apagar.', editar: 'Dá para deslizar para a direita para editar.', mover: 'Dá para segurar a faixa e arrastar.', criar: 'Dá para puxar a lista para baixo para criar uma música no topo.' }[g]);
    },
    gesture(g: string) { used.current.add(g); setHint(''); },
  };
  return { songs, ...calc, verdict, limit, setLimit, gap, setGap, name, setName, undo, setUndo, said, say, hint, setHint, act };
}
export type Setlist = ReturnType<typeof useSetlist>;
export type Row = Setlist['rows'][number];

export const lerp = (stops: string[], t: number) => {
  const x = Math.min(0.9999, Math.max(0, t)) * (stops.length - 1); const i = Math.floor(x); const f = x - i;
  const c = (h: string) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16));
  const [a, b] = [c(stops[i]), c(stops[i + 1])];
  return '#' + a.map((v, k) => Math.round(v + (b[k] - v) * f).toString(16).padStart(2, '0')).join('');
};

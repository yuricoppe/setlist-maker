import { useEffect, useRef, useState, type RefObject } from 'react';
import { flushSync } from 'react-dom';
import { Button, GridList, GridListItem, useDragAndDrop } from 'react-aria-components';
import { useGlide, useRowGestures, usePull } from './gestures';
import { lerp, mmss, STATES, useSetlist, type Row, type Setlist, type StateKey } from './model';
import { Actions, asText, Back, Composer, Dialogs, EditForm, Empty, Grip, Handle, Interval, Name, Notices, RowMenu, Sheet, ShowTime, Tip, Total, VIcon, type P, type Ui } from './parts';
import ramps from './ramps.json';

const NAMES = { D: 'Fita do tempo 2', A: 'Cartaz quente', B: 'Fita do tempo', C: 'Letreiro' } as const;
type V = keyof typeof NAMES;
const PASTE = '*Sexta no bar*\n1. Abertura 2:15\n2. Noite de Neon 3:42\n3. Asfalto Quente 3.18 capo na 2\n4. Blink 182\n5. Maré 3:46\n6. Quarto 345';
const color = (v: V, r: Row) => lerp(ramps[v].stops, r.heat);

type RP = P & { r: Row };
const Text = ({ r }: { r: Row }) => <><span className="n" aria-hidden>{r.i + 1}</span><span className="t"><span className="song">{r.song.name}</span>{r.song.note && <span className="note">{r.song.note}</span>}</span><span className={r.song.dur === undefined ? 'd none' : 'd'}>{r.song.dur === undefined ? 'sem duração' : mmss(r.song.dur)}</span></>;
/** v2: when a Música starts (clock, 0h06) never looks like how long it is (3:42 min). */
const hhmm = (s: number) => { const m = Math.floor(s / 60); return `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}`; };
const Clock = () => <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden><circle cx="8" cy="8" r="6.6" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M8 4.4V8l2.6 1.6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;
const Text2 = ({ r }: { r: Row }) => <><span className="at"><Clock /><span className="sr">{r.atLeast ? 'Começa depois de ' : 'Começa em '}</span>{hhmm(r.start)}{r.atLeast && <span aria-hidden>+</span>}</span><span className="t"><span className="song">{r.song.name}</span>{r.song.note && <span className="note">{r.song.note}</span>}</span><span className={r.song.dur === undefined ? 'd none' : 'd'}>{r.song.dur === undefined ? 'sem duração' : <>{mmss(r.song.dur)}<small> min</small></>}</span></>;
const Under = () => <><span className="under l" aria-hidden>Editar</span><span className="under r" aria-hidden>Apagar</span></>;
const tapEdit = (ui: Ui, id: string) => (e: React.MouseEvent) => { if (!(e.target as HTMLElement).closest('button,input,form')) ui.setEdit(id); };

function Band({ r, s, ui, v, style }: RP & { v: V; style?: React.CSSProperties }) {
  const [el, ref] = useState<HTMLElement | null>(null); const editing = ui.edit === r.song.id;
  const mode = useRowGestures(el, s, r.song.id, () => ui.setEdit(r.song.id), true);
  return (
    <li ref={ref} data-song={r.song.id} className="row" data-mode={mode} data-over={r.over || undefined} style={{ ...style, ['--c' as string]: r.over ? '#000' : color(v, r) }}>
      <Under />
      {editing ? <div className="face"><EditForm {...{ r, s, ui }} /></div> : <div className="face" onClick={tapEdit(ui, r.song.id)}>{v === 'D' ? <Text2 r={r} /> : <Text r={r} />}<Handle r={r} s={s} /><RowMenu {...{ r, s, ui }} /></div>}
    </li>
  );
}
const Cut = ({ s }: { s: Setlist }) => <li className="cut" key="cut"><span>Fim dos {s.limit} min</span></li>;
const withCut = (s: Setlist, f: (r: Row) => React.ReactNode) => s.rows.flatMap((r) => (r.i === s.firstOver ? [<Cut key="cut" s={s} />, f(r)] : [f(r)]));

function Pull({ px }: { px: number }) { return <div className="pull" aria-hidden style={{ height: px }}><span>{px > 52 ? 'Solte para criar no topo' : 'Puxe para criar no topo'}</span></div>; }
function useTop(ui: Ui, s: Setlist): [RefObject<HTMLDivElement | null>, number] {
  const ref = useRef<HTMLDivElement>(null);
  const px = usePull(ref, () => { ui.setToTop(true); s.act.gesture('criar'); document.querySelector<HTMLInputElement>('[data-composer]')?.focus(); });
  return [ref, px];
}
const Verdict = ({ s, big }: { s: Setlist; big?: boolean }) => s.verdict ? <p className={`verdict ${s.verdict.kind}`} data-big={big || undefined} style={{ ['--len' as string]: `${s.verdict.word} ${s.verdict.value}`.length }}><VIcon kind={s.verdict.kind} /><span>{s.verdict.word} <b>{s.verdict.value}</b></span></p> : null;

/** A, Cartaz quente: the verdict is the headline of a gig poster and every song is an equal band of ink on hot colour. */
function VariantA({ s, ui, state }: P & { state: StateKey }) {
  const [ref, px] = useTop(ui, s);
  return (<div className="col">
    <header className="top"><div className="bar"><Back ui={ui} /><Name s={s} /></div>
      <Verdict s={s} big /><p className="facts"><Total s={s} />{s.limit !== undefined && ' de '}<ShowTime s={s} /><Interval s={s} /></p></header>
    <Composer {...{ s, ui }} />
    <Notices {...{ s, ui, state }} />
    <div className="scroll" ref={ref}><Pull px={px} />{s.songs.length ? <ol className="list" aria-label="Músicas">{withCut(s, (r) => <Band key={r.song.id} {...{ r, s, ui }} v="A" />)}</ol> : <Empty ui={ui} />}</div>
    <Actions {...{ s, ui }} />
  </div>);
}

/** B, Fita do tempo: the list is the show itself. A song is as tall as it is long, the Intervalo is the gap, and the show ends at a line you can see. */
function VariantB({ s, ui, state }: P & { state: StateKey }) {
  const [ref, px] = useTop(ui, s); const k = 15 / 60;
  return (<div className="col">
    <header className="top"><div className="bar"><Back ui={ui} /></div><Name s={s} /></header>
    <div className="scroll" ref={ref}><Pull px={px} />{s.songs.length ? <ol className="list" aria-label="Músicas" style={{ ['--gap' as string]: `${Math.min(24, s.gap * k)}px` }}>{withCut(s, (r) =>
      <Band key={r.song.id} {...{ r, s, ui }} v="B" style={{ minHeight: Math.max(44, (r.song.dur ?? 0) * k), ['--at' as string]: `"${mmss(r.start)}"` }} />)}</ol> : <Empty ui={ui} />}</div>
    <Notices {...{ s, ui, state }} />
    <div className="dock"><div className="sum"><Verdict s={s} big /><p className="facts"><Total s={s} />{s.limit !== undefined && ' de '}<ShowTime s={s} /><Interval s={s} /></p></div><Composer {...{ s, ui }} /><Actions {...{ s, ui }} /></div>
  </div>);
}

/** D, Fita do tempo 2: B after the owner's round. Full-bleed touching bands with the start time inside, so the whole line moves; A's headline on top; adding opens at the end of the list. */
function VariantD({ s, ui, state }: P & { state: StateKey }) {
  const [open, setOpen] = useState(ui.error || !s.songs.length); const k = 15 / 60; const ref = useRef<HTMLDivElement>(null); const btn = useRef<HTMLButtonElement>(null);
  const px = usePull(ref, () => { flushSync(() => { setOpen(false); ui.setToTop(true); }); s.act.gesture('criar'); document.querySelector<HTMLInputElement>('[data-composer]')?.focus(); });
  useGlide(ref, s.rows);
  const toEnd = () => { const e = ref.current; if (e) e.scrollTop = e.scrollHeight; };
  const toggle = () => { const next = !open; flushSync(() => { setOpen(next); ui.setToTop(false); }); if (next) { document.querySelector<HTMLInputElement>('[data-composer]')?.focus(); toEnd(); } };
  const n = useRef(s.songs.length); useEffect(() => { if (open && s.songs.length > n.current) toEnd(); n.current = s.songs.length; }, [s.songs.length, open]);
  useEffect(() => { if (ui.error) toEnd(); }, []);
  return (<div className="col">
    <header className="top"><div className="bar"><Back ui={ui} /><Name s={s} /></div>
      <Verdict s={s} big /><p className="facts"><Total s={s} />{s.limit !== undefined && ' de '}<ShowTime s={s} /><Interval s={s} /></p></header>
    <Notices {...{ s, ui, state }} />
    <div className="scroll" ref={ref}><Pull px={px} />
      {ui.toTop && <div className="adder" onKeyDown={(e) => e.key === 'Escape' && ui.setToTop(false)}><Composer {...{ s, ui }} onDone={() => setTimeout(() => document.querySelector<HTMLElement>('[data-more]')?.focus())} /><button className="toggle" onClick={() => ui.setToTop(false)}>Fechar</button></div>}
      {s.songs.length ? <ol className="list" aria-label="Músicas">{withCut(s, (r) =>
        <Band key={r.song.id} {...{ r, s, ui }} v="D" style={{ ['--h' as string]: `${Math.max(48, ((r.song.dur ?? 0) + (r.i < s.songs.length - 1 ? s.gap : 0)) * k)}px` }} />)}</ol> : <Empty ui={ui} />}
      {!ui.toTop && <div className="adder" onKeyDown={(e) => { if (e.key === 'Escape' && open && s.songs.length) { setOpen(false); btn.current?.focus(); } }}>
        {open && <div id="adder"><Composer {...{ s, ui }} /></div>}
        {s.songs.length > 0 && <button ref={btn} className="toggle" aria-expanded={open} aria-controls={open ? 'adder' : undefined} onClick={toggle}>{open ? 'Fechar' : <><span aria-hidden>+</span>Adicionar música</>}</button>}</div>}
    </div>
    <Actions {...{ s, ui }} />
  </div>);
}

function Sign({ r, s, ui }: RP) {
  const [el, ref] = useState<HTMLElement | null>(null); const editing = ui.edit === r.song.id; const label = `Mover ${r.song.name}`;
  const mode = useRowGestures(el, s, r.song.id, () => ui.setEdit(r.song.id), false);
  return (
    <GridListItem id={r.song.id} textValue={r.song.name} className="row" data-over={r.over || undefined} style={{ ['--c' as string]: r.over ? '#a8a2a0' : color('C', r) }}>
      <div ref={ref} className="swipe" data-mode={mode}><Under />
        {editing ? <div className="face"><EditForm {...{ r, s, ui }} /></div> : <div className="face" onClick={tapEdit(ui, r.song.id)}><Text r={r} /><Tip text={label}><Button slot="drag" className="handle" aria-label={label}><Grip /></Button></Tip><RowMenu {...{ r, s, ui }} /></div>}
      </div>
    </GridListItem>
  );
}
/** C, Letreiro: no bands. Names glow on a black stage, and one bar at thumb height shows the whole show against its time. */
function VariantC({ s, ui, state }: P & { state: StateKey }) {
  const [ref, px] = useTop(ui, s); const [open, setOpen] = useState(ui.error); const show = open || ui.toTop;
  const { dragAndDropHooks } = useDragAndDrop({
    getItems: (keys) => [...keys].map((k) => ({ 'text/plain': s.songs.find((x) => x.id === k)?.name ?? '' })),
    onReorder: (e) => { const k = String([...e.keys][0]); const from = s.songs.findIndex((x) => x.id === k); let to = s.songs.findIndex((x) => x.id === e.target.key) + (e.target.dropPosition === 'after' ? 1 : 0); if (from < to) to--; s.act.move(k, to); s.act.gesture('mover'); },
  });
  const span = Math.max(s.total, (s.limit ?? 0) * 60, 1);
  return (<div className="col">
    <header className="top"><div className="bar"><Back ui={ui} /></div><Name s={s} /></header>
    <div className="scroll" ref={ref}><Pull px={px} />{s.songs.length ? <GridList className="list" aria-label="Músicas" items={s.rows.map((r) => ({ ...r, id: r.song.id }))} dependencies={[ui.edit, s]} dragAndDropHooks={dragAndDropHooks}>{(r) => <Sign key={r.song.id} {...{ r, s, ui }} />}</GridList> : <Empty ui={ui} />}</div>
    <Notices {...{ s, ui, state }} />
    <div className="dock">
      <Verdict s={s} big />
      {s.songs.length > 0 && <div className="strip" aria-hidden>{s.rows.map((r) => <i key={r.song.id} data-over={r.over || undefined} style={{ width: `${((r.song.dur ?? 0) / span) * 100}%`, background: r.over ? undefined : color('C', r) }} />)}{s.limit !== undefined && <u style={{ left: `${((s.limit * 60) / span) * 100}%` }} />}</div>}
      <p className="facts"><Total s={s} />{s.limit !== undefined && ' de '}<ShowTime s={s} /><Interval s={s} /></p>
      {show ? <Composer {...{ s, ui }} /> : <button className="btn solid add" onClick={() => { setOpen(true); setTimeout(() => document.querySelector<HTMLInputElement>('[data-composer]')?.focus()); }}>Adicionar música</button>}
      <Actions {...{ s, ui }} />
    </div>
  </div>);
}

const LISTS = [['Sexta no bar', '15 músicas, passa 9 min', '2 jan'], ['Festival da Praça', '9 músicas, no tempo', '17 jan'], ['Aniversário da Lia (cópia)', '12 músicas, sobram 6 min', ''], ['Ensaio aberto', '6 músicas', '28 nov']];
const Lists = ({ v, ui }: { v: V; ui: Ui }) => (<div className="col lists"><header className="top"><h1>Minhas setlists</h1></header><div className="scroll"><ol className="list">{LISTS.map(([a, b, d], i) => <li className="row" key={a} style={{ ['--c' as string]: lerp(ramps[v].stops, i / 6) }}><button className="face" onClick={() => ui.screen('')}><span className="t"><span className="song">{a}</span><span className="note">{b}</span></span><span className="d">{d}</span></button></li>)}</ol></div><div className="actions"><p className="local">Suas setlists ficam só neste aparelho.</p><button className="btn solid">Nova setlist</button></div></div>);
const Block = ({ text, a, b }: { text: string; a: string; b: string }) => <div className="col"><div className="block" role="alert"><h1>{text}</h1><div className="acts"><button className="btn solid">{a}</button><button className="btn">{b}</button></div></div></div>;

function Screen({ v, state, scr, go }: { v: V; state: StateKey; scr: string; go(k: string, x: string): void }) {
  const s = useSetlist(state);
  const [edit, setEdit] = useState<string | null>(state === 'editar' ? s.songs[2].id : null);
  const [dialog, setDialog] = useState<Ui['dialog']>(state === 'colar' || state === 'colarvazio' ? 'colar' : state === 'mover' ? 'mover' : state === 'copia' ? 'copia' : null);
  const [moving, setMoving] = useState<string | null>(s.songs[4]?.id ?? null); const [pasted, setPasted] = useState(state === 'colar' ? PASTE : state === 'colarvazio' ? '---\n...' : '');
  const [toTop, setToTop] = useState(false); const [copied, setCopied] = useState(false);
  const ui: Ui = { edit, setEdit, dialog, setDialog, moving, setMoving, pasted, setPasted, toTop, setToTop, copied, error: state === 'erro', screen: (x) => go('screen', x),
    copy() { (navigator.clipboard?.writeText(asText(s)) ?? Promise.reject()).then(() => { setCopied(true); s.say('Setlist copiada'); setTimeout(() => setCopied(false), 2000); }).catch(() => setDialog('copia')); } };
  const Var = { D: VariantD, A: VariantA, B: VariantB, C: VariantC }[v];
  return (<main className={`stage v-${v} ${scr}`}>
    {scr === 'listas' ? <Lists v={v} ui={ui} /> : state === 'ilegivel' ? <Block text="Não consegui abrir suas setlists salvas." a="Baixar os dados" b="Começar do zero" /> : state === 'apagada' ? <Block text="Esta setlist foi apagada em outra aba." a="Restaurar" b="Minhas setlists" /> : <Var {...{ s, ui, state }} />}
    {scr !== 'listas' && <aside className="side" aria-label="Folha de palco"><div className="sidebar"><button className="btn closer" onClick={() => go('screen', '')}>Voltar</button><button className="btn solid" onClick={() => print()}>Imprimir</button></div><Sheet s={s} /></aside>}
    <Dialogs {...{ s, ui }} cls={`v-${v}`} />
    <div className="sr" role="status">{s.said}</div><div className="sr" role="status">{s.verdict && `${s.verdict.word} ${s.verdict.value}`}</div>
  </main>);
}

export function Prototype() {
  const [q, setQ] = useState(() => new URLSearchParams(location.search));
  const go = (k: string, x: string) => setQ((p) => { const c = new URLSearchParams(p); if (x) c.set(k, x); else c.delete(k); history.replaceState(null, '', `?${c}`); return c; });
  const v = (q.get('variant') as V) in NAMES ? (q.get('variant') as V) : 'D'; const state = (q.get('state') ?? 'passa') in STATES ? ((q.get('state') ?? 'passa') as StateKey) : 'passa';
  const keys = Object.keys(NAMES) as V[]; const step = (d: number) => go('variant', keys[(keys.indexOf(v) + d + keys.length) % keys.length]);
  useEffect(() => {
    const f = (e: KeyboardEvent) => { if ((e.target as HTMLElement).closest('input,textarea,[role=menu],[role=dialog],.row')) return; if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); };
    addEventListener('keydown', f); return () => removeEventListener('keydown', f);
  });
  useEffect(() => { document.body.className = `v-${v}`; }, [v]);
  return (<>
    {q.get('bar') !== '0' && <nav className="proto" aria-label="Protótipo"><button onClick={() => step(-1)} aria-label="Direção anterior">←</button><b>{v} · {NAMES[v]}</b><button onClick={() => step(1)} aria-label="Próxima direção">→</button><select aria-label="Estado" value={state} onChange={(e) => go('state', e.target.value)}>{Object.entries(STATES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></nav>}
    <Screen key={v + state} v={v} state={state} scr={q.get('screen') ?? ''} go={go} />
  </>);
}

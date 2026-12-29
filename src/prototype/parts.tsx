import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Button, Dialog, DialogTrigger, Group, Heading, Input, Label, Menu, MenuItem, MenuTrigger, Modal, ModalOverlay, NumberField, Popover, Tooltip, TooltipTrigger } from 'react-aria-components';
import { mmss, parseDur, parseList, type Row, type Setlist } from './model';

export type Ui = { edit: string | null; setEdit(i: string | null): void; dialog: null | 'colar' | 'mover' | 'copia'; setDialog(d: Ui['dialog']): void; moving: string | null; setMoving(i: string | null): void; pasted: string; setPasted(t: string): void; screen(s: string): void; toTop: boolean; setToTop(b: boolean): void; copied: boolean; copy(): void; error: boolean };
export type P = { s: Setlist; ui: Ui };

export const Tip = ({ text, children }: { text: string; children: ReactNode }) => <TooltipTrigger delay={300}>{children}<Tooltip className="tip">{text}</Tooltip></TooltipTrigger>;

export function RowMenu({ r, s, ui }: P & { r: Row }) {
  const { song, i } = r; const label = `Mais ações para ${song.name}`;
  return (
    <MenuTrigger>
      <Tip text={label}><Button className="more" aria-label={label} data-more={song.id}><svg viewBox="0 0 20 20" width="20" height="20" aria-hidden><g fill="currentColor"><circle cx="4" cy="10" r="1.8" /><circle cx="10" cy="10" r="1.8" /><circle cx="16" cy="10" r="1.8" /></g></svg></Button></Tip>
      <Popover className="pop" placement="bottom end">
        <Menu className="menu" disabledKeys={[...(i === 0 ? ['up'] : []), ...(i === s.songs.length - 1 ? ['down'] : [])]} onAction={(k) => {
          if (k === 'edit') { ui.setEdit(song.id); s.act.visible('editar'); }
          if (k === 'up') { s.act.move(song.id, i - 1); s.act.visible('mover'); }
          if (k === 'down') { s.act.move(song.id, i + 1); s.act.visible('mover'); }
          if (k === 'to') { ui.setMoving(song.id); ui.setDialog('mover'); }
          if (k === 'del') { s.act.remove(song.id); s.act.visible('apagar'); }
        }}>
          <MenuItem id="edit">Editar</MenuItem><MenuItem id="up">Subir</MenuItem><MenuItem id="down">Descer</MenuItem><MenuItem id="to">Mover para a posição…</MenuItem><MenuItem id="del" className="danger">Apagar</MenuItem>
        </Menu>
      </Popover>
    </MenuTrigger>
  );
}

export const Grip = () => <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden><path d="M4 7h12M4 13h12" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>;

/** Keyboard handle: Enter picks up, arrows move, Enter drops, Esc cancels. */
export function Handle({ r, s }: { r: Row; s: Setlist }) {
  const [from, setFrom] = useState<number | null>(null); const label = `Mover ${r.song.name}`;
  return (
    <Tip text={label}>
      <Button className="handle" data-handle="" data-held={from !== null || undefined} aria-label={label} onBlur={() => setFrom(null)}
        onPress={(e) => { if (e.pointerType !== 'keyboard' && e.pointerType !== 'virtual') return; if (from === null) { setFrom(r.i); s.say(`${r.song.name}, posição ${r.i + 1} de ${s.songs.length}`); } else setFrom(null); }}
        onKeyDown={(e) => {
          if (from === null) return;
          if (e.key === 'ArrowUp') s.act.move(r.song.id, r.i - 1); if (e.key === 'ArrowDown') s.act.move(r.song.id, r.i + 1);
          if (e.key === 'Escape') { s.act.move(r.song.id, from); setFrom(null); }
        }}><Grip /></Button>
    </Tip>
  );
}

export function EditForm({ r, s, ui }: P & { r: Row }) {
  const [err, setErr] = useState(false); const { song } = r;
  return (
    <form className="edit" aria-label={`Editar ${song.name}`} onKeyDown={(e) => e.key === 'Escape' && ui.setEdit(null)} onSubmit={(e) => {
      e.preventDefault(); const f = new FormData(e.currentTarget); const dur = parseDur(String(f.get('dur')));
      if (dur === null) return setErr(true);
      s.act.edit(song.id, { name: String(f.get('name')).trim() || song.name, dur, note: String(f.get('note')).trim() || undefined }); ui.setEdit(null);
    }}>
      <label className="grow">Nome<input name="name" defaultValue={song.name} autoFocus /></label>
      <label className="dur">Duração<input name="dur" inputMode="text" defaultValue={song.dur === undefined ? '' : mmss(song.dur)} aria-invalid={err || undefined} aria-describedby={err ? 'edit-err' : undefined} /></label>
      <label className="full">Anotação<input name="note" defaultValue={song.note} /></label>
      {err && <p id="edit-err" className="err">Não entendi essa duração. Tente assim: 3:45.</p>}
      <div className="full acts"><button className="btn solid">Salvar</button><button type="button" className="btn" onClick={() => ui.setEdit(null)}>Cancelar</button></div>
    </form>
  );
}

export function Composer({ s, ui, button = 'Adicionar', onDone }: P & { button?: string; onDone?(): void }) {
  const [name, setName] = useState(ui.error ? 'Vento Sul' : ''); const [dur, setDur] = useState(ui.error ? '3:75' : ''); const [err, setErr] = useState(ui.error);
  const ref = useRef<HTMLInputElement>(null); const p = parseDur(dur);
  useEffect(() => { if (ui.toTop) ref.current?.focus(); }, [ui.toTop]);
  return (
    <form className="composer" aria-label="Adicionar música" onSubmit={(e) => {
      e.preventDefault(); if (!name.trim()) return ref.current?.focus(); if (p === null) return setErr(true);
      s.act.add([{ name: name.trim(), dur: p }], ui.toTop ? 0 : undefined); ui.setToTop(false); setName(''); setDur(''); setErr(false); ref.current?.focus(); onDone?.();
    }}>
      <label className="grow"><span>{ui.toTop ? 'Música no topo' : 'Música'}</span><input ref={ref} data-composer="" value={name} enterKeyHint="next" autoComplete="off" onChange={(e) => setName(e.target.value)}
        onPaste={(e) => { const t = e.clipboardData.getData('text'); if (t.trim().includes('\n')) { e.preventDefault(); ui.setPasted(t); ui.setDialog('colar'); } }} /></label>
      <label className="dur"><span>{p ? `${Math.floor(p / 60)} min${p % 60 ? ` ${p % 60} s` : ''}` : 'Duração'}</span><input aria-label="Duração" value={dur} inputMode="text" autoComplete="off" placeholder="3:45" onChange={(e) => { setDur(e.target.value); setErr(false); }} onBlur={() => setErr(p === null)} aria-invalid={err || undefined} aria-describedby="dur-msg" /></label>
      <button className="btn solid">{button}</button>
      <p id="dur-msg" className={err ? 'err' : 'sr'}>{err ? 'Não entendi essa duração. Tente assim: 3:45.' : p ? `${Math.floor(p / 60)} minutos ${p % 60 ? `e ${p % 60} segundos` : ''}` : ''}</p>
    </form>
  );
}

export function Value({ label, text, value, onChange, unit, step, min }: { label: string; text: string; value?: number; onChange(v: number | undefined): void; unit: string; step: number; min: number }) {
  return (
    <DialogTrigger>
      <Button className="value" aria-label={`${label}: ${text}`}>{text}</Button>
      <Popover className="pop"><Dialog className="valdlg" aria-label={label}>
        <NumberField autoFocus value={value ?? NaN} minValue={min} step={step} onChange={(v) => onChange(Number.isNaN(v) ? undefined : v)}>
          <Label>{label} <small>({unit})</small></Label><Group className="num"><Button slot="decrement" aria-label="Menos">−</Button><Input /><Button slot="increment" aria-label="Mais">+</Button></Group>
        </NumberField>
      </Dialog></Popover>
    </DialogTrigger>
  );
}
export const ShowTime = ({ s }: { s: Setlist }) => <Value label="Tempo do show" unit="minutos" min={1} step={5} value={s.limit} onChange={s.setLimit} text={s.limit === undefined ? 'Quanto tempo vocês têm de show?' : `${s.limit} min`} />;
export const Interval = ({ s }: { s: Setlist }) => <Value label="Intervalo" unit="segundos" min={0} step={5} value={s.gap} onChange={(v) => s.setGap(v ?? 0)} text={`intervalo ${mmss(s.gap)}`} />;
export const Total = ({ s }: { s: Setlist }) => <span className="total">{Math.round(s.total / 60)} min{s.missing > 0 && ` + ${s.missing} ${s.missing === 1 ? 'música' : 'músicas'} sem duração`}</span>;
export const VIcon = ({ kind }: { kind: 'over' | 'on' | 'left' }) => <svg className="vicon" data-k={kind} viewBox={kind === "over" ? "8 0 8 24" : "0 0 24 24"} aria-hidden><path fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" d={kind === 'over' ? 'M12 4v10M12 19.5v.01' : kind === 'on' ? 'M4 12.5l5.5 5.5L20 6.5' : 'M12 5v14M5 12l7 7 7-7'} /></svg>;

export function Actions({ s, ui }: P) {
  const off = !s.songs.length;
  return <div className="actions"><button className="btn" onClick={() => { ui.setPasted(''); ui.setDialog('colar'); }}>Colar lista</button><button className="btn" disabled={off} onClick={ui.copy}>{ui.copied ? 'Copiado' : 'Copiar como texto'}</button><button className="btn solid sheetbtn" disabled={off} onClick={() => ui.screen('folha')}>Folha de palco</button></div>;
}
export const Name = ({ s }: { s: Setlist }) => <input className="name" aria-label="Nome da setlist" value={s.name} onChange={(e) => s.setName(e.target.value)} />;
export const Back = ({ ui }: { ui: Ui }) => <button className="back" onClick={() => ui.screen('listas')}><span aria-hidden>‹ </span>Minhas setlists</button>;
export const Empty = ({ ui }: { ui: Ui }) => <div className="empty"><p>Sua setlist começa aqui. Digite a primeira música ou cole a lista que você já tem.</p><button className="btn solid" onClick={() => { ui.setPasted(''); ui.setDialog('colar'); }}>Colar lista</button></div>;

export function Notices({ s, ui, state }: P & { state: string }) {
  return (<>
    {state === 'naosalvo' && <div className="notice warn" role="alert"><p>Suas mudanças não estão sendo salvas neste aparelho. Copie a setlist como texto para não perder.</p><button className="btn" onClick={ui.copy}>Copiar como texto</button></div>}
    {s.undo && <div className="notice"><p><b>{s.undo.song.name}</b> saiu da setlist.</p><button className="btn solid" onClick={s.act.restore}>Desfazer</button><Tip text="Dispensar"><Button className="x" aria-label="Dispensar" onPress={() => s.setUndo(null)}>×</Button></Tip></div>}
    {s.hint && !s.undo && <div className="notice hint"><p>{s.hint}</p><Tip text="Dispensar"><Button className="x" aria-label="Dispensar" onPress={() => s.setHint('')}>×</Button></Tip></div>}
  </>);
}

const Shell = ({ open, close, title, children, cls }: { open: boolean; close(): void; title: string; children: ReactNode; cls: string }) => (
  <ModalOverlay className={`overlay ${cls}`} isOpen={open} onOpenChange={(o) => !o && close()} isDismissable><Modal className="modal"><Dialog className="dlg"><Heading slot="title">{title}</Heading>{children}</Dialog></Modal></ModalOverlay>
);
export function Dialogs({ s, ui, cls }: P & { cls: string }) {
  const found = parseList(ui.pasted); const miss = found.filter((f) => f.dur === undefined).length; const tried = ui.pasted.trim().length > 0;
  const song = s.songs.find((x) => x.id === ui.moving); const at = s.songs.findIndex((x) => x.id === ui.moving); const [bad, setBad] = useState(false);
  const close = () => ui.setDialog(null);
  return (<>
    <Shell cls={cls} open={ui.dialog === 'colar'} close={close} title="Colar lista">
      <label className="area">Uma música por linha<textarea rows={found.length ? 3 : 7} value={ui.pasted} onChange={(e) => ui.setPasted(e.target.value)} /></label>
      <p role="status" className={tried && !found.length ? 'err' : 'count'}>{found.length ? `${found.length} ${found.length === 1 ? 'música encontrada' : 'músicas encontradas'}${miss ? `, ${miss} sem duração` : ''}` : tried ? 'Não achei nenhuma música. Cole uma por linha.' : ''}</p>
      {found.length > 0 && <ol className="found">{found.map((f, i) => <li key={i}><span>{f.name}{f.note && <small> {f.note}</small>}</span><b>{f.dur === undefined ? 'sem duração' : mmss(f.dur)}</b></li>)}</ol>}
      <div className="acts"><button className="btn solid" disabled={!found.length} onClick={() => { s.act.add(found); close(); }}>{found.length ? `Adicionar ${found.length} ${found.length === 1 ? 'música' : 'músicas'}` : 'Adicionar'}</button><button className="btn" onClick={close}>Cancelar</button></div>
    </Shell>
    <Shell cls={cls} open={ui.dialog === 'mover' && !!song} close={() => { setBad(false); close(); }} title={`Mover ${song?.name ?? ''}`}>
      <form onSubmit={(e) => { e.preventDefault(); const v = Number(new FormData(e.currentTarget).get('pos')); if (!Number.isInteger(v) || v < 1 || v > s.songs.length) return setBad(true); s.act.move(song!.id, v - 1); s.act.visible('mover'); setBad(false); close(); }}>
        <label className="area">Posição, de 1 a {s.songs.length}<input name="pos" inputMode="numeric" defaultValue={at + 1} autoFocus aria-invalid={bad || undefined} aria-describedby="pos-err" /></label>
        <p id="pos-err" className="err">{bad && `Escolha uma posição de 1 a ${s.songs.length}.`}</p>
        <div className="acts"><button className="btn solid">Mover</button><button type="button" className="btn" onClick={close}>Cancelar</button></div>
      </form>
    </Shell>
    <Shell cls={cls} open={ui.dialog === 'copia'} close={close} title="Copiar como texto">
      <p>O navegador não deixou copiar. Selecione o texto abaixo.</p><textarea aria-label="Setlist como texto" readOnly rows={10} value={asText(s)} onFocus={(e) => e.target.select()} /><div className="acts"><button className="btn" onClick={close}>Fechar</button></div>
    </Shell>
  </>);
}
export const asText = (s: Setlist) => [`*${s.name}*`, ...s.songs.map((x, i) => `${i + 1}. ${x.name} ${x.dur === undefined ? '--:--' : mmss(x.dur)}${x.note ? ` ${x.note}` : ''}`)].join('\n');

export function Sheet({ s }: { s: Setlist }) {
  const pages = []; for (let i = 0; i < Math.max(1, s.songs.length); i += 20) pages.push(s.songs.slice(i, i + 20));
  return <div className="sheets">{pages.map((p, k) => <section key={k} className="paper" aria-label={`Folha de palco, página ${k + 1} de ${pages.length}`} style={{ ['--n' as string]: Math.max(8, p.length) }}><div><h2>{s.name}</h2><ol start={k * 20 + 1}>{p.map((x, i) => <li key={x.id}><i>{k * 20 + i + 1}</i><span>{x.name}{x.note && <small>{x.note}</small>}</span></li>)}</ol></div></section>)}</div>;
}

import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { MenuItem } from 'react-aria-components';
import { DateDialog } from './DateDialog';
import { heatColour } from './heatColour';
import { findSong, glide, removeSong, returnSong } from './listMotion';
import { MoreMenu } from './MoreMenu';
import { Notice } from './Notice';
import { setlistPath } from './route';
import { copyOf, formatDate, inShowOrder, nameOf, summary, type Setlist } from './rules';
import { newId } from './storage';
import { useUndoKey } from './useUndoKey';

type Props = {
  setlists: Setlist[];
  /** The one the person comes from. */
  openId: string | undefined;
  isSaved: boolean;
  onNew: () => void;
  onCopy: (copy: Setlist) => void;
  onChange: (id: string, update: (setlist: Setlist) => Setlist) => void;
  onDelete: (id: string) => void;
  onRestore: (setlist: Setlist, index: number) => void;
};

/** The colours go through the whole scale in this many setlists, or in all of them when there are more. */
const SCALE = 7;
/** `2027-01-17`, where the person is. */
const todayHere = () => new Date().toLocaleDateString('sv');

export function Setlists({ setlists, openId, isSaved, onNew, onCopy, onChange, onDelete, onRestore }: Props) {
  const today = todayHere();
  const rows = inShowOrder(setlists, today);
  const [dating, setDating] = useState<string | null>(null);
  /** The last deletion, until the next change. Another tab may have brought it back. */
  const [last, setLast] = useState<{ setlist: Setlist; index: number; neighbour: string | undefined } | null>(null);
  const deleted = last && !setlists.some(({ id }) => id === last.setlist.id) ? last : null;
  const [said, setSaid] = useState('');
  const list = useRef<HTMLElement>(null);
  const create = useRef<HTMLButtonElement>(null);
  const dated = setlists.find(({ id }) => id === dating);

  const from = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    if (document.documentElement.dataset.moved) (from.current ?? create.current)?.focus();
  }, []);
  const focusMenu = (id: string | undefined, options?: FocusOptions) => {
    const row = id === undefined ? null : findSong(list.current!, id);
    (row?.querySelector<HTMLElement>('.more') ?? create.current)?.focus(options);
  };

  const remove = (setlist: Setlist) => {
    const place = rows.indexOf(setlist);
    const neighbour = (rows[place + 1] ?? rows[place - 1])?.id;
    removeSong(list.current!, setlist.id, () => {
      flushSync(() => {
        setLast({ setlist, index: setlists.indexOf(setlist), neighbour });
        onDelete(setlist.id);
      });
      focusMenu(neighbour);
    });
    setSaid(`${nameOf(setlist)} foi apagada.`);
  };
  const undo = () => {
    if (!deleted) return;
    const { setlist, index } = deleted;
    returnSong(list.current!, setlist.id, () => {
      flushSync(() => {
        onRestore(setlist, index);
        setLast(null);
      });
      focusMenu(setlist.id);
    });
    setSaid(`${nameOf(setlist)} voltou`);
  };
  const dismiss = () => {
    flushSync(() => setLast(null));
    focusMenu(deleted?.neighbour, { preventScroll: true });
  };
  useUndoKey(deleted !== null && !dated, undo);

  const saveDate = (id: string, date: string | undefined) => {
    glide(list.current!, () =>
      flushSync(() => {
        setLast(null);
        setDating(null);
        onChange(id, (setlist) => ({ ...setlist, date }));
      }),
    );
    focusMenu(id);
  };

  return (
    <div className="app setlists">
      <div className="layout">
        <header className="top">
          <h1>Minhas setlists</h1>
        </header>
        <main ref={list} className="scroll">
          {rows.length === 0 ? (
            <div className="empty">
              <p>Nenhuma setlist por aqui.</p>
            </div>
          ) : (
            <ol aria-label="Minhas setlists">
              {rows.map((setlist, index) => (
                <li key={setlist.id} data-song={setlist.id}>
                  <div className="swipe">
                    <div className="band" style={{ '--heat': heatColour(index / Math.max(SCALE - 1, rows.length - 1)) }}>
                      <a ref={setlist.id === openId ? from : undefined} href={setlistPath(setlist.id)}>
                        <span className="song">
                          <span>{nameOf(setlist)}</span>
                          <span className="note">{summary(setlist)}</span>
                        </span>
                        {setlist.date && <time dateTime={setlist.date}>{formatDate(setlist.date, today)}</time>}
                      </a>
                      <MoreMenu name={nameOf(setlist)}>
                        <MenuItem onAction={() => setDating(setlist.id)}>Data do show…</MenuItem>
                        <MenuItem onAction={() => onCopy(copyOf(setlist, newId()))}>Duplicar</MenuItem>
                        <MenuItem className="danger" onAction={() => remove(setlist)}>
                          Apagar
                        </MenuItem>
                      </MoreMenu>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </main>
        <div className="notices">
          {!isSaved && (
            <div className="warning">
              <p role="alert">Suas mudanças não estão sendo salvas neste aparelho.</p>
            </div>
          )}
          {deleted && (
            <Notice onDismiss={dismiss} action={{ name: 'Desfazer', onPress: undo }}>
              <b>{nameOf(deleted.setlist)}</b> foi apagada.
            </Notice>
          )}
        </div>
        <div className="actions">
          <p>Suas setlists ficam só neste aparelho.</p>
          <button ref={create} type="button" className="button main" onClick={onNew}>
            Nova setlist
          </button>
        </div>
        {dated && (
          <DateDialog
            setlist={nameOf(dated)}
            date={dated.date}
            onSave={(date) => saveDate(dated.id, date)}
            onCancel={() => {
              flushSync(() => setDating(null));
              focusMenu(dated.id, { preventScroll: true });
            }}
            onError={setSaid}
          />
        )}
        <output className="hidden-text" data-live-announcer="true">
          {said}
        </output>
      </div>
    </div>
  );
}

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import { flushSync } from 'react-dom';
import { AddSong } from './AddSong';
import { CopyButton } from './CopyButton';
import { CopyDialog } from './CopyDialog';
import { EditSong } from './EditSong';
import { findSong, glide, removeSong, returnSong } from './listMotion';
import { Notice } from './Notice';
import { countSongs, DEFAULT_NAME, formatDuration, minutesOf, moveSong, nameOf, schedule, setlistText, totalDuration, verdict, type Setlist, type Song } from './rules';
import { MoveDialog } from './MoveDialog';
import { NumberSetting } from './NumberSetting';
import { PasteDialog } from './PasteDialog';
import { closeSheet, openSheet, SETLISTS } from './route';
import { SongRow } from './SongRow';
import { StageSheet } from './StageSheet';
import { knowsGesture, learnGesture, newId, type Gesture } from './storage';
import { useListGestures } from './useListGestures';
import type { Draft } from './useSongFields';
import { useUndoKey } from './useUndoKey';
import { VerdictIcon } from './VerdictIcon';

type Props = { setlist: Setlist; onChange: (update: (setlist: Setlist) => Setlist) => void; isSaved: boolean; isSheetOpen: boolean };

const HINTS: Record<Gesture, string> = {
  delete: 'Dá para deslizar para a esquerda para apagar.',
  edit: 'Dá para deslizar para a direita para editar.',
  move: 'Dá para segurar a faixa e arrastar.',
  create: 'Dá para puxar a lista para baixo para criar uma música no topo.',
};

/** A second tap within this time belongs to the first one. */
const DOUBLE_TAP = 500;

export function OpenSetlist({ setlist, onChange, isSaved, isSheetOpen }: Props) {
  const { name, songs, interval, showTime } = setlist;
  const isEmpty = songs.length === 0;
  /** Where the fields to add a song are open. An empty list always shows them. */
  const [adding, setAdding] = useState<'top' | 'end' | null>(isEmpty ? 'end' : null);
  const [editing, setEditing] = useState<string[]>([]);
  /** The last deletion, until the next change. */
  const [deleted, setDeleted] = useState<{ song: Song; index: number } | null>(null);
  /** The song being carried and where it would land. The setlist changes only when it is dropped. */
  const [carried, setCarried] = useState<{ id: string; to: number; isByKeyboard: boolean } | null>(null);
  /** The song whose new position is being typed. */
  const [positioning, setPositioning] = useState<string | null>(null);
  /** The list being checked, from the text pasted elsewhere or from none. */
  const [pasted, setPasted] = useState<string | null>(null);
  const [hint, setHint] = useState<Gesture | null>(null);
  const [draft, setDraft] = useState<Draft>({ name: '', duration: '' });
  const [said, setSaid] = useState('');
  const list = useRef<HTMLElement>(null);
  const pull = useRef<HTMLDivElement>(null);
  const adder = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  /** Whether the browser refused to copy, and the text is there to copy by hand. */
  const [isCopyRefused, setIsCopyRefused] = useState(false);
  /** What had the focus before the dialog to paste or to copy opened. */
  const openedFrom = useRef<HTMLElement>(null);
  const sheetButton = useRef<HTMLButtonElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const leaveSheet = useCallback(() => closeSheet(setlist.id), [setlist.id]);
  const focusSheetButton = useCallback(() => sheetButton.current?.focus({ preventScroll: true }), []);
  const lastAdded = useRef(-Infinity);
  const lastEdited = useRef<string>(undefined);
  const total = totalDuration(songs, interval);
  const result = verdict(total, showTime);
  const rows = schedule(carried ? moveSong(songs, carried.id, carried.to) : songs, interval, showTime);
  const showMinutes = showTime === undefined ? undefined : minutesOf(showTime);
  /** Announced even when it repeats the last text. */
  const say = (text: string) => setSaid((last) => (last === text ? `${text}\u00a0` : text));
  const moving = songs.find((song) => song.id === positioning);
  const help = useId();
  const firstOver = rows.find((row) => row.isOver);

  /** Every change by the person: it ends the chance to undo the one before, and keeps a carried song where it is. */
  const change = (update: (setlist: Setlist) => Setlist) => {
    setDeleted(null);
    setHint(null);
    setCarried(null);
    onChange((old) => update(carried ? { ...old, songs: moveSong(old.songs, carried.id, carried.to) } : old));
  };
  const setSongs = (update: (songs: Song[]) => Song[]) => change((old) => ({ ...old, songs: update(old.songs) }));

  const focusSong = (id: string | undefined, options?: FocusOptions) => {
    const row = id !== undefined && list.current ? findSong(list.current, id) : null;
    // A song being edited has no menu button: its first field stands for it.
    (row ?? adder.current)?.querySelector<HTMLElement>('.more, input')?.focus(options);
  };
  /** For when something closes away from the list: the focus goes to this song, or to one on screen, and nothing scrolls. */
  const focusInView = (id: string | undefined) => {
    const area = list.current!.getBoundingClientRect();
    const isInView = (row: HTMLElement | null) => {
      const box = row?.getBoundingClientRect();
      return box !== undefined && box.top >= area.top && box.bottom <= Math.min(area.bottom, window.innerHeight);
    };
    const row = id === undefined ? null : findSong(list.current!, id);
    const target = isInView(row) ? row : [...list.current!.querySelectorAll<HTMLElement>('[data-song]')].find(isInView);
    focusSong((target ?? row)?.dataset.song, { preventScroll: true });
  };
  /** Tells about a gesture once, after the same thing was done another way. */
  const suggest = (gesture: Gesture) => {
    if (knowsGesture(gesture) || !matchMedia('(any-pointer: coarse)').matches) return;
    learnGesture(gesture);
    setHint(gesture);
  };

  /** Applies a change and then brings the fields, at the end of the list, back into view. */
  const keepAdderInView = (apply: () => void) => {
    flushSync(apply);
    adder.current?.scrollIntoView({ block: 'end' });
  };
  const isSecondTap = () => performance.now() - lastAdded.current < DOUBLE_TAP;
  const add = (song: { name: string; duration?: number }) => {
    lastAdded.current = performance.now();
    const added = { ...song, id: newId() };
    if (adding === 'top') {
      flushSync(() => {
        setSongs((old) => [added, ...old]);
        setAdding(null);
      });
      focusSong(added.id);
    } else {
      keepAdderInView(() => {
        setSongs((old) => [...old, added]);
        setAdding('end');
      });
    }
    say(`${song.name} adicionada, posição ${adding === 'top' ? 1 : songs.length + 1} de ${songs.length + 1}`);
  };
  const openPaste = (text: string, from: HTMLElement) => {
    openedFrom.current = from;
    setPasted(text);
  };
  const pasteFromButton = (event: MouseEvent<HTMLElement>) => {
    // The button that adds a list leaves this one under the finger.
    if (!isSecondTap()) openPaste('', event.currentTarget);
  };
  const closeDialog = () => {
    flushSync(() => {
      setPasted(null);
      setIsCopyRefused(false);
    });
    // The button in the warning leaves as soon as saving works again.
    const from = openedFrom.current?.isConnected ? openedFrom.current : bar.current?.querySelector('button');
    from?.focus({ preventScroll: true });
  };
  const addList = (found: Omit<Song, 'id'>[], pastedName?: string) => {
    lastAdded.current = performance.now();
    const added = found.map((song) => ({ ...song, id: newId() }));
    // The bar also opens the dialog while the field at the top is open: only a list pasted in that field goes to the top.
    const isAtTop = adding === 'top' && openedFrom.current instanceof HTMLInputElement;
    if (isAtTop) {
      flushSync(() => {
        setSongs((old) => [...added, ...old]);
        setAdding(null);
        setPasted(null);
      });
      focusSong(added[0]?.id);
    } else {
      keepAdderInView(() => {
        change((old) => ({
          ...old,
          songs: [...old.songs, ...added],
          name: old.songs.length === 0 && old.name === DEFAULT_NAME && pastedName ? pastedName : old.name,
        }));
        setAdding('end');
        setPasted(null);
      });
      adder.current?.querySelector('input')?.focus({ preventScroll: true });
    }
    const [only] = found;
    const position = `posição ${isAtTop ? 1 : songs.length + 1} de ${songs.length + 1}`;
    say(found.length === 1 ? `${only!.name} adicionada, ${position}` : `${countSongs(found.length)} adicionadas${isAtTop ? ' no topo' : ''}`);
  };
  const toggleFields = () => {
    // The new song pushes this button under the finger.
    if (adding && isSecondTap()) return;
    if (adding) return closeFields();
    keepAdderInView(() => {
      setHint(null);
      setAdding('end');
    });
  };
  const closeFields = () => {
    flushSync(() => setAdding(null));
    if (adding === 'top') return focusSong(songs[0]?.id);
    toggle.current?.focus({ preventScroll: true });
    if (!deleted) suggest('create');
  };

  const edit = (id: string) => {
    if (!list.current) return;
    glide(list.current, () =>
      flushSync(() => {
        setHint(null);
        setEditing((old) => (old.includes(id) ? old : [...old, id]));
      }),
    );
  };
  const closeEdit = (id: string, apply?: () => void) => {
    if (!list.current) return;
    lastEdited.current = id;
    glide(list.current, () => {
      flushSync(() => {
        apply?.();
        setEditing((old) => old.filter((each) => each !== id));
      });
      focusSong(id);
    });
    // While a deletion can be undone its notice is in the place of the hint.
    if (apply || !deleted) suggest('edit');
  };

  const remove = (id: string) => {
    const index = songs.findIndex((song) => song.id === id);
    const song = songs[index];
    if (!song || !list.current) return;
    removeSong(list.current, id, () => {
      flushSync(() => {
        setSongs((old) => old.filter((each) => each.id !== id));
        setDeleted({ song, index });
      });
      focusSong((songs[index + 1] ?? songs[index - 1])?.id);
    });
    say(`${song.name} saiu da setlist.`);
  };
  const undo = () => {
    if (!deleted || !list.current) return;
    const { song, index } = deleted;
    returnSong(list.current, song.id, () => {
      flushSync(() => {
        // Another tab may have brought it back already.
        setSongs((old) => (old.some(({ id }) => id === song.id) ? old : old.toSpliced(index, 0, song)));
        // On an empty list the fields were open, maybe with something typed.
        if (isEmpty) setAdding('end');
      });
      focusSong(song.id);
    });
    say(`${song.name} voltou para a setlist`);
    suggest('delete');
  };
  const dismiss = () => {
    flushSync(() => {
      setDeleted(null);
      setHint(null);
    });
    focusInView(deleted ? songs[Math.min(deleted.index, songs.length - 1)]?.id : lastEdited.current);
    if (deleted) suggest('delete');
  };

  const indexOf = (id: string) => songs.findIndex((song) => song.id === id);
  const sayPosition = (id: string, to: number) => say(`${songs[indexOf(id)]?.name}, posição ${to + 1} de ${songs.length}`);
  const focusHandle = (id: string) => {
    findSong(list.current!, id)?.querySelector<HTMLElement>('.handle')?.focus({ preventScroll: true });
  };
  /** Changes the order while the songs slide, and keeps this one in view. */
  const slide = (id: string, reorder: () => void, focus?: (id: string) => void) => {
    if (!list.current) return;
    glide(list.current, () => {
      flushSync(reorder);
      // Some browsers drop the focus of an element that changes places.
      focus?.(id);
      findSong(list.current!, id)?.scrollIntoView({ block: 'nearest' });
    });
  };
  const move = (id: string, to: number) => {
    slide(id, () => setSongs((old) => moveSong(old, id, to)), (moved) => focusSong(moved, { preventScroll: true }));
    sayPosition(id, to);
    suggest('move');
  };
  const carryByKey = (id: string, by: -1 | 0 | 1) => {
    const to = Math.max(0, Math.min(songs.length - 1, (carried?.to ?? indexOf(id)) + by));
    slide(id, () => setCarried({ id, to, isByKeyboard: true }), focusHandle);
    sayPosition(id, to);
  };
  /** Keeps the song where it was carried to. The rest of the list is already in place. */
  const drop = () => {
    if (!carried) return false;
    const hasMoved = carried.to !== indexOf(carried.id);
    if (hasMoved) change((old) => old);
    setCarried(null);
    return hasMoved;
  };
  const putBack = () => {
    if (!carried) return;
    const { id, isByKeyboard } = carried;
    slide(id, () => setCarried(null), isByKeyboard ? focusHandle : undefined);
    sayPosition(id, indexOf(id));
  };
  const closePositioning = (then: (id: string) => void) => {
    if (!positioning) return;
    flushSync(() => setPositioning(null));
    then(positioning);
  };

  useEffect(() => {
    // Coming from another screen. An empty setlist is ready to type in instead.
    if (document.activeElement === document.body && document.documentElement.dataset.moved) title.current?.focus({ preventScroll: true });
  }, []);

  // The warning takes its height from the end of the list, where the person may be typing.
  useLayoutEffect(() => {
    if (!isSaved && adder.current?.contains(document.activeElement)) adder.current.scrollIntoView({ block: 'end' });
  }, [isSaved, adder]);

  useUndoKey(deleted !== null && pasted === null && !isCopyRefused && !isSheetOpen, undo);

  useListGestures(list, pull, {
    onSwipeLeft: (id) => {
      learnGesture('delete');
      remove(id);
    },
    onSwipeRight: (id) => {
      learnGesture('edit');
      edit(id);
    },
    onTap: (id) => {
      // The new song may land under a finger that is tapping twice.
      if (!isSecondTap()) edit(id);
    },
    onLift: () => {
      // Another song may still be held with the keyboard.
      if (carried) flushSync(drop);
    },
    onCarry: (id, to) => {
      if (list.current) glide(list.current, () => flushSync(() => setCarried({ id, to, isByKeyboard: false })));
    },
    onDrop: (id, isByHandle) => {
      if (carried && flushSync(drop)) {
        sayPosition(id, carried.to);
        if (!isByHandle) learnGesture('move');
      }
      if (isByHandle) focusHandle(id);
      else focusSong(id, { preventScroll: true });
    },
    onPutBack: putBack,
    onPull: isEmpty
      ? undefined
      : () => {
          learnGesture('create');
          flushSync(() => {
            setHint(null);
            setAdding('top');
          });
        },
  });

  /** In the order on screen, also while a song is held. */
  const inOrder = rows.map((row) => row.song);
  const asText = setlistText({ name, songs: inOrder });
  const copyButton = (
    <CopyButton
      text={asText}
      isDisabled={isEmpty}
      onCopied={() => say('Setlist copiada')}
      onRefused={(button) => {
        // The answer may come late, with another dialog open: that one stays.
        if (document.querySelector('.modal')) return;
        openedFrom.current = button;
        setIsCopyRefused(true);
      }}
    />
  );
  const fields = (
    <AddSong
      key={adding === 'top' ? 'top' : 'end'}
      draft={draft}
      onType={setDraft}
      nameLabel={adding === 'top' ? 'Música no topo' : 'Música'}
      onAdd={add}
      onPasteList={(text) => openPaste(text, document.activeElement as HTMLElement)}
      onError={say}
      isSecondTap={isSecondTap}
      onClose={isEmpty ? undefined : closeFields}
    />
  );

  return (
    <>
      <div className="app">
        <div className="layout">
          <header className="top">
            <h1 ref={title} className="hidden-text" tabIndex={-1}>
              {nameOf(setlist)}
            </h1>
            <div className="bar">
              <a className="back" href={SETLISTS}>
                <span aria-hidden="true">‹ </span>Minhas setlists
              </a>
              <input
                className="setlist-name"
                aria-label="Nome da setlist"
                autoComplete="off"
                value={name}
                onChange={(event) => change((old) => ({ ...old, name: event.target.value }))}
                onFocus={(event) => name === DEFAULT_NAME && event.target.select()}
                onBlur={() => name.trim() === '' && change((old) => ({ ...old, name: DEFAULT_NAME }))}
              />
            </div>
            {/* data-live-announcer keeps React Aria from hiding it while a popover is open. */}
            <output className="result" aria-label="Resultado do tempo" data-live-announcer="true">
              {result && (
                <span className={`verdict ${result.kind}`} style={{ '--length': result.text.length }}>
                  <VerdictIcon kind={result.kind} />
                  <span>{result.text}</span>
                </span>
              )}
            </output>
            <div className="facts">
              <span>
                {minutesOf(total.seconds)} min{showMinutes !== undefined && ' de'}
              </span>
              <NumberSetting
                label="Tempo do show"
                unit="minutos"
                text={showMinutes === undefined ? 'Quanto tempo vocês têm de show?' : `${showMinutes} min`}
                name={showMinutes === undefined ? undefined : `${showMinutes} min, Tempo do show`}
                value={showMinutes}
                min={1}
                optional
                error="Não entendi esse tempo. Para 55 minutos, digite 55."
                onChange={(minutes) => change((old) => ({ ...old, showTime: minutes === undefined ? undefined : minutes * 60 }))}
                onError={say}
              />
              {total.missing > 0 && (
                <span>
                  + {countSongs(total.missing)} sem duração
                </span>
              )}
              <NumberSetting
                label="Intervalo"
                unit="segundos"
                text={`Intervalo ${formatDuration(interval)}`}
                value={interval}
                min={0}
                error="Não entendi esse intervalo. Para 30 segundos, digite 30."
                onChange={(seconds) => seconds !== undefined && change((old) => ({ ...old, interval: seconds }))}
                onError={say}
              />
            </div>
          </header>
          <main ref={list} className="scroll">
            <div ref={pull} className="pull" aria-hidden="true">
              <span>Puxe para criar no topo</span>
              <span>Solte para criar no topo</span>
            </div>
            {adding === 'top' && !isEmpty && (
              <>
                {fields}
                <button type="button" className="toggle" onClick={closeFields}>
                  Fechar
                </button>
              </>
            )}
            {isEmpty ? (
              <div className="empty">
                <p>Sua setlist começa aqui. Digite a primeira música ou cole a lista que você já tem.</p>
                <button type="button" className="button main" onClick={pasteFromButton}>
                  Colar lista
                </button>
              </div>
            ) : (
              <ol className="songs" aria-label="Músicas">
                {rows.map((row, index) => {
                  const { id } = row.song;
                  return (
                    <SongRow
                      key={id}
                      row={row}
                      interval={interval}
                      endOfShow={row === firstOver ? showTime : undefined}
                      isFirst={index === 0}
                      isLast={index === rows.length - 1}
                      handle={{
                        isHeld: carried?.id === id && carried.isByKeyboard,
                        help,
                        onPickUp: () => carryByKey(id, 0),
                        onStep: (by) => carryByKey(id, by),
                        onDrop: drop,
                        onCancel: putBack,
                        onAskPosition: () => setPositioning(id),
                      }}
                      onEdit={() => edit(id)}
                      onStep={(by) => move(id, index + by)}
                      onDelete={() => remove(id)}
                      form={
                        editing.includes(id) && (
                          <EditSong
                            song={row.song}
                            onSave={(song) => closeEdit(id, () => setSongs((old) => old.map((each) => (each.id === id ? { id, ...song } : each))))}
                            onCancel={() => closeEdit(id)}
                            onError={say}
                          />
                        )
                      }
                    />
                  );
                })}
              </ol>
            )}
            {(adding !== 'top' || isEmpty) && (
              <div ref={adder} data-after-songs>
                {(adding || isEmpty) && fields}
                {!isEmpty && (
                  <button ref={toggle} type="button" className="toggle" aria-expanded={adding !== null} onClick={toggleFields}>
                    {!adding && <span aria-hidden="true">+</span>}
                    {adding ? 'Fechar' : 'Adicionar música'}
                  </button>
                )}
              </div>
            )}
          </main>
          <div className="notices">
            {!isSaved && (
              <div className="warning">
                <p role="alert">
                  Suas mudanças não estão sendo salvas neste aparelho. <span>Copie a setlist como texto para não perder.</span>
                </p>
                {copyButton}
              </div>
            )}
            {deleted ? (
              <Notice onDismiss={dismiss} action={{ name: 'Desfazer', onPress: undo }}>
                <b>{deleted.song.name}</b> saiu da setlist.
              </Notice>
            ) : (
              hint && <Notice onDismiss={dismiss}>{HINTS[hint]}</Notice>
            )}
          </div>
          <div ref={bar} className="actions">
            <button type="button" className="button" onClick={pasteFromButton}>
              Colar lista
            </button>
            {copyButton}
            <button ref={sheetButton} type="button" className="button main open-sheet" disabled={isEmpty} onClick={() => openSheet(setlist.id)}>
              Folha de palco
            </button>
          </div>
          {isCopyRefused && <CopyDialog text={asText} onClose={closeDialog} />}
          {pasted !== null && <PasteDialog pasted={pasted} onAdd={addList} onCancel={closeDialog} say={say} />}
          <p id={help} hidden>
            Enter pega a música, as setas movem, Enter solta e Esc cancela.
          </p>
          {moving && (
            <MoveDialog
              song={moving.name}
              position={indexOf(moving.id) + 1}
              count={songs.length}
              onMove={(position) => closePositioning((id) => move(id, position - 1))}
              onCancel={() => closePositioning((id) => focusSong(id, { preventScroll: true }))}
              onError={say}
            />
          )}
          <output className="hidden-text" data-live-announcer="true">
            {said}
          </output>
        </div>
      </div>
      <StageSheet name={name} songs={inOrder} isOpen={isSheetOpen} onClose={leaveSheet} onClosed={focusSheetButton} />
    </>
  );
}

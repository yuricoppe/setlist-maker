import { Activity, useCallback, useEffect, useRef, useState } from 'react';
import { DeletedSetlist } from './DeletedSetlist';
import { DEFAULT_NAME, isBlank, nameOf, type Setlist } from './rules';
import { OpenSetlist } from './OpenSetlist';
import { go, replace, setlistPath, SETLISTS, useRoute } from './route';
import { Setlists } from './Setlists';
import { load, merge, newData, newSetlist, onSavedElsewhere, save, type Data } from './storage';
import { UnreadableData } from './UnreadableData';
import { useVisibleArea } from './useVisibleArea';

export function App() {
  useVisibleArea();
  const [loaded, setLoaded] = useState(load);
  const onUnreadable = useCallback((text: string) => setLoaded({ kind: 'unreadable', text }), []);
  if (loaded.kind === 'unreadable') {
    const startOver = () => {
      const now = load();
      setLoaded(now.kind === 'ready' ? now : { kind: 'ready', data: newData(), canSave: true, discarded: now.text });
    };
    return <UnreadableData text={loaded.text} onStartOver={startOver} onChanged={setLoaded} />;
  }
  return <Screens initial={loaded.data} canSave={loaded.canSave} discarded={loaded.discarded} onUnreadable={onUnreadable} />;
}

type ScreensProps = { initial: Data; canSave: boolean; discarded: string | undefined; onUnreadable: (text: string) => void };

function Screens({ initial, canSave, discarded, onUnreadable }: ScreensProps) {
  const [data, setData] = useState(initial);
  const [isSaved, setIsSaved] = useState(canSave);
  /** The last data this tab saved or read. */
  const base = useRef(initial);
  const route = useRoute();
  const wanted = route?.screen === 'setlist' ? route.id : undefined;
  const setlist = data.setlists.find(({ id }) => id === wanted);
  /** The last setlist open in this tab, as it was last seen, for when another tab deletes it. */
  const [seen, setSeen] = useState<Setlist | undefined>(undefined);
  if (setlist && setlist !== seen) {
    setSeen(setlist);
    // Only when this tab opens it: another tab may have opened a different one since.
    if (setlist.id !== seen?.id && setlist.id !== data.openId) setData({ ...data, openId: setlist.id });
  }
  const isDeleted = wanted !== undefined && !setlist && seen?.id === wanted && !isBlank(seen);
  const shown = setlist ?? (isDeleted ? seen : undefined);

  useEffect(() => {
    // Only a change is saved: opening the app, or starting over, writes nothing.
    if (data === base.current) return;
    const saved = save(data, base.current, discarded);
    if (saved.kind === 'unreadable') return onUnreadable(saved.text);
    setIsSaved(saved.kind === 'saved');
    if (saved.kind === 'failed') return;
    base.current = saved.data;
    setData((now) => merge(data, now, saved.data));
  }, [data, discarded, onUnreadable]);

  useEffect(
    () =>
      onSavedElsewhere((loaded) => {
        if (loaded.kind === 'unreadable') return loaded.text === discarded ? undefined : onUnreadable(loaded.text);
        // What this tab could not save stays, and is saved again.
        const before = base.current;
        base.current = loaded.data;
        setData((now) => merge(before, now, loaded.data));
      }),
    [discarded, onUnreadable],
  );

  // The bare address, and one of a setlist that is not here, lead to the last one opened.
  const isLost = !route || (wanted !== undefined && !setlist && !isDeleted);
  const last = data.setlists.find(({ id }) => id === data.openId);
  const home = last ? setlistPath(last.id) : SETLISTS;
  useEffect(() => {
    if (isLost) replace(home);
  }, [isLost, home]);

  const title = shown ? nameOf(shown) : 'Minhas setlists';
  useEffect(() => {
    // The browser also suggests it as the name of the PDF.
    document.title = isLost || title === DEFAULT_NAME ? 'Setlist Maker' : title;
  }, [isLost, title]);

  const change = (id: string, update: (setlist: Setlist) => Setlist) =>
    setData((old) => ({ ...old, setlists: old.setlists.map((each) => (each.id === id ? update(each) : each)) }));
  const add = (added: Setlist, index = 0) =>
    setData((old) => (old.setlists.some(({ id }) => id === added.id) ? old : { ...old, setlists: old.setlists.toSpliced(index, 0, added) }));
  const open = (added: Setlist) => {
    add(added);
    go(setlistPath(added.id));
  };

  if (isLost) return null;
  if (shown) {
    const isSheetOpen = route.screen === 'setlist' && route.isSheetOpen;
    return (
      <>
        {isDeleted && <DeletedSetlist onRestore={() => add(shown)} />}
        {/* What was being typed is still there if the setlist comes back. */}
        <Activity mode={isDeleted ? 'hidden' : 'visible'}>
          <OpenSetlist key={shown.id} setlist={shown} onChange={(update) => change(shown.id, update)} isSaved={isSaved} isSheetOpen={isSheetOpen} />
        </Activity>
      </>
    );
  }
  return (
    <Setlists
      setlists={data.setlists}
      cameFrom={seen?.id ?? data.openId}
      isSaved={isSaved}
      onNew={() => open(newSetlist())}
      onCopy={open}
      onChange={change}
      onDelete={(id) => {
        // Going back to it must not say that another tab did it.
        if (seen?.id === id) setSeen(undefined);
        setData((old) => ({ ...old, setlists: old.setlists.filter((each) => each.id !== id) }));
      }}
      onRestore={add}
    />
  );
}

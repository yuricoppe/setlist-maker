import { useCallback, useEffect, useRef, useState } from 'react';
import { DeletedSetlist } from './DeletedSetlist';
import { DEFAULT_NAME, nameOf, type Setlist } from './rules';
import { OpenSetlist } from './OpenSetlist';
import { go, replace, setlistPath, SETLISTS, useRoute } from './route';
import { Setlists } from './Setlists';
import { load, newData, newSetlist, onSavedElsewhere, save, type Data } from './storage';
import { UnreadableData } from './UnreadableData';
import { useVisibleArea } from './useVisibleArea';

export function App() {
  useVisibleArea();
  const [loaded, setLoaded] = useState(load);
  const onUnreadable = useCallback((text: string) => setLoaded({ kind: 'unreadable', text }), []);
  if (loaded.kind === 'unreadable') {
    const startOver = () => setLoaded({ kind: 'ready', data: newData(), canSave: true });
    return <UnreadableData text={loaded.text} onStartOver={startOver} />;
  }
  return <Screens initial={loaded.data} canSave={loaded.canSave} onUnreadable={onUnreadable} />;
}

type ScreensProps = { initial: Data; canSave: boolean; onUnreadable: (text: string) => void };

function Screens({ initial, canSave, onUnreadable }: ScreensProps) {
  const [data, setData] = useState(initial);
  const [isSaved, setIsSaved] = useState(canSave);
  const lastSaved = useRef(initial);
  const route = useRoute();
  const wanted = route?.screen === 'setlist' ? route.id : undefined;
  const setlist = data.setlists.find(({ id }) => id === wanted);
  /** The open setlist as it was last seen, for when another tab deletes it. */
  const [seen, setSeen] = useState(setlist);
  if (setlist && setlist !== seen) {
    setSeen(setlist);
    // Only when this tab opens it: another tab may have opened a different one since.
    if (setlist.id !== seen?.id && setlist.id !== data.openId) setData({ ...data, openId: setlist.id });
  }
  const isDeleted = wanted !== undefined && !setlist && seen?.id === wanted;

  useEffect(() => {
    // Only a change is saved: opening the app, or starting over, writes nothing.
    if (data === lastSaved.current) return;
    lastSaved.current = data;
    setIsSaved(save(data));
  }, [data]);

  useEffect(
    () =>
      // What this tab could not save would be lost: it stays, and the next change that can be saved wins.
      isSaved
        ? onSavedElsewhere((loaded) => {
            if (loaded.kind === 'unreadable') return onUnreadable(loaded.text);
            lastSaved.current = loaded.data;
            setData(loaded.data);
          })
        : undefined,
    [isSaved, onUnreadable],
  );

  // The bare address, and one of a setlist that is not here, lead to the last one opened.
  const isLost = !route || (wanted !== undefined && !setlist && !isDeleted);
  const last = data.setlists.find(({ id }) => id === data.openId);
  const home = last ? setlistPath(last.id) : SETLISTS;
  useEffect(() => {
    if (isLost) replace(home);
  }, [isLost, home]);

  const title = setlist ? nameOf(setlist) : 'Minhas setlists';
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
  if (isDeleted) return <DeletedSetlist onRestore={() => add(seen)} />;
  if (setlist) {
    const isSheetOpen = route.screen === 'setlist' && route.isSheetOpen;
    return <OpenSetlist key={setlist.id} setlist={setlist} onChange={(update) => change(setlist.id, update)} isSaved={isSaved} isSheetOpen={isSheetOpen} />;
  }
  return (
    <Setlists
      setlists={data.setlists}
      openId={data.openId}
      isSaved={isSaved}
      onNew={() => open(newSetlist())}
      onCopy={open}
      onChange={change}
      onDelete={(id) => setData((old) => ({ ...old, setlists: old.setlists.filter((each) => each.id !== id) }))}
      onRestore={add}
    />
  );
}

import { useEffect, useRef, useState } from 'react';
import type { Setlist } from './rules';
import { OpenSetlist } from './OpenSetlist';
import { load, newData, save, type Data } from './storage';
import { UnreadableData } from './UnreadableData';
import { useVisibleArea } from './useVisibleArea';

export function App() {
  useVisibleArea();
  const [loaded, setLoaded] = useState(load);
  if (loaded.kind === 'unreadable') {
    const startOver = () => setLoaded({ kind: 'ready', data: newData(), canSave: true });
    return <UnreadableData text={loaded.text} onStartOver={startOver} />;
  }
  return <Setlists initial={loaded.data} canSave={loaded.canSave} />;
}

function Setlists({ initial, canSave }: { initial: Data; canSave: boolean }) {
  const [data, setData] = useState(initial);
  const [isSaved, setIsSaved] = useState(canSave);
  const lastSaved = useRef(initial);

  useEffect(() => {
    // Only a change is saved: opening the app, or starting over, writes nothing.
    if (data === lastSaved.current) return;
    lastSaved.current = data;
    setIsSaved(save(data));
  }, [data]);

  const setlist = data.setlists.find(({ id }) => id === data.openId);
  if (!setlist) throw new Error('The open setlist is not in the data');
  const change = (update: (setlist: Setlist) => Setlist) =>
    setData((old) => ({ ...old, setlists: old.setlists.map((each) => (each.id === old.openId ? update(each) : each)) }));

  return <OpenSetlist setlist={setlist} onChange={change} isSaved={isSaved} />;
}

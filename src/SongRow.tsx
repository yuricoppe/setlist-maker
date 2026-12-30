import type { ReactNode } from 'react';
import { formatDuration, formatStart, minutesOf, type ScheduledSong } from './rules';
import { SongHandle, type HandleProps } from './SongHandle';
import { SongMenu } from './SongMenu';

type Props = {
  row: ScheduledSong;
  interval: number;
  /** The show time, on the first song that does not fit. */
  endOfShow?: number;
  /** The form that takes the place of the song while it is edited. */
  form?: ReactNode;
  isFirst: boolean;
  isLast: boolean;
  handle: HandleProps;
  onEdit: () => void;
  onStep: (by: -1 | 1) => void;
  onDelete: () => void;
};

export function SongRow({ row, interval, endOfShow, form, isFirst, isLast, handle, onEdit, onStep, onDelete }: Props) {
  const { song, start, startIsMinimum, isOver, heat } = row;
  const className = isOver ? 'band over' : 'band';
  const style = { '--heat': heatColour(heat), '--minutes': ((song.duration ?? 0) + interval) / 60 };
  return (
    <li data-song={song.id}>
      {endOfShow !== undefined && <p className="end-of-show">Fim dos {minutesOf(endOfShow)} min</p>}
      {form ? (
        // Its own key: a reused element would fade in from the colour of another.
        <div key="form" className={className} style={style}>
          {form}
        </div>
      ) : (
        <div key="song" className="swipe" data-held={handle.isHeld || undefined}>
          <div className={className} style={style}>
            <div className="details">
              <span className="start">
                <ClockIcon />
                <span className="hidden-text">{startIsMinimum ? 'Começa depois de ' : 'Começa em '}</span>
                {formatStart(start)}
                {startIsMinimum && <span aria-hidden="true">+</span>}
              </span>
              <span className="song">
                <span>{song.name}</span>
                {song.note && <span className="note">{song.note}</span>}
              </span>
              {song.duration === undefined ? (
                <span className="duration missing">sem duração</span>
              ) : (
                <span className="duration">
                  {formatDuration(song.duration)}
                  <small> min</small>
                </span>
              )}
            </div>
            <SongHandle song={song.name} {...handle} />
            <SongMenu
              song={song.name}
              isFirst={isFirst}
              isLast={isLast}
              onEdit={onEdit}
              onStep={onStep}
              onAskPosition={handle.onAskPosition}
              onDelete={onDelete}
            />
          </div>
        </div>
      )}
    </li>
  );
}

/** The colour of a moment of the show: three stretches between the four heat tokens. */
function heatColour(heat: number): string {
  const stretch = Math.min(2, Math.floor(heat * 3));
  const progress = Math.round((heat * 3 - stretch) * 100);
  return `color-mix(in srgb, var(--color-heat-${stretch + 2}) ${progress}%, var(--color-heat-${stretch + 1}))`;
}

function ClockIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="8" r="6.6" />
      <path d="M8 4.4V8l2.6 1.6" />
    </svg>
  );
}

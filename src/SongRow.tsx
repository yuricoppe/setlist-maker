import { formatDuration, formatStart, type ScheduledSong } from './rules';

type Props = { row: ScheduledSong; interval: number; /** The show time, on the first song that does not fit. */ endOfShow?: number };

export function SongRow({ row, interval, endOfShow }: Props) {
  const { song, start, startIsMinimum, isOver, heat } = row;
  return (
    <li>
      {endOfShow !== undefined && <p className="end-of-show">Fim dos {endOfShow / 60} min</p>}
      <div
        className={isOver ? 'band over' : 'band'}
        style={{ '--heat': heatColour(heat), '--minutes': ((song.duration ?? 0) + interval) / 60 }}
      >
        <span className="start">
          <ClockIcon />
          <span className="hidden-text">{startIsMinimum ? 'Começa depois de ' : 'Começa em '}</span>
          {formatStart(start)}
          {startIsMinimum && <span aria-hidden="true">+</span>}
        </span>
        <span className="song">
          {song.name}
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

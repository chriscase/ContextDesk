import { useState, type ReactNode } from "react";
import type { TimelineEvent } from "../../TriageWorkspace.js";
import type { StageId } from "../../Cases.js";
import { StageIcon } from "../../graphics.js";

type ActivityState = "loading" | "ready" | "unavailable";
const filters = ["Timeline", "Evidence", "Snapshots"] as const;
type Filter = typeof filters[number];

const icons = {
  discussion: <path d="M5 17H3V5h18v12H10l-5 4zM8 10h8M8 13h5"/>,
  refresh: <path d="M20 10a8 8 0 1 0-1 7M20 4v6h-6"/>,
  lock: <path d="M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3"/>,
  arrow: <path d="m9 6 6 6-6 6"/>,
  logs: <path d="M3 4h18v16H3zM12 4v16M6 9h3M6 13h3M15 9h3M15 13h3"/>,
  edit: <path d="m4 16 12-12 4 4-12 12H4zM14 6l4 4M13 20h7"/>,
};

export function RoomIcon({ name }: { name: keyof typeof icons }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"
      fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      {icons[name]}
    </svg>
  );
}

/** Counts of *case actions* in equal intervals. No inference about incident time or service traffic. */
export function ActivitySignal({ events }: { events: readonly TimelineEvent[] }) {
  const times = events.map((row) => Date.parse(row.serverTime)).filter(Number.isFinite);
  if (times.length < 2) return null;
  const start = times.reduce((a, b) => Math.min(a, b));
  const end = times.reduce((a, b) => Math.max(a, b));
  if (start === end) return null;
  const bins = Array<number>(32).fill(0);
  for (const time of times) {
    const bin = Math.min(bins.length - 1, Math.floor((time - start) * bins.length / (end - start)));
    bins[bin] = (bins[bin] ?? 0) + 1;
  }
  const max = Math.max(...bins);
  const from = new Date(start).toISOString();
  const through = new Date(end).toISOString();
  return (
    <figure className="incident-signal">
      <svg viewBox="0 0 192 44" role="img"
        aria-label={`Case activity from ${from} to ${through}, ${bins.length} equal intervals, peak ${max} events`}>
        {bins.map((n, i) => {
          const height = (n / max) * 42;
          return n
            ? <rect key={i} x={6 * i} y={43 - height} width={4} height={height} rx="1.5"
                fill={n === max ? "var(--success)" : "currentColor"} />
            : <circle key={i} cx={6 * i + 2} cy="42" r="1" fill="var(--muted)" />;
        })}
      </svg>
      <figcaption>{times.length} timed case events</figcaption>
    </figure>
  );
}

function inFilter(event: TimelineEvent, filter: Filter) {
  if (filter === "Evidence") return event.kind.startsWith("evidence_") || event.kind === "corpus_intake_committed";
  if (filter === "Snapshots") return event.kind === "snapshot_frozen";
  return true;
}

function recordedTime(row: TimelineEvent): ReactNode {
  const time = new Date(row.serverTime);
  if (!Number.isFinite(time.getTime())) return "Time unavailable";
  const iso = time.toISOString();
  return <time dateTime={iso} title={iso}>{iso.slice(5, 10)} · {iso.slice(11, 19)} UTC</time>;
}

export function IncidentActivity(props: {
  events: readonly TimelineEvent[];
  contributionCount: number;
  importedRunCount: number;
  state: ActivityState;
  refreshed: string | null;
  refresh: () => void;
  describe: (event: TimelineEvent) => { label: string; stage: StageId; open: () => void };
}) {
  const [filter, setFilter] = useState<Filter>("Timeline");
  const [limit, setLimit] = useState(5);
  const filtered = props.events.filter((event) => inFilter(event, filter));
  const shown = filtered.slice(-limit).reverse();
  const loading = props.state === "loading";
  return (
    <section className="incident-activity" aria-label="Recorded activity">
      <header>
        <h4>Recorded activity</h4>
        <button type="button" className="incident-refresh" onClick={props.refresh} disabled={loading}>
          <RoomIcon name="refresh" /> Refresh timeline
        </button>
      </header>
      <div className="incident-filters" role="group" aria-label="Filter recorded activity">
        {filters.map((name) => (
          <button key={name} type="button" aria-pressed={filter === name}
            onClick={() => { setFilter(name); setLimit(5); }}>
            {name}
          </button>
        ))}
      </div>
      <p role="status" className="incident-range">
        {loading ? "Refreshing case activity…" : props.state === "unavailable"
          ? "Could not load all case activity. Refresh to try again."
          : `${shown.length} of ${filtered.length} · Newest first`}
        {props.refreshed && <time dateTime={props.refreshed}>Updated {props.refreshed.slice(11, 19)} UTC</time>}
      </p>
      {shown.length ? (
        <ol className="incident-events">
          {shown.map((event) => {
            const { label, stage, open } = props.describe(event);
            return (
              <li key={event.seq}>
                <button type="button" onClick={open}>
                  <span className="incident-node" data-stage={stage}>
                    {event.kind === "snapshot_frozen" ? <RoomIcon name="lock" /> : <StageIcon stage={stage} size={16} />}
                  </span>
                  <span className="incident-event">
                    <strong>{label}</strong>
                    <span>{event.actorUsername} · {recordedTime(event)}</span>
                  </span>
                  <RoomIcon name="arrow" />
                </button>
              </li>
            );
          })}
        </ol>
      ) : props.state === "ready" ? (
        <p className="incident-empty">No {filter.toLowerCase()} events recorded.</p>
      ) : null}
      {filtered.length > limit && (
        <button type="button" className="incident-more" onClick={() => setLimit((n) => n + 10)}>
          Show older events
        </button>
      )}
      {props.state === "ready" && (
        <ul className="incident-stats" aria-label="Recorded totals">
          <li>{props.events.length} timeline event{props.events.length === 1 ? "" : "s"}</li>
          <li>{props.contributionCount} recorded contribution{props.contributionCount === 1 ? "" : "s"}</li>
          <li>{props.importedRunCount} imported external run{props.importedRunCount === 1 ? "" : "s"}</li>
        </ul>
      )}
    </section>
  );
}

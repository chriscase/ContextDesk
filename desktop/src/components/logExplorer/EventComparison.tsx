import type { ExplorerEventDto as Event } from "../../lib/engine/investigationReports";
import { formatEventTime, formatEventTimeTitle } from "../../lib/logExplorer/types";
import { IconChevronLeft, IconChevronRight, IconAlert } from "../icons";
import { semanticLevel } from "./VirtualizedEventList";
import "../../styles/components/log-comparison.css";

function wallTime(e: Event) {
  return (
    e.timeQuality === "wall" &&
    e.timestampProvenance !== "legacy_unknown" &&
    e.timestampProvenance !== "order_only" &&
    Number.isFinite(new Date(e.ts * 1000).valueOf())
  );
}

// A projection of the same bounded, filtered pages. Sequence is unique within
// this corpus. Overlapping lanes can contain the same record, even when their
// sources differ. Equal timestamps alone never identify a record.
export function residentComparison(
  lanes: readonly { id: string }[],
  pages: Record<string, Event[]>,
  quality: Event["timeQuality"],
) {
  const bySeq = new Map<number, Event>();
  const laneFor = new Map<number, string>();
  for (const { id } of lanes) {
    for (const event of pages[id] ?? []) {
      if (bySeq.has(event.seq)) continue;
      bySeq.set(event.seq, event);
      laneFor.set(event.seq, id);
    }
  }
  const events = Array.from(bySeq.values());
  const chronological = quality === "wall" && events.every(wallTime);
  events.sort((a, b) => (chronological ? a.ts - b.ts : 0) || a.seq - b.seq);
  const errors = events.filter((event) => {
    const level = semanticLevel(event.level).cssClass;
    return level === "error" || level === "fatal";
  });
  return {
    events,
    errors,
    bySeq,
    laneFor,
    chronological,
    sources: new Set(events.map((event) => event.source)).size,
  };
}

type Comparison = ReturnType<typeof residentComparison>;

function LayoutIcon({ merged }: { merged: boolean }) {
  return (
    <svg
      viewBox="0 0 18 18"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      aria-hidden="true"
    >
      {merged ? (
        <path d="M3 4h12M3 9h12M3 14h12" />
      ) : (
        <>
          <rect x="2" y="3" width="5" height="12" rx="1" />
          <rect x="11" y="3" width="5" height="12" rx="1" />
        </>
      )}
    </svg>
  );
}

export function ComparisonBar({
  view,
  merged,
  multiple,
  active,
  onMode,
  onJump,
  onCompose,
  canSplit,
}: {
  view: Comparison;
  merged: boolean;
  multiple: boolean;
  active: Event | null;
  onMode: (merge: boolean) => void;
  onJump: (event: Event) => void;
  onCompose: () => void;
  canSplit?: boolean;
}) {
  const { events, errors, sources } = view;
  if (!events.length && !multiple) return null;
  const jump = (forward: boolean) => {
    if (!errors.length) return;
    const start = events.findIndex((e) => e.seq === active?.seq);
    const targets = new Set(errors.map((e) => e.seq));
    for (let i = 1; i <= events.length; i++) {
      const index = forward ? start + i : (start < 0 ? events.length : start) - i;
      const e = events[(index + events.length) % events.length];
      if (targets.has(e.seq)) {
        onJump(e);
        return;
      }
    }
  };
  return (
    <div className="log-compare" role="group" aria-label="Loaded event comparison">
      {multiple ? (
        <div className="log-compare__modes" role="group" aria-label="Event layout">
          <button type="button" aria-pressed={!merged} onClick={() => onMode(false)}>
            <LayoutIcon merged={false} />
            Side by side
          </button>
          <button type="button" aria-pressed={merged} onClick={() => onMode(true)}>
            <LayoutIcon merged />
            Merged
          </button>
        </div>
      ) : (
        <button
          type="button"
          className="log-compare__compose"
          aria-haspopup="dialog"
          title={
            canSplit
              ? "Set up two lanes and choose sources"
              : "Choose sources for this lane. Widen the view to compare side by side."
          }
          onClick={onCompose}
        >
          <LayoutIcon merged={false} />
          {canSplit ? "Compare sources" : "Choose sources"}
        </button>
      )}
      <span
        className="log-compare__counts"
        title="Unique events in the loaded pages. Shared records count once."
      >
        <b>{events.length.toLocaleString()}</b> loaded{" "}
        <span>
          · {sources} {sources === 1 ? "source" : "sources"}
        </span>
      </span>
      <div className="log-compare__issues" data-active={errors.length > 0}>
        <span title="Error, critical and fatal levels in the loaded pages">
          <IconAlert />
          {errors.length.toLocaleString()} {errors.length === 1 ? "error" : "errors"}
        </span>
        <button
          type="button"
          aria-label="Previous loaded error"
          title="Previous loaded error"
          disabled={!errors.length}
          onClick={() => jump(false)}
        >
          <IconChevronLeft />
        </button>
        <button
          type="button"
          aria-label="Next loaded error"
          title="Next loaded error"
          disabled={!errors.length}
          onClick={() => jump(true)}
        >
          <IconChevronRight />
        </button>
      </div>
    </div>
  );
}

// Show differences in the recorded UTC values only. These hosts have no
// shared clock-skew bound, so elapsed request time cannot be inferred here.
function recordedGap(first: Event, second: Event) {
  const ms = Math.round((second.ts - first.ts) * 1000);
  if (first.ts === second.ts) return "Same timestamp";
  if (ms === 0) return "<1 ms apart";
  return ms < 1000
    ? ms + " ms apart"
    : (ms / 1000).toLocaleString(undefined, { maximumFractionDigits: 3 }) + " s apart";
}

export function EventPair({
  view,
  selected,
  active,
  onPair,
  onInspect,
}: {
  view: Comparison;
  selected: Set<number>;
  active: Event;
  onPair: (a: Event, b: Event) => void;
  onInspect: (event: Event) => void;
}) {
  if (!selected.has(active.seq) || selected.size > 2) return null;
  const current = view.bySeq.get(active.seq);
  if (!current || current.source !== active.source) return null;
  const trace = current.traceId;
  if (selected.size === 1) {
    if (!trace?.trim()) return null;
    const matches = view.events.filter(
      (e) => e.source !== current.source && e.traceId === trace,
    );
    if (!matches.length) return null;
    const distance = (e: Event) =>
      Math.abs(view.chronological ? e.ts - current.ts : e.seq - current.seq);
    const nearest = matches.reduce((a, b) => (distance(a) <= distance(b) ? a : b));
    return (
      <div className="log-pair log-pair--suggestion">
        <span>
          {matches.length} loaded {matches.length === 1 ? "event has" : "events have"}{" "}
          this trace ID in other sources
        </span>
        <button
          type="button"
          title={nearest.source}
          onClick={() => onPair(current, nearest)}
        >
          Compare with #{nearest.seq} <IconChevronRight />
        </button>
      </div>
    );
  }
  const pair = view.events.filter((event) => selected.has(event.seq));
  if (pair.length !== 2) return null;
  const [first, second] = pair;
  const matched = trace?.trim() && first.traceId === second.traceId;
  return (
    <section aria-label="Selected event comparison" className="log-pair">
      <div className="log-pair__summary">
        <strong>
          {view.chronological ? recordedGap(first, second) : "Sequence order only"}
        </strong>
        <span>
          {matched
            ? "Same trace ID · " + trace
            : first.traceId && second.traceId
              ? "Different trace IDs"
              : "Trace ID missing"}
        </span>
      </div>
      <div className="log-pair__events">
        {pair.map((event) => (
          <button
            type="button"
            key={event.seq}
            title={
              formatEventTimeTitle(
                event.ts,
                event.timeQuality,
                event.unresolvedLocalTimestamp,
              ) +
              " · " +
              event.source
            }
            aria-label={"Inspect selected event " + event.seq + " from " + event.source}
            aria-pressed={event.seq === current.seq}
            onClick={() => onInspect(event)}
          >
            <b>#{event.seq}</b>
            <span>{event.source}</span>
            {view.chronological && (
              <time>
                {formatEventTime(event.ts, event.timeQuality, {
                  minTs: first.ts,
                  maxTs: second.ts,
                })}
              </time>
            )}
          </button>
        ))}
      </div>
      <small>
        {view.chronological
          ? "Recorded UTC values only. Clock skew is unknown."
          : "A shared wall clock is unavailable."}
        {matched ? " IDs can repeat across systems." : ""}
      </small>
    </section>
  );
}

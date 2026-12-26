import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  hostLoadLogOperationalMetricsAttachment,
  hostLogQueryEvents,
  hostLogSharedTimelineSummary,
  hostRemoveLogOperationalMetricsAttachment,
  hostSaveLogOperationalMetricsAttachment,
  type EventQueryDto,
  type ExplorerEventDto,
  type OperationalMetricsAttachmentDto,
  type OperationalMetricsAttachmentMetadataDto,
  type SharedTimelineLaneSummaryDto,
  type SharedTimelineSeverity,
  type SharedTimelineSummaryDto,
} from "../../lib/host";
import {
  formatCanonicalUtc,
  timeQualityLabel,
} from "../../lib/logExplorer/types";
import { HELP_TIMELINE_NAVIGATOR } from "../../lib/helpContent";
import { HelpTip } from "../HelpTip";
import { OperationalMetricTracks } from "./OperationalMetricTracks";
import {
  metricDocumentTimeRange,
  metricLoadGate,
  validateOperationalMetricsDocument,
  type OperationalMetricRange,
  type OperationalMetricsDocumentV1,
} from "../../lib/logExplorer/operationalMetrics";
import "./TimelineNavigator.css";

const NAVIGATOR_BUCKETS = 96;
const NO_CLOCK_ROW = "Top visible row has no clock time";
/**
 * Below this measured topline width the severity legend drops its words and
 * keeps letter glyphs only, so the error-present chip and the interval label
 * can never collide (#641).
 */
const LEGEND_WORDS_MIN_TOPLINE_WIDTH_PX = 1280;
const MAX_SESSION_METRIC_BYTES = 8 * 1_048_576;
const MAX_SESSION_METRIC_SERIES = 32;
const MAX_SESSION_METRIC_POINTS = 250_000;

function attachmentErrorCode(cause: unknown): string | null {
  if (
    typeof cause === "object" &&
    cause !== null &&
    "code" in cause &&
    typeof cause.code === "string"
  ) {
    return cause.code;
  }
  return null;
}

function attachmentFailureDetail(cause: unknown): string {
  if (cause instanceof Error) return cause.message;
  if (typeof cause === "string") return cause;
  if (typeof cause !== "object" || cause === null) {
    return "The operation did not complete.";
  }
  if (
    "diagnostics" in cause &&
    Array.isArray(cause.diagnostics) &&
    cause.diagnostics.length > 0
  ) {
    return cause.diagnostics
      .slice(0, 3)
      .map((diagnostic) => {
        if (typeof diagnostic !== "object" || diagnostic === null) {
          return "invalid metric document";
        }
        const path =
          "path" in diagnostic && typeof diagnostic.path === "string"
            ? diagnostic.path
            : "$";
        const message =
          "message" in diagnostic && typeof diagnostic.message === "string"
            ? diagnostic.message
            : "is invalid";
        return `${path}: ${message}`;
      })
      .join("; ");
  }
  switch (attachmentErrorCode(cause)) {
    case "too_large":
      return "The metric document exceeds the supported size.";
    case "invalid_source":
      return "The attachment display name or provenance is invalid.";
    case "unsupported_attachment_version":
    case "unsupported_metric_schema":
      return "This build does not support the metric document version.";
    case "corrupt":
      return "The stored attachment failed integrity checks.";
    case "storage":
      return "Application storage could not complete the operation.";
    default:
      return "The operation did not complete.";
  }
}

function attachmentRecoveryMessage(cause: unknown): string {
  switch (attachmentErrorCode(cause)) {
    case "corrupt":
      return "The stored metric attachment failed integrity checks and was not loaded. Replace or remove the attachment.";
    case "unsupported_attachment_version":
    case "unsupported_metric_schema":
      return "The stored metric attachment uses a version this build cannot read. Remove it or open the corpus with a compatible build.";
    case "corpus_unavailable":
      return "The metric attachment could not be restored because this corpus is unavailable.";
    case "storage":
      return "The metric attachment could not be read from application storage.";
    default:
      return `Metric attachment unavailable: ${attachmentFailureDetail(cause)}`;
  }
}

type Props = {
  corpusId: string;
  filter: EventQueryDto;
  /** Defer the bounded summary until the first evidence page has settled. */
  ready?: boolean;
  emptySourceScope?: boolean;
  residentEvents: ExplorerEventDto[];
  /** First visible authoritative event in the lane most recently scrolled. */
  viewportEvent?: Pick<ExplorerEventDto, "seq" | "ts" | "timeQuality"> | null;
  lanes?: {
    id: string;
    label: string;
    sources: string[];
    /** Explicitly include every source matching the global filter. */
    allSources?: boolean;
    emptySourceScope?: boolean;
  }[];
  onSeekSeq: (seq: number, target?: ExplorerEventDto) => Promise<void> | void;
};

type LaneSummaryState = {
  id: string;
  label: string;
  summary: SharedTimelineLaneSummaryDto | null;
  error: string | null;
};

const LEVELS: {
  key: SharedTimelineSeverity;
  label: string;
  glyph: string;
}[] = [
  { key: "error", label: "Error", glyph: "E" },
  { key: "warn", label: "Warning", glyph: "W" },
  { key: "info", label: "Info", glyph: "I" },
  { key: "debug", label: "Debug", glyph: "D" },
  { key: "other", label: "Other", glyph: "O" },
];

function levelCounts(summary: SharedTimelineSummaryDto, index: number) {
  const result: Record<SharedTimelineSeverity, number> = {
    error: 0,
    warn: 0,
    info: 0,
    debug: 0,
    other: 0,
  };
  for (const series of summary.severitySeries) {
    result[series.severity] = series.counts[index] ?? 0;
  }
  return result;
}

function levelSummary(summary: SharedTimelineSummaryDto, index: number) {
  const counts = levelCounts(summary, index);
  return LEVELS.filter(({ key }) => counts[key] > 0)
    .map(({ key, label }) => `${label} ${counts[key]}`)
    .join(", ");
}

function bucketBounds(summary: SharedTimelineSummaryDto, index: number) {
  return (
    summary.buckets[index] ?? {
      index,
      start: summary.spanFrom ?? 0,
      end: summary.spanTo ?? summary.spanFrom ?? 0,
    }
  );
}

// Only a mixed result with a separate order segment excludes rows from
// its slots. On an event-order axis the segment describes the slots themselves.
function timelineAxis({ timeQuality, orderOnly }: SharedTimelineSummaryDto) {
  if (timeQuality === "mixed" && orderOnly) {
    return { quality: "wall" as const, excluded: orderOnly };
  }
  return { quality: timeQuality, excluded: null };
}

function noClockNote(summary: SharedTimelineSummaryDto) {
  const { totalMatched } = summary;
  if (!totalMatched) return null;
  const { quality, excluded } = timelineAxis(summary);
  if (quality === "order_only") {
    return totalMatched === 1
      ? "The 1 matching event has no clock time. This chart shows event order."
      : `None of the ${totalMatched.toLocaleString()} matching events have a clock time. This chart shows event order.`;
  }
  if (quality === "mixed") {
    return "Some matching events have no clock time; their count is unavailable. The timeline cannot separate these events from clock times. Use the event list to review matches.";
  }
  if (!excluded) return null;
  const { count, firstSeq, lastSeq } = excluded;
  return count === 1
    ? `1 matching event has no clock time and is not on this chart (seq ${firstSeq}).`
    : `${count.toLocaleString()} matching events have no clock time and are not on this chart (seq ${firstSeq}–${lastSeq}).`;
}

function compactTime(summary: SharedTimelineSummaryDto, ts: number) {
  const { quality } = timelineAxis(summary);
  if (quality === "order_only") return `order ${ts}`;
  if (quality === "mixed" && ts < 946_684_800) {
    return `~order ${ts}`;
  }
  try {
    const iso = new Date(ts * 1000).toISOString();
    const startDay = new Date((summary.spanFrom ?? ts) * 1000)
      .toISOString()
      .slice(0, 10);
    const endDay = new Date((summary.spanTo ?? ts) * 1000)
      .toISOString()
      .slice(0, 10);
    const label =
      startDay === endDay
        ? `${iso.slice(11, 19)}Z`
        : `${iso.slice(0, 10)} ${iso.slice(11, 16)}Z`;
    return `${quality === "mixed" ? "~" : ""}${label}`;
  } catch {
    return "invalid time";
  }
}

function bucketLabel(summary: SharedTimelineSummaryDto, index: number) {
  const { start, end } = bucketBounds(summary, index);
  const { quality } = timelineAxis(summary);
  if (quality === "wall") {
    return `${formatCanonicalUtc(start)}–${formatCanonicalUtc(Math.max(start, end - 1))}`;
  }
  if (quality === "order_only") {
    return `order ${start}–${Math.max(start, end - 1)}`;
  }
  return `mixed time/order ${start}–${Math.max(start, end - 1)}`;
}

function compactBucketRange(summary: SharedTimelineSummaryDto, index: number) {
  const { start, end } = bucketBounds(summary, index);
  return `${compactTime(summary, start)}–${compactTime(
    summary,
    Math.max(start, end - 1),
  )}`;
}

/**
 * Fixed-size corpus navigator. While expanded it performs bounded summary
 * queries; dragging never queries until the user commits a position.
 */
export function TimelineNavigator({
  corpusId,
  filter,
  ready = true,
  emptySourceScope = false,
  residentEvents,
  viewportEvent = null,
  lanes = [],
  onSeekSeq,
}: Props) {
  const [open, setOpen] = useState(true);
  const [response, setResponse] = useState<SharedTimelineSummaryDto | null>(null);
  // Keep the original quality for metric attachment checks. Only an unambiguous
  // axis may drive the chart, viewport, resident window or seek query.
  const summary =
    response && timelineAxis(response).quality !== "mixed" ? response : null;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [laneSummaries, setLaneSummaries] = useState<LaneSummaryState[]>([]);
  const [previewIndex, setPreviewIndex] = useState(0);
  const [detailIndex, setDetailIndex] = useState<number | null>(null);
  const [committedIndex, setCommittedIndex] = useState<number | null>(null);
  const [sharedCursorTimestamp, setSharedCursorTimestamp] = useState<
    number | null
  >(null);
  const [cursorReadingsVisible, setCursorReadingsVisible] = useState(false);
  const cursorVisibilitySources = useRef(new Set<string>());
  const [metricDocument, setMetricDocument] =
    useState<OperationalMetricsDocumentV1 | null>(null);
  const [metricFileName, setMetricFileName] = useState<string | null>(null);
  const [metricAttachment, setMetricAttachment] =
    useState<OperationalMetricsAttachmentMetadataDto | null>(null);
  const [metricError, setMetricError] = useState<string | null>(null);
  const [metricBusy, setMetricBusy] = useState<
    "restoring" | "saving" | "removing" | null
  >(null);
  const [confirmMetricRemoval, setConfirmMetricRemoval] = useState(false);
  const [metricsOpen, setMetricsOpen] = useState(false);
  const [metricDensity, setMetricDensity] = useState<
    "compact" | "standard" | "detailed"
  >("compact");
  const [metricSelection, setMetricSelection] =
    useState<OperationalMetricRange | null>(null);
  const [metricViewRange, setMetricViewRange] =
    useState<OperationalMetricRange | null>(null);
  const canZoomMetricSelection =
    metricSelection != null && metricSelection.to - metricSelection.from >= 1;
  const metricRange = metricDocument
    ? metricDocumentTimeRange(metricDocument)
    : null;
  const metricExtendsBeyondLogTimeline =
    metricRange != null &&
    summary?.spanFrom != null &&
    summary.spanTo != null &&
    (metricRange.from < summary.spanFrom || metricRange.to > summary.spanTo);
  const [status, setStatus] = useState("Loading bounded timeline summary…");
  const [legendDensity, setLegendDensity] = useState<"full" | "compact">(
    "full",
  );
  const legendResizeObserver = useRef<ResizeObserver | null>(null);
  const observeTopline = useCallback((node: HTMLDivElement | null) => {
    legendResizeObserver.current?.disconnect();
    legendResizeObserver.current = null;
    if (!node) return;
    const applyDensity = () => {
      const width = node.getBoundingClientRect().width;
      setLegendDensity(
        width > 0 && width < LEGEND_WORDS_MIN_TOPLINE_WIDTH_PX
          ? "compact"
          : "full",
      );
    };
    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(applyDensity);
      observer.observe(node);
      legendResizeObserver.current = observer;
    }
    applyDensity();
  }, []);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const metricInputRef = useRef<HTMLInputElement>(null);
  const metricRestoreRequest = useRef(0);
  const summaryRequest = useRef(0);
  const seekRequest = useRef(0);
  const effectiveFilter: EventQueryDto = metricViewRange
    ? {
        ...filter,
        timeFrom: Math.floor(
          Math.max(filter.timeFrom ?? -Infinity, metricViewRange.from),
        ),
        timeTo: Math.ceil(
          Math.min(filter.timeTo ?? Infinity, metricViewRange.to),
        ),
      }
    : filter;
  const effectiveFilterKey = JSON.stringify(effectiveFilter);
  const laneKey = JSON.stringify(
    lanes.map((lane) => ({
      id: lane.id,
      sources: lane.sources,
      allSources: lane.allSources,
      emptySourceScope: lane.emptySourceScope,
    })),
  );

  const clearDetail = useCallback(() => {
    setDetailIndex(null);
  }, []);

  const updateCursorVisibility = useCallback(
    (
      source: "timeline-pointer" | "timeline-focus" | "metrics",
      active: boolean,
    ) => {
      const next = new Set(cursorVisibilitySources.current);
      if (active) next.add(source);
      else next.delete(source);
      cursorVisibilitySources.current = next;
      setCursorReadingsVisible(next.size > 0);
    },
    [],
  );

  useEffect(() => {
    if (detailIndex == null) return;
    const dismissOnPointer = () => clearDetail();
    document.addEventListener("pointerdown", dismissOnPointer, true);
    return () =>
      document.removeEventListener("pointerdown", dismissOnPointer, true);
  }, [clearDetail, detailIndex]);

  const applyStoredMetricAttachment = useCallback(
    (attachment: OperationalMetricsAttachmentDto) => {
      const parsed = JSON.parse(attachment.documentText) as unknown;
      const validated = validateOperationalMetricsDocument(parsed);
      if (!validated.ok) {
        throw new Error("stored document failed renderer validation");
      }
      setMetricDocument(validated.data);
      setMetricAttachment(attachment.metadata);
      setMetricFileName(attachment.metadata.displayName);
      setMetricError(null);
      setMetricsOpen(true);
      setMetricSelection(null);
      setMetricViewRange(null);
      return validated.data;
    },
    [],
  );

  useEffect(() => {
    const request = ++metricRestoreRequest.current;
    setMetricDocument(null);
    setMetricAttachment(null);
    setMetricFileName(null);
    setMetricError(null);
    setMetricsOpen(false);
    setConfirmMetricRemoval(false);
    if (!open || !ready) {
      setMetricBusy(null);
      return;
    }
    setMetricBusy("restoring");
    void hostLoadLogOperationalMetricsAttachment(corpusId)
      .then((attachment) => {
        if (request !== metricRestoreRequest.current) return;
        applyStoredMetricAttachment(attachment);
      })
      .catch((cause) => {
        if (request !== metricRestoreRequest.current) return;
        if (attachmentErrorCode(cause) === "missing") return;
        setMetricError(attachmentRecoveryMessage(cause));
      })
      .finally(() => {
        if (request === metricRestoreRequest.current) setMetricBusy(null);
      });
    return () => {
      if (request === metricRestoreRequest.current) {
        metricRestoreRequest.current += 1;
      }
    };
  }, [applyStoredMetricAttachment, corpusId, open, ready]);

  useEffect(() => {
    setDetailIndex(null);
    cursorVisibilitySources.current.clear();
    setCursorReadingsVisible(false);
    if (!open) {
      summaryRequest.current += 1;
      return;
    }
    if (!ready) {
      summaryRequest.current += 1;
      setLoading(true);
      setError(null);
      setResponse(null);
      setLaneSummaries([]);
      setCommittedIndex(null);
      setStatus("Waiting for first evidence rows…");
      return;
    }
    if (emptySourceScope) {
      summaryRequest.current += 1;
      setLoading(false);
      setError(null);
      setResponse(null);
      setLaneSummaries([]);
      setStatus("No events match the visible lane sources");
      return;
    }
    const request = ++summaryRequest.current;
    setLoading(true);
    setError(null);
    setResponse(null);
    setLaneSummaries([]);
    setCommittedIndex(null);
    setStatus("Loading bounded timeline summary…");
    const requestedLanes =
      lanes.length > 1
        ? lanes.slice(0, 4).map((lane) =>
            lane.allSources
              ? { sources: [], allSources: true }
              : {
                  sources: lane.emptySourceScope ? [] : lane.sources,
                },
          )
        : [];
    void hostLogSharedTimelineSummary(
      corpusId,
      effectiveFilter,
      requestedLanes,
      NAVIGATOR_BUCKETS,
    )
      .then((next) => {
        if (request !== summaryRequest.current) return;
        setResponse(next);
        setPreviewIndex(0);
        const { quality, excluded } = timelineAxis(next);
        if (quality === "mixed") {
          setSharedCursorTimestamp(null);
          setLaneSummaries([]);
          setStatus(
            next.totalMatched
              ? "Timeline unavailable"
              : "No events match the current filters",
          );
          return;
        }
        setSharedCursorTimestamp(next.spanFrom);
        setLaneSummaries(
          lanes.length > 1
            ? lanes.slice(0, 4).map((lane, index) => {
                const result = next.lanes.find(
                  (candidate) => candidate.laneIndex === index,
                );
                return {
                  id: lane.id,
                  label: lane.label,
                  summary: result ?? null,
                  error: result ? null : "lane coverage unavailable",
                };
              })
            : [],
        );
        const coverage = excluded
          ? `· ${(next.totalMatched - excluded.count).toLocaleString()} on the timeline`
          : "summarized";
        setStatus(
          next.totalMatched === 0
            ? "No events match the current filters"
            : `${next.totalMatched.toLocaleString()} matching events ${coverage} in ${next.bucketCount} fixed slots`,
        );
      })
      .catch((cause) => {
        if (request !== summaryRequest.current) return;
        setError(String(cause));
        setResponse(null);
        setLaneSummaries([]);
        setStatus("Timeline summary unavailable");
      })
      .finally(() => {
        if (request === summaryRequest.current) setLoading(false);
      });
    return () => {
      if (request === summaryRequest.current) summaryRequest.current += 1;
    };
    // Keys intentionally represent the complete serializable predicates.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [corpusId, effectiveFilterKey, emptySourceScope, laneKey, open, ready]);

  const clockAxis = summary != null && timelineAxis(summary).quality === "wall";
  const note = response && noClockNote(response);
  const counts = summary?.counts ?? [];
  const maxCount = Math.max(1, ...counts);
  const sharedCursorPosition =
    summary?.spanFrom != null &&
    summary.spanTo != null &&
    summary.spanTo > summary.spanFrom
      ? Math.max(
          0,
          Math.min(
            100,
            (((sharedCursorTimestamp ?? summary.spanFrom) - summary.spanFrom) /
              (summary.spanTo - summary.spanFrom)) *
              100,
          ),
        )
      : 0;
  const timelineSelectionStyle = useMemo(() => {
    if (
      !metricSelection ||
      summary?.spanFrom == null ||
      summary.spanTo == null ||
      summary.spanTo <= summary.spanFrom
    ) {
      return null;
    }
    const from = Math.max(summary.spanFrom, metricSelection.from);
    const to = Math.min(summary.spanTo, metricSelection.to);
    if (to <= from) return null;
    const span = summary.spanTo - summary.spanFrom;
    return {
      left: `${((from - summary.spanFrom) / span) * 100}%`,
      width: `${((to - from) / span) * 100}%`,
    };
  }, [metricSelection, summary]);
  const cursorVisible = sharedCursorTimestamp != null;
  const visibleDetailIndex =
    detailIndex ?? (cursorVisible && cursorReadingsVisible ? previewIndex : null);

  // Different rows may carry the same raw timestamp. Track sequence too.
  const { seq, ts, timeQuality } = viewportEvent ?? {};
  useLayoutEffect(() => {
    if (
      ts == null ||
      summary?.spanFrom == null ||
      summary.spanTo == null ||
      summary.bucketCount === 0
    ) {
      return;
    }
    if (clockAxis && timeQuality !== "wall") {
      setSharedCursorTimestamp(null);
      setDetailIndex(null);
      return;
    }
    const timestamp = Math.max(summary.spanFrom, Math.min(summary.spanTo, ts));
    const index = Math.max(
      0,
      Math.min(
        summary.bucketCount - 1,
        Math.floor((timestamp - summary.spanFrom) / summary.bucketWidth),
      ),
    );
    setSharedCursorTimestamp(timestamp);
    setPreviewIndex(index);
  }, [summary, clockAxis, seq, ts, timeQuality]);

  const residentIndexes = useMemo(() => {
    if (!summary || summary.spanFrom == null || summary.bucketCount === 0) {
      return new Set<number>();
    }
    const indexes = new Set<number>();
    for (const event of residentEvents) {
      if (clockAxis && event.timeQuality !== "wall") continue;
      const index = Math.floor(
        (event.ts - summary.spanFrom) / summary.bucketWidth,
      );
      if (index >= 0 && index < summary.bucketCount) indexes.add(index);
    }
    return indexes;
  }, [residentEvents, summary, clockAxis]);
  const residentRange = useMemo(() => {
    const sorted = [...residentIndexes].sort((a, b) => a - b);
    if (!summary || sorted.length === 0) return null;
    const from = sorted[0];
    const to = sorted[sorted.length - 1];
    return {
      left: `${(from / summary.bucketCount) * 100}%`,
      width: `${((to - from + 1) / summary.bucketCount) * 100}%`,
    };
  }, [residentIndexes, summary]);

  const previewTimestamp = useCallback(
    (timestamp: number) => {
      if (
        !summary ||
        summary.spanFrom == null ||
        summary.bucketCount === 0 ||
        summary.bucketWidth <= 0
      ) {
        return null;
      }
      const index = Math.max(
        0,
        Math.min(
          summary.bucketCount - 1,
          Math.floor((timestamp - summary.spanFrom) / summary.bucketWidth),
        ),
      );
      setSharedCursorTimestamp(timestamp);
      setPreviewIndex(index);
      return index;
    },
    [summary],
  );

  const previewTimelinePointer = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (
        !summary ||
        summary.spanFrom == null ||
        summary.spanTo == null ||
        summary.spanTo <= summary.spanFrom
      ) {
        return;
      }
      const rect = event.currentTarget.getBoundingClientRect();
      if (rect.width <= 0) return;
      const ratio = Math.max(
        0,
        Math.min(1, (event.clientX - rect.left) / rect.width),
      );
      const index = previewTimestamp(
        summary.spanFrom + ratio * (summary.spanTo - summary.spanFrom),
      );
      if (index != null) updateCursorVisibility("timeline-pointer", true);
    },
    [previewTimestamp, summary, updateCursorVisibility],
  );

  const showTimelineContextDetail = useCallback(
    (event: ReactMouseEvent<HTMLDivElement>) => {
      event.preventDefault();
      if (
        !summary ||
        summary.spanFrom == null ||
        summary.spanTo == null ||
        summary.spanTo <= summary.spanFrom
      ) {
        return;
      }
      const rect = event.currentTarget.getBoundingClientRect();
      if (rect.width <= 0) return;
      const ratio = Math.max(
        0,
        Math.min(1, (event.clientX - rect.left) / rect.width),
      );
      const index = previewTimestamp(
        summary.spanFrom + ratio * (summary.spanTo - summary.spanFrom),
      );
      if (index != null) {
        setDetailIndex(index);
      }
    },
    [previewTimestamp, summary],
  );

  const corpusMetricGate = useMemo(
    () =>
      metricLoadGate(response, {
        loading,
        error,
      }),
    [response, loading, error],
  );
  const metricSeriesHaveWallTime =
    metricDocument?.series.every((series) => series.timeQuality === "wall") ??
    false;
  const metricOverlapsLogTimeline =
    metricRange != null &&
    summary?.spanFrom != null &&
    summary.spanTo != null &&
    metricRange.to >= summary.spanFrom &&
    metricRange.from <= summary.spanTo;
  const metricsCanRender =
    metricDocument != null &&
    corpusMetricGate.allowed &&
    metricSeriesHaveWallTime &&
    metricOverlapsLogTimeline;
  const metricsBlockReason =
    metricDocument == null
      ? null
      : !corpusMetricGate.allowed
        ? corpusMetricGate.reason
        : !metricSeriesHaveWallTime
          ? "Attached metrics need explicit wall-clock timestamps for every series before they can be aligned."
          : !metricOverlapsLogTimeline
            ? "Attached metric timestamps do not overlap the current log timeline."
            : null;
  const metricsHelpId = "timeline-metric-load-reason";

  const importSessionMetrics = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    setMetricError(null);
    if (file.size > MAX_SESSION_METRIC_BYTES) {
      setMetricError("Metric bundle exceeds the 8 MB session import limit.");
      return;
    }
    const priorDocument = metricDocument;
    const priorAttachment = metricAttachment;
    const priorFileName = metricFileName;
    try {
      const documentText = await file.text();
      const parsed = JSON.parse(documentText) as unknown;
      const validated = validateOperationalMetricsDocument(parsed);
      if (!validated.ok) {
        throw new Error(
          validated.issues
            .slice(0, 3)
            .map((issue) => `${issue.path}: ${issue.message}`)
            .join("; "),
        );
      }
      const pointCount = validated.data.series.reduce(
        (total, series) => total + series.points.length,
        0,
      );
      if (validated.data.series.length > MAX_SESSION_METRIC_SERIES) {
        throw new Error(
          `Metric bundle has more than ${MAX_SESSION_METRIC_SERIES} series.`,
        );
      }
      if (pointCount > MAX_SESSION_METRIC_POINTS) {
        throw new Error(
          `Metric bundle has more than ${MAX_SESSION_METRIC_POINTS.toLocaleString()} points.`,
        );
      }
      setMetricBusy("saving");
      const saved = await hostSaveLogOperationalMetricsAttachment(
        corpusId,
        documentText,
        file.name,
      );
      const stored = applyStoredMetricAttachment(saved);
      const storedRange = metricDocumentTimeRange(stored);
      previewTimestamp(storedRange.from);
    } catch (cause) {
      setMetricDocument(priorDocument);
      setMetricAttachment(priorAttachment);
      setMetricFileName(priorFileName);
      setMetricError(`Metrics not attached: ${attachmentFailureDetail(cause)}`);
    } finally {
      setMetricBusy(null);
    }
  };

  const removeMetricAttachment = async () => {
    setMetricBusy("removing");
    setMetricError(null);
    try {
      await hostRemoveLogOperationalMetricsAttachment(corpusId);
      setMetricDocument(null);
      setMetricAttachment(null);
      setMetricFileName(null);
      setMetricsOpen(false);
      setMetricSelection(null);
      setMetricViewRange(null);
      setConfirmMetricRemoval(false);
    } catch (cause) {
      setMetricError(
        `Metric attachment not removed: ${attachmentRecoveryMessage(cause)}`,
      );
    } finally {
      setMetricBusy(null);
    }
  };

  const seekBucket = async (index: number) => {
    if (!summary || summary.bucketCount === 0) return;
    const request = ++seekRequest.current;
    const { start, end } = bucketBounds(summary, index);
    setPreviewIndex(index);
    setSharedCursorTimestamp((start + end) / 2);
    setError(null);
    setStatus(`Seeking ${compactBucketRange(summary, index)}…`);
    try {
      const page = await hostLogQueryEvents(corpusId, {
        ...effectiveFilter,
        wallTimeOnly: clockAxis,
        timeFrom: start,
        timeTo: end,
        afterSeq: null,
        afterTs: null,
        beforeSeq: null,
        beforeTs: null,
        limit: 1,
        sortByTime: true,
      });
      if (request !== seekRequest.current) return;
      const event = page.events[0];
      if (!event) {
        setStatus(`No event in ${compactBucketRange(summary, index)}`);
        return;
      }
      await onSeekSeq(event.seq, event);
      if (request !== seekRequest.current) return;
      setCommittedIndex(index);
      setStatus(
        `Moved to seq ${event.seq} · ${compactTime(summary, event.ts)} · bounded neighborhood loaded`,
      );
    } catch (cause) {
      if (request !== seekRequest.current) return;
      setError(String(cause));
      setStatus("Could not move to that timeline position");
    }
  };

  const seekTimestamp = (timestamp: number) => {
    const index = previewTimestamp(timestamp);
    if (index != null) void seekBucket(index);
  };

  const toggleTimeline = (
    <button
      type="button"
      className="timeline-navigator__toggle"
      aria-expanded={open}
      aria-controls="log-explorer-timeline-navigator"
      data-testid="timeline-navigator-toggle"
      ref={toggleRef}
      aria-label={open ? "Collapse timeline" : "Expand timeline"}
      onClick={() => {
        setOpen((value) => {
          const next = !value;
          if (!next) setStatus("Timeline collapsed · no timeline work");
          return next;
        });
        requestAnimationFrame(() => toggleRef.current?.focus());
      }}
    >
      <span aria-hidden="true">{open ? "▾" : "▸"}</span>
      Timeline
    </button>
  );

  return (
    <section
      className="log-explorer__navigator timeline-navigator"
      data-testid="timeline-navigator"
      data-open={open ? "true" : "false"}
      style={{ flexBasis: "100%", flexShrink: 0, maxWidth: "100%" }}
    >
      {toggleTimeline}
      {!open ? (
        <span className="timeline-navigator__collapsed-copy">
          Collapsed · no timeline work
        </span>
      ) : (
        <div
          id="log-explorer-timeline-navigator"
          className="log-explorer__navigator-body timeline-navigator__body"
          role="region"
          aria-label="Timeline and aligned metric tracks"
          tabIndex={0}
          onKeyDown={(event) => {
            if (event.key !== "Escape") return;
            if (
              event.target instanceof HTMLSelectElement &&
              metricSelection == null &&
              detailIndex == null &&
              !cursorReadingsVisible
            ) {
              return;
            }
            event.preventDefault();
            if (metricSelection != null) {
              setMetricSelection(null);
              setStatus(
                metricViewRange
                  ? "Selection cleared · current zoom preserved"
                  : "Selection cleared",
              );
              return;
            }
            if (detailIndex != null || cursorReadingsVisible) {
              clearDetail();
              cursorVisibilitySources.current.clear();
              setCursorReadingsVisible(false);
              return;
            }
            setOpen(false);
            setStatus("Timeline collapsed · no timeline work");
            requestAnimationFrame(() => toggleRef.current?.focus());
          }}
        >
          {loading ? <span>Loading summary…</span> : null}
          {error ? (
            <span role="alert" className="log-explorer__error">
              {error}
            </span>
          ) : null}
          {response && (response.bucketCount > 0 || note) ? (
            <>
              <div
                className="timeline-navigator__track"
                data-testid="timeline-navigator-track"
              >
                <div
                  className="timeline-navigator__topline"
                  data-legend-density={legendDensity}
                  ref={observeTopline}
                >
                  {summary && (
                    <>
                      <span
                        className="timeline-navigator__error-key"
                        data-testid="timeline-error-present-key"
                      >
                        <b aria-hidden="true">◆</b>
                        Error present
                      </span>
                      <span
                        className="timeline-navigator__current"
                        data-testid="timeline-current-summary"
                      >
                        {cursorVisible
                          ? `${compactTime(summary, bucketBounds(summary, previewIndex).start)} · ${counts[previewIndex] ?? 0} events`
                          : NO_CLOCK_ROW}
                      </span>
                      <div
                        className="timeline-navigator__legend"
                        aria-label="Timeline severity legend"
                      >
                        {LEVELS.map(({ key, label, glyph }) => (
                          <span key={key} data-level={key} title={label}>
                            <b aria-hidden="true">{glyph}</b>
                            <span className="timeline-navigator__legend-word">
                              {label}
                            </span>
                          </span>
                        ))}
                      </div>
                    </>
                  )}
                  <div className="timeline-navigator__actions">
                    <input
                      ref={metricInputRef}
                      className="timeline-navigator__metric-input"
                      data-testid="timeline-metric-input"
                      type="file"
                      accept="application/json,.json"
                      aria-label="Choose operational metric bundle"
                      onChange={(event) => void importSessionMetrics(event)}
                    />
                    <button
                      type="button"
                      className="timeline-navigator__metric-action"
                      data-testid="timeline-metric-load"
                      disabled={metricBusy != null}
                      onClick={() => {
                        metricInputRef.current?.click();
                      }}
                    >
                      {metricBusy === "saving"
                        ? "Attaching metrics…"
                        : metricDocument
                          ? "Replace metrics…"
                          : "Load metrics…"}
                    </button>
                    {metricDocument ? (
                      <>
                        <button
                          type="button"
                          className="timeline-navigator__metric-action"
                          aria-expanded={metricsOpen}
                          aria-controls="timeline-session-metrics"
                          onClick={() => setMetricsOpen((value) => !value)}
                        >
                          {metricsOpen ? "Hide tracks" : "Show tracks"}
                        </button>
                        <button
                          type="button"
                          className="timeline-navigator__metric-action"
                          disabled={metricBusy != null}
                          onClick={() => setConfirmMetricRemoval(true)}
                        >
                          Remove attachment
                        </button>
                      </>
                    ) : null}
                    <HelpTip
                      label="Investigation timeline help"
                      title="Investigation timeline"
                      content={HELP_TIMELINE_NAVIGATOR}
                    />
                  </div>
                  {metricDocument && metricsBlockReason ? (
                    <p
                      id={metricsHelpId}
                      className="timeline-navigator__metric-gate"
                      data-testid="timeline-metric-load-reason"
                      role="note"
                      tabIndex={0}
                    >
                      {metricsBlockReason}
                    </p>
                  ) : null}
                </div>
                {summary && (
                  <>
                    <div
                      className="log-explorer__navigator-bars timeline-navigator__chart"
                      data-testid="timeline-navigator-bars"
                      style={{
                        gridTemplateColumns: `repeat(${summary.bucketCount}, minmax(2px, 1fr))`,
                      }}
                      onPointerMove={previewTimelinePointer}
                      onPointerLeave={() =>
                        updateCursorVisibility("timeline-pointer", false)
                      }
                      onContextMenu={showTimelineContextDetail}
                    >
                      {residentRange ? (
                        <span
                          className="timeline-navigator__resident-range"
                          data-testid="timeline-resident-range"
                          style={residentRange}
                          aria-hidden="true"
                        />
                      ) : null}
                      {timelineSelectionStyle ? (
                        <span
                          className="timeline-navigator__selection-range"
                          data-testid="timeline-selection-range"
                          style={timelineSelectionStyle}
                          aria-hidden="true"
                        />
                      ) : null}
                      <span
                        className="timeline-navigator__error-rail"
                        data-testid="timeline-error-presence-rail"
                        aria-hidden="true"
                      >
                        {counts.map((_, index) =>
                          levelCounts(summary, index).error > 0 ? (
                            <i
                              key={index}
                              style={{
                                left: `${((index + 0.5) / summary.bucketCount) * 100}%`,
                              }}
                            />
                          ) : null,
                        )}
                      </span>
                      {counts.map((count, index) => {
                        const levels = levelCounts(summary, index);
                        return (
                          <span
                            // Bucket indexes are stable for this summary request.
                            key={index}
                            className={[
                              "log-explorer__navigator-bucket",
                              "timeline-navigator__bucket",
                              count === 0
                                ? "timeline-navigator__bucket--empty"
                                : "",
                              residentIndexes.has(index)
                                ? "log-explorer__navigator-bucket--resident"
                                : "",
                              cursorVisible && previewIndex === index
                                ? "log-explorer__navigator-bucket--active"
                                : "",
                            ]
                              .filter(Boolean)
                              .join(" ")}
                            data-testid={`timeline-bucket-${index}`}
                            aria-hidden="true"
                            style={
                              {
                                "--bucket-height":
                                  count === 0
                                    ? "0%"
                                    : `${Math.round((count / maxCount) * 100)}%`,
                              } as CSSProperties
                            }
                          >
                            <span className="timeline-navigator__stack">
                              {LEVELS.map(({ key }) =>
                                levels[key] > 0 ? (
                                  <i
                                    key={key}
                                    data-level={key}
                                    style={{
                                      height: `${(levels[key] / count) * 100}%`,
                                    }}
                                  />
                                ) : null,
                              )}
                            </span>
                          </span>
                        );
                      })}
                      {cursorVisible ? (
                        <span
                          className="timeline-navigator__preview-marker"
                          style={{ left: `${sharedCursorPosition}%` }}
                          aria-hidden="true"
                        />
                      ) : null}
                      {committedIndex != null ? (
                        <span
                          className="timeline-navigator__committed-marker"
                          data-testid="timeline-committed-position"
                          style={{
                            left: `${((committedIndex + 0.5) / summary.bucketCount) * 100}%`,
                          }}
                          aria-hidden="true"
                        />
                      ) : null}
                      <input
                        className="timeline-navigator__scrubber"
                        type="range"
                        min={0}
                        max={Math.max(0, summary.bucketCount - 1)}
                        value={previewIndex}
                        aria-label="Timeline position"
                        aria-keyshortcuts="Shift+F10"
                        aria-describedby={
                          visibleDetailIndex != null
                            ? "timeline-bucket-detail"
                            : undefined
                        }
                        aria-valuetext={!cursorVisible ? NO_CLOCK_ROW : `${compactTime(summary, bucketBounds(summary, previewIndex).start)} · ${counts[previewIndex]} events${levelSummary(summary, previewIndex) ? ` · ${levelSummary(summary, previewIndex)}` : " · empty"} · ${timeQualityLabel(timelineAxis(summary).quality)}${residentIndexes.has(previewIndex) ? " · resident evidence loaded" : ""}${committedIndex === previewIndex ? " · committed position" : ""}`}
                        title={cursorVisible ? bucketLabel(summary, previewIndex) : undefined}
                        onFocus={() =>
                          updateCursorVisibility("timeline-focus", true)
                        }
                        onBlur={() => {
                          updateCursorVisibility("timeline-focus", false);
                        }}
                        onChange={(event) => {
                          const next = Number(event.target.value);
                          const bucket = bucketBounds(summary, next);
                          previewTimestamp((bucket.start + bucket.end) / 2);
                          updateCursorVisibility("timeline-focus", true);
                        }}
                        onKeyDown={(event) => {
                          if (
                            event.key === "ContextMenu" ||
                            (event.shiftKey && event.key === "F10")
                          ) {
                            event.preventDefault();
                            if (cursorVisible) setDetailIndex(previewIndex);
                          } else if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            if (cursorVisible) void seekBucket(previewIndex);
                          }
                        }}
                        onPointerUp={(event) => {
                          if (cursorVisible) {
                            void seekBucket(Number(event.currentTarget.value));
                          }
                        }}
                        onKeyUp={(event) => {
                          if (!cursorVisible) return;
                          if (
                            event.key === "ArrowLeft" ||
                            event.key === "ArrowRight" ||
                            event.key === "Home" ||
                            event.key === "End"
                          ) {
                            void seekBucket(Number(event.currentTarget.value));
                          }
                        }}
                      />
                    </div>
                    {visibleDetailIndex != null ? (
                      <div
                        id="timeline-bucket-detail"
                        role="note"
                        className="timeline-navigator__bucket-detail"
                        data-testid="timeline-bucket-detail"
                      >
                        <strong>
                          {compactBucketRange(summary, visibleDetailIndex)}
                        </strong>
                        <span>
                          {counts[visibleDetailIndex] ?? 0} events
                          {levelSummary(summary, visibleDetailIndex)
                            ? ` · ${levelSummary(summary, visibleDetailIndex)}`
                            : " · empty bucket"}
                        </span>
                        <code>{bucketLabel(summary, visibleDetailIndex)}</code>
                        {laneSummaries.some((lane) => lane.summary) ? (
                          <ul aria-label="Bucket lane breakdown">
                            {laneSummaries.map((lane) => (
                              <li key={lane.id}>
                                <span>{lane.label}</span>
                                <b>
                                  {lane.summary?.counts[visibleDetailIndex] ??
                                    "unavailable"}
                                </b>
                              </li>
                            ))}
                          </ul>
                        ) : null}
                        <small>
                          {residentIndexes.has(visibleDetailIndex)
                            ? "Resident evidence is loaded here."
                            : "Outside the resident evidence window."}
                          {committedIndex === visibleDetailIndex
                            ? " Current committed position."
                            : ""}
                        </small>
                      </div>
                    ) : null}
                    <div className="timeline-navigator__axis" aria-hidden="true">
                      <span>
                        {compactTime(summary, bucketBounds(summary, 0).start)}
                      </span>
                      <span>
                        {compactTime(
                          summary,
                          bucketBounds(summary, summary.bucketCount - 1).end,
                        )}
                      </span>
                    </div>
                  </>
                )}
                {note ? (
                  <div
                    className="timeline-navigator__no-clock"
                    data-testid="timeline-no-clock-time"
                    role="note"
                  >
                    {note}
                  </div>
                ) : null}
              </div>
              {metricError ? (
                <div role="alert" className="timeline-navigator__metric-error">
                  {metricError}
                </div>
              ) : null}
              {metricBusy === "restoring" ? (
                <p
                  className="timeline-navigator__metric-status"
                  role="status"
                >
                  Restoring attached metrics…
                </p>
              ) : null}
              {confirmMetricRemoval && metricDocument ? (
                <div
                  className="timeline-navigator__metric-confirm"
                  role="group"
                  aria-label="Confirm metric attachment removal"
                >
                  <span>
                    Remove {metricFileName}? Logs, findings, and the original
                    file are unaffected.
                  </span>
                  <button
                    type="button"
                    className="timeline-navigator__metric-action"
                    disabled={metricBusy != null}
                    onClick={() => void removeMetricAttachment()}
                  >
                    {metricBusy === "removing"
                      ? "Removing…"
                      : "Confirm remove"}
                  </button>
                  <button
                    type="button"
                    className="timeline-navigator__metric-action"
                    disabled={metricBusy != null}
                    onClick={() => setConfirmMetricRemoval(false)}
                  >
                    Cancel
                  </button>
                </div>
              ) : null}
              {summary && metricDocument && metricsOpen && metricsCanRender ? (
                <section
                  id="timeline-session-metrics"
                  className="timeline-navigator__session-metrics"
                  data-testid="timeline-session-metrics"
                >
                  <div className="timeline-navigator__session-metrics-note">
                    <div>
                      <strong>Attached metrics</strong>
                      <label>
                        Track size
                        <select
                          aria-label="Metric track size"
                          value={metricDensity}
                          onChange={(event) =>
                            setMetricDensity(
                              event.currentTarget.value as
                                "compact" | "standard" | "detailed",
                            )
                          }
                        >
                          <option value="compact">Compact</option>
                          <option value="standard">Standard</option>
                          <option value="detailed">Detailed</option>
                        </select>
                      </label>
                      <button
                        type="button"
                        className="timeline-navigator__metric-action"
                        disabled={!canZoomMetricSelection && !metricViewRange}
                        title={
                          metricSelection
                            ? "Zoom to the selected range. Press Escape to clear the selection."
                            : metricViewRange
                              ? "Return to the full shared timeline range."
                              : "Drag across a metric track to select a range."
                        }
                        onClick={() => {
                          if (metricSelection && canZoomMetricSelection) {
                            setMetricViewRange(metricSelection);
                            setMetricSelection(null);
                            return;
                          }
                          if (metricViewRange) {
                            setMetricViewRange(null);
                            setMetricSelection(null);
                          }
                        }}
                      >
                        {canZoomMetricSelection || !metricViewRange
                          ? "Zoom to selection"
                          : "Reset full range"}
                      </button>
                    </div>
                    <span title={metricFileName ?? undefined}>
                      {metricFileName} · attached to this corpus · not shared
                      with the agent
                      {metricAttachment
                        ? ` · ${metricAttachment.contentSha256.slice(0, 8)}`
                        : ""}
                      {metricExtendsBeyondLogTimeline
                        ? " · clipped to the shared log timeline"
                        : ""}
                      {metricViewRange
                        ? ` · zoomed ${compactTime(
                            summary,
                            metricViewRange.from,
                          )}–${compactTime(summary, metricViewRange.to)}`
                        : ""}
                    </span>
                  </div>
                  <OperationalMetricTracks
                    document={metricDocument}
                    density={metricDensity}
                    sharedTimeBounds={
                      summary.spanFrom != null && summary.spanTo != null
                        ? { from: summary.spanFrom, to: summary.spanTo }
                        : undefined
                    }
                    visibleTimeBounds={
                      metricViewRange ??
                      (summary.spanFrom != null && summary.spanTo != null
                        ? { from: summary.spanFrom, to: summary.spanTo }
                        : undefined)
                    }
                    cursorTimestamp={
                      sharedCursorTimestamp ??
                      summary.spanFrom ??
                      metricDocumentTimeRange(metricDocument).from
                    }
                    onCursorChange={(timestamp) => {
                      previewTimestamp(timestamp);
                    }}
                    cursorReadingsVisible={cursorReadingsVisible}
                    onCursorReadingsVisibleChange={(visible) =>
                      updateCursorVisibility("metrics", visible)
                    }
                    selectedRange={metricSelection}
                    onRangeSelect={setMetricSelection}
                    onSeekTimestamp={seekTimestamp}
                  />
                </section>
              ) : null}
              {summary && laneSummaries.length > 0 ? (
                <div
                  className="log-explorer__navigator-lane-coverage"
                  data-testid="timeline-lane-coverage"
                  aria-label="Per-lane timeline coverage"
                >
                  {laneSummaries.map((lane) => (
                    <div
                      key={lane.id}
                      className="log-explorer__navigator-lane-row"
                      data-timeline-lane-id={lane.id}
                    >
                      <span title={lane.label}>{lane.label}</span>
                      {lane.summary ? (
                        <>
                          <div
                            className="log-explorer__navigator-lane-slots"
                            style={{
                              gridTemplateColumns: `repeat(${lane.summary.counts.length}, minmax(1px, 1fr))`,
                            }}
                          >
                            {lane.summary.counts.map((count, index) => {
                              return (
                                <i
                                  key={index}
                                  data-count={count}
                                  className={
                                    count > 0
                                      ? "log-explorer__navigator-lane-slot--filled"
                                      : ""
                                  }
                                />
                              );
                            })}
                          </div>
                          <span className="timeline-navigator__lane-quality">
                            {timeQualityLabel(lane.summary.timeQuality)}
                            {clockAxis && lane.summary.orderOnly
                              ? ` · ${lane.summary.orderOnly.count.toLocaleString()} with no clock time`
                              : null}
                          </span>
                        </>
                      ) : (
                        <span>coverage unavailable · {lane.error}</span>
                      )}
                    </div>
                  ))}
                </div>
              ) : null}
            </>
          ) : null}
          <span
            className="log-explorer__navigator-status timeline-navigator__status"
            aria-live="polite"
          >
            {status}
          </span>
        </div>
      )}
    </section>
  );
}

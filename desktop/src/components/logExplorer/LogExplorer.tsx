import { SourceSeverityGlyph } from "./SourceSeverityGlyph";
/**
 * Multi-window Log Investigation Workspace (#480–#487).
 * Filters | 1–4 evidence lanes | chat rail · bookmarks · log_nav chips.
 */
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from "react";
import {
  DismissibleLayerContext,
  useDismissibleLayer,
} from "../../hooks/useDismissibleLayer";
import {
  createLogSearchRequestId,
  hostCancelLogSearch,
  hostGetBranding,
  hostGetLogCorpus,
  hostLogAddBookmark,
  hostLogAddInvestigationEvidence,
  hostLogAddInvestigationFinding,
  hostLogAddInvestigationNote,
  hostLogCountEvents,
  hostLogDeleteBookmark,
  hostLogEditInvestigationFinding,
  hostLogEditInvestigationNote,
  hostLogFacets,
  hostLogLoadActiveInvestigation,
  hostLogSuppressionDiagnosticSnapshot,
  hostLogListBookmarks,
  hostLogLoadSuppression,
  hostLogSuppressionLens,
  hostLogMutateTemplateSuppressionRule,
  hostLogApplyInvestigationFindingView,
  hostLogAcceptProposedFinding,
  hostLogDismissProposedFinding,
  hostLogPreviewInvestigationEvidence,
  hostLogPreviewInvestigationFindingView,
  hostLogRecomputeInvestigationFindingView,
  hostLogQueryEventOriginal,
  hostLogQueryEventNeighborhood,
  hostLogQueryEventRows,
  hostLogSearchEventsAdvanced,
  hostLogSourceCatalog,
  hostTakeLogExplorerNavTarget,
  type EventPageDto,
  type LogExplorerNavTargetDto,
  type EventRowsPageDto,
  type EventOriginalRepresentationDto,
  type SearchMatchMode,
  type EventQueryDto,
  type ExplorerEventDto,
  type LogBookmarkDto,
  type LogBookmarkEventRefDto,
  type LogCorpusSummaryDto,
  type LogFacetsDto,
  type InvestigationViewRecipeDto,
  type ResolvedInvestigationDocumentDto,
  type SuppressionDocumentDto,
  type TrustedSuppressionLensDto,
  type SuppressionMutationResultDto,
  type SuppressionRuleMutation,
  type TimeQuality,
  type BrandingDto,
} from "../../lib/host";
import {
  diagnosticEnvironmentFromBranding,
  portableDiagnosticOsHint,
  type LogDiagnosticActiveViewInput,
  type LogDiagnosticEnvironment,
  type LogDiagnosticSuppressionPolicyInput,
} from "../../lib/logDiagnosticReport";
import { applyLogNav, type LogNavAction } from "../../lib/logExplorer/logNav";
import { governedIdToSafeInteger } from "../../lib/citations";
import { subscribeLogExplorerNavTargets } from "../../lib/engine/platform";
import {
  createCoalescedTimeRevisionRefresh,
  type TimeRevisionRefreshSteps,
} from "../../lib/logExplorer/timeRevisionRefresh";
import { subscribeTimeRevisionChanged } from "../../lib/logExplorer/timeRevisionBridge";
import {
  appendActivities,
  appendActivity,
  createActivityLog,
  type ActivityLogState,
} from "../../lib/activity/activityLog";
import {
  loadCorpusImportActivity,
  subscribeImportRunActivity,
} from "../../lib/activity/importActivityBridge";
import {
  ACTIVITY_LANE_GROUP,
  determinismForOrigin,
  type ActivityEventInput,
  type ClientIncidentClock,
} from "../../lib/activity/types";
import { useActivityInspector } from "../../hooks/useActivityInspector";
import { ActivityRail } from "./ActivityRail";
import {
  formatPolicyBindingStatus,
  policyBindingBlocksApply,
} from "../../lib/logExplorer/policyBinding";
import {
  clampLaneCount,
  computeGaps,
  scrubLinked,
  type GapRegion,
  type LaneEventRef,
} from "../../lib/logExplorer/lanes";
import {
  classifyBreakpoint,
  emptyFilters,
  formatEventTimeTitle,
  leastReliableTimeQuality,
  timeQualityLabel,
  type Breakpoint,
  type Density,
  type ExplorerFilters,
  type LaneConfig,
  type LaneTimeState,
} from "../../lib/logExplorer/types";
import {
  appendNewer,
  DEFAULT_MAX_RESIDENT,
  prependOlder,
  seedFromPage,
} from "../../lib/logExplorer/residentWindow";
import {
  autoFitColWidths,
  DEFAULT_COL_WIDTHS,
  loadColWidths,
  resizeCol,
  saveColWidths,
  type ColWidths,
} from "../../lib/logExplorer/columnWidths";
import {
  composeLaneSources,
  defaultLanes,
  loadEvidenceHighlights,
  loadLanes,
  loadLinkMode,
  loadVisibleLaneCount,
  restoreSpecificLaneSources,
  resizeLaneList,
  saveLanes,
  saveLinkMode,
  saveVisibleLaneCount,
  selectAllLaneSources as selectAllSourcesForLane,
  toggleLaneSource,
  type TimeLinkMode,
} from "../../lib/logExplorer/laneCompose";
import {
  adoptEvidencePlacementForExplorer,
  loadEvidencePlacementFromStorage,
  subscribeEvidenceLanesApply,
} from "../../lib/logExplorer/evidenceLaneApplyBridge";
import { ComparisonBar, EventPair, residentComparison } from "./EventComparison";
import { buildAlignedLaneRows } from "../../lib/logExplorer/alignment";
import { createLinkedScrollCoordinator } from "../../lib/logExplorer/linkedScrollCoordinator";
import { HelpTip } from "../HelpTip";
import { IconChevronDown, IconChevronLeft, IconLogExplorer } from "../icons";
import { CorpusIdentity } from "./CorpusIdentity";
import {
  HELP_COUNTS,
  HELP_FIND_VS_FILTER,
  HELP_LANE_COMPOSE,
  HELP_LONG_LINES,
  HELP_TIME_LINK,
} from "../../lib/helpContent";
import { LinkedChatRail } from "./LinkedChatRail";
import {
  EvidencePanel,
  InvestigationModeControl,
  type BookmarkItemView,
  type EvidenceItemView,
  type EvidencePreviewView,
  type FindingItemView,
  type FindingViewPreviewView,
  type InvestigationRailMode,
  type NoteItemView,
} from "./EvidencePanel";
import {
  CreateInvestigationItemDialog,
  type InvestigationItemDraft,
} from "./CreateInvestigationItemDialog";
import { InvestigationAddMenu } from "./InvestigationAddMenu";
import {
  InvestigationReportExportDialog,
  ReportSectionEditorDialog,
  type ProposedReportSectionView,
} from "./InvestigationReport";
import {
  logAcceptProposedReportSection,
  logAssembleInvestigationReport,
  logDismissProposedReportSection,
  logReleaseInvestigationReportExport,
  logSetInvestigationReportSection,
  type LogInvestigationReportPreviewDto,
  type ReportSectionKindDto,
} from "../../lib/engine/investigationReports";
import { SaveEvidenceDialog } from "./SaveEvidenceDialog";
import { TimelineNavigator } from "./TimelineNavigator";
import { LogDiagnosticDialog } from "../panes/LogDiagnosticDialog";
import { ExplorerTimeResolutionDialog } from "./ExplorerTimeResolutionDialog";
import { NoisePolicyControl, SuppressTemplateDialog } from "./NoisePolicy";
import {
  LoggingQualityPanel,
  LoggingQualityToolbarButton,
} from "./LoggingQualityPanel";
import {
  centeredLiteralExcerpt,
  eventRowHeight,
  VirtualizedEventList,
  type LineMode,
  type RowFieldEmphasis,
  type RowMetadataPresentation,
} from "./VirtualizedEventList";
import {
  captureInvestigationView,
  describeInvestigationViewDiff,
  eventRef as investigationEventRef,
} from "../../lib/logExplorer/investigationView";
import {
  activeNoiseExclusionTemplateIds,
  formatNoiseLensDisclosure,
  readNoiseLensSuspended,
  writeNoiseLensSuspended,
  type NoiseLensDisclosureInput,
} from "../../lib/logExplorer/noiseLens";
import {
  applyThemeToDocument,
  subscribeThemeChanges,
  THEME_STORAGE_KEY,
} from "../../lib/themeBridge";
import "../../styles/components/log-explorer.css";

type Props = {
  corpusId: string;
};

const FIND_PAGE_SIZE = 50;
const LANE_SOURCE_PAGE_SIZE = 200;
const LANE_SOURCE_SEARCH_DEBOUNCE_MS = 160;
const TOP_SOURCE_LIMIT = 40;
// Time + level + source + a useful message excerpt fit without reducing a
// lane to timestamp/severity slivers. Availability is based on the central
// evidence grid, after the live Filters/Chat rail widths and splitters.
const MIN_EVIDENCE_LANE_WIDTH_PX = 420;
const SPLITTER_WIDTH_PX = 6;
const COLLAPSED_FILTER_WIDTH_PX = 42;
const COLLAPSED_CHAT_WIDTH_PX = 42;
/**
 * #851: below this width, fully-open rails cannot leave even one
 * minimum-width evidence lane (220 filters + 6 + 420 lane + 6 + 300 chat),
 * so the rails START as their 42px strips there — never compressing the
 * evidence below its own declared minimum. A user toggle always wins; this
 * only decides the first-measured posture.
 */
const TIGHT_RAIL_DEFAULT_WIDTH_PX = 952;
const EVENT_COLUMNS = [
  { label: "Time", index: 0 as const },
  { label: "Lvl", index: 1 as const },
  { label: "Source", index: 2 as const },
  { label: "Message", index: 3 as const },
] as const;

type FindCursor = {
  seq: number;
  ts: number;
};

type FindPageHistory = {
  start: FindCursor | null;
  base: number;
};

type ToolbarPickerOption<T extends string> = {
  value: T;
  label: string;
  description: string;
  disabled?: boolean;
  disabledReason?: string;
  visual?: ReactNode;
};

/** Separated action item under a picker's radio section (merged pickers, #641). */
type ToolbarPickerAction = {
  id: string;
  label: string;
  description: string;
  testId?: string;
  disabled?: boolean;
  ariaControls?: string;
  ariaExpanded?: boolean;
  /** The action moves focus itself (e.g. opens a dialog) — skip trigger restore. */
  movesFocus?: boolean;
  buttonRef?: React.RefObject<HTMLButtonElement | null>;
  run: () => void;
};

const TOOLBAR_DISMISSIBLE_GROUP = "log-explorer-toolbar";

function ToolbarPicker<T extends string>({
  label,
  value,
  valueLabel,
  options,
  actions,
  onChange,
  testId,
  footer,
  triggerRef: externalTriggerRef,
}: {
  label: string;
  value: T;
  valueLabel?: string;
  options: ToolbarPickerOption<T>[];
  actions?: ToolbarPickerAction[];
  onChange: (value: T) => void;
  testId: string;
  footer?: ReactNode;
  triggerRef?: React.RefObject<HTMLButtonElement | null>;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const selected = options.find((option) => option.value === value);

  const close = useCallback((restoreFocus = true) => {
    setOpen(false);
    if (!restoreFocus) return;
    if (
      document.activeElement == null ||
      document.activeElement === document.body ||
      rootRef.current?.contains(document.activeElement)
    ) {
      triggerRef.current?.focus();
    }
  }, []);

  useDismissibleLayer({
    open,
    layerId: id,
    peerGroup: TOOLBAR_DISMISSIBLE_GROUP,
    rootRef,
    triggerRef,
    onDismiss: close,
  });

  useEffect(() => {
    if (!open) return;
    queueMicrotask(() => {
      rootRef.current
        ?.querySelector<HTMLElement>(
          '[role="menuitemradio"][aria-checked="true"]:not(:disabled)',
        )
        ?.focus();
    });
  }, [open]);

  const moveOptionFocus = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (
      event.key !== "ArrowDown" &&
      event.key !== "ArrowUp" &&
      event.key !== "Home" &&
      event.key !== "End"
    ) {
      return;
    }
    event.preventDefault();
    const buttons = Array.from(
      rootRef.current?.querySelectorAll<HTMLButtonElement>(
        '[role="menuitemradio"]:not(:disabled), [role="menuitem"]:not(:disabled)',
      ) ?? [],
    );
    if (buttons.length === 0) return;
    const current = buttons.indexOf(event.currentTarget);
    const next =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? buttons.length - 1
          : (current + (event.key === "ArrowDown" ? 1 : -1) + buttons.length) %
            buttons.length;
    buttons[next]?.focus();
  };

  return (
    <div className="log-explorer__toolbar-picker" ref={rootRef}>
      <button
        ref={(node) => {
          triggerRef.current = node;
          if (externalTriggerRef) externalTriggerRef.current = node;
        }}
        type="button"
        className={`log-explorer__picker-trigger ${open ? "log-explorer__picker-trigger--open" : ""}`}
        data-testid={testId}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => setOpen((current) => !current)}
      >
        <span className="log-explorer__picker-label">{label}</span>
        <span className="log-explorer__picker-value">
          {valueLabel ?? selected?.label ?? value}
        </span>
        <IconChevronDown />
      </button>
      {open ? (
        <DismissibleLayerContext.Provider value={id}>
          <div
            id={id}
            className="log-explorer__picker-menu"
            role="menu"
            aria-label={`${label} options`}
          >
            {options.map((option) => (
              <button
                key={option.value}
                type="button"
                className="log-explorer__picker-option"
                role="menuitemradio"
                aria-checked={option.value === value}
                disabled={option.disabled}
                title={option.disabledReason}
                data-value={option.value}
                onKeyDown={moveOptionFocus}
                onClick={() => {
                  onChange(option.value);
                  close();
                }}
              >
                {option.visual ? (
                  <span className="log-explorer__picker-visual">
                    {option.visual}
                  </span>
                ) : null}
                <span className="log-explorer__picker-copy">
                  <span className="log-explorer__picker-option-title">
                    {option.label}
                    {option.value === value ? (
                      <span aria-hidden="true"> ✓</span>
                    ) : null}
                  </span>
                  <span className="log-explorer__picker-description">
                    {option.disabledReason ?? option.description}
                  </span>
                </span>
              </button>
            ))}
            {actions && actions.length > 0 ? (
              <>
                <div
                  className="log-explorer__picker-separator"
                  role="presentation"
                />
                {actions.map((action) => (
                  <button
                    key={action.id}
                    ref={action.buttonRef}
                    type="button"
                    className="log-explorer__picker-option"
                    role="menuitem"
                    data-testid={action.testId}
                    disabled={action.disabled}
                    aria-controls={action.ariaControls}
                    aria-expanded={action.ariaExpanded}
                    onKeyDown={moveOptionFocus}
                    onClick={() => {
                      action.run();
                      close(!action.movesFocus);
                    }}
                  >
                    <span className="log-explorer__picker-copy">
                      <span className="log-explorer__picker-option-title">
                        {action.label}
                      </span>
                      <span className="log-explorer__picker-description">
                        {action.description}
                      </span>
                    </span>
                  </button>
                ))}
              </>
            ) : null}
            {footer ? (
              <div className="log-explorer__picker-footer">{footer}</div>
            ) : null}
          </div>
        </DismissibleLayerContext.Provider>
      ) : null}
    </div>
  );
}

function TimeLinkVisual({ mode }: { mode: TimeLinkMode }) {
  return (
    <svg
      viewBox="0 0 76 32"
      aria-hidden="true"
      className={`log-explorer__time-link-visual log-explorer__time-link-visual--${mode}`}
    >
      <path d="M4 9h68M4 23h68" />
      {mode === "independent" ? (
        <>
          <circle cx="18" cy="9" r="2.5" />
          <circle cx="51" cy="9" r="2.5" />
          <circle cx="31" cy="23" r="2.5" />
          <circle cx="65" cy="23" r="2.5" />
        </>
      ) : null}
      {mode === "follow_cursor" ? (
        <>
          <path d="M39 3v26" className="log-explorer__time-link-cursor" />
          <circle cx="34" cy="9" r="2.5" />
          <circle cx="43" cy="23" r="2.5" />
          <path d="m34 14 5 4 4-4" />
        </>
      ) : null}
      {mode === "align_time" ? (
        <>
          <path
            d="M23 4v23M54 4v23"
            className="log-explorer__time-link-cursor"
          />
          <circle cx="23" cy="9" r="2.5" />
          <circle cx="23" cy="23" r="2.5" />
          <circle cx="54" cy="9" r="2.5" />
          <path d="M48 19h12v8H48z" className="log-explorer__time-link-gap" />
        </>
      ) : null}
    </svg>
  );
}

function filtersToQuery(
  f: ExplorerFilters,
  extra?: Partial<EventQueryDto>,
): EventQueryDto {
  return {
    timeFrom: f.timeFrom,
    timeTo: f.timeTo,
    seqFrom: f.seqFrom,
    seqTo: f.seqTo,
    levels: f.levels,
    sources: f.sources,
    services: f.services,
    hosts: f.hosts,
    templateId: f.templateId,
    traceId: f.traceId,
    keyword: f.keyword,
    limit: 200,
    sortByTime: true,
    ...extra,
  };
}

function emptyEventRowsPage(
  timeQuality: TimeQuality = "order_only",
): EventRowsPageDto {
  return {
    events: [],
    nextCursor: null,
    nextTs: null,
    prevCursor: null,
    prevTs: null,
    timeQuality,
  };
}

function rowsWithKnownCount(
  page: EventRowsPageDto,
  totalMatched: number,
): EventPageDto {
  return { ...page, totalMatched };
}

/**
 * Empty results do not erase the backend's known corpus/view time quality.
 * Failed or still-loading lanes remain fail-closed because they provide no
 * trustworthy quality claim at all.
 */
function aggregateViewTimeQuality(
  laneIds: string[],
  states: Record<string, LaneTimeState>,
): TimeQuality {
  if (laneIds.length === 0) return "order_only";
  const qualities: TimeQuality[] = [];
  for (const laneId of laneIds) {
    const state = states[laneId];
    if (
      !state ||
      state.status === "unloaded" ||
      state.status === "error" ||
      state.quality == null
    ) {
      return "order_only";
    }
    qualities.push(state.quality);
  }
  return leastReliableTimeQuality(qualities);
}

function effectiveLaneSources(
  lane: LaneConfig | undefined,
  filters: ExplorerFilters,
): string[] | undefined {
  return composeLaneSources(lane?.sources ?? [], filters.sources);
}

/**
 * The primary Navigator can only summarize sources that at least one visible
 * lane can actually reveal. Otherwise a valid bucket can choose an event that
 * the fail-closed seek contract must reject as outside the visible lanes.
 */
function visibleLaneSourceScope(
  lanes: LaneConfig[],
  laneCount: number,
  filters: ExplorerFilters,
): string[] | undefined {
  const ordered = new Set<string>();
  for (const lane of lanes.slice(0, laneCount)) {
    const sources = effectiveLaneSources(lane, filters);
    if (sources == null) return undefined;
    for (const source of sources) ordered.add(source);
  }
  return [...ordered];
}

function levelClass(level: string): string {
  const l = level.toLowerCase();
  return `log-explorer__level log-explorer__level--${l}`;
}

function parseWholeNumber(value: string, label: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (!/^\d+$/.test(trimmed)) {
    throw new Error(`${label} must be a non-negative whole number`);
  }
  const parsed = Number(trimmed);
  if (!Number.isSafeInteger(parsed)) {
    throw new Error(`${label} is outside the supported range`);
  }
  return parsed;
}

function parseUtcSeconds(value: string, label: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (!/(?:Z|[+-]\d{2}:\d{2})$/i.test(trimmed)) {
    throw new Error(`${label} must include Z or an explicit UTC offset`);
  }
  const milliseconds = Date.parse(trimmed);
  if (!Number.isFinite(milliseconds)) {
    throw new Error(`${label} is not a valid ISO timestamp`);
  }
  if (milliseconds % 1000 !== 0) {
    throw new Error(`${label} must use whole seconds`);
  }
  return milliseconds / 1000;
}

/**
 * Corpus timestamps cross the wire in SECONDS (every reader here does
 * `new Date(ts * 1000)`); the Activity Inspector's clock types are in
 * milliseconds. One conversion, named, so the two units cannot be confused
 * at a call site again.
 */
function secondsToMs(seconds: number | null | undefined): number | null {
  return seconds == null ? null : seconds * 1000;
}

function utcDraft(value: number | null): string {
  if (value == null) return "";
  return new Date(value * 1000).toISOString();
}

function investigationEvidenceViews(
  resolved: ResolvedInvestigationDocumentDto | null,
): EvidenceItemView[] {
  if (!resolved) return [];
  return resolved.evidence.map(({ item, references }) => {
    const evidenceStatus = references.some(
      (reference) => reference.status === "missing",
    )
      ? "missing"
      : references.some((reference) => reference.status === "stale")
        ? "stale"
        : "verified";
    return {
      id: item.id,
      title: item.title,
      eventRefs: item.eventRefs,
      evidenceStatus,
      createdAt: item.createdAt,
      provenanceLabel:
        item.provenance === "human" ? "Saved manually" : "Saved evidence",
    };
  });
}

function investigationFindingViews(
  resolved: ResolvedInvestigationDocumentDto | null,
): FindingItemView[] {
  // Prefer host-resolved findings (policy binding comparison). Fall back to
  // durable document findings without status when the host omitted them.
  const resolvedFindings = resolved?.findings;
  if (resolvedFindings && resolvedFindings.length > 0) {
    return resolvedFindings.map(({ item, policyBinding }) => {
      const status = policyBinding.status;
      return {
        id: item.id,
        kind: item.kind,
        lifecycle: item.lifecycle,
        title: item.title,
        whyItMatters: item.whyItMatters,
        evidenceIds: item.evidenceIds,
        viewRecipe: item.viewRecipe ?? null,
        provenanceLabel: "Authored manually",
        policyStatus: status,
        policyStatusLabel: formatPolicyBindingStatus(status),
      };
    });
  }
  return (resolved?.document.findings ?? []).map((item) => ({
    id: item.id,
    kind: item.kind,
    lifecycle: item.lifecycle,
    title: item.title,
    whyItMatters: item.whyItMatters,
    evidenceIds: item.evidenceIds,
    viewRecipe: item.viewRecipe ?? null,
    provenanceLabel: "Authored manually",
    policyStatus: item.policyBinding ? null : "unbound_legacy",
    policyStatusLabel: item.policyBinding
      ? null
      : formatPolicyBindingStatus("unbound_legacy"),
  }));
}

function investigationNoteViews(
  resolved: ResolvedInvestigationDocumentDto | null,
): NoteItemView[] {
  return (resolved?.document.notes ?? []).map((item) => ({
    id: item.id,
    title: item.title,
    body: item.body,
    evidenceIds: item.evidenceIds,
    findingIds: item.findingIds ?? [],
    provenanceLabel: "Authored manually",
  }));
}

function currentNoiseLens(lensSuspended: boolean): "active" | "suspended" {
  return lensSuspended ? "suspended" : "active";
}

function investigationBookmarkViews(
  bookmarks: LogBookmarkDto[],
): BookmarkItemView[] {
  return bookmarks.map((bookmark) => ({
    id: bookmark.id,
    label: bookmark.label,
    note: bookmark.note ?? null,
    seqFrom: bookmark.seqFrom,
    seqTo: bookmark.seqTo,
    eventRefs: bookmark.eventRefs ?? [],
    evidenceStatus:
      bookmark.evidenceStatus ??
      (bookmark.eventRefs?.length ? "verified" : "legacy_range"),
  }));
}

export function LogExplorer({ corpusId }: Props) {
  const [summary, setSummary] = useState<LogCorpusSummaryDto | null>(null);
  /**
   * ContextDesk's OWN activity for this Explorer view — deliberately a
   * separate store from every customer-evidence piece of state in this
   * component. Nothing appended here reaches `events`, `facets`, `lanes`,
   * the suppression policy, or the citation set; those are driven by corpus,
   * source, filter, and suppression state and read none of this.
   */
  const [activityLog, setActivityLog] = useState<ActivityLogState>(() =>
    appendActivities(
      createActivityLog(),
      loadCorpusImportActivity(corpusId).events,
    ),
  );
  /**
   * The persisted/broadcast count of live import updates the retention cap
   * (`IMPORT_ACTIVITY_EVENT_CAP` in importProgressActivity.ts) coalesced or
   * dropped for the corpus's last published import — distinct from
   * `activityLog.omitted`, which is this rail's own separate ring-buffer
   * cap. Kept alongside `activityLog` so it resets identically on corpus
   * switch and updates identically on a cross-webview import broadcast.
   */
  const [importOmittedUpdates, setImportOmittedUpdates] = useState<number>(
    () => loadCorpusImportActivity(corpusId).omittedUpdates,
  );
  const explorerOpenedAtRef = useRef<number>(Date.now());
  const recordActivity = useCallback((input: ActivityEventInput) => {
    setActivityLog((current) => appendActivity(current, input));
  }, []);
  /** Deterministic host work this Explorer genuinely performed. */
  const recordHostWork = useCallback(
    (label: string, detail?: string, corpusIdForEvent?: string) => {
      const origin = "deterministic_host" as const;
      recordActivity({
        correlationId: `explorer:${corpusIdForEvent ?? "view"}`,
        operationId: `explorer:${label}`,
        origin,
        determinism: determinismForOrigin(origin),
        phase: "completed",
        status: "ok",
        clock: { kind: "wall", atMs: Date.now() },
        label,
        detail,
        scope: {
          kind: "log_corpus",
          id: corpusIdForEvent ?? null,
          label: corpusIdForEvent
            ? `Log corpus ${corpusIdForEvent}`
            : "Log Explorer",
        },
        privacy: "metadata",
        evidence: [],
        laneGroup: ACTIVITY_LANE_GROUP,
        corpusId: corpusIdForEvent,
      });
    },
    [recordActivity],
  );
  const [summaryLoadState, setSummaryLoadState] = useState<
    "loading" | "ready" | "error"
  >("loading");
  const [summaryLoadError, setSummaryLoadError] = useState<string | null>(null);
  /**
   * Product identity for the header eyebrow (#641). Until it loads — or when
   * the host cannot provide it — the eyebrow renders just "Log Explorer"; the
   * product name is never hard-coded here (AGENTS.md branding rule).
   */
  const [branding, setBranding] = useState<BrandingDto | null>(null);
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const dto = await hostGetBranding();
        if (!cancelled) setBranding(dto ?? null);
      } catch {
        if (!cancelled) setBranding(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);
  const [suppressionDocument, setSuppressionDocument] =
    useState<SuppressionDocumentDto | null>(null);
  const [suppressionLoadState, setSuppressionLoadState] = useState<
    "loading" | "ready" | "error" | "refreshing"
  >("loading");
  const [suppressionLoadError, setSuppressionLoadError] = useState<
    string | null
  >(null);
  const [suppressedEventCount, setSuppressedEventCount] = useState<
    number | null
  >(null);
  /**
   * The exclusion set the host says it will honour (#819).
   *
   * The renderer no longer derives this from the policy document: the host
   * re-derives and intersects on every query regardless, so deriving it here
   * too would only risk disclosing a different number than is enforced.
   */
  const [suppressionLens, setSuppressionLens] =
    useState<TrustedSuppressionLensDto | null>(null);
  /** Suspend lens only — durable #671 rules stay enabled (#817). */
  const [lensSuspended, setLensSuspended] = useState(() =>
    readNoiseLensSuspended(corpusId),
  );
  const [revealSuppressedEvidence, setRevealSuppressedEvidence] =
    useState(false);
  const [suppressedBookmarkOffer, setSuppressedBookmarkOffer] = useState<{
    bookmark: LogBookmarkDto;
    templateId: number;
    restoreView: InvestigationViewRecipeDto | null;
  } | null>(null);
  const [suppressTemplateId, setSuppressTemplateId] = useState<number | null>(
    null,
  );
  const [filters, setFilters] = useState<ExplorerFilters>(emptyFilters);
  const [filtersCorpusId, setFiltersCorpusId] = useState(corpusId);
  const [facets, setFacets] = useState<LogFacetsDto | null>(null);
  const [facetsLoading, setFacetsLoading] = useState(true);
  const [timelineReady, setTimelineReady] = useState(false);
  const [laneSourceCatalog, setLaneSourceCatalog] = useState<string[]>([]);
  const [laneSourceCatalogNextCursor, setLaneSourceCatalogNextCursor] =
    useState<string | null>(null);
  const [laneSourceCatalogTotal, setLaneSourceCatalogTotal] = useState<
    number | null
  >(null);
  const [physicalSourceTotal, setPhysicalSourceTotal] = useState<number | null>(
    null,
  );
  const [laneSourceCatalogLoading, setLaneSourceCatalogLoading] =
    useState(false);
  const [laneSourceCatalogUnavailable, setLaneSourceCatalogUnavailable] =
    useState(false);
  const [laneSourceQuery, setLaneSourceQuery] = useState("");
  const [allSourcesOpen, setAllSourcesOpen] = useState(false);
  const [timeQuality, setTimeQuality] = useState<TimeQuality>("order_only");
  const [wallTimePreferred, setWallTimePreferred] = useState(true);
  const [timeResolutionOpen, setTimeResolutionOpen] = useState(false);
  const timeResolutionTriggerRef = useRef<HTMLButtonElement>(null);
  const [loggingQualityOpen, setLoggingQualityOpen] = useState(false);
  const [totalMatched, setTotalMatched] = useState(0);
  /** Unfiltered corpus event total for truthful count labeling (#534). */
  const [corpusTotal, setCorpusTotal] = useState(0);
  const [nextCursor, setNextCursor] = useState<number | null>(null);
  /** Per-lane composite cursors for bidirectional paging (#505/#538). */
  const [laneCursors, setLaneCursors] = useState<
    Record<
      string,
      {
        afterSeq: number | null;
        afterTs: number | null;
        beforeSeq: number | null;
        beforeTs: number | null;
        hasOlder: boolean;
        hasNewer: boolean;
      }
    >
  >({});
  const pagingInflight = useRef<Record<string, "older" | "newer" | null>>({});
  const [lanePaging, setLanePaging] = useState<
    Record<
      string,
      {
        loading: "older" | "newer" | null;
        error: string | null;
        failedDirection: "older" | "newer" | null;
      }
    >
  >({});
  const [mergedLayout, setMergedLayout] = useState(false);
  const [mergedScrollSeq, setMergedScrollSeq] = useState<number | null>(null);
  const [focusLaneId, setFocusLaneId] = useState<string | null>(null);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [highlight, setHighlight] = useState<Set<number>>(new Set());
  const [detail, setDetail] = useState<ExplorerEventDto | null>(null);
  const [detailRepresentation, setDetailRepresentation] = useState<
    "formatted" | "original"
  >("formatted");
  const [detailOriginal, setDetailOriginal] = useState<
    | { status: "idle" }
    | { status: "loading" }
    | { status: "loaded"; result: EventOriginalRepresentationDto }
    | { status: "error"; message: string }
  >({ status: "idle" });
  const detailOriginalRequestRef = useRef(0);
  const renderedCorpusRef = useRef(corpusId);
  const detailSeqRef = useRef<number | null>(null);
  const detailRepresentationRef = useRef<"formatted" | "original">("formatted");
  const showDetail = useCallback((event: ExplorerEventDto) => {
    detailOriginalRequestRef.current += 1;
    detailSeqRef.current = event.seq;
    detailRepresentationRef.current = "formatted";
    setDetailRepresentation("formatted");
    setDetailOriginal({ status: "idle" });
    setDetail(event);
  }, []);
  const clearDetail = useCallback(() => {
    detailOriginalRequestRef.current += 1;
    detailSeqRef.current = null;
    detailRepresentationRef.current = "formatted";
    setDetailRepresentation("formatted");
    setDetailOriginal({ status: "idle" });
    setDetail(null);
  }, []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [density, setDensity] = useState<Density>("comfortable");
  /**
   * Initialized from the same provisional width as explorerWidth below so the
   * first paint classifies consistently (#641): starting at a hard-coded
   * "normal" made the first ResizeObserver tick restructure the header
   * (ultrawide renders a single-row header), remounting every toolbar control
   * on mount. The observer still corrects both values from the MEASURED width
   * — the #851 pane-truthful contract (rail defaults key off measured widths
   * only) is unchanged.
   */
  const [breakpoint, setBreakpoint] = useState<Breakpoint>(() =>
    classifyBreakpoint(window.innerWidth),
  );
  const [explorerWidth, setExplorerWidth] = useState(() => window.innerWidth);
  const [linkMode, setLinkMode] = useState<TimeLinkMode>(() =>
    loadLinkMode(corpusId),
  );
  const [laneCount, setLaneCount] = useState(() => {
    const saved = loadVisibleLaneCount(corpusId);
    return saved ?? 1;
  });
  const [preferredLaneCount, setPreferredLaneCount] = useState(() => {
    const saved = loadVisibleLaneCount(corpusId);
    return saved ?? 1;
  });
  const [lanes, setLanes] = useState<LaneConfig[]>(() => {
    const saved = loadLanes(corpusId);
    const visible = loadVisibleLaneCount(corpusId) ?? 1;
    return saved && saved.length > 0
      ? saved
      : defaultLanes(Math.max(1, visible));
  });
  const [laneEditorOpen, setLaneEditorOpen] = useState(false);
  const [laneEvents, setLaneEvents] = useState<
    Record<string, ExplorerEventDto[]>
  >({});
  /** Exact matched count for each lane query; null means not resolved. */
  const [laneMatched, setLaneMatched] = useState<Record<string, number | null>>(
    {},
  );
  const [laneCountStates, setLaneCountStates] = useState<
    Record<string, "pending" | "ready" | "error">
  >({});
  const [laneTimeStates, setLaneTimeStates] = useState<
    Record<string, LaneTimeState>
  >({});
  /** Per-lane scroll target seq from linked scrub. */
  const [laneScrollSeq, setLaneScrollSeq] = useState<
    Record<string, number | null>
  >({});
  const [laneScrollLeft, setLaneScrollLeft] = useState<Record<string, number>>(
    {},
  );
  const [bookmarkFocusTarget, setBookmarkFocusTarget] = useState<{
    laneId: string;
    seq: number;
  } | null>(null);
  const alignedScrollCoordinator = useMemo(
    () => createLinkedScrollCoordinator(),
    [],
  );
  const [alignedMeasuredHeights, setAlignedMeasuredHeights] = useState<
    Record<string, Record<string, number>>
  >({});
  const [gaps, setGaps] = useState<GapRegion[]>([]);
  const [bookmarks, setBookmarks] = useState<LogBookmarkDto[]>([]);
  const [bookmarksLoadState, setBookmarksLoadState] = useState<
    "idle" | "loading" | "ready" | "error"
  >("idle");
  const [bookmarksLoadError, setBookmarksLoadError] = useState<string | null>(
    null,
  );
  const [investigation, setInvestigation] =
    useState<ResolvedInvestigationDocumentDto | null>(null);
  const [investigationLoadState, setInvestigationLoadState] = useState<
    "idle" | "loading" | "ready" | "error"
  >("idle");
  const [investigationMode, setInvestigationMode] =
    useState<InvestigationRailMode>("chat");
  const [investigationBusy, setInvestigationBusy] = useState(false);
  const [investigationError, setInvestigationError] = useState<string | null>(
    null,
  );
  const [evidencePreview, setEvidencePreview] =
    useState<EvidencePreviewView | null>(null);
  const [findingViewPreview, setFindingViewPreview] =
    useState<FindingViewPreviewView | null>(null);
  /** Non-mutating Preview of an agent/detector proposal (#646). */
  const [proposalPreview, setProposalPreview] = useState<{
    proposalId: string;
    changes: string[];
  } | null>(null);
  const [saveEvidenceOpen, setSaveEvidenceOpen] = useState(false);
  const [investigationAddMenuOpen, setInvestigationAddMenuOpen] =
    useState(false);
  const [createInvestigationItem, setCreateInvestigationItem] = useState<
    "finding" | "note" | null
  >(null);
  const [editInvestigationItem, setEditInvestigationItem] = useState<
    | { type: "finding"; item: FindingItemView }
    | { type: "note"; item: NoteItemView }
    | null
  >(null);
  /** Lazily host-assembled report projection (#532) — null until opened. */
  const [reportPreview, setReportPreview] =
    useState<LogInvestigationReportPreviewDto | null>(null);
  const [reportBusy, setReportBusy] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);
  /** Mirrors reportPreview so policy/document changes refresh only when open. */
  const reportPreviewOpenRef = useRef(false);
  const reportAssembleRequestRef = useRef(0);
  /**
   * The retained export artifact travels with the preview (#532): release the
   * prior artifact whenever the preview is replaced or cleared so the bounded
   * host store never accumulates stale copies, and on unmount.
   */
  const reportExportIdRef = useRef<string | null>(null);
  const adoptReportPreview = useCallback(
    (next: LogInvestigationReportPreviewDto | null) => {
      const previous = reportExportIdRef.current;
      const nextId = next?.exportId ?? null;
      if (previous && previous !== nextId) {
        void logReleaseInvestigationReportExport(previous).catch(() => {
          // Bounded process-local store; an expired id is already released.
        });
      }
      reportExportIdRef.current = nextId;
      setReportPreview(next);
    },
    [],
  );
  const releaseUnadoptedReportPreview = useCallback(
    (preview: LogInvestigationReportPreviewDto) => {
      const exportId = preview.exportId;
      if (exportId && exportId !== reportExportIdRef.current) {
        void logReleaseInvestigationReportExport(exportId).catch(() => {
          // An evicted id is already released; never retain an ignored result.
        });
      }
    },
    [],
  );
  useEffect(
    () => () => {
      reportAssembleRequestRef.current += 1;
      reportPreviewOpenRef.current = false;
      const retained = reportExportIdRef.current;
      reportExportIdRef.current = null;
      if (retained) {
        void logReleaseInvestigationReportExport(retained).catch(() => {
          // Best-effort on teardown; the store is bounded regardless.
        });
      }
    },
    [],
  );
  const [reportSectionEditor, setReportSectionEditor] = useState<{
    kind: ReportSectionKindDto;
    initialBody: string | null;
    /** Existing citations carried through set (create-or-replace) unchanged. */
    evidenceIds: string[];
    findingIds: string[];
    noteIds: string[];
  } | null>(null);
  const [reportExportOpen, setReportExportOpen] = useState(false);
  const invalidateOpenReportPreview = useCallback(() => {
    if (!reportPreviewOpenRef.current) return;
    reportAssembleRequestRef.current += 1;
    adoptReportPreview(null);
    setReportBusy(false);
    setReportError(null);
    setReportExportOpen(false);
  }, [adoptReportPreview]);
  const [chatDraftRequest, setChatDraftRequest] = useState<{
    id: number;
    text: string;
  } | null>(null);
  const [findDraft, setFindDraft] = useState("");
  const [findMatchMode, setFindMatchMode] =
    useState<SearchMatchMode>("literal");
  const [findCaseSensitive, setFindCaseSensitive] = useState(false);
  const [findUseSemantic, setFindUseSemantic] = useState(false);
  const [findPartial, setFindPartial] = useState(false);
  const [findSearching, setFindSearching] = useState(false);
  const [findLocating, setFindLocating] = useState(false);
  const [findCancelling, setFindCancelling] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [filterDraft, setFilterDraft] = useState("");
  const [traceDraft, setTraceDraft] = useState("");
  const [templateDraft, setTemplateDraft] = useState("");
  const [timeFromDraft, setTimeFromDraft] = useState("");
  const [timeToDraft, setTimeToDraft] = useState("");
  const [seqFromDraft, setSeqFromDraft] = useState("");
  const [seqToDraft, setSeqToDraft] = useState("");
  /** Find matches (ordered seqs) — does not reduce the table (#523). */
  const [findMatches, setFindMatches] = useState<number[]>([]);
  const [findMatchSources, setFindMatchSources] = useState<
    Record<number, string>
  >({});
  const [findMatchRefs, setFindMatchRefs] = useState<
    Record<number, LogBookmarkEventRefDto>
  >({});
  const [findExcerpts, setFindExcerpts] = useState<Record<number, string>>({});
  const [findIndex, setFindIndex] = useState(0);
  const [findTotal, setFindTotal] = useState(0);
  const [findTotalExact, setFindTotalExact] = useState(false);
  const [findBase, setFindBase] = useState(0);
  const [findNextCursor, setFindNextCursor] = useState<FindCursor | null>(null);
  const [findPageStart, setFindPageStart] = useState<FindCursor | null>(null);
  const [findHistory, setFindHistory] = useState<FindPageHistory[]>([]);
  const [findActiveQuery, setFindActiveQuery] = useState<string | null>(null);
  /** Complete prior logical state while a temporary reveal is active (#531/#656). */
  const [revealRestore, setRevealRestore] =
    useState<InvestigationViewRecipeDto | null>(null);
  const [laneViewportAnchors, setLaneViewportAnchors] = useState<
    Record<string, LogBookmarkEventRefDto>
  >({});
  const [timelineViewportEvent, setTimelineViewportEvent] = useState<
    Pick<ExplorerEventDto, "seq" | "ts" | "timeQuality"> | null
  >(null);
  const [pendingViewApply, setPendingViewApply] = useState<{
    recipe: InvestigationViewRecipeDto;
    status: string;
    /**
     * True when this apply *is* the Restore. The restore point is consumed only
     * after positioning succeeds, so a failure keeps the one-step return (#656).
     */
    consumesRestorePoint?: boolean;
  } | null>(null);
  const [bookmarkRevealState, setBookmarkRevealState] = useState<
    "idle" | "visible" | "revealed" | "missing"
  >("idle");
  const [lineMode, setLineMode] = useState<LineMode>(() => {
    try {
      const v = localStorage.getItem("contextdesk.logExplorer.lineMode.v1");
      if (v === "compact" || v === "wrap" || v === "full") return v;
    } catch {
      /* ignore */
    }
    return "compact";
  });
  const [metadataPresentation, setMetadataPresentation] =
    useState<RowMetadataPresentation>(() => {
      try {
        const value = localStorage.getItem(
          "contextdesk.logExplorer.metadataPresentation.v1",
        );
        if (value === "standard" || value === "compact") return value;
      } catch {
        /* ignore */
      }
      return "compact";
    });
  const [fieldEmphasis, setFieldEmphasis] = useState<RowFieldEmphasis>(() => {
    try {
      const value = localStorage.getItem(
        "contextdesk.logExplorer.fieldEmphasis.v1",
      );
      if (value === "balanced" || value === "payload" || value === "metadata") {
        return value;
      }
    } catch {
      /* ignore */
    }
    return "payload";
  });
  const [previewLines, setPreviewLines] = useState(() => {
    try {
      const value = Number(
        localStorage.getItem("contextdesk.logExplorer.previewLines.v1"),
      );
      if ([2, 4, 8, 12].includes(value)) return value;
    } catch {
      /* ignore */
    }
    return 4;
  });
  const [expandedSeqs, setExpandedSeqs] = useState<Set<number>>(new Set());
  const [colWidths, setColWidths] = useState<ColWidths>(() => loadColWidths());
  const [narrowFiltersOpen, setNarrowFiltersOpen] = useState(false);
  const [narrowChatOpen, setNarrowChatOpen] = useState(false);
  const [filtersCollapsed, setFiltersCollapsed] = useState(false);
  const [chatCollapsed, setChatCollapsed] = useState(false);
  const [chatSummary, setChatSummary] = useState({
    chatCount: 0,
    hasActiveChat: false,
    busy: false,
  });
  const [detailH, setDetailH] = useState(() => {
    try {
      const n = Number(
        localStorage.getItem("contextdesk.logExplorer.detailH.v1"),
      );
      if (Number.isFinite(n) && n >= 120 && n <= 640) return n;
    } catch {
      /* ignore */
    }
    return 180;
  });
  const detailDragRef = useRef<{ startY: number; startH: number } | null>(null);
  const colDragRef = useRef<{
    index: 0 | 1 | 2 | 3;
    startX: number;
    startW: number;
  } | null>(null);
  const [status, setStatus] = useState("Ready");
  const [diagnostic, setDiagnostic] = useState<{
    environment: LogDiagnosticEnvironment;
    activeView: LogDiagnosticActiveViewInput;
    /** Host-derived (#819); null when the trusted read failed. */
    suppressionPolicy: LogDiagnosticSuppressionPolicyInput | null;
  } | null>(null);
  // Resizable columns (px)
  const [filterW, setFilterW] = useState(220);
  const [chatW, setChatW] = useState(300);
  const rootRef = useRef<HTMLDivElement>(null);
  const laneEditorRef = useRef<HTMLDivElement>(null);
  const laneEditorToggleRef = useRef<HTMLButtonElement>(null);
  /**
   * Merged Lanes picker trigger (#641): the durable focus home when the lane
   * editor closes after its "Compose lanes…" menu item has unmounted.
   */
  const laneCountTriggerRef = useRef<HTMLButtonElement>(null);
  /** Identity lockup — the stable-width measure target for name truncation. */
  const identityLockupRef = useRef<HTMLDivElement>(null);
  const laneEditorLayerId = useId();
  const findInputRef = useRef<HTMLInputElement>(null);
  const narrowFiltersToggleRef = useRef<HTMLButtonElement>(null);
  const narrowChatToggleRef = useRef<HTMLButtonElement>(null);
  const filtersCollapseRef = useRef<HTMLButtonElement>(null);
  const filtersReopenRef = useRef<HTMLButtonElement>(null);
  const saveEvidenceTriggerRef = useRef<HTMLButtonElement>(null);
  const investigationAddTriggerRef = useRef<HTMLButtonElement>(null);
  const investigationEditTriggerRef = useRef<HTMLButtonElement>(null);
  const reportSectionTriggerRef = useRef<HTMLButtonElement>(null);
  const reportExportTriggerRef = useRef<HTMLButtonElement>(null);
  const diagnosticTriggerRef = useRef<HTMLButtonElement>(null);
  const noisePolicyTriggerRef = useRef<HTMLButtonElement>(null);
  const suppressTemplateTriggerRef = useRef<HTMLButtonElement>(null);
  const chatDraftRequestIdRef = useRef(0);
  const previousFiltersCollapsedRef = useRef(filtersCollapsed);
  /** One-shot: the first real width decides the rails' starting posture. */
  const railDefaultsResolvedRef = useRef(false);
  /** Tracks crossings into the tight-normal band after the first measurement. */
  const previousRailTightRef = useRef<boolean | null>(null);
  /** Consumed by the collapse focus effect so the posture default never steals focus. */
  const railAutoDefaultRef = useRef(false);
  const dragRef = useRef<"filters" | "chat" | null>(null);
  const facetRequestRef = useRef(0);
  const facetAfterPaintFrameRef = useRef<number | null>(null);
  const facetStartFrameRef = useRef<number | null>(null);
  const facetFallbackTimerRef = useRef<number | null>(null);
  const laneSourceRequestRef = useRef(0);
  const laneSourceLoadingRef = useRef(false);
  const eventsRequestRef = useRef(0);
  const countRequestRef = useRef(0);
  const summaryRequestRef = useRef(0);
  const suppressionRequestRef = useRef(0);
  const bookmarkLifecycleRef = useRef(0);
  const bookmarkRequestRef = useRef(0);
  const bookmarkMutationOverlayRef = useRef<{
    added: Map<string, LogBookmarkDto>;
    deleted: Set<string>;
  }>({ added: new Map(), deleted: new Set() });
  const bookmarkMetadataStartedRef = useRef(false);
  const investigationMetadataStartedRef = useRef(false);
  const investigationLoadRequestRef = useRef(0);
  const findRequestRef = useRef(0);
  // Cancellation intent suppresses navigation immediately, independently of
  // whether the host acknowledges before or after retiring its request.
  const findNavigationCancelledRef = useRef<number | null>(null);
  const activeFindRequestRef = useRef<string | null>(null);
  const findActiveRef = useRef(false);
  const autoStatusLockRef = useRef<
    "bookmark-reveal" | "bookmark-restore" | null
  >(null);
  const suppressSelectionClearStatusRef = useRef(false);
  const findRefreshRef = useRef<(nextFilters: ExplorerFilters) => void>(
    () => {},
  );
  const suppressNextFindRefreshRef = useRef(false);
  const semanticAvailable =
    (summary?.embedding?.embeddedTemplates ?? summary?.stats?.embedded ?? 0) >
    0;
  const findBusy = findSearching || findLocating;
  // Fail-closed product lens (#819): only enabled rules the host resolved as
  // matches_current may exclude events. Stale/fingerprint/invalid/conflicting
  // rules remain visible but contribute zero exclusions.
  //
  // The host is the authority here. It re-derives this set and intersects the
  // request on every query, so what the renderer sends can only ever hide less
  // — never more — than the durable policy allows.
  const enabledSuppressionTemplateIds = useMemo(
    () => suppressionLens?.templateIds ?? [],
    [suppressionLens],
  );
  const activeSuppressionTemplateIds = useMemo(
    () =>
      activeNoiseExclusionTemplateIds({
        enabledTemplateIds: enabledSuppressionTemplateIds,
        lensSuspended,
        temporaryReveal: revealSuppressedEvidence,
      }),
    [
      enabledSuppressionTemplateIds,
      lensSuspended,
      revealSuppressedEvidence,
    ],
  );
  const noiseLensDisclosure = useMemo((): NoiseLensDisclosureInput => {
    const ruleCount = enabledSuppressionTemplateIds.length;
    return {
      policyState: suppressionLoadState,
      enabledRuleCount: ruleCount,
      policyHiddenCount: suppressedEventCount,
      lensApplying: activeSuppressionTemplateIds.length > 0,
      lensSuspended,
      temporaryReveal: revealSuppressedEvidence,
      policyRevision: suppressionDocument?.revision ?? null,
    };
  }, [
    enabledSuppressionTemplateIds.length,
    suppressionLoadState,
    suppressedEventCount,
    activeSuppressionTemplateIds.length,
    lensSuspended,
    revealSuppressedEvidence,
    suppressionDocument?.revision,
  ]);
  const noiseLensDisclosureText = useMemo(
    () => formatNoiseLensDisclosure(noiseLensDisclosure),
    [noiseLensDisclosure],
  );
  const queryWithNoise = useCallback(
    (
      nextFilters: ExplorerFilters,
      extra?: Partial<EventQueryDto>,
      includeSuppression = true,
    ) =>
      filtersToQuery(nextFilters, {
        wallTimeOnly: wallTimePreferred,
        ...extra,
        excludedTemplateIds: includeSuppression
          ? activeSuppressionTemplateIds
          : [],
      }),
    [activeSuppressionTemplateIds, wallTimePreferred],
  );

  const wallEventCount = facets?.wallEventCount ?? null;
  const orderOnlyEventCount = facets?.orderOnlyEventCount ?? null;
  const wallTimeScopeActive =
    wallTimePreferred && (wallEventCount == null || wallEventCount > 0);
  const headerTimeQuality = wallTimeScopeActive
    ? timeQuality
    : facets?.timeQuality ?? timeQuality;
  useEffect(() => {
    if (wallEventCount === 0) setWallTimePreferred(false);
  }, [wallEventCount]);

  const setAutoStatus = useCallback((nextStatus: string) => {
    if (autoStatusLockRef.current === "bookmark-restore") {
      autoStatusLockRef.current = null;
      return;
    }
    if (autoStatusLockRef.current === "bookmark-reveal") return;
    setStatus(nextStatus);
  }, []);
  const finishRowLoadStatus = useCallback((nextStatus: string) => {
    setStatus((current) =>
      current === "Loading first evidence rows…" ? nextStatus : current,
    );
  }, []);
  const activeFilterCount =
    filters.levels.length +
    filters.sources.length +
    filters.services.length +
    filters.hosts.length +
    (filters.keyword ? 1 : 0) +
    (filters.timeFrom != null || filters.timeTo != null ? 1 : 0) +
    (filters.seqFrom != null || filters.seqTo != null ? 1 : 0) +
    (filters.templateId != null ? 1 : 0) +
    (filters.traceId ? 1 : 0);
  const laneEditorSources = useMemo(
    () =>
      [
        ...new Set([
          ...laneSourceCatalog,
          ...(laneSourceCatalogUnavailable
            ? Object.keys(facets?.sources ?? {})
            : []),
          ...filters.sources,
          ...lanes.flatMap((lane) => lane.sources),
        ]),
      ].sort(),
    [
      facets,
      filters.sources,
      laneSourceCatalog,
      laneSourceCatalogUnavailable,
      lanes,
    ],
  );
  const topSourceEntries = useMemo(
    () =>
      Object.entries(facets?.sources ?? {})
        .sort(
          ([leftSource, leftCount], [rightSource, rightCount]) =>
            rightCount - leftCount || leftSource.localeCompare(rightSource),
        )
        .slice(0, TOP_SOURCE_LIMIT),
    [facets?.sources],
  );
  const visibleLaneEditorSources = useMemo(() => {
    const query = laneSourceQuery.trim().toLocaleLowerCase();
    if (!query) return laneEditorSources;
    return laneEditorSources.filter((source) =>
      source.toLocaleLowerCase().includes(query),
    );
  }, [laneEditorSources, laneSourceQuery]);
  const closeLaneEditor = useCallback((restoreFocus = true) => {
    setLaneEditorOpen(false);
    setLaneSourceQuery("");
    if (restoreFocus) {
      // Return focus after the activating or dismissal click has completed.
      // Narrow keeps a standalone Lanes… toggle; on wider layouts the toggle
      // is a menu item that unmounts with the Lanes picker menu, so focus
      // falls back to the picker trigger itself (#641).
      window.setTimeout(
        () =>
          (laneEditorToggleRef.current ?? laneCountTriggerRef.current)?.focus(),
        0,
      );
    }
  }, []);
  const openLaneEditor = useCallback(() => {
    setAllSourcesOpen(false);
    setLaneSourceQuery("");
    setLaneEditorOpen(true);
  }, []);
  useDismissibleLayer({
    open: laneEditorOpen && breakpoint !== "narrow",
    layerId: laneEditorLayerId,
    rootRef: laneEditorRef,
    triggerRef: laneEditorToggleRef,
    onDismiss: closeLaneEditor,
  });
  const handleRailSummary = useCallback((next: typeof chatSummary) => {
    setChatSummary((previous) =>
      previous.chatCount === next.chatCount &&
      previous.hasActiveChat === next.hasActiveChat &&
      previous.busy === next.busy
        ? previous
        : next,
    );
  }, []);

  useEffect(() => {
    try {
      applyThemeToDocument(localStorage.getItem(THEME_STORAGE_KEY));
    } catch {
      // theme-init already supplied the safe default.
    }
    return subscribeThemeChanges((theme) => {
      applyThemeToDocument(theme);
    });
  }, []);

  useEffect(() => {
    saveColWidths(colWidths);
  }, [colWidths]);

  useEffect(() => {
    setTraceDraft(filters.traceId ?? "");
    setTemplateDraft(
      filters.templateId == null ? "" : String(filters.templateId),
    );
    setTimeFromDraft(utcDraft(filters.timeFrom));
    setTimeToDraft(utcDraft(filters.timeTo));
    setSeqFromDraft(filters.seqFrom == null ? "" : String(filters.seqFrom));
    setSeqToDraft(filters.seqTo == null ? "" : String(filters.seqTo));
  }, [
    filters.seqFrom,
    filters.seqTo,
    filters.templateId,
    filters.timeFrom,
    filters.timeTo,
    filters.traceId,
  ]);

  useEffect(
    () => () => {
      findRequestRef.current += 1;
      findActiveRef.current = false;
      const requestId = activeFindRequestRef.current;
      activeFindRequestRef.current = null;
      if (requestId) void hostCancelLogSearch(requestId);
    },
    [],
  );

  useEffect(() => {
    try {
      localStorage.setItem("contextdesk.logExplorer.lineMode.v1", lineMode);
    } catch {
      /* ignore */
    }
  }, [lineMode]);

  useEffect(() => {
    try {
      localStorage.setItem(
        "contextdesk.logExplorer.metadataPresentation.v1",
        metadataPresentation,
      );
    } catch {
      /* ignore */
    }
  }, [metadataPresentation]);

  useEffect(() => {
    try {
      localStorage.setItem(
        "contextdesk.logExplorer.fieldEmphasis.v1",
        fieldEmphasis,
      );
    } catch {
      /* ignore */
    }
  }, [fieldEmphasis]);

  useEffect(() => {
    try {
      localStorage.setItem(
        "contextdesk.logExplorer.previewLines.v1",
        String(previewLines),
      );
    } catch {
      /* ignore */
    }
  }, [previewLines]);

  useEffect(() => {
    if (!laneEditorOpen) return;
    queueMicrotask(() => {
      laneEditorRef.current
        ?.querySelector<HTMLElement>('[data-testid="lane-editor-close"]')
        ?.focus();
    });
  }, [laneEditorOpen]);

  useEffect(() => {
    if (!laneEditorOpen || breakpoint !== "narrow") return;
    const onClick = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (
        target &&
        !laneEditorRef.current?.contains(target) &&
        !laneEditorToggleRef.current?.contains(target)
      ) {
        closeLaneEditor();
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeLaneEditor();
      }
    };
    // The narrow sheet preserves its existing bounded-sheet semantics. Normal
    // and wide popovers use the shared capture-phase dismissible layer above.
    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [breakpoint, closeLaneEditor, laneEditorOpen]);

  useEffect(() => {
    if (breakpoint !== "narrow") return;
    if (narrowFiltersOpen) {
      queueMicrotask(() => findInputRef.current?.focus());
    } else if (narrowChatOpen) {
      queueMicrotask(() => {
        const root = rootRef.current;
        const focusTarget =
          investigationMode === "investigation"
            ? root?.querySelector<HTMLElement>(
                '[aria-label="Close Investigation drawer"]',
              )
            : investigationMode === "activity"
              ? root?.querySelector<HTMLElement>(
                  '[aria-label="Close Activity drawer"]',
                )
              : root?.querySelector<HTMLElement>(
                  '[data-testid="new-linked-chat"]',
                );
        focusTarget?.focus();
      });
    }
  }, [breakpoint, investigationMode, narrowChatOpen, narrowFiltersOpen]);

  useEffect(() => {
    const previous = previousFiltersCollapsedRef.current;
    previousFiltersCollapsedRef.current = filtersCollapsed;
    if (breakpoint === "narrow" || previous === filtersCollapsed) return;
    // The #851 first-measure posture is not a user action — moving focus for
    // it would hijack the keyboard on mount.
    if (railAutoDefaultRef.current) {
      railAutoDefaultRef.current = false;
      return;
    }
    queueMicrotask(() => {
      if (filtersCollapsed) filtersReopenRef.current?.focus();
      else filtersCollapseRef.current?.focus();
    });
  }, [breakpoint, filtersCollapsed]);

  useEffect(() => {
    try {
      localStorage.setItem(
        "contextdesk.logExplorer.detailH.v1",
        String(detailH),
      );
    } catch {
      /* ignore */
    }
  }, [detailH]);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (colDragRef.current) {
        const { index, startX, startW } = colDragRef.current;
        const deltaRem = (e.clientX - startX) / 16;
        setColWidths((w) => {
          const next = [...w] as ColWidths;
          next[index] = startW + deltaRem;
          return resizeCol(next, index, 0);
        });
      }
      if (detailDragRef.current) {
        const dy = detailDragRef.current.startY - e.clientY;
        setDetailH(
          Math.min(640, Math.max(120, detailDragRef.current.startH + dy)),
        );
      }
    };
    const onUp = () => {
      colDragRef.current = null;
      detailDragRef.current = null;
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, []);

  const setTimeLinkMode = useCallback(
    (mode: TimeLinkMode) => {
      if (mode === "align_time") alignedScrollCoordinator.reset(0);
      setMergedLayout(false);
      setLinkMode(mode);
      saveLinkMode(corpusId, mode);
    },
    [alignedScrollCoordinator, corpusId],
  );

  // Breakpoint observer
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const applyWidth = (width: number, measured: boolean) => {
      setExplorerWidth(width);
      const bp = classifyBreakpoint(width);
      setBreakpoint(bp);
      // #536: narrow is a drawer-based, independent-time workspace.
      if (bp === "narrow") {
        setTimeLinkMode("independent");
      }
      // #851: a MEASURED width decides the rails' safe posture — never the
      // window-width fallback, which is exactly the poisoned value an embedded
      // Explorer must ignore. Entering the tight-normal band collapses both
      // rails so a fullscreen-to-window resize cannot squeeze the evidence
      // below its declared minimum. Once the resize settles, a user may reopen
      // either rail without this effect immediately undoing that choice.
      if (measured && !railDefaultsResolvedRef.current && width > 0) {
        railDefaultsResolvedRef.current = true;
        const tight = bp !== "narrow" && width < TIGHT_RAIL_DEFAULT_WIDTH_PX;
        previousRailTightRef.current = tight;
        if (tight) {
          // Suppress focus only when this transition actually changes the
          // filter rail. If it was already collapsed by the user, leaving the
          // flag armed would swallow focus when they later reopen it.
          railAutoDefaultRef.current = !previousFiltersCollapsedRef.current;
          setFiltersCollapsed(true);
          setChatCollapsed(true);
        }
      } else if (measured && width > 0) {
        const tight = bp !== "narrow" && width < TIGHT_RAIL_DEFAULT_WIDTH_PX;
        const enteredTight = tight && previousRailTightRef.current === false;
        previousRailTightRef.current = tight;
        if (enteredTight) {
          railAutoDefaultRef.current = !previousFiltersCollapsedRef.current;
          setFiltersCollapsed(true);
          setChatCollapsed(true);
        }
      }
    };
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      applyWidth(rect?.width ?? window.innerWidth, rect != null);
    });
    const onWindowResize = () =>
      applyWidth(el.clientWidth || window.innerWidth, el.clientWidth > 0);
    ro.observe(el);
    applyWidth(el.clientWidth || window.innerWidth, el.clientWidth > 0);
    window.addEventListener("resize", onWindowResize);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", onWindowResize);
    };
  }, [setTimeLinkMode]);

  const usableEvidenceWidth =
    breakpoint === "narrow"
      ? explorerWidth
      : Math.max(
          0,
          explorerWidth -
            (filtersCollapsed
              ? COLLAPSED_FILTER_WIDTH_PX
              : filterW + SPLITTER_WIDTH_PX) -
            (chatCollapsed
              ? COLLAPSED_CHAT_WIDTH_PX
              : SPLITTER_WIDTH_PX + chatW),
        );
  const maxLaneCount =
    breakpoint === "narrow"
      ? 1
      : Math.max(
          1,
          Math.min(
            4,
            Math.floor(usableEvidenceWidth / MIN_EVIDENCE_LANE_WIDTH_PX),
          ),
        );

  useEffect(() => {
    const visibleCount = Math.min(preferredLaneCount, maxLaneCount);
    setLaneCount((current) =>
      current === visibleCount ? current : visibleCount,
    );
    if (visibleCount === 1) setLaneScrollSeq({});
  }, [maxLaneCount, preferredLaneCount]);

  // Drag splitters
  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!dragRef.current || !rootRef.current) return;
      const rect = rootRef.current.getBoundingClientRect();
      if (dragRef.current === "filters") {
        setFilterW(Math.min(420, Math.max(140, e.clientX - rect.left)));
      } else if (dragRef.current === "chat") {
        setChatW(Math.min(520, Math.max(200, rect.right - e.clientX)));
      }
    };
    const onUp = () => {
      dragRef.current = null;
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, []);

  const startDrag = (which: "filters" | "chat") => (e: ReactMouseEvent) => {
    e.preventDefault();
    dragRef.current = which;
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
  };

  // Explorer launch/selection owns host activation before this component mounts.
  // Keep summary refresh read-only so a stale response cannot reactivate an old corpus.
  const refreshSummary = useCallback(async () => {
    const requestId = ++summaryRequestRef.current;
    setSummaryLoadState("loading");
    setSummaryLoadError(null);
    try {
      const s = await hostGetLogCorpus(corpusId);
      if (requestId !== summaryRequestRef.current) return;
      setSummary(s);
      if (s) setCorpusTotal(s.eventCount ?? 0);
      setSummaryLoadState("ready");
      recordHostWork(
        "Corpus summary read",
        s
          ? `${(s.eventCount ?? 0).toLocaleString()} events · ${(s.templateCount ?? 0).toLocaleString()} templates`
          : "No corpus returned",
        corpusId,
      );
    } catch (summaryError) {
      if (requestId !== summaryRequestRef.current) return;
      setSummaryLoadState("error");
      setSummaryLoadError(String(summaryError));
    }
  }, [corpusId, recordHostWork]);

  const invalidateSuppressedEvidence = useCallback(() => {
    eventsRequestRef.current += 1;
    countRequestRef.current += 1;
    facetRequestRef.current += 1;
    setLaneEvents({});
    setLaneCursors({});
    setLanePaging({});
    setLaneMatched({});
    setLaneCountStates({});
    setLaneTimeStates({});
    setLaneScrollSeq({});
    setMergedLayout(false);
    setMergedScrollSeq(null);
    setFacets(null);
    setTimelineReady(false);
    setSelected(new Set());
    setHighlight(new Set());
    findRequestRef.current += 1;
    const activeFindRequest = activeFindRequestRef.current;
    activeFindRequestRef.current = null;
    if (activeFindRequest) void hostCancelLogSearch(activeFindRequest);
    setFindSearching(false);
    setFindLocating(false);
    setFindCancelling(false);
    setFindMatches([]);
    setFindMatchSources({});
    setFindMatchRefs({});
    setFindExcerpts({});
    setFindIndex(0);
    setFindTotal(0);
    setFindTotalExact(false);
    setFindBase(0);
    setFindNextCursor(null);
    setFindPageStart(null);
    setFindHistory([]);
    setFindPartial(false);
    clearDetail();
  }, [clearDetail]);

  const loadSuppressionPolicy = useCallback(
    async ({
      refreshing = false,
    }: {
      refreshing?: boolean;
    } = {}): Promise<SuppressionDocumentDto> => {
      if (refreshing) invalidateOpenReportPreview();
      const requestId = ++suppressionRequestRef.current;
      setSuppressionLoadState(refreshing ? "refreshing" : "loading");
      setSuppressionLoadError(null);
      if (!refreshing) {
        setSuppressionDocument(null);
        setSuppressedEventCount(null);
      }
      try {
        const [document, lens] = await Promise.all([
          hostLogLoadSuppression(corpusId),
          hostLogSuppressionLens(corpusId),
        ]);
        // The disclosed count must describe the set the host actually
        // enforces, so it is taken from the host lens rather than re-derived.
        const enabledTemplateIds = lens.templateIds;
        const hidden =
          enabledTemplateIds.length === 0
            ? 0
            : (
                await hostLogCountEvents(corpusId, {
                  templateIds: enabledTemplateIds,
                  excludedTemplateIds: [],
                  limit: 1,
                  sortByTime: true,
                })
              ).totalMatched;
        if (requestId !== suppressionRequestRef.current) return document;
        setSuppressionDocument(document);
        setSuppressionLens(lens);
        setSuppressedEventCount(hidden);
        if (lens.state === "unavailable") {
          // The rules are readable but the lens is not, so counts are unknown.
          // Nothing is being hidden; say so rather than imply a live policy.
          setSuppressionLoadState("error");
          setSuppressionLoadError(
            lens.reason ?? "suppression lens unavailable; no events are hidden",
          );
        } else {
          setSuppressionLoadState("ready");
        }
        return document;
      } catch (policyError) {
        if (requestId === suppressionRequestRef.current) {
          setSuppressionLoadState("error");
          setSuppressionLoadError(String(policyError));
          setSuppressionDocument(null);
          setSuppressionLens(null);
          setSuppressedEventCount(null);
        }
        throw policyError;
      }
    },
    [corpusId, invalidateOpenReportPreview],
  );

  const refreshSuppressionPolicy = useCallback(async () => {
    invalidateSuppressedEvidence();
    return loadSuppressionPolicy({ refreshing: true });
  }, [invalidateSuppressedEvidence, loadSuppressionPolicy]);

  const mutateSuppressionRule = useCallback(
    async (
      ruleId: string,
      mutation: SuppressionRuleMutation,
    ): Promise<SuppressionMutationResultDto> => {
      if (!suppressionDocument) {
        throw new Error("Noise policy must be loaded before it can be changed");
      }
      invalidateSuppressedEvidence();
      setSuppressionLoadState("refreshing");
      try {
        const result = await hostLogMutateTemplateSuppressionRule(
          corpusId,
          suppressionDocument.revision,
          ruleId,
          mutation,
        );
        await loadSuppressionPolicy({ refreshing: true });
        return result;
      } catch (mutationError) {
        setSuppressionLoadState("error");
        setSuppressionLoadError(String(mutationError));
        throw mutationError;
      }
    },
    [
      corpusId,
      invalidateSuppressedEvidence,
      loadSuppressionPolicy,
      suppressionDocument,
    ],
  );

  /**
   * Host-resolved findings include policyBinding against the caller's lens.
   * Always re-fetch after Suspend all / Resume so statuses stay honest (#819).
   */
  const reloadActiveInvestigation = useCallback(
    (noiseLens: "active" | "suspended" = currentNoiseLens(lensSuspended)) => {
      const investigationRequest = ++investigationLoadRequestRef.current;
      setInvestigationLoadState("loading");
      setInvestigationError(null);
      return hostLogLoadActiveInvestigation(corpusId, noiseLens)
        .then((activeInvestigation) => {
          if (investigationRequest !== investigationLoadRequestRef.current) {
            return;
          }
          setInvestigation(activeInvestigation);
          setInvestigationLoadState("ready");
          // A lens/policy change invalidates any open saved-view preview.
          setFindingViewPreview(null);
        })
        .catch((investigationLoadError) => {
          if (investigationRequest !== investigationLoadRequestRef.current) {
            return;
          }
          setInvestigationLoadState("error");
          setInvestigationError(String(investigationLoadError));
        });
    },
    [corpusId, lensSuspended],
  );

  const loadOptionalMetadata = useCallback(() => {
    if (!bookmarkMetadataStartedRef.current) {
      bookmarkMetadataStartedRef.current = true;
      const bookmarkRequest = ++bookmarkRequestRef.current;
      setBookmarksLoadState("loading");
      setBookmarksLoadError(null);
      void hostLogListBookmarks(corpusId)
        .then((loadedBookmarks) => {
          if (bookmarkRequest !== bookmarkRequestRef.current) return;
          const overlay = bookmarkMutationOverlayRef.current;
          const merged = new Map(
            (loadedBookmarks ?? [])
              .filter((bookmark) => !overlay.deleted.has(bookmark.id))
              .map((bookmark) => [bookmark.id, bookmark]),
          );
          overlay.added.forEach((bookmark) =>
            merged.set(bookmark.id, bookmark),
          );
          setBookmarks([...merged.values()]);
          setBookmarksLoadState("ready");
        })
        .catch((bookmarkError) => {
          if (bookmarkRequest !== bookmarkRequestRef.current) return;
          setBookmarksLoadState("error");
          setBookmarksLoadError(String(bookmarkError));
        });
    }

    if (!investigationMetadataStartedRef.current) {
      investigationMetadataStartedRef.current = true;
      void reloadActiveInvestigation(currentNoiseLens(lensSuspended));
    }
  }, [corpusId, lensSuspended, reloadActiveInvestigation]);

  const loadFacets = useCallback(async () => {
    if (suppressionLoadState !== "ready") return;
    const requestId = ++facetRequestRef.current;
    const facetFilters =
      filtersCorpusId === corpusId ? filters : emptyFilters();
    setFacetsLoading(true);
    setFacets((previous) => previous ? { ...previous, sourceSeverityCounts: undefined } : null);
    try {
      const f = await hostLogFacets(
        corpusId,
        queryWithNoise(facetFilters, { keyword: null }),
      );
      if (requestId !== facetRequestRef.current) return;
      setFacets(f);
    } catch (e) {
      if (requestId !== facetRequestRef.current) return;
      setError(String(e));
    } finally {
      if (requestId === facetRequestRef.current) setFacetsLoading(false);
    }
  }, [
    corpusId,
    filters,
    filtersCorpusId,
    queryWithNoise,
    suppressionLoadState,
  ]);

  const loadLaneSourceCatalog = useCallback(
    async ({
      append = false,
      cursor = null,
    }: {
      append?: boolean;
      cursor?: string | null;
    } = {}) => {
      const requestId = ++laneSourceRequestRef.current;
      laneSourceLoadingRef.current = true;
      setLaneSourceCatalogLoading(true);
      if (!append) {
        setLaneSourceCatalog([]);
        setLaneSourceCatalogNextCursor(null);
        setLaneSourceCatalogTotal(null);
      }
      setLaneSourceCatalogUnavailable(false);
      try {
        const page = await hostLogSourceCatalog(corpusId, {
          search: laneSourceQuery.trim() || null,
          cursor,
          limit: LANE_SOURCE_PAGE_SIZE,
        });
        if (requestId !== laneSourceRequestRef.current) return;
        const sources = page.sources.map((entry) => entry.source);
        setLaneSourceCatalog((current) =>
          append
            ? [...new Set([...current, ...sources])].sort()
            : [...new Set(sources)].sort(),
        );
        setLaneSourceCatalogNextCursor(page.nextCursor);
        setLaneSourceCatalogTotal(page.totalMatched);
        if (!laneSourceQuery.trim()) {
          setPhysicalSourceTotal(page.totalMatched);
        }
      } catch {
        if (requestId !== laneSourceRequestRef.current) return;
        setLaneSourceCatalogUnavailable(true);
        setLaneSourceCatalogNextCursor(null);
      } finally {
        if (requestId === laneSourceRequestRef.current) {
          laneSourceLoadingRef.current = false;
          setLaneSourceCatalogLoading(false);
        }
      }
    },
    [corpusId, laneSourceQuery],
  );

  const loadMoreLaneSources = useCallback(() => {
    if (laneSourceLoadingRef.current || laneSourceCatalogNextCursor == null) {
      return;
    }
    void loadLaneSourceCatalog({
      append: true,
      cursor: laneSourceCatalogNextCursor,
    });
  }, [laneSourceCatalogNextCursor, loadLaneSourceCatalog]);

  const loadEvents = useCallback(async () => {
    if (suppressionLoadState !== "ready") {
      setBusy(false);
      setTimelineReady(false);
      return;
    }
    const requestId = ++eventsRequestRef.current;
    const countRequestId = ++countRequestRef.current;
    const eventFilters =
      filtersCorpusId === corpusId ? filters : emptyFilters();
    let loadedCurrentView = false;
    let shown = 0;
    const countPlans: Array<{
      laneId: string;
      query: EventQueryDto | null;
    }> = [];
    const countUnavailableLaneIds = new Set<string>();
    if (facetAfterPaintFrameRef.current != null) {
      window.cancelAnimationFrame(facetAfterPaintFrameRef.current);
      facetAfterPaintFrameRef.current = null;
    }
    if (facetStartFrameRef.current != null) {
      window.cancelAnimationFrame(facetStartFrameRef.current);
      facetStartFrameRef.current = null;
    }
    if (facetFallbackTimerRef.current != null) {
      window.clearTimeout(facetFallbackTimerRef.current);
      facetFallbackTimerRef.current = null;
    }
    setTimelineReady(false);
    setFacetsLoading(true);
    setFacets((previous) => previous ? { ...previous, sourceSeverityCounts: undefined } : null);
    const visibleLanes = lanes.slice(0, laneCount);
    const unloaded = Object.fromEntries(
      visibleLanes.map((lane) => [
        lane.id,
        { status: "unloaded", quality: null } satisfies LaneTimeState,
      ]),
    );
    setBusy(true);
    setError(null);
    setAutoStatus("Loading first evidence rows…");
    setLanePaging({});
    setLaneTimeStates(unloaded);
    setLaneMatched(
      Object.fromEntries(visibleLanes.map((lane) => [lane.id, null])),
    );
    setLaneCountStates(
      Object.fromEntries(visibleLanes.map((lane) => [lane.id, "pending"])),
    );
    setTotalMatched(0);
    setGaps([]);
    try {
      if (laneCount <= 1) {
        const sourceFilter = effectiveLaneSources(
          visibleLanes[0],
          eventFilters,
        );
        let query = queryWithNoise(eventFilters, { sources: sourceFilter });
        let page =
          sourceFilter?.length === 0
            ? emptyEventRowsPage()
            : await hostLogQueryEventRows(corpusId, query);
        // Legacy corpora may not expose active-basis counts in summary stats.
        // If the explicit wall-time scope proves empty, immediately fall back
        // to the complete evidence view instead of presenting a false empty
        // corpus. Modern mixed corpora keep the wall-time-first scope.
        if (
          sourceFilter?.length !== 0 &&
          wallTimePreferred &&
          page.events.length === 0
        ) {
          query = { ...query, wallTimeOnly: false };
          page = await hostLogQueryEventRows(corpusId, query);
          if (page.events.length > 0) setWallTimePreferred(false);
        }
        if (requestId !== eventsRequestRef.current) return;
        const laneState: LaneTimeState =
          page.events.length > 0
            ? { status: "loaded", quality: page.timeQuality }
            : { status: "empty", quality: page.timeQuality };
        const states = { "lane-0": laneState };
        setNextCursor(page.nextCursor);
        setLaneTimeStates(states);
        setTimeQuality(aggregateViewTimeQuality(["lane-0"], states));
        const seeded = seedFromPage(rowsWithKnownCount(page, 0));
        shown = seeded.events.length;
        setLaneEvents({ "lane-0": seeded.events });
        setLaneCursors({
          "lane-0": {
            afterSeq: seeded.afterSeq,
            afterTs: seeded.afterTs,
            beforeSeq: seeded.beforeSeq,
            beforeTs: seeded.beforeTs,
            hasOlder: page.prevCursor != null,
            hasNewer: page.nextCursor != null,
          },
        });
        countPlans.push({
          laneId: "lane-0",
          query: sourceFilter?.length === 0 ? null : query,
        });
        finishRowLoadStatus(
          `${seeded.events.length} resident rows loaded (bounded)`,
        );
      } else {
        const byLane: Record<string, ExplorerEventDto[]> = {};
        const cursors: Record<
          string,
          {
            afterSeq: number | null;
            afterTs: number | null;
            beforeSeq: number | null;
            beforeTs: number | null;
            hasOlder: boolean;
            hasNewer: boolean;
          }
        > = {};
        const states: Record<string, LaneTimeState> = {};
        const matchedByLane: Record<string, number | null> = {};
        const requests = visibleLanes.map(async (lane) => {
          const sourceFilter = effectiveLaneSources(lane, eventFilters);
          if (sourceFilter?.length === 0) {
            return {
              lane,
              page: emptyEventRowsPage(),
              countQuery: null,
            };
          }
          const q = queryWithNoise(eventFilters, {
            sources: sourceFilter,
            limit: 100,
            sortByTime: true,
          });
          const page = await hostLogQueryEventRows(corpusId, q);
          return { lane, page, countQuery: q };
        });
        const results = await Promise.allSettled(requests);
        if (requestId !== eventsRequestRef.current) return;
        let failed = 0;
        for (const [index, result] of results.entries()) {
          const lane = visibleLanes[index]!;
          if (result.status === "rejected") {
            failed += 1;
            byLane[lane.id] = [];
            cursors[lane.id] = {
              afterSeq: null,
              afterTs: null,
              beforeSeq: null,
              beforeTs: null,
              hasOlder: false,
              hasNewer: false,
            };
            states[lane.id] = { status: "error", quality: null };
            matchedByLane[lane.id] = null;
            countUnavailableLaneIds.add(lane.id);
            continue;
          }
          const { page, countQuery } = result.value;
          const seeded = seedFromPage(rowsWithKnownCount(page, 0));
          byLane[lane.id] = seeded.events;
          cursors[lane.id] = {
            afterSeq: seeded.afterSeq,
            afterTs: seeded.afterTs,
            beforeSeq: seeded.beforeSeq,
            beforeTs: seeded.beforeTs,
            hasOlder: page.prevCursor != null,
            hasNewer: page.nextCursor != null,
          };
          matchedByLane[lane.id] = null;
          countPlans.push({ laneId: lane.id, query: countQuery });
          shown += page.events.length;
          states[lane.id] =
            page.events.length > 0
              ? { status: "loaded", quality: page.timeQuality }
              : { status: "empty", quality: page.timeQuality };
        }
        setLaneEvents(byLane);
        setLaneMatched(matchedByLane);
        setLaneCountStates(
          Object.fromEntries(
            visibleLanes.map((lane) => [
              lane.id,
              countUnavailableLaneIds.has(lane.id) ? "error" : "pending",
            ]),
          ),
        );
        setLaneCursors(cursors);
        setLaneTimeStates(states);
        // No global unique matched total is derivable from overlapping lanes.
        setTotalMatched(0);
        setTimeQuality(
          aggregateViewTimeQuality(
            visibleLanes.map((lane) => lane.id),
            states,
          ),
        );
        setNextCursor(null);
        if (failed > 0) {
          setError(
            `${failed} evidence lane${failed === 1 ? "" : "s"} failed to load; time linking remains off`,
          );
        }
        finishRowLoadStatus(
          `${laneCount} lanes · ${shown} resident rows loaded (bounded)`,
        );
      }
      loadedCurrentView = true;
    } catch (e) {
      if (requestId !== eventsRequestRef.current) return;
      setError(String(e));
      setLaneCountStates(
        Object.fromEntries(visibleLanes.map((lane) => [lane.id, "error"])),
      );
    } finally {
      if (requestId === eventsRequestRef.current) {
        setBusy(false);
        setTimelineReady(loadedCurrentView);
        // Keep first useful rows on the critical path. Facet aggregation can
        // scan a large corpus and is useful only after the evidence page is
        // available. Two animation frames give React/browser one committed
        // paint boundary before the background aggregation begins. A restored
        // native WebView can temporarily stop delivering animation frames, so
        // a bounded timer races that paint path and prevents counts/facets from
        // remaining pending forever.
        if (loadedCurrentView) {
          let aggregationStarted = false;
          const startAggregates = () => {
            if (aggregationStarted) return;
            aggregationStarted = true;
            if (facetAfterPaintFrameRef.current != null) {
              window.cancelAnimationFrame(facetAfterPaintFrameRef.current);
              facetAfterPaintFrameRef.current = null;
            }
            if (facetStartFrameRef.current != null) {
              window.cancelAnimationFrame(facetStartFrameRef.current);
              facetStartFrameRef.current = null;
            }
            if (facetFallbackTimerRef.current != null) {
              window.clearTimeout(facetFallbackTimerRef.current);
              facetFallbackTimerRef.current = null;
            }
            if (requestId !== eventsRequestRef.current) return;
            const applyCount = (laneId: string, total: number) => {
              if (
                requestId !== eventsRequestRef.current ||
                countRequestId !== countRequestRef.current
              ) {
                return;
              }
              setLaneMatched((previous) => ({
                ...previous,
                [laneId]: total,
              }));
              setLaneCountStates((previous) => ({
                ...previous,
                [laneId]: "ready",
              }));
              if (laneCount <= 1 && laneId === "lane-0") {
                setTotalMatched(total);
              }
            };
            for (const plan of countPlans) {
              if (plan.query == null) {
                applyCount(plan.laneId, 0);
                continue;
              }
              void hostLogCountEvents(corpusId, plan.query)
                .then((count) => applyCount(plan.laneId, count.totalMatched))
                .catch(() => {
                  if (
                    requestId !== eventsRequestRef.current ||
                    countRequestId !== countRequestRef.current
                  ) {
                    return;
                  }
                  setLaneCountStates((previous) => ({
                    ...previous,
                    [plan.laneId]: "error",
                  }));
                });
            }
            void loadFacets();
            loadOptionalMetadata();
          };
          facetFallbackTimerRef.current = window.setTimeout(
            startAggregates,
            100,
          );
          facetAfterPaintFrameRef.current = window.requestAnimationFrame(() => {
            facetAfterPaintFrameRef.current = null;
            if (requestId !== eventsRequestRef.current) return;
            facetStartFrameRef.current = window.requestAnimationFrame(() => {
              facetStartFrameRef.current = null;
              startAggregates();
            });
          });
        } else {
          setFacetsLoading(false);
        }
      }
    }
  }, [
    corpusId,
    filters,
    filtersCorpusId,
    laneCount,
    lanes,
    finishRowLoadStatus,
    loadFacets,
    loadOptionalMetadata,
    queryWithNoise,
    setAutoStatus,
    suppressionLoadState,
    wallTimePreferred,
  ]);

  useLayoutEffect(() => {
    if (renderedCorpusRef.current === corpusId) return;
    renderedCorpusRef.current = corpusId;
    // A reused Explorer surface must never paint evidence or metadata from the
    // previous corpus while the next corpus is loading. Invalidate every
    // evidence-producing lifecycle and synchronously clear payload-bearing
    // state before the browser paints the new corpus prop.
    eventsRequestRef.current += 1;
    countRequestRef.current += 1;
    facetRequestRef.current += 1;
    laneSourceRequestRef.current += 1;
    setLaneEvents({});
    setLaneCursors({});
    setLanePaging({});
    setLaneMatched({});
    setLaneCountStates({});
    setLaneTimeStates({});
    setLaneScrollSeq({});
    setMergedLayout(false);
    setMergedScrollSeq(null);
    setNextCursor(null);
    setSelected(new Set());
    setHighlight(new Set());
    setFocusLaneId(null);
    setFacets(null);
    setTimelineReady(false);
    setTimeQuality("order_only");
    setWallTimePreferred(true);
    setGaps([]);
    setLaneSourceCatalog([]);
    setLaneSourceCatalogNextCursor(null);
    setLaneSourceCatalogTotal(null);
    setPhysicalSourceTotal(null);
    setLaneSourceCatalogUnavailable(false);
    setLaneSourceQuery("");
    setAllSourcesOpen(false);
    setFilters(emptyFilters());
    setFiltersCorpusId(corpusId);
    setFilterDraft("");
    clearDetail();

    const savedLanes = loadLanes(corpusId);
    const visible = loadVisibleLaneCount(corpusId) ?? 1;
    setLanes(
      savedLanes && savedLanes.length > 0
        ? savedLanes
        : defaultLanes(Math.max(1, visible)),
    );
    setPreferredLaneCount(visible);
    setLaneCount(visible);
    setLinkMode(loadLinkMode(corpusId));
    // ContextDesk activity is corpus-scoped just like the evidence state
    // above, but remains in its own store. Seed only the safe projected
    // import metadata for the new corpus; never carry the prior corpus's
    // Activity rows across the switch.
    const seeded = loadCorpusImportActivity(corpusId);
    setActivityLog(
      appendActivities(createActivityLog(), seeded.events),
    );
    setImportOmittedUpdates(seeded.omittedUpdates);
    explorerOpenedAtRef.current = Date.now();
    const highlights = loadEvidenceHighlights(corpusId);
    if (highlights.length > 0) {
      setHighlight(new Set(highlights));
    }
  }, [clearDetail, corpusId]);

  useEffect(() => {
    bookmarkLifecycleRef.current += 1;
    bookmarkMetadataStartedRef.current = false;
    bookmarkMutationOverlayRef.current = {
      added: new Map(),
      deleted: new Set(),
    };
    investigationMetadataStartedRef.current = false;
    summaryRequestRef.current += 1;
    suppressionRequestRef.current += 1;
    bookmarkRequestRef.current += 1;
    investigationLoadRequestRef.current += 1;
    setSummary(null);
    setSummaryLoadState("loading");
    setSummaryLoadError(null);
    setCorpusTotal(0);
    setSuppressionDocument(null);
    setSuppressionLoadState("loading");
    setSuppressionLoadError(null);
    setSuppressedEventCount(null);
    setLensSuspended(readNoiseLensSuspended(corpusId));
    setRevealSuppressedEvidence(false);
    setSuppressedBookmarkOffer(null);
    setSuppressTemplateId(null);
    setBookmarks([]);
    setBookmarksLoadState("idle");
    setBookmarksLoadError(null);
    setInvestigation(null);
    setInvestigationLoadState("idle");
    setInvestigationBusy(false);
    setInvestigationError(null);
    setEvidencePreview(null);
    setFindingViewPreview(null);
    setProposalPreview(null);
    reportPreviewOpenRef.current = false;
    adoptReportPreview(null);
    setReportBusy(false);
    setReportError(null);
    setReportSectionEditor(null);
    setReportExportOpen(false);
    return () => {
      bookmarkLifecycleRef.current += 1;
      summaryRequestRef.current += 1;
      suppressionRequestRef.current += 1;
      bookmarkRequestRef.current += 1;
      investigationLoadRequestRef.current += 1;
      reportAssembleRequestRef.current += 1;
    };
    // adoptReportPreview is a stable useCallback([]) — listed to satisfy the
    // exhaustive-deps contract, never re-firing this corpus-scoped reset.
  }, [adoptReportPreview, corpusId]);

  useEffect(() => {
    void refreshSummary();
  }, [refreshSummary]);

  const timeRevisionRefreshStepsRef = useRef<TimeRevisionRefreshSteps>({
    invalidateInFlight: () => undefined,
    refreshSummary: async () => undefined,
    refreshSuppressionPolicy: async () => undefined,
    reloadActiveInvestigation: async () => undefined,
    loadFacets: async () => undefined,
    loadEvents: async () => undefined,
  });
  timeRevisionRefreshStepsRef.current = {
    invalidateInFlight: () => {
      eventsRequestRef.current += 1;
    },
    refreshSummary,
    refreshSuppressionPolicy,
    reloadActiveInvestigation,
    loadFacets,
    loadEvents,
  };

  // #875 — a timezone apply/undo can happen outside this Explorer entirely
  // (the reviewed-import summary's TimeReviewCard, or the Logs pane's own
  // LogTimezoneStatus) while this window or in-app embed stays open. Any
  // such change for this corpus runs the identical, ordered #819 refresh
  // used when the revision changes from inside the Explorer itself — never
  // a re-import, just re-reading what the host already persisted.
  useEffect(() => {
    const refresh = createCoalescedTimeRevisionRefresh(
      () => timeRevisionRefreshStepsRef.current,
      (refreshError) => {
        setError(`Could not refresh revised event time: ${String(refreshError)}`);
      },
    );
    const unsubscribe = subscribeTimeRevisionChanged((changedCorpusId) => {
      if (changedCorpusId !== corpusId) return;
      recordHostWork(
        "Timezone revision applied — reloading this view",
        "Re-read what the host already persisted; no re-import ran.",
        corpusId,
      );
      refresh.request();
    });
    return () => {
      unsubscribe();
      refresh.dispose();
    };
  }, [corpusId, recordHostWork]);

  // Imports originate in the Logs pane and may complete in another webview.
  // Replace only this corpus's prior import correlation; retain Explorer work
  // already recorded in this view and ignore every other corpus.
  useEffect(() => {
    return subscribeImportRunActivity((changedCorpusId, events, omittedUpdates) => {
      if (changedCorpusId !== corpusId) return;
      setActivityLog((current) =>
        appendActivities(
          {
            ...current,
            entries: current.entries.filter(
              (event) => !event.correlationId.startsWith("import:"),
            ),
          },
          events,
        ),
      );
      setImportOmittedUpdates(omittedUpdates);
    });
  }, [corpusId]);

  useEffect(() => {
    void loadSuppressionPolicy().catch(() => {
      // The visible fail-closed policy error owns retry.
    });
  }, [loadSuppressionPolicy]);

  useEffect(() => {
    const catalogNeeded =
      laneEditorOpen || allSourcesOpen || physicalSourceTotal == null;
    if (!catalogNeeded) {
      laneSourceRequestRef.current += 1;
      laneSourceLoadingRef.current = false;
      setLaneSourceCatalogLoading(false);
      return;
    }
    const timeout = window.setTimeout(
      () => void loadLaneSourceCatalog(),
      laneSourceQuery ? LANE_SOURCE_SEARCH_DEBOUNCE_MS : 0,
    );
    return () => {
      window.clearTimeout(timeout);
      laneSourceRequestRef.current += 1;
    };
  }, [
    allSourcesOpen,
    laneEditorOpen,
    laneSourceQuery,
    loadLaneSourceCatalog,
    physicalSourceTotal,
  ]);

  useEffect(() => {
    void loadEvents();
    return () => {
      eventsRequestRef.current += 1;
      countRequestRef.current += 1;
      facetRequestRef.current += 1;
      if (facetAfterPaintFrameRef.current != null) {
        window.cancelAnimationFrame(facetAfterPaintFrameRef.current);
        facetAfterPaintFrameRef.current = null;
      }
      if (facetStartFrameRef.current != null) {
        window.cancelAnimationFrame(facetStartFrameRef.current);
        facetStartFrameRef.current = null;
      }
      if (facetFallbackTimerRef.current != null) {
        window.clearTimeout(facetFallbackTimerRef.current);
        facetFallbackTimerRef.current = null;
      }
    };
  }, [loadEvents]);

  // Push view context to host for agent turns (optimized, not dump paste)
  const viewBrief = useMemo(() => {
    const parts = [
      `corpusId=${corpusId}`,
      `timeQuality=${timeQuality}`,
      filters.timeFrom != null ? `timeFrom=${filters.timeFrom}` : null,
      filters.timeTo != null ? `timeTo=${filters.timeTo}` : null,
      filters.seqFrom != null ? `seqFrom=${filters.seqFrom}` : null,
      filters.seqTo != null ? `seqTo=${filters.seqTo}` : null,
      filters.levels.length ? `levels=${filters.levels.join(",")}` : null,
      filters.sources.length ? `sources=${filters.sources.join(",")}` : null,
      filters.services.length ? `services=${filters.services.join(",")}` : null,
      filters.hosts.length ? `hosts=${filters.hosts.join(",")}` : null,
      filters.templateId != null ? `templateId=${filters.templateId}` : null,
      filters.traceId ? `traceId=${filters.traceId}` : null,
      filters.keyword ? `keyword=${filters.keyword}` : null,
      `noisePolicy=${
        lensSuspended
          ? "suspended"
          : activeSuppressionTemplateIds.length > 0
            ? "active"
            : "inactive"
      }`,
      `noisePolicyRevision=${suppressionDocument?.revision ?? "unavailable"}`,
      `noiseRuleCount=${enabledSuppressionTemplateIds.length}`,
      `noiseHiddenCount=${suppressedEventCount ?? "unavailable"}`,
      `noiseExcludedFromView=${
        activeSuppressionTemplateIds.length > 0
          ? (suppressedEventCount ?? "unavailable")
          : 0
      }`,
      activeSuppressionTemplateIds.length > 0
        ? "noiseExcludedEventsNotAnalyzed=true"
        : "noiseExcludedEventsNotAnalyzed=false",
      lensSuspended ? "noiseLensSuspended=true" : null,
      revealSuppressedEvidence ? "noiseTemporaryEvidenceReveal=true" : null,
      `linkMode=${linkMode}`,
      `lanes=${lanes
        .slice(0, laneCount)
        .map((l) => `${l.id}:[${l.sources.join(",")}]`)
        .join("|")}`,
      selected.size
        ? `selectedSeqs=[${[...selected].slice(0, 32).join(",")}]`
        : null,
      bookmarks.length
        ? `bookmarks=${bookmarks
            .slice(0, 12)
            .map((b) => b.label)
            .join(",")}`
        : null,
    ].filter(Boolean);
    return parts.join("; ");
  }, [
    corpusId,
    timeQuality,
    filters,
    linkMode,
    lanes,
    laneCount,
    selected,
    bookmarks,
    activeSuppressionTemplateIds,
    enabledSuppressionTemplateIds.length,
    lensSuspended,
    revealSuppressedEvidence,
    suppressedEventCount,
    suppressionDocument?.revision,
  ]);

  // Gap summaries are claims about shared time and belong only to true Align.
  useEffect(() => {
    if (linkMode !== "align_time" || laneCount < 2) {
      setGaps([]);
      return;
    }
    const packed = lanes.slice(0, laneCount).map((l) => ({
      id: l.id,
      events: (laneEvents[l.id] ?? []).map((e): LaneEventRef => ({
        seq: e.seq,
        ts: e.ts,
      })),
    }));
    const allTs = packed.flatMap((l) => l.events.map((e) => e.ts));
    if (allTs.length === 0) {
      setGaps([]);
      return;
    }
    const from = Math.min(...allTs);
    const to = Math.max(...allTs) + 1;
    const width = Math.max(1, Math.floor((to - from) / 20));
    const g = computeGaps(packed, from, to, width, timeQuality);
    if (Array.isArray(g)) setGaps(g);
    else setGaps([]);
  }, [linkMode, laneCount, lanes, laneEvents, timeQuality]);

  useEffect(() => {
    const visibleLaneIds = lanes.slice(0, laneCount).map((lane) => lane.id);
    const settled = visibleLaneIds.every((laneId) => {
      const state = laneTimeStates[laneId];
      return (
        state?.status === "loaded" ||
        state?.status === "empty" ||
        state?.status === "error"
      );
    });
    if (!settled) return;
    const everyLaneHasEvents = visibleLaneIds.every(
      (laneId) => laneTimeStates[laneId]?.status === "loaded",
    );
    const invalid =
      (linkMode !== "independent" && !everyLaneHasEvents) ||
      (linkMode === "align_time" && timeQuality !== "wall") ||
      (linkMode === "follow_cursor" && timeQuality === "order_only");
    if (invalid) {
      setLinkMode("independent");
      saveLinkMode(corpusId, "independent");
      setGaps([]);
      setStatus(
        "Time link disabled: current lane time quality cannot support that mode",
      );
    }
  }, [corpusId, laneCount, laneTimeStates, lanes, linkMode, timeQuality]);

  const toggleLevel = (level: string) => {
    setFilters((f) => {
      const has = f.levels.includes(level);
      return {
        ...f,
        levels: has
          ? f.levels.filter((x) => x !== level)
          : [...f.levels, level],
      };
    });
  };

  const toggleSource = (source: string) => {
    setFilters((f) => {
      const has = f.sources.includes(source);
      return {
        ...f,
        sources: has
          ? f.sources.filter((x) => x !== source)
          : [...f.sources, source],
      };
    });
  };

  const toggleService = (service: string) => {
    setFilters((f) => ({
      ...f,
      services: f.services.includes(service)
        ? f.services.filter((value) => value !== service)
        : [...f.services, service],
    }));
  };

  const toggleHost = (host: string) => {
    setFilters((f) => ({
      ...f,
      hosts: f.hosts.includes(host)
        ? f.hosts.filter((value) => value !== host)
        : [...f.hosts, host],
    }));
  };

  /** Apply a neighborhood page into one lane's residency + cursors. */
  const applyNeighborhoodToLane = (
    nb: Awaited<ReturnType<typeof hostLogQueryEventNeighborhood>>,
    laneId = "lane-0",
  ) => {
    if (nb.events.length === 0) return;
    const seeded = seedFromPage({
      events: nb.events,
      nextCursor: nb.nextCursor ?? null,
      nextTs: nb.nextTs ?? null,
      prevCursor: nb.prevCursor ?? null,
      prevTs: nb.prevTs ?? null,
      totalMatched: nb.totalMatched,
    });
    setLaneEvents((prev) => ({ ...prev, [laneId]: seeded.events }));
    setLaneCursors((prev) => ({
      ...prev,
      [laneId]: {
        afterSeq: seeded.afterSeq,
        afterTs: seeded.afterTs,
        beforeSeq: seeded.beforeSeq,
        beforeTs: seeded.beforeTs,
        hasOlder: nb.prevCursor != null,
        hasNewer: nb.nextCursor != null,
      },
    }));
    if (nb.corpusTotal > 0) setCorpusTotal(nb.corpusTotal);
    setLaneMatched((m) => ({ ...m, [laneId]: nb.totalMatched }));
    if (laneCount === 1) setTotalMatched(nb.totalMatched);
  };

  /** Seek a stable event into the resident window via neighborhood API. */
  const seekToSeq = async (
    seq: number,
    opts?: {
      clearFilters?: boolean;
      laneId?: string;
      sources?: string[];
      focusRow?: boolean;
      viewFilters?: ExplorerFilters;
      selectTarget?: boolean;
      isCurrent?: () => boolean;
      includeSuppression?: boolean;
    },
  ): Promise<"found" | "hidden_by_filter" | "missing"> => {
    if (opts?.isCurrent && !opts.isCurrent()) return "missing";
    const base =
      opts?.viewFilters ?? (opts?.clearFilters ? emptyFilters() : filters);
    const sourceFilter =
      opts?.sources != null
        ? composeLaneSources(opts.sources, base.sources)
        : base.sources.length > 0
          ? base.sources
          : undefined;
    if (sourceFilter?.length === 0) {
      return "hidden_by_filter";
    }
    const filter = queryWithNoise(
      base,
      {
        keyword: base.keyword,
        sources: sourceFilter,
      },
      opts?.includeSuppression !== false,
    );
    const nb = await hostLogQueryEventNeighborhood(corpusId, {
      targetSeq: seq,
      before: 50,
      after: 50,
      filter,
      sortByTime: true,
    });
    if (opts?.isCurrent && !opts.isCurrent()) return "missing";
    if (nb.status === "found") {
      const laneId = opts?.laneId ?? "lane-0";
      applyNeighborhoodToLane(nb, laneId);
      setFocusLaneId(laneId);
      setLaneScrollSeq((m) => ({ ...m, [laneId]: seq }));
      setMergedScrollSeq(seq);
      if (opts?.focusRow) {
        setBookmarkFocusTarget({ laneId, seq });
      }
      if (nb.target && opts?.selectTarget !== false) {
        showDetail(nb.target);
        setSelected(new Set([seq]));
      }
    }
    return nb.status;
  };

  // Keep latest seek without re-binding the exact-nav effect (which must not
  // re-take on every filter change).
  const seekToSeqRef = useRef(seekToSeq);
  seekToSeqRef.current = seekToSeq;

  const applyExactNavTarget = useCallback(
    async (target: LogExplorerNavTargetDto) => {
      const kind = target.kind;
      const id = target.id;
      const safe = governedIdToSafeInteger(id);
      if (safe == null) {
        setStatus(
          `Cannot reveal ${kind} ${id} in this window: identity is outside the safe integer range and was not widened.`,
        );
        setError(
          `Log citation ${kind} id ${id} cannot be focused here without silent integer loss. Open via a host path that keeps string ids, or use an id ≤ ${Number.MAX_SAFE_INTEGER}.`,
        );
        return;
      }
      if (kind === "event") {
        setHighlight(new Set([safe]));
        const status = await seekToSeqRef.current(safe, {
          focusRow: true,
          selectTarget: true,
          // Preserve unrelated filters for citation reveal.
          clearFilters: false,
        });
        if (status === "missing") {
          setStatus(`Event ${id} was not found in this corpus.`);
          setError(`Event ${id} was not found in this corpus.`);
        } else if (status === "hidden_by_filter") {
          setStatus(
            `Event ${id} exists but is hidden by the current filters.`,
          );
        } else {
          setStatus(`Revealed log_event:${id}`);
          setError(null);
        }
        return;
      }
      if (kind === "template") {
        setFilters((f) => ({ ...f, templateId: safe }));
        setTemplateDraft(String(safe));
        setHighlight(new Set());
        setStatus(`Opened log_template:${id}`);
        setError(null);
        return;
      }
      setError(`Unsupported log navigation kind: ${String(kind)}`);
    },
    [],
  );

  // Deliver-once exact-nav: take pending when this corpus window mounts, and
  // listen for live stages while focused. Corpus change re-takes for the new id.
  useEffect(() => {
    let cancelled = false;
    let stopListen: (() => void) | undefined;

    const deliver = async () => {
      try {
        const pending = await hostTakeLogExplorerNavTarget(corpusId);
        if (cancelled || !pending) return;
        await applyExactNavTarget(pending);
      } catch (err) {
        if (!cancelled) {
          setError(
            `Exact navigation failed: ${
              err instanceof Error ? err.message : String(err)
            }`,
          );
        }
      }
    };

    void deliver();

    void (async () => {
      try {
        stopListen = await subscribeLogExplorerNavTargets(() => {
          // Deliver only via take() so a cleared/replayed target never applies.
          void (async () => {
            try {
              const pending = await hostTakeLogExplorerNavTarget(corpusId);
              if (cancelled || !pending) return;
              await applyExactNavTarget(pending);
            } catch (err) {
              if (!cancelled) {
                setError(
                  `Exact navigation failed: ${
                    err instanceof Error ? err.message : String(err)
                  }`,
                );
              }
            }
          })();
        });
      } catch {
        // Browser preview / unit tests have no Tauri event bus.
      }
    })();

    return () => {
      cancelled = true;
      stopListen?.();
    };
  }, [applyExactNavTarget, corpusId]);

  const visibleLaneForSource = (source: string | null | undefined) => {
    const visibleLanes = lanes.slice(0, laneCount);
    if (!source) return null;
    return (
      visibleLanes.find((lane) => {
        const sourceFilter = effectiveLaneSources(lane, filters);
        if (sourceFilter?.length === 0) return false;
        return sourceFilter == null || sourceFilter.includes(source);
      }) ?? null
    );
  };

  const visibleLaneWithResidentSeq = (seq: number) =>
    lanes
      .slice(0, laneCount)
      .find((lane) => (laneEvents[lane.id] ?? []).some((e) => e.seq === seq)) ??
    null;

  const focusFindMatch = async (
    match: {
      seq: number;
      source?: string | null;
    },
    isCurrent: () => boolean,
  ): Promise<
    "focused" | "outside_visible_lanes" | "hidden_by_filter" | "missing"
  > => {
    if (!isCurrent()) return "missing";
    const targetLane =
      visibleLaneForSource(match.source) ??
      visibleLaneWithResidentSeq(match.seq);
    if (!targetLane) {
      return "outside_visible_lanes";
    }
    const residentTarget = (laneEvents[targetLane.id] ?? []).find(
      (e) => e.seq === match.seq,
    );
    if (residentTarget) {
      if (!isCurrent()) return "missing";
      setFocusLaneId(targetLane.id);
      setLaneScrollSeq((m) => ({ ...m, [targetLane.id]: match.seq }));
      setMergedScrollSeq(match.seq);
      return "focused";
    }
    const status = await seekToSeq(match.seq, {
      laneId: targetLane.id,
      sources: targetLane.sources,
      isCurrent,
    });
    return status === "found" ? "focused" : status;
  };

  /**
   * Find: highlight matches in full investigation context (#523).
   * Does NOT replace the resident table with only hits.
   * Uses direct neighborhood seek for non-resident matches (no 40-page scan).
   */
  const clearFindResults = (message?: string) => {
    findRequestRef.current += 1;
    const backendRequestId = activeFindRequestRef.current;
    activeFindRequestRef.current = null;
    if (backendRequestId) void hostCancelLogSearch(backendRequestId);
    findActiveRef.current = false;
    setFindSearching(false);
    setFindLocating(false);
    setFindCancelling(false);
    setFindActiveQuery(null);
    setFindMatches([]);
    setFindMatchSources({});
    setFindMatchRefs({});
    setFindExcerpts({});
    setFindIndex(0);
    setFindTotal(0);
    setFindTotalExact(false);
    setFindBase(0);
    setFindNextCursor(null);
    setFindPageStart(null);
    setFindHistory([]);
    setFindPartial(false);
    setHighlight(new Set());
    if (message) setStatus(message);
  };

  const requestFindPage = async (
    start: FindCursor | null,
    base: number,
    history: FindPageHistory[],
    target: "first" | "last",
    scopedFilters: ExplorerFilters,
    definition?: {
      query: string;
      matchMode: SearchMatchMode;
      caseSensitive: boolean;
      semantic: boolean;
    },
  ) => {
    if (suppressionLoadState !== "ready") {
      setError(
        "Find is unavailable until the durable noise policy has loaded",
      );
      return;
    }
    const q = (definition?.query ?? findDraft).trim();
    const matchMode = definition?.matchMode ?? findMatchMode;
    const caseSensitive = definition?.caseSensitive ?? findCaseSensitive;
    const semantic = definition?.semantic ?? findUseSemantic;
    if (!q) {
      clearFindResults("Find cleared");
      return;
    }
    const previousBackendRequestId = activeFindRequestRef.current;
    if (previousBackendRequestId) {
      void hostCancelLogSearch(previousBackendRequestId);
    }
    const requestId = ++findRequestRef.current;
    const backendRequestId = createLogSearchRequestId();
    activeFindRequestRef.current = backendRequestId;
    findActiveRef.current = true;
    setFindActiveQuery(q);
    setFindSearching(true);
    setFindLocating(false);
    setFindCancelling(false);
    setError(null);
    try {
      const result = await hostLogSearchEventsAdvanced(corpusId, {
        requestId: backendRequestId,
        query: q,
        semantic: semantic && matchMode === "literal",
        matchMode,
        caseSensitive,
        // Only one bounded result page is retained in the webview.
        k: FIND_PAGE_SIZE,
        // Compose Find with every active Filter predicate, including keyword.
        filter: queryWithNoise(scopedFilters, {
          afterSeq: start?.seq ?? null,
          afterTs: start?.ts ?? null,
          beforeSeq: null,
          beforeTs: null,
        }),
      });
      if (requestId !== findRequestRef.current) return;
      if (activeFindRequestRef.current === backendRequestId) {
        activeFindRequestRef.current = null;
      }
      setFindSearching(false);
      setFindCancelling(false);
      if (findNavigationCancelledRef.current === requestId) {
        setStatus("Find result ignored after cancellation request · previous visible results preserved");
        return;
      }
      if (result.cancelled) {
        setStatus("Find cancelled · previous visible results preserved");
        return;
      }
      const hits = result.hits;
      const seqs = hits.map((h) => h.event.seq);
      setFindMatchSources(
        Object.fromEntries(
          hits.map((hit) => [hit.event.seq, hit.event.source]),
        ),
      );
      setFindMatchRefs(
        Object.fromEntries(
          hits.map((hit) => [
            hit.event.seq,
            investigationEventRef(corpusId, hit.event),
          ]),
        ),
      );
      setFindExcerpts(
        Object.fromEntries(
          hits
            .filter((hit) => hit.excerpt)
            .map((hit) => [hit.event.seq, hit.excerpt!]),
        ),
      );
      const index = target === "last" ? Math.max(0, seqs.length - 1) : 0;
      setFindMatches(seqs);
      setFindTotal(result.totalMatched ?? base + seqs.length);
      setFindTotalExact(result.totalMatched != null);
      setFindBase(base);
      setFindIndex(index);
      setFindPartial(result.partial);
      setFindPageStart(start);
      setFindHistory(history);
      setFindNextCursor(
        result.nextCursor != null && result.nextTs != null
          ? { seq: result.nextCursor, ts: result.nextTs }
          : null,
      );
      setHighlight(new Set(seqs));
      let findContextStatus: Awaited<ReturnType<typeof focusFindMatch>> | null =
        null;
      if (seqs.length > 0) {
        setFindLocating(true);
        setStatus(
          `Find (${matchMode === "regex" ? "regex" : "literal"}): result page ready`,
        );
        findContextStatus = await focusFindMatch(
          hits[index]!.event,
          () => requestId === findRequestRef.current,
        );
        if (requestId !== findRequestRef.current) return;
        setFindLocating(false);
      }
      const modeLabel = matchMode === "regex" ? "regex" : "literal";
      const extra = [
        result.partial && result.nextCursor == null ? "partial/capped" : null,
        result.diagnostic,
      ]
        .filter(Boolean)
        .join(" · ");
      const ordinal = base + index + 1;
      const totalLabel =
        result.totalMatched != null
          ? String(result.totalMatched)
          : result.nextCursor != null
            ? `${base + seqs.length}+`
            : String(base + seqs.length);
      setStatus(
        seqs.length
          ? `Find (${modeLabel}): match ${ordinal} of ${totalLabel} for “${q}”${
              extra ? ` (${extra})` : ""
            } (${
              findContextStatus === "outside_visible_lanes"
                ? "target outside visible lanes; context not broadened"
                : "context preserved"
            }; ${seqs.length} result identities resident)`
          : `Find (${modeLabel}): no matches for “${q}”${
              result.diagnostic ? ` — ${result.diagnostic}` : ""
            }`,
      );
    } catch (e) {
      if (requestId !== findRequestRef.current) return;
      setError(String(e));
    } finally {
      if (requestId === findRequestRef.current) {
        if (activeFindRequestRef.current === backendRequestId) {
          activeFindRequestRef.current = null;
        }
        setFindSearching(false);
        setFindLocating(false);
        setFindCancelling(false);
      }
    }
  };

  const cancelFind = async () => {
    const requestId = activeFindRequestRef.current;
    if (!requestId || findCancelling) return;
    findNavigationCancelledRef.current = findRequestRef.current;
    setFindCancelling(true);
    setStatus("Find cancellation requested");
    try {
      const signalled = await hostCancelLogSearch(requestId);
      if (activeFindRequestRef.current !== requestId) return;
      if (!signalled) {
        setFindCancelling(false);
        setStatus("Find is still running · try Cancel again");
        return;
      }
      findRequestRef.current += 1;
      activeFindRequestRef.current = null;
      setFindSearching(false);
      setFindLocating(false);
      setFindCancelling(false);
      setStatus(
        "Find cancellation requested · previous visible results preserved",
      );
    } catch (cancelError) {
      if (activeFindRequestRef.current !== requestId) return;
      setFindCancelling(false);
      setError(`Unable to cancel Find: ${String(cancelError)}`);
    }
  };

  const runFind = async () => {
    await requestFindPage(null, 0, [], "first", filters);
  };

  findRefreshRef.current = (nextFilters) => {
    if (!findActiveRef.current) return;
    void requestFindPage(null, 0, [], "first", nextFilters);
  };

  useEffect(() => {
    if (suppressNextFindRefreshRef.current) {
      suppressNextFindRefreshRef.current = false;
      return;
    }
    findRefreshRef.current(filters);
  }, [activeSuppressionTemplateIds, filters]);

  const findStep = async (dir: 1 | -1) => {
    if (findMatches.length === 0) {
      if (dir === 1 && findNextCursor) {
        await requestFindPage(
          findNextCursor,
          findBase,
          [...findHistory, { start: findPageStart, base: findBase }],
          "first",
          filters,
        );
      } else if (dir === -1) {
        const previous = findHistory.at(-1);
        if (previous) {
          await requestFindPage(
            previous.start,
            previous.base,
            findHistory.slice(0, -1),
            "last",
            filters,
          );
        }
      }
      return;
    }
    if (dir === 1 && findIndex === findMatches.length - 1) {
      if (!findNextCursor) {
        setStatus("Find: end of results");
        return;
      }
      await requestFindPage(
        findNextCursor,
        findBase + findMatches.length,
        [...findHistory, { start: findPageStart, base: findBase }],
        "first",
        filters,
      );
      return;
    }
    if (dir === -1 && findIndex === 0) {
      const previous = findHistory.at(-1);
      if (!previous) {
        setStatus("Find: beginning of results");
        return;
      }
      await requestFindPage(
        previous.start,
        previous.base,
        findHistory.slice(0, -1),
        "last",
        filters,
      );
      return;
    }
    const next = findIndex + dir;
    const requestId = ++findRequestRef.current;
    setFindIndex(next);
    const seq = findMatches[next]!;
    setFindLocating(true);
    setStatus(`Find: match ${findBase + next + 1} requested`);
    try {
      const findContextStatus = await focusFindMatch(
        {
          seq,
          source: findMatchSources[seq],
        },
        () => requestId === findRequestRef.current,
      );
      if (requestId !== findRequestRef.current) return;
      setStatus(
        `Find: match ${findBase + next + 1} of ${
          findTotalExact
            ? findTotal
            : `${Math.max(findTotal, findBase + findMatches.length)}+`
        }${
          findContextStatus === "outside_visible_lanes"
            ? " · target outside visible lanes; context not broadened"
            : ""
        }`,
      );
    } catch (stepError) {
      if (requestId !== findRequestRef.current) return;
      setError(String(stepError));
    } finally {
      if (requestId === findRequestRef.current) {
        setFindLocating(false);
      }
    }
  };

  /** Filter: reduce visible events by keyword ∩ facets (#523). */
  const applyFilterKeyword = () => {
    const kw = filterDraft.trim() || null;
    setFilters((f) => ({ ...f, keyword: kw }));
    setStatus(
      kw
        ? `Filter: keyword “${kw}” (intersects levels/sources/time)`
        : "Filter: keyword cleared",
    );
  };

  const applyStructuredFilters = () => {
    try {
      const templateId = parseWholeNumber(templateDraft, "Template ID");
      const seqFrom = parseWholeNumber(seqFromDraft, "Sequence start");
      const seqTo = parseWholeNumber(seqToDraft, "Sequence end");
      const timeFrom = parseUtcSeconds(timeFromDraft, "UTC start");
      const timeTo = parseUtcSeconds(timeToDraft, "UTC end");
      if (seqFrom != null && seqTo != null && seqFrom > seqTo) {
        throw new Error("Sequence start must be less than or equal to end");
      }
      if (timeFrom != null && timeTo != null && timeFrom >= timeTo) {
        throw new Error("UTC start must be earlier than the exclusive end");
      }
      if (
        (timeFrom != null || timeTo != null) &&
        (facets?.timeQuality ?? timeQuality) !== "wall"
      ) {
        throw new Error(
          "Exact UTC filtering requires wall-clock data; use sequence range for mixed or order-only logs",
        );
      }
      const traceId = traceDraft.trim() || null;
      setFilters((current) => ({
        ...current,
        templateId,
        traceId,
        timeFrom,
        timeTo,
        seqFrom,
        seqTo,
      }));
      setStatus(
        templateId == null &&
          traceId == null &&
          timeFrom == null &&
          timeTo == null &&
          seqFrom == null &&
          seqTo == null
          ? "Structured filters cleared"
          : "Structured filters applied (AND with Find, Filter, and facets)",
      );
    } catch (applyError) {
      setStatus(`Structured filters not applied: ${String(applyError)}`);
    }
  };

  const clearAllFilters = () => {
    setFilterDraft("");
    setFilters(emptyFilters());
    setStatus("All event filters cleared");
  };

  const onRowClick = (e: ExplorerEventDto, multi: boolean) => {
    showDetail(e);
    setSelected((prev) => {
      const next = new Set(multi ? prev : []);
      if (next.has(e.seq)) next.delete(e.seq);
      else next.add(e.seq);
      return next;
    });
    if (!merged && linkMode !== "independent" && laneCount > 1) {
      const packed = lanes.slice(0, laneCount).map((l) => ({
        id: l.id,
        events: (laneEvents[l.id] ?? []).map((x): LaneEventRef => ({
          seq: x.seq,
          ts: x.ts,
        })),
      }));
      const scrub = scrubLinked(e.ts, packed, timeQuality);
      if (scrub.linked) {
        const scrollMap: Record<string, number | null> = {};
        const hl = new Set<number>();
        for (const p of scrub.peerPositions) {
          scrollMap[p.laneId] = p.seq;
          if (p.seq != null) hl.add(p.seq);
        }
        if (linkMode === "follow_cursor") {
          setLaneScrollSeq(scrollMap);
        }
        setHighlight(hl);
        setStatus(
          linkMode === "align_time"
            ? `Aligned wall-clock row ts=${e.ts} · empty cells are explicit missing evidence`
            : `Follow cursor ts=${e.ts} · ${scrub.peerPositions
                .map((p) => `${p.laneId}→${p.seq ?? "—"}`)
                .join(" · ")}`,
        );
      } else if (scrub.refuseReason) {
        setStatus(scrub.refuseReason);
      }
    }
  };

  const selectedEvidenceRefs = (): {
    seqs: number[];
    eventRefs: LogBookmarkEventRefDto[];
  } | null => {
    const seqs = [...selected].sort((a, b) => a - b);
    if (seqs.length === 0 && detail) seqs.push(detail.seq);
    if (seqs.length === 0) {
      return null;
    }
    const residentBySeq = new Map(
      Object.values(laneEvents)
        .flat()
        .map((event) => [event.seq, event] as const),
    );
    const selectedEvents = seqs.map((seq) => residentBySeq.get(seq));
    if (selectedEvents.some((event) => !event)) {
      return null;
    }
    const eventRefs: LogBookmarkEventRefDto[] = selectedEvents.map((event) => ({
      corpusId,
      seq: event!.seq,
      source: event!.source,
      timestampHint: event!.ts,
      timeQualityHint: event!.timeQuality,
    }));
    return { seqs, eventRefs };
  };

  const captureCurrentInvestigationView =
    (): InvestigationViewRecipeDto | null => {
      const refsBySeq = new Map<number, LogBookmarkEventRefDto>();
      for (const event of Object.values(laneEvents).flat()) {
        refsBySeq.set(event.seq, investigationEventRef(corpusId, event));
      }
      for (const eventRef of Object.values(findMatchRefs)) {
        refsBySeq.set(eventRef.seq, eventRef);
      }
      for (const eventRef of [
        ...(investigation?.document.evidence ?? []).flatMap(
          (item) => item.eventRefs,
        ),
        ...bookmarks.flatMap((item) => item.eventRefs ?? []),
      ]) {
        refsBySeq.set(eventRef.seq, eventRef);
      }
      const exactRefs = (seqs: Iterable<number>) => {
        const ordered = [...seqs].sort((a, b) => a - b);
        const refs = ordered.flatMap((seq) => {
          const eventRef = refsBySeq.get(seq);
          return eventRef ? [{ ...eventRef }] : [];
        });
        return refs.length === ordered.length ? refs : null;
      };
      const selectionRefs = exactRefs(selected);
      const highlightRefs = exactRefs(highlight);
      if (!selectionRefs || !highlightRefs) return null;
      const focusedEvent = detail
        ? investigationEventRef(corpusId, detail)
        : null;
      return captureInvestigationView({
        filters,
        lanes,
        visibleLaneCount: laneCount,
        linkMode,
        focusedLaneId: focusLaneId,
        focusedEvent,
        selection: selectionRefs,
        highlights: highlightRefs,
        find: findActiveQuery
          ? {
              query: findActiveQuery,
              matchMode: findMatchMode,
              caseSensitive: findCaseSensitive,
              semantic: findUseSemantic,
            }
          : null,
        viewportAnchors: laneViewportAnchors,
      });
    };

  const openDiagnostics = async () => {
    if (!summary) return;
    let environment: LogDiagnosticEnvironment = {
      appVersion: "unknown",
      channel: "unknown",
      gitSha: null,
      os: portableDiagnosticOsHint(),
    };
    try {
      environment = diagnosticEnvironmentFromBranding(await hostGetBranding());
    } catch {
      /* Keep an honest unknown identity if host branding is unavailable. */
    }
    // #819 — the suppression section of a diagnostic must be authored by the
    // trusted host against the corpus that is actually open. A failed read
    // omits the section entirely rather than substituting renderer state.
    let suppressionPolicy: LogDiagnosticSuppressionPolicyInput | null = null;
    try {
      suppressionPolicy = await hostLogSuppressionDiagnosticSnapshot(corpusId);
    } catch {
      /* Omit the section rather than export unverified policy evidence. */
    }
    setDiagnostic({
      environment,
      suppressionPolicy,
      activeView: {
        breakpoint,
        density,
        rowMode: lineMode,
        metadataPresentation,
        fieldEmphasis,
        timeQuality,
        linkMode,
        visibleLaneCount: laneCount,
        laneSourceCounts: lanes
          .slice(0, laneCount)
          .map((lane) => lane.sources.length),
        filters: {
          levelCount: filters.levels.length,
          sourceCount: filters.sources.length,
          serviceCount: filters.services.length,
          hostCount: filters.hosts.length,
          keywordPresent: Boolean(filters.keyword),
          tracePresent: Boolean(filters.traceId),
          timeFrom: filters.timeFrom,
          timeTo: filters.timeTo,
          seqFrom: filters.seqFrom,
          seqTo: filters.seqTo,
          templateId: filters.templateId,
        },
        find: {
          active: Boolean(findActiveQuery),
          matchMode: findMatchMode,
          caseSensitive: findCaseSensitive,
          semantic: findUseSemantic,
          residentMatches: findMatches.length,
        },
        selectedSeqs: [...selected],
        highlightedSeqs: [...highlight],
        focusedSeq: detail?.seq ?? null,
        viewportAnchors: Object.entries(laneViewportAnchors).map(
          ([laneId, eventRef]) => ({ laneId, seq: eventRef.seq }),
        ),
        filtersCollapsed,
        investigationCollapsed: chatCollapsed,
        uiState: {
          category: error
            ? "error"
            : busy || findBusy
              ? "busy"
              : status === "Ready"
                ? "ready"
                : "active",
          busy: busy || findBusy,
          hasError: Boolean(error),
        },
      },
    });
  };

  const closeDiagnostics = () => {
    setDiagnostic(null);
    queueMicrotask(() => diagnosticTriggerRef.current?.focus());
  };

  const bookmarkSelection = async () => {
    const selection = selectedEvidenceRefs();
    if (!selection) {
      setStatus(
        selected.size === 0 && !detail
          ? "Select a row (or focus detail) then press B to bookmark"
          : "Selection changed before it could be bookmarked — reselect the evidence",
      );
      return;
    }
    const { seqs, eventRefs } = selection;
    const from = seqs[0]!;
    const to = seqs[seqs.length - 1]!;
    const contiguous = seqs.every(
      (seq, index) => index === 0 || seq === seqs[index - 1]! + 1,
    );
    const oneSource =
      new Set(eventRefs.map((event) => event.source)).size === 1;
    const exactKey = (refs: typeof eventRefs) =>
      refs
        .map(
          (event) =>
            `${event.corpusId}\u0000${event.seq}\u0000${event.source}\u0000${event.timestampHint}\u0000${event.timeQualityHint}`,
        )
        .sort()
        .join("\u0001");
    const selectedKey = exactKey(eventRefs);
    const existing = bookmarks.find((bookmark) => {
      if (bookmark.eventRefs?.length) {
        return exactKey(bookmark.eventRefs) === selectedKey;
      }
      return (
        contiguous &&
        oneSource &&
        bookmark.seqFrom === from &&
        bookmark.seqTo === to
      );
    });
    if (existing) {
      setStatus(`Already bookmarked: ${existing.label}`);
      return;
    }
    const bookmarkLifecycle = bookmarkLifecycleRef.current;
    try {
      const bm = await hostLogAddBookmark(corpusId, {
        seqFrom: from,
        seqTo: to,
        eventRefs,
        label:
          from === to
            ? `seq ${from}`
            : contiguous
              ? `seq ${from}–${to}`
              : `${seqs.length} selected events`,
      });
      if (bookmarkLifecycle !== bookmarkLifecycleRef.current) return;
      bookmarkMutationOverlayRef.current.deleted.delete(bm.id);
      bookmarkMutationOverlayRef.current.added.set(bm.id, bm);
      setBookmarks((current) =>
        current.some((bookmark) => bookmark.id === bm.id)
          ? current
          : [...current, bm],
      );
      setStatus(
        bookmarks.some((bookmark) => bookmark.id === bm.id)
          ? `Already bookmarked: ${bm.label}`
          : `Bookmarked ${bm.label}`,
      );
    } catch (e) {
      setError(String(e));
    }
  };

  const openSaveEvidence = () => {
    const selection = selectedEvidenceRefs();
    if (!selection) {
      setStatus(
        selected.size === 0 && !detail
          ? "Select one or more visible rows before saving evidence"
          : "Selection changed before it could be saved — reselect the evidence",
      );
      return;
    }
    setInvestigationError(null);
    setSaveEvidenceOpen(true);
  };

  const saveSelectedEvidence = async (title: string) => {
    const selection = selectedEvidenceRefs();
    if (!selection) {
      setSaveEvidenceOpen(false);
      return;
    }
    const priorEvidenceCount = investigation?.document.evidence.length ?? 0;
    // A slower metadata request must not replace the revision returned here.
    investigationMetadataStartedRef.current = true;
    investigationLoadRequestRef.current += 1;
    setInvestigationBusy(true);
    setInvestigationError(null);
    try {
      const updated = await hostLogAddInvestigationEvidence(corpusId, {
        investigationId: investigation?.document.id ?? null,
        expectedRevision: investigation?.document.revision ?? null,
        title,
        eventRefs: selection.eventRefs,
        noiseLens: currentNoiseLens(lensSuspended),
      });
      setInvestigation(updated);
      setInvestigationLoadState("ready");
      setEvidencePreview(null);
      setSaveEvidenceOpen(false);
      setInvestigationMode("investigation");
      setChatCollapsed(false);
      if (breakpoint === "narrow") {
        setNarrowFiltersOpen(false);
        setNarrowChatOpen(true);
      }
      const nextEvidenceCount = updated.document.evidence.length;
      setStatus(
        nextEvidenceCount === priorEvidenceCount
          ? "That exact evidence set is already saved"
          : `Saved ${selection.eventRefs.length} exact event ${
              selection.eventRefs.length === 1 ? "identity" : "identities"
            } to Investigation`,
      );
    } catch (saveError) {
      const message = String(saveError);
      setInvestigationError(message);
      if (message.toLowerCase().includes("stale investigation revision")) {
        try {
          setInvestigation(await hostLogLoadActiveInvestigation(corpusId, currentNoiseLens(lensSuspended)));
        } catch {
          // Keep the original optimistic-concurrency error visible.
        }
      }
    } finally {
      setInvestigationBusy(false);
    }
  };

  const dismissInvestigationAddMenu = useCallback(
    () => setInvestigationAddMenuOpen(false),
    [],
  );

  const openCreateInvestigationItem = (type: "finding" | "note") => {
    const selection = selectedEvidenceRefs();
    if (!selection) {
      setInvestigationAddMenuOpen(false);
      setStatus(
        selected.size === 0 && !detail
          ? "Select one or more visible rows before adding investigation material"
          : "Selection changed before it could be cited — reselect the evidence",
      );
      return;
    }
    setInvestigationError(null);
    setInvestigationAddMenuOpen(false);
    setCreateInvestigationItem(type);
  };

  const saveInvestigationItem = async (draft: InvestigationItemDraft) => {
    const selection = selectedEvidenceRefs();
    if (!selection) {
      setCreateInvestigationItem(null);
      return;
    }
    const viewRecipe =
      draft.type === "finding" ? captureCurrentInvestigationView() : null;
    if (draft.type === "finding" && !viewRecipe) {
      setInvestigationError(
        "This view includes an identity that is no longer authoritative. Rerun Find or reselect the visible evidence before saving the finding.",
      );
      return;
    }
    const priorFindingCount = investigation?.document.findings?.length ?? 0;
    const priorNoteCount = investigation?.document.notes?.length ?? 0;
    investigationMetadataStartedRef.current = true;
    investigationLoadRequestRef.current += 1;
    setInvestigationBusy(true);
    setInvestigationError(null);
    try {
      const common = {
        investigationId: investigation?.document.id ?? null,
        expectedRevision: investigation?.document.revision ?? null,
        title: draft.title,
        eventRefs: selection.eventRefs,
      };
      const updated =
        draft.type === "finding"
          ? await hostLogAddInvestigationFinding(corpusId, {
              ...common,
              kind: draft.kind,
              whyItMatters: draft.body,
              viewRecipe,
              noiseLens: currentNoiseLens(lensSuspended),
            })
          : await hostLogAddInvestigationNote(corpusId, {
              ...common,
              body: draft.body,
              noiseLens: currentNoiseLens(lensSuspended),
            });
      setInvestigation(updated);
      setInvestigationLoadState("ready");
      setEvidencePreview(null);
      setCreateInvestigationItem(null);
      setInvestigationMode("investigation");
      setChatCollapsed(false);
      if (breakpoint === "narrow") {
        setNarrowFiltersOpen(false);
        setNarrowChatOpen(true);
      }
      const wasDuplicate =
        draft.type === "finding"
          ? (updated.document.findings?.length ?? 0) === priorFindingCount
          : (updated.document.notes?.length ?? 0) === priorNoteCount;
      setStatus(
        wasDuplicate
          ? `That exact ${draft.type} is already saved`
          : `Saved human-authored ${draft.type} with ${selection.eventRefs.length} exact evidence ${
              selection.eventRefs.length === 1 ? "citation" : "citations"
            }`,
      );
    } catch (saveError) {
      const message = String(saveError);
      setInvestigationError(message);
      if (message.toLowerCase().includes("stale investigation revision")) {
        try {
          setInvestigation(await hostLogLoadActiveInvestigation(corpusId, currentNoiseLens(lensSuspended)));
        } catch {
          // Keep the original optimistic-concurrency error visible.
        }
      }
    } finally {
      setInvestigationBusy(false);
    }
  };

  const openEditFinding = (
    item: FindingItemView,
    trigger: HTMLButtonElement,
  ) => {
    investigationEditTriggerRef.current = trigger;
    setInvestigationError(null);
    setEditInvestigationItem({ type: "finding", item });
  };

  const openEditNote = (item: NoteItemView, trigger: HTMLButtonElement) => {
    investigationEditTriggerRef.current = trigger;
    setInvestigationError(null);
    setEditInvestigationItem({ type: "note", item });
  };

  const saveEditedInvestigationItem = async (draft: InvestigationItemDraft) => {
    if (!investigation || !editInvestigationItem) return;
    investigationMetadataStartedRef.current = true;
    investigationLoadRequestRef.current += 1;
    setInvestigationBusy(true);
    setInvestigationError(null);
    try {
      const updated =
        draft.type === "finding" && editInvestigationItem.type === "finding"
          ? await hostLogEditInvestigationFinding(corpusId, {
              investigationId: investigation.document.id,
              expectedRevision: investigation.document.revision,
              findingId: editInvestigationItem.item.id,
              kind: draft.kind,
              lifecycle: draft.lifecycle,
              title: draft.title,
              whyItMatters: draft.body,
              noiseLens: currentNoiseLens(lensSuspended),
            })
          : draft.type === "note" && editInvestigationItem.type === "note"
            ? await hostLogEditInvestigationNote(corpusId, {
                investigationId: investigation.document.id,
                expectedRevision: investigation.document.revision,
                noteId: editInvestigationItem.item.id,
                title: draft.title,
                body: draft.body,
                evidenceIds: editInvestigationItem.item.evidenceIds,
                findingIds: editInvestigationItem.item.findingIds,
                noiseLens: currentNoiseLens(lensSuspended),
              })
            : null;
      if (!updated) {
        throw new Error("Investigation editor type changed unexpectedly");
      }
      setInvestigation(updated);
      setInvestigationLoadState("ready");
      setEditInvestigationItem(null);
      setStatus(`Updated ${draft.type}`);
    } catch (saveError) {
      const message = String(saveError);
      setInvestigationError(message);
      if (message.toLowerCase().includes("stale investigation revision")) {
        try {
          setInvestigation(await hostLogLoadActiveInvestigation(corpusId, currentNoiseLens(lensSuspended)));
        } catch {
          // Keep the original optimistic-concurrency error visible.
        }
      }
    } finally {
      setInvestigationBusy(false);
    }
  };

  const askAboutSelection = () => {
    const selection = selectedEvidenceRefs();
    if (!selection) {
      setStatus(
        selected.size === 0 && !detail
          ? "Select one or more visible rows before asking about them"
          : "Selection changed before it could be investigated — reselect the evidence",
      );
      return;
    }
    const promptRefs = selection.eventRefs.slice(0, 32);
    const identities = promptRefs
      .map((eventRef) => `seq ${eventRef.seq} (${eventRef.source})`)
      .join(", ");
    const boundedNotice =
      promptRefs.length < selection.eventRefs.length
        ? ` This prompt names the first ${promptRefs.length} of ${selection.eventRefs.length} selected identities to keep context bounded; ask me to narrow the selection before claiming anything about the remainder.`
        : "";
    chatDraftRequestIdRef.current += 1;
    setChatDraftRequest({
      id: chatDraftRequestIdRef.current,
      text:
        `Investigate these selected log event identities: ${identities}. ` +
        "Retrieve the authoritative events with governed log tools, explain the strongest supported relationship or anomaly, and cite exact seq, source, and timestamp evidence. Do not infer beyond retrieved evidence." +
        boundedNotice,
    });
    setInvestigationMode("chat");
    setChatCollapsed(false);
    if (breakpoint === "narrow") {
      setNarrowFiltersOpen(false);
      setNarrowChatOpen(true);
    }
    setStatus(
      `Prepared a governed chat question for ${selection.eventRefs.length} selected ${
        selection.eventRefs.length === 1 ? "event" : "events"
      }`,
    );
  };

  const onKeyDown = (ev: ReactKeyboardEvent) => {
    if (
      ev.key === "Escape" &&
      !ev.defaultPrevented &&
      breakpoint === "narrow"
    ) {
      if (narrowFiltersOpen) {
        ev.preventDefault();
        setNarrowFiltersOpen(false);
        queueMicrotask(() => narrowFiltersToggleRef.current?.focus());
        return;
      }
      if (narrowChatOpen) {
        ev.preventDefault();
        setNarrowChatOpen(false);
        queueMicrotask(() => narrowChatToggleRef.current?.focus());
        return;
      }
    }
    if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === "f") {
      ev.preventDefault();
      setNarrowFiltersOpen(true);
      setNarrowChatOpen(false);
      findInputRef.current?.focus();
      return;
    }
    if (ev.key === "b" || ev.key === "B") {
      if (
        (ev.target as HTMLElement)?.tagName === "INPUT" ||
        (ev.target as HTMLElement)?.tagName === "TEXTAREA"
      ) {
        return;
      }
      ev.preventDefault();
      void bookmarkSelection();
    }
  };

  /** #533: drop selection/detail that is no longer in any resident lane. */
  useEffect(() => {
    const resident = new Set(
      Object.values(laneEvents)
        .flat()
        .map((e) => e.seq),
    );
    setSelected((prev) => {
      if (prev.size === 0) return prev;
      const next = new Set([...prev].filter((s) => resident.has(s)));
      if (next.size === prev.size) return prev;
      if (next.size === 0) {
        if (suppressSelectionClearStatusRef.current) {
          suppressSelectionClearStatusRef.current = false;
        } else {
          setStatus(
            "Selection cleared — event no longer visible under filters/lanes",
          );
        }
      } else if (!suppressSelectionClearStatusRef.current) {
        // A partial prune used to be silent, so Save evidence / Create finding
        // could persist fewer events than the person selected: by then
        // selectedEvidenceRefs() sees only residents and its all-or-nothing
        // guard never fires. Report the exact loss (#656).
        // Cause-neutral on purpose: this effect only observes that a seq left
        // `laneEvents`. It cannot distinguish a filter/lane change from the
        // resident window sliding during ordinary paging, and in the paging
        // case the events still match the filters — so naming a cause would be
        // wrong exactly where the loss is most surprising.
        setStatus(
          `Selection reduced to ${next.size} of ${prev.size} events — ` +
            "the others are no longer loaded in the current view",
        );
      }
      return next;
    });
    if (detail && !resident.has(detail.seq)) clearDetail();
  }, [clearDetail, detail, laneEvents]);

  /** #531: activate bookmark — direct neighborhood seek (no multi-page scan). */
  const activateBookmark = async (
    b: LogBookmarkDto,
    allowSuppressed = false,
  ) => {
    if (b.evidenceStatus === "missing" || b.evidenceStatus === "stale") {
      setBookmarkRevealState("missing");
      setStatus(
        b.evidenceStatus === "missing"
          ? `Bookmark evidence is missing from this corpus: ${b.label}`
          : `Bookmark evidence identity no longer matches this corpus: ${b.label}`,
      );
      return;
    }
    const exactRefs = b.eventRefs ?? [];
    const targetRef = exactRefs[0];
    const seq = targetRef?.seq ?? b.seqFrom;
    const viewBeforeBookmarkActivation = captureCurrentInvestigationView();
    setHighlight(
      new Set(
        exactRefs.length > 0
          ? exactRefs.map((eventRef) => eventRef.seq)
          : Array.from(
              { length: Math.max(1, b.seqTo - b.seqFrom + 1) },
              (_, i) => b.seqFrom + i,
            ),
      ),
    );

    setBusy(true);
    setError(null);
    try {
      if (allowSuppressed) {
        if (!revealRestore) {
          const priorView =
            suppressedBookmarkOffer?.bookmark.id === b.id
              ? suppressedBookmarkOffer.restoreView
              : viewBeforeBookmarkActivation;
          if (!priorView) {
            setBookmarkRevealState("missing");
            setStatus(
              "The current view cannot be restored exactly. Rerun Find or clear stale highlights before revealing suppressed evidence.",
            );
            return;
          }
          setRevealRestore(priorView);
        }
        setRevealSuppressedEvidence(true);
        setSuppressedBookmarkOffer(null);
      }
      // Resolve the stable target under current global filters. Hidden results
      // still return the target identity so the correct source lane can be
      // selected or temporarily composed.
      const resolved = await hostLogQueryEventNeighborhood(corpusId, {
        targetSeq: seq,
        before: 0,
        after: 0,
        filter: queryWithNoise(filters, undefined, !allowSuppressed),
        sortByTime: true,
      });
      if (!allowSuppressed && activeSuppressionTemplateIds.length > 0) {
        const maybeSuppressed =
          resolved.target &&
          activeSuppressionTemplateIds.includes(resolved.target.templateId)
            ? resolved
            : resolved.status !== "found"
              ? await hostLogQueryEventNeighborhood(corpusId, {
                  targetSeq: seq,
                  before: 0,
                  after: 0,
                  filter: queryWithNoise(emptyFilters(), undefined, false),
                  sortByTime: true,
                })
              : null;
        if (
          maybeSuppressed?.target &&
          activeSuppressionTemplateIds.includes(
            maybeSuppressed.target.templateId,
          )
        ) {
          setSuppressedBookmarkOffer({
            bookmark: b,
            templateId: maybeSuppressed.target.templateId,
            restoreView: viewBeforeBookmarkActivation,
          });
          setBookmarkRevealState("missing");
          setStatus(
            `Bookmark ${b.label} is hidden by an active noise rule for template ${maybeSuppressed.target.templateId}. Reveal it temporarily without changing the rule.`,
          );
          return;
        }
      }
      if (resolved.status === "missing" || !resolved.target) {
        setBookmarkRevealState("missing");
        setStatus(
          `Bookmark target seq ${seq} not found in corpus (source may have changed)`,
        );
        return;
      }
      if (
        targetRef &&
        (resolved.target.source !== targetRef.source ||
          resolved.target.ts !== targetRef.timestampHint ||
          resolved.target.timeQuality !== targetRef.timeQualityHint)
      ) {
        setBookmarkRevealState("missing");
        setStatus(
          `Bookmark evidence identity no longer matches this corpus: ${b.label}`,
        );
        return;
      }

      const visibleLanes = lanes.slice(0, laneCount);
      const matchingLane =
        visibleLanes.find(
          (lane) =>
            lane.sources.length > 0 &&
            lane.sources.includes(resolved.target!.source),
        ) ?? visibleLanes.find((lane) => lane.sources.length === 0);

      if (resolved.status === "found" && matchingLane) {
        const residentTarget = (laneEvents[matchingLane.id] ?? []).find(
          (event) => event.seq === seq,
        );
        if (residentTarget) {
          setFocusLaneId(matchingLane.id);
          setLaneScrollSeq((m) => ({ ...m, [matchingLane.id]: seq }));
          setMergedScrollSeq(seq);
          setBookmarkFocusTarget({ laneId: matchingLane.id, seq });
          showDetail(residentTarget);
          setSelected(new Set([seq]));
          setBookmarkRevealState(allowSuppressed ? "revealed" : "visible");
          setStatus(
            allowSuppressed
              ? `Suppressed bookmark temporarily revealed: ${b.label} — noise rules remain unchanged; restore prior view when done`
              : `Bookmark visible: ${b.label}`,
          );
          return;
        }
        const status = await seekToSeq(seq, {
          laneId: matchingLane.id,
          sources:
            matchingLane.sources.length > 0
              ? matchingLane.sources
              : filters.sources,
          focusRow: true,
          includeSuppression: !allowSuppressed,
        });
        if (status !== "found") {
          throw new Error(
            "Bookmark target changed while it was being revealed",
          );
        }
        setBookmarkRevealState(allowSuppressed ? "revealed" : "visible");
        setStatus(
          allowSuppressed
            ? `Suppressed bookmark temporarily revealed: ${b.label} — noise rules remain unchanged; restore prior view when done`
            : `Bookmark visible under current filters: ${b.label}`,
        );
        return;
      }

      // Hidden by filters or absent from current lane composition: preserve
      // the complete prior view and explicitly create a temporary reveal.
      if (!revealRestore) {
        const priorView = captureCurrentInvestigationView();
        if (!priorView) {
          setBookmarkRevealState("missing");
          setStatus(
            "The current view contains an identity that can no longer be restored exactly. Rerun Find or clear the stale highlight before revealing this bookmark.",
          );
          return;
        }
        setRevealRestore(priorView);
      }
      const openFilters = emptyFilters();
      let revealLanes = lanes;
      let revealLane = matchingLane;
      autoStatusLockRef.current = "bookmark-reveal";
      if (!revealLane) {
        const first = lanes[0] ?? defaultLanes(1)[0]!;
        revealLane = {
          ...first,
          label: `Bookmark · ${resolved.target.source}`,
          sources: [resolved.target.source],
        };
        revealLanes = [revealLane, ...lanes.slice(1)];
        setLanes(revealLanes);
      }
      // Preserve the active Find definition for Restore prior view, but do not
      // let either an in-flight request or the filter-change refresh race this
      // explicit bookmark seek.
      findRequestRef.current += 1;
      const activeFindRequest = activeFindRequestRef.current;
      activeFindRequestRef.current = null;
      if (activeFindRequest) void hostCancelLogSearch(activeFindRequest);
      setFindSearching(false);
      setFindLocating(false);
      setFindCancelling(false);
      suppressNextFindRefreshRef.current = true;
      setFilters(openFilters);
      setFilterDraft("");
      const status = await seekToSeq(seq, {
        clearFilters: true,
        laneId: revealLane.id,
        sources: [resolved.target.source],
        focusRow: true,
        includeSuppression: !allowSuppressed,
      });
      if (status === "found") {
        setBookmarkRevealState("revealed");
        setStatus(
          allowSuppressed
            ? `Suppressed bookmark temporarily revealed: ${b.label} — noise rules remain unchanged; restore prior view when done`
            : `Bookmark temporarily revealed: ${b.label} — filters cleared; restore prior view when done`,
        );
      } else if (status === "missing") {
        setBookmarkRevealState("missing");
        setStatus(
          `Bookmark target seq ${seq} not found in corpus (source may have changed)`,
        );
      } else {
        setBookmarkRevealState("missing");
        setStatus(`Bookmark target still not visible: ${b.label}`);
      }
    } catch (e) {
      setError(String(e));
      setBookmarkRevealState("missing");
    } finally {
      setBusy(false);
    }
  };

  const recipeFilters = (
    recipe: InvestigationViewRecipeDto,
  ): ExplorerFilters => ({
    levels: [...recipe.filters.levels],
    sources: [...recipe.filters.sources],
    services: [...recipe.filters.services],
    hosts: [...recipe.filters.hosts],
    timeFrom: recipe.filters.timeFrom,
    timeTo: recipe.filters.timeTo,
    seqFrom: recipe.filters.seqFrom,
    seqTo: recipe.filters.seqTo,
    templateId: recipe.filters.templateId,
    traceId: recipe.filters.traceId,
    keyword: recipe.filters.keyword,
  });

  const scheduleInvestigationViewApply = (
    recipe: InvestigationViewRecipeDto,
    status: string,
    options?: { consumesRestorePoint?: boolean },
  ) => {
    const nextFilters = recipeFilters(recipe);
    findRequestRef.current += 1;
    findActiveRef.current = false;
    const activeFindRequest = activeFindRequestRef.current;
    activeFindRequestRef.current = null;
    if (activeFindRequest) void hostCancelLogSearch(activeFindRequest);
    setFindSearching(false);
    setFindLocating(false);
    setFindCancelling(false);
    suppressNextFindRefreshRef.current = true;
    setFindActiveQuery(null);
    setFindMatches([]);
    setFindMatchSources({});
    setFindMatchRefs({});
    setFindExcerpts({});
    setFindIndex(0);
    setFindTotal(0);
    setFindTotalExact(false);
    setFindBase(0);
    setFindNextCursor(null);
    setFindPageStart(null);
    setFindHistory([]);
    setFindPartial(false);
    setSelected(new Set());
    setHighlight(new Set());
    clearDetail();
    setFilters(nextFilters);
    setFilterDraft(nextFilters.keyword ?? "");
    setLanes(
      recipe.lanes.map((lane) => ({
        id: lane.id,
        label: lane.label,
        sources: [...lane.sources],
      })),
    );
    setPreferredLaneCount(recipe.visibleLaneCount);
    setLaneCount(Math.min(recipe.visibleLaneCount, maxLaneCount));
    setMergedLayout(false);
    setLinkMode(recipe.linkMode);
    saveLinkMode(corpusId, recipe.linkMode);
    setFocusLaneId(recipe.focusedLaneId);
    setLaneEvents({});
    setLaneTimeStates({});
    setLaneViewportAnchors(
      Object.fromEntries(
        recipe.viewportAnchors.map((anchor) => [
          anchor.laneId,
          { ...anchor.eventRef },
        ]),
      ),
    );
    setFindDraft(recipe.find?.query ?? "");
    setFindMatchMode(recipe.find?.matchMode ?? "literal");
    setFindCaseSensitive(recipe.find?.caseSensitive ?? false);
    setFindUseSemantic(recipe.find?.semantic ?? false);
    setPendingViewApply({
      recipe,
      status,
      consumesRestorePoint: options?.consumesRestorePoint ?? false,
    });
    setStatus(`${status} · positioning…`);
  };

  useEffect(() => {
    if (!pendingViewApply || busy) return;
    const visibleLanes = pendingViewApply.recipe.lanes.slice(
      0,
      Math.min(pendingViewApply.recipe.visibleLaneCount, maxLaneCount),
    );
    if (
      visibleLanes.some((lane) => {
        const state = laneTimeStates[lane.id];
        return (
          !state ||
          (state.status !== "loaded" &&
            state.status !== "empty" &&
            state.status !== "error")
        );
      })
    ) {
      return;
    }
    let cancelled = false;
    const applyPosition = async () => {
      const { recipe, status } = pendingViewApply;
      const nextFilters = recipeFilters(recipe);
      for (const anchor of recipe.viewportAnchors) {
        const lane = visibleLanes.find(
          (candidate) => candidate.id === anchor.laneId,
        );
        if (!lane) continue;
        await seekToSeq(anchor.eventRef.seq, {
          laneId: lane.id,
          sources: lane.sources,
          viewFilters: nextFilters,
          selectTarget: false,
        });
        if (cancelled) return;
      }
      if (recipe.find) {
        await requestFindPage(null, 0, [], "first", nextFilters, {
          query: recipe.find.query,
          matchMode: recipe.find.matchMode,
          caseSensitive: recipe.find.caseSensitive,
          semantic: recipe.find.semantic,
        });
        if (cancelled) return;
      }
      if (recipe.focusedEvent) {
        const lane =
          visibleLanes.find(
            (candidate) => candidate.id === recipe.focusedLaneId,
          ) ?? visibleLanes[0];
        if (lane) {
          await seekToSeq(recipe.focusedEvent.seq, {
            laneId: lane.id,
            sources: lane.sources,
            viewFilters: nextFilters,
            focusRow: true,
          });
          if (cancelled) return;
        }
      }
      const anchorScroll = Object.fromEntries(
        recipe.viewportAnchors.flatMap((anchor) =>
          visibleLanes.some((lane) => lane.id === anchor.laneId)
            ? [[anchor.laneId, anchor.eventRef.seq]]
            : [],
        ),
      );
      setLaneScrollSeq((current) => ({ ...current, ...anchorScroll }));
      if (recipe.focusedEvent && recipe.focusedLaneId) {
        setLaneScrollSeq((current) => ({
          ...current,
          [recipe.focusedLaneId!]: recipe.focusedEvent!.seq,
        }));
      }
      setSelected(new Set(recipe.selection.map((eventRef) => eventRef.seq)));
      setHighlight(new Set(recipe.highlights.map((eventRef) => eventRef.seq)));
      setFocusLaneId(recipe.focusedLaneId);
      if (pendingViewApply.consumesRestorePoint) {
        setRevealRestore(null);
        setBookmarkRevealState("idle");
      }
      setPendingViewApply(null);
      setStatus(status);
    };
    void applyPosition().catch((applyError) => {
      if (cancelled) return;
      setPendingViewApply(null);
      setInvestigationError(
        `Saved view could not be applied: ${String(applyError)}`,
      );
      // The status still read "<status> · positioning…", whose prefix claims the
      // view was applied or restored. Say plainly that it was not, and that the
      // prior view is still one step away (#656).
      setStatus(
        "Saved view could not be positioned · Restore prior view is still available",
      );
    });
    return () => {
      cancelled = true;
    };
    // Positioning helpers intentionally use the state snapshot that scheduled
    // this apply; function identity changes must not restart host navigation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [busy, laneTimeStates, maxLaneCount, pendingViewApply]);

  const restorePriorView = () => {
    if (revealRestore) {
      autoStatusLockRef.current = "bookmark-restore";
      suppressSelectionClearStatusRef.current = true;
      setRevealSuppressedEvidence(false);
      setSuppressedBookmarkOffer(null);
      // The restore point is released by the positioning effect on success, so
      // a host failure mid-restore leaves the one-step return available (#656).
      scheduleInvestigationViewApply(
        revealRestore,
        "Restored prior Explorer view",
        { consumesRestorePoint: true },
      );
    }
  };

  const previewInvestigationFindingView = async (item: FindingItemView) => {
    if (!investigation || !item.viewRecipe) return;
    const current = captureCurrentInvestigationView();
    if (!current) {
      setInvestigationError(
        "The current Explorer view includes an identity that cannot be compared exactly. Rerun Find or clear the stale highlight first.",
      );
      return;
    }
    setInvestigationBusy(true);
    setInvestigationError(null);
    try {
      const preview = await hostLogPreviewInvestigationFindingView(
        corpusId,
        investigation.document.id,
        item.id,
        currentNoiseLens(lensSuspended),
      );
      const policyStatus = preview.policyBinding.status;
      setFindingViewPreview({
        findingId: item.id,
        recipe: preview.recipe,
        changes: describeInvestigationViewDiff(current, preview.recipe),
        missingCount: preview.missingCount,
        staleCount: preview.staleCount,
        policyStatus,
        policyStatusLabel: formatPolicyBindingStatus(policyStatus),
        policyBlocksApply: policyBindingBlocksApply(policyStatus),
      });
      setStatus("Previewed saved Explorer view · current view unchanged");
    } catch (previewError) {
      setInvestigationError(String(previewError));
    } finally {
      setInvestigationBusy(false);
    }
  };

  const recomputeInvestigationFindingView = async (item: FindingItemView) => {
    if (!investigation) return;
    const current = captureCurrentInvestigationView();
    if (!current) {
      setInvestigationError(
        "The current Explorer view cannot be recomputed exactly. Rerun Find or clear the stale highlight first.",
      );
      return;
    }
    const request = ++investigationLoadRequestRef.current;
    investigationMetadataStartedRef.current = true;
    setInvestigationBusy(true);
    setInvestigationError(null);
    try {
      const updated = await hostLogRecomputeInvestigationFindingView(corpusId, {
        investigationId: investigation.document.id,
        expectedRevision: investigation.document.revision,
        findingId: item.id,
        viewRecipe: current,
        noiseLens: currentNoiseLens(lensSuspended),
      });
      if (request !== investigationLoadRequestRef.current) return;
      setInvestigation(updated);
      setInvestigationLoadState("ready");
      setFindingViewPreview(null);
      setStatus("Recomputed saved Explorer view under the current noise policy");
    } catch (recomputeError) {
      if (request !== investigationLoadRequestRef.current) return;
      const message = String(recomputeError);
      setInvestigationError(message);
      if (message.toLowerCase().includes("stale investigation revision")) {
        try {
          setInvestigation(
            await hostLogLoadActiveInvestigation(
              corpusId,
              currentNoiseLens(lensSuspended),
            ),
          );
        } catch {
          // Keep the original concurrency error visible.
        }
      }
    } finally {
      if (request === investigationLoadRequestRef.current) {
        setInvestigationBusy(false);
      }
    }
  };

  const applyInvestigationFindingView = async (
    preview: FindingViewPreviewView,
  ) => {
    if (!investigation) return;
    const priorView = captureCurrentInvestigationView();
    if (!priorView) {
      setInvestigationError(
        "The current Explorer view cannot be restored exactly. Rerun Find or clear the stale highlight before applying this saved view.",
      );
      return;
    }
    setInvestigationBusy(true);
    setInvestigationError(null);
    try {
      // Trusted-host Apply gate — fails closed on missing/stale exact refs.
      const fresh = await hostLogApplyInvestigationFindingView(
        corpusId,
        investigation.document.id,
        preview.findingId,
        currentNoiseLens(lensSuspended),
      );
      const policyStatus = fresh.policyBinding.status;
      if (
        fresh.missingCount > 0 ||
        fresh.staleCount > 0 ||
        policyBindingBlocksApply(policyStatus)
      ) {
        setFindingViewPreview({
          findingId: preview.findingId,
          recipe: fresh.recipe,
          changes: preview.changes,
          missingCount: fresh.missingCount,
          staleCount: fresh.staleCount,
          policyStatus,
          policyStatusLabel: formatPolicyBindingStatus(policyStatus),
          policyBlocksApply: policyBindingBlocksApply(policyStatus),
        });
        setInvestigationError(
          policyBindingBlocksApply(policyStatus)
            ? `${formatPolicyBindingStatus(policyStatus)}. Review or recompute under the current noise policy before applying.`
            : "Apply blocked because the saved view no longer resolves to exact authoritative event identities.",
        );
        return;
      }
      setRevealRestore(priorView);
      setFindingViewPreview(null);
      scheduleInvestigationViewApply(
        fresh.recipe,
        "Applied saved Explorer view · Restore prior view is available",
      );
    } catch (applyError) {
      const message = String(applyError);
      setInvestigationError(message);
      // Refresh non-mutating preview counts so the blocked Apply UI stays honest.
      try {
        const status = await hostLogPreviewInvestigationFindingView(
          corpusId,
          investigation.document.id,
          preview.findingId,
        );
        setFindingViewPreview({
          findingId: preview.findingId,
          recipe: status.recipe,
          changes: preview.changes,
          missingCount: status.missingCount,
          staleCount: status.staleCount,
        });
      } catch {
        /* keep prior preview */
      }
    } finally {
      setInvestigationBusy(false);
    }
  };

  const previewInvestigationEvidence = async (item: EvidenceItemView) => {
    if (!investigation) return;
    setInvestigationBusy(true);
    setInvestigationError(null);
    try {
      const preview = await hostLogPreviewInvestigationEvidence(
        corpusId,
        investigation.document.id,
        item.id,
      );
      const events = preview.references.flatMap((reference) =>
        reference.event ? [reference.event] : [],
      );
      setEvidencePreview({
        evidenceId: item.id,
        events,
        missingCount: preview.references.filter(
          (reference) => reference.status === "missing",
        ).length,
        staleCount: preview.references.filter(
          (reference) => reference.status === "stale",
        ).length,
      });
      setStatus(
        `Previewed ${events.length} authoritative event${
          events.length === 1 ? "" : "s"
        } without changing the Explorer view`,
      );
    } catch (previewError) {
      setInvestigationError(String(previewError));
    } finally {
      setInvestigationBusy(false);
    }
  };

  const revealInvestigationEvidence = async (item: EvidenceItemView) => {
    if (
      !investigation ||
      item.evidenceStatus !== "verified" ||
      item.eventRefs.length === 0
    ) {
      setInvestigationError(
        "Evidence must have fully verified event identities before it can change the Explorer view",
      );
      return;
    }
    setInvestigationBusy(true);
    setInvestigationError(null);
    try {
      // Apply is a fresh trust-boundary check, not a promise based on the
      // status observed when the rail first loaded.
      const current = await hostLogPreviewInvestigationEvidence(
        corpusId,
        investigation.document.id,
        item.id,
      );
      const missingCount = current.references.filter(
        (reference) => reference.status === "missing",
      ).length;
      const staleCount = current.references.filter(
        (reference) => reference.status === "stale",
      ).length;
      if (missingCount > 0 || staleCount > 0) {
        setEvidencePreview({
          evidenceId: item.id,
          events: current.references.flatMap((reference) =>
            reference.event ? [reference.event] : [],
          ),
          missingCount,
          staleCount,
        });
        setInvestigationError(
          "Reveal was blocked because the authoritative evidence changed after the rail loaded",
        );
        setInvestigation(await hostLogLoadActiveInvestigation(corpusId, currentNoiseLens(lensSuspended)));
        return;
      }
      const eventRefs = current.item.eventRefs;
      if (eventRefs.length === 0) {
        throw new Error(
          "Authoritative evidence preview returned no identities",
        );
      }
      const seqs = eventRefs.map((eventRef) => eventRef.seq);
      await activateBookmark({
        id: item.id,
        label: item.title,
        seqFrom: Math.min(...seqs),
        seqTo: Math.max(...seqs),
        eventRefs,
        evidenceStatus: "verified",
        createdAt: item.createdAt,
        updatedAt: item.createdAt,
      });
    } catch (revealError) {
      setInvestigationError(String(revealError));
    } finally {
      setInvestigationBusy(false);
    }
  };

  const applyNav = (action: LogNavAction) => {
    const result = applyLogNav(filters, action, corpusId);
    if (!result.corpusMatch) {
      setStatus("log_nav corpus mismatch — ignored (fail closed)");
      return;
    }
    setFilters(result.filters);
    setHighlight(new Set(result.highlightSeq));
    if (result.focusLane) {
      setFocusLaneId(result.focusLane);
      // Ensure multi-lane view if agent targets a non-default lane.
      if (laneCount < 2 && result.focusLane !== "lane-0") {
        configureLanes(Math.min(4, Math.max(2, lanes.length || 2)));
      }
      setStatus(
        result.label
          ? `Applied nav: ${result.label} · focus ${result.focusLane}`
          : `Applied log_nav · focus ${result.focusLane}`,
      );
    } else {
      setStatus(
        result.label
          ? `Applied nav: ${result.label}`
          : "Applied log_nav filters",
      );
    }
  };

  const agentContext = useMemo(
    () => ({
      corpusId,
      timeQuality,
      // Agent snapshot keeps a boolean "linked" flag; mode name is in brief.
      linkMode: linkMode !== "independent",
      lanes: lanes
        .slice(0, laneCount)
        .map((l) => `${l.label || l.id}:[${l.sources.join(",") || "*"}]`),
      levels: filters.levels,
      sources: filters.sources,
      keyword: filters.keyword,
      selectedCount: selected.size,
      bookmarkCount: bookmarks.length,
      brief: `${viewBrief}; timeLink=${linkMode}`,
      noisePolicyLabel: lensSuspended
        ? "suspended"
        : activeSuppressionTemplateIds.length > 0
          ? "active"
          : "inactive",
      noiseRuleCount: enabledSuppressionTemplateIds.length,
      noiseExcludedEventCount:
        activeSuppressionTemplateIds.length > 0
          ? suppressedEventCount
          : 0,
      noisePolicyHiddenCount: suppressedEventCount,
      noiseExcludedNotAnalyzed: activeSuppressionTemplateIds.length > 0,
      noiseLensSuspended: lensSuspended,
      noiseDisclosure: noiseLensDisclosureText,
    }),
    [
      corpusId,
      timeQuality,
      linkMode,
      lanes,
      laneCount,
      filters.levels,
      filters.sources,
      filters.keyword,
      selected.size,
      bookmarks.length,
      viewBrief,
      lensSuspended,
      activeSuppressionTemplateIds.length,
      enabledSuppressionTemplateIds.length,
      suppressedEventCount,
      noiseLensDisclosureText,
    ],
  );

  const setNoiseLensSuspended = useCallback(
    (suspended: boolean) => {
      invalidateOpenReportPreview();
      writeNoiseLensSuspended(corpusId, suspended);
      setLensSuspended(suspended);
      // loadEvents / facets re-run when activeSuppressionTemplateIds changes.
      // Findings must re-resolve against the new active|suspended lens (#819).
      if (investigationMetadataStartedRef.current) {
        void reloadActiveInvestigation(currentNoiseLens(suspended));
      }
    },
    [corpusId, invalidateOpenReportPreview, reloadActiveInvestigation],
  );

  const laneSourceFilter = (laneId: string) => {
    const lane = lanes.find((l) => l.id === laneId);
    return effectiveLaneSources(lane, filters);
  };

  const loadMoreLane = async (laneId: string) => {
    const cur = laneCursors[laneId];
    if (!cur?.hasNewer || cur.afterSeq == null || cur.afterTs == null) return;
    if (pagingInflight.current[laneId]) return;
    const sourceFilter = laneSourceFilter(laneId);
    if (sourceFilter?.length === 0) return;
    pagingInflight.current[laneId] = "newer";
    const requestId = eventsRequestRef.current;
    setLanePaging((previous) => ({
      ...previous,
      [laneId]: {
        loading: "newer",
        error: null,
        failedDirection: null,
      },
    }));
    try {
      const page = await hostLogQueryEventRows(
        corpusId,
        queryWithNoise(filters, {
          sources: sourceFilter,
          afterSeq: cur.afterSeq,
          afterTs: cur.afterTs,
          sortByTime: true,
          limit: 100,
        }),
      );
      if (requestId !== eventsRequestRef.current) return;
      const resident = {
        events: laneEvents[laneId] ?? [],
        afterSeq: cur.afterSeq,
        afterTs: cur.afterTs,
        beforeSeq: cur.beforeSeq,
        beforeTs: cur.beforeTs,
        totalMatched: laneMatched[laneId] ?? 0,
      };
      const { window, droppedFromHead } = appendNewer(
        resident,
        rowsWithKnownCount(page, laneMatched[laneId] ?? 0),
        DEFAULT_MAX_RESIDENT,
      );
      setLaneEvents((prev) => ({ ...prev, [laneId]: window.events }));
      setLaneCursors((prev) => ({
        ...prev,
        [laneId]: {
          afterSeq: window.afterSeq,
          afterTs: window.afterTs,
          beforeSeq: window.beforeSeq,
          beforeTs: window.beforeTs,
          hasOlder: cur.hasOlder || droppedFromHead > 0,
          hasNewer: page.nextCursor != null,
        },
      }));
      if (laneId === "lane-0") setNextCursor(page.nextCursor);
      if (page.events.length > 0) {
        setLaneTimeStates((previous) => {
          const prior = previous[laneId];
          const quality =
            prior?.status === "loaded" && prior.quality != null
              ? leastReliableTimeQuality([prior.quality, page.timeQuality])
              : page.timeQuality;
          const next = {
            ...previous,
            [laneId]: {
              status: "loaded",
              quality,
            } satisfies LaneTimeState,
          };
          setTimeQuality(
            aggregateViewTimeQuality(
              lanes.slice(0, laneCount).map((visible) => visible.id),
              next,
            ),
          );
          return next;
        });
      }
      setLanePaging((previous) => ({
        ...previous,
        [laneId]: {
          loading: null,
          error: null,
          failedDirection: null,
        },
      }));
      setStatus(
        `Lane ${laneId}: +${page.events.length} newer · ${window.events.length} resident`,
      );
    } catch (e) {
      if (requestId !== eventsRequestRef.current) return;
      setLanePaging((previous) => ({
        ...previous,
        [laneId]: {
          loading: null,
          error: String(e),
          failedDirection: "newer",
        },
      }));
    } finally {
      pagingInflight.current[laneId] = null;
    }
  };

  const loadOlderLane = async (laneId: string) => {
    const cur = laneCursors[laneId];
    if (!cur?.hasOlder || cur.beforeSeq == null || cur.beforeTs == null) return;
    if (pagingInflight.current[laneId]) return;
    const sourceFilter = laneSourceFilter(laneId);
    if (sourceFilter?.length === 0) return;
    pagingInflight.current[laneId] = "older";
    const requestId = eventsRequestRef.current;
    setLanePaging((previous) => ({
      ...previous,
      [laneId]: {
        loading: "older",
        error: null,
        failedDirection: null,
      },
    }));
    try {
      const page = await hostLogQueryEventRows(
        corpusId,
        queryWithNoise(filters, {
          sources: sourceFilter,
          beforeSeq: cur.beforeSeq,
          beforeTs: cur.beforeTs,
          sortByTime: true,
          limit: 100,
        }),
      );
      if (requestId !== eventsRequestRef.current) return;
      const resident = {
        events: laneEvents[laneId] ?? [],
        afterSeq: cur.afterSeq,
        afterTs: cur.afterTs,
        beforeSeq: cur.beforeSeq,
        beforeTs: cur.beforeTs,
        totalMatched: laneMatched[laneId] ?? 0,
      };
      const { window, droppedFromTail } = prependOlder(
        resident,
        rowsWithKnownCount(page, laneMatched[laneId] ?? 0),
        DEFAULT_MAX_RESIDENT,
      );
      setLaneEvents((prev) => ({ ...prev, [laneId]: window.events }));
      setLaneCursors((prev) => ({
        ...prev,
        [laneId]: {
          afterSeq: window.afterSeq,
          afterTs: window.afterTs,
          beforeSeq: window.beforeSeq,
          beforeTs: window.beforeTs,
          hasOlder: page.prevCursor != null,
          hasNewer: cur.hasNewer || droppedFromTail > 0,
        },
      }));
      setLanePaging((previous) => ({
        ...previous,
        [laneId]: {
          loading: null,
          error: null,
          failedDirection: null,
        },
      }));
      setStatus(
        `Lane ${laneId}: +${page.events.length} older · ${window.events.length} resident`,
      );
    } catch (e) {
      if (requestId !== eventsRequestRef.current) return;
      setLanePaging((previous) => ({
        ...previous,
        [laneId]: {
          loading: null,
          error: String(e),
          failedDirection: "older",
        },
      }));
    } finally {
      pagingInflight.current[laneId] = null;
    }
  };

  const loadMore = async () => {
    if (laneCount <= 1) {
      await loadMoreLane("lane-0");
      return;
    }
    for (const lane of lanes.slice(0, laneCount)) {
      if (laneCursors[lane.id]?.hasNewer) {
        await loadMoreLane(lane.id);
      }
    }
  };

  /** User-composed lanes: change count without inventing first-N source assignment (#486). */
  const configureLanes = (n: number) => {
    setMergedLayout(false);
    const count = clampLaneCount(n);
    setPreferredLaneCount(count);
    setLaneCount(Math.min(count, maxLaneCount));
    saveVisibleLaneCount(corpusId, count);
    setLanes((prev) => {
      const next = resizeLaneList(prev, count);
      saveLanes(corpusId, next);
      return next;
    });
    if (count === 1) setLaneScrollSeq({});
  };

  /**
   * Live adopt Evidence · N placement from main chat or linked chat.
   * Uses CustomEvent + Tauri cross-window bus (log-explorer-* webviews).
   * Focus/visibility re-reads durable storage when the Explorer is focused
   * after open_log_explorer_target from another window.
   */
  useEffect(() => {
    const adopt = (detail: {
      corpusId: string;
      lanes: { id: string; label: string; sources: string[] }[];
      visibleLaneCount: number;
      linkMode: TimeLinkMode;
      highlightSeqs: number[];
      revision: number;
    }) => {
      const next = adoptEvidencePlacementForExplorer(
        corpusId,
        maxLaneCount,
        detail,
      );
      if (!next) return;
      setLanes(next.lanes);
      setPreferredLaneCount(next.preferredLaneCount);
      setLaneCount(next.laneCount);
      setMergedLayout(false);
      setLinkMode(next.linkMode);
      if (next.highlightSeqs.length > 0) {
        setHighlight(new Set(next.highlightSeqs));
      }
      setStatus(
        `Evidence placement · ${next.preferredLaneCount} customer-evidence lane${
          next.preferredLaneCount === 1 ? "" : "s"
        }`,
      );
    };

    const unsubscribe = subscribeEvidenceLanesApply(adopt);

    const rehydrateFromStorage = () => {
      const stored = loadEvidencePlacementFromStorage(corpusId);
      if (!stored) return;
      adopt(stored);
    };
    // Focus path: main window staged lanes in localStorage then focused this
    // Explorer via open_log_explorer_target — re-read so place succeeds even if
    // the Tauri emit was missed.
    window.addEventListener("focus", rehydrateFromStorage);
    const onVisibility = () => {
      if (document.visibilityState === "visible") rehydrateFromStorage();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      unsubscribe();
      window.removeEventListener("focus", rehydrateFromStorage);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [corpusId, maxLaneCount]);

  const updateLaneSources = (laneId: string, source: string) => {
    setLanes((prev) => {
      const next = prev.map((l) =>
        l.id === laneId ? toggleLaneSource(l, source) : l,
      );
      saveLanes(corpusId, next);
      return next;
    });
  };

  const activateAllLaneSources = (laneId: string) => {
    setLanes((prev) => {
      const next = prev.map((lane) =>
        lane.id === laneId ? selectAllSourcesForLane(lane) : lane,
      );
      saveLanes(corpusId, next);
      return next;
    });
  };

  const restoreLaneSpecificSources = (laneId: string) => {
    setLanes((prev) => {
      const next = prev.map((lane) =>
        lane.id === laneId ? restoreSpecificLaneSources(lane) : lane,
      );
      saveLanes(corpusId, next);
      return next;
    });
  };

  const recordAlignedRowHeights = useCallback(
    (laneId: string, heights: Record<string, number>) => {
      setAlignedMeasuredHeights((current) => {
        const previousLane = current[laneId] ?? {};
        let changed = false;
        const merged = { ...previousLane };
        for (const [key, height] of Object.entries(heights)) {
          if (merged[key] !== height) {
            merged[key] = height;
            changed = true;
          }
        }
        return changed ? { ...current, [laneId]: merged } : current;
      });
    },
    [],
  );

  useEffect(() => {
    setAlignedMeasuredHeights({});
  }, [
    colWidths,
    density,
    expandedSeqs,
    filters.keyword,
    findExcerpts,
    laneCount,
    laneEvents,
    lineMode,
    previewLines,
  ]);

  const alignedRowsByLane = useMemo(() => {
    if (linkMode !== "align_time" || timeQuality !== "wall" || laneCount < 2) {
      return {};
    }
    const baseRowH = density === "compact" ? 22 : 28;
    const boundedPreview = Math.min(12, Math.max(2, previewLines));
    const visibleLanes = lanes.slice(0, laneCount);
    const estimated = buildAlignedLaneRows(
      visibleLanes.map((lane) => ({
        id: lane.id,
        events: laneEvents[lane.id] ?? [],
      })),
      (event) =>
        eventRowHeight(
          event,
          lineMode,
          expandedSeqs.has(event.seq),
          baseRowH,
          boundedPreview,
          findExcerpts[event.seq] ??
            (filters.keyword
              ? centeredLiteralExcerpt(event.message, filters.keyword)
              : event.message),
        ),
      baseRowH,
    );
    const firstLaneRows = estimated[visibleLanes[0]?.id ?? ""] ?? [];
    const sharedMeasuredHeights = new Map<string, number>();
    for (let index = 0; index < firstLaneRows.length; index += 1) {
      const reference = firstLaneRows[index]!;
      let complete = true;
      let height = baseRowH;
      for (const lane of visibleLanes) {
        const row = estimated[lane.id]?.[index];
        if (!row?.event) continue;
        const wraps =
          lineMode === "full" ||
          lineMode === "wrap" ||
          expandedSeqs.has(row.event.seq);
        if (!wraps) {
          height = Math.max(height, baseRowH);
          continue;
        }
        const measured = alignedMeasuredHeights[lane.id]?.[reference.key];
        if (measured == null) {
          complete = false;
          break;
        }
        height = Math.max(height, measured);
      }
      if (complete) sharedMeasuredHeights.set(reference.key, height);
    }
    return Object.fromEntries(
      visibleLanes.map((lane) => [
        lane.id,
        (estimated[lane.id] ?? []).map((row) => ({
          ...row,
          height: sharedMeasuredHeights.get(row.key) ?? row.height,
        })),
      ]),
    );
  }, [
    alignedMeasuredHeights,
    density,
    expandedSeqs,
    filters.keyword,
    findExcerpts,
    laneCount,
    laneEvents,
    lanes,
    lineMode,
    linkMode,
    previewLines,
    timeQuality,
  ]);
  const alignedSlotCount =
    linkMode === "align_time"
      ? (alignedRowsByLane[lanes[0]?.id ?? ""]?.length ?? 0)
      : 0;
  const visibleLanesHaveEvents = lanes
    .slice(0, laneCount)
    .every((lane) => laneTimeStates[lane.id]?.status === "loaded");

  const visibleLanes = useMemo(
    () => lanes.slice(0, laneCount),
    [lanes, laneCount],
  );
  const comparison = useMemo(
    () => residentComparison(visibleLanes, laneEvents, timeQuality),
    [visibleLanes, laneEvents, timeQuality],
  );
  // Presentation only. Never issue a new query or save a synthetic lane ID.
  const merged = mergedLayout && laneCount > 1;
  const displayLanes = merged
    ? [{ id: "merged-view", label: "Merged" }]
    : visibleLanes;

  const switchLayout = (next: boolean) => {
    if (next === merged) return;
    setMergedLayout(next);
    if (next) {
      const lane = focusLaneId ?? visibleLanes[0]?.id;
      setMergedScrollSeq(detail?.seq ?? laneViewportAnchors[lane]?.seq ?? null);
    } else {
      setLaneScrollSeq(
        Object.fromEntries(
          visibleLanes.map(({ id }) => [
            id,
            detail && comparison.laneFor.get(detail.seq) === id
              ? detail.seq
              : (laneViewportAnchors[id]?.seq ?? null),
          ]),
        ),
      );
    }
  };

  const inspectComparedEvent = (event: ExplorerEventDto) => {
    const laneId = comparison.laneFor.get(event.seq);
    if (!laneId) return;
    setFocusLaneId(laneId);
    setLaneScrollSeq((m) => ({ ...m, [laneId]: event.seq }));
    setMergedScrollSeq(event.seq);
    showDetail(event);
  };

  const densityClass = density === "compact" ? "log-explorer--compact" : "";
  const bpClass = `log-explorer--${breakpoint}`;
  const narrowClass = [
    narrowFiltersOpen ? "log-explorer--filters-open" : "",
    narrowChatOpen ? "log-explorer--chat-open" : "",
  ]
    .filter(Boolean)
    .join(" ");
  const corpusLabel = summary?.name ?? corpusId.slice(0, 8);
  const bodyStyle =
    breakpoint === "narrow"
      ? undefined
      : ({
          gridTemplateColumns: `${
            filtersCollapsed
              ? `${COLLAPSED_FILTER_WIDTH_PX}px 0px`
              : `${filterW}px ${SPLITTER_WIDTH_PX}px`
          } 1fr ${
            chatCollapsed
              ? `0px ${COLLAPSED_CHAT_WIDTH_PX}px`
              : `${SPLITTER_WIDTH_PX}px ${chatW}px`
          }`,
        } as React.CSSProperties);

  const toggleExpand = (seq: number) => {
    setExpandedSeqs((prev) => {
      const next = new Set(prev);
      if (next.has(seq)) next.delete(seq);
      else next.add(seq);
      return next;
    });
  };

  const closeDetail = () => {
    const seq = detail?.seq;
    clearDetail();
    if (seq != null) {
      queueMicrotask(() => {
        const row = rootRef.current?.querySelector<HTMLElement>(
          `[data-seq="${seq}"]`,
        );
        row?.focus();
      });
    }
  };

  const selectDetailRepresentation = async (
    representation: "formatted" | "original",
  ) => {
    if (!detail) return;
    detailRepresentationRef.current = representation;
    setDetailRepresentation(representation);
    if (representation === "formatted") {
      if (detailOriginal.status === "loading") {
        detailOriginalRequestRef.current += 1;
        setDetailOriginal({ status: "idle" });
      }
      return;
    }
    if (
      detailOriginal.status === "loaded" ||
      detailOriginal.status === "loading"
    ) {
      return;
    }

    const seq = detail.seq;
    const request = detailOriginalRequestRef.current + 1;
    detailOriginalRequestRef.current = request;
    setDetailOriginal({ status: "loading" });
    try {
      const result = await hostLogQueryEventOriginal(corpusId, seq);
      if (
        detailOriginalRequestRef.current !== request ||
        detailSeqRef.current !== seq ||
        detailRepresentationRef.current !== "original"
      ) {
        return;
      }
      setDetailOriginal({ status: "loaded", result });
    } catch (originalError) {
      if (
        detailOriginalRequestRef.current !== request ||
        detailSeqRef.current !== seq ||
        detailRepresentationRef.current !== "original"
      ) {
        return;
      }
      setDetailOriginal({
        status: "error",
        message:
          originalError instanceof Error
            ? originalError.message
            : String(originalError),
      });
    }
  };

  const copyDetailRepresentation = async () => {
    if (!detail || !navigator.clipboard?.writeText) {
      setStatus("Clipboard unavailable");
      return;
    }
    const original =
      detailOriginal.status === "loaded" ? detailOriginal.result : null;
    const formattedTime = formatEventTimeTitle(
      detail.ts,
      detail.timeQuality,
    );
    const sourceLocalTime = detail.unresolvedLocalTimestamp
      ? `\tsource-local ${detail.unresolvedLocalTimestamp} (timezone unresolved)`
      : "";
    const text =
      detailRepresentation === "original"
        ? original?.state === "available"
          ? original.text
          : null
        : `${detail.seq}\t${formattedTime}${sourceLocalTime}\t${detail.level}\t${detail.source}\t${detail.message}`;
    if (text == null) return;
    try {
      await navigator.clipboard.writeText(text);
      setStatus(
        detailRepresentation === "original"
          ? "Copied stored Original (redacted) record"
          : "Copied complete formatted event",
      );
    } catch (copyError) {
      setStatus(
        `Could not copy event: ${
          copyError instanceof Error ? copyError.message : String(copyError)
        }`,
      );
    }
  };

  // Per-lane truthful counts (#534).
  const laneMatchedHint = (laneId: string) => {
    const n = (laneEvents[laneId] ?? []).length;
    const cur = laneCursors[laneId];
    const matched = laneMatched[laneId];
    const countState = laneCountStates[laneId];
    if (busy && countState === "pending") {
      return "Loading first evidence rows…";
    }
    const more = cur?.hasNewer || cur?.hasOlder ? "+" : "";
    const countLabel =
      countState === "error"
        ? "matched unavailable"
        : matched == null
          ? "counting matches…"
          : `${matched} matched`;
    return `${countLabel} · ${n}${more} resident`;
  };
  const navigatorSourceScope = visibleLaneSourceScope(
    lanes,
    laneCount,
    filters,
  );
  const columnGridTemplate = `${colWidths[0]}rem ${colWidths[1]}rem minmax(${colWidths[2]}rem, ${colWidths[2] + 2}rem) minmax(${colWidths[3]}rem, 1fr)`;
  const evidenceItems = investigationEvidenceViews(investigation);
  const findingItems = investigationFindingViews(investigation);
  const proposedFindingItems = (investigation?.document.proposedFindings ?? [])
    .filter((p) => p.status === "proposed")
    .map((p) => {
      const supporting = (p.evidence ?? []).filter(
        (e) => e.role === "supporting",
      ).length;
      const contradicting = (p.evidence ?? []).filter(
        (e) => e.role === "contradicting",
      ).length;
      return {
        id: p.id,
        kind: p.kind,
        title: p.title,
        whyItMatters: p.whyItMatters,
        status: p.status as "proposed",
        dismissReason: p.dismissReason ?? null,
        caveats: p.caveats ?? null,
        evidenceCount: (p.evidence ?? []).length,
        supportingCount: supporting,
        contradictingCount: contradicting,
        viewRecipe: p.viewRecipe ?? null,
      };
    });
  const proposedReportSectionItems: ProposedReportSectionView[] = (
    investigation?.document.proposedReportSections ?? []
  )
    .filter((section) => section.status === "proposed")
    .map((section) => ({
      id: section.id,
      kind: section.kind,
      body: section.body,
      status: section.status,
      evidenceIdCount: (section.evidenceIds ?? []).length,
      findingIdCount: (section.findingIds ?? []).length,
      noteIdCount: (section.noteIds ?? []).length,
      provenanceLabel:
        section.provenance.source === "model"
          ? "Agent proposed"
          : section.provenance.source === "detector"
            ? "Detector proposed"
            : "Host proposed",
    }));
  const noteItems = investigationNoteViews(investigation);
  const bookmarkItems = investigationBookmarkViews(bookmarks);
  const investigationMaterialCount =
    evidenceItems.length +
    findingItems.length +
    proposedFindingItems.length +
    proposedReportSectionItems.length +
    noteItems.length +
    bookmarkItems.length;

  const acceptProposedFinding = async (input: {
    proposalId: string;
    edited: boolean;
    title?: string;
    whyItMatters?: string;
    kind?: "observation" | "inference" | "hypothesis";
  }) => {
    if (!investigation) return;
    setInvestigationBusy(true);
    setInvestigationError(null);
    try {
      const updated = await hostLogAcceptProposedFinding(
        corpusId,
        investigation.document.id,
        {
          proposalId: input.proposalId,
          expectedRevision: investigation.document.revision,
          edited: input.edited,
          title: input.title,
          whyItMatters: input.whyItMatters,
          kind: input.kind,
        },
      );
      setInvestigation(updated);
      setProposalPreview(null);
      setStatus(
        input.edited
          ? "Accepted proposed finding with edits · now a human finding"
          : "Accepted proposed finding · now a human finding",
      );
    } catch (err) {
      setInvestigationError(String(err));
    } finally {
      setInvestigationBusy(false);
    }
  };

  /** Non-mutating Preview for a Proposed finding — never schedules view Apply. */
  const previewProposedFinding = (item: {
    id: string;
    viewRecipe?: InvestigationViewRecipeDto | null;
  }) => {
    const current = captureCurrentInvestigationView();
    const changes =
      item.viewRecipe && current
        ? describeInvestigationViewDiff(current, item.viewRecipe)
        : item.viewRecipe
          ? ["Saved Explorer view recipe is attached (current view not comparable)"]
          : ["No Explorer view recipe on this proposal"];
    setProposalPreview({ proposalId: item.id, changes });
    setFindingViewPreview(null);
    setStatus("Previewed proposed finding · current Explorer unchanged");
  };

  const dismissProposedFinding = async (proposalId: string) => {
    if (!investigation) return;
    const reason =
      window.prompt("Dismiss reason (required)")?.trim() ?? "";
    if (!reason) {
      setInvestigationError("Dismiss requires a reason");
      return;
    }
    setInvestigationBusy(true);
    setInvestigationError(null);
    try {
      const updated = await hostLogDismissProposedFinding(
        corpusId,
        investigation.document.id,
        {
          proposalId,
          expectedRevision: investigation.document.revision,
          reason,
        },
      );
      setInvestigation(updated);
      setProposalPreview(null);
      setStatus("Dismissed proposed finding");
    } catch (err) {
      setInvestigationError(String(err));
    } finally {
      setInvestigationBusy(false);
    }
  };

  // ── Investigation report (#532): lazy assembly + section review ──────────
  /**
   * Assemble on demand only — never on rail mount. Also used to refresh an
   * already-open report after a report-affecting mutation.
   */
  const assembleReport = useCallback(() => {
    // Pin the assembly to the investigation the rail is displaying — never
    // "whatever is active now", which could silently be a different
    // investigation created since this one loaded (#532 hardening).
    const pinned = investigation?.document.id ?? null;
    if (!pinned) {
      setReportError("Load the investigation before assembling its report.");
      return Promise.resolve();
    }
    const request = ++reportAssembleRequestRef.current;
    reportPreviewOpenRef.current = true;
    // A report tied to an older document/policy/lens must stop being
    // exportable before its replacement begins assembling.
    adoptReportPreview(null);
    setReportBusy(true);
    setReportError(null);
    return logAssembleInvestigationReport(
      corpusId,
      pinned,
      currentNoiseLens(lensSuspended),
    )
      .then((assembled) => {
        if (request !== reportAssembleRequestRef.current) {
          releaseUnadoptedReportPreview(assembled);
          return;
        }
        adoptReportPreview(assembled);
      })
      .catch((assembleError) => {
        if (request !== reportAssembleRequestRef.current) return;
        adoptReportPreview(null);
        setReportError(String(assembleError));
      })
      .finally(() => {
        if (request !== reportAssembleRequestRef.current) return;
        setReportBusy(false);
      });
  }, [
    adoptReportPreview,
    corpusId,
    investigation,
    lensSuspended,
    releaseUnadoptedReportPreview,
  ]);

  // Keep an open report pinned to the current investigation, policy and lens.
  // This is the sole refresh trigger after mutations; individual handlers do
  // not also assemble, avoiding duplicate retained artifacts.
  useEffect(() => {
    if (reportPreviewOpenRef.current) void assembleReport();
  }, [
    assembleReport,
    suppressionDocument?.revision,
    suppressionLens?.policyRevision,
    suppressionLens?.templateAnalysisRevision,
  ]);

  const acceptProposedReportSection = async (input: {
    proposalId: string;
    body?: string;
  }) => {
    if (!investigation) return;
    setInvestigationBusy(true);
    setInvestigationError(null);
    try {
      const updated = await logAcceptProposedReportSection(
        corpusId,
        investigation.document.id,
        {
          proposalId: input.proposalId,
          expectedRevision: investigation.document.revision,
          body: input.body ?? null,
        },
      );
      investigationLoadRequestRef.current += 1;
      invalidateOpenReportPreview();
      setInvestigation(updated);
      setStatus(
        input.body != null
          ? "Accepted proposed report section with edits · now human controlled"
          : "Accepted proposed report section · now human controlled",
      );
    } catch (err) {
      setInvestigationError(String(err));
    } finally {
      setInvestigationBusy(false);
    }
  };

  const dismissProposedReportSection = async (
    proposalId: string,
    reason: string,
  ) => {
    if (!investigation) return;
    if (!reason.trim()) {
      setInvestigationError("Dismiss requires a reason");
      return;
    }
    setInvestigationBusy(true);
    setInvestigationError(null);
    try {
      const updated = await logDismissProposedReportSection(
        corpusId,
        investigation.document.id,
        {
          proposalId,
          expectedRevision: investigation.document.revision,
          reason: reason.trim(),
        },
      );
      investigationLoadRequestRef.current += 1;
      invalidateOpenReportPreview();
      setInvestigation(updated);
      setStatus("Dismissed proposed report section");
    } catch (err) {
      setInvestigationError(String(err));
    } finally {
      setInvestigationBusy(false);
    }
  };

  const openReportSectionEditor = (
    kind: ReportSectionKindDto,
    trigger: HTMLButtonElement,
  ) => {
    reportSectionTriggerRef.current = trigger;
    const existing = (investigation?.document.reportSections ?? []).find(
      (section) => section.kind === kind,
    );
    setReportSectionEditor({
      kind,
      initialBody: existing?.body ?? null,
      evidenceIds: existing?.evidenceIds ?? [],
      findingIds: existing?.findingIds ?? [],
      noteIds: existing?.noteIds ?? [],
    });
  };

  const saveReportSection = async (body: string) => {
    if (!investigation || !reportSectionEditor) return;
    setInvestigationBusy(true);
    setInvestigationError(null);
    try {
      const updated = await logSetInvestigationReportSection(
        corpusId,
        investigation.document.id,
        investigation.document.revision,
        {
          kind: reportSectionEditor.kind,
          body,
          // set is create-or-replace: resend the existing citations so a
          // body edit never silently drops them.
          evidenceIds: reportSectionEditor.evidenceIds,
          findingIds: reportSectionEditor.findingIds,
          noteIds: reportSectionEditor.noteIds,
        },
      );
      investigationLoadRequestRef.current += 1;
      invalidateOpenReportPreview();
      setInvestigation(updated);
      setReportSectionEditor(null);
      setStatus("Saved report section");
      queueMicrotask(() => reportSectionTriggerRef.current?.focus());
    } catch (err) {
      setInvestigationError(String(err));
    } finally {
      setInvestigationBusy(false);
    }
  };

  const editEvidenceRefs = editInvestigationItem
    ? editInvestigationItem.item.evidenceIds.flatMap(
        (evidenceId) =>
          evidenceItems.find((item) => item.id === evidenceId)?.eventRefs ?? [],
      )
    : [];
  const chooseInvestigationMode = (mode: InvestigationRailMode) => {
    setInvestigationMode(mode);
    setInvestigationError(null);
  };
  // The SAME shared preference ordinary chat uses — switching to Drawer in
  // chat and opening the Explorer finds Drawer here too.
  const activity = useActivityInspector();
  /**
   * The customer's incident clock, taken from the corpus itself. This is the
   * only input the dual-lane view gets about customer time, and its
   * `timeQuality` is what decides whether a shared axis is permitted at all.
   */
  const clientIncidentClock: ClientIncidentClock = {
    // Corpus timestamps are SECONDS on the wire (see `formatEventTimeTitle`
    // and every other `new Date(ts * 1000)` site); the activity clock types
    // are milliseconds. Passing these through unconverted would place the
    // customer band in 1970 and blow the shared-axis domain out to decades.
    tsMinMs: secondsToMs(summary?.stats?.tsMin),
    tsMaxMs: secondsToMs(summary?.stats?.tsMax),
    timeQuality,
    selectedTsMs: null,
  };
  const investigationModeControl = (
    <>
      <InvestigationModeControl
        mode={investigationMode}
        investigationCount={investigationMaterialCount}
        chatCount={chatSummary.chatCount}
        activityCount={activityLog.entries.length}
        onChange={chooseInvestigationMode}
      />
      {investigationLoadState === "loading" ? (
        <span
          className="log-explorer__loading-inline"
          data-testid="log-explorer-investigation-loading"
          aria-live="polite"
        >
          Loading investigation…
        </span>
      ) : investigationLoadState === "error" ? (
        <span
          className="log-explorer__loading-inline"
          data-testid="log-explorer-investigation-load-error"
          role="alert"
          title={investigationError ?? undefined}
        >
          Investigation unavailable
        </span>
      ) : null}
    </>
  );

  /**
   * Row B picker set (#641), in reading order Time / Lanes / Rows / Display /
   * Noise. Rendered inline in Row A at ultrawide (single-row header) and as
   * the dedicated toolbar row below 1600.
   */
  const toolbarControls = (
    <>
      <ToolbarPicker
        label="Time"
        value={linkMode}
        testId="time-link-picker"
        options={[
          {
            value: "independent",
            label: "Independent",
            description: "Each lane pages and scrolls on its own.",
            visual: <TimeLinkVisual mode="independent" />,
          },
          {
            value: "follow_cursor",
            label: "Follow selection",
            description:
              "Selecting an event seeks each lane to its nearest time.",
            disabled:
              !visibleLanesHaveEvents || timeQuality === "order_only",
            disabledReason: !visibleLanesHaveEvents
              ? "Every visible lane needs matching events."
              : timeQuality === "order_only"
                ? "Order-only events cannot support time seeking."
                : undefined,
            visual: <TimeLinkVisual mode="follow_cursor" />,
          },
          {
            value: "align_time",
            label: "Align exact time",
            description:
              "Share a vertical wall-clock axis and show explicit gaps.",
            disabled: !visibleLanesHaveEvents || timeQuality !== "wall",
            disabledReason: !visibleLanesHaveEvents
              ? "Every visible lane needs matching events."
              : timeQuality !== "wall"
                ? `${timeQualityLabel(timeQuality)} time is not a reliable shared wall clock.`
                : undefined,
            visual: <TimeLinkVisual mode="align_time" />,
          },
        ]}
        onChange={(mode) => {
          if (mode === "follow_cursor" && timeQuality === "mixed") {
            setStatus(
              "Follow uses mixed time quality only for approximate peer seeking; Align remains unavailable",
            );
          }
          setTimeLinkMode(mode);
        }}
        footer={
          <HelpTip
            label="Time-link modes"
            title="Time-link modes"
            content={HELP_TIME_LINK}
          />
        }
      />
      {breakpoint !== "narrow" ? (
        <ToolbarPicker
          label="Lanes"
          value={String(laneCount)}
          testId="lane-count-picker"
          triggerRef={laneCountTriggerRef}
          options={[1, 2, 3, 4].map((count) => {
            const unavailable = count > maxLaneCount;
            const requiredWidth = count * MIN_EVIDENCE_LANE_WIDTH_PX;
            return {
              value: String(count),
              label: `${count} ${count === 1 ? "lane" : "lanes"}`,
              description:
                count === 1
                  ? "Use the full evidence canvas for one stream."
                  : `Compare ${count} evidence streams side by side.`,
              disabled: unavailable,
              disabledReason: unavailable
                ? `Needs ${requiredWidth}px of usable evidence width; ${Math.floor(usableEvidenceWidth)}px available.`
                : undefined,
            };
          })}
          onChange={(count) => configureLanes(Number(count))}
          actions={[
            {
              id: "compose-lanes",
              label: "Compose lanes…",
              description: "Compose which sources belong to each lane",
              testId: "lane-editor-toggle",
              ariaControls: "lane-editor",
              ariaExpanded: laneEditorOpen,
              movesFocus: true,
              buttonRef: laneEditorToggleRef,
              run: () =>
                laneEditorOpen ? closeLaneEditor() : openLaneEditor(),
            },
          ]}
        />
      ) : (
        <button
          ref={laneEditorToggleRef}
          type="button"
          className={`log-explorer__btn ${laneEditorOpen ? "log-explorer__btn--active" : ""}`}
          data-testid="lane-editor-toggle"
          aria-expanded={laneEditorOpen}
          aria-controls="lane-editor"
          onClick={() =>
            laneEditorOpen ? closeLaneEditor() : openLaneEditor()
          }
          title="Compose which sources belong to each lane"
        >
          Lanes…
        </button>
      )}
      <ToolbarPicker
        label="Rows"
        value={lineMode}
        valueLabel={`${
          lineMode === "compact"
            ? "Single line"
            : lineMode === "wrap"
              ? "Preview"
              : "Deep"
        } · ${
          fieldEmphasis === "payload"
            ? "Payload"
            : fieldEmphasis === "metadata"
              ? "Metadata"
              : "Balanced"
        }`}
        testId="row-mode-picker"
        options={[
          {
            value: "compact",
            label: "Single line",
            description:
              "Maximum scan density; expand individual events as needed.",
          },
          {
            value: "wrap",
            label: "Preview",
            description: `Show up to ${previewLines} lines in each row.`,
          },
          {
            value: "full",
            label: "Deep",
            description: `Show up to ${Math.min(24, previewLines * 2)} lines; the inspector remains complete.`,
          },
        ]}
        onChange={setLineMode}
        footer={
          <>
            <label className="log-explorer__picker-setting">
              Metadata
              <select
                value={metadataPresentation}
                aria-label="Row metadata presentation"
                data-testid="row-metadata-presentation"
                onChange={(event) =>
                  setMetadataPresentation(
                    event.target.value as RowMetadataPresentation,
                  )
                }
              >
                <option value="standard">Full labels</option>
                <option value="compact">Compact tokens</option>
              </select>
            </label>
            <label className="log-explorer__picker-setting">
              Focus
              <select
                value={fieldEmphasis}
                aria-label="Row field emphasis"
                data-testid="row-field-emphasis"
                onChange={(event) =>
                  setFieldEmphasis(event.target.value as RowFieldEmphasis)
                }
              >
                <option value="balanced">Balanced</option>
                <option value="payload">Payload</option>
                <option value="metadata">Metadata</option>
              </select>
            </label>
            <p className="log-explorer__picker-note">
              Tokens change presentation only. Focus a token for its
              complete level and provenance.
            </p>
            <label className="log-explorer__picker-setting">
              Preview depth
              <select
                value={previewLines}
                aria-label="Preview lines per event"
                data-testid="preview-lines"
                onChange={(event) =>
                  setPreviewLines(Number(event.target.value))
                }
              >
                {[2, 4, 8, 12].map((lines) => (
                  <option key={lines} value={lines}>
                    {lines} lines
                  </option>
                ))}
              </select>
            </label>
            <HelpTip
              label="Long-line reading help"
              title="Reading long events"
              content={HELP_LONG_LINES}
            />
          </>
        }
      />
      <ToolbarPicker
        label="Display"
        value={density}
        testId="density-picker"
        options={[
          {
            value: "comfortable",
            label: "Comfortable",
            description: "More breathing room for focused reading.",
          },
          {
            value: "compact",
            label: "Compact",
            description: "Fit more evidence on screen for rapid scanning.",
          },
        ]}
        onChange={setDensity}
        actions={[
          {
            id: "auto-fit",
            label: "Auto-fit columns",
            description:
              "Fit source and message widths to the resident evidence.",
            testId: "col-autofit",
            run: () => {
              const sources = Object.keys(facets?.sources ?? {});
              const messages = Object.values(laneEvents)
                .flat()
                .slice(0, 200)
                .map((event) => event.message);
              setColWidths(autoFitColWidths(sources, messages));
              setStatus("Columns auto-fitted");
            },
          },
          {
            id: "reset",
            label: "Reset columns",
            description: "Restore the payload-first default column widths.",
            testId: "col-reset",
            run: () => {
              setColWidths([...DEFAULT_COL_WIDTHS]);
              setStatus("Column widths reset");
            },
          },
        ]}
      />
      <NoisePolicyControl
        corpusId={corpusId}
        document={suppressionDocument}
        hiddenCount={suppressedEventCount}
        state={suppressionLoadState}
        error={suppressionLoadError}
        narrow={breakpoint === "narrow"}
        lensSuspended={lensSuspended}
        triggerRef={noisePolicyTriggerRef}
        onRetry={() => {
          void loadSuppressionPolicy().catch(() => {
            // The visible policy error remains until retry succeeds.
          });
        }}
        onMutate={mutateSuppressionRule}
        onSuspendAll={() => setNoiseLensSuspended(true)}
        onResume={() => setNoiseLensSuspended(false)}
        onReloadPolicy={async () =>
          (await loadSuppressionPolicy({ refreshing: true })).revision
        }
        onCandidateActivated={async () => {
          await refreshSuppressionPolicy();
        }}
      />
      <LoggingQualityToolbarButton
        corpusId={corpusId}
        onOpen={() => setLoggingQualityOpen(true)}
      />
    </>
  );

  /** Header utilities (#641): Row A right on desktop, Row B tail at narrow. */
  const headerUtilities = (
    <div className="log-explorer__utilities">
      <button
        type="button"
        className="log-explorer__btn"
        onClick={() => void bookmarkSelection()}
      >
        Bookmark (B)
      </button>
      <button
        ref={diagnosticTriggerRef}
        type="button"
        className="log-explorer__btn"
        disabled={!summary}
        onClick={() => void openDiagnostics()}
      >
        Export diagnostics…
      </button>
    </div>
  );


  return (
    <div
      ref={rootRef}
      className={["log-explorer", bpClass, densityClass, narrowClass]
        .filter(Boolean)
        .join(" ")}
      data-testid="log-explorer"
      data-breakpoint={breakpoint}
      data-le-band={explorerWidth < 1280 ? "tight" : "wide"}
      data-density={density}
      data-line-mode={lineMode}
      data-metadata-presentation={metadataPresentation}
      data-field-emphasis={fieldEmphasis}
      data-lane-count={laneCount}
      data-event-layout={merged ? "merged" : "lanes"}
      data-max-lane-count={maxLaneCount}
      data-usable-evidence-width={Math.floor(usableEvidenceWidth)}
      data-link-mode={linkMode}
      data-aligned-slots={alignedSlotCount}
      data-time-quality={timeQuality}
      data-filters-collapsed={filtersCollapsed ? "true" : "false"}
      data-chat-collapsed={chatCollapsed ? "true" : "false"}
      data-resizable="true"
      onKeyDown={onKeyDown}
    >
      <header className="log-explorer__titlebar">
        <div className="log-explorer__titlebar-row log-explorer__titlebar-row--identity">
          <span className="log-explorer__mark" aria-hidden="true">
            <IconLogExplorer />
          </span>
          <div
            ref={identityLockupRef}
            role="group"
            className="log-explorer__lockup"
            data-testid="log-explorer-identity"
            aria-label={`${branding?.name ?? "Log"} Explorer — ${corpusLabel}`}
          >
            <span className="log-explorer__eyebrow">
              {branding && breakpoint !== "narrow" ? (
                <span className="log-explorer__eyebrow-product">
                  {branding.name}
                  {" · "}
                </span>
              ) : null}
              <span className="log-explorer__eyebrow-surface">
                Log Explorer
              </span>
            </span>
            <CorpusIdentity
              corpusLabel={corpusLabel}
              summary={summary}
              summaryLoadState={summaryLoadState}
              summaryLoadError={summaryLoadError}
              timeQuality={headerTimeQuality}
              corpusTotal={corpusTotal}
              measureRef={identityLockupRef}
              dismissPeerGroup={TOOLBAR_DISMISSIBLE_GROUP}
            />
          </div>
          <div
            className="log-explorer__vitals"
            data-testid="log-explorer-global-counts"
          >
            <span
              className={
                headerTimeQuality === "order_only"
                  ? "log-explorer__badge log-explorer__badge--warn"
                  : "log-explorer__badge"
              }
              title={timeQualityLabel(headerTimeQuality)}
            >
              {timeQualityLabel(headerTimeQuality)}
            </span>
            {wallEventCount != null &&
            wallEventCount > 0 &&
            orderOnlyEventCount != null &&
            orderOnlyEventCount > 0 ? (
              <button
                type="button"
                className="log-explorer__badge log-explorer__badge-action"
                data-testid="time-evidence-scope-toggle"
                aria-pressed={!wallTimeScopeActive}
                title={
                  wallTimeScopeActive
                    ? "Wall-time evidence is foregrounded. Show every event, including order-only preamble and configuration rows."
                    : "All evidence is shown. Foreground events with normalized wall-clock time."
                }
                onClick={() => setWallTimePreferred((current) => !current)}
              >
                {wallTimeScopeActive
                  ? `${wallEventCount.toLocaleString()} wall-time · ${orderOnlyEventCount.toLocaleString()} order-only available`
                  : `All evidence · ${orderOnlyEventCount.toLocaleString()} order-only`}
              </button>
            ) : null}
            {headerTimeQuality !== "wall" ? (
              <button
                ref={timeResolutionTriggerRef}
                type="button"
                className="log-explorer__badge log-explorer__badge-action"
                aria-haspopup="dialog"
                onClick={() => setTimeResolutionOpen(true)}
              >
                Resolve time…
              </button>
            ) : null}
            <span className="log-explorer__vitals-counts">
              {summaryLoadState === "loading" ? (
                <span
                  className="log-explorer__badge"
                  data-testid="log-explorer-summary-loading"
                  aria-live="polite"
                >
                  Loading corpus details…
                </span>
              ) : summaryLoadState === "error" ? (
                <span
                  className="log-explorer__badge log-explorer__badge--warn"
                  data-testid="log-explorer-summary-load-error"
                  role="alert"
                  title={summaryLoadError ?? undefined}
                >
                  Corpus details unavailable
                </span>
              ) : (
                <>
                  <span className="log-explorer__vitals-corpus">
                    {corpusTotal.toLocaleString()} corpus events{" · "}
                  </span>
                  {laneCount === 1
                    ? laneMatched["lane-0"] == null
                      ? busy
                        ? "Evidence loading…"
                        : laneCountStates["lane-0"] === "error"
                          ? "Match count unavailable"
                          : "Counting matches…"
                      : `${totalMatched.toLocaleString()} matched`
                    : `${laneCount} lane queries`}
                </>
              )}
            </span>
            {enabledSuppressionTemplateIds.length > 0 || lensSuspended ? (
              <span
                className="log-explorer__badge"
                data-testid="noise-lens-disclosure-header"
                role="note"
                title={noiseLensDisclosureText}
              >
                {noiseLensDisclosureText}
              </span>
            ) : null}
          </div>
          {breakpoint === "ultrawide" ? (
            <div className="log-explorer__toolbar log-explorer__toolbar--inline">
              {toolbarControls}
            </div>
          ) : null}
          {breakpoint !== "narrow" ? headerUtilities : null}
        </div>
        {breakpoint !== "ultrawide" ? (
          <div className="log-explorer__titlebar-row log-explorer__titlebar-row--toolbar">
            <div className="log-explorer__toolbar">
              {toolbarControls}
              {breakpoint === "narrow" ? headerUtilities : null}
            </div>
          </div>
        ) : null}
      </header>

      {suppressionLoadState !== "ready" ? (
        <div
          className={`log-explorer__policy-gate ${
            suppressionLoadState === "error"
              ? "log-explorer__policy-gate--error"
              : ""
          }`}
          role={suppressionLoadState === "error" ? "alert" : "status"}
          data-testid="noise-policy-gate"
        >
          {suppressionLoadState === "error" ? (
            <>
              <span>
                Noise policy could not be loaded. Evidence is withheld to avoid
                showing an ungoverned view. {suppressionLoadError}
              </span>
              <button
                type="button"
                className="log-explorer__btn"
                onClick={() => {
                  void loadSuppressionPolicy().catch(() => {
                    // Keep the retryable error visible.
                  });
                }}
              >
                Retry policy
              </button>
            </>
          ) : (
            <span>
              {suppressionLoadState === "refreshing"
                ? "Applying noise policy and refreshing every evidence view…"
                : "Loading noise policy before evidence…"}
            </span>
          )}
        </div>
      ) : null}

      {laneEditorOpen && (
        <div
          ref={laneEditorRef}
          className="log-explorer__lane-editor"
          data-testid="lane-editor"
          data-lane-editor-mode={breakpoint === "narrow" ? "sheet" : "popover"}
          role="dialog"
          aria-modal="false"
          aria-labelledby="lane-editor-title"
          aria-label="Lane source composition"
        >
          <div className="log-explorer__lane-editor-header">
            <div>
              <div
                className="log-explorer__section-title"
                id="lane-editor-title"
              >
                Compose lanes
              </div>
              <div className="log-explorer__lane-editor-summary">
                {laneCount} visible lane{laneCount === 1 ? "" : "s"} ·{" "}
                {laneSourceQuery
                  ? `${laneSourceCatalogTotal ?? visibleLaneEditorSources.length} matching source${
                      (laneSourceCatalogTotal ??
                        visibleLaneEditorSources.length) === 1
                        ? ""
                        : "s"
                    }`
                  : `${laneSourceCatalogTotal ?? laneEditorSources.length} available source${
                      (laneSourceCatalogTotal ?? laneEditorSources.length) === 1
                        ? ""
                        : "s"
                    }`}
                {laneSourceCatalogNextCursor
                  ? ` · ${laneSourceCatalog.length} loaded`
                  : ""}
              </div>
            </div>
            <div className="log-explorer__lane-editor-actions">
              <DismissibleLayerContext.Provider
                value={breakpoint === "narrow" ? null : laneEditorLayerId}
              >
                <HelpTip
                  label="Lane composition"
                  title="Lane composition"
                  content={HELP_LANE_COMPOSE}
                />
              </DismissibleLayerContext.Provider>
              <button
                type="button"
                className="log-explorer__btn"
                data-testid="lane-editor-close"
                onClick={() => closeLaneEditor()}
              >
                Done
              </button>
            </div>
          </div>
          <div
            className="log-explorer__lane-editor-content"
            style={{
              paddingInlineEnd: "0.25rem",
              scrollbarGutter: "stable",
            }}
            onScroll={(event) => {
              const target = event.currentTarget;
              if (
                target.scrollHeight - target.scrollTop - target.clientHeight <
                96
              ) {
                loadMoreLaneSources();
              }
            }}
          >
            <p className="log-explorer__lane-editor-help">
              Choose specific source paths or use the explicit All sources
              control. A source can belong to more than one lane.
            </p>
            <label className="log-explorer__lane-source-search">
              <span>Find source</span>
              <input
                className="log-explorer__input"
                type="search"
                value={laneSourceQuery}
                placeholder="Filter source paths…"
                onChange={(event) => setLaneSourceQuery(event.target.value)}
              />
            </label>
            {laneSourceCatalogUnavailable && (
              <p className="log-explorer__lane-editor-help" role="status">
                Full source catalog unavailable; showing known lane and filter
                sources.
              </p>
            )}
            {laneSourceCatalogLoading && laneSourceCatalog.length === 0 ? (
              <p className="log-explorer__lane-editor-help" role="status">
                Loading source paths…
              </p>
            ) : null}
            {lanes.slice(0, laneCount).map((lane) => (
              <fieldset
                key={lane.id}
                className="log-explorer__lane-editor-row"
                aria-label={`${lane.label} source membership`}
              >
                <legend>{lane.label}</legend>
                <button
                  type="button"
                  className={`log-explorer__btn ${
                    lane.sources.length === 0 ? "log-explorer__btn--active" : ""
                  }`}
                  aria-pressed={lane.sources.length === 0}
                  disabled={lane.sources.length === 0}
                  onClick={() => activateAllLaneSources(lane.id)}
                >
                  {lane.sources.length === 0
                    ? "All sources active"
                    : "Use all sources"}
                </button>
                {lane.sources.length === 0 &&
                (lane.rememberedSources?.length ?? 0) > 0 ? (
                  <button
                    type="button"
                    className="log-explorer__btn"
                    onClick={() => restoreLaneSpecificSources(lane.id)}
                  >
                    Restore {lane.rememberedSources!.length} selected source
                    {lane.rememberedSources!.length === 1 ? "" : "s"}
                  </button>
                ) : null}
                <div className="log-explorer__facet">
                  {visibleLaneEditorSources.map((src) => (
                    <label key={src} className="log-explorer__facet-row">
                      <input
                        type="checkbox"
                        checked={lane.sources.includes(src)}
                        onChange={() => updateLaneSources(lane.id, src)}
                      />
                      <span title={src}>{src}</span>
                    </label>
                  ))}
                  {visibleLaneEditorSources.length === 0 && (
                    <p className="log-explorer__lane-editor-help" role="status">
                      No source paths match this filter.
                    </p>
                  )}
                </div>
                <div
                  className="log-explorer__chat-preview"
                  data-testid={`lane-editor-summary-${lane.id}`}
                >
                  {lane.sources.length === 0
                    ? "All sources"
                    : `${lane.sources.length} source${lane.sources.length === 1 ? "" : "s"}`}
                </div>
              </fieldset>
            ))}
            {laneSourceCatalogNextCursor ? (
              <button
                type="button"
                className="log-explorer__btn log-explorer__lane-source-more"
                disabled={laneSourceCatalogLoading}
                onClick={loadMoreLaneSources}
              >
                {laneSourceCatalogLoading
                  ? "Loading more sources…"
                  : `Load more sources${
                      laneSourceCatalogTotal == null
                        ? ""
                        : ` (${Math.max(
                            0,
                            laneSourceCatalogTotal - laneSourceCatalog.length,
                          )} remaining)`
                    }`}
              </button>
            ) : null}
          </div>
        </div>
      )}

      {breakpoint === "narrow" && (
        <div
          className="log-explorer__narrow-tabs"
          data-testid="log-explorer-narrow-tabs"
        >
          <button
            ref={narrowFiltersToggleRef}
            type="button"
            className={`log-explorer__btn ${narrowFiltersOpen ? "log-explorer__btn--active" : ""}`}
            data-testid="narrow-filters-toggle"
            aria-expanded={narrowFiltersOpen}
            aria-controls="log-explorer-filter-panel"
            onClick={() => {
              setNarrowFiltersOpen((o) => !o);
              setNarrowChatOpen(false);
            }}
          >
            Filters
            {activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
          </button>
          <button
            ref={narrowChatToggleRef}
            type="button"
            className={`log-explorer__btn ${narrowChatOpen ? "log-explorer__btn--active" : ""}`}
            data-testid="narrow-chat-toggle"
            aria-expanded={narrowChatOpen}
            aria-controls="log-explorer-investigation-panel"
            onClick={() => {
              setNarrowChatOpen((o) => !o);
              setNarrowFiltersOpen(false);
            }}
          >
            Investigation ·{" "}
            {investigationMode === "investigation"
              ? "Workspace"
              : investigationMode === "activity"
                ? "Activity"
                : "Chat"}
            {investigationMode === "investigation" &&
            investigationMaterialCount > 0
              ? ` (${investigationMaterialCount})`
              : investigationMode === "activity" &&
                  activityLog.entries.length > 0
                ? ` (${activityLog.entries.length})`
              : investigationMode === "chat" && chatSummary.chatCount > 0
                ? ` (${chatSummary.chatCount})`
                : ""}
            {investigationMode === "chat" && chatSummary.hasActiveChat
              ? " · active"
              : ""}
            {chatSummary.busy ? " · working" : ""}
          </button>
        </div>
      )}

      <div
        className="log-explorer__body"
        style={bodyStyle}
        data-testid="log-explorer-body"
      >
        <aside
          id="log-explorer-filter-panel"
          className={`log-explorer__filters${
            breakpoint !== "narrow" && filtersCollapsed
              ? " log-explorer__filters--collapsed"
              : ""
          }`}
          data-testid="log-explorer-filters"
          data-collapsed={
            breakpoint !== "narrow" && filtersCollapsed ? "true" : "false"
          }
          style={
            breakpoint === "narrow"
              ? ({ flexDirection: "column" } as React.CSSProperties)
              : ({ gridColumn: 1 } as React.CSSProperties)
          }
          role={breakpoint === "narrow" ? "dialog" : undefined}
          aria-label={
            breakpoint === "narrow"
              ? "Log filters drawer"
              : filtersCollapsed
                ? "Log filters collapsed"
                : "Log filters panel"
          }
        >
          {breakpoint !== "narrow" && filtersCollapsed ? (
            <button
              ref={filtersReopenRef}
              type="button"
              className="log-explorer__filters-reopen"
              data-testid="expand-log-filters"
              aria-label={`Expand log filters${activeFilterCount > 0 ? `, ${activeFilterCount} active` : ""}`}
              onClick={() => setFiltersCollapsed(false)}
            >
              <span aria-hidden="true">Filters</span>
              {activeFilterCount > 0 ? (
                <span
                  className="log-explorer__filters-reopen-count"
                  aria-hidden="true"
                >
                  {activeFilterCount}
                </span>
              ) : null}
            </button>
          ) : (
            <>
              {breakpoint === "narrow" ? (
                <button
                  type="button"
                  className="log-explorer__btn log-explorer__drawer-close"
                  data-testid="close-filters-drawer"
                  onClick={() => {
                    setNarrowFiltersOpen(false);
                    queueMicrotask(() =>
                      narrowFiltersToggleRef.current?.focus(),
                    );
                  }}
                >
                  Close filters
                </button>
              ) : (
                <header className="log-explorer__filters-header">
                  <div>
                    <strong>Filters</strong>
                    <span>
                      {activeFilterCount > 0
                        ? `${activeFilterCount} active`
                        : "All logs"}
                    </span>
                  </div>
                  <button
                    ref={filtersCollapseRef}
                    type="button"
                    className="log-explorer__rail-collapse log-explorer__rail-collapse--filters"
                    data-testid="collapse-log-filters"
                    aria-label="Collapse log filters panel"
                    title="Collapse filters"
                    onClick={() => setFiltersCollapsed(true)}
                  >
                    <IconChevronLeft />
                  </button>
                </header>
              )}
              <div className="log-explorer__section-title">
                Find{" "}
                <HelpTip
                  label="Find vs Filter"
                  title="Find vs Filter"
                  content={HELP_FIND_VS_FILTER}
                />
              </div>
              <input
                ref={findInputRef}
                className="log-explorer__search"
                placeholder={
                  findMatchMode === "regex" ? "Regex…" : "Find logs…"
                }
                value={findDraft}
                onChange={(e) => {
                  const next = e.target.value;
                  setFindDraft(next);
                  if (
                    findActiveQuery != null &&
                    next.trim() !== findActiveQuery
                  ) {
                    clearFindResults("Find term changed — press Find to apply");
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") void runFind();
                }}
                aria-label="Find in logs"
                data-testid="log-explorer-find"
              />
              <div className="log-explorer__find-actions">
                <button
                  type="button"
                  className="log-explorer__btn"
                  data-testid="log-explorer-find-run"
                  disabled={suppressionLoadState !== "ready"}
                  title={
                    suppressionLoadState === "ready"
                      ? "Find matching log evidence"
                      : "Find becomes available after the noise policy loads"
                  }
                  onClick={() => void runFind()}
                >
                  Find
                </button>
                {findSearching ? (
                  <button
                    type="button"
                    className="log-explorer__btn"
                    data-testid="log-explorer-find-cancel"
                    disabled={findCancelling}
                    onClick={() => void cancelFind()}
                  >
                    {findCancelling ? "Cancelling…" : "Cancel"}
                  </button>
                ) : null}
                <button
                  type="button"
                  className="log-explorer__btn"
                  data-testid="log-explorer-find-prev"
                  disabled={
                    findBusy ||
                    (findHistory.length === 0 &&
                      (findMatches.length === 0 || findIndex === 0))
                  }
                  onClick={() => void findStep(-1)}
                >
                  Prev
                </button>
                <button
                  type="button"
                  className="log-explorer__btn"
                  data-testid="log-explorer-find-next"
                  disabled={
                    findBusy ||
                    (!findNextCursor &&
                      (findMatches.length === 0 ||
                        findIndex === findMatches.length - 1))
                  }
                  onClick={() => void findStep(1)}
                >
                  Next
                </button>
                <button
                  type="button"
                  className={`log-explorer__btn ${advancedOpen ? "log-explorer__btn--active" : ""}`}
                  data-testid="log-explorer-advanced-toggle"
                  aria-expanded={advancedOpen}
                  onClick={() => setAdvancedOpen((o) => !o)}
                >
                  Advanced
                </button>
              </div>
              {advancedOpen ? (
                <div
                  className="log-explorer__advanced-search"
                  data-testid="log-explorer-advanced-search"
                  role="group"
                  aria-label="Advanced search options"
                >
                  <p className="log-explorer__chat-preview">
                    Explicit controls — no hidden query grammar. Regex uses a
                    linear-time engine with pattern-length, result, and scan
                    caps.
                  </p>
                  <label className="log-explorer__facet-row">
                    <input
                      type="radio"
                      name="find-mode"
                      checked={findMatchMode === "literal"}
                      onChange={() => {
                        setFindMatchMode("literal");
                        if (findActiveRef.current) {
                          clearFindResults(
                            "Find mode changed — press Find to apply",
                          );
                        }
                      }}
                      data-testid="find-mode-literal"
                    />
                    Literal text
                  </label>
                  <label className="log-explorer__facet-row">
                    <input
                      type="radio"
                      name="find-mode"
                      checked={findMatchMode === "regex"}
                      onChange={() => {
                        setFindMatchMode("regex");
                        if (findActiveRef.current) {
                          clearFindResults(
                            "Find mode changed — press Find to apply",
                          );
                        }
                      }}
                      data-testid="find-mode-regex"
                    />
                    Regex (bounded)
                  </label>
                  <label className="log-explorer__facet-row">
                    <input
                      type="checkbox"
                      checked={findCaseSensitive}
                      onChange={(e) => {
                        setFindCaseSensitive(e.target.checked);
                        if (findActiveRef.current) {
                          clearFindResults(
                            "Case option changed — press Find to apply",
                          );
                        }
                      }}
                      data-testid="find-case-sensitive"
                    />
                    Case sensitive
                  </label>
                  <label className="log-explorer__facet-row">
                    <input
                      type="checkbox"
                      checked={findUseSemantic}
                      disabled={!semanticAvailable || findMatchMode === "regex"}
                      onChange={(e) => {
                        setFindUseSemantic(e.target.checked);
                        if (findActiveRef.current) {
                          clearFindResults(
                            "Semantic option changed — press Find to apply",
                          );
                        }
                      }}
                      data-testid="find-semantic"
                    />
                    Template semantic
                    {!semanticAvailable ? " (unavailable)" : ""}
                  </label>
                  <div className="log-explorer__structured-grid">
                    <label>
                      Trace ID (exact)
                      <input
                        className="log-explorer__search"
                        value={traceDraft}
                        onChange={(event) => setTraceDraft(event.target.value)}
                        aria-label="Trace ID filter"
                        placeholder="trace-…"
                      />
                    </label>
                    <label>
                      Template ID
                      <input
                        className="log-explorer__search"
                        value={templateDraft}
                        inputMode="numeric"
                        onChange={(event) =>
                          setTemplateDraft(event.target.value)
                        }
                        aria-label="Template ID filter"
                        placeholder="42"
                      />
                    </label>
                    <label>
                      UTC start (inclusive)
                      <input
                        className="log-explorer__search"
                        value={timeFromDraft}
                        disabled={
                          (facets?.timeQuality ?? timeQuality) !== "wall"
                        }
                        onChange={(event) =>
                          setTimeFromDraft(event.target.value)
                        }
                        aria-label="UTC start filter"
                        placeholder="2026-07-27T12:00:00Z"
                      />
                    </label>
                    <label>
                      UTC end (exclusive)
                      <input
                        className="log-explorer__search"
                        value={timeToDraft}
                        disabled={
                          (facets?.timeQuality ?? timeQuality) !== "wall"
                        }
                        onChange={(event) => setTimeToDraft(event.target.value)}
                        aria-label="UTC end filter"
                        placeholder="2026-07-27T13:00:00Z"
                      />
                    </label>
                    <label>
                      Sequence start
                      <input
                        className="log-explorer__search"
                        value={seqFromDraft}
                        inputMode="numeric"
                        onChange={(event) =>
                          setSeqFromDraft(event.target.value)
                        }
                        aria-label="Sequence start filter"
                        placeholder="0"
                      />
                    </label>
                    <label>
                      Sequence end
                      <input
                        className="log-explorer__search"
                        value={seqToDraft}
                        inputMode="numeric"
                        onChange={(event) => setSeqToDraft(event.target.value)}
                        aria-label="Sequence end filter"
                        placeholder="999"
                      />
                    </label>
                  </div>
                  {(facets?.timeQuality ?? timeQuality) !== "wall" ? (
                    <p className="log-explorer__chat-preview" role="note">
                      Exact UTC range is unavailable for mixed or order-only
                      data. Use the stable sequence range instead.
                    </p>
                  ) : null}
                  <button
                    type="button"
                    className="log-explorer__btn"
                    data-testid="apply-structured-filters"
                    onClick={applyStructuredFilters}
                  >
                    Apply structured filters
                  </button>
                  <p className="log-explorer__chat-preview">
                    All fields combine with AND. Multiple values within Level,
                    Source, Service, or Host combine with OR. Every active scope
                    intersects both Find and Filter.
                  </p>
                </div>
              ) : null}
              {findTotal > 0 ? (
                <div
                  className="log-explorer__chat-preview"
                  data-testid="log-explorer-find-count"
                >
                  Match {findBase + findIndex + 1} of{" "}
                  {findTotalExact ? findTotal : `${findTotal}+`}
                  {findPartial && !findNextCursor ? " (partial)" : ""}
                  {" · "}
                  {findMatches.length} result identities resident
                </div>
              ) : null}

              <div className="log-explorer__section-title">Filter</div>
              <input
                className="log-explorer__search"
                placeholder="Filter keyword (reduces rows)…"
                value={filterDraft}
                onChange={(e) => setFilterDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") applyFilterKeyword();
                }}
                aria-label="Filter logs"
                data-testid="log-explorer-filter"
              />
              <button
                type="button"
                className="log-explorer__btn"
                data-testid="log-explorer-filter-apply"
                onClick={() => applyFilterKeyword()}
              >
                Apply filter
              </button>
              {activeFilterCount > 0 && (
                <div
                  className="log-explorer__active-facets"
                  data-testid="log-explorer-active-facets"
                >
                  {filters.keyword ? (
                    <button
                      type="button"
                      className="log-explorer__nav-chip"
                      onClick={() => {
                        setFilterDraft("");
                        setFilters((f) => ({ ...f, keyword: null }));
                      }}
                    >
                      keyword:{filters.keyword} ×
                    </button>
                  ) : null}
                  {filters.levels.map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      className="log-explorer__nav-chip"
                      onClick={() => toggleLevel(lvl)}
                    >
                      level:{lvl} ×
                    </button>
                  ))}
                  {filters.sources.map((src) => (
                    <button
                      key={src}
                      type="button"
                      className="log-explorer__nav-chip"
                      onClick={() => toggleSource(src)}
                    >
                      source:{src} ×
                    </button>
                  ))}
                  {filters.services.map((service) => (
                    <button
                      key={service}
                      type="button"
                      className="log-explorer__nav-chip"
                      onClick={() => toggleService(service)}
                    >
                      service:{service} ×
                    </button>
                  ))}
                  {filters.hosts.map((host) => (
                    <button
                      key={host}
                      type="button"
                      className="log-explorer__nav-chip"
                      onClick={() => toggleHost(host)}
                    >
                      host:{host} ×
                    </button>
                  ))}
                  {filters.templateId != null ? (
                    <button
                      type="button"
                      className="log-explorer__nav-chip"
                      onClick={() =>
                        setFilters((current) => ({
                          ...current,
                          templateId: null,
                        }))
                      }
                    >
                      template:{filters.templateId} ×
                    </button>
                  ) : null}
                  {filters.traceId ? (
                    <button
                      type="button"
                      className="log-explorer__nav-chip"
                      onClick={() =>
                        setFilters((current) => ({ ...current, traceId: null }))
                      }
                    >
                      trace:{filters.traceId} ×
                    </button>
                  ) : null}
                  {filters.timeFrom != null || filters.timeTo != null ? (
                    <button
                      type="button"
                      className="log-explorer__nav-chip"
                      onClick={() =>
                        setFilters((current) => ({
                          ...current,
                          timeFrom: null,
                          timeTo: null,
                        }))
                      }
                    >
                      UTC range ×
                    </button>
                  ) : null}
                  {filters.seqFrom != null || filters.seqTo != null ? (
                    <button
                      type="button"
                      className="log-explorer__nav-chip"
                      onClick={() =>
                        setFilters((current) => ({
                          ...current,
                          seqFrom: null,
                          seqTo: null,
                        }))
                      }
                    >
                      seq:{filters.seqFrom ?? "start"}–{filters.seqTo ?? "end"}{" "}
                      ×
                    </button>
                  ) : null}
                </div>
              )}
              {activeFilterCount > 0 ? (
                <button
                  type="button"
                  className="log-explorer__btn"
                  data-testid="clear-all-filters"
                  onClick={clearAllFilters}
                >
                  Clear all filters
                </button>
              ) : null}
              <p className="log-explorer__chat-preview" role="note">
                Find highlights without removing rows. Filter reduces the table
                and intersects every active structured scope.
                {semanticAvailable
                  ? " Template-semantic ranking is available for advanced search."
                  : " Keyword-only corpus · re-analyze for semantic."}
              </p>
              <div
                className="log-explorer__chat-preview"
                data-testid="log-explorer-count-truth"
              >
                {/* #534: label totals separately — never use max-per-lane as global. */}
                <HelpTip
                  label="Corpus, matched, and resident counts"
                  title="Corpus, matched, and resident counts"
                  content={HELP_COUNTS}
                />{" "}
                Corpus{" "}
                {(corpusTotal || summary?.eventCount || 0).toLocaleString()} ·{" "}
                {laneCount === 1
                  ? laneMatched["lane-0"] == null
                    ? laneCountStates["lane-0"] === "error"
                      ? "matched unavailable · "
                      : "matched count pending · "
                    : `matched ${totalMatched.toLocaleString()} · `
                  : "matched per lane below · "}
                resident rows{" "}
                {Object.values(laneEvents).reduce((n, e) => n + e.length, 0)}
                {laneCount > 1
                  ? ` · ${laneCount} lanes (per-lane counts in headers)`
                  : ""}
              </div>
              {enabledSuppressionTemplateIds.length > 0 || lensSuspended ? (
                <p
                  className="log-explorer__chat-preview"
                  data-testid="noise-lens-disclosure-counts"
                  role="note"
                >
                  {noiseLensDisclosureText} · rows and facet counts above
                </p>
              ) : null}

              {facetsLoading ? (
                <div
                  className="log-explorer__loading-inline"
                  aria-live="polite"
                  data-testid="log-explorer-facets-loading"
                >
                  Updating filter counts…
                </div>
              ) : null}

              <div className="log-explorer__section-title">Levels</div>
              {enabledSuppressionTemplateIds.length > 0 || lensSuspended ? (
                <p
                  className="log-explorer__chat-preview"
                  data-testid="noise-lens-disclosure-facets"
                  role="note"
                >
                  {noiseLensDisclosureText} · facet counts
                </p>
              ) : null}
              <div className="log-explorer__facet">
                {Object.entries(facets?.levels ?? {})
                  .sort((a, b) => b[1] - a[1])
                  .map(([lvl, count]) => (
                    <label key={lvl} className="log-explorer__facet-row">
                      <input
                        type="checkbox"
                        checked={filters.levels.includes(lvl)}
                        onChange={() => toggleLevel(lvl)}
                      />
                      <span className={levelClass(lvl)}>{lvl}</span>
                      <span className="count">{count}</span>
                    </label>
                  ))}
              </div>

              <div className="log-explorer__source-heading">
                <div className="log-explorer__section-title">
                  Top sources — showing {topSourceEntries.length}
                  {physicalSourceTotal != null
                    ? ` of ${physicalSourceTotal}`
                    : laneSourceCatalogUnavailable
                      ? " · complete catalog unavailable"
                      : " · counting all sources…"}
                </div>
                <button
                  type="button"
                  className="log-explorer__btn log-explorer__all-sources-toggle"
                  data-testid="all-sources-toggle"
                  aria-expanded={allSourcesOpen}
                  aria-controls="log-explorer-all-sources"
                  onClick={() => {
                    setLaneSourceQuery("");
                    if (!allSourcesOpen) closeLaneEditor(false);
                    setAllSourcesOpen(!allSourcesOpen);
                  }}
                >
                  All sources
                </button>
              </div>
              <div className="log-explorer__facet">
                {topSourceEntries.map(([src, count]) => (
                  <div key={src} className="source-severity__row">
                    <label className="log-explorer__facet-row">
                      <input type="checkbox" checked={filters.sources.includes(src)} onChange={() => toggleSource(src)} />
                      <span title={src}>{src}</span><span className="count">{count}</span>
                    </label>
                    <SourceSeverityGlyph key={`${src}:${facetsLoading}:${!!revealRestore}:${revealSuppressedEvidence}:${JSON.stringify(facets?.sourceSeverityCounts?.[src])}`}
                      source={src} total={count} counts={facets?.sourceSeverityCounts?.[src]}
                      unavailableReason={facetsLoading ? "Updating facet scope; prior severity counts are not shown." : revealRestore || revealSuppressedEvidence ? "Severity breakdown unavailable during temporary evidence reveal; restore the prior view to see its scoped counts." : undefined} />
                  </div>
                ))}
              </div>
              {allSourcesOpen ? (
                <div
                  id="log-explorer-all-sources"
                  className="log-explorer__all-sources"
                  data-testid="all-sources-catalog"
                  role="region"
                  aria-label="All source paths"
                >
                  <label className="log-explorer__lane-source-search">
                    <span>Find all sources</span>
                    <input
                      className="log-explorer__input"
                      type="search"
                      value={laneSourceQuery}
                      placeholder="Search exact source paths…"
                      onChange={(event) =>
                        setLaneSourceQuery(event.target.value)
                      }
                    />
                  </label>
                  <p className="log-explorer__lane-editor-help" role="status">
                    {laneSourceQuery
                      ? `${laneSourceCatalogTotal ?? visibleLaneEditorSources.length} matching source${
                          (laneSourceCatalogTotal ??
                            visibleLaneEditorSources.length) === 1
                            ? ""
                            : "s"
                        }`
                      : `${laneSourceCatalogTotal ?? visibleLaneEditorSources.length} physical source${
                          (laneSourceCatalogTotal ??
                            visibleLaneEditorSources.length) === 1
                            ? ""
                            : "s"
                        }`}
                    {laneSourceCatalogNextCursor
                      ? ` · ${laneSourceCatalog.length} loaded`
                      : ""}
                  </p>
                  {laneSourceCatalogUnavailable ? (
                    <p className="log-explorer__lane-editor-help" role="status">
                      Complete source catalog unavailable; showing known
                      sources.
                    </p>
                  ) : null}
                  {laneSourceCatalogLoading &&
                  laneSourceCatalog.length === 0 ? (
                    <p className="log-explorer__lane-editor-help" role="status">
                      Loading source paths…
                    </p>
                  ) : null}
                  <div className="log-explorer__facet">
                    {visibleLaneEditorSources.map((src) => (
                      <label key={src} className="log-explorer__facet-row">
                        <input
                          type="checkbox"
                          checked={filters.sources.includes(src)}
                          onChange={() => toggleSource(src)}
                        />
                        <span title={src}>{src}</span>
                      </label>
                    ))}
                    {visibleLaneEditorSources.length === 0 ? (
                      <p
                        className="log-explorer__lane-editor-help"
                        role="status"
                      >
                        No source paths match this search.
                      </p>
                    ) : null}
                  </div>
                  {laneSourceCatalogNextCursor ? (
                    <button
                      type="button"
                      className="log-explorer__btn log-explorer__lane-source-more"
                      disabled={laneSourceCatalogLoading}
                      onClick={loadMoreLaneSources}
                    >
                      {laneSourceCatalogLoading
                        ? "Loading more sources…"
                        : `Load more sources${
                            laneSourceCatalogTotal == null
                              ? ""
                              : ` (${Math.max(
                                  0,
                                  laneSourceCatalogTotal -
                                    laneSourceCatalog.length,
                                )} remaining)`
                          }`}
                    </button>
                  ) : null}
                </div>
              ) : null}

              {Object.keys(facets?.services ?? {}).length > 0 ? (
                <>
                  <div className="log-explorer__section-title">Services</div>
                  <div className="log-explorer__facet">
                    {Object.entries(facets?.services ?? {})
                      .sort((a, b) => b[1] - a[1])
                      .slice(0, 40)
                      .map(([service, count]) => (
                        <label
                          key={service}
                          className="log-explorer__facet-row"
                        >
                          <input
                            type="checkbox"
                            checked={filters.services.includes(service)}
                            onChange={() => toggleService(service)}
                          />
                          <span title={service}>{service}</span>
                          <span className="count">{count}</span>
                        </label>
                      ))}
                  </div>
                </>
              ) : null}

              {Object.keys(facets?.hosts ?? {}).length > 0 ? (
                <>
                  <div className="log-explorer__section-title">Hosts</div>
                  <div className="log-explorer__facet">
                    {Object.entries(facets?.hosts ?? {})
                      .sort((a, b) => b[1] - a[1])
                      .slice(0, 40)
                      .map(([host, count]) => (
                        <label key={host} className="log-explorer__facet-row">
                          <input
                            type="checkbox"
                            checked={filters.hosts.includes(host)}
                            onChange={() => toggleHost(host)}
                          />
                          <span title={host}>{host}</span>
                          <span className="count">{count}</span>
                        </label>
                      ))}
                  </div>
                </>
              ) : null}

              <div className="log-explorer__section-title">Bookmarks</div>
              <div
                className="log-explorer__bookmarks"
                data-testid="log-explorer-bookmarks"
              >
                {revealRestore ? (
                  <button
                    type="button"
                    className="log-explorer__btn log-explorer__btn--active"
                    data-testid="bookmark-restore-view"
                    onClick={restorePriorView}
                  >
                    Restore prior view
                    {bookmarkRevealState === "revealed" ? " (temp reveal)" : ""}
                  </button>
                ) : null}
                {suppressedBookmarkOffer ? (
                  <div
                    className="log-explorer__suppressed-bookmark-offer"
                    data-testid="suppressed-bookmark-offer"
                    role="note"
                  >
                    <span>
                      Hidden by active noise rule for template{" "}
                      {suppressedBookmarkOffer.templateId}. The rule will not be
                      changed.
                    </span>
                    <button
                      type="button"
                      className="log-explorer__btn log-explorer__btn--active"
                      onClick={() =>
                        void activateBookmark(
                          suppressedBookmarkOffer.bookmark,
                          true,
                        )
                      }
                    >
                      Reveal suppressed evidence
                    </button>
                  </div>
                ) : bookmarkRevealState === "missing" ? (
                  <div
                    className="log-explorer__chat-preview"
                    data-testid="bookmark-missing"
                  >
                    Bookmark target missing or unavailable
                  </div>
                ) : null}
                {bookmarksLoadState === "idle" ? (
                  <div
                    className="log-explorer__chat-preview"
                    data-testid="log-explorer-bookmarks-deferred"
                  >
                    Bookmarks load after first evidence
                  </div>
                ) : bookmarksLoadState === "loading" ? (
                  <div
                    className="log-explorer__loading-inline"
                    data-testid="log-explorer-bookmarks-loading"
                    aria-live="polite"
                  >
                    Loading bookmarks…
                  </div>
                ) : bookmarksLoadState === "error" ? (
                  <div
                    className="log-explorer__chat-preview"
                    data-testid="log-explorer-bookmarks-load-error"
                    role="alert"
                    title={bookmarksLoadError ?? undefined}
                  >
                    Bookmarks unavailable
                  </div>
                ) : bookmarks.length === 0 ? (
                  <div className="log-explorer__chat-preview">
                    None yet — select rows + B
                  </div>
                ) : (
                  bookmarks.map((b) => (
                    <div key={b.id} className="log-explorer__bm-item">
                      <button
                        type="button"
                        className="log-explorer__btn"
                        data-testid={`bookmark-activate-${b.id}`}
                        onClick={() => void activateBookmark(b)}
                      >
                        {b.label}
                      </button>
                      {b.evidenceStatus === "missing" ||
                      b.evidenceStatus === "stale" ? (
                        <span
                          className="log-explorer__chat-preview"
                          data-testid={`bookmark-evidence-status-${b.id}`}
                        >
                          {b.evidenceStatus === "missing" ? "Missing" : "Stale"}
                        </span>
                      ) : null}
                      <button
                        type="button"
                        className="log-explorer__btn"
                        aria-label={`Delete bookmark ${b.label}`}
                        onClick={() => {
                          const bookmarkLifecycle =
                            bookmarkLifecycleRef.current;
                          void hostLogDeleteBookmark(corpusId, b.id).then(() => {
                            if (
                              bookmarkLifecycle !==
                              bookmarkLifecycleRef.current
                            ) {
                              return;
                            }
                            bookmarkMutationOverlayRef.current.added.delete(
                              b.id,
                            );
                            bookmarkMutationOverlayRef.current.deleted.add(
                              b.id,
                            );
                            setBookmarks((all) =>
                              all.filter((x) => x.id !== b.id),
                            );
                          });
                        }}
                      >
                        ×
                      </button>
                    </div>
                  ))
                )}
              </div>
            </>
          )}
        </aside>

        {breakpoint !== "narrow" && !filtersCollapsed && (
          <div
            className="log-explorer__splitter"
            data-testid="splitter-filters"
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize filters"
            style={{ gridColumn: 2 }}
            onMouseDown={startDrag("filters")}
          />
        )}

        <main
          className="log-explorer__lanes"
          data-testid="log-explorer-lanes"
          style={breakpoint === "narrow" ? undefined : { gridColumn: 3 }}
        >
          {selected.size > 0 ? (
            <div
              className="log-explorer__selection-strip"
              data-testid="selection-action-strip"
              aria-label={`${selected.size} selected log ${
                selected.size === 1 ? "event" : "events"
              }`}
            >
              <div className="log-explorer__selection-summary">
                <span className="log-explorer__selection-count">
                  {selected.size}
                </span>
                selected
              </div>
              <div className="log-explorer__selection-actions">
                <button
                  type="button"
                  className="log-explorer__btn"
                  onClick={askAboutSelection}
                >
                  Ask about selection
                </button>
                <button
                  ref={saveEvidenceTriggerRef}
                  type="button"
                  className="log-explorer__btn log-explorer__btn--active"
                  onClick={openSaveEvidence}
                >
                  Save evidence
                </button>
                <div className="log-explorer__selection-add">
                  <button
                    ref={investigationAddTriggerRef}
                    type="button"
                    className="log-explorer__btn"
                    aria-haspopup="menu"
                    aria-expanded={investigationAddMenuOpen}
                    onClick={() => setInvestigationAddMenuOpen((open) => !open)}
                  >
                    Add…
                  </button>
                  {investigationAddMenuOpen ? (
                    <InvestigationAddMenu
                      triggerRef={investigationAddTriggerRef}
                      onChoose={openCreateInvestigationItem}
                      onDismiss={dismissInvestigationAddMenu}
                    />
                  ) : null}
                </div>
              </div>
            </div>
          ) : null}
          <div className="log-explorer__lane-strip">
            {enabledSuppressionTemplateIds.length > 0 || lensSuspended ? (
              <p
                className="log-explorer__chat-preview"
                data-testid="noise-lens-disclosure-timeline"
                role="note"
              >
                {noiseLensDisclosureText} · timeline
              </p>
            ) : null}
            <TimelineNavigator
              corpusId={corpusId}
              ready={timelineReady}
              filter={queryWithNoise(filters, {
                afterSeq: null,
                afterTs: null,
                beforeSeq: null,
                beforeTs: null,
                sources: navigatorSourceScope,
              })}
              emptySourceScope={navigatorSourceScope?.length === 0}
              residentEvents={Object.values(laneEvents).flat()}
              viewportEvent={timelineViewportEvent}
              lanes={lanes.slice(0, laneCount).map((lane) => {
                const sources = effectiveLaneSources(lane, filters);
                return {
                  id: lane.id,
                  label: lane.label,
                  sources: sources ?? [],
                  allSources: sources == null,
                  emptySourceScope: sources?.length === 0,
                };
              })}
              onSeekSeq={async (seq, target) => {
                const targetLane =
                  visibleLaneForSource(target?.source) ??
                  visibleLaneWithResidentSeq(seq);
                if (!targetLane) {
                  throw new Error(
                    "Timeline target is outside visible lanes; context not broadened",
                  );
                }
                const result = await seekToSeq(seq, {
                  laneId: targetLane.id,
                  sources: targetLane.sources,
                });
                if (result !== "found") {
                  throw new Error(
                    result === "hidden_by_filter"
                      ? "Timeline target is hidden by current filters"
                      : "Timeline target is no longer present",
                  );
                }
              }}
            />
            {!merged && linkMode === "align_time" ? (
              <span
                className="log-explorer__badge"
                data-testid="aligned-time-axis"
              >
                Shared exact-time rows · {alignedSlotCount} resident slots ·
                blank cells mean no event at that timestamp
              </span>
            ) : null}
            {!merged && linkMode === "align_time" && gaps.length > 0 && (
              <span className="log-explorer__badge log-explorer__badge--warn">
                {gaps.length} coarse gap region{gaps.length === 1 ? "" : "s"}
              </span>
            )}
          </div>
          <ComparisonBar
            view={comparison}
            merged={merged}
            multiple={laneCount > 1}
            active={detail}
            onMode={switchLayout}
            canSplit={maxLaneCount >= 2}
            onCompose={() => {
              if (laneCount === 1 && maxLaneCount >= 2) configureLanes(2);
              openLaneEditor();
            }}
            onJump={(event) => {
              inspectComparedEvent(event);
              setSelected(new Set([event.seq]));
            }}
          />
          <div
            className={`log-explorer__lane-grid log-explorer__lane-grid--${displayLanes.length}`}
          >
            {displayLanes.map((lane) => {
              const laneTime = laneTimeStates[lane.id] ?? {
                status: "unloaded",
                quality: null,
              };
              const laneTimeLabel =
                laneTime.status === "loaded" && laneTime.quality != null
                  ? timeQualityLabel(laneTime.quality)
                  : laneTime.status === "empty"
                    ? "time unavailable · no matching events"
                    : laneTime.status === "error"
                      ? "time unavailable · load failed"
                      : "time unavailable · loading";
              const cursor = merged ? undefined : laneCursors[lane.id];
              const paging = merged ? undefined : lanePaging[lane.id];
              const matched = laneMatched[lane.id];
              const countState = laneCountStates[lane.id];
              const boundaryLabel =
                cursor == null || laneTime.status === "unloaded"
                  ? null
                  : laneTime.status === "error"
                    ? "Paging unavailable"
                    : !cursor.hasOlder && !cursor.hasNewer
                      ? matched == null
                        ? countState === "error"
                          ? "Exact match count unavailable"
                          : "Exact match count pending"
                        : matched === 0
                          ? "No matching logs"
                          : "All matched logs loaded"
                      : !cursor.hasOlder
                        ? "Start of matched logs"
                        : !cursor.hasNewer
                          ? "End of matched logs"
                          : null;
              const boundaryTitle =
                boundaryLabel === "Start of matched logs"
                  ? "This lane is at the first event matching its sources and active filters."
                  : boundaryLabel === "End of matched logs"
                    ? "This lane is at the last event matching its sources and active filters."
                    : boundaryLabel === "All matched logs loaded"
                      ? matched == null
                        ? "All matching events for this lane are in the resident window."
                        : `All ${matched} events matching this lane are in the resident window.`
                      : boundaryLabel === "Exact match count pending"
                        ? "The bounded evidence rows are ready; the exact match count is still loading."
                        : boundaryLabel === "Exact match count unavailable"
                          ? "The bounded evidence rows are ready, but the exact match count could not be loaded."
                          : boundaryLabel === "No matching logs"
                            ? "No events match this lane's sources and active filters."
                            : boundaryLabel === "Paging unavailable"
                              ? "This lane did not load, so its paging boundaries are unknown."
                              : undefined;
              return (
                <section
                  key={lane.id}
                  className={[
                    "log-explorer__lane",
                    focusLaneId === lane.id ? "log-explorer__lane--focus" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  data-lane-id={lane.id}
                  data-focused={focusLaneId === lane.id ? "true" : "false"}
                  data-time-status={merged ? undefined : laneTime.status}
                  data-time-quality={
                    merged ? timeQuality : (laneTime.quality ?? "unavailable")
                  }
                >
                  {merged ? (
                    <div className="log-explorer__lane-header log-compare__merged">
                      <strong>
                        {comparison.chronological
                          ? "Recorded time · UTC"
                          : "Sequence order"}
                      </strong>
                      <span>Loaded pages only · overlaps counted once</span>
                      {!comparison.chronological && (
                        <span>Shared time unavailable</span>
                      )}
                      {visibleLanes.some(
                        ({ id }) =>
                          laneTimeStates[id]?.status === "error" ||
                          lanePaging[id]?.error,
                      ) && (
                        <span role="alert">
                          Some lanes failed. Retry in Side by side.
                        </span>
                      )}
                      {visibleLanes.some(
                        ({ id }) => laneCursors[id]?.hasOlder,
                      ) && (
                        <button
                          type="button"
                          className="log-explorer__btn"
                          onClick={() => {
                            for (const { id } of visibleLanes) {
                              if (laneCursors[id]?.hasOlder)
                                void loadOlderLane(id);
                            }
                          }}
                        >
                          Older
                        </button>
                      )}
                      {visibleLanes.some(
                        ({ id }) => laneCursors[id]?.hasNewer,
                      ) && (
                        <button
                          type="button"
                          className="log-explorer__btn"
                          onClick={() => void loadMore()}
                        >
                          Newer
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="log-explorer__lane-header">
                      <strong>{lane.label}</strong>
                      <span
                        className={`log-explorer__badge ${
                          laneTime.quality === "order_only" ||
                          laneTime.quality == null
                            ? "log-explorer__badge--warn"
                            : ""
                        }`}
                      >
                        {laneTimeLabel}
                      </span>
                      <span
                        className={`log-explorer__chat-preview ${
                          busy && laneMatched[lane.id] == null
                            ? "log-explorer__loading-inline"
                            : ""
                        }`}
                        data-testid={`lane-count-${lane.id}`}
                        aria-live="polite"
                      >
                        {laneMatchedHint(lane.id)}
                        {focusLaneId === lane.id ? " · focused" : ""}
                      </span>
                      {enabledSuppressionTemplateIds.length > 0 ||
                      lensSuspended ? (
                        <span
                          className="log-explorer__chat-preview"
                          data-testid={`noise-lens-disclosure-lane-${lane.id}`}
                          role="note"
                        >
                          {noiseLensDisclosureText}
                        </span>
                      ) : null}
                    </div>
                  )}
                  <div
                    className="log-explorer__col-header-viewport"
                    data-testid={`log-explorer-col-header-viewport-${lane.id}`}
                  >
                    <div
                      className="log-explorer__col-headers"
                      data-testid={`log-explorer-col-headers-${lane.id}`}
                      role="row"
                      aria-label={`${lane.label} column headings`}
                      style={{
                        gridTemplateColumns: columnGridTemplate,
                        transform: `translateX(-${laneScrollLeft[lane.id] ?? 0}px)`,
                      }}
                    >
                      {EVENT_COLUMNS.map((col) => (
                        <div
                          key={col.label}
                          className="log-explorer__col-header"
                          role="columnheader"
                        >
                          <span>{col.label}</span>
                          <button
                            type="button"
                            className="log-explorer__col-resizer"
                            data-testid={`col-resize-${lane.id}-${col.index}`}
                            aria-label={`Resize ${col.label} column for ${lane.label}`}
                            title="Drag or use ← → to resize every visible lane"
                            onMouseDown={(e) => {
                              e.preventDefault();
                              colDragRef.current = {
                                index: col.index,
                                startX: e.clientX,
                                startW: colWidths[col.index],
                              };
                              document.body.style.cursor = "col-resize";
                              document.body.style.userSelect = "none";
                            }}
                            onKeyDown={(e) => {
                              if (e.key === "ArrowLeft") {
                                e.preventDefault();
                                setColWidths((w) =>
                                  resizeCol(w, col.index, -0.5),
                                );
                              } else if (e.key === "ArrowRight") {
                                e.preventDefault();
                                setColWidths((w) =>
                                  resizeCol(w, col.index, 0.5),
                                );
                              }
                            }}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                  {boundaryLabel === "Start of matched logs" ? (
                    <div
                      className="log-explorer__lane-paging log-explorer__lane-paging--upper"
                      data-testid={`lane-boundary-start-${lane.id}`}
                      aria-live="polite"
                      aria-label={`${lane.label} upper paging boundary`}
                    >
                      <span
                        className="log-explorer__paging-boundary"
                        title={boundaryTitle}
                      >
                        {boundaryLabel}
                      </span>
                    </div>
                  ) : null}
                  <VirtualizedEventList
                    events={
                      merged ? comparison.events : (laneEvents[lane.id] ?? [])
                    }
                    alignedRows={
                      !merged && linkMode === "align_time"
                        ? alignedRowsByLane[lane.id]
                        : undefined
                    }
                    linkedScrollCoordinator={
                      !merged && linkMode === "align_time"
                        ? alignedScrollCoordinator
                        : undefined
                    }
                    linkedScrollId={
                      !merged && linkMode === "align_time" ? lane.id : undefined
                    }
                    alignedLaneId={
                      !merged && linkMode === "align_time" ? lane.id : undefined
                    }
                    onAlignedRowHeights={
                      !merged && linkMode === "align_time"
                        ? recordAlignedRowHeights
                        : undefined
                    }
                    onHorizontalScroll={(scrollLeft) =>
                      setLaneScrollLeft((current) =>
                        current[lane.id] === scrollLeft
                          ? current
                          : { ...current, [lane.id]: scrollLeft },
                      )
                    }
                    timeQuality={timeQuality}
                    selected={selected}
                    highlight={highlight}
                    matchExcerpts={findExcerpts}
                    filterKeyword={filters.keyword}
                    density={density}
                    lineMode={lineMode}
                    metadataPresentation={metadataPresentation}
                    fieldEmphasis={fieldEmphasis}
                    previewLines={previewLines}
                    colWidths={colWidths}
                    expandedSeqs={expandedSeqs}
                    onToggleExpand={toggleExpand}
                    scrollToSeq={
                      merged
                        ? mergedScrollSeq
                        : (laneScrollSeq[lane.id] ?? null)
                    }
                    focusToSeq={
                      bookmarkFocusTarget &&
                      (merged || bookmarkFocusTarget.laneId === lane.id)
                        ? bookmarkFocusTarget.seq
                        : null
                    }
                    onFocusToSeq={(seq) =>
                      setBookmarkFocusTarget((pending) =>
                        pending &&
                        (merged || pending.laneId === lane.id) &&
                        pending.seq === seq
                          ? null
                          : pending,
                      )
                    }
                    onRowClick={onRowClick}
                    onViewportAnchor={(event) => {
                      const { seq, ts, timeQuality } = event;
                      setTimelineViewportEvent((previous) =>
                        previous?.seq === seq &&
                        previous.ts === ts &&
                        previous.timeQuality === timeQuality
                          ? previous
                          : { seq, ts, timeQuality },
                      );
                      const anchorLane = merged
                        ? comparison.laneFor.get(event.seq)
                        : lane.id;
                      if (!anchorLane) return;
                      const anchor = investigationEventRef(corpusId, event);
                      setLaneViewportAnchors((current) => {
                        const previous = current[anchorLane];
                        return previous &&
                          previous.seq === anchor.seq &&
                          previous.source === anchor.source &&
                          previous.timestampHint === anchor.timestampHint &&
                          previous.timeQualityHint === anchor.timeQualityHint
                          ? current
                          : { ...current, [anchorLane]: anchor };
                      });
                    }}
                    onNearTop={
                      merged ? undefined : () => void loadOlderLane(lane.id)
                    }
                    onNearBottom={
                      merged ? undefined : () => void loadMoreLane(lane.id)
                    }
                  />
                  {paging?.error ? (
                    <div
                      className="log-explorer__lane-page-error"
                      role="alert"
                      data-testid={`lane-page-error-${lane.id}`}
                    >
                      <span>
                        Could not load {paging.failedDirection ?? "adjacent"}{" "}
                        events: {paging.error}
                      </span>
                      <button
                        type="button"
                        className="log-explorer__btn"
                        onClick={() =>
                          paging.failedDirection === "older"
                            ? void loadOlderLane(lane.id)
                            : void loadMoreLane(lane.id)
                        }
                      >
                        Retry
                      </button>
                    </div>
                  ) : null}
                  {paging?.loading ||
                  (boundaryLabel &&
                    boundaryLabel !== "Start of matched logs") ? (
                    <div
                      className="log-explorer__lane-paging"
                      data-testid={`lane-paging-${lane.id}`}
                      aria-live="polite"
                      aria-label={`${lane.label} paging status`}
                    >
                      {boundaryLabel &&
                      boundaryLabel !== "Start of matched logs" ? (
                        <span
                          className="log-explorer__paging-boundary"
                          title={boundaryTitle}
                        >
                          {boundaryLabel}
                        </span>
                      ) : null}
                      {paging?.loading ? (
                        <span className="log-explorer__paging-loading">
                          Loading {paging.loading}…
                        </span>
                      ) : null}
                    </div>
                  ) : null}
                </section>
              );
            })}
          </div>
          {detail && (
            <div
              className="log-explorer__detail"
              data-testid="log-explorer-detail"
              style={{ height: detailH, maxHeight: detailH }}
              role="region"
              aria-label={`Complete event inspector for sequence ${detail.seq}`}
            >
              <div
                className="log-explorer__detail-resize"
                data-testid="detail-resize-handle"
                role="separator"
                aria-orientation="horizontal"
                aria-label="Resize event inspector"
                tabIndex={0}
                onMouseDown={(e) => {
                  e.preventDefault();
                  detailDragRef.current = {
                    startY: e.clientY,
                    startH: detailH,
                  };
                  document.body.style.cursor = "row-resize";
                  document.body.style.userSelect = "none";
                }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowUp") {
                    e.preventDefault();
                    setDetailH((h) => Math.min(640, h + 20));
                  } else if (e.key === "ArrowDown") {
                    e.preventDefault();
                    setDetailH((h) => Math.max(120, h - 20));
                  }
                }}
              />
              <div className="log-explorer__detail-toolbar">
                <strong>Event inspector · seq {detail.seq}</strong>
                <div
                  className="log-explorer__detail-representations"
                  role="group"
                  aria-label={`Event ${detail.seq} representation`}
                >
                  <button
                    type="button"
                    className="log-explorer__detail-representation"
                    aria-pressed={detailRepresentation === "formatted"}
                    onClick={() => void selectDetailRepresentation("formatted")}
                  >
                    Formatted
                  </button>
                  <button
                    type="button"
                    className="log-explorer__detail-representation"
                    aria-pressed={detailRepresentation === "original"}
                    onClick={() => void selectDetailRepresentation("original")}
                  >
                    Original (redacted)
                  </button>
                </div>
                <button
                  type="button"
                  className="log-explorer__btn"
                  data-testid="detail-copy"
                  aria-label={
                    detailRepresentation === "original"
                      ? `Copy stored Original (redacted) record ${detail.seq}`
                      : `Copy complete formatted event ${detail.seq}`
                  }
                  disabled={
                    detailRepresentation === "original" &&
                    !(
                      detailOriginal.status === "loaded" &&
                      detailOriginal.result.state === "available"
                    )
                  }
                  onClick={() => void copyDetailRepresentation()}
                >
                  Copy
                </button>
                <button
                  ref={suppressTemplateTriggerRef}
                  type="button"
                  className="log-explorer__btn"
                  disabled={
                    suppressionLoadState !== "ready" ||
                    detail.templateId == null
                  }
                  onClick={() => setSuppressTemplateId(detail.templateId)}
                >
                  Suppress template…
                </button>
                <button
                  type="button"
                  className="log-explorer__btn"
                  data-testid="detail-close"
                  onClick={closeDetail}
                >
                  Close inspector
                </button>
              </div>
              {detailRepresentation === "formatted" ? (
                <>
                  <EventPair
                    view={comparison}
                    active={detail}
                    selected={selected}
                    onInspect={inspectComparedEvent}
                    onPair={(a, b) => setSelected(new Set([a.seq, b.seq]))}
                  />
                  <dl
                    className="log-explorer__detail-metadata"
                    data-testid="detail-metadata"
                  >
                    <div>
                      <dt>Event</dt>
                      <dd>seq {detail.seq}</dd>
                    </div>
                    <div>
                      <dt>Time</dt>
                      <dd>
                        {formatEventTimeTitle(
                          detail.ts,
                          detail.timeQuality,
                        )}
                        {detail.timeQuality === "order_only" ? (
                          <span className="log-explorer__detail-time-guidance">
                            {detail.unresolvedLocalTimestamp ? (
                              <>
                                Source timestamp{" "}
                                {detail.unresolvedLocalTimestamp}; timezone
                                unresolved.{" "}
                                <button
                                  type="button"
                                  className="log-explorer__inline-action"
                                  aria-haspopup="dialog"
                                  onClick={(event) => {
                                    timeResolutionTriggerRef.current =
                                      event.currentTarget;
                                    setTimeResolutionOpen(true);
                                  }}
                                >
                                  Resolve time…
                                </button>{" "}
                                to enable timeline alignment.
                              </>
                            ) : detail.timestampProvenance ===
                              "legacy_unknown" ? (
                              <>
                                This legacy event predates retained timestamp
                                provenance and cannot be safely upgraded.
                                Re-import the original log files with the current
                                build.
                              </>
                            ) : (
                              <>
                                The source did not provide usable calendar time;
                                this event can only be ordered by sequence.
                              </>
                            )}
                          </span>
                        ) : null}
                      </dd>
                    </div>
                    <div>
                      <dt>Source</dt>
                      <dd>{detail.source}</dd>
                    </div>
                    <div>
                      <dt>Level</dt>
                      <dd className={levelClass(detail.level)}>
                        {detail.level}
                      </dd>
                    </div>
                    <div>
                      <dt>Source severity</dt>
                      <dd>{detail.sourceSeverity == null ? "Not recorded" : JSON.stringify(detail.sourceSeverity)}</dd>
                    </div>
                    <div>
                      <dt>Severity mapping</dt>
                      <dd>{detail.severityNumber == null ? "No numeric mapping" : `OTel ${detail.severityNumber}`} · {detail.severityText ?? "No source label"}{detail.severityInferred ? " · inferred" : ""}</dd>
                    </div>
                    <div>
                      <dt>Severity provenance</dt>
                      <dd>{detail.provenance ?? "legacy_unknown"}</dd>
                    </div>
                    <div>
                      <dt>Service</dt>
                      <dd>{detail.service ?? "—"}</dd>
                    </div>
                    <div>
                      <dt>Host</dt>
                      <dd>{detail.host ?? "—"}</dd>
                    </div>
                    <div>
                      <dt>Template</dt>
                      <dd>{detail.templateId}</dd>
                    </div>
                    <div>
                      <dt>Trace</dt>
                      <dd>{detail.traceId ?? "—"}</dd>
                    </div>
                  </dl>
                  <pre
                    className="log-explorer__detail-message"
                    data-testid="detail-message"
                    tabIndex={0}
                    aria-label={`Complete redacted message for event ${detail.seq}`}
                  >
                    {detail.message}
                  </pre>
                </>
              ) : (
                <div
                  className="log-explorer__detail-original"
                  data-testid="detail-original"
                  aria-live="polite"
                >
                  {detailOriginal.status === "loading" ? (
                    <p className="log-explorer__detail-state" role="status">
                      Loading Original (redacted)…
                    </p>
                  ) : detailOriginal.status === "error" ? (
                    <div
                      className="log-explorer__detail-state log-explorer__detail-state--error"
                      role="alert"
                    >
                      <span>
                        Could not load Original (redacted):{" "}
                        {detailOriginal.message}
                      </span>
                      <button
                        type="button"
                        className="log-explorer__btn"
                        onClick={() =>
                          void selectDetailRepresentation("original")
                        }
                      >
                        Retry
                      </button>
                    </div>
                  ) : detailOriginal.status === "loaded" &&
                    detailOriginal.result.state === "unavailable" ? (
                    <p
                      className="log-explorer__detail-state"
                      data-testid="detail-original-unavailable"
                    >
                      {detailOriginal.result.reason}
                    </p>
                  ) : detailOriginal.status === "loaded" &&
                    detailOriginal.result.state === "available" ? (
                    <>
                      <div
                        className="log-explorer__detail-notices"
                        data-testid="detail-original-notices"
                      >
                        <p>
                          This is the stored source record after secret
                          redaction and documented encoding or line-ending
                          normalization. Unredacted source bytes are not shown.
                        </p>
                        <p>
                          {detailOriginal.result.storedCharCount.toLocaleString()}{" "}
                          stored characters from{" "}
                          {detailOriginal.result.redactedCharCount.toLocaleString()}{" "}
                          redacted characters ·{" "}
                          {detailOriginal.result.sourceByteCount.toLocaleString()}{" "}
                          source bytes.
                        </p>
                        {detailOriginal.result.redactionApplied ? (
                          <p role="note">
                            Sensitive value patterns were replaced during
                            ingest.
                          </p>
                        ) : null}
                        {detailOriginal.result.truncated ? (
                          <p role="note">
                            This record exceeded the storage bound; its suffix
                            is unavailable.
                          </p>
                        ) : null}
                        {detailOriginal.result.encodingNormalized ? (
                          <p role="note">
                            Invalid UTF-8 was normalized with replacement
                            characters during ingest.
                          </p>
                        ) : null}
                      </div>
                      <pre
                        className="log-explorer__detail-message log-explorer__detail-message--original"
                        data-testid="detail-original-message"
                        tabIndex={0}
                        aria-label={`Stored Original (redacted) record for event ${detail.seq}`}
                      >
                        {detailOriginal.result.text}
                      </pre>
                    </>
                  ) : null}
                </div>
              )}
              {(nextCursor != null ||
                Object.values(laneCursors).some((c) => c.afterSeq != null)) && (
                <button
                  type="button"
                  className="log-explorer__btn"
                  data-testid="load-more-all-lanes"
                  onClick={() => void loadMore()}
                >
                  Load more{laneCount > 1 ? " (all lanes)" : ""}
                </button>
              )}
            </div>
          )}
        </main>

        {breakpoint !== "narrow" && !chatCollapsed && (
          <div
            className="log-explorer__splitter"
            data-testid="splitter-chat"
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize chat"
            style={{ gridColumn: 4 }}
            onMouseDown={startDrag("chat")}
          />
        )}

        <LinkedChatRail
          corpusId={corpusId}
          corpusName={summary?.name ?? corpusId.slice(0, 8)}
          agentContext={agentContext}
          onApplyNav={applyNav}
          visible={investigationMode === "chat"}
          modeControl={investigationModeControl}
          externalDraftRequest={chatDraftRequest}
          compactLayout={breakpoint === "narrow"}
          collapsed={breakpoint !== "narrow" && chatCollapsed}
          desktopGridColumn={breakpoint === "narrow" ? undefined : 5}
          developerMode={import.meta.env.MODE === "development"}
          onRailSummary={handleRailSummary}
          onToggleCollapsed={() => setChatCollapsed((collapsed) => !collapsed)}
          onRequestClose={() => {
            setNarrowChatOpen(false);
            queueMicrotask(() => narrowChatToggleRef.current?.focus());
          }}
        />
        <ActivityRail
          visible={investigationMode === "activity"}
          modeControl={investigationModeControl}
          compactLayout={breakpoint === "narrow"}
          desktopGridColumn={breakpoint === "narrow" ? undefined : 5}
          clientClock={clientIncidentClock}
          openedAtMs={explorerOpenedAtRef.current}
          log={activityLog}
          importOmittedUpdates={importOmittedUpdates}
          mode={activity.mode}
          onModeChange={activity.setMode}
          developerDetail={activity.developerDetail}
          onDeveloperDetailChange={activity.setDeveloperDetail}
          collapsed={breakpoint !== "narrow" && chatCollapsed}
          onToggleCollapsed={() =>
            setChatCollapsed((collapsed) => !collapsed)
          }
          onRequestClose={() => {
            setNarrowChatOpen(false);
            queueMicrotask(() => narrowChatToggleRef.current?.focus());
          }}
        />
        <EvidencePanel
          visible={investigationMode === "investigation"}
          modeControl={investigationModeControl}
          items={evidenceItems}
          findings={findingItems}
          proposedFindings={proposedFindingItems}
          proposedReportSections={proposedReportSectionItems}
          notes={noteItems}
          bookmarks={bookmarkItems}
          preview={evidencePreview}
          viewPreview={findingViewPreview}
          proposalPreview={proposalPreview}
          reportPreview={reportPreview}
          reportBusy={reportBusy}
          reportError={reportError}
          busy={investigationBusy || investigationLoadState === "loading"}
          error={investigationError}
          compactLayout={breakpoint === "narrow"}
          collapsed={breakpoint !== "narrow" && chatCollapsed}
          desktopGridColumn={breakpoint === "narrow" ? undefined : 5}
          onPreview={(item) => void previewInvestigationEvidence(item)}
          onReveal={(item) => void revealInvestigationEvidence(item)}
          onPreviewFindingView={(item) =>
            void previewInvestigationFindingView(item)
          }
          onApplyFindingView={(preview) =>
            void applyInvestigationFindingView(preview)
          }
          onRecomputeFindingView={(item) =>
            void recomputeInvestigationFindingView(item)
          }
          onEditFinding={openEditFinding}
          onEditNote={openEditNote}
          onActivateBookmark={(item) => {
            const bookmark = bookmarks.find(
              (candidate) => candidate.id === item.id,
            );
            if (bookmark) void activateBookmark(bookmark);
          }}
          onAcceptProposedFinding={(input) =>
            void acceptProposedFinding(input)
          }
          onDismissProposedFinding={(id) => void dismissProposedFinding(id)}
          onPreviewProposedFinding={(item) => previewProposedFinding(item)}
          onAcceptProposedReportSection={(input) =>
            void acceptProposedReportSection(input)
          }
          onDismissProposedReportSection={(proposalId, reason) =>
            void dismissProposedReportSection(proposalId, reason)
          }
          onOpenReport={() => void assembleReport()}
          reportUnavailableReason={
            investigation
              ? null
              : "No investigation yet — save evidence from selected rows first"
          }
          onEditReportSection={openReportSectionEditor}
          onExportReport={(trigger) => {
            reportExportTriggerRef.current = trigger;
            setReportExportOpen(true);
          }}
          onReloadInvestigation={() => void reloadActiveInvestigation()}
          onClearPreview={() => setEvidencePreview(null)}
          onClearViewPreview={() => {
            setFindingViewPreview(null);
            setProposalPreview(null);
          }}
          onClearReport={() => {
            reportAssembleRequestRef.current += 1;
            reportPreviewOpenRef.current = false;
            adoptReportPreview(null);
            setReportBusy(false);
            setReportError(null);
            setReportExportOpen(false);
          }}
          onToggleCollapsed={() => setChatCollapsed((collapsed) => !collapsed)}
          onRequestClose={() => {
            setNarrowChatOpen(false);
            queueMicrotask(() => narrowChatToggleRef.current?.focus());
          }}
        />
      </div>

      {saveEvidenceOpen ? (
        <SaveEvidenceDialog
          eventCount={selectedEvidenceRefs()?.eventRefs.length ?? 0}
          sourceCount={
            new Set(
              (selectedEvidenceRefs()?.eventRefs ?? []).map(
                (eventRef) => eventRef.source,
              ),
            ).size
          }
          defaultTitle={
            selected.size === 1
              ? `Evidence · seq ${[...selected][0]}`
              : `Evidence · ${selected.size} selected events`
          }
          busy={investigationBusy}
          error={investigationError}
          triggerRef={saveEvidenceTriggerRef}
          onSave={(title) => void saveSelectedEvidence(title)}
          onDismiss={() => setSaveEvidenceOpen(false)}
        />
      ) : null}

      {createInvestigationItem ? (
        <CreateInvestigationItemDialog
          type={createInvestigationItem}
          eventCount={selectedEvidenceRefs()?.eventRefs.length ?? 0}
          sourceCount={
            new Set(
              (selectedEvidenceRefs()?.eventRefs ?? []).map(
                (eventRef) => eventRef.source,
              ),
            ).size
          }
          busy={investigationBusy}
          error={investigationError}
          triggerRef={investigationAddTriggerRef}
          onSave={(draft) => void saveInvestigationItem(draft)}
          onDismiss={() => setCreateInvestigationItem(null)}
        />
      ) : null}

      {editInvestigationItem ? (
        <CreateInvestigationItemDialog
          type={editInvestigationItem.type}
          initialDraft={
            editInvestigationItem.type === "finding"
              ? {
                  type: "finding",
                  kind: editInvestigationItem.item.kind,
                  lifecycle: editInvestigationItem.item.lifecycle,
                  title: editInvestigationItem.item.title,
                  body: editInvestigationItem.item.whyItMatters,
                }
              : {
                  type: "note",
                  title: editInvestigationItem.item.title,
                  body: editInvestigationItem.item.body,
                }
          }
          eventCount={editEvidenceRefs.length}
          sourceCount={
            new Set(editEvidenceRefs.map((eventRef) => eventRef.source)).size
          }
          busy={investigationBusy}
          error={investigationError}
          triggerRef={investigationEditTriggerRef}
          onSave={(draft) => void saveEditedInvestigationItem(draft)}
          onDismiss={() => setEditInvestigationItem(null)}
        />
      ) : null}

      {reportSectionEditor ? (
        <ReportSectionEditorDialog
          kind={reportSectionEditor.kind}
          initialBody={reportSectionEditor.initialBody}
          busy={investigationBusy}
          error={investigationError}
          triggerRef={reportSectionTriggerRef}
          onSave={(body) => void saveReportSection(body)}
          onDismiss={() => setReportSectionEditor(null)}
        />
      ) : null}

      {reportExportOpen && reportPreview ? (
        <InvestigationReportExportDialog
          preview={reportPreview}
          triggerRef={reportExportTriggerRef}
          onDismiss={() => setReportExportOpen(false)}
        />
      ) : null}

      {suppressTemplateId != null && suppressionDocument ? (
        <SuppressTemplateDialog
          corpusId={corpusId}
          templateId={suppressTemplateId}
          policyRevision={suppressionDocument.revision}
          narrow={breakpoint === "narrow"}
          triggerRef={suppressTemplateTriggerRef}
          onReloadPolicy={async () => {
            const document = await refreshSuppressionPolicy();
            return document.revision;
          }}
          onActivated={async () => {
            await refreshSuppressionPolicy();
            setStatus(
              `Noise rule activated for template ${suppressTemplateId}; Explorer and linked analysis refreshed`,
            );
          }}
          onDismiss={() => setSuppressTemplateId(null)}
        />
      ) : null}

      {diagnostic && summary ? (
        <LogDiagnosticDialog
          corpus={summary}
          activeView={diagnostic.activeView}
          suppressionPolicy={diagnostic.suppressionPolicy}
          environment={diagnostic.environment}
          currentStatus={null}
          onDismiss={closeDiagnostics}
        />
      ) : null}

      {timeResolutionOpen ? (
        <ExplorerTimeResolutionDialog
          corpusId={corpusId}
          triggerRef={timeResolutionTriggerRef}
          onDismiss={() => setTimeResolutionOpen(false)}
        />
      ) : null}

      {loggingQualityOpen ? (
        <LoggingQualityPanel
          corpusId={corpusId}
          open={loggingQualityOpen}
          onDismiss={() => setLoggingQualityOpen(false)}
          onActivity={recordActivity}
          onShowInExplorer={(plan) => {
            const nextLanes = plan.lanes.slice(0, 4).map((lane, i) => ({
              id: lane.id || `lane-${i}`,
              label: lane.label,
              sources: [...lane.sources],
            }));
            if (nextLanes.length < 1) {
              setStatus(
                plan.note ??
                  "Logging quality evidence could not be applied to lanes.",
              );
              return;
            }
            setPreferredLaneCount(nextLanes.length);
            setLaneCount(Math.min(nextLanes.length, maxLaneCount));
            setLanes(nextLanes);
            saveLanes(corpusId, nextLanes);
            setLoggingQualityOpen(false);
            setStatus(
              plan.note ??
                `Logging quality · ${nextLanes.length} evidence lane${
                  nextLanes.length === 1 ? "" : "s"
                }`,
            );
          }}
        />
      ) : null}

      <div className="log-explorer__status" role="status">
        {error ? `Error: ${error}` : status}
        {findSearching
          ? findCancelling
            ? " · cancelling Find"
            : status === "Find is still running · try Cancel again"
              ? ""
              : " · searching"
          : findLocating
            ? " · locating match"
            : busy
              ? " · busy"
              : ""}
      </div>
    </div>
  );
}

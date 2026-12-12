import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type RefObject,
} from "react";
import { Composer } from "../Composer";
import { SessionContextBar } from "../SessionContextBar";
import { useMessageWindow } from "../../hooks/useMessageWindow";
import type { ChatSession, Msg } from "../../lib/session";
import {
  hostGetIndexStatus,
  hostOpenLogExplorer,
  hostOpenLogExplorerTarget,
  hostSuppressDeveloperActivityDetail,
  type BrandingDto,
  type ModelOptionDto,
} from "../../lib/host";
import { openPersistedLogCitation as openPersistedLogCitationCore } from "../../lib/citations";
import { IconPin } from "../icons";
import { StudioHome, StudioWelcome, type StudioHomeOptions } from "./StudioHome";
import { MessageRow } from "./MessageRow";
import { observeAnswer } from "../../lib/engine/answerMemory";
import { useActivityInspector } from "../../hooks/useActivityInspector";
import { buildActivityTurn } from "../../lib/activity/adapter";
import { mergeSettledActivityRecord } from "../../lib/activity/turnLifecycle";
import {
  fetchDeveloperTurnActivity,
  fetchTurnActivity,
} from "../../lib/engine/turnActivity";
import type {
  DeveloperDetailEvent,
  HostTurnActivityRecord,
} from "../../lib/activity/types";
import { subscribeDeveloperDetail } from "../../lib/activity/developerDetailBridge";
import { subscribeTurnActivityUpdate } from "../../lib/activity/turnActivityUpdateBridge";
import { ActivityToggle } from "../activity/ActivityToggle";
import { ActivityDrawer } from "../activity/ActivityDrawer";
import { ActivityDock } from "../activity/ActivityDock";
import { MAX_DOCK_WIDTH, MIN_DOCK_WIDTH } from "../../lib/activity/prefs";
import type {
  TriagePolicyMode,
  TriageTurnSelection,
} from "../../lib/triagePolicyV2";

export const MIN_CHAT_MAIN_WIDTH_PX = 400;
const ACTIVITY_DOCK_LAYOUT_GAP_PX = 1;

/** A dock is allowed only when it preserves the measured chat/composer width. */
export function canDockActivityInWidth(width: number | null): boolean {
  return (
    width != null &&
    Number.isFinite(width) &&
    width >=
      MIN_CHAT_MAIN_WIDTH_PX + MIN_DOCK_WIDTH + ACTIVITY_DOCK_LAYOUT_GAP_PX
  );
}

export type Starter = {
  label: string;
  outcome: string;
  prompt: string;
};

/** Empty-chat starter prompts — fill composer so the user can edit before send. */
const WORKSPACE_STARTERS: Starter[] = [
  {
    label: "How auth works",
    outcome: "Trace an implementation with citations",
    prompt: "How does authentication work in this workspace?",
  },
  {
    label: "Summarize files",
    outcome: "Synthesize authorized workspace sources",
    prompt:
      "Summarize the main topics in my allowlisted workspace files and cite sources.",
  },
  {
    label: "Remember this project",
    outcome: "Propose durable notes for review",
    prompt:
      "What durable facts should I remember about this project? Suggest notes I could save to memory.",
  },
];

const CONTEXT_SAFE_STARTERS: Starter[] = [
  {
    label: "Plan a technical task",
    outcome: "Turn an outcome and constraints into next steps",
    prompt:
      "Help me plan a technical task. Start by asking what outcome and constraints matter.",
  },
  {
    label: "Review context I add",
    outcome: "Analyze only files or notes I explicitly attach",
    prompt:
      "Help me analyze the files or notes I choose to attach to this chat. Cite only context you can actually access.",
  },
  {
    label: "Draft a careful note",
    outcome: "Separate supplied facts from uncertainty",
    prompt:
      "Help me draft a concise project note from facts I provide. Clearly mark uncertain statements.",
  },
];

/** Open a host-authored log citation via exact-nav; never substitutes corpus (#698). */
export async function openPersistedLogCitation(
  sourceId: string,
  corpusId: string | undefined,
  showUnavailable: (sourceId: string, message: string) => void,
): Promise<boolean> {
  return openPersistedLogCitationCore(
    sourceId,
    corpusId,
    showUnavailable,
    hostOpenLogExplorer,
    (id, target) => hostOpenLogExplorerTarget(id, target),
  );
}

export type ChatPaneProps = {
  branding: BrandingDto;
  studioHome?: StudioHomeOptions;
  studioWorkspaceRoots?: readonly string[];
  onStudioMemorySaved?: () => void;
  openChatSessions: ChatSession[];
  resolvedSessionId: string;
  messages: Msg[];
  visibleMessages: Msg[];
  isFolded: boolean;
  hiddenCount: number;
  compactKeep: number;
  hiddenPreview: string;
  showFullHistory: boolean;
  setShowFullHistory: (v: boolean) => void;
  openChatCtxMenu: (e: ReactMouseEvent, id: string) => void;
  createSession: () => void;
  setPane: (
    p: "archive" | "source" | "chat" | "memory" | "compose" | "help",
  ) => void;
  setMemoryPath?: (p: string | null) => void;
  openCompositionFromMemoryId?: (sourceId: string) => void;
  /** Route a canonical help:// citation to the bundled Help pane. */
  onOpenHelpCitation?: (locator: string) => void;
  chatScrollRef: RefObject<HTMLDivElement | null>;
  onChatScroll: () => void;
  /**
   * When true, the user is detached from the transcript bottom.
   * Label is neutral unless `hasNewResponseBelow` is also true (#696).
   */
  showJumpToLatest: boolean;
  /** True only when assistant content arrived while detached (#696). */
  hasNewResponseBelow: boolean;
  scrollChatToBottom: (b?: ScrollBehavior) => void;
  busy: boolean;
  turnStartedAt: number | null;
  effectiveChatModel: string | null | undefined;
  effectiveModelKey: string;
  modelOptions: ModelOptionDto[];
  setSessionModel: (key: string) => void;
  setAppDefaultModel: (key: string) => void;
  onSubmit: (
    text: string,
    userSelection?: string,
    triage?: TriageTurnSelection,
  ) => Promise<boolean>;
  onStop: () => void;
  preflightBlocking: boolean;
  /**
   * A launch-critical provider probe is configured but has never run (#746).
   * Never blocks conversation — it only stops the home presenting readiness
   * that nothing has measured.
   */
  providerUnverified?: boolean;
  openSettings: (section?: "health" | "workspace" | "ai" | "connectors" | "skills") => void;
  setSourcePath: (p: string | null) => void;
  setSourceContent: (c: string) => void;
  /** Session skill pin (#343). */
  pinnedSkillId?: string | null;
  onPinnedSkillChange?: (skillId: string | null) => void;
  /** One imported log corpus explicitly attached to this chat (#695). */
  linkedCorpusId?: string | null;
  /** Host validation/persistence of a corpus attachment is in flight. */
  contextMutationPending?: boolean;
  onLinkedCorpusChange?: (corpusId: string | null) => Promise<void> | void;
  /** Optional guided setup catalog (#447) — never required. */
  onOpenGuidedSetup?: () => void;
  /** Start a specific wizard by id (empty-state cards). */
  onStartWizard?: (wizardId: string) => void;
  /** Whether current configuration authorizes at least one workspace root. */
  hasAuthorizedWorkspaceContent?: boolean;
  /** External composer seed from wizard completion. */
  externalSeedRequest?: { id: number; text: string } | null;
  /** Draft for the active conversation, owned above the pane switch. */
  draft?: string;
  onDraftChange?: (text: string) => void;
  /** Retire a spent wizard seed so a remount cannot replay it. */
  onSeedConsumed?: (seedId: number) => void;
  /** Re-test native tool support for one exact provider/model pair (#650). */
  onRetryModelTools?: (model: ModelOptionDto) => Promise<void> | void;
};

/** Chat tabpanel: session tabs + transcript + composer (#146). */
export function ChatPane(props: ChatPaneProps) {
  const {
    branding,
    openChatSessions,
    resolvedSessionId,
    messages,
    visibleMessages,
    isFolded,
    hiddenCount,
    compactKeep,
    hiddenPreview,
    showFullHistory,
    setShowFullHistory,
    openChatCtxMenu,
    createSession,
    setPane,
    chatScrollRef,
    onChatScroll,
    showJumpToLatest,
    hasNewResponseBelow,
    scrollChatToBottom,
    busy,
    turnStartedAt,
    effectiveChatModel,
    effectiveModelKey,
    modelOptions,
    setSessionModel,
    setAppDefaultModel,
    onSubmit,
    onStop,
    pinnedSkillId = null,
    onPinnedSkillChange,
    linkedCorpusId = null,
    contextMutationPending = false,
    onLinkedCorpusChange,
    preflightBlocking,
    providerUnverified = false,
    openSettings,
    setSourcePath,
    setSourceContent,
    setMemoryPath,
    openCompositionFromMemoryId,
    onOpenHelpCitation,
    onOpenGuidedSetup,
    onStartWizard,
    hasAuthorizedWorkspaceContent = false,
    externalSeedRequest = null,
    draft,
    onDraftChange,
    onSeedConsumed,
    onRetryModelTools,
  } = props;

  const windowed = useMessageWindow(visibleMessages, chatScrollRef);
  const [seedRequest, setSeedRequest] = useState<{
    id: number;
    text: string;
  } | null>(null);
  const [triageMode, setTriageMode] =
    useState<TriagePolicyMode>("standard");

  // Policy choice is intentionally ephemeral and defaults safely for every
  // conversation/corpus. Changing it performs no preflight or provider work.
  useEffect(() => {
    setTriageMode("standard");
  }, [resolvedSessionId, linkedCorpusId]);

  // A linked log chat already has an explicit triage scope, even before
  // the first turn. Keep its existing context and composer together.
  const home =
    messages.length === 0 && !linkedCorpusId ? props.studioHome : undefined;
  const [logCount, setLogCount] = useState<number | null>();
  const fillStarter = (prompt: string) => {
    setSeedRequest({ id: Date.now(), text: prompt });
  };

  // Wizard / parent seed takes precedence when id changes.
  const effectiveSeed = externalSeedRequest ?? seedRequest;
  const starters = hasAuthorizedWorkspaceContent
    ? WORKSPACE_STARTERS
    : CONTEXT_SAFE_STARTERS;
  const activeSession =
    openChatSessions.find((session) => session.id === resolvedSessionId) ??
    null;

  // Configuration IDs survive root changes. Bind the exact ordered roots
  // and the active session while the assistant is responding. Historic
  // messages alone cannot establish their original workspace.
  const roots = JSON.stringify(props.studioWorkspaceRoots ?? []);
  const workspace = props.studioHome?.workspaceName;
  const memoryAllowed =
    hasAuthorizedWorkspaceContent &&
    !!activeSession &&
    !activeSession.archived &&
    !activeSession.trashed &&
    !linkedCorpusId &&
    !activeSession.linkedCorpusId &&
    !contextMutationPending;
  const answerScope = useMemo(
    () =>
      memoryAllowed && workspace && roots !== "[]" && resolvedSessionId
        ? { session: resolvedSessionId, workspace, roots }
        : null,
    [memoryAllowed, workspace, roots, resolvedSessionId],
  );
  const streamingId = messages.find((m) => m.role === "assistant" && m.streaming)?.id;
  const inStudio = Boolean(props.studioHome);
  useEffect(() => {
    if (inStudio && streamingId && resolvedSessionId) {
      observeAnswer(answerScope, resolvedSessionId, streamingId);
    }
  }, [inStudio, answerScope, resolvedSessionId, streamingId]);

  // Activity Inspector: a read-only observability layer over the turn the
  // host already ran. Nothing here participates in sending a message, and
  // with the mode Off no surface mounts at all.
  const chatBodyRef = useRef<HTMLDivElement>(null);
  const [chatBodyWidth, setChatBodyWidth] = useState<number | null>(null);
  const activityDockAllowed = canDockActivityInWidth(chatBodyWidth);
  const activity = useActivityInspector(
    resolvedSessionId,
    activityDockAllowed,
  );
  const [activityRecords, setActivityRecords] = useState<
    Record<string, HostTurnActivityRecord | null>
  >({});
  const [developerRecords, setDeveloperRecords] = useState<
    Record<string, DeveloperDetailEvent[]>
  >({});
  const developerDetailEnabledRef = useRef(activity.developerDetail);
  const previousDeveloperDetailRef = useRef(activity.developerDetail);
  const retiredSessionRef = useRef(false);
  const suppressedDeveloperMessageIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const body = chatBodyRef.current;
    if (!body) return;
    const updateWidth = () => {
      const width = body.getBoundingClientRect().width || body.clientWidth;
      if (width > 0) setChatBodyWidth(width);
    };
    updateWidth();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", updateWidth);
      return () => window.removeEventListener("resize", updateWidth);
    }
    const observer = new ResizeObserver(updateWidth);
    observer.observe(body);
    return () => observer.disconnect();
  }, []);

  const activityDockMaxWidth =
    chatBodyWidth == null
      ? MAX_DOCK_WIDTH
      : Math.max(
          MIN_DOCK_WIDTH,
          Math.min(MAX_DOCK_WIDTH, chatBodyWidth - MIN_CHAT_MAIN_WIDTH_PX),
        );

  // Records are cached per message id, so switching sessions must drop them:
  // otherwise a long-lived window accumulates every session's records for the
  // life of the process, and a cached "no record" answer would outlive the
  // session it was asked about.
  useEffect(() => {
    retiredSessionRef.current = false;
    suppressedDeveloperMessageIdsRef.current.clear();
    setActivityRecords({});
    setDeveloperRecords({});
  }, [resolvedSessionId]);

  useEffect(() => {
    const wasEnabled = previousDeveloperDetailRef.current;
    previousDeveloperDetailRef.current = activity.developerDetail;
    developerDetailEnabledRef.current = activity.developerDetail;
    if (activity.developerDetail) return;
    setDeveloperRecords({});
    if (!wasEnabled || !resolvedSessionId) return;
    // This effect also observes changes made in the Logs pane or another
    // Tauri webview. Close the current session's one-way host gate on every
    // real On -> Off transition, not only when ChatPane's own menu was used.
    for (const message of messages) {
      if (message.role === "assistant" && message.streaming) {
        suppressedDeveloperMessageIdsRef.current.add(message.id);
      }
    }
    void hostSuppressDeveloperActivityDetail(resolvedSessionId);
  }, [activity.developerDetail, messages, resolvedSessionId]);

  useEffect(
    () =>
      subscribeDeveloperDetail((envelope) => {
        if (envelope.sessionId !== resolvedSessionId) return;
        if (
          !developerDetailEnabledRef.current ||
          retiredSessionRef.current ||
          suppressedDeveloperMessageIdsRef.current.has(envelope.messageId)
        ) {
          return;
        }
        setDeveloperRecords((current) => ({
          ...current,
          [envelope.messageId]: [
            ...(current[envelope.messageId] ?? []),
            envelope.event,
          ].sort((left, right) => left.seq - right.seq),
        }));
      }),
    [resolvedSessionId],
  );

  // A permission decision mutates the already-settled host record after the
  // original turn, and a trash/delete retires it entirely. This subscription
  // stays live REGARDLESS of `activity.mode` — a missed update while the
  // inspector is Off must not become permanently stale once it is turned
  // back On, and it must also reach this pane from a decision made in a
  // different Tauri window (the bridge is cross-webview; see
  // turnActivityUpdateBridge).
  //
  // While mode is "off" this only EVICTS the affected cache entries rather
  // than fetching — fetching while nothing renders would be pointless IPC.
  // Eviction is what makes the later re-enable correct: `pendingRecordIds`
  // only re-fetches ids that are NOT already cached, so a stale cached
  // "pending" record that is never evicted would otherwise survive a
  // mode: off -> on transition unrefreshed.
  useEffect(() => {
    return subscribeTurnActivityUpdate((update) => {
      if (update.sessionId !== resolvedSessionId) return;

      if (update.retired) {
        // The whole session was retired. Every cached record for it (in
        // this pane) is now either wrong or forbidden to keep — clear both
        // caches wholesale rather than try to enumerate which message ids
        // might still be referenced.
        retiredSessionRef.current = true;
        setActivityRecords({});
        setDeveloperRecords({});
        return;
      }

      if (retiredSessionRef.current) return;

      const messageIds = messages
        .filter((message) => message.role === "assistant" && !message.streaming)
        .map((message) => message.id);

      if (activity.mode === "off") {
        setActivityRecords((current) => {
          const next = { ...current };
          for (const id of messageIds) delete next[id];
          return next;
        });
        setDeveloperRecords((current) => {
          const next = { ...current };
          for (const id of messageIds) delete next[id];
          return next;
        });
        return;
      }

      void (async () => {
        const refreshed: Record<string, HostTurnActivityRecord> = {};
        for (const messageId of messageIds) {
          const record = await fetchTurnActivity(resolvedSessionId, messageId);
          if (record) refreshed[messageId] = record;
        }
        if (!retiredSessionRef.current && Object.keys(refreshed).length > 0) {
          // Refreshed host records are authoritative for unsettled turns.
          // A terminal record never reverts to pending/streaming via a late
          // refetch (cancel-vs-provider-final race).
          setActivityRecords((current) => {
            const next = { ...current };
            for (const [id, record] of Object.entries(refreshed)) {
              next[id] = mergeSettledActivityRecord(current[id], record);
            }
            return next;
          });
        }
      })();
    });
  }, [activity.mode, messages, resolvedSessionId]);

  // Settled assistant messages whose host record we have not asked for yet.
  // Keyed by message id, which is exactly how the host filed the record.
  const pendingRecordIds = useMemo(() => {
    if (activity.mode === "off" || !resolvedSessionId) return [] as string[];
    return messages
      .filter((m) => m.role === "assistant" && !m.streaming)
      .map((m) => m.id)
      .filter((id) => !(id in activityRecords));
  }, [activity.mode, resolvedSessionId, messages, activityRecords]);

  useEffect(() => {
    if (pendingRecordIds.length === 0) return;
    let cancelled = false;
    void (async () => {
      const loaded: Record<string, HostTurnActivityRecord | null> = {};
      for (const id of pendingRecordIds) {
        loaded[id] = await fetchTurnActivity(resolvedSessionId, id);
      }
      // A null result is cached deliberately: "the host has no record for
      // this turn" is an answer, and re-asking every render would hammer IPC.
      if (!cancelled && !retiredSessionRef.current) {
        setActivityRecords((prev) => ({ ...loaded, ...prev }));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [pendingRecordIds, resolvedSessionId]);

  const pendingDeveloperIds = useMemo(() => {
    if (!activity.developerDetail || !resolvedSessionId) return [] as string[];
    return messages
      .filter((message) => message.role === "assistant" && !message.streaming)
      .map((message) => message.id)
      .filter((id) => !(id in developerRecords));
  }, [activity.developerDetail, resolvedSessionId, messages, developerRecords]);

  useEffect(() => {
    if (pendingDeveloperIds.length === 0) return;
    let cancelled = false;
    void (async () => {
      const loaded: Record<string, DeveloperDetailEvent[]> = {};
      for (const id of pendingDeveloperIds) {
        loaded[id] = await fetchDeveloperTurnActivity(resolvedSessionId, id);
      }
      if (
        !cancelled &&
        developerDetailEnabledRef.current &&
        !retiredSessionRef.current
      ) {
        setDeveloperRecords((current) => ({ ...loaded, ...current }));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [pendingDeveloperIds, resolvedSessionId]);

  const buildTurnFor = useCallback(
    (msg: Msg) =>
      buildActivityTurn(msg, {
        record: activityRecords[msg.id] ?? null,
        developerDetail: activity.developerDetail
          ? (developerRecords[msg.id] ?? [])
          : [],
      }),
    [activityRecords, activity.developerDetail, developerRecords],
  );

  // Off is a synchronous renderer boundary as well as a host request: evict
  // sensitive cache immediately, reject queued/late events for each current
  // streaming message, and close the host's one-way capture gate. Turning it
  // back on affects later turns; it cannot reopen a suppressed generation.
  const handleDeveloperDetailChange = useCallback(
    (enabled: boolean) => {
      developerDetailEnabledRef.current = enabled;
      activity.setDeveloperDetail(enabled);
      if (enabled || !resolvedSessionId) return;
      setDeveloperRecords({});
      for (const message of messages) {
        if (message.role === "assistant" && message.streaming) {
          suppressedDeveloperMessageIdsRef.current.add(message.id);
        }
      }
    },
    [activity, resolvedSessionId, messages],
  );

  // Docked mode defaults to the latest settled assistant turn so the rail is
  // never blank the moment a user opts in. Do not auto-select while Docked is
  // rendering through its drawer fallback: clearing that selection is how an
  // explicit Close/Escape dismissal remains closed on a narrow host.
  useEffect(() => {
    if (
      activity.mode !== "docked" ||
      activity.selectedTurnId ||
      activity.isNarrowViewport ||
      !activityDockAllowed
    ) {
      return;
    }
    const lastAssistant = [...messages]
      .reverse()
      .find(
        (m) =>
          m.role === "assistant" &&
          (activity.developerDetail || !m.streaming),
      );
    if (lastAssistant) activity.selectTurn(lastAssistant.id);
  }, [activity, activityDockAllowed, messages]);

  const selectedActivityTurn = useMemo(() => {
    if (!activity.selectedTurnId) return null;
    const msg = messages.find((m) => m.id === activity.selectedTurnId);
    return msg ? buildTurnFor(msg) : null;
  }, [activity.selectedTurnId, messages, buildTurnFor]);

  const kbdMod =
    typeof navigator !== "undefined" &&
    /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent)
      ? "⌘"
      : "Ctrl+";

  return (
    <div
      role="tabpanel"
      id="pane-panel-chat"
      aria-labelledby="pane-tab-chat"
      className="pane-panel"
    >
      <header className={home ? "chat-header chat-header--home" : "chat-header"}>
        <div className="chat-header__identity">
          {activeSession?.pinned ? (
            <span className="chat-header__pin" aria-hidden title="Pinned">
              <IconPin />
            </span>
          ) : null}
          <div className="chat-header__title-wrap">
            <span className="chat-header__eyebrow">Conversation</span>
            <h2 className="chat-header__title">
              {activeSession?.title || "New chat"}
            </h2>
          </div>
        </div>
        <div className="chat-header__actions">
          <ActivityToggle
            mode={activity.mode}
            onChange={activity.setMode}
            developerDetail={activity.developerDetail}
            onDeveloperDetailChange={handleDeveloperDetailChange}
          />
          <div className="chat-new-split" title="New chat">
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              title="New blank chat"
              onClick={createSession}
            >
              New
            </button>
            {onOpenGuidedSetup ? (
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                title="Guided setup (optional)"
                onClick={onOpenGuidedSetup}
              >
                Guided…
              </button>
            ) : null}
          </div>
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            title="Browse archive & trash"
            onClick={() => setPane("archive")}
          >
            Archive
          </button>
          {activeSession ? (
            <button
              type="button"
              className="btn btn--ghost btn--sm chat-header__more"
              aria-label={`Options for ${activeSession.title}`}
              title="Chat options"
              onClick={(event) => openChatCtxMenu(event, activeSession.id)}
            >
              •••
            </button>
          ) : null}
        </div>
      </header>
      <div className="chat-body-row" ref={chatBodyRef}>
      <div
        className={home ? "chat-main-column studio-desk studio-home" : "chat-main-column"}
        id={home ? "session-panel-chat" : undefined}
        role={home ? "region" : undefined}
        aria-label={home ? "Workspace Home" : undefined}
        tabIndex={home ? 0 : undefined}
      >
      {/*
        A region, not a tabpanel: this sits *inside* the chat tabpanel and has
        no tab of its own, so `role="tabpanel"` here described a relationship
        that does not exist.
      */}
      {home ? (
        <StudioWelcome options={home} chat={props} />
      ) : (
      <div
        id="session-panel-chat"
        role="region"
        aria-label="Chat transcript"
        className="chat-scroll-wrap"
      >
        <div
          className="chat-scroll"
          ref={chatScrollRef}
          onScroll={onChatScroll}
          // The transcript scrolls, so it must be reachable and scrollable
          // without a pointer. Focus styling lives in base.css.
          tabIndex={0}
          aria-label={`Transcript for ${activeSession?.title || "this chat"}`}
        >
          {isFolded && hiddenCount > 0 ? (
            <div className="compact-banner" role="status">
              <div className="compact-banner__main">
                <strong>
                  {hiddenCount} earlier message
                  {hiddenCount === 1 ? "" : "s"} folded
                </strong>
                <span className="compact-banner__meta">
                  Auto-hiding older turns · showing last {compactKeep} · nothing
                  deleted
                </span>
              </div>
              <div className="compact-banner__actions">
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  onClick={() => setShowFullHistory(true)}
                >
                  Show all
                </button>
              </div>
              <details className="compact-banner__details">
                <summary>Preview folded turns</summary>
                <pre className="tool-row__detail">{hiddenPreview}</pre>
              </details>
            </div>
          ) : null}
          {showFullHistory && messages.length > compactKeep ? (
            <div
              className="compact-banner compact-banner--expanded"
              role="status"
            >
              <div className="compact-banner__main">
                <strong>Full history shown</strong>
                <span className="compact-banner__meta">
                  {messages.length} messages · fold to declutter (never deletes)
                </span>
              </div>
              <div className="compact-banner__actions">
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  onClick={() => setShowFullHistory(false)}
                >
                  Fold older
                </button>
              </div>
            </div>
          ) : null}
          {messages.length === 0 ? (
            <div
              className="empty-state empty-state--chat"
              data-testid="first-chat-home"
              data-content-scope={
                hasAuthorizedWorkspaceContent ? "workspace" : "chat-only"
              }
              data-preflight={
                preflightBlocking
                  ? "blocked"
                  : providerUnverified
                    ? "unverified"
                    : "ready"
              }
              data-busy={busy ? "true" : "false"}
            >
              <header className="empty-state__hero">
                <div>
                  <div className="empty-state__title">{branding.name}</div>
                  <p className="empty-state__body empty-state__lead">
                    {branding.tagline}
                  </p>
                  <p className="empty-state__body">
                    {hasAuthorizedWorkspaceContent
                      ? "Ask about authorized workspace sources, logs, or notes."
                      : "Ask a general question or add chat-only files and notes when you need grounded context."}{" "}
                    Starters fill the composer for review. Guided workflows
                    launch explicitly and remain cancellable.
                  </p>
                </div>
                <div>
                  <p className="empty-state__meta">
                    Command palette{" "}
                    <kbd className="empty-state__kbd">{kbdMod}K</kbd>
                    {preflightBlocking
                      ? " · setup incomplete"
                      : providerUnverified
                        ? " · provider not verified"
                        : null}
                  </p>
                  {preflightBlocking ? (
                    <button
                      type="button"
                      className="btn btn--primary"
                      onClick={() => openSettings("health")}
                    >
                      Fix setup issues
                    </button>
                  ) : providerUnverified ? (
                    <button
                      type="button"
                      className="btn btn--ghost"
                      data-testid="first-chat-verify-provider"
                      onClick={() => openSettings("ai")}
                    >
                      Test connection
                    </button>
                  ) : null}
                </div>
              </header>
              {preflightBlocking ? (
                <p className="empty-state__blocked-note" role="status">
                  Conversation actions are paused until the setup checks above
                  are resolved.
                </p>
              ) : (
                <>
                  {providerUnverified ? (
                    <p
                      className="empty-state__unverified-note"
                      data-testid="first-chat-unverified-note"
                      role="status"
                    >
                      The selected provider is configured but has not answered a
                      live check yet. You can still start a conversation; the
                      first send is what will prove it works.
                    </p>
                  ) : null}
                  <div className="empty-state__action-grid">
                    <section aria-labelledby="first-chat-starters-label">
                      <div
                        className="empty-state__section-label"
                        id="first-chat-starters-label"
                      >
                        Start a conversation
                      </div>
                      <div
                        className="chat-starters"
                        role="group"
                        aria-label="Starter prompts"
                      >
                        {starters.map((s) => (
                          <button
                            key={s.label}
                            type="button"
                            className="chat-action-card chat-starter"
                            data-testid="chat-starter"
                            data-action="fill-composer"
                            disabled={busy}
                            aria-label={`${s.label}; fills the composer for review`}
                            title={s.prompt}
                            onClick={() => fillStarter(s.prompt)}
                          >
                            <span className="chat-action-card__kind">
                              Fills composer
                            </span>
                            <span className="chat-starter__label">
                              {s.label}
                            </span>
                            <span className="chat-starter__hint">
                              {s.outcome}
                            </span>
                          </button>
                        ))}
                      </div>
                    </section>
                    {onStartWizard || onOpenGuidedSetup ? (
                      <section aria-labelledby="first-chat-setup-label">
                        <div
                          className="empty-state__section-label"
                          id="first-chat-setup-label"
                        >
                          Guided workflows
                        </div>
                        <div
                          className="first-chat-workflow-grid"
                          role="group"
                          aria-label="Guided workflows"
                        >
                          {onStartWizard ? (
                            <>
                              <button
                                type="button"
                                className="chat-action-card first-chat-workflow-card"
                                data-testid="chat-guided-workflow"
                                data-action="launch-workflow"
                                disabled={busy}
                                aria-label="Log troubleshooting; launches a guided workflow"
                                onClick={() =>
                                  onStartWizard("log-troubleshooting")
                                }
                              >
                                <span className="chat-action-card__kind">
                                  Guided workflow
                                </span>
                                <strong>Investigate logs</strong>
                                <span>
                                  Import a log set, review its analysis, then
                                  continue in linked chat
                                </span>
                              </button>
                              <button
                                type="button"
                                className="chat-action-card first-chat-workflow-card"
                                data-testid="chat-guided-workflow"
                                data-action="launch-workflow"
                                disabled={busy}
                                aria-label="Memory primer; launches a guided workflow"
                                onClick={() => onStartWizard("memory-primer")}
                              >
                                <span className="chat-action-card__kind">
                                  Guided workflow
                                </span>
                                <strong>Organize memory</strong>
                                <span>
                                  Review candidate notes before anything becomes
                                  durable memory
                                </span>
                              </button>
                            </>
                          ) : null}
                          {onOpenGuidedSetup ? (
                            <button
                              type="button"
                              className="chat-action-card first-chat-workflow-card"
                              data-testid="chat-guided-workflow"
                              data-action="launch-workflow"
                              disabled={busy}
                              aria-label="Browse all guided workflows"
                              onClick={onOpenGuidedSetup}
                            >
                              <span className="chat-action-card__kind">
                                Browse
                              </span>
                              <strong>All guided workflows…</strong>
                              <span>
                                Choose another optional, cancellable setup
                              </span>
                            </button>
                          ) : null}
                        </div>
                      </section>
                    ) : null}
                  </div>
                </>
              )}
            </div>
          ) : (
            <div
              className="chat-transcript"
              data-virtualized={windowed.virtualized ? "true" : "false"}
              style={
                windowed.virtualized
                  ? {
                      position: "relative",
                      height: windowed.totalHeight,
                    }
                  : undefined
              }
            >
              {windowed.mounted.map(({ msg: m, top }) => (
                <div
                  key={m.id}
                  className="chat-transcript__row"
                  style={
                    windowed.virtualized
                      ? {
                          position: "absolute",
                          top,
                          left: 0,
                          right: 0,
                        }
                      : undefined
                  }
                >
                  <MessageRow
                    studio={Boolean(props.studioHome)}
                    answerScope={answerScope}
                    onMemorySaved={props.onStudioMemorySaved}
                    msg={m}
                    turnStartedAt={turnStartedAt}
                    effectiveChatModel={effectiveChatModel}
                    setSourcePath={setSourcePath}
                    setSourceContent={setSourceContent}
                    setPane={setPane}
                    setMemoryPath={setMemoryPath}
                    openCompositionFromMemoryId={openCompositionFromMemoryId}
                    onOpenHelpCitation={onOpenHelpCitation}
                    onOpenLogCitation={(sourceId, citationCorpusId) => {
                      void openPersistedLogCitation(
                        sourceId,
                        citationCorpusId,
                        (unavailableSourceId, message) => {
                          setSourcePath(unavailableSourceId);
                          setSourceContent(message);
                          setPane("source");
                        },
                      );
                    }}
                    onHeightChange={
                      windowed.virtualized ? windowed.onHeightChange : undefined
                    }
                    activityMode={activity.mode}
                    activityTurn={
                      activity.mode !== "off" && m.role === "assistant"
                        ? buildTurnFor(m)
                        : null
                    }
                    onOpenActivityDetails={activity.openDrawerFor}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
        {showJumpToLatest ? (
          <button
            type="button"
            className={
              hasNewResponseBelow
                ? "chat-jump-unread chat-jump-unread--new"
                : "chat-jump-unread"
            }
            data-testid="chat-jump-latest"
            onClick={() => scrollChatToBottom("smooth")}
            aria-label={
              hasNewResponseBelow
                ? "New response · Jump to latest"
                : "Jump to latest"
            }
          >
            <span>
              {hasNewResponseBelow
                ? "New response · Jump to latest"
                : "Jump to latest"}
            </span>
            <span className="chat-jump-unread__arrow" aria-hidden>
              ↓
            </span>
          </button>
        ) : null}
      </div>
      )}
      <div className="composer-dock">
        <SessionContextBar
          sessionId={resolvedSessionId || null}
          onLogCount={props.studioHome ? setLogCount : undefined}
          disabled={busy || contextMutationPending}
          updating={contextMutationPending}
          pinnedSkillId={pinnedSkillId}
          onPinnedSkillChange={onPinnedSkillChange}
          linkedCorpusId={linkedCorpusId}
          onLinkedCorpusChange={onLinkedCorpusChange}
        />
        <Composer
          onSubmit={(text, userSelection) =>
            onSubmit(
              text,
              userSelection,
              linkedCorpusId
                ? { mode: triageMode, corpusId: linkedCorpusId }
                : undefined,
            )
          }
          disabled={busy || contextMutationPending}
          busy={busy}
          disabledReason={
            contextMutationPending
              ? "Updating this chat's context — sending resumes when it finishes"
              : preflightBlocking
                ? // Sending is not blocked here — it opens Settings instead —
                  // so this must show while the composer is still usable.
                  "Setup checks are unresolved — sending opens Settings instead"
                : undefined
          }
          models={modelOptions}
          selectedModelKey={effectiveModelKey}
          onModelChange={setSessionModel}
          onSetDefaultModel={(key) => void setAppDefaultModel(key)}
          onStop={onStop}
          seedRequest={effectiveSeed}
          onSeedConsumed={onSeedConsumed}
          draft={draft}
          onDraftChange={onDraftChange}
          onRetryModelTools={onRetryModelTools}
          allowUserSelection={!linkedCorpusId}
          triageMode={linkedCorpusId ? triageMode : undefined}
          onTriageModeChange={linkedCorpusId ? setTriageMode : undefined}
        />
      </div>
      {home && (
        <StudioHome
          key={resolvedSessionId}
          options={home}
          chat={props}
          starters={starters}
          fillStarter={fillStarter}
          logCount={logCount}
          readIndex={hostGetIndexStatus}
        />
      )}
      </div>
      {activity.surface === "docked" ? (
        <ActivityDock
          turn={selectedActivityTurn}
          width={activity.dockWidth}
          maxWidth={activityDockMaxWidth}
          onWidthChange={activity.setDockWidth}
          onCollapse={() => activity.selectTurn(null)}
        />
      ) : null}
      </div>
      {activity.surface === "drawer" ? (
        <ActivityDrawer
          turn={selectedActivityTurn}
          onClose={activity.closeDrawer}
        />
      ) : null}
    </div>
  );
}

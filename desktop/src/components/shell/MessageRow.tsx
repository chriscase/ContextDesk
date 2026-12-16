/**
 * Memoized transcript row (#148). Settled rows skip re-render when a neighbor streams.
 */
import {
  memo,
  useEffect,
  useRef,
  type MouseEvent as ReactMouseEvent,
} from "react";
import { MarkdownBody } from "../MarkdownBody";
import { ThinkingIndicator } from "../ThinkingIndicator";
import { StreamLiveRegion } from "../StreamLiveRegion";
import { ToolCallList } from "../ToolCallList";
import { SourceCitations } from "../SourceCitations";
import { IconAi } from "../icons";
import { MessageRowMemory } from "./MessageRowMemory";
import { eligibleAnswer, type AnswerScope } from "../../lib/engine/answerMemory";
import { MessageRowSources, type CitationReader } from "./MessageRowSources";
import { EvidenceSetPanel } from "../EvidenceSetPanel";
import {
  formatMsgMetaFooter,
  shortSourceLabel,
  type Msg,
} from "../../lib/session";
import {
  hostOpenExternalUrl,
  hostOpenLogExplorer,
  hostOpenLogExplorerTarget,
  hostReadFile,
  hostLogCancelInvestigationEvidencePrepare,
  hostLogCommitInvestigationEvidence,
  hostLogPrepareInvestigationEvidence,
  hostLogQueryEventNeighborhood,
} from "../../lib/host";
import { classifyCompletedCitation } from "../../lib/citations";
import { ActivityCompactLine } from "../activity/ActivityCompactLine";
import { settleTurnLifecycle } from "../../lib/activity/turnLifecycle";
import { TurnProgressTimeline } from "../TurnProgressTimeline";
import type { ActivityMode, ActivityTurn } from "../../lib/activity/types";
import type {
  HostEvidenceCitation,
  InvestigationAddState,
} from "../../lib/evidenceLaneBridge";

function isHttpUrl(s: string): boolean {
  return /^https?:\/\//i.test(s.trim());
}

function openExternalUrl(url: string) {
  void hostOpenExternalUrl(url).catch((err) => {
    console.error("open external url failed", err);
  });
}

export type MessageRowProps = {
  msg: Msg;
  studio?: boolean;
  answerScope?: AnswerScope | null;
  onMemorySaved?: () => void;
  turnStartedAt: number | null;
  effectiveChatModel: string | null | undefined;
  setSourcePath: (p: string | null) => void;
  setSourceContent: (c: string) => void;
  setPane: (
    p: "archive" | "source" | "chat" | "memory" | "compose" | "help",
  ) => void;
  /** Open a durable memory citation in the Memory pane. */
  setMemoryPath?: (p: string | null) => void;
  /** Open composition for a memory citation (#293). */
  openCompositionFromMemoryId?: (sourceId: string) => void;
  /** Open a canonical bundled Help citation without treating it as a file. */
  onOpenHelpCitation?: (locator: string) => void;
  /** Open the host-authored original corpus for governed log evidence. */
  onOpenLogCitation?: (sourceId: string, corpusId?: string) => void;
  /** Optional measure hook for virtualization. */
  onHeightChange?: (id: string, height: number) => void;
  /**
   * Activity Inspector (read-only observability — never changes chat
   * behaviour). `activityTurn` is null unless the shared preference is
   * Compact or above; the compact line reuses this row's footer conventions.
   */
  activityMode?: ActivityMode;
  activityTurn?: ActivityTurn | null;
  onOpenActivityDetails?: (turnId: string) => void;
};

function toolsSignature(tools: Msg["tools"]): string {
  if (!tools?.length) return "0";
  return `${tools.length}:${tools.map((t) => `${t.id}:${t.summary}:${t.ok}`).join("|")}`;
}

// Compare fields independently. Delimiters may appear in both source IDs
// and titles, so joining them into a string can retain a stale open target.
function sameCitations(
  a: Msg["citations"] = [],
  b: Msg["citations"] = [],
): boolean {
  return (
    a.length === b.length &&
    a.every((citation, index) => {
      const other = b[index];
      return (
        citation.id === other.id &&
        citation.label === other.label &&
        citation.title === other.title &&
        citation.corpusId === other.corpusId
      );
    })
  );
}

function progressSignature(progress: Msg["turnProgress"]): string {
  if (!progress?.length) return "0";
  const last = progress.at(-1);
  return `${progress.length}:${last?.stage ?? ""}:${last?.phase ?? ""}:${last?.elapsedMs ?? 0}`;
}

/** Equality for React.memo — settled rows equal when id/content/stream/tools stable. */
export function messageRowPropsEqual(
  prev: MessageRowProps,
  next: MessageRowProps,
): boolean {
  if (
    prev.answerScope !== next.answerScope ||
    prev.onMemorySaved !== next.onMemorySaved
  ) return false;
  if (Boolean(prev.studio) !== Boolean(next.studio)) return false;
  if (prev.msg.id !== next.msg.id) return false;
  if (prev.msg.role !== next.msg.role) return false;
  if (prev.msg.content !== next.msg.content) return false;
  if (Boolean(prev.msg.streaming) !== Boolean(next.msg.streaming)) return false;
  if (toolsSignature(prev.msg.tools) !== toolsSignature(next.msg.tools)) {
    return false;
  }
  if (
    (prev.msg.trail?.length ?? 0) !== (next.msg.trail?.length ?? 0) ||
    prev.msg.trail?.some((step, i) => step !== next.msg.trail?.[i])
  ) {
    return false;
  }
  if (
    progressSignature(prev.msg.turnProgress) !==
    progressSignature(next.msg.turnProgress)
  ) {
    return false;
  }
  if (!sameCitations(prev.msg.citations, next.msg.citations)) {
    return false;
  }
  // Meta footer only on settled assistant rows
  if (prev.msg.meta !== next.msg.meta) {
    const a = prev.msg.meta ? formatMsgMetaFooter(prev.msg.meta) : "";
    const b = next.msg.meta ? formatMsgMetaFooter(next.msg.meta) : "";
    if (a !== b) return false;
  }
  if (prev.turnStartedAt !== next.turnStartedAt) return false;
  if (prev.effectiveChatModel !== next.effectiveChatModel) return false;
  if (prev.activityMode !== next.activityMode) return false;
  // Compare the facts the compact line actually renders, not object identity:
  // the adapter rebuilds the turn each render, so identity always differs.
  const activitySig = (t?: ActivityTurn | null) =>
    t
      ? `${t.turnId}:${t.liveRecord}:${t.summary.modelRounds}:${t.summary.toolCalls}:${t.summary.grounded}:${t.summary.status}:${t.citations.length}`
      : "";
  if (activitySig(prev.activityTurn) !== activitySig(next.activityTurn)) {
    return false;
  }
  // setSource* / setPane are stable enough from shell; ignore identity churn
  return true;
}

function MessageRowImpl({
  msg: m,
  studio = false,
  answerScope,
  onMemorySaved,
  turnStartedAt,
  effectiveChatModel,
  setSourcePath,
  setSourceContent,
  setPane,
  setMemoryPath,
  openCompositionFromMemoryId,
  onOpenHelpCitation,
  onOpenLogCitation,
  onHeightChange,
  activityMode = "off",
  activityTurn = null,
  onOpenActivityDetails,
}: MessageRowProps) {
  const rootRef = useRef<HTMLElement | null>(null);
  const sourceReader = useRef<CitationReader>(null);
  const studioAnswer = studio && m.role === "assistant";

  useEffect(() => {
    if (!onHeightChange) return;
    const el = rootRef.current;
    if (!el) return;
    const report = () =>
      onHeightChange(m.id, el.getBoundingClientRect().height);
    report();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => report());
    ro.observe(el);
    return () => ro.disconnect();
  }, [m.id, m.content, m.streaming, m.tools, onHeightChange, activityTurn]);

  // Host terminal status beats a stale streaming flag (same settle as linked chat).
  // Cancelled/failed turns must not keep ThinkingIndicator or data-streaming="true".
  const showLiveStreaming = settleTurnLifecycle({
    streaming: m.streaming,
    content: m.content,
    recordStatus: activityTurn?.summary.status ?? null,
  }).live;

  const openCitation = (sourceId: string, corpusId?: string) => {
    const route = classifyCompletedCitation(sourceId);
    if (route === "help") {
      onOpenHelpCitation?.(sourceId);
      return;
    }
    if (route === "log") {
      onOpenLogCitation?.(sourceId, corpusId);
      return;
    }
    if (sourceId.startsWith("memory:")) {
      if (openCompositionFromMemoryId) {
        openCompositionFromMemoryId(sourceId);
      } else {
        setPane("memory");
        setMemoryPath?.(sourceId);
      }
      return;
    }
    if (isHttpUrl(sourceId)) {
      openExternalUrl(sourceId);
      return;
    }
    if (route === "invalid" || route === "deferred") {
      setSourcePath(sourceId);
      setPane("source");
      setSourceContent(
        "This citation is unsupported or malformed and was not opened.",
      );
      return;
    }
    setSourcePath(sourceId);
    setPane("source");
    setSourceContent("Loading…");
    void hostReadFile(sourceId)
      .then((body) => setSourceContent(body))
      .catch((err) =>
        setSourceContent(
          `Could not read ${sourceId}:\n${
            err instanceof Error ? err.message : String(err)
          }`,
        ),
      );
  };

  const evidence =
    m.role === "assistant" && m.citations?.length ? (
      <EvidenceSetPanel
        citations={m.citations.map((c): HostEvidenceCitation => ({
          id: c.id,
          label: shortSourceLabel(c.label, c.id),
          title: c.title,
          corpusId: c.corpusId,
        }))}
        onOpenCitation={openCitation}
        onOpenWorkspace={(path) => {
          setSourcePath(path);
          setPane("source");
          setSourceContent("Loading…");
          void hostReadFile(path)
            .then((body) => setSourceContent(body))
            .catch((err) =>
              setSourceContent(
                `Could not read ${path}:\n${
                  err instanceof Error ? err.message : String(err)
                }`,
              ),
            );
        }}
        resolveHostEvents={async (need) => {
          const out: {
            corpusId: string;
            seq: number;
            source: string;
            ts: number;
            timeQuality: "wall" | "mixed" | "order_only";
            service?: string | null;
          }[] = [];
          for (const item of need) {
            if (!item.corpusId || item.seq == null) continue;
            const hood = await hostLogQueryEventNeighborhood(item.corpusId, {
              targetSeq: item.seq,
              before: 0,
              after: 0,
            });
            if (hood.status === "missing" || !hood.target) {
              throw new Error(
                `Event ${item.id} missing or stale in corpus ${item.corpusId}.`,
              );
            }
            const t = hood.target;
            out.push({
              corpusId: item.corpusId,
              seq: t.seq,
              source: t.source,
              ts: t.ts,
              timeQuality: t.timeQuality,
              service: t.service,
            });
          }
          return out;
        }}
        onShowInExplorer={async (plan) => {
          // Open/focus existing corpus only — never reimport or duplicate.
          if (plan.navTarget) {
            await hostOpenLogExplorerTarget(plan.corpusId, plan.navTarget);
          } else {
            await hostOpenLogExplorer(plan.corpusId);
          }
        }}
        onPrepareInvestigation={async (state: InvestigationAddState) => {
          if (
            state.status !== "preview" ||
            !state.corpusId ||
            state.eventRefs.length === 0
          ) {
            throw new Error(
              "Investigation preparation requires a valid preview.",
            );
          }
          const eventRefs = state.eventRefs.map((r) => ({
            corpusId: r.corpusId,
            seq: r.seq,
            source: r.source,
            timestampHint: r.timestampHint,
            timeQualityHint: r.timeQualityHint,
          }));
          return hostLogPrepareInvestigationEvidence(state.corpusId, {
            title: state.title,
            eventRefs,
          });
        }}
        onCommitInvestigation={(token) =>
          hostLogCommitInvestigationEvidence(token).then(() => undefined)
        }
        onCancelPreparedInvestigation={(token) =>
          hostLogCancelInvestigationEvidencePrepare(token).then(() => undefined)
        }
      />
    ) : null;

  return (
    <article
      ref={rootRef}
      className="msg"
      data-role={m.role}
      data-msg-id={m.id}
      data-streaming={showLiveStreaming ? "true" : "false"}
      data-testid={m.role === "assistant" ? "chat-msg-assistant" : undefined}
    >
      <div className="msg__role">
        {studioAnswer && (
          <span className="studio-answer-icon">
            <IconAi />
          </span>
        )}
        {m.role === "user"
          ? "You"
          : m.role === "assistant"
            ? "Assistant"
            : m.role === "system"
              ? "System"
              : m.role}
      </div>
      {m.tools ? <ToolCallList tools={m.tools} /> : null}
      {m.trail?.length ? (
        <details className="message-activity">
          <summary>
            {studioAnswer ? "Activity trail" : "Activity"} · {m.trail.length}{" "}
            step{m.trail.length === 1 ? "" : "s"}
          </summary>
          <div className="search-trail" aria-label="Search trail">
            {m.trail.map((s, index) => (
              <span key={index} className="search-trail__step">
                {s}
              </span>
            ))}
          </div>
        </details>
      ) : null}
      {!studioAnswer && m.citations?.length ? (
        <SourceCitations
          citations={m.citations.map((c) => ({
            ...c,
            label: shortSourceLabel(c.label, c.id),
          }))}
          onOpenFile={(citation) =>
            openCitation(citation.id, citation.corpusId)
          }
        />
      ) : null}
      {!studioAnswer && evidence}
      <div className="msg__bubble">
        {m.role === "assistant" ? (
          <>
            {showLiveStreaming && !m.content.trim() && turnStartedAt ? (
              <ThinkingIndicator
                startedAt={turnStartedAt}
                model={effectiveChatModel}
                hasTokens={false}
              />
            ) : null}
            {m.content ? (
              <div
                className="msg__content"
                data-streaming={showLiveStreaming ? "true" : "false"}
                onClick={(e: ReactMouseEvent) => {
                  const t = e.target as HTMLElement;
                  const marker = t.closest<HTMLElement>("[data-cite]");
                  if (studioAnswer && marker) {
                    e.preventDefault();
                    sourceReader.current?.inspect(
                      marker.dataset.cite ?? "",
                      marker,
                    );
                    return;
                  }
                  const a = t.closest(
                    "a.md-ext-link, a[href^='http']",
                  ) as HTMLAnchorElement | null;
                  if (a?.href && isHttpUrl(a.href)) {
                    e.preventDefault();
                    openExternalUrl(a.href);
                    return;
                  }
                  const citeEl = t.closest("[data-cite]") as HTMLElement | null;
                  const cite = citeEl?.getAttribute("data-cite");
                  if (!cite) return;
                  const route = classifyCompletedCitation(cite);
                  if (route === "help") {
                    onOpenHelpCitation?.(cite);
                    return;
                  }
                  if (route === "log") {
                    const matching =
                      m.citations?.filter((citation) => citation.id === cite) ??
                      [];
                    onOpenLogCitation?.(
                      cite,
                      matching.length === 1 ? matching[0]?.corpusId : undefined,
                    );
                    return;
                  }
                  if (isHttpUrl(cite)) {
                    openExternalUrl(cite);
                    return;
                  }
                  if (route === "invalid" || route === "deferred") {
                    setSourcePath(cite);
                    setPane("source");
                    setSourceContent(
                      "This citation is unsupported or malformed and was not opened.",
                    );
                    return;
                  }
                  setSourcePath(cite);
                  setPane("source");
                  setSourceContent("Loading…");
                  void hostReadFile(cite)
                    .then((body) => setSourceContent(body))
                    .catch((err) =>
                      setSourceContent(
                        `Could not read ${cite}:\n${
                          err instanceof Error ? err.message : String(err)
                        }`,
                      ),
                    );
                }}
              >
                <MarkdownBody text={m.content} streaming={showLiveStreaming} />
                {(showLiveStreaming || m.content) && (
                  <StreamLiveRegion
                    text={m.content}
                    streaming={showLiveStreaming}
                  />
                )}
              </div>
            ) : null}
            {showLiveStreaming && m.content.trim() && turnStartedAt ? (
              <div className="thinking-ind-wrap">
                <ThinkingIndicator
                  startedAt={turnStartedAt}
                  model={effectiveChatModel}
                  hasTokens
                />
              </div>
            ) : null}
          </>
        ) : (
          <div
            className="msg__content msg__content--user"
            data-streaming="false"
          >
            {m.content}
          </div>
        )}
      </div>
      {studioAnswer && (
        <MessageRowSources
          key={m.id}
          ref={sourceReader}
          citations={m.citations}
          open={openCitation}
        />
      )}
      {studioAnswer && evidence}
      {studioAnswer &&
      answerScope &&
      eligibleAnswer(m) &&
      (activityTurn?.summary.status == null || activityTurn.summary.status === "ok") && (
        <MessageRowMemory
          key={JSON.stringify([answerScope.session, m.id])}
          scope={answerScope}
          msg={m}
          onSaved={onMemorySaved}
          browse={(path) => {
            setMemoryPath?.(path);
            setPane("memory");
          }}
        />
      )}
      {m.role === "assistant" &&
      m.meta &&
      !showLiveStreaming &&
      formatMsgMetaFooter(m.meta) ? (
        <details className="msg__meta-details">
          <summary>Response details</summary>
          <footer className="msg__meta">{formatMsgMetaFooter(m.meta)}</footer>
        </details>
      ) : null}
      {m.role === "assistant" && m.turnProgress && m.turnProgress.length > 0 ? (
        <TurnProgressTimeline
          events={m.turnProgress}
          live={showLiveStreaming}
        />
      ) : null}
      {m.role === "assistant" &&
      !showLiveStreaming &&
      (!m.turnProgress || m.turnProgress.length === 0) &&
      m.multiModelStages &&
      m.multiModelStages.length > 0 ? (
        <details className="msg__meta-details">
          <summary>
            Multi-model review
            {(() => {
              const summary = m.multiModelStages.find(
                (s) => s.stage === "summary",
              );
              return summary?.status ? ` — ${summary.status}` : "";
            })()}
          </summary>
          <ul className="msg__multimodel">
            {m.multiModelStages.map((s, i) => (
              <li
                key={`${s.stage}-${s.phase}-${i}`}
                className="msg__multimodel-line"
              >
                <span className="msg__multimodel-role">
                  {s.stage}
                  {s.candidateId ? ` (${s.candidateId})` : ""}
                  {s.status ? ` · ${s.status}` : ""}
                </span>
                {s.detail ? (
                  <span className="msg__multimodel-detail">{s.detail}</span>
                ) : null}
              </li>
            ))}
          </ul>
        </details>
      ) : null}
      {m.role === "assistant" &&
      activityMode !== "off" &&
      activityTurn &&
      (!showLiveStreaming ||
        (activityTurn.developerDetail?.length ?? 0) > 0) ? (
        <ActivityCompactLine
          turn={activityTurn}
          onOpenDetails={() => onOpenActivityDetails?.(m.id)}
        />
      ) : null}
    </article>
  );
}

export const MessageRow = memo(MessageRowImpl, messageRowPropsEqual);

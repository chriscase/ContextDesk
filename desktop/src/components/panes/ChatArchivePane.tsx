import { useCallback, useEffect, useRef, useState } from "react";
import {
  hostArchiveChatSession,
  hostDeleteChatSession,
  hostListLogCorpora,
  hostListSkills,
  hostLoadChatSession,
  hostPinChatSession,
  hostRestoreChatSession,
  hostSearchChatSessions,
  hostTrashChatSession,
  type SessionSearchHitDto,
} from "../../lib/host";
import { nextRovingIndex } from "../../lib/a11y";
import { sessionFromDto, type ChatSession } from "../../lib/session";
import { IconPin, IconRefresh } from "../icons";
import { HistoryReview } from "./ChatArchivePane.studio";

const SCOPE_TABS = [
  ["active", "Chats"],
  ["archived", "Archived"],
  ["trash", "Trash"],
] as const;

export type ArchiveProps = {
  studio?: boolean;
  busy?: boolean;
  onOpenSkills?: () => void;
  /** Bump to force a refresh after external session changes. */
  refreshKey?: number;
  activeSessionId?: string;
  onOpenSession: (id: string, checkedSession?: ChatSession) => void;
  onSessionsChanged?: () => void;
};

type Scope = "active" | "archived" | "trash";

function formatWhen(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

type Meta = SessionSearchHitDto["meta"];

// Search is a snapshot. The host's lifecycle commands take an id only, so
// check that the selection is still the one the operator reviewed before use.
async function readSnapshot(meta: Meta) {
  const item = await hostLoadChatSession(meta.id);
  if (
    !item ||
    item.id !== meta.id ||
    item.updated_at !== meta.updated_at ||
    item.title !== meta.title ||
    item.pinned !== meta.pinned ||
    item.archived !== meta.archived ||
    !!item.trashed !== !!meta.trashed ||
    item.messages.length !== meta.message_count ||
    (item.linked_corpus_id ?? null) !== (meta.linked_corpus_id ?? null)
  ) {
    return null;
  }
  return item;
}

async function inspectLinks(skillId?: string | null, logId?: string | null) {
  // A failed catalogue read is different from a missing link. Do not list
  // unrelated catalogues, or send a prompt to inspect a saved conversation.
  const [skills, logs] = await Promise.all([
    skillId ? hostListSkills().catch(() => null) : [],
    logId ? hostListLogCorpora().catch(() => null) : [],
  ]);
  const skill = skills?.find((s) => s.id === skillId);
  const log = logs?.find((l) => l.id === logId);
  return {
    skillId,
    skill,
    skillStatus: !skillId
      ? "None pinned"
      : !skills
        ? "Unknown"
        : !skill
          ? "Missing"
          : skill.disabled
            ? "Disabled"
            : "Enabled",
    logId,
    log: log && { name: log.name, count: log.eventCount, created: log.createdAt },
    logStatus: !logId ? "None linked" : !logs ? "Unknown" : log ? "Available" : "Missing",
  };
}

async function inspectChat(meta: Meta) {
  const item = await readSnapshot(meta);
  if (!item) return null;
  return {
    links: await inspectLinks(item.pinned_skill_id, item.linked_corpus_id),
    model: item.chat_model,
    citations: item.messages.reduce(
      (count, m) => count + (Array.isArray(m.citations) ? m.citations.length : 0),
      0,
    ),
  };
}

type Review = NonNullable<Awaited<ReturnType<typeof inspectChat>>>;
type Change = "pin" | "archive" | "trash" | "restore" | "delete";

async function checkedResume(meta: Meta, review: Review) {
  if (meta.archived || meta.trashed) return null;
  // Never adopt a changed playbook or corpus silently between review and
  // resume. Saved sessions expose the skill id but no historical digest.
  const { links } = review;
  if (links.skillId || links.logId) {
    const latest = await inspectLinks(links.skillId, links.logId);
    if (JSON.stringify(latest) !== JSON.stringify(links)) return null;
  }
  const item = await readSnapshot(meta);
  if (!item || item.pinned_skill_id !== links.skillId) return null;
  return sessionFromDto(item);
}

async function applyChange(meta: Meta, change: Change) {
  if (change === "delete") {
    if (!meta.trashed) return null;
    await hostDeleteChatSession(meta.id);
    return "Permanently deleted.";
  }
  const saved = await (change === "pin"
    ? hostPinChatSession(meta.id, !meta.pinned)
    : change === "archive"
      ? hostArchiveChatSession(meta.id, !meta.archived)
      : change === "restore"
        ? hostRestoreChatSession(meta.id)
        : hostTrashChatSession(meta.id));
  if (!saved || saved.id !== meta.id) return null;
  if (change === "pin")
    return saved.pinned !== meta.pinned ? (saved.pinned ? "Pinned." : "Unpinned.") : null;
  if (change === "trash") return saved.trashed ? "Moved to Trash." : null;
  if (saved.trashed || (change === "archive" && meta.archived === saved.archived)) return null;
  return saved.archived ? "Moved to Archived." : "Restored to Chats.";
}

const history = { inspectChat, readSnapshot, checkedResume, applyChange, formatWhen };
export type HistoryProps = ArchiveProps & {
  hits: SessionSearchHitDto[];
  history: typeof history;
  onChanged: (notice: string) => void;
  onRefresh: () => void;
};

export function ChatArchivePane({
  studio = false,
  busy,
  onOpenSkills,
  refreshKey = 0,
  activeSessionId,
  onOpenSession,
  onSessionsChanged,
}: ArchiveProps) {
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const [hits, setHits] = useState<SessionSearchHitDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [limit, setLimit] = useState(80);
  const [more, setMore] = useState(false);
  const [notice, setNotice] = useState("");
  const [settled, setSettled] = useState("");
  const [refreshCount, setRefreshCount] = useState(0);
  const [scope, setScope] = useState<Scope>("active");
  const [error, setError] = useState<string | null>(null);
  /** Monotonic id of the newest search; older responses are discarded. */
  const searchTicketRef = useRef(0);
  /** Latest rendered inputs, used after a mutation promise settles. */
  const latestSearchRef = useRef({ query: debounced, scope });
  latestSearchRef.current = { query: debounced, scope };
  const mutationTicketRef = useRef(0);

  useEffect(() => {
    const t = window.setTimeout(() => setDebounced(query.trim()), 200);
    return () => window.clearTimeout(t);
  }, [query]);

  const searchKey = JSON.stringify([scope, debounced, refreshKey, limit, refreshCount]);
  const runSearch = useCallback(
    async (searchQuery = debounced, searchScope = scope) => {
      // Typing fast, or switching scope mid-flight, leaves several searches in
      // the air. Without a sequence number the slowest one wins, so the list can
      // settle on results for an older query — or show Trash rows under the
      // Chats tab — and a stale `finally` clears the spinner while the newest
      // search is still running.
      const ticket = (searchTicketRef.current += 1);
      const isCurrent = () => searchTicketRef.current === ticket;
      setLoading(true);
      setError(null);
      try {
        const next = await hostSearchChatSessions(searchQuery, {
          limit,
          // Active: exclude archived+trashed. Archived: include archived (still exclude trash).
          includeArchived: searchScope === "archived",
          includeTrashed: false,
          onlyTrashed: searchScope === "trash",
        });
        if (!isCurrent()) return;
        const filtered =
          searchScope === "trash"
            ? next
            : searchScope === "archived"
              ? next.filter((h) => h.meta.archived && !h.meta.trashed)
              : next.filter((h) => !h.meta.archived && !h.meta.trashed);
        setMore(next.length === limit);
        setHits(
          studio && searchScope === "trash" ? filtered.filter((h) => h.meta.trashed) : filtered,
        );
      } catch (e) {
        if (!isCurrent()) return;
        setMore(false);
        setError(
          studio
            ? "Could not search saved chats. Refresh to try again."
            : e instanceof Error
              ? e.message
              : String(e),
        );
        setHits([]);
      } finally {
        if (isCurrent()) {
          setSettled(searchKey);
          setLoading(false);
        }
      }
    },
    [debounced, scope, limit, searchKey, studio],
  );

  useEffect(() => {
    void runSearch();
  }, [runSearch, refreshKey]);

  const mutate = async (fn: () => Promise<unknown>) => {
    const mutationTicket = (mutationTicketRef.current += 1);
    try {
      await fn();
      if (mutationTicketRef.current !== mutationTicket) return;
      onSessionsChanged?.();
      const latest = latestSearchRef.current;
      await runSearch(latest.query, latest.scope);
    } catch (e) {
      if (mutationTicketRef.current !== mutationTicket) return;
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const searching = loading || (studio && (query.trim() !== debounced || settled !== searchKey));
  const refresh = () => {
    setNotice("");
    setRefreshCount((n) => n + 1);
  };

  return (
    <div className={studio ? "pane archive-pane studio-history" : "pane archive-pane"}>
      {studio ? (
        <div className="history-heading">
          <h1>Session history</h1>
          <button type="button" onClick={refresh} disabled={searching}>
            <IconRefresh /> Refresh
          </button>
        </div>
      ) : (
        <div className="pane__header archive-pane__header">
          <div>
            <div>Chat archive</div>
            <p className="field__hint archive-pane__lead">
              Search saved conversations. Pin to the sidebar. Delete moves to Trash first —
              permanent remove only from Trash.
            </p>
          </div>
        </div>
      )}

      <div
        className="archive-scope"
        role="tablist"
        aria-label="Archive scope"
        // Roving tabindex leaves the unselected tabs at -1, so without arrow
        // handling Archived and Trash were unreachable by keyboard entirely —
        // a keyboard-only user could not restore a trashed chat.
        onKeyDown={(e) => {
          const order = SCOPE_TABS.map(([id]) => id);
          const current = order.indexOf(scope);
          const next = nextRovingIndex(current < 0 ? 0 : current, order.length, e.key);
          if (next == null) return;
          e.preventDefault();
          setNotice("");
          setLimit(80);
          setScope(order[next]!);
          window.requestAnimationFrame(() => {
            document.getElementById(`archive-scope-tab-${order[next]}`)?.focus();
          });
        }}
      >
        {SCOPE_TABS.map(([id, label]) => (
          <button
            key={id}
            id={`archive-scope-tab-${id}`}
            type="button"
            role="tab"
            className="archive-scope__tab"
            aria-selected={scope === id}
            aria-controls="archive-scope-panel"
            tabIndex={scope === id ? 0 : -1}
            data-active={scope === id ? "true" : "false"}
            onClick={() => {
              setNotice("");
              setLimit(80);
              setScope(id);
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <div id="archive-scope-panel" role="tabpanel" aria-labelledby={`archive-scope-tab-${scope}`}>
        <div className="archive-search">
          <input
            className="field__control archive-search__input"
            type="search"
            value={query}
            onChange={(e) => {
              setNotice("");
              setLimit(80);
              setQuery(e.target.value);
            }}
            placeholder={scope === "trash" ? "Search trash…" : "Search titles and messages…"}
            aria-label="Search chat archive"
            autoFocus
          />
          {studio && !searching && !error && (
            <span role="status">
              {hits.length}
              {more && "+"} {hits.length === 1 && !more ? "match" : "matches"}
            </span>
          )}
        </div>

        {error ? (
          <p className="field__error" role="alert">
            {error}
          </p>
        ) : null}

        {studio && notice && (
          <p role="status" className="history-notice">
            {notice}
          </p>
        )}
        {searching ? (
          <p className="field__hint" role="status">
            Searching…
          </p>
        ) : studio && (error || (!hits.length && more)) ? null : hits.length === 0 ? (
          <div className="empty-state archive-pane__empty">
            <div className="empty-state__title">
              {debounced
                ? "No matches"
                : scope === "trash"
                  ? "Trash is empty"
                  : scope === "archived"
                    ? "No archived chats"
                    : "No chats yet"}
            </div>
            <p className="empty-state__body">
              {debounced
                ? "Try different keywords, or clear the search."
                : scope === "trash"
                  ? "Chats you move to Trash show up here for recovery."
                  : "Send a message in Chat — conversations auto-save here."}
            </p>
          </div>
        ) : studio ? (
          <HistoryReview
            history={history}
            hits={hits}
            busy={busy}
            activeSessionId={activeSessionId}
            onOpenSession={onOpenSession}
            onOpenSkills={onOpenSkills}
            onRefresh={refresh}
            onChanged={(message) => {
              setNotice(message);
              onSessionsChanged?.();
              setRefreshCount((n) => n + 1);
            }}
          />
        ) : (
          <ul className="archive-list">
            {hits.map((hit) => {
              const m = hit.meta;
              const active = m.id === activeSessionId;
              const trashed = Boolean(m.trashed);
              return (
                <li
                  key={m.id}
                  className="archive-row"
                  data-active={active ? "true" : undefined}
                  data-archived={m.archived ? "true" : undefined}
                  data-trashed={trashed ? "true" : undefined}
                >
                  <button
                    type="button"
                    className="archive-row__main"
                    onClick={() => {
                      if (trashed) {
                        setError("Restore this chat from Trash before opening it.");
                        return;
                      }
                      if (m.archived) {
                        setError("Unarchive this chat before opening it.");
                        return;
                      }
                      onOpenSession(m.id);
                    }}
                  >
                    <span className="archive-row__title">
                      {m.pinned ? (
                        <span className="archive-row__pin" title="Pinned" aria-hidden>
                          <IconPin />
                        </span>
                      ) : null}
                      {m.title}
                      {m.archived && !trashed ? (
                        <span className="archive-row__badge">archived</span>
                      ) : null}
                      {trashed ? (
                        <span className="archive-row__badge archive-row__badge--trash">trash</span>
                      ) : null}
                    </span>
                    <span className="archive-row__snippet">{hit.snippet || m.preview || "—"}</span>
                    <span className="archive-row__meta">
                      {m.message_count} msg · {formatWhen(m.trashed_at || m.updated_at)}
                      {debounced && hit.score > 0 ? ` · score ${hit.score.toFixed(1)}` : ""}
                    </span>
                  </button>
                  <div className="archive-row__actions">
                    {trashed ? (
                      <>
                        <button
                          type="button"
                          className="btn btn--ghost btn--sm"
                          onClick={() => void mutate(() => hostRestoreChatSession(m.id))}
                        >
                          Restore
                        </button>
                        <button
                          type="button"
                          className="btn btn--ghost btn--sm"
                          onClick={() => {
                            void (async () => {
                              const { dialogConfirm } = await import("../../lib/dialogs");
                              const ok = await dialogConfirm(
                                `Permanently delete “${m.title}”?\n\nThis cannot be undone.`,
                                { title: "Delete forever", kind: "warning" },
                              );
                              if (!ok) return;
                              void mutate(() => hostDeleteChatSession(m.id));
                            })();
                          }}
                        >
                          Delete forever
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          className="btn btn--ghost btn--sm"
                          title={m.pinned ? "Unpin from sidebar" : "Pin to sidebar"}
                          onClick={() => void mutate(() => hostPinChatSession(m.id, !m.pinned))}
                        >
                          {m.pinned ? "Unpin" : "Pin"}
                        </button>
                        <button
                          type="button"
                          className="btn btn--ghost btn--sm"
                          onClick={() =>
                            void mutate(() => hostArchiveChatSession(m.id, !m.archived))
                          }
                        >
                          {m.archived ? "Unarchive" : "Archive"}
                        </button>
                        <button
                          type="button"
                          className="btn btn--ghost btn--sm"
                          onClick={() => {
                            void (async () => {
                              const { dialogConfirm } = await import("../../lib/dialogs");
                              const ok = await dialogConfirm(
                                `Move “${m.title}” to Trash?\n\nYou can restore it later from the Trash tab.`,
                                { title: "Move to Trash", kind: "warning" },
                              );
                              if (!ok) return;
                              void mutate(() => hostTrashChatSession(m.id));
                            })();
                          }}
                        >
                          Trash
                        </button>
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {studio && !searching && !error && more && (
          <div className="history-more">
            {!hits.length && scope === "archived" && (
              <p>
                No archived chats in the first {limit} matches. Search more or narrow the terms.
              </p>
            )}
            <button type="button" onClick={() => setLimit(limit + 80)}>
              Search 80 more matches
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

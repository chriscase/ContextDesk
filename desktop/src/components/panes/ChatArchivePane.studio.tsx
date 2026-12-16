import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { IconArchive, IconChat, IconLogExplorer, IconPin, IconSkills } from "../icons";
import type { HistoryProps } from "./ChatArchivePane";
import "../../styles/components/studio-history.css";

type Hit = HistoryProps["hits"][number];
type History = HistoryProps["history"];
type Review = NonNullable<Awaited<ReturnType<History["inspectChat"]>>>;
type Action = Parameters<History["applyChange"]>[1] | "resume";

const PAGE_SIZE = 8;

export function HistoryReview(props: HistoryProps) {
  const { hits, activeSessionId, busy, history } = props;
  const [selected, setSelected] = useState(0);
  const detail = useRef<HTMLElement>(null);
  const start = Math.floor(selected / PAGE_SIZE) * PAGE_SIZE;
  const end = Math.min(start + PAGE_SIZE, hits.length);
  const hit = hits[selected] ?? hits[0]!;
  return (
    <div className="history-grid">
      <div>
        <ul aria-label="Saved conversations" className="history-list">
          {hits.slice(start, end).map(({ meta, snippet }, index) => (
            <li key={meta.id}>
              <button
                type="button"
                aria-pressed={hit.meta.id === meta.id}
                onClick={() => {
                  setSelected(start + index);
                  detail.current?.scrollIntoView?.({ block: "nearest" });
                }}
              >
                <strong>
                  {meta.pinned && <IconPin title="Pinned" />}
                  {meta.title}
                </strong>
                <span>{snippet || meta.preview || "No preview available"}</span>
                <small>
                  {history.formatWhen(meta.trashed_at || meta.updated_at)}
                  {" · "}
                  {meta.message_count} {meta.message_count === 1 ? "message" : "messages"}
                  {meta.linked_corpus_id && <IconLogExplorer title="Linked logs" />}
                  {activeSessionId === meta.id && <b>Current</b>}
                </small>
              </button>
            </li>
          ))}
        </ul>
        {hits.length > PAGE_SIZE && (
          <nav className="history-pager" aria-label="Pages of saved conversations">
            <button type="button" disabled={!start} onClick={() => setSelected(start - PAGE_SIZE)}>
              Previous
            </button>
            <span>
              {start + 1}–{end} of {hits.length}
            </span>
            <button type="button" disabled={end >= hits.length} onClick={() => setSelected(end)}>
              Next
            </button>
          </nav>
        )}
      </div>
      <article ref={detail} className="history-detail" aria-label="Conversation details">
        <SessionReview
          key={JSON.stringify([hit.meta.id, hit.meta.updated_at, busy])}
          {...props}
          hit={hit}
        />
      </article>
    </div>
  );
}

function SessionReview({
  history,
  hit,
  busy,
  onOpenSession,
  onOpenSkills,
  onChanged,
  onRefresh,
}: HistoryProps & { hit: Hit }) {
  const { meta } = hit;
  const [review, setReview] = useState<Review | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmation, setConfirmation] = useState<"trash" | "delete" | "resume" | null>(null);
  const [typed, setTyped] = useState("");
  const mounted = useRef(false);
  const prompt = useRef<HTMLDivElement>(null);

  // Identity and busy state are in the component key. Invalidate a pending
  // preflight as soon as the user changes rows, query, scope, or panes.
  useLayoutEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    let current = true;
    void history.inspectChat(meta).then(
      (result) => {
        if (!current) return;
        if (result) setReview(result);
        else setError("The saved chat changed or is no longer available.");
      },
      () => {
        if (current) setError("Could not read this saved chat.");
      },
    );
    return () => {
      current = false;
    };
  }, [history, meta]);

  useEffect(() => {
    if (confirmation) prompt.current?.focus();
  }, [confirmation]);

  const run = async (action: Action) => {
    if (busy || saving || !review || error || (action === "delete" && typed !== "DELETE")) return;
    setSaving(true);
    try {
      if (action === "resume") {
        const checked = await history.checkedResume(meta, review);
        if (!mounted.current) return;
        if (!checked) setError("This chat or its linked context changed. Review it again.");
        else onOpenSession(meta.id, checked);
        return;
      }
      const current = await history.readSnapshot(meta);
      if (!mounted.current) return;
      if (!current || current.pinned_skill_id !== review.links.skillId) {
        setError("The saved chat changed or is no longer available.");
        return;
      }
      const result = await history.applyChange(meta, action);
      // Once the host has accepted a change the session store still needs a
      // refresh, even if the operator has moved to another conversation.
      if (result) onChanged(result);
      else setError("Could not confirm the saved state of this chat.");
    } catch {
      setError("Could not confirm this action. Check the saved chat before trying again.");
    } finally {
      setSaving(false);
    }
  };

  if (error)
    return (
      <div className="history-problem">
        <p role="alert">{error}</p>
        <button type="button" onClick={onRefresh}>
          Refresh history
        </button>
      </div>
    );
  if (!review) return <p role="status">Checking saved context…</p>;

  const { skill, skillId, log, logId, logStatus, skillStatus } = review.links;
  const skillIssue = skillId && skillStatus !== "Enabled";
  const logIssue = logId && logStatus !== "Available";
  const trash = meta.trashed;
  return (
    <>
      <header>
        <span>
          {meta.archived || trash ? <IconArchive /> : <IconChat />}
          {trash ? "Trash" : meta.archived ? "Archived" : "Chat"} ·{" "}
          {history.formatWhen(meta.trashed_at || meta.updated_at)}
        </span>
        <h2>{meta.title}</h2>
        <p>
          {meta.message_count} {meta.message_count === 1 ? "message" : "messages"}
          {" · "}
          {review.citations} saved {review.citations === 1 ? "citation" : "citations"}
          {review.model && <> · {review.model}</>}
        </p>
      </header>
      {(hit.snippet || meta.preview) && <blockquote>{hit.snippet || meta.preview}</blockquote>}
      <div className="history-context">
        <div className="history-section">
          <h3>Saved context</h3>
          {onOpenSkills && (
            <button type="button" onClick={onOpenSkills}>
              Review skills
            </button>
          )}
        </div>
        <div className="history-link">
          <IconSkills />
          <div>
            <strong>{skill?.name || skillId || "Skill"}</strong>
            {skillId && <span>{skill && skill.id + " · "}Saved skill version unknown</span>}
          </div>
          <b data-tone={skillIssue ? "warn" : skillId ? "ok" : undefined}>{skillStatus}</b>
        </div>
        <div className="history-link">
          <IconLogExplorer />
          <div>
            <strong>{log?.name || logId || "Log corpus"}</strong>
            {log && <span>{log.count.toLocaleString()} events</span>}
          </div>
          <b data-tone={logIssue ? "warn" : logId ? "ok" : undefined}>{logStatus}</b>
        </div>
      </div>
      <details>
        <summary>Session details</summary>
        <dl>
          <dt>Session</dt>
          <dd>{meta.id}</dd>
          <dt>Saved revision</dt>
          <dd>{meta.updated_at}</dd>
          {logId && (
            <>
              <dt>Corpus</dt>
              <dd>{logId}</dd>
            </>
          )}
        </dl>
      </details>
      {busy ? (
        <p role="status">Wait for the current response to finish before making changes.</p>
      ) : confirmation ? (
        <div
          role="group"
          ref={prompt}
          tabIndex={-1}
          className="history-confirm"
          aria-labelledby="history-confirm-title"
        >
          <strong id="history-confirm-title">
            {confirmation === "delete"
              ? "Delete permanently"
              : confirmation === "trash"
                ? "Move to Trash"
                : "Resume with unavailable context"}{" "}
            — {meta.title}?
          </strong>
          {confirmation === "delete" ? (
            <label>
              This permanently removes the saved conversation. Type DELETE to confirm.
              <input value={typed} autoComplete="off" onChange={(e) => setTyped(e.target.value)} />
            </label>
          ) : (
            <p>
              {confirmation === "trash"
                ? "You can restore the chat later. Its sidebar pin and developer activity will be cleared."
                : "Messages and links stay intact. The next turn may lack the saved skill or logs. Opening a chat grants no permissions."}
            </p>
          )}
          <div className="history-actions">
            <button
              type="button"
              disabled={saving}
              onClick={() => {
                setConfirmation(null);
                setTyped("");
              }}
            >
              Cancel
            </button>
            <button
              type="button"
              className={confirmation === "resume" ? "history-primary" : "history-danger"}
              disabled={saving || (confirmation === "delete" && typed !== "DELETE")}
              onClick={() => void run(confirmation)}
            >
              {confirmation === "delete"
                ? "Permanently delete"
                : confirmation === "trash"
                  ? "Confirm move"
                  : "Resume anyway"}
            </button>
          </div>
        </div>
      ) : (
        <div className="history-actions">
          {trash ? (
            <button
              type="button"
              className="history-primary"
              disabled={saving}
              onClick={() => void run("restore")}
            >
              Restore to {meta.archived ? "Archived" : "Chats"}
            </button>
          ) : (
            <>
              {!meta.archived && (
                <button
                  type="button"
                  className="history-primary"
                  disabled={saving}
                  onClick={() =>
                    skillIssue || logIssue ? setConfirmation("resume") : void run("resume")
                  }
                >
                  Resume chat
                </button>
              )}
              <button type="button" disabled={saving} onClick={() => void run("archive")}>
                {meta.archived ? "Unarchive" : "Archive"}
              </button>
              <button type="button" disabled={saving} onClick={() => void run("pin")}>
                <IconPin /> {meta.pinned ? "Unpin" : "Pin"}
              </button>
            </>
          )}
          <button
            type="button"
            className="history-danger"
            disabled={saving}
            onClick={() => setConfirmation(trash ? "delete" : "trash")}
          >
            {trash ? "Delete forever" : "Move to Trash"}
          </button>
        </div>
      )}
    </>
  );
}

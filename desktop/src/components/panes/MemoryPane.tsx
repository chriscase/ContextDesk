import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  hostApproveMemoryCandidate,
  hostBatchApproveMemoryCandidates,
  hostDiscardMemoryCandidate,
  hostEditMemoryCandidate,
  hostListMemoryCandidates,
  hostPurgeMemoryGdpr,
  type MemoryCandidateDto,
} from "../../lib/host";

export type MemoryDoc = {
  path: string;
  title: string;
  body: string;
  /** Durable store id when reading from MemoryStore (Phase 1). */
  id?: string;
  /** Kind taxonomy string (fact, decision, …). */
  kind?: string;
  /** personal | workspace */
  scope?: string;
  /** status: active | superseded | retracted | … */
  status?: string;
  /** Accept preview: redaction classes applied before persist. */
  redactionPreview?: string[];
};

type Props = {
  docs: MemoryDoc[];
  activePath: string | null;
  onSelect: (path: string) => void;
  onSave: (path: string, body: string) => void;
  /** Optional: start a new note from empty state. */
  onCreateHint?: () => void;
  /** Request include_superseded listing from host (durable store). */
  onFilterChange?: (opts: {
    kind: string | null;
    includeSuperseded: boolean;
  }) => void;
  /** Open selected memory in Composition pane (#293). */
  onCompose?: (doc: MemoryDoc) => void;
  /** Open a bundled Help page from a contextual entry point. */
  onOpenHelp?: (pageId: string) => void;
};

const KIND_OPTIONS = [
  { value: "", label: "All kinds" },
  { value: "fact", label: "Fact" },
  { value: "decision", label: "Decision" },
  { value: "bookmark", label: "Bookmark" },
  { value: "preference", label: "Preference" },
  { value: "project_note", label: "Project note" },
  { value: "contact", label: "Contact" },
  { value: "term", label: "Term" },
  { value: "task", label: "Task" },
];

function kindLabel(kind: string): string {
  return KIND_OPTIONS.find((o) => o.value === kind)?.label ?? kind;
}

function snippet(body: string, max = 90): string {
  const t = body.replace(/\s+/g, " ").trim();
  if (!t) return "Empty body";
  return t.length > max ? `${t.slice(0, max)}…` : t;
}

function pct(n: number): string {
  return `${Math.round(n * 100)}%`;
}

export function MemoryPane({
  docs,
  activePath,
  onSelect,
  onSave,
  onCreateHint,
  onFilterChange,
  onCompose,
  onOpenHelp,
}: Props) {
  const [view, setView] = useState<"store" | "inbox">(
    activePath === "memory:review-inbox" ? "inbox" : "store",
  );
  const [kindFilter, setKindFilter] = useState("");
  const [includeSuperseded, setIncludeSuperseded] = useState(false);
  const [query, setQuery] = useState("");
  const [candidates, setCandidates] = useState<MemoryCandidateDto[]>([]);
  const [candBusy, setCandBusy] = useState(false);
  const [candError, setCandError] = useState<string | null>(null);
  const [activeCandId, setActiveCandId] = useState<string | null>(null);
  const selectedId = useRef<string | null>(null);
  const candidateRequest = useRef(0);
  const actionInFlight = useRef(false);
  const [editBody, setEditBody] = useState("");
  const [batchConfirm, setBatchConfirm] = useState("");
  const [purgeConfirm, setPurgeConfirm] = useState("");
  const [purgeOpen, setPurgeOpen] = useState(false);

  const chooseCandidate = (candidate: MemoryCandidateDto | null) => {
    selectedId.current = candidate?.id ?? null;
    setActiveCandId(selectedId.current);
    setEditBody(candidate?.content ?? "");
  };

  const refreshCandidates = useCallback(async () => {
    const request = ++candidateRequest.current;
    setCandError(null);
    try {
      const list = await hostListMemoryCandidates({ limit: 100 });
      if (candidateRequest.current !== request) return;
      const pending = list.filter((row) => row.status === "pending");
      setCandidates(pending);
      chooseCandidate(
        pending.find((row) => row.id === selectedId.current) ?? pending[0] ?? null,
      );
    } catch {
      if (candidateRequest.current !== request) return;
      setCandError("The review inbox is unavailable. Check the workspace and refresh.");
      setCandidates([]);
      chooseCandidate(null);
    }
  }, []);

  useEffect(() => {
    if (view === "inbox") {
      void refreshCandidates();
    }
  }, [view, refreshCandidates]);

  const filtered = useMemo(() => {
    let list = docs;
    if (kindFilter) {
      list = list.filter((d) => (d.kind ?? "") === kindFilter);
    }
    if (!includeSuperseded) {
      list = list.filter(
        (d) => !d.status || d.status === "active" || d.status === undefined,
      );
    }
    const q = query.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (d) =>
          d.title.toLowerCase().includes(q) ||
          d.body.toLowerCase().includes(q) ||
          (d.kind ?? "").includes(q),
      );
    }
    return list;
  }, [docs, kindFilter, includeSuperseded, query]);

  // A reviewed note might already be retracted or outside the returned
  // page. Never display an unrelated memory in place of a specific target.
  const selected = docs.find((d) => d.path === activePath);
  const missingTarget = !selected && activePath?.startsWith("memory:") &&
    activePath !== "memory:review-inbox";
  const active = selected ?? (missingTarget ? null : filtered[0] ?? null);
  const [draft, setDraft] = useState(active?.body ?? "");
  const [dirty, setDirty] = useState(false);
  const [syncedPath, setSyncedPath] = useState<string | null>(
    active?.path ?? null,
  );

  const isDurable = Boolean(active?.id || active?.path.startsWith("memory:"));
  const hasFilters = Boolean(kindFilter || query.trim() || includeSuperseded);

  // Re-sync draft when active doc path/body changes externally, unless dirty (#157).
  useEffect(() => {
    if (!active) {
      if (!dirty) {
        setDraft("");
        setSyncedPath(null);
      }
      return;
    }
    const pathChanged = active.path !== syncedPath;
    if (pathChanged) {
      setDraft(active.body);
      setDirty(false);
      setSyncedPath(active.path);
      return;
    }
    if (!dirty && draft !== active.body) {
      setDraft(active.body);
    }
  }, [active?.path, active?.body, active, dirty, draft, syncedPath]);

  const filterChange = useRef(onFilterChange);
  useEffect(() => {
    filterChange.current = onFilterChange;
  }, [onFilterChange]);
  useEffect(() => {
    filterChange.current?.({
      kind: kindFilter || null,
      includeSuperseded,
    });
  }, [kindFilter, includeSuperseded]);

  const canSave = Boolean(active) && dirty && !isDurable;

  const handleSave = () => {
    if (!active || isDurable) return;
    if (!dirty && !draft.trim() && active.body.trim()) {
      return;
    }
    if (!dirty) return;
    onSave(active.path, draft);
    setDirty(false);
  };

  const activeCand = candidates.find((c) => c.id === activeCandId) ?? null;
  const unsavedEdit = Boolean(activeCand && editBody !== activeCand.content);
  const reviewCandidate = async (action: "edit" | "approve" | "discard") => {
    if (!activeCand || actionInFlight.current || candBusy) return;
    if (action === "approve" && unsavedEdit) return;
    if (action === "edit" && (!editBody.trim() || !unsavedEdit)) return;
    actionInFlight.current = true;
    setCandBusy(true);
    setCandError(null);
    try {
      // The host accepts a candidate ID, not a revision. Re-read before
      // acting, especially when another window may have edited this inbox.
      const pending = await hostListMemoryCandidates({ limit: 100 });
      const fresh = pending.find((c) => c.id === activeCand.id);
      if (!fresh || fresh.status !== "pending" ||
          fresh.scope !== activeCand.scope || fresh.kind !== activeCand.kind ||
          fresh.title !== activeCand.title || fresh.content !== activeCand.content ||
          fresh.proposeSupersedeOf !== activeCand.proposeSupersedeOf) {
        await refreshCandidates();
        setCandError("This proposal changed. Review the current inbox before continuing.");
        return;
      }
      const id = fresh.id;
      if (action === "edit") {
        const updated = await hostEditMemoryCandidate({ id, content: editBody });
        setCandidates((prev) => prev.map((c) => c.id === id ? updated : c));
        chooseCandidate(updated);
      } else {
        if (action === "approve") await hostApproveMemoryCandidate(id);
        else await hostDiscardMemoryCandidate(id);
        await refreshCandidates();
        if (action === "approve") onCreateHint?.();
      }
    } catch {
      setCandError("The host did not confirm this change. Refresh before trying again.");
    } finally {
      setCandBusy(false);
      actionInFlight.current = false;
    }
  };

  const onBatchApprove = async () => {
    if (candBusy || unsavedEdit || actionInFlight.current) return;
    actionInFlight.current = true;
    setCandBusy(true);
    setCandError(null);
    try {
      const needConfirm = candidates.length > 3;
      await hostBatchApproveMemoryCandidates({
        minConfidence: 0.55,
        minSalience: 0.4,
        typeConfirm: needConfirm ? batchConfirm || undefined : undefined,
      });
      setBatchConfirm("");
      await refreshCandidates();
      onCreateHint?.();
    } catch (e) {
      setCandError(e instanceof Error ? e.message : String(e));
    } finally {
      setCandBusy(false);
      actionInFlight.current = false;
    }
  };

  const onPurge = async () => {
    if (!active?.id) return;
    setCandBusy(true);
    setCandError(null);
    try {
      await hostPurgeMemoryGdpr(active.id, purgeConfirm);
      setPurgeOpen(false);
      setPurgeConfirm("");
      onCreateHint?.();
    } catch (e) {
      setCandError(e instanceof Error ? e.message : String(e));
    } finally {
      setCandBusy(false);
    }
  };

  const emptyStore = docs.length === 0;
  const emptyFilter = !emptyStore && filtered.length === 0;

  return (
    <div className="pane pane--fill">
      <header className="pane-chrome">
        <h2 className="pane-chrome__title">Memory</h2>
        <div className="pane-chrome__meta" aria-live="polite">
          <span className="chip chip--static">
            {view === "store"
              ? `${filtered.length}${filtered.length !== docs.length ? ` / ${docs.length}` : ""} items`
              : `${candidates.length} pending`}
          </span>
          {dirty ? (
            <span className="chip" data-tone="warn">
              Unsaved
            </span>
          ) : null}
        </div>
        <div className="pane-chrome__actions">
          <div className="mem-view-toggle" role="tablist" aria-label="Memory view">
            <button
              type="button"
              role="tab"
              className="btn btn--ghost btn--sm"
              aria-selected={view === "store"}
              data-active={view === "store" ? "true" : "false"}
              disabled={candBusy}
              onClick={() => {
                if (activePath === "memory:review-inbox") onSelect(docs[0]?.path ?? "");
                setView("store");
              }}
            >
              Store
            </button>
            <button
              type="button"
              role="tab"
              className="btn btn--ghost btn--sm"
              aria-selected={view === "inbox"}
              data-active={view === "inbox" ? "true" : "false"}
              onClick={() => setView("inbox")}
            >
              Review inbox
              {candidates.length > 0 ? (
                <span className="chip chip--static" data-tone="warn">
                  {candidates.length}
                </span>
              ) : null}
            </button>
          </div>
          {onCreateHint ? (
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              disabled={candBusy || (view === "inbox" && unsavedEdit)}
              onClick={() => {
                onCreateHint();
                if (view === "inbox") void refreshCandidates();
              }}
            >
              Refresh
            </button>
          ) : null}
          {onCompose && view === "store" ? (
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={() =>
                onCompose({
                  path: "",
                  title: "Untitled draft",
                  body: "",
                })
              }
            >
              New draft
            </button>
          ) : null}
        </div>
      </header>

      {candError ? (
        <div className="callout callout--warn" role="alert">
          {candError}
        </div>
      ) : null}

      {view === "store" && missingTarget && (
        <p className="mem-detail__hint" role="status">
          This memory is unavailable in the current list. Refresh or choose another note.
        </p>
      )}

      {view === "inbox" ? (
        <div className="pane__split pane__split--memory">
          <div className="mem-inbox">
            <p className="mem-detail__hint">
              These are existing proposals. Editing saves a pending draft.
              Approve stores the reviewed text in the scope shown below.
              Discard removes the proposal from this inbox.
            </p>
            {candidates.length > 3 ? (
              <div className="mem-batch">
                <label className="field">
                  <span className="field__label">
                    Batch approve (type APPROVE if &gt;3)
                  </span>
                  <input
                    className="field__control"
                    value={batchConfirm}
                    onChange={(e) => setBatchConfirm(e.target.value)}
                    placeholder="APPROVE"
                    aria-label="Type APPROVE to confirm batch"
                  />
                </label>
                <button
                  type="button"
                  className="btn btn--primary btn--sm"
                  disabled={candBusy || unsavedEdit || batchConfirm !== "APPROVE"}
                  onClick={() => void onBatchApprove()}
                >
                  Batch approve high-confidence
                </button>
              </div>
            ) : candidates.length > 0 ? (
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                disabled={candBusy || unsavedEdit}
                onClick={() => void onBatchApprove()}
              >
                Approve all above floor
              </button>
            ) : null}
            <ul className="mem-list" aria-label="Candidate inbox">
              {candidates.length === 0 ? (
                <li className="mem-list__empty">
                  <div className="empty-state__title">Inbox empty</div>
                  <p className="empty-state__body">
                    After a chat turn that mentions facts, decisions, or
                    preferences, proposals land here for review.
                  </p>
                </li>
              ) : (
                candidates.map((c) => (
                  <li key={c.id}>
                    <button
                      type="button"
                      className="mem-list__item"
                      data-active={
                        c.id === (activeCand?.id ?? "") ? "true" : "false"
                      }
                      disabled={candBusy || unsavedEdit}
                      onClick={() => chooseCandidate(c)}
                    >
                      <span className="mem-list__title">
                        {c.title || c.kind}
                      </span>
                      <span className="mem-list__snippet">
                        {snippet(c.content)}
                      </span>
                      <span className="mem-list__meta">
                        <span className="chip chip--kind chip--static">
                          {kindLabel(c.kind)}
                        </span>
                        <span className="chip chip--static" title="Salience">
                          S {pct(c.salience)}
                        </span>
                        <span className="chip chip--static" title="Confidence">
                          C {pct(c.confidence)}
                        </span>
                        {c.proposeSupersedeOf ? (
                          <span className="chip chip--static" data-tone="warn">
                            supersede?
                          </span>
                        ) : null}
                      </span>
                    </button>
                  </li>
                ))
              )}
            </ul>
          </div>
          {activeCand ? (
            <div className="mem-detail">
              <div className="mem-detail__head">
                <h3 className="mem-detail__title">
                  {activeCand.title || activeCand.kind}
                </h3>
                <span className="chip chip--static">{kindLabel(activeCand.kind)}</span>
                <span className="chip chip--static">Destination · {activeCand.scope}</span>
                <span className="chip chip--static">{activeCand.cue}</span>
                <span className="chip chip--static">
                  S {pct(activeCand.salience)} · C {pct(activeCand.confidence)}
                </span>
              </div>
              {activeCand.proposeSupersedeOf ? (
                <div className="callout callout--warn" role="status">
                  Near-duplicate detected — approve will{" "}
                  <strong>supersede</strong>{" "}
                  {activeCand.proposeSupersedeOf.slice(0, 8)}… (not silent).
                </div>
              ) : null}
              {activeCand.sourceExcerpt ? (
                <p className="mem-detail__hint">
                  From conversation: “{snippet(activeCand.sourceExcerpt, 160)}”
                </p>
              ) : null}
              <label className="sr-only" htmlFor="candidate-body">
                Candidate content
              </label>
              <textarea
                id="candidate-body"
                disabled={candBusy}
                className="mem-detail__body"
                value={editBody}
                onChange={(e) => setEditBody(e.target.value)}
              />
              {unsavedEdit && (
                <p role="status" className="mem-detail__hint">
                  Save your edit before approving, or undo it to keep the pending version.
                </p>
              )}
              <footer className="mem-detail__footer">
                {unsavedEdit && (
                  <button type="button" className="btn btn--ghost" disabled={candBusy}
                    onClick={() => setEditBody(activeCand.content)}>Undo edit</button>
                )}
                <button
                  type="button"
                  className="btn btn--ghost"
                  disabled={candBusy || !unsavedEdit || !editBody.trim()}
                  onClick={() => void reviewCandidate("edit")}
                >
                  Save edit
                </button>
                <button
                  type="button"
                  className="btn btn--ghost"
                  disabled={candBusy || unsavedEdit}
                  onClick={() => void reviewCandidate("discard")}
                >
                  Discard
                </button>
                <button
                  type="button"
                  className="btn btn--primary"
                  disabled={candBusy || unsavedEdit || !editBody.trim()}
                  onClick={() => void reviewCandidate("approve")}
                >
                  Approve → store
                </button>
              </footer>
            </div>
          ) : (
            <div className="pane-empty">
              <h3 className="pane-empty__title">No candidate selected</h3>
              <p className="pane-empty__lead">
                Chat cues fill this inbox; you approve every durable write.
              </p>
            </div>
          )}
        </div>
      ) : (
        <>
          <div className="pane__toolbar">
            <input
              className="field__control"
              placeholder="Search memories…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search memories"
            />
            <select
              className="field__control field__control--select"
              value={kindFilter}
              onChange={(e) => setKindFilter(e.target.value)}
              aria-label="Filter by kind"
            >
              {KIND_OPTIONS.map((o) => (
                <option key={o.value || "all"} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            <label className="pane__toolbar-toggle">
              <input
                type="checkbox"
                checked={includeSuperseded}
                onChange={(e) => setIncludeSuperseded(e.target.checked)}
              />
              Superseded
            </label>
          </div>

          {emptyStore ? (
            <div className="pane-empty">
              <div
                className="pane-empty__glyph pane-empty__glyph--memory"
                aria-hidden
              />
              <h3 className="pane-empty__title">No memories yet</h3>
              <p className="pane-empty__lead">
                The second brain fills from conversation proposals you approve
                in the Review inbox, Accept on agent SoftWrite, or Compose.
              </p>
              <div className="pane-empty__actions">
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={() => setView("inbox")}
                >
                  Open review inbox
                </button>
                {onCompose ? (
                  <button
                    type="button"
                    className="btn btn--ghost"
                    onClick={() =>
                      onCompose({
                        path: "",
                        title: "Untitled draft",
                        body: "",
                      })
                    }
                  >
                    Open Compose
                  </button>
                ) : null}
                {onOpenHelp ? (
                  <button
                    type="button"
                    className="btn btn--ghost"
                    onClick={() => onOpenHelp("memory-overview")}
                  >
                    Learn how Memory works
                  </button>
                ) : null}
              </div>
            </div>
          ) : (
            <div className="pane__split pane__split--memory">
              <ul className="mem-list" aria-label="Memory list">
                {emptyFilter ? (
                  <li className="mem-list__empty">
                    <div className="empty-state__title">No matches</div>
                    <p className="empty-state__body">
                      {hasFilters
                        ? "Try clearing search or filters."
                        : "Nothing to show."}
                    </p>
                  </li>
                ) : (
                  filtered.map((d) => (
                    <li key={d.path}>
                      <button
                        type="button"
                        className="mem-list__item"
                        data-active={
                          d.path === (active?.path ?? "") ? "true" : "false"
                        }
                        onClick={() => {
                          onSelect(d.path);
                          setDraft(d.body);
                          setDirty(false);
                          setSyncedPath(d.path);
                          setPurgeOpen(false);
                        }}
                      >
                        <span className="mem-list__title">
                          {d.title || d.kind || "Memory"}
                        </span>
                        <span className="mem-list__snippet">
                          {snippet(d.body)}
                        </span>
                        <span className="mem-list__meta">
                          {d.kind ? (
                            <span className="chip chip--kind chip--static">
                              {kindLabel(d.kind)}
                            </span>
                          ) : null}
                          {d.scope ? (
                            <span className="chip chip--static">{d.scope}</span>
                          ) : null}
                          {d.status && d.status !== "active" ? (
                            <span
                              className="chip chip--static"
                              data-tone="warn"
                            >
                              {d.status}
                            </span>
                          ) : null}
                        </span>
                      </button>
                    </li>
                  ))
                )}
              </ul>

              {active ? (
                <div className="mem-detail">
                  <div className="mem-detail__head">
                    <h3 className="mem-detail__title">
                      {active.title || active.kind || "Memory"}
                    </h3>
                    {active.kind ? (
                      <span className="chip chip--kind chip--static">
                        {kindLabel(active.kind)}
                      </span>
                    ) : null}
                    {active.scope ? (
                      <span className="chip chip--static">{active.scope}</span>
                    ) : null}
                    {active.id ? (
                      <span
                        className="chip chip--mono chip--static"
                        title={active.id}
                      >
                        {active.id.slice(0, 8)}…
                      </span>
                    ) : (
                      <span
                        className="chip chip--mono chip--static"
                        title={active.path}
                      >
                        file
                      </span>
                    )}
                    {active.status && active.status !== "active" ? (
                      <span className="chip chip--static" data-tone="warn">
                        {active.status}
                      </span>
                    ) : null}
                    {dirty ? (
                      <span className="chip" data-tone="warn">
                        Unsaved
                      </span>
                    ) : null}
                  </div>
                  {active.status === "retracted" ? (
                    <div className="callout callout--warn" role="status">
                      Retracted (soft tombstone) — hidden from default recall;
                      reversible. Permanent GDPR purge is type-to-confirm
                      PURGE.
                    </div>
                  ) : null}
                  {active.redactionPreview &&
                  active.redactionPreview.length > 0 ? (
                    <div className="callout callout--warn" role="status">
                      Secrets redacted before save:{" "}
                      {active.redactionPreview.join(", ")}
                    </div>
                  ) : null}
                  <label className="sr-only" htmlFor="memory-body">
                    Memory body
                  </label>
                  <textarea
                    id="memory-body"
                    className="mem-detail__body"
                    value={draft}
                    readOnly={isDurable}
                    onChange={(e) => {
                      if (isDurable) return;
                      setDraft(e.target.value);
                      setDirty(true);
                    }}
                  />
                  <footer className="mem-detail__footer">
                    {isDurable ? (
                      <>
                        <p className="mem-detail__hint">
                          Store-backed — hand-edit in Compose, or ask the agent
                          to supersede / retract.
                        </p>
                        {onCompose ? (
                          <button
                            type="button"
                            className="btn btn--primary"
                            onClick={() => onCompose(active)}
                          >
                            Compose / edit
                          </button>
                        ) : null}
                        {active.id ? (
                          <button
                            type="button"
                            className="btn btn--ghost"
                            data-tone="danger"
                            onClick={() => setPurgeOpen((v) => !v)}
                          >
                            GDPR purge…
                          </button>
                        ) : null}
                      </>
                    ) : (
                      <>
                        <p className="mem-detail__hint">
                          Workspace file note — Save writes the markdown file.
                        </p>
                        <button
                          type="button"
                          className="btn btn--primary"
                          disabled={!canSave}
                          onClick={handleSave}
                        >
                          Save note
                        </button>
                      </>
                    )}
                  </footer>
                  {purgeOpen && active.id ? (
                    <div className="mem-purge callout callout--warn">
                      <p>
                        Hard-delete content and keep a tombstone. This is{" "}
                        <strong>not</strong> reversible retract. Type{" "}
                        <code>PURGE</code> to confirm.
                      </p>
                      <input
                        className="field__control"
                        value={purgeConfirm}
                        onChange={(e) => setPurgeConfirm(e.target.value)}
                        placeholder="PURGE"
                        aria-label="Type PURGE to confirm"
                      />
                      <button
                        type="button"
                        className="btn btn--primary"
                        disabled={candBusy || purgeConfirm !== "PURGE"}
                        onClick={() => void onPurge()}
                      >
                        Permanently purge
                      </button>
                    </div>
                  ) : null}
                </div>
              ) : (
                <div className="pane-empty">
                  <div
                    className="pane-empty__glyph pane-empty__glyph--memory"
                    aria-hidden
                  />
                  <h3 className="pane-empty__title">Nothing selected</h3>
                  <p className="pane-empty__lead">
                    Pick a memory from the list to inspect, or open Compose to
                    draft a new one.
                  </p>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

/**
 * The unified import flow — one component, two entry skins.
 *
 * The Logs pane renders it inline; guided setup embeds the same component
 * inside its wizard step. The ordinary path is deliberately short: choose
 * input → "Ready to import" → Import. The selector appears only when the
 * preview forces a decision or the user asks for it; timezone review is a
 * non-blocking card on the summary, after atomic publication.
 */
import { useEffect, useReducer, useRef, useState } from "react";
import type { EngineClient } from "@contextdesk/client";
import { EngineError } from "@contextdesk/client";
import {
  activityOutcomeFromImportClass,
  type ImportRunInput,
} from "../../lib/activity/types";
import { sealImportOperatorMessage } from "../../lib/importOutcome";
import { openDirectoryDialog, openFileDialog } from "../../lib/dialogs";
import { ProcessProgressPanel } from "../wizards/ProcessProgressPanel";
import type { ProcessProgressDto } from "../wizards/types";
import { EvidenceSelector } from "./EvidenceSelector";
import { ImportInventory, ImportReceipt } from "./ImportReview";
import { TimeReviewCard } from "./TimeReviewCard";
import {
  INITIAL_IMPORT_FLOW_STATE,
  importDisabledReason,
  importFlowReducer,
  classifiedImportClass,
  selectedForRun,
  selectedImportableCount,
  type ImportFlowState,
} from "./importFlowState";

type Props = {
  engine: EngineClient;
  /** Pane renders headers/actions inline; guided fits the wizard body. */
  variant: "pane" | "guided";
  /** Called after atomic publication with the new corpus id. */
  onPublished?: (corpusId: string) => void;
  /** Called immediately before the trusted host import command starts. */
  onRunStarted?: (
    sourceKind: ImportRunInput["sourceKind"],
  ) => string | null | undefined;
  /**
   * Called exactly once when a reviewed import attempt settles. The payload
   * contains measured start/end clocks and the host report when publication
   * succeeded; cancellation and failure never pretend a corpus exists.
   */
  onRunSettled?: (run: ImportRunInput) => void;
  /** Called after the summary card applies or undoes source timezones. */
  onTimezoneChanged?: (corpusId: string) => void;
  /**
   * The hosting surface already renders its own `ProcessProgressPanel` from
   * the same host progress stream and owns cancel for it (LogPane does, for
   * every import kind — quick, re-analysis, and reviewed). When true,
   * ImportFlow must not render a second, duplicate panel for its own
   * "running" stage. Defaults to false: an ImportFlow used on its own (the
   * guided setup wizard, or in isolation) owns and shows its own progress.
   */
  hostOwnsProgress?: boolean;
  /**
   * Monotonic close-request signal from the hosting surface (wizard Cancel,
   * Escape). Outside a run the flow exits immediately; during a run it
   * requests cancellation and stays truthfully visible until the engine
   * acknowledges. `onExit` fires exactly when leaving is safe.
   */
  exitSignal?: number;
  onExit?: () => void;
  /** Fixture start state for visual tests and previews. Never set in product code. */
  initialState?: ImportFlowState;
};

export function ImportFlow({
  engine,
  variant,
  onPublished,
  onRunStarted,
  onRunSettled,
  onTimezoneChanged,
  hostOwnsProgress = false,
  exitSignal = 0,
  onExit,
  initialState,
}: Props) {
  const [state, dispatch] = useReducer(
    importFlowReducer,
    initialState ?? INITIAL_IMPORT_FLOW_STATE,
  );
  const [diagnosticId, setDiagnosticId] = useState<string | null>(null);
  const diagnosticIdRef = useRef<string | null>(null);
  const [diagnosticMessage, setDiagnosticMessage] = useState<string | null>(null);
  const [diagnosticSaving, setDiagnosticSaving] = useState(false);
  const [diagnosticReserving, setDiagnosticReserving] = useState(false);
  const reserveDiagnostic = async () => {
    diagnosticIdRef.current = null;
    setDiagnosticId(null);
    setDiagnosticMessage(null);
    if (!engine.import.beginDiagnostic) return undefined;
    try {
      const id = await engine.import.beginDiagnostic();
      if (!mountedRef.current) return undefined;
      diagnosticIdRef.current = id;
      setDiagnosticId(id);
      return id;
    } catch {
      if (mountedRef.current) setDiagnosticMessage("Import diagnostics are unavailable for this attempt.");
      return undefined;
    }
  };
  const exportDiagnostic = async () => {
    const id = diagnosticIdRef.current;
    if (!id || !engine.import.saveDiagnostic) return;
    setDiagnosticSaving(true);
    setDiagnosticMessage(null);
    try {
      const result = await engine.import.saveDiagnostic(id);
      if (mountedRef.current && diagnosticIdRef.current === id) {
        setDiagnosticMessage(result.status === "saved" ? "Import diagnostic saved." : "Export cancelled. No file was written.");
      }
    } catch {
      if (mountedRef.current && diagnosticIdRef.current === id) {
        setDiagnosticMessage("Could not export this attempt. Its report may have expired; existing files are never replaced.");
      }
    } finally {
      if (mountedRef.current) setDiagnosticSaving(false);
    }
  };
  // Selection operations always allocate a new set. An unchanged retry keeps
  // its approval, but a new plan, selection or destination requires a new one.
  type ReviewedInput = Pick<ImportFlowState, "plan" | "selected" | "path" | "corpusName">;
  const [approved, setApproved] = useState<ReviewedInput | null>(null);
  const confirms = (review: ImportFlowState) => Boolean(approved &&
    approved.plan === review.plan &&
    approved.selected === review.selected &&
    approved.path === review.path &&
    approved.corpusName === review.corpusName);
  const confirmed = confirms(state);
  const [refreshRequired, setRefreshRequired] = useState(false);
  const runActiveRef = useRef(false);
  const progressOwner = useRef<{correlationId?: string; operationId?: string} | null>(null);
  const [previewExitRequested, setPreviewExitRequested] = useState(false);
  const [previewCancelError, setPreviewCancelError] = useState<string | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;
  const mountedRef = useRef(true);
  const previewActiveRef = useRef(false);
  const previewExitRequestedRef = useRef(false);
  const previewExitAcknowledgedRef = useRef(false);
  const previewCancelRequestedRef = useRef(false);
  const onExitRef = useRef(onExit);
  onExitRef.current = onExit;

  useEffect(() => {
    return engine.events.onProcessProgress((progress) => {
      const owner = progressOwner.current;
      if (progress.kind !== "log_ingest" || !owner) return;
      // Tauri adds invocation IDs to the shared progress DTO. Older adapters
      // can still report untagged progress until we receive a bound update.
      const { correlation_id, operation_id } = progress as ProcessProgressDto;
      if (correlation_id && owner.correlationId && correlation_id !== owner.correlationId) return;
      if (owner.operationId && owner.operationId !== operation_id) return;
      if (operation_id) owner.operationId = operation_id;
      dispatch({ type: "PROGRESS", progress });
    });
  }, [engine]);

  // Close requests: outside active engine work exit immediately; during preview
  // or import request cancellation and stay visible until the operation itself
  // settles. `cancel()` only acknowledges the request, not worker termination,
  // so the preview promise is the safe-to-close acknowledgement.
  const lastExitSignal = useRef(exitSignal);
  useEffect(() => {
    if (exitSignal === lastExitSignal.current) return;
    lastExitSignal.current = exitSignal;
    if (previewActiveRef.current) {
      previewExitRequestedRef.current = true;
      setPreviewExitRequested(true);
      if (!previewCancelRequestedRef.current) {
        previewCancelRequestedRef.current = true;
        void engine.import.cancel().catch((error: unknown) => {
          if (!mountedRef.current || !previewActiveRef.current) return;
          setPreviewCancelError(error instanceof Error ? error.message : String(error));
        });
      }
      return;
    }
    if (stateRef.current.stage !== "running") {
      onExit?.();
      return;
    }
    dispatch({ type: "EXIT_REQUESTED" });
    void engine.import.cancel();
  }, [exitSignal, engine, onExit]);

  // Acknowledgement: once a requested exit sees the run reach any terminal
  // state — cancelled, failed, or published — leaving is safe.
  useEffect(() => {
    if (!state.exitRequested) return;
    if (
      state.stage === "run_cancelled" ||
      state.stage === "run_failed" ||
      state.stage === "summary"
    ) {
      onExit?.();
    }
  }, [state.exitRequested, state.stage, onExit]);

  // Unmount while engine work is still live (App-level teardown): request
  // cancellation as a backstop and suppress every late preview state update.
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (previewActiveRef.current && !previewCancelRequestedRef.current) {
        previewCancelRequestedRef.current = true;
        void engine.import.cancel().catch(() => undefined);
      }
      if (stateRef.current.stage === "running") {
        void engine.import.cancel();
      }
    };
  }, [engine]);

  const choose = async (kind: "directory" | "file") => {
    const path =
      kind === "directory"
        ? await openDirectoryDialog("Choose log folder")
        : await openFileDialog("Choose log file or ZIP", [
            { name: "Logs", extensions: ["log", "txt", "json", "jsonl", "zip"] },
          ]);
    if (path && mountedRef.current) await preview(path);
  };

  const preview = async (path: string) => {
    if (previewActiveRef.current || runActiveRef.current) return;
    setApproved(null);
    setRefreshRequired(false);
    dispatch({ type: "PATH_CHOSEN", path });
    previewActiveRef.current = true;
    previewExitRequestedRef.current = false;
    previewExitAcknowledgedRef.current = false;
    previewCancelRequestedRef.current = false;
    setPreviewExitRequested(false);
    setPreviewCancelError(null);
    try {
      const id = await reserveDiagnostic();
      if (!mountedRef.current || previewExitRequestedRef.current) return;
      const plan = await engine.import.preview(path, id);
      if (!mountedRef.current || previewExitRequestedRef.current) return;
      dispatch({ type: "PREVIEW_OK", plan });
    } catch (error) {
      if (!mountedRef.current || previewExitRequestedRef.current) return;
      dispatch({
        type: "PREVIEW_FAILED",
        message: sealImportOperatorMessage(
          error instanceof Error ? error.message : String(error),
        ),
      });
    } finally {
      previewActiveRef.current = false;
      if (
        mountedRef.current &&
        previewExitRequestedRef.current &&
        !previewExitAcknowledgedRef.current
      ) {
        previewExitAcknowledgedRef.current = true;
        onExitRef.current?.();
      }
    }
  };

  const runImport = async () => {
    const current = stateRef.current;
    if (current.stage !== "preflight" || !confirms(current) || runActiveRef.current ||
        importDisabledReason(current) !== null || !current.path || !current.plan) return;
    runActiveRef.current = true;
    const startedAtMs = Date.now();
    const sourceKind: ImportRunInput["sourceKind"] =
      current.report?.sourceKind === "archive"
        ? "zip"
        : current.report?.sourceKind ?? "unknown";
    dispatch({ type: "RUN_STARTED" });
    try {
      let id: string | undefined;
      if (engine.import.beginDiagnostic) {
        setDiagnosticReserving(true);
        id = await reserveDiagnostic();
        if (mountedRef.current) setDiagnosticReserving(false);
      }
      if (!mountedRef.current || stateRef.current.exitRequested) {
        dispatch({ type: "RUN_CANCELLED" });
        onRunSettled?.({ startedAtMs, endedAtMs: Date.now(), outcome: "cancelled", sourceKind });
        return;
      }
      // Only expose cancellable parent activity after reservation. There is
      // no host import to cancel while beginDiagnostic is still pending.
      const correlationId = onRunStarted?.(sourceKind) ??
        (globalThis.crypto?.randomUUID ? "import:" + globalThis.crypto.randomUUID() : undefined);
      progressOwner.current = {correlationId};
      const report = await engine.import.run({
        diagnosticId: id,
        path: current.path,
        name: current.corpusName.trim() || undefined,
        planToken: current.plan.planToken,
        planVersion: current.plan.planVersion,
        selected: selectedForRun(current),
        correlationId,
      });
      dispatch({ type: "PUBLISHED", report });
      onRunSettled?.({
        startedAtMs,
        endedAtMs: Date.now(),
        outcome: activityOutcomeFromImportClass(
          classifiedImportClass(report),
        ),
        sourceKind,
        report,
      });
      onPublished?.(report.corpusId);
    } catch (error) {
      if (error instanceof EngineError && error.code === "cancelled") {
        dispatch({ type: "RUN_CANCELLED" });
        onRunSettled?.({
          startedAtMs,
          endedAtMs: Date.now(),
          outcome: "cancelled",
          sourceKind,
        });
      } else {
        if (error instanceof EngineError && (error.code === "conflict" || error.code === "invalid")) {
          // The host refused the plan. Do not offer a retry using its old binding.
          setApproved(null);
          setRefreshRequired(true);
        }
        dispatch({
          type: "RUN_FAILED",
          message: sealImportOperatorMessage(
            error instanceof Error ? error.message : String(error),
          ),
          outcome: error instanceof EngineError ? error.outcome : undefined,
        });
        onRunSettled?.({
          startedAtMs,
          endedAtMs: Date.now(),
          outcome: "failed",
          sourceKind,
        });
      }
    } finally {
      runActiveRef.current = false;
      progressOwner.current = null;
    }
  };

  const disabledReason = importDisabledReason(state);
  const operationId = (state.progress as ProcessProgressDto | null)?.operation_id;
  const report = state.report;
  const counts = report?.counts;
  const importableSelected = selectedImportableCount(state);
  const unresolvedTime = state.runReport
    ? state.runReport.confidence.counts.unresolved
    : 0;
  const runClass = classifiedImportClass(state.runReport);
  const runIsComplete = runClass === "complete";
  const runDefects = state.runReport?.outcome?.defects ?? [];
  const failedOutcome = state.errorOutcome;
  const failedDefects = failedOutcome?.defects ?? [];
  const failedPublished = failedOutcome?.published === true;

  return (
    <div className={`import-flow import-flow--${variant}`}>
      {diagnosticId && engine.import.saveDiagnostic && !["choose", "previewing", "running"].includes(state.stage) ? (
        <section className="import-flow__diagnostic" aria-label="Import diagnostic">
          <button type="button" disabled={diagnosticSaving} onClick={() => void exportDiagnostic()}>
            {diagnosticSaving ? "Exporting…" : "Export import diagnostic…"}
          </button>
          <p className="import-flow__hint">Privacy-safe counts and reason codes from this attempt only. No paths, filenames, log text, timestamps, credentials, or provider details. Save to a new JSON file.</p>
          {diagnosticMessage ? <p role="status">{diagnosticMessage}</p> : null}
        </section>
      ) : null}
      {state.stage === "choose" ? (
        <section className="import-flow__choose" aria-label="Choose input">
          <p className="import-flow__lead">
            Preview a log file, folder or ZIP before creating a local analysis corpus.
            The importer applies redaction rules. Review sensitive inputs first because
            automatic detection can miss secrets.
          </p>
          <div className="import-flow__choose-actions">
            <button type="button" className="import-flow__primary" onClick={() => void choose("directory")}>
              Choose folder…
            </button>
            <button type="button" onClick={() => void choose("file")}>
              Choose file or ZIP…
            </button>
          </div>
        </section>
      ) : null}

      {state.stage === "previewing" ? (
        <p className="import-flow__status" role="status">
          {previewExitRequested
            ? previewCancelError
              ? `Could not request preview cancellation (${previewCancelError}). Waiting for the preview to finish safely…`
              : "Cancelling preview — waiting for the engine to acknowledge…"
            : "Looking at what’s inside… nothing is imported yet."}
        </p>
      ) : null}

      {state.stage === "preview_failed" ? (
        <section className="import-flow__error-panel" role="alert">
          <p>Could not read this selection: {state.error}</p>
          <div className="import-flow__row">
            <button type="button" onClick={() => dispatch({ type: "BACK" })}>
              Choose something else
            </button>
          </div>
        </section>
      ) : null}

      {state.stage === "preflight" && report && counts ? (
        <section className="import-flow__preflight" aria-label="Ready to import">
          <header className="import-flow__preflight-head">
            <strong>
              Ready to import — {importableSelected} source
              {importableSelected === 1 ? "" : "s"}
            </strong>
            <span className="import-flow__chips">
              <span className="import-review__chip-label">Preview totals</span>
              {counts.ready > 0 ? <span className="import-selector__chip import-selector__chip--ready">{counts.ready} ready</span> : null}
              {counts.review > 0 ? <span className="import-selector__chip import-selector__chip--review">{counts.review} review</span> : null}
              {counts.rawFallback > 0 ? <span className="import-selector__chip import-selector__chip--raw_fallback">{counts.rawFallback} raw</span> : null}
              {counts.blocked > 0 ? <span className="import-selector__chip import-selector__chip--blocked">{counts.blocked} blocked</span> : null}
            </span>
          </header>
          {state.plan && state.path && (
            <ImportInventory plan={state.plan} selected={state.selected} path={state.path} />
          )}
          <p className="import-flow__hint">
            The desktop importer applies redaction rules and may build a local embedding
            index. Sensitive text can remain in the local corpus. Original files stay
            unchanged. The importer does not send logs to your chat model.
          </p>
          <dl className="import-flow__facts">
            <dt>Corpus name</dt>
            <dd>
              <input
                className="import-flow__name"
                value={state.corpusName}
                aria-label="Corpus name"
                onChange={(event) => dispatch({ type: "NAME_CHANGED", name: event.target.value })}
              />
            </dd>
          </dl>
          <label className="import-flow__confirm">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(event) => setApproved(event.target.checked ? {
                plan: state.plan, path: state.path, corpusName: state.corpusName,
                selected: state.selected,
              } : null)}
            />
            I understand and want to proceed (SoftWrite Accept)
          </label>
          <div className="import-flow__row">
            <button type="button" className="import-flow__ghost" onClick={() => dispatch({ type: "OPEN_SELECTOR" })}>
              Review selection…
            </button>
            <span className="import-flow__spacer" />
            <button type="button" onClick={() => dispatch({ type: "BACK" })}>
              Back
            </button>
            <button
              type="button"
              className="import-flow__primary"
              disabled={disabledReason !== null || !confirmed}
              aria-describedby={disabledReason || !confirmed ? "import-flow-disabled-reason" : undefined}
              onClick={() => void runImport()}
            >
              Import
            </button>
          </div>
          {disabledReason || !confirmed ? (
            <p className="import-flow__reason" id="import-flow-disabled-reason">
              {disabledReason ?? "Tick the SoftWrite confirmation to enable Import."}
            </p>
          ) : null}
          <p className="import-flow__hint">
            A complete or partial import publishes one corpus. Review any defects
            before trusting a partial result. Rejected and cancelled imports leave
            the library unchanged.
          </p>
        </section>
      ) : null}

      {state.stage === "selector" && report ? (
        <>
          <EvidenceSelector key={state.plan?.planToken} report={report} selected={state.selected} dispatch={dispatch}
            onInspect={engine.import.inspectEvidence && state.path && state.plan ? (identity) => engine.import.inspectEvidence!({ path: state.path!, planToken: state.plan!.planToken, planVersion: state.plan!.planVersion, identity }) : undefined} />
          <div className="import-flow__row">
            <span className="import-flow__spacer" />
            <button type="button" onClick={() => dispatch({ type: "CLOSE_SELECTOR" })}>
              Done
            </button>
          </div>
          {disabledReason ? (
            <p className="import-flow__reason">{disabledReason}</p>
          ) : null}
        </>
      ) : null}

      {operationId ? <div className="import-review__operation">Import operation <code>{operationId}</code></div> : null}

      {state.stage === "running" ? (
        <>
          {diagnosticReserving ? (
            <p className="import-flow__status" role="status">Preparing import diagnostics…</p>
          ) : !hostOwnsProgress ? (
            // A host that owns progress (LogPane) already renders its own
            // ProcessProgressPanel from the same host progress stream, with
            // its own cancel wiring — rendering one here too duplicated the
            // panel for a reviewed import. Any other host (the guided setup
            // wizard, or ImportFlow used on its own) has no such parent, so
            // it keeps rendering — and owning cancel for — its own panel.
            <ProcessProgressPanel
              progress={(state.progress as ProcessProgressDto | null) ?? null}
              kind="log_ingest"
              error={null}
              onCancel={() => {
                void engine.import.cancel();
              }}
            />
          ) : null}
          {state.exitRequested ? (
            <p className="import-flow__reason" role="status">
              {state.progress && state.progress.cancellable === false
                ? "Publication is in progress and cannot be cancelled. This stays visible until it completes."
                : "Cancelling — waiting for the engine to acknowledge…"}
            </p>
          ) : null}
        </>
      ) : null}

      {state.stage === "run_failed" ? (
        <section className="import-flow__error-panel" role="alert">
          <p>
            {failedOutcome?.class === "rejected"
              ? `Import rejected: ${state.error}`
              : `Import failed: ${state.error}`}
          </p>
          {failedDefects.length > 0 ? (
            <ul className="import-flow__defects">
              {failedDefects.map((defect) => (
                <li key={`${defect.code}:${defect.source.identity}`}>
                  {defect.source.identity} — {defect.code}
                </li>
              ))}
            </ul>
          ) : null}
          <p className="import-flow__hint">
            {failedPublished
              ? "A corpus was published before this failure — the library is not unchanged."
              : "Nothing was published — the library is unchanged."}
          </p>
          {refreshRequired && !failedPublished ? (
            <p className="import-flow__hint">
              The engine could not accept this plan. Wait for any other import to finish,
              then refresh the preview and check the suggested selection again.
            </p>
          ) : null}
          <div className="import-flow__row">
            {!refreshRequired && !failedPublished ? (
              <button type="button" onClick={() => dispatch({ type: "RETRY" })}>
                Back to review
              </button>
            ) : null}
            {state.path && !failedPublished ? (
              <button type="button" onClick={() => state.path && void preview(state.path)}>
                Refresh preview
              </button>
            ) : null}
            <button type="button" onClick={() => dispatch({ type: "RESET" })}>
              Choose different input
            </button>
          </div>
        </section>
      ) : null}

      {state.stage === "run_cancelled" ? (
        <section className="import-flow__error-panel" role="status">
          <p>Import cancelled. Nothing was published — the library is unchanged.</p>
          <div className="import-flow__row">
            <button type="button" onClick={() => dispatch({ type: "RETRY" })}>
              Back to review
            </button>
          </div>
        </section>
      ) : null}

      {state.stage === "summary" && state.runReport ? (
        <section
          className="import-flow__summary"
          aria-label={
            runIsComplete
              ? "Import finished"
              : runClass === "partial"
                ? "Import finished with defects"
                : "Import finished with unverified outcome"
          }
        >
          <p
            className={
              runIsComplete
                ? "import-flow__done"
                : "import-flow__done import-flow__done--partial"
            }
            role="status"
          >
            {runIsComplete
              ? `Import finished — corpus ${state.runReport.corpusId}.`
              : runClass === "partial"
                ? `Import finished with defects (PARTIAL) — corpus ${state.runReport.corpusId}.`
                : `Import finished, but the outcome is unverified (UNKNOWN) — corpus ${state.runReport.corpusId}. The host did not certify completeness.`}{" "}
            {state.runReport.lines.toLocaleString()} events from {state.runReport.files}{" "}
            source{state.runReport.files === 1 ? "" : "s"}.
            {!state.runReport.outcome?.counts && state.runReport.ignoredFiles > 0
              ? ` ${state.runReport.ignoredFiles} ignored by the importer.`
              : ""}
          </p>
          <ImportReceipt report={state.runReport} />
          {!runIsComplete && runDefects.length > 0 ? (
            <ul className="import-flow__defects">
              {runDefects.map((defect) => (
                <li key={`${defect.code}:${defect.source.identity}`}>
                  {defect.source.identity} — {defect.code}
                </li>
              ))}
            </ul>
          ) : null}
          {unresolvedTime > 0 ? (
            <TimeReviewCard
              engine={engine}
              report={state.runReport}
              onChanged={onTimezoneChanged}
            />
          ) : null}
          <div className="import-flow__row">
            <span className="import-flow__spacer" />
            <button type="button" onClick={() => dispatch({ type: "RESET" })}>
              Import more…
            </button>
          </div>
        </section>
      ) : null}
    </div>
  );
}

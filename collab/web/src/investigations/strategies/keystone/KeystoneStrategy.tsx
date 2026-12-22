import { useEffect, useMemo, useRef, useState } from "react";
import {
  evidenceLabelModel,
  selectEvidenceInventory,
  selectResourceView,
  useInvestigationRuntime,
  type CaseV1,
  type ResourceState,
} from "../../runtime/public.js";
import type { InvestigationStrategyShellProps } from "../contract.js";
import {
  CollectionDiscoveryFilters,
  collectionEmptyMessage,
  shareableQueryNarrows,
  useInvestigationCollectionQuery,
  useStrategyLabelSearch,
} from "../collection-query.js";
import { RuntimeHandoffPanel } from "../runtime-handoff.js";
import {
  EvidenceAnnotationWorkspace,
  EvidenceLabelSearchControl,
  StrategyActionRow,
  StrategyBadge,
  CollectionPagination,
  StrategyHero,
  StrategyPanel,
  StrategyStateNotice,
  StrategySurface,
} from "../shared/index.js";
import { KeystoneEvidenceGrid } from "./KeystoneEvidenceGrid.js";
import { KeystoneHypothesisComposer } from "./KeystoneHypothesisComposer.js";
import { KeystoneInspector } from "./KeystoneInspector.js";
import { KeystoneSituationEditor } from "./KeystoneSituationEditor.js";
import { recordedContextCatalogFromView } from "../shared/index.js";
import {
  filterEvidence,
  filterInvestigations,
  evidenceName,
  investigationTitle,
  reconcileWorkingSet,
  recordedText,
  type KeystoneInspectorTab,
  type KeystoneStatusFilter,
} from "./model.js";

type RuntimeFailure = Extract<ResourceState<never>, { status: "failed" }>["error"];

function readFailure(error: RuntimeFailure, subject: "collection" | "record" | "evidence" | "contributions"): string {
  if (error.kind === "auth_lost") return "Your access changed while this view was open. Sign in again to continue.";
  if (error.kind === "not_found") return subject === "record"
    ? "This investigation could not be found in the available scope."
    : "The requested investigation data is no longer available.";
  if (error.kind === "conflict") return "The investigation changed before the read completed. Refresh the recorded data.";
  const labels = {
    collection: "The investigation collection",
    record: "This investigation",
    evidence: "The evidence inventory",
    contributions: "Recorded contributions",
  } as const;
  return `${labels[subject]} could not be loaded right now.`;
}

function statusTone(status: CaseV1["status"]): "neutral" | "accent" | "success" {
  if (status === "resolved") return "success";
  if (status === "open") return "accent";
  return "neutral";
}

function renderCollectionRows(rows: readonly CaseV1[], open: (caseId: string) => void) {
  return (
    <ol className="keystone-strategy__collection-list">
      {rows.map((row) => (
        <li key={row.id}>
          <button type="button" onClick={() => open(row.id)}>
            <span className="keystone-strategy__collection-title">{investigationTitle(row)}</span>
            <span className="keystone-strategy__collection-id">{row.id}</span>
            <span className="keystone-strategy__collection-meta">
              <StrategyBadge tone={statusTone(row.status)}>{row.status}</StrategyBadge>
              <StrategyBadge>{row.severity}</StrategyBadge>
              {row.investigationContext?.productName
                ? <span>{row.investigationContext.productName}{row.investigationContext.build ? ` · ${row.investigationContext.build}` : ""}</span>
                : <span>Product not recorded</span>}
            </span>
            <span className="keystone-strategy__collection-summary">
              {recordedText(row.problemStatement)}
            </span>
          </button>
        </li>
      ))}
    </ol>
  );
}

interface ScopedIds {
  readonly scope: string;
  readonly ids: readonly string[];
}

interface ScopedEvidenceSelection {
  readonly scope: string;
  readonly evidenceId: string | null;
}

function tabForStage(stage: InvestigationStrategyShellProps["stage"]): KeystoneInspectorTab {
  return stage === "analyze" ? "reasoning" : stage === "situation" ? "record" : "details";
}

/**
 * Keystone is an evidence-dense engineer view. It consumes only the public
 * Runtime reads, commands, and shell callbacks. `startSignal` is intentionally inert:
 * this strategy neither creates a record nor guesses which local inspector a
 * shell-level create request meant to activate.
 */
export function KeystoneStrategy(props: InvestigationStrategyShellProps) {
  const runtime = useInvestigationRuntime();
  const investigations = selectResourceView(runtime.resources.investigations);
  const collection = useInvestigationCollectionQuery(
    props.focusCaseId === null ? props.collectionQuery : undefined,
  );
  const labelSearch = useStrategyLabelSearch(
    props.view === "investigations" ? "keystone" : null,
    collection,
  );
  const collectionView = collection.view;
  const investigation = selectResourceView(runtime.resources.investigation);
  const evidenceInventory = useMemo(
    () => selectEvidenceInventory(
      runtime.resources.evidence,
      runtime.resources.contributions,
    ),
    [runtime.resources.contributions, runtime.resources.evidence],
  );
  const contributions = selectResourceView(runtime.resources.contributions);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<KeystoneStatusFilter>("all");
  const [evidenceQuery, setEvidenceQuery] = useState("");
  const [inspectorTab, setInspectorTab] = useState<KeystoneInspectorTab>(() => tabForStage(props.stage));
  const [workingSetState, setWorkingSetState] = useState<ScopedIds>({ scope: "", ids: [] });
  const [selectionState, setSelectionState] = useState<ScopedEvidenceSelection>({
    scope: "",
    evidenceId: null,
  });
  const browseHeadingRef = useRef<HTMLHeadingElement>(null);
  const detailHeadingRef = useRef<HTMLHeadingElement>(null);
  const workingSetHeadingRef = useRef<HTMLHeadingElement>(null);
  const returnFocusToWorkingSet = useRef(false);
  const priorFocusId = useRef<string | null>(props.focusCaseId);
  const focusedArrival = useRef<string | null>(null);
  const cases = investigations.availability === "available" ? investigations.value : [];
  const collectionCases = collectionView.availability === "available"
    ? collectionView.value.items
    : [];
  const collectionEnabled = collection.enabled;
  const collectionQuery = props.collectionQuery;
  const browseQuery = collectionEnabled && collectionQuery !== undefined
    ? collectionQuery.q
    : query;
  const browseStatus = collectionEnabled && collectionQuery !== undefined
    ? collectionQuery.status[0] ?? "all"
    : status;
  const browseIncludeArchived = collectionEnabled && collectionQuery !== undefined
    ? collectionQuery.includeArchived
    : false;
  const browseCases = collectionEnabled ? collectionCases : cases;
  const filteredCases = useMemo(
    () => collectionEnabled ? browseCases : filterInvestigations(browseCases, query, status),
    [browseCases, collectionEnabled, query, status],
  );
  const identityScopeKey = JSON.stringify([
    "keystone-identity-v1",
    runtime.presentationScopeKey,
    runtime.identity.id,
    runtime.identity.username,
  ]);
  const scope = JSON.stringify([
    "keystone-case-v1",
    runtime.presentationScopeKey,
    runtime.identity.id,
    runtime.identity.username,
    props.focusCaseId,
  ]);
  const evidenceRows = evidenceInventory.inventory.availability === "available"
    ? evidenceInventory.inventory.value
    : [];
  const evidenceIdsKey = evidenceRows.map(({ evidence }) => evidence.id).join("\u0000");
  const workingSet = workingSetState.scope === scope ? workingSetState.ids : [];
  const selectedEvidenceId = selectionState.scope === scope ? selectionState.evidenceId : null;
  const filteredEvidence = useMemo(
    () => filterEvidence(evidenceRows, evidenceQuery),
    [evidenceQuery, evidenceRows],
  );
  const selectedEvidence = evidenceRows.find(({ evidence }) => evidence.id === selectedEvidenceId) ?? null;
  const hypothesisEvidence = useMemo(
    () => workingSet.flatMap((evidenceId) => {
      const row = evidenceRows.find(({ evidence }) => evidence.id === evidenceId);
      return row === undefined
        ? []
        : [{ id: row.evidence.id, name: evidenceName(row.evidence) }];
    }),
    [evidenceRows, workingSet],
  );
  const focusedTitle = props.focusCaseId !== null
    && investigation.availability === "available"
    && investigation.value.id === props.focusCaseId
      ? investigationTitle(investigation.value)
      : null;
  const detailArrival = props.focusCaseId === null
    ? null
    : !runtime.capabilities.canRead
      ? `denied:${props.focusCaseId}`
      : investigation.availability === "unavailable"
        ? `unavailable:${props.focusCaseId}`
        : investigation.availability === "available"
          && investigation.value.id === props.focusCaseId
          ? `available:${props.focusCaseId}`
          : null;

  useEffect(() => {
    setWorkingSetState((current) => current.scope === scope
      ? { scope, ids: reconcileWorkingSet(current.ids, evidenceRows) }
      : { scope, ids: [] });
    setSelectionState((current) => current.scope === scope
      ? {
          scope,
          evidenceId: evidenceRows.some(({ evidence }) => evidence.id === current.evidenceId)
            ? current.evidenceId
            : null,
        }
      : { scope, evidenceId: null });
  }, [evidenceIdsKey, scope]);

  useEffect(() => {
    setEvidenceQuery("");
    setInspectorTab(tabForStage(props.stage));
  }, [scope, props.stage]);

  useEffect(() => {
    const previous = priorFocusId.current;
    priorFocusId.current = props.focusCaseId;
    if (previous !== null && props.focusCaseId === null) browseHeadingRef.current?.focus();
  }, [props.focusCaseId]);

  useEffect(() => {
    props.onFocusedCaseTitle?.(focusedTitle);
  }, [focusedTitle, props.onFocusedCaseTitle]);

  useEffect(() => {
    if (detailArrival === null) {
      focusedArrival.current = null;
      return;
    }
    if (focusedArrival.current === detailArrival) return;
    focusedArrival.current = detailArrival;
    detailHeadingRef.current?.focus();
  }, [detailArrival]);

  useEffect(() => {
    if (!returnFocusToWorkingSet.current) return;
    returnFocusToWorkingSet.current = false;
    workingSetHeadingRef.current?.focus();
  }, [workingSet.length]);

  function changeWorkingSet(evidenceId: string, selected: boolean) {
    setWorkingSetState((current) => {
      const ids = current.scope === scope ? current.ids : [];
      return {
        scope,
        ids: selected
          ? [...new Set([...ids, evidenceId])]
          : ids.filter((id) => id !== evidenceId),
      };
    });
  }

  function inspectEvidence(evidenceId: string) {
    setSelectionState({ scope, evidenceId });
    changeInspectorTab("details");
  }

  function removeFromWorkingSet(evidenceId: string) {
    returnFocusToWorkingSet.current = true;
    changeWorkingSet(evidenceId, false);
  }

  function clearWorkingSet() {
    returnFocusToWorkingSet.current = true;
    setWorkingSetState({ scope, ids: [] });
  }

  function updateCollectionQuery(next: {
    q?: string;
    status?: KeystoneStatusFilter;
    includeArchived?: boolean;
  }) {
    if (collectionEnabled && collectionQuery !== undefined && props.onCollectionQueryChange) {
      props.onCollectionQueryChange({
        ...collectionQuery,
        ...(next.q === undefined ? {} : { q: next.q }),
        ...(next.status === undefined ? {} : {
          status: next.status === "all" ? [] : [next.status],
        }),
        ...(next.includeArchived === undefined ? {} : { includeArchived: next.includeArchived }),
      });
      return;
    }
    if (next.q !== undefined) setQuery(next.q);
    if (next.status !== undefined) setStatus(next.status);
  }

  function changeInspectorTab(tab: KeystoneInspectorTab) {
    setInspectorTab(tab);
    if (props.focusCaseId === null) return;
    props.onNavigateInvestigation({
      investigationId: props.focusCaseId,
      stage: tab === "reasoning" ? "analyze" : tab === "record" ? "situation" : "capture",
    });
  }

  function renderCollection() {
    const denied = !runtime.capabilities.canRead;
    const listView = collectionEnabled ? collectionView : investigations;
    const initialLoading = !denied
      && (listView.availability === "idle" || listView.availability === "loading");
    const refreshLoading = listView.availability === "available"
      && listView.refresh === "loading";
    const statusFacets = collectionEnabled && collectionView.availability === "available"
      ? collectionView.value.facets.status.top
      : [];
    const hiddenArchivedCount = collectionEnabled && collectionView.availability === "available"
      ? collectionView.value.hiddenArchivedCount
      : 0;
    const countLabel = denied || listView.availability === "unavailable"
      ? "Count unavailable"
      : listView.availability === "available"
        ? `${filteredCases.length} shown${hiddenArchivedCount > 0
          ? ` · ${hiddenArchivedCount} archived hidden`
          : ""}`
        : "Counting investigations…";
    const archiveFilter = collectionEnabled ? (
      <label className="keystone-strategy__checkbox">
        <input
          type="checkbox"
          checked={browseIncludeArchived}
          onChange={(event) => updateCollectionQuery({ includeArchived: event.target.checked })}
        />
        <span>Include archived</span>
      </label>
    ) : null;
    return (
      <StrategySurface className="keystone-strategy" labelledBy="keystone-collection-title">
        <StrategyHero
          eyebrow="Keystone · Engineer workbench"
          title="Investigations"
          titleId="keystone-collection-title"
          headingRef={browseHeadingRef}
          headingTabIndex={-1}
          description={<p>Scan the recorded collection in server-provided order, then inspect evidence and record explicit engineer reasoning or situation corrections.</p>}
          actions={<StrategyBadge tone="accent">Engineer workflow K2</StrategyBadge>}
        />
        <StrategyPanel
          title="Recorded collection"
          titleId="keystone-collection-panel-title"
          description={<p>Search and status filters narrow this view only. They do not assign priority or reorder investigations.</p>}
          actions={labelSearch.selected ? null : <StrategyBadge>{countLabel}</StrategyBadge>}
          busy={labelSearch.selected ? labelSearch.control?.controller.status === "loading" : initialLoading || refreshLoading}
        >
          <div className="keystone-strategy__filters" ref={labelSearch.filtersRef}>
            <label>
              <span>Search investigations</span>
                <input
                  type="search"
                value={browseQuery}
                onChange={(event) => updateCollectionQuery({ q: event.target.value })}
                placeholder="Title, ID, product, build, or recorded context"
              />
            </label>
            <label>
              <span>Status</span>
                <select
                value={browseStatus}
                onChange={(event) => updateCollectionQuery({ status: event.target.value as KeystoneStatusFilter })}
              >
                <option value="all">All recorded statuses</option>
                <option value="open">Open</option>
                <option value="monitoring">Monitoring</option>
                <option value="resolved">Resolved</option>
                <option value="archived">Archived</option>
              </select>
            </label>
            {labelSearch.selected ? archiveFilter : null}
            {collectionEnabled && collectionQuery !== undefined ? (
              <>
                <CollectionDiscoveryFilters
                  query={collectionQuery}
                  onQueryChange={props.onCollectionQueryChange}
                  facets={collectionView.availability === "available" ? collectionView.value.facets : null}
                  showEntity
                  cursorRestartNotice={labelSearch.selected ? null : collection.cursorRestartNotice}
                />
                {labelSearch.control ? (
                  <EvidenceLabelSearchControl
                    {...labelSearch.control}
                    labelModel={evidenceLabelModel}
                    onOpenInvestigation={props.onOpenCase}
                    renderResults={renderCollectionRows}
                  />
                ) : null}
              </>
            ) : null}
            {labelSearch.selected ? null : archiveFilter}
          </div>
          {labelSearch.selected ? null : (
            <>
              {statusFacets.length > 0 ? (
                <div className="keystone-strategy__facets" aria-label="Recorded status counts">
                  {statusFacets.map((facet) => (
                    <button
                      key={facet.key}
                      type="button"
                      aria-pressed={browseStatus === facet.key}
                      onClick={() => updateCollectionQuery({
                        status: browseStatus === facet.key ? "all" : facet.key as KeystoneStatusFilter,
                      })}
                    >
                      <span>{facet.key}</span>
                      <strong>{facet.count}</strong>
                    </button>
                  ))}
                </div>
              ) : null}
              {denied ? (
                <StrategyStateNotice title="Investigation reading unavailable">
                  Your current access does not include reading investigations. No investigation data was requested.
                </StrategyStateNotice>
              ) : null}
              {initialLoading ? <StrategyStateNotice busy>Loading investigations…</StrategyStateNotice> : null}
              {listView.availability === "unavailable" ? (
                <StrategyStateNotice
                  role="alert"
                  tone="danger"
                  title="Investigation collection unavailable"
                  action={<button type="button" onClick={collectionEnabled ? collection.refresh : runtime.refresh.investigations}>Retry loading investigations</button>}
                >
                  {readFailure(listView.error, "collection")}
                </StrategyStateNotice>
              ) : null}
              {listView.availability === "available" && listView.refresh === "loading" ? (
                <StrategyStateNotice busy title="Refreshing collection">
                  The last available collection remains usable while a newer read is in progress.
                </StrategyStateNotice>
              ) : null}
              {listView.availability === "available" && listView.refresh === "failed" ? (
                <StrategyStateNotice
                  role="alert"
                  tone="warning"
                  title="Collection refresh incomplete"
                  action={<button type="button" onClick={collectionEnabled ? collection.refresh : runtime.refresh.investigations}>Retry loading investigations</button>}
                >
                  {readFailure(listView.refreshError, "collection")} The last available collection remains visible.
                </StrategyStateNotice>
              ) : null}
              {listView.availability === "available" && filteredCases.length === 0 ? (
                <StrategyStateNotice title={(
                  collectionEnabled && collectionQuery !== undefined
                    ? shareableQueryNarrows(collectionQuery)
                    : browseQuery.trim().length > 0 || browseStatus !== "all"
                ) ? "No matching investigations" : "No investigations recorded"}>
                  {collectionEmptyMessage(
                    collectionEnabled && collectionQuery !== undefined
                      ? shareableQueryNarrows(collectionQuery)
                      : browseQuery.trim().length > 0 || browseStatus !== "all",
                  )}
                </StrategyStateNotice>
              ) : null}
              {listView.availability === "available" && filteredCases.length > 0 ? (
                renderCollectionRows(filteredCases, props.onOpenCase)
              ) : null}
              {collectionEnabled ? <CollectionPagination key={JSON.stringify(collection.input)} view={collectionView} onNextPage={collection.nextPage} /> : null}
            </>
          )}
        </StrategyPanel>
      </StrategySurface>
    );
  }

  function renderEvidence(investigationValue: CaseV1) {
    const inventory = evidenceInventory.inventory;
    const annotations = evidenceInventory.annotations;
    const annotationState = annotations.availability === "available"
      ? "available"
      : annotations.availability === "unavailable"
        ? "unavailable"
        : "loading";
    return (
      <>
      <StrategyPanel
        title="Evidence grid"
        titleId="keystone-evidence-title"
        description={<p>Inventory order and metadata come from the shared record. Checkboxes affect only this in-memory working set.</p>}
        actions={inventory.availability === "available"
          ? <StrategyBadge>{inventory.value.length} recorded</StrategyBadge>
          : null}
      >
        {inventory.availability === "idle" || inventory.availability === "loading"
          ? <StrategyStateNotice busy>Loading evidence inventory…</StrategyStateNotice>
          : null}
        {inventory.availability === "unavailable" ? (
          <StrategyStateNotice
            tone="danger"
            role="alert"
            title="Evidence inventory unavailable"
            action={<button type="button" onClick={runtime.refresh.evidence}>Retry evidence inventory</button>}
          >
            {readFailure(inventory.error, "evidence")}
          </StrategyStateNotice>
        ) : null}
        {inventory.availability === "available" && inventory.refresh === "loading" ? (
          <StrategyStateNotice busy title="Refreshing evidence">
            The last available inventory remains usable during refresh.
          </StrategyStateNotice>
        ) : null}
        {inventory.availability === "available" && inventory.refresh === "failed" ? (
          <StrategyStateNotice
            tone="warning"
            role="alert"
            title="Evidence refresh incomplete"
            action={<button type="button" onClick={runtime.refresh.evidence}>Retry evidence inventory</button>}
          >
            {readFailure(inventory.refreshError, "evidence")} The last available inventory remains visible.
          </StrategyStateNotice>
        ) : null}
        {annotations.availability === "idle" || annotations.availability === "loading" ? (
          <StrategyStateNotice busy>Loading linked annotations… Evidence remains available.</StrategyStateNotice>
        ) : null}
        {annotations.availability === "unavailable" ? (
          <StrategyStateNotice
            tone="warning"
            role="alert"
            title="Linked annotations unavailable"
            action={<button type="button" onClick={runtime.refresh.contributions}>Retry recorded contributions</button>}
          >
            {readFailure(annotations.error, "contributions")} The evidence inventory remains usable.
          </StrategyStateNotice>
        ) : null}
        {annotations.availability === "available" && annotations.refresh === "loading" ? (
          <StrategyStateNotice busy title="Refreshing annotations">
            Existing annotation links remain visible during refresh.
          </StrategyStateNotice>
        ) : null}
        {annotations.availability === "available" && annotations.refresh === "failed" ? (
          <StrategyStateNotice
            tone="warning"
            role="alert"
            title="Annotation refresh incomplete"
            action={<button type="button" onClick={runtime.refresh.contributions}>Retry recorded contributions</button>}
          >
            {readFailure(annotations.refreshError, "contributions")} Existing annotation links remain visible.
          </StrategyStateNotice>
        ) : null}
        {inventory.availability === "available" && inventory.value.length === 0 ? (
          <StrategyStateNotice title="No evidence recorded">
            This investigation has no evidence in the available inventory.
          </StrategyStateNotice>
        ) : null}
        {inventory.availability === "available" && inventory.value.length > 0 ? (
          <>
            <label className="keystone-strategy__evidence-search">
              <span>Search evidence</span>
              <input
                type="search"
                value={evidenceQuery}
                onChange={(event) => setEvidenceQuery(event.target.value)}
                placeholder="Name, kind, source, verification, or annotation"
              />
            </label>
            <KeystoneEvidenceGrid
              rows={filteredEvidence}
              selectedEvidenceId={selectedEvidenceId}
              workingSet={workingSet}
              annotationState={annotationState}
              onInspect={inspectEvidence}
              onWorkingSetChange={changeWorkingSet}
            />
          </>
        ) : null}
        <EvidenceAnnotationWorkspace inventoryCurrent={inventory.availability === "available" && inventory.refresh === "settled"} labelModel={evidenceLabelModel} scopeKey={scope} evidence={evidenceRows.map(row => row.evidence)} selectedArtifactIds={workingSet}
          annotations={selectResourceView(runtime.resources.artifactAnnotations)} readCompletion={runtime.resources.annotationReadCompletion}
          canAnnotate={runtime.capabilities.canContribute} canReadPrivate={runtime.capabilities.canReadPrivate} readOnly={!runtime.capabilities.canContribute}
          bulkCommand={runtime.commands.createArtifactAnnotations} bulkMutation={runtime.mutations.createArtifactAnnotations} bulkErrorCopy={null}
          onRefresh={runtime.refresh.artifactAnnotations} onClearSelection={() => setWorkingSetState({scope,ids:[]})} />
        <div className="keystone-strategy__working-set" aria-labelledby="keystone-working-set-title">
          <div>
            <h4 ref={workingSetHeadingRef} id="keystone-working-set-title" tabIndex={-1}>Working set</h4>
            <p>
              Temporary for this signed-in identity and investigation. Selection alone sends nothing;
              evidence IDs are submitted only when you explicitly record a hypothesis, save a note, or add/remove a label.
            </p>
          </div>
          {workingSet.length === 0 ? <span>No evidence selected</span> : (
            <>
              <ul>
                {workingSet.map((id) => {
                  const row = evidenceRows.find(({ evidence }) => evidence.id === id);
                  if (!row) return null;
                  return (
                    <li key={id}>
                      <span>{evidenceName(row.evidence)}</span>
                      <button
                        type="button"
                        aria-label={`Remove ${evidenceName(row.evidence)} from working set`}
                        onClick={() => removeFromWorkingSet(id)}
                      >Remove</button>
                    </li>
                  );
                })}
              </ul>
              <button type="button" onClick={clearWorkingSet}>Clear working set</button>
            </>
          )}
        </div>
        <div className="keystone-strategy__workbench-grid">
          <div className="keystone-strategy__workbench-context">
            <h4>Selected investigation</h4>
            <p>{investigationTitle(investigationValue)}</p>
            <span>{investigationValue.id}</span>
          </div>
          <KeystoneInspector
            investigation={investigationValue}
            selectedEvidence={selectedEvidence}
            contributions={contributions.availability === "available" ? contributions.value : []}
            contributionsState={contributions.availability === "available"
              ? "available"
              : contributions.availability === "unavailable"
                ? "unavailable"
                : "loading"}
            tab={inspectorTab}
            onTabChange={changeInspectorTab}
            reasoningComposer={(
              <KeystoneHypothesisComposer
                scopeKey={scope}
                selectedEvidence={hypothesisEvidence}
                createContribution={runtime.commands.createContribution}
                mutationState={runtime.mutations.createContribution}
              />
            )}
            situationEditor={(
              <KeystoneSituationEditor
                identityKey={identityScopeKey}
                investigation={investigationValue}
                recordedContextCatalog={recordedContextCatalogFromView(investigations, runtime.capabilities.canRead)}
                updateSituation={runtime.commands.updateSituation}
                mutation={runtime.mutations.updateSituation}
              />
            )}
            reasoningPanelIsStatic={runtime.commands.createContribution === null}
            recordPanelIsStatic={runtime.commands.updateSituation === null}
          />
        </div>
      </StrategyPanel>
      <RuntimeHandoffPanel investigation={investigationValue} />
      </>
    );
  }

  function renderDetail() {
    if (!runtime.capabilities.canRead) {
      return (
        <StrategySurface className="keystone-strategy" labelledBy="keystone-detail-denied-title">
          <StrategyHero
            eyebrow="Keystone · Engineer workbench"
            title="Investigation reading unavailable"
            titleId="keystone-detail-denied-title"
            headingRef={detailHeadingRef}
            headingTabIndex={-1}
            description={<p>Your current access does not include reading investigations. No investigation data was requested.</p>}
            actions={<button type="button" onClick={props.onExitFocus}>Back to investigations</button>}
          />
        </StrategySurface>
      );
    }
    if (investigation.availability === "idle" || investigation.availability === "loading") {
      return (
        <StrategySurface className="keystone-strategy">
          <StrategyStateNotice busy title="Opening investigation">Opening investigation…</StrategyStateNotice>
        </StrategySurface>
      );
    }
    if (investigation.availability === "unavailable") {
      return (
        <StrategySurface className="keystone-strategy" labelledBy="keystone-detail-unavailable-title">
          <StrategyHero
            eyebrow="Keystone · Engineer workbench"
            title="Investigation unavailable"
            titleId="keystone-detail-unavailable-title"
            headingRef={detailHeadingRef}
            headingTabIndex={-1}
            actions={<button type="button" onClick={props.onExitFocus}>Back to investigations</button>}
          />
          <StrategyStateNotice
            tone="danger"
            role="alert"
            action={<button type="button" onClick={runtime.refresh.investigation}>Retry opening investigation</button>}
          >
            {readFailure(investigation.error, "record")}
          </StrategyStateNotice>
        </StrategySurface>
      );
    }
    const row = investigation.value;
    return (
      <StrategySurface className="keystone-strategy" labelledBy="keystone-detail-title">
        <StrategyHero
          eyebrow="Keystone · Engineer workbench"
          title={investigationTitle(row)}
          titleId="keystone-detail-title"
          headingRef={detailHeadingRef}
          headingTabIndex={-1}
          description={<p className="keystone-strategy__hero-id">{row.id}</p>}
          actions={(
            <StrategyActionRow>
              <StrategyBadge tone={statusTone(row.status)}>{row.status}</StrategyBadge>
              <StrategyBadge>{row.severity}</StrategyBadge>
              <button type="button" onClick={props.onExitFocus}>Back to investigations</button>
            </StrategyActionRow>
          )}
        />
        {investigation.refresh === "loading" ? (
          <StrategyStateNotice busy title="Refreshing investigation">
            The last available record remains visible during refresh.
          </StrategyStateNotice>
        ) : null}
        {investigation.refresh === "failed" ? (
          <StrategyStateNotice
            tone="warning"
            role="alert"
            title="Investigation refresh incomplete"
            action={<button type="button" onClick={runtime.refresh.investigation}>Retry opening investigation</button>}
          >
            {readFailure(investigation.refreshError, "record")} The last available record remains visible.
          </StrategyStateNotice>
        ) : null}
        {renderEvidence(row)}
      </StrategySurface>
    );
  }

  return props.focusCaseId === null ? renderCollection() : renderDetail();
}

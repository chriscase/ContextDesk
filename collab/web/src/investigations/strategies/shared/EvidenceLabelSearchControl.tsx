import { useId, useLayoutEffect, useRef, useState, type ReactNode, type Ref } from "react";

type LabelQuery = { readonly label: string | null } | null;
type Investigation = { readonly id: string; readonly title: string };
type LabelFacet =
  | { readonly state: "unavailable" }
  | {
      readonly state: "complete";
      readonly top: readonly { readonly label: string; readonly count: number }[];
      readonly capped: boolean;
    };

// Only the presentation slice of useInvestigationLabelSearch. Shared controls
// have no Runtime imports, access to the gateway or knowledge of cursors.
type SearchView<Row> =
  | { readonly status: "idle" | "denied" | "loading" | "invalid" }
  | { readonly status: "malformed" | "transport-failure"; readonly retry: () => void }
  | {
      readonly status: "ready" | "empty";
      readonly items: readonly Row[];
      readonly labelFacet: LabelFacet;
      readonly hasMore: boolean;
      readonly restarted: boolean;
      readonly loadMore: (() => void) | null;
    };

export interface EvidenceLabelSearchControlProps<Row extends Investigation = Investigation> {
  /** Rotate with the presentation scope and the other collection filters. */
  readonly scopeKey: string;
  /** Pass the same scoped query as the hook. Null closes, {label: null} reads facets. */
  readonly query: LabelQuery;
  readonly onQueryChange: (query: LabelQuery) => void;
  readonly controller: SearchView<Row>;
  /** Supply the public Runtime's evidenceLabelModel, as in EvidenceAnnotationWorkspace. */
  readonly labelModel: { readonly parse: (value: unknown) => string };
  readonly onOpenInvestigation: (caseId: string) => void;
  /** Strategies can keep their own collection rows below the filter group. */
  readonly renderResults?: (items: readonly Row[], open: (caseId: string) => void) => ReactNode;
}

const invalidMessage = "Labels are 1 to 120 characters on one line.";
const restartNotice = "Results changed, so the list started again from the top.";

function investigations(count: number) {
  return `${count} ${count === 1 ? "investigation" : "investigations"}`;
}

function Failure({ view, retryRef, restoreFocus }: {
  view: SearchView<Investigation>;
  retryRef?: Ref<HTMLButtonElement>;
  restoreFocus: () => void;
}) {
  if (view.status !== "malformed" && view.status !== "transport-failure") return null;
  return (
    <div className="label-search__failure">
      <p role="alert">
        {view.status === "malformed"
          ? "Label search returned something unexpected. Try again."
          : "Couldn't reach the server. Try again."}
      </p>
      <button ref={retryRef} type="button" onClick={() => { restoreFocus(); view.retry(); }}>Try again</button>
    </div>
  );
}

function Facets({ facet, select }: { facet: LabelFacet; select: (label: string) => void }) {
  if (facet.state === "unavailable") {
    return <p role="status">Label counts are not available for this many investigations. You can still search for an exact label.</p>;
  }
  if (facet.top.length === 0) {
    return <p role="status">No evidence labels on investigations you can open.</p>;
  }
  return (
    <div className="label-search__facets">
      <h4>Labels on investigations you can open</h4>
      <div className="label-search__buckets">
        {facet.top.map(({ label, count }) => (
          <button
            type="button"
            className="label-search__bucket"
            key={label}
            aria-label={`${label}, ${investigations(count)}`}
            onClick={() => select(label)}
          >
            <bdi>{label}</bdi>{" "}
            <span className="label-search__count">{count}</span>
          </button>
        ))}
      </div>
      {facet.capped ? (
        <p>Showing the first 32 labels in A–Z order. Type a label to find one that is not listed.</p>
      ) : null}
    </div>
  );
}

function LabelEditor({
  controller, labelModel, onQueryChange,
}: Pick<EvidenceLabelSearchControlProps, "controller" | "labelModel" | "onQueryChange">) {
  const id = useId();
  const [draft, setDraft] = useState("");
  const [invalid, setInvalid] = useState(controller.status === "invalid");
  const input = useRef<HTMLInputElement>(null);

  function select(text: string) {
    let label: string;
    try {
      label = labelModel.parse(text.trim());
    } catch {
      setInvalid(true);
      input.current?.focus();
      return;
    }
    onQueryChange({ label });
  }

  return (
    <>
      <div className="label-search__fields">
        <label htmlFor={id}>Evidence label</label>
        <input
          id={id}
          ref={input}
          type="text"
          autoFocus
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          aria-invalid={invalid}
          aria-describedby={invalid ? `${id}-error` : `${id}-hint`}
          value={draft}
          onChange={(event) => {
            setDraft(event.target.value);
            setInvalid(false);
          }}
          onPaste={(event) => {
            // A text input silently removes newlines before onChange.
            if (/[\r\n]/.test(event.clipboardData.getData("text").trim())) {
              event.preventDefault();
              setDraft("");
              setInvalid(true);
            }
          }}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing) return;
            if (event.key === "Enter") {
              event.preventDefault();
              select(draft);
            } else if (event.key === "Escape") {
              event.preventDefault();
              onQueryChange(null);
            }
          }}
        />
        <button type="button" className="label-search__submit" onClick={() => select(draft)}>Search</button>
        <button type="button" onClick={() => onQueryChange(null)}>Close label search</button>
      </div>
      <p id={`${id}-hint`}>Exact match. Case matters: "Disk" and "disk" are different.</p>
      {invalid ? <p id={`${id}-error`} role="alert">{invalidMessage}</p> : (
        <>
          {controller.status === "loading" ? <p role="status">Loading labels…</p> : null}
          {controller.status === "ready" || controller.status === "empty"
            ? <Facets facet={controller.labelFacet} select={select} />
            : null}
          <Failure view={controller} restoreFocus={() => input.current?.focus()} />
        </>
      )}
    </>
  );
}

function LabelResults<Row extends Investigation>({
  controller, onOpenInvestigation, renderResults,
}: EvidenceLabelSearchControlProps<Row>) {
  const page = controller.status === "ready" || controller.status === "empty" ? controller : null;
  const loadMore = page?.hasMore ? page.loadMore : null;
  const [paging, setPaging] = useState(false);
  const more = useRef<HTMLButtonElement>(null);
  const retry = useRef<HTMLButtonElement>(null);
  const status = useRef<HTMLParagraphElement>(null);
  const current = useRef(page);

  useLayoutEffect(() => {
    current.current = page;
    return () => { current.current = null; };
  }, [page]);

  // A strategy may retain a row callback. Only forward a currently
  // published ID; the shell still reauthorizes before navigation.
  function open(caseId: string) {
    if (page && current.current === page && page.items.some((item) => item.id === caseId)) {
      onOpenInvestigation(caseId);
    }
  }

  // Keep the focused continuation mounted while Runtime replaces the page,
  // including its automatic restart. Don't steal focus if the user moved on.
  useLayoutEffect(() => {
    if (!paging || controller.status === "loading") return;
    if (!loadMore && more.current === document.activeElement) {
      (retry.current ?? status.current)?.focus();
    }
    setPaging(false);
  }, [controller.status, loadMore, paging]);

  const count = page?.items.length ?? 0;
  return (
    <>
      <p ref={status} role="status" aria-live="polite" aria-atomic="true" tabIndex={-1}>
        {controller.status === "loading" ? "Searching…" : null}
        {page ? (
          <>
            {page.restarted ? `${restartNotice} ` : null}
            {count === 0
              ? "No investigations you can open have this label on evidence you can see."
              : `${investigations(count)}${page.hasMore ? " so far" : ""} with this label on evidence you can see`}
          </>
        ) : null}
      </p>
      <Failure view={controller} retryRef={retry} restoreFocus={() => status.current?.focus()} />
      {page && count > 0 ? (
        renderResults ? renderResults(page.items, open) : (
          <ol className="label-search__results">
            {page.items.map(({ id, title }) => (
              <li key={id}>
                <button type="button" onClick={() => open(id)}>
                  {title || "Untitled investigation"}
                </button>
              </li>
            ))}
          </ol>
        )
      ) : null}
      {loadMore || paging ? (
        <button
          ref={more}
          type="button"
          aria-disabled={!loadMore}
          onClick={() => {
            if (!loadMore) return;
            setPaging(true);
            loadMore();
          }}
        >
          Load more
        </button>
      ) : null}
    </>
  );
}

export function EvidenceLabelSearchControl<Row extends Investigation>(props: EvidenceLabelSearchControlProps<Row>) {
  const { controller, query, scopeKey, onQueryChange } = props;
  const open = useRef<HTMLButtonElement>(null);
  const closed = query === null || controller.status === "idle";
  const denied = controller.status === "denied" || !scopeKey;
  const wasOpen = useRef(false);

  useLayoutEffect(() => {
    if (closed && wasOpen.current) open.current?.focus();
    wasOpen.current = !closed && !denied;
  }, [closed, denied]);

  if (denied) return null;
  return (
    <div key={scopeKey} className="label-search" role="group" aria-label="Evidence label search">
      {closed ? (
        <button ref={open} type="button" onClick={() => onQueryChange({ label: null })}>
          Search by evidence label
        </button>
      ) : query.label === null || controller.status === "invalid" ? (
        <LabelEditor
          key={controller.status === "invalid" ? "invalid" : "edit"}
          controller={controller}
          labelModel={props.labelModel}
          onQueryChange={onQueryChange}
        />
      ) : (
        <>
          <div className="label-search__selected">
            <span>Evidence label: <bdi>{query.label}</bdi></span>
            <button type="button" autoFocus onClick={() => onQueryChange({ label: null })}>
              <span aria-hidden="true">× </span>Clear label
            </button>
          </div>
          <LabelResults key={query.label} {...props} />
        </>
      )}
    </div>
  );
}

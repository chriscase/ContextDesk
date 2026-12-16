import { useState } from "react";
import type { ImportRunReport } from "@contextdesk/client";
import type { WireImportPreviewItem, WireImportPreviewPlan } from "@contextdesk/contracts";
import { IconFile, IconArchive, IconChevronRight, IconChevronLeft } from "../icons";
import {
  formatBytes,
  isImportableAsEvents,
  REASON_EXPLANATIONS,
  STATUS_LABELS,
} from "./importFlowState";
import "../../styles/components/import-review.css";

const PAGE_SIZE = 20;

function Pages({
  name,
  page,
  setPage,
  total,
}: {
  name: string;
  page: number;
  setPage: (page: number) => void;
  total: number;
}) {
  if (total <= PAGE_SIZE) return null;
  const start = page * PAGE_SIZE;
  return (
    <div className="import-review__actions">
      <button
        type="button"
        aria-label={"Previous " + name + " page"}
        disabled={page === 0}
        onClick={() => setPage(page - 1)}
      >
        <IconChevronLeft />
      </button>
      <span aria-live="polite">
        {start + 1}–{Math.min(start + PAGE_SIZE, total)} of {total}
      </span>
      <button
        type="button"
        aria-label={"Next " + name + " page"}
        disabled={start + PAGE_SIZE >= total}
        onClick={() => setPage(page + 1)}
      >
        <IconChevronRight />
      </button>
    </div>
  );
}

function disposition(item: WireImportPreviewItem, selected: boolean) {
  if (!selected && isImportableAsEvents(item)) return "Deselected";
  const reasons = item.reasons.map((r) => REASON_EXPLANATIONS[r] ?? r.replaceAll("_", " "));
  if (item.status === "raw_fallback") reasons.unshift("Raw lines");
  if (item.formatId)
    reasons.unshift(
      item.formatId + (item.formatVersion == null ? "" : " v" + item.formatVersion),
    );
  return reasons.join(" · ") || item.role.replaceAll("_", " ");
}

/** Keep the confirmation surface bounded even at the engine's preview limit. */
export function ImportInventory({
  plan,
  selected,
  path,
}: {
  plan: WireImportPreviewPlan;
  selected: ReadonlySet<string>;
  path: string;
}) {
  const [excluded, setExcluded] = useState(false);
  const [page, setPage] = useState(0);
  const included: WireImportPreviewItem[] = [];
  const omitted: WireImportPreviewItem[] = [];
  let bytes = 0;
  for (const item of plan.report.items) {
    if (isImportableAsEvents(item) && selected.has(item.identity)) {
      included.push(item);
      bytes += item.bytes;
    } else omitted.push(item);
  }
  const items = excluded ? omitted : included;
  const start = page * PAGE_SIZE;
  const raw = included.filter((i) => i.status === "raw_fallback").length;
  const review = included.filter((i) => i.status === "review").length;
  const { sourceKind, manifest, truncated, groups } = plan.report;
  const kind = { directory: "Folder", archive: "Archive", file: "File" }[sourceKind];
  const overlap = groups?.some(
    (g) => g.possibleOverlap && g.memberIdentities.filter((k) => selected.has(k)).length > 1,
  );
  const fingerprint = /^[a-f0-9]{64}$/i.test(plan.planToken) ? plan.planToken : null;
  return (
    <div className="import-review">
      <div className="import-review__stats">
        <div>
          <span>Selected logs</span>
          <strong>{included.length.toLocaleString()}</strong>
        </div>
        <div>
          <span>Selected size</span>
          <strong title={bytes.toLocaleString() + " bytes"}>
            {Number.isSafeInteger(bytes) ? formatBytes(bytes) : "Unavailable"}
          </strong>
        </div>
        <div>
          <span>Kept out</span>
          <strong>{omitted.length.toLocaleString()}</strong>
        </div>
      </div>
      {review > 0 || raw > 0 ? (
        <p className="import-review__warning">
          Selected formats · {review} uncertain · {raw} raw.
          {raw > 0 && " Raw files are indexed as lines without a structured parser."}
        </p>
      ) : null}
      {truncated && (
        <p className="import-review__warning">
          Preview limit reached. These counts cover listed entries only. Unlisted files cannot
          be imported from this preview. Choose a smaller folder or archive to review the
          rest.
        </p>
      )}
      {overlap && (
        <p className="import-review__warning">
          The host flagged possible overlap between selected files. Check for duplicate
          coverage in Review selection.
        </p>
      )}
      {manifest && !manifest.valid && (
        <p className="import-review__warning">
          The bundle manifest failed validation. Check the detected roles before continuing.
        </p>
      )}
      <details className="import-review__inventory">
        <summary>
          <span>{kind} inventory</span>
          <span>
            {plan.report.items.length.toLocaleString()} listed · v{plan.planVersion}
            {fingerprint && " / " + fingerprint.slice(0, 10)}
          </span>
        </summary>
        <div className="import-review__body">
          <div className="import-review__path">
            <IconArchive />
            <code dir="auto">{path}</code>
          </div>
          {fingerprint && (
            <p>
              Inventory fingerprint <code>{fingerprint}</code>
            </p>
          )}
          <p>
            The host rechecks this inventory at import. Only the listed selection can produce
            events. A new preview restores the suggested selection.
          </p>
          <div
            role="group"
            aria-label="Inventory contents"
            className="import-review__actions"
          >
            <button
              type="button"
              aria-pressed={!excluded}
              onClick={() => {
                setExcluded(false);
                setPage(0);
              }}
            >
              Selected ({included.length})
            </button>
            <button
              type="button"
              aria-pressed={excluded}
              onClick={() => {
                setExcluded(true);
                setPage(0);
              }}
            >
              Kept out ({omitted.length})
            </button>
          </div>
          {items.length === 0 ? (
            <p>{excluded ? "No listed items are excluded." : "No log files are selected."}</p>
          ) : (
            <ul
              className="import-review__files"
              aria-label={excluded ? "Excluded entries" : "Selected entries"}
            >
              {items.slice(start, start + PAGE_SIZE).map((item, i) => (
                <li key={item.identity + "-" + i}>
                  <IconFile />
                  <div>
                    <bdi>{item.identity}</bdi>
                    <span>{disposition(item, !excluded)}</span>
                  </div>
                  <span
                    className={"import-selector__chip import-selector__chip--" + item.status}
                  >
                    {STATUS_LABELS[item.status]}
                  </span>
                  <code title={item.bytes.toLocaleString() + " bytes"}>
                    {formatBytes(item.bytes)}
                  </code>
                </li>
              ))}
            </ul>
          )}
          <Pages name="inventory" page={page} setPage={setPage} total={items.length} />
        </div>
      </details>
    </div>
  );
}

const searchStates = {
  keyword_only: "Keyword search only",
  deferred: "Embeddings deferred",
  partial: "Partial embedding coverage",
  complete: "Embedding complete",
};

const clocks = { wall: "Wall clock", mixed: "Mixed clocks", order_only: "Sequence only" };

/** Publication facts stay labeled as a snapshot after a timezone correction. */
export function ImportReceipt({ report }: { report: ImportRunReport }) {
  const [page, setPage] = useState(0);
  const start = page * PAGE_SIZE;
  const { counts, corpusTimeQuality, sources } = report.confidence;
  const outcome = report.outcome;
  const embedding = report.embedding?.state;
  const malformed = outcome?.counts?.recordsMalformed;
  return (
    <section className="import-review" aria-label="Import measurements at publication">
      <div className="import-review__stats">
        <div>
          <span>Templates</span>
          <strong>{report.templates.toLocaleString()}</strong>
        </div>
        <div>
          <span>Corpus size</span>
          <strong>{formatBytes(report.corpusBytes)}</strong>
        </div>
        <div>
          <span>Malformed records</span>
          <strong>{malformed == null ? "Unreported" : malformed.toLocaleString()}</strong>
        </div>
      </div>
      <dl className="import-review__receipt">
        <dt>Time at import</dt>
        <dd>
          <strong>{clocks[corpusTimeQuality]}</strong> · {counts.wall} wall-clock sources ·{" "}
          {counts.mixed} mixed · {counts.orderOnly} sequence only
        </dd>
        <dt>Format detection</dt>
        <dd>
          {counts.matched} matched · {counts.ambiguous} ambiguous · {counts.unknown} unknown
        </dd>
        <dt>Search at import</dt>
        <dd>
          {embedding ? searchStates[embedding] : "Embedding status unreported"}
          {embedding === "partial" || embedding === "deferred"
            ? " · Use keyword search for full coverage."
            : null}
        </dd>
        {outcome?.counts && (
          <>
            <dt>File handling</dt>
            <dd>
              {outcome.counts.sourcesFailed} failed · {outcome.counts.sourcesExcluded}{" "}
              excluded · {outcome.counts.sourcesIgnored} ignored
            </dd>
          </>
        )}
      </dl>
      {sources.length > 0 && (
        <details className="import-review__inventory">
          <summary>
            <span>Parsing by source</span>
            <span>{sources.length.toLocaleString()} reported</span>
          </summary>
          <div className="import-review__body">
            <ul className="import-review__files" aria-label="Source measurements at import">
              {sources.slice(start, start + PAGE_SIZE).map((source, i) => (
                <li key={source.source + "-" + i}>
                  <IconFile />
                  <div>
                    <bdi>{source.source}</bdi>
                    <span>
                      {source.formatId &&
                        source.formatId +
                          (source.formatVersion == null ? "" : " v" + source.formatVersion) +
                          " · "}
                      {source.outcome}
                    </span>
                  </div>
                  <span>{clocks[source.timeQuality]}</span>
                  <code>{source.lines.toLocaleString()} lines</code>
                </li>
              ))}
            </ul>
            <Pages name="source" page={page} setPage={setPage} total={sources.length} />
          </div>
        </details>
      )}
      {corpusTimeQuality !== "wall" && (
        <p className="import-review__warning">
          Use sequence order for records without a resolved time. Compare exact timestamps
          only after reviewing the clocks.
        </p>
      )}
      {outcome?.privacy?.defectsTruncated && (
        <p className="import-review__warning">
          The defect list reached its limit. The counts include additional defects.
        </p>
      )}
    </section>
  );
}

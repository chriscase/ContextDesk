import { projectEvidenceLabels, type EvidenceLabelStateV1 } from "@cd-collab/contracts";
import type { CaseLabelHistoryRow } from "./store.js";

export function visibleCurrentLabels(
  rows: readonly CaseLabelHistoryRow[],
  canReadPrivate: boolean,
): EvidenceLabelStateV1[] {
  const visibleRows = rows.filter(row => canReadPrivate ||
    (row.artifactPrivacyClass !== "owner_only" && row.annotationPrivacyClass !== "owner_only"));
  return projectEvidenceLabels(visibleRows.map(row => ({
    artifactId: row.artifactId,
    privacyClass: row.annotationPrivacyClass,
    labelEvent: row.labelEvent,
  })));
}

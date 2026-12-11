import { expect, it } from "vitest";
import { visibleCurrentLabels } from "./label-visibility.js";
import type { CaseLabelHistoryRow } from "./store.js";

it("drops hidden lanes before projecting and keeps other lanes independent", () => {
  const publicAdd: CaseLabelHistoryRow = {
    caseId: "fixture-case",
    artifactId: "public-file",
    artifactPrivacyClass: "share_safe",
    annotationPrivacyClass: "share_safe",
    labelEvent: { label: "Disk", operation: "add", sequence: 1, intentKey: "public-add" },
  };
  const hiddenRows: CaseLabelHistoryRow[] = [
    {
      ...publicAdd,
      annotationPrivacyClass: "owner_only",
      labelEvent: { label: "Disk", operation: "add", sequence: 1, intentKey: "private-add" },
    },
    {
      ...publicAdd,
      annotationPrivacyClass: "owner_only",
      labelEvent: { label: "Disk", operation: "remove", sequence: 2, intentKey: "private-remove" },
    },
    {
      ...publicAdd,
      annotationPrivacyClass: "owner_only",
      labelEvent: { label: "Hidden annotation", operation: "add", sequence: 3, intentKey: "hidden-annotation" },
    },
    {
      ...publicAdd,
      artifactId: "private-file",
      artifactPrivacyClass: "owner_only",
      labelEvent: { label: "Hidden artifact", operation: "add", sequence: 1, intentKey: "hidden-artifact" },
    },
  ];
  expect(visibleCurrentLabels(hiddenRows, false)).toEqual([]);
  expect(visibleCurrentLabels([publicAdd, ...hiddenRows], false)).toEqual(visibleCurrentLabels([publicAdd], false));
  expect(visibleCurrentLabels([publicAdd, ...hiddenRows], true)).toEqual([
    { artifactId: "private-file", label: "Hidden artifact" },
    { artifactId: "public-file", label: "Disk" },
    { artifactId: "public-file", label: "Hidden annotation" },
  ]);
});

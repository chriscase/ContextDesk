import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  INVESTIGATION_LABEL_SEARCH_QUERY_SCHEMA_ID,
  parseInvestigationLabelSearchQuery,
  projectEvidenceLabels,
} from "@cd-collab/contracts";
import { expect, it } from "vitest";
import { createSqliteRuntime } from "../../db/sqlite.js";
import { FilesystemEvidenceStore } from "../../evidence/store.js";
import { CatalogService } from "../catalog/index.js";
import { labelSearchCursorBinding } from "./collection-cursor.js";
import { buildInvestigationLabelSearchPage } from "./label-search-query.js";
import { seedLabelSearchFixture } from "./label-search.fixtures.js";
import { CaseService } from "./service.js";

function query(filters: Record<string, unknown> = {}) {
  return parseInvestigationLabelSearchQuery({
    schemaId: INVESTIGATION_LABEL_SEARCH_QUERY_SCHEMA_ID,
    ...filters,
  });
}

it("binds the normalized filters and readable set independently of input order and continuation", () => {
  const actor = "local:reader";
  const ids = ["first", "second"];
  const filters = query({ q: "  synthetic ", label: "réseau", status: ["open", "archived"] });
  const binding = labelSearchCursorBinding(actor, false, false, ids, filters);
  expect(labelSearchCursorBinding(actor, false, false, ["second", "first", "second"], query({
    q: "synthetic", label: "réseau", status: ["archived", "open"], cursor: "opaquevalue", limit: 50,
  }))).toEqual(binding);
  expect(labelSearchCursorBinding("local:other", false, false, ids, filters)).not.toEqual(binding);
  expect(labelSearchCursorBinding(actor, true, false, ids, filters)).not.toEqual(binding);
  expect(labelSearchCursorBinding(actor, false, true, ids, filters)).not.toEqual(binding);
  expect(labelSearchCursorBinding(actor, false, false, ["first", "third"], filters)).not.toEqual(binding);
  for (const change of [
    { label: "Réseau" }, { label: null }, { q: "" }, { limit: 49 }, { status: ["open"] },
    { includeArchived: true }, { entityId: "system" }, { contributorId: "other" },
    { impactIdentity: { productName: "Desk", version: "1", build: "", component: "", environment: "" } },
    { recordedFrom: "2026-01-01T00:00:00Z" }, { recordedTo: "2026-01-01T00:00:00Z" },
  ]) {
    expect(labelSearchCursorBinding(actor, false, false, ids, query({ ...filters, ...change })))
      .not.toEqual(binding);
  }
});

it("reads the narrow SQLite fixture without writes and projects history like Goal 10", async () => {
  const root = await mkdtemp(join(tmpdir(), "cd-label-query-"));
  const runtime = createSqliteRuntime(join(root, "fixture.sqlite"));
  try {
    const service = new CaseService(
      new FilesystemEvidenceStore({ rootDir: join(root, "evidence") }),
      runtime.audit,
      runtime.cases,
      new CatalogService(runtime.catalog, runtime.audit),
    );
    const { manifest } = await seedLabelSearchFixture(service, { shape: "narrow" });
    const { privateReader: actor } = manifest.accounts;
    const changes = () => runtime.state.db.prepare("SELECT total_changes() AS writes").get()?.writes;
    const before = changes();
    for (const canReadPrivate of [false, true]) {
      const page = await service.listLabelSearchPage(actor, false, canReadPrivate, query({ includeArchived: true }));
      const counts = new Map<string, number>();
      expect(page.items).toHaveLength(8);
      for (const item of page.items) {
        const annotations = await service.listArtifactAnnotations(item.id, actor, false, undefined, canReadPrivate);
        for (const label of new Set(projectEvidenceLabels(annotations).map((state) => state.label))) {
          counts.set(label, (counts.get(label) ?? 0) + 1);
        }
      }
      expect(page.labelFacet).toEqual({
        state: "complete",
        top: [...counts.keys()].sort().map((label) => ({ label, count: counts.get(label) })),
        capped: false,
      });
    }

    expect(changes()).toBe(before);
    const authorized = await runtime.cases.listCases();
    const items = new Map((await service.listCases(actor, false)).map((row) => [row.id, row]));
    const labels = Array.from({ length: 32 }, (_, i) => `unit-${i.toString().padStart(2, "0")}`).reverse();
    const search = (extra: string[]) => buildInvestigationLabelSearchPage({
      actor, authorized, isAdmin: false, canReadPrivate: false, graph: null,
      query: query({ label: "unit-31", limit: 1 }),
      labelsFor: (id) => new Set(id === authorized[0]!.id ? labels : [...extra, ...labels]),
      toCase: (row) => items.get(row.id)!,
    });
    expect(search([]).labelFacet).toEqual({
      state: "complete", capped: false, top: [...labels].sort().map((label) => ({ label, count: 7 })),
    });
    const displaced = search(["État", "Z", "A", "a"]);
    expect(displaced.items).toHaveLength(1);
    expect(displaced.nextCursor).toBeTruthy();
    expect(displaced.labelFacet).toEqual({
      state: "complete", capped: true,
      top: [
        ...["A", "Z", "a"].map((label) => ({ label, count: 6 })),
        ...[...labels].sort().slice(0, 29).map((label) => ({ label, count: 7 })),
      ],
    });
  } finally {
    runtime.state.close();
    await rm(root, { recursive: true, force: true });
  }
});

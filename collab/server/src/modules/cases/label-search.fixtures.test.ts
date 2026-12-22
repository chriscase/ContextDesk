import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  INVESTIGATION_COLLECTION_QUERY_SCHEMA_ID,
  parseInvestigationCollectionQuery,
  projectEvidenceLabels,
  resolveCapabilities,
} from "@cd-collab/contracts";
import { Pool } from "pg";
import { describe, expect, it } from "vitest";
import { migrateUp } from "../../db/migrate.js";
import { createSqliteRuntime } from "../../db/sqlite.js";
import { FilesystemEvidenceStore } from "../../evidence/store.js";
import { adminUrl, withDisposableDb } from "../../test/disposable-db.js";
import { MemoryAuditStore, PgAuditStore } from "../audit/index.js";
import { CatalogService, PgCatalogStore } from "../catalog/index.js";
import { seedLabelSearchFixture } from "./label-search.fixtures.js";
import { CaseService } from "./service.js";
import { PgCaseStore } from "./store.js";

type Backend = "memory" | "sqlite" | "postgres";

async function withService(backend: Backend, run: (service: CaseService) => Promise<void>) {
  const root = await mkdtemp(join(tmpdir(), "cd-label-search-fixture-"));
  const evidence = new FilesystemEvidenceStore({ rootDir: join(root, "evidence") });
  try {
    if (backend === "postgres") {
      await withDisposableDb(async (client, url) => {
        await migrateUp(client);
        const pool = new Pool({ connectionString: url, max: 4 });
        const audit = new PgAuditStore(pool);
        try {
          await run(new CaseService(evidence, audit, new PgCaseStore(pool), new CatalogService(new PgCatalogStore(pool), audit)));
        } finally {
          await pool.end();
        }
      });
    } else if (backend === "sqlite") {
      const sqlite = createSqliteRuntime(join(root, "state.sqlite"));
      try {
        await run(new CaseService(evidence, sqlite.audit, sqlite.cases, new CatalogService(sqlite.catalog, sqlite.audit)));
      } finally {
        sqlite.state.close();
      }
    } else {
      await run(new CaseService(evidence, new MemoryAuditStore()));
    }
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

const narrow = { shape: "narrow", seed: "reproducible-example" } as const;

it("repeats the narrow manifest for the same seed across independent services", async () => {
  await withService("memory", async (first) => withService("memory", async (second) => {
    const a = await seedLabelSearchFixture(first, narrow);
    const b = await seedLabelSearchFixture(second, narrow);
    expect(a.manifest).toEqual(b.manifest);
    expect(a.bindings.size).toBe(8);
    expect(b.bindings.size).toBe(8);
    expect(a.bindings).not.toEqual(b.bindings);
    const different = await seedLabelSearchFixture(second, { ...narrow, seed: "another-example" });
    expect(different.manifest.cases[0]?.fixtureId).not.toBe(a.manifest.cases[0]?.fixtureId);
    expect(different.manifest.cases[0]?.createdAt).not.toBe(a.manifest.cases[0]?.createdAt);
  }));
});

for (const backend of ["memory", "sqlite", "postgres"] as const) {
  describe.skipIf(backend === "postgres" && !adminUrl())(`${backend} label search fixture`, () => {
    it("projects all eight expected cases with and without private-read authority", async () => {
      await withService(backend, async (service) => {
        const { manifest, bindings } = await seedLabelSearchFixture(service, narrow);
        const { alice, bob, admin, viewer, privateReader } = manifest.accounts;
        expect(resolveCapabilities(viewer.role ? [viewer.role] : [], viewer.grants)).not.toContain("investigation:read");
        expect(resolveCapabilities([privateReader.role!], privateReader.grants)).toEqual([
          "investigation:read", "evidence:private:read",
        ]);
        const bindingFor = (name: string) => bindings.get(manifest.cases.find(row => row.name === name)!.fixtureId)!;
        const caseIdsFor = (names: string) => names.split("").map(name => bindingFor(name).caseId).sort();
        expect((await service.listCases(alice, false)).map(row => row.id).sort()).toEqual(caseIdsFor("ABCDEF"));
        expect((await service.listCases(bob, false)).map(row => row.id).sort()).toEqual(caseIdsFor("DEFGH"));
        expect((await service.listCases(admin, true)).map(row => row.id).sort()).toEqual(caseIdsFor("ABCDEFGH"));
        expect(manifest.labelCounts.member).toEqual({ "disk-full": 3, "Disk-full": 1, réseau: 1, "rare-label": 1 });
        expect(manifest.labelCounts.privateReader).toEqual({ ...manifest.labelCounts.member, "hidden-only": 1 });
        for (const row of manifest.cases) {
          const { caseId } = bindings.get(row.fixtureId)!;
          const member = row.members.includes("alice") ? alice : bob;
          const stored = await service.getCase(caseId, member, false);
          expect(stored?.createdAt, row.name).toBe(row.createdAt);
          expect(stored?.status, row.name).toBe(row.archived ? "archived" : "open");
          for (const [view, actor, canReadPrivate] of [
            ["member", member, false], ["privateReader", privateReader, true],
          ] as const) {
            const history = await service.listArtifactAnnotations(caseId, actor, false, undefined, canReadPrivate);
            const projected = projectEvidenceLabels(history);
            expect([...new Set(projected.map(event => event.label))].sort(), `${row.name}/${view}`).toEqual(row.expectedLabels[view].toSorted());
            if (row.name === "A") {
              expect(new Set(projected.map(event => event.artifactId))).toEqual(new Set(bindingFor("A").artifactIds.values()));
            }
            if (row.name === "E" && canReadPrivate) {
              expect(projected.map(event => event.artifactId).sort()).toEqual([...bindingFor("E").artifactIds.values()].sort());
            }
            if (row.name === "F" || row.name === "G") {
              expect(history.toSorted((a, b) => a.labelEvent!.sequence - b.labelEvent!.sequence)
                .map(entry => entry.labelEvent!.operation)).toEqual(row.name === "F" ? ["add", "remove", "add"] : ["add", "remove"]);
            }
          }
        }
        expect(await service.listArtifactAnnotations(bindingFor("D").caseId, viewer, false)).toEqual([]);
        expect(await service.listArtifactAnnotations(bindingFor("G").caseId, alice, false)).toEqual([]);
        const page = await service.listCollectionPage(admin, true, parseInvestigationCollectionQuery({
          schemaId: INVESTIGATION_COLLECTION_QUERY_SCHEMA_ID,
          includeArchived: true,
        }));
        const tiedIds = caseIdsFor("DE");
        const tied = page.items.filter(row => tiedIds.includes(row.id));
        expect(tied.map(row => row.id)).toEqual(tiedIds);
        expect(tied[0]?.createdAt).toBe(tied[1]?.createdAt);
      });
    });
  });
}

it("records and projects 40 wide label counts with three rare cases and a 60 percent common label", async () => {
  await withService("memory", async (service) => {
    const { manifest, bindings } = await seedLabelSearchFixture(service, { shape: "wide", caseCount: 50, filesPerCase: 1 });
    const counts = new Map<string, number>();
    for (const row of manifest.cases) {
      const { caseId } = bindings.get(row.fixtureId)!;
      const history = await service.listArtifactAnnotations(caseId, manifest.accounts.alice, false);
      for (const label of new Set(projectEvidenceLabels(history).map(event => event.label))) {
        counts.set(label, (counts.get(label) ?? 0) + 1);
      }
    }
    expect(counts.size).toBe(40);
    expect(counts.get("disk-full")).toBe(30);
    expect(counts.get("rare-label")).toBe(3);
    expect(counts.get("wide-label-01")).toBe(2);
    expect(counts.get("wide-label-38")).toBe(1);
    expect(Object.fromEntries(counts)).toEqual(manifest.labelCounts.member);
    expect(manifest.labelCounts.privateReader).toEqual(manifest.labelCounts.member);
  });
});

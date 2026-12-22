import { randomUUID } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Pool, type Client } from "pg";
import { expect, it, vi } from "vitest";
import {
  ARTIFACT_ANNOTATION_BULK_REQUEST_SCHEMA_ID,
  projectEvidenceLabels,
  type PrivacyClass,
} from "@cd-collab/contracts";
import { migrateUp } from "../../db/migrate.js";
import { createSqliteRuntime } from "../../db/sqlite.js";
import { FilesystemEvidenceStore } from "../../evidence/store.js";
import { adminUrl, appRoleUrl, withDisposableDb } from "../../test/disposable-db.js";
import { MemoryAuditStore, PgAuditStore } from "../audit/index.js";
import { CatalogService, MemoryCatalogStore, PgCatalogStore } from "../catalog/index.js";
import { visibleCurrentLabels } from "./label-visibility.js";
import { CaseService } from "./service.js";
import {
  MemoryCaseStore,
  PgCaseStore,
  type ArtifactAnnotationRow,
  type ArtifactRow,
  type CaseStore,
} from "./store.js";

const actor = { id: "local:label-fixture", username: "label-fixture" };
const origin = "test";

async function withEvidenceFixture(run: (evidence: FilesystemEvidenceStore, root: string) => Promise<void>) {
  const root = await mkdtemp(join(tmpdir(), "cd-label-history-"));
  try {
    await run(new FilesystemEvidenceStore({ rootDir: join(root, "evidence") }), root);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

async function checkHistory(
  cases: CaseService,
  store: CaseStore,
  breakArtifactBindings: (deletedId: string, movedId: string, newCaseId: string) => Promise<void>,
  readBatch = store.listLabelHistoryForCases.bind(store),
) {
  const first = await cases.createCase(actor, { title: "First fixture investigation" }, origin);
  const second = await cases.createCase(actor, { title: "Second fixture investigation" }, origin);
  const empty = await cases.createCase(actor, { title: "Empty fixture investigation" }, origin);
  const unknownId = randomUUID();
  const caseIds = [second.id, "unknown-case", empty.id, first.id, unknownId, first.id];

  const addFile = async (caseId: string, filename: string, privacyClass: PrivacyClass = "share_safe") =>
    (await cases.addEvidence(caseId, actor, {
      kind: "attachment", filename, bytes: new TextEncoder().encode(filename), summary: filename, privacyClass,
    }, origin)).artifact.id;
  const label = async (
    caseId: string, artifactId: string, text: string, operation: "add" | "remove" = "add",
    privacyClass: PrivacyClass = "share_safe",
  ) => {
    const result = await cases.addArtifactAnnotationsBulk(caseId, actor, {
      schemaId: ARTIFACT_ANNOTATION_BULK_REQUEST_SCHEMA_ID,
      artifactIds: [artifactId],
      body: `${operation}: ${text}`,
      privacyClass,
      idempotencyKey: randomUUID(),
      labelMutation: { label: text, operation },
    }, origin, true);
    expect(result.items).toEqual([expect.objectContaining({ artifactId, outcome: "applied" })]);
  };

  const firstFile = await addFile(first.id, "first.txt");
  const otherFile = await addFile(first.id, "other.txt");
  const privateFile = await addFile(first.id, "private.txt", "owner_only");
  const deletedFile = await addFile(first.id, "deleted.txt");
  const movedFile = await addFile(first.id, "moved.txt");
  const secondCaseFile = await addFile(second.id, "second-case.txt");
  await label(first.id, firstFile, "Disk");
  await label(first.id, firstFile, "Disk", "remove");
  await label(first.id, firstFile, "Disk");
  await label(first.id, firstFile, "disk");
  await label(first.id, otherFile, "Disk");
  await label(second.id, secondCaseFile, "État");
  await label(first.id, deletedFile, "Deleted evidence");
  await label(first.id, movedFile, "Mismatched case");
  await cases.addArtifactAnnotation(first.id, firstFile, actor, {
    body: "Plain annotation", privacyClass: "share_safe",
  }, origin);
  await breakArtifactBindings(deletedFile, movedFile, second.id);

  const publicBefore = await readBatch(caseIds);
  await label(first.id, firstFile, "Disk", "add", "owner_only");
  await label(first.id, firstFile, "Disk", "remove", "owner_only");
  await label(first.id, firstFile, "Hidden annotation", "add", "owner_only");
  await label(first.id, privateFile, "Hidden artifact");
  const batch = await readBatch(caseIds);

  expect([...batch.keys()]).toEqual([...new Set(caseIds)].sort());
  for (const caseId of batch.keys()) {
    const rows = batch.get(caseId)!;
    expect(rows.every(row => row.caseId === caseId)).toBe(true);
    const sequences = rows.map(row => row.labelEvent.sequence);
    expect(sequences).toEqual([...sequences].sort((a, b) => a - b));
    if (caseId === "unknown-case") continue;
    for (const canReadPrivate of [false, true]) {
      expect(visibleCurrentLabels(rows, canReadPrivate)).toEqual(projectEvidenceLabels(
        await cases.listArtifactAnnotations(caseId, actor, false, undefined, canReadPrivate),
      ));
    }
    expect(visibleCurrentLabels(rows, false)).toEqual(visibleCurrentLabels(publicBefore.get(caseId)!, false));
  }
  expect(batch.get(first.id)).toHaveLength(9);
  expect(batch.get(second.id)).toHaveLength(1);
  for (const caseId of [empty.id, unknownId, "unknown-case"]) expect(batch.get(caseId)).toEqual([]);
  expect(visibleCurrentLabels(batch.get(first.id)!, false)).toEqual(expect.arrayContaining([
    { artifactId: firstFile, label: "Disk" },
    { artifactId: firstFile, label: "disk" },
    { artifactId: otherFile, label: "Disk" },
  ]));
  expect(visibleCurrentLabels(batch.get(first.id)!, false)).toHaveLength(3);
  expect(visibleCurrentLabels(batch.get(first.id)!, true)).toHaveLength(5);
  expect(visibleCurrentLabels(batch.get(second.id)!, true)).toEqual([{ artifactId: secondCaseFile, label: "État" }]);
  expect(await store.listLabelHistoryForCases([])).toEqual(new Map());
  return { caseId: first.id, artifactId: firstFile };
}

async function breakMemoryBindings(store: MemoryCaseStore, deleted: string, moved: string, newCaseId: string) {
  const snapshot = await store.capture() as { artifacts: [string, ArtifactRow][] };
  snapshot.artifacts = snapshot.artifacts
    .filter(([id]) => id !== deleted)
    .map(([id, artifact]) => [id, id === moved ? { ...artifact, caseId: newCaseId } : artifact]);
  await store.restore(snapshot);
}

it("reads back memory label history with exact CaseService visibility and rejects malformed events", async () => {
  await withEvidenceFixture(async evidence => {
    const store = new MemoryCaseStore();
    const audit = new MemoryAuditStore();
    const cases = new CaseService(evidence, audit, store, new CatalogService(new MemoryCatalogStore(), audit));
    const { caseId, artifactId } = await checkHistory(cases, store, (...ids) => breakMemoryBindings(store, ...ids));

    const snapshot = store.capture() as { artifactAnnotations: [string, ArtifactAnnotationRow][] };
    const malformed = snapshot.artifactAnnotations.find(([, row]) => row.artifactId === artifactId && row.labelEvent);
    malformed![1].labelEvent!.label = "\u00a0Malformed";
    store.restore(snapshot);
    await expect(store.listLabelHistoryForCases([caseId])).rejects.toThrow(/trimmed safe single-line/);
    await expect(cases.listArtifactAnnotations(caseId, actor, false)).rejects.toThrow(/trimmed safe single-line/);
  });
});

it("uses the same batched history through the local SQLite store", async () => {
  await withEvidenceFixture(async (evidence, root) => {
    const path = join(root, "state.sqlite");
    const runtime = createSqliteRuntime(path);
    let fixture: Awaited<ReturnType<typeof checkHistory>>;
    try {
      const { cases: store, audit, catalog } = runtime;
      const cases = new CaseService(evidence, audit, store, new CatalogService(catalog, audit));
      fixture = await checkHistory(cases, store, (...ids) => breakMemoryBindings(store as MemoryCaseStore, ...ids));
    } finally {
      runtime.state.close();
    }
    const reopened = createSqliteRuntime(path);
    try {
      const history = await reopened.cases.listLabelHistoryForCases([fixture.caseId]);
      expect(visibleCurrentLabels(history.get(fixture.caseId)!, false)).toContainEqual({
        artifactId: fixture.artifactId, label: "Disk",
      });
    } finally {
      reopened.state.close();
    }
  });
});

async function breakPgBindings(client: Client, deleted: string, moved: string, newCaseId: string) {
  // Simulate a dangling annotation from an inconsistent restore in this disposable DB.
  await client.query("ALTER TABLE artifact_annotations DROP CONSTRAINT artifact_annotations_artifact_id_fkey");
  await client.query("DELETE FROM evidence_artifacts WHERE id = $1", [deleted]);
  await client.query("UPDATE evidence_artifacts SET case_id = $2 WHERE id = $1", [moved, newCaseId]);
}

it.skipIf(!adminUrl())("reads PostgreSQL label history in one app-role statement with exact CaseService visibility", async () => {
  await withDisposableDb(async (client, url) => {
    await migrateUp(client);
    const pool = new Pool({ connectionString: appRoleUrl(url) });
    try {
      await withEvidenceFixture(async evidence => {
        const store = new PgCaseStore(pool);
        const audit = new PgAuditStore(pool);
        const cases = new CaseService(evidence, audit, store, new CatalogService(new PgCatalogStore(pool), audit));
        const { caseId, artifactId } = await checkHistory(
          cases, store, (...ids) => breakPgBindings(client, ...ids), async ids => {
            const query = vi.spyOn(pool, "query");
            try {
              const result = await store.listLabelHistoryForCases(ids);
              expect(query).toHaveBeenCalledTimes(1);
              expect(query.mock.calls[0]?.[0]).toMatch(/case_id = ANY\(\$1::uuid\[\]\)/);
              return result;
            } finally {
              query.mockRestore();
            }
          },
        );

        // SQL's btrim allows a leading NBSP. The shared contract parser rejects it.
        await client.query(
          `INSERT INTO artifact_annotations (id, case_id, artifact_id, body, content_hash, privacy_class,
              author_id, author_username, source_id, label_event)
           SELECT $2, case_id, artifact_id, body, content_hash, privacy_class, author_id, author_username,
                  source_id, jsonb_build_object('label', $3::text, 'operation', 'add', 'sequence', 20, 'intentKey', 'bad-event')
           FROM artifact_annotations WHERE artifact_id = $1 AND label_event IS NOT NULL LIMIT 1`,
          [artifactId, randomUUID(), "\u00a0Malformed"],
        );
        await expect(store.listArtifactAnnotationsByCase(caseId)).rejects.toThrow(/trimmed safe single-line/);
        await expect(store.listLabelHistoryForCases([caseId])).rejects.toThrow(/trimmed safe single-line/);
      });
    } finally {
      await pool.end();
    }
  });
}, 20_000);

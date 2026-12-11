// From collab/, run npm run build, then node server/scripts/label-search-cost.mjs.
// COLLAB_TEST_ADMIN_URL must refer to a disposable PostgreSQL cluster.
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { performance } from "node:perf_hooks";
import { INVESTIGATION_COLLECTION_QUERY_SCHEMA_ID, parseInvestigationCollectionQuery } from "@cd-collab/contracts";
import { Pool } from "pg";
import { migrateUp } from "../dist/db/migrate.js";
import { FilesystemEvidenceStore } from "../dist/evidence/store.js";
import { PgAuditStore } from "../dist/modules/audit/index.js";
import { CatalogService, PgCatalogStore } from "../dist/modules/catalog/index.js";
import { seedLabelSearchFixture } from "../dist/modules/cases/label-search.fixtures.js";
import { CaseService } from "../dist/modules/cases/service.js";
import { PgCaseStore } from "../dist/modules/cases/store.js";
import { adminUrl, withDisposableDb } from "../dist/test/disposable-db.js";

class MeasuredCaseStore extends PgCaseStore {
  rowsRead = 0;

  async listCases() {
    const rows = await super.listCases();
    this.rowsRead += rows.length;
    return rows;
  }
}

if (!adminUrl()) throw new Error("COLLAB_TEST_ADMIN_URL is required for the disposable PostgreSQL cluster");
const evidenceRoot = await mkdtemp(join(tmpdir(), "cd-label-search-cost-"));
try {
  await withDisposableDb(async (client, url) => {
    await migrateUp(client);
    const pool = new Pool({ connectionString: url, max: 4 });
    try {
      const store = new MeasuredCaseStore(pool);
      const audit = new PgAuditStore(pool);
      const evidence = new FilesystemEvidenceStore({ rootDir: evidenceRoot });
      const service = new CaseService(evidence, audit, store, new CatalogService(new PgCatalogStore(pool), audit));
      const { manifest } = await seedLabelSearchFixture(service);
      console.log(JSON.stringify({
        caseCount: manifest.caseCount,
        artifacts: manifest.caseCount * manifest.filesPerCase,
        distinctLabels: Object.keys(manifest.labelCounts.member).length,
        commonLabelCases: manifest.labelCounts.member["disk-full"],
        rareLabelCases: manifest.labelCounts.member["rare-label"],
      }));
      for (const [measurement, q] of [["broad", ""], ["selective title baseline", manifest.cases[0].title]]) {
        const query = parseInvestigationCollectionQuery({ schemaId: INVESTIGATION_COLLECTION_QUERY_SCHEMA_ID, q });
        store.rowsRead = 0;
        const started = performance.now();
        const page = await service.listCollectionPage(manifest.accounts.admin, true, query);
        console.log(JSON.stringify({
          measurement,
          caseRowsRead: store.rowsRead,
          pageRows: page.items.length,
          hasNextPage: page.nextCursor !== null,
          elapsedMs: Number((performance.now() - started).toFixed(2)),
        }));
      }
    } finally {
      await pool.end();
    }
  });
} finally {
  await rm(evidenceRoot, { recursive: true, force: true });
}

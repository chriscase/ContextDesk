import { randomUUID } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  ARTIFACT_ANNOTATION_BULK_REQUEST_SCHEMA_ID,
  INVESTIGATION_COLLECTION_QUERY_SCHEMA_ID,
  INVESTIGATION_LABEL_SEARCH_PATH,
  INVESTIGATION_LABEL_SEARCH_QUERY_SCHEMA_ID,
  parseInvestigationCollectionPage,
  parseInvestigationLabelSearchPage,
  type PrivacyClass,
} from "@cd-collab/contracts";
import Fastify from "fastify";
import { Pool, type Client } from "pg";
import { describe, expect, it, vi } from "vitest";
import { buildApp } from "../../app.js";
import { testConfig } from "../../config.js";
import { migrateUp } from "../../db/migrate.js";
import { FilesystemEvidenceStore } from "../../evidence/store.js";
import { adminUrl, appRoleUrl, withDisposableDb } from "../../test/disposable-db.js";
import { MemoryAuditStore, PgAuditStore } from "../audit/index.js";
import {
  CSRF_HEADER,
  CSRF_HEADER_VALUE,
  MapAuthAdapter,
  MemorySessionStore,
  createAuthLog,
  createRateLimiter,
  defaultSessionPolicy,
  injectWithoutBrowserCsrf,
  registerBrowserMutationCsrfGuard,
} from "../auth/index.js";
import { MutableGroupRoleMap } from "../authz/index.js";
import { CatalogService, PgCatalogStore } from "../catalog/index.js";
import { EntityService, PgEntityStore } from "../entities/index.js";
import { MemoryLocalGrantStore, MemoryUserProfileStore } from "../people/index.js";
import { PgSoftwareImpactStore, SoftwareImpactService } from "../software-impact/index.js";
import { createInvestigationCollectionGraph } from "./collection-graph.js";
import { seedLabelSearchFixture } from "./label-search.fixtures.js";
import { registerCaseRoutes } from "./routes.js";
import { CaseService } from "./service.js";
import { MemoryCaseStore, PgCaseStore, type CaseRow } from "./store.js";

const path = INVESTIGATION_LABEL_SEARCH_PATH;
const schemaId = INVESTIGATION_LABEL_SEARCH_QUERY_SCHEMA_ID;
const impact = { productName: "Synthetic Desk", version: "2", build: "", component: "", environment: "" };
type Backend = "memory" | "postgres";
type Shape = "narrow" | "wide";
type Filters = Record<string, unknown>;

async function fixture(root: string, shape: Shape, pool?: Pool, client?: Client) {
  const evidence = new FilesystemEvidenceStore({ rootDir: root });
  const audit = pool ? new PgAuditStore(pool) : new MemoryAuditStore();
  const store = pool ? new PgCaseStore(pool) : new MemoryCaseStore();
  const catalog = new CatalogService(pool ? new PgCatalogStore(pool) : undefined, audit);
  const domain = new CaseService(evidence, audit, store, catalog);
  const entities = new EntityService({ investigations: domain, ...(pool && { store: new PgEntityStore(pool) }) });
  const impacts = new SoftwareImpactService({ investigations: domain, ...(pool && { store: new PgSoftwareImpactStore(pool) }) });
  domain.bindCollectionGraph(createInvestigationCollectionGraph({
    loadEntities: (ids) => entities.collectionLinks(ids),
    loadImpacts: (ids) => impacts.collectionIdentities(ids),
  }));
  const { manifest, bindings } = await seedLabelSearchFixture(domain, { shape });
  const { accounts } = manifest;
  const roles = new MutableGroupRoleMap();
  const grants = new MemoryLocalGrantStore();
  const profiles = new MemoryUserProfileStore();
  const users = new Map(Object.values(accounts).map(({ id, username, role }) => {
    // The unmapped fixture must first log in, then lose its role on the same session.
    roles.set(username, role ?? "viewer");
    return [username, {
      password: "fixture-label-search",
      identity: { id, username, displayName: username },
      groups: [username],
    }];
  }));
  await grants.grant(accounts.privateReader.id, "evidence:private:read", accounts.admin.id);
  const auth = {
    adapter: new MapAuthAdapter(users),
    sessions: new MemorySessionStore(),
    policy: defaultSessionPolicy,
    roles, audit, log: createAuthLog(),
    limiter: createRateLimiter({ maxFails: 20, windowMs: 60_000 }),
    cookieSecure: false,
  };
  const app = await buildApp({
    config: testConfig({ evidenceRoot: root }), pool: pool ?? null, store: evidence, domain, catalog, grants, profiles,
    security: { auth, roles, audit },
  });
  const byName = new Map(manifest.cases.map((row) => [row.name, bindings.get(row.fixtureId)!]));
  const id = (name: string) => byName.get(name)!.caseId;
  async function login(name: keyof typeof accounts) {
    const { username } = accounts[name];
    const response = await app.inject({
      method: "POST", url: "/api/auth/login", payload: { username, password: users.get(username)!.password },
    });
    expect(response.statusCode).toBe(200);
    return String(response.headers["set-cookie"]).split(";")[0]!;
  }
  async function post(cookie: string, filters: Filters = {}) {
    const res = await app.inject({
      method: "POST", url: path, headers: { cookie, [CSRF_HEADER]: CSRF_HEADER_VALUE },
      payload: { schemaId, ...filters },
    });
    expect(res.headers["cache-control"]).toBe("no-store");
    return res;
  }
  async function page(cookie: string, filters: Filters = {}) {
    const res = await post(cookie, filters);
    expect(res.statusCode, res.body).toBe(200);
    return parseInvestigationLabelSearchPage(res.json());
  }
  async function mutate(
    name: string, label: string, operation: "add" | "remove", privacyClass: PrivacyClass, fileIndex = 0,
  ) {
    const artifactId = [...byName.get(name)!.artifactIds.values()][fileIndex]!;
    const result = await domain.addArtifactAnnotationsBulk(id(name), accounts.admin, {
      schemaId: ARTIFACT_ANNOTATION_BULK_REQUEST_SCHEMA_ID,
      artifactIds: [artifactId], body: `${operation}: ${label}`, privacyClass,
      labelMutation: { label, operation }, idempotencyKey: randomUUID(),
    }, "fixture", true);
    expect(result.items[0]?.outcome).toBe("applied");
  }
  async function revokeMembership(caseId: string, identity: string) {
    if (store instanceof MemoryCaseStore) {
      const snapshot = store.capture() as { cases: [string, CaseRow][] };
      const row = snapshot.cases.find(([key]) => key === caseId)![1];
      row.participants = row.participants.filter((member) => member.identityId !== identity);
      store.restore(snapshot);
    } else {
      const changed = await client!.query(
        "DELETE FROM case_participants WHERE case_id = $1 AND identity_id = $2", [caseId, identity],
      );
      expect(changed.rowCount).toBe(1);
    }
  }
  return {
    app, login, post, page, id, mutate, revokeMembership, manifest, accounts, roles, grants, store,
    domain, evidence, entities, impacts, audit, sessionAuth: { auth, roles, profiles, grants },
  };
}

async function withFixture(
  backend: Backend,
  run: (ctx: Awaited<ReturnType<typeof fixture>>) => Promise<void>,
  shape: Shape = "narrow",
) {
  const root = await mkdtemp(join(tmpdir(), "cd-label-http-"));
  async function exercise(pool?: Pool, client?: Client) {
    const ctx = await fixture(root, shape, pool, client);
    try {
      await run(ctx);
    } finally {
      await ctx.app.close();
    }
  }
  try {
    if (backend === "memory") return await exercise();
    await withDisposableDb(async (client, url) => {
      await migrateUp(client);
      const pool = new Pool({ connectionString: appRoleUrl(url), max: 4 });
      try {
        await exercise(pool, client);
      } finally {
        await pool.end();
      }
    });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

for (const backend of ["memory", "postgres"] as const) {
  describe.skipIf(backend === "postgres" && !adminUrl())(`POST ${path} (${backend})`, () => {
    it("checks the live session before label reads and batches only readable case IDs", async () => {
      await withFixture(backend, async ({ app, login, post, page, store, roles, accounts, id, evidence }) => {
        const read = vi.spyOn(store, "listLabelHistoryForCases");
        const blobs = vi.spyOn(evidence, "get");
        expect((await post("")).statusCode).toBe(401);
        const viewer = await login("viewer");
        expect(await page(viewer, { label: "disk-full" })).toMatchObject({
          items: [], nextCursor: null, hiddenArchivedCount: 0,
          labelFacet: { state: "complete", top: [], capped: false },
        });
        roles.delete(accounts.viewer.username);
        expect((await post(viewer, { label: "disk-full" })).statusCode).toBe(403);
        const denied = await post(viewer, { label: " invalid" });
        expect(denied.statusCode).toBe(403);
        expect(denied.json().error).toBe("forbidden");
        const alice = await login("alice");
        const missingCsrf = await injectWithoutBrowserCsrf(app, {
          method: "POST", url: path, headers: { cookie: alice }, payload: { schemaId },
        });
        expect(missingCsrf.statusCode).toBe(403);
        expect(missingCsrf.headers["cache-control"]).toBe("no-store");
        expect(missingCsrf.json().error).toBe("csrf_required");
        for (const invalid of [
          { label: " padded" }, { label: "x".repeat(121) }, { label: "two\nlines" },
          { limit: 101 }, { canReadPrivate: true }, { schemaId: INVESTIGATION_COLLECTION_QUERY_SCHEMA_ID },
        ]) {
          const res = await post(alice, invalid);
          expect(res.statusCode).toBe(400);
          expect(res.json()).toEqual({ error: "invalid_query" });
        }
        expect(read).not.toHaveBeenCalled();
        const result = await page(alice, { label: "disk-full", limit: 1 });
        expect(result.items.map((row) => row.id)).toEqual([id("F")]);
        expect(read).toHaveBeenCalledTimes(1);
        expect([...read.mock.calls[0]![0]].sort()).toEqual([..."ABCDEF"].map(id).sort());
        expect(blobs).not.toHaveBeenCalled();
        // The viewer has no memberships, even when its session acquires the admin role.
        roles.set(accounts.viewer.username, "admin");
        const all = await page(viewer, { includeArchived: true });
        expect(all.items.map((row) => row.id).sort()).toEqual([..."ABCDEFGH"].map(id).sort());
      });
    });

    it("counts visible investigations before exact selection, including variants, lanes and archive rules", async () => {
      await withFixture(backend, async ({ login, page, id, mutate }) => {
        const alice = await login("alice");
        const admin = await login("admin");
        const privateReader = await login("privateReader");
        const top = [
          { label: "Disk-full", count: 1 }, { label: "disk-full", count: 2 },
          { label: "rare-label", count: 1 }, { label: "réseau", count: 1 },
        ];
        // A already carries the public label on two files. One more visible lane still counts once.
        await mutate("A", "disk-full", "add", "owner_only");
        for (const [label, names] of [
          ["disk-full", "FA"], ["Disk-full", "B"], ["réseau", "C"],
          ["Réseau", ""], ["disk", ""], ["hidden-only", ""],
        ] as const) {
          const result = await page(alice, { label });
          expect(result.label).toBe(label);
          expect(result.items.map((row) => row.id)).toEqual([...names].map(id));
          expect(result.labelFacet).toEqual({ state: "complete", top, capped: false });
          expect(result.hiddenArchivedCount).toBe(0);
        }
        const expected = { state: "complete", capped: false, top: [
          ...top.slice(0, 2), { label: "hidden-only", count: 1 }, ...top.slice(2),
        ] };
        const hidden = await page(privateReader, { label: "hidden-only" });
        expect(hidden.items.map((row) => row.id)).toEqual([id("E")]);
        expect(hidden.labelFacet).toEqual(expected);
        expect((await page(admin, { label: "removed-only" })).items).toEqual([]);
        await mutate("A", "disk-full", "remove", "owner_only");
        const selected = await page(admin, { label: "disk-full" });
        expect(selected.items.map((row) => row.id)).toEqual([id("F"), id("A")]);
        expect(selected.labelFacet).toEqual(expected);
        expect(selected.hiddenArchivedCount).toBe(1);
        expect((await page(admin, { label: "absent" })).hiddenArchivedCount).toBe(1);
        const all = await page(admin, { label: "disk-full", includeArchived: true });
        expect(all.items.map((row) => row.id)).toEqual([id("H"), id("F"), id("A")]);
        expect(all.hiddenArchivedCount).toBe(0);
        expect(all.labelFacet).toMatchObject({ top: expect.arrayContaining([{ label: "disk-full", count: 3 }]) });
        const archived = await page(admin, { status: ["archived"] });
        expect(archived.items.map((row) => row.id)).toEqual([id("H")]);
        expect(archived.labelFacet).toEqual({ state: "complete", capped: false, top: [{ label: "disk-full", count: 1 }] });
      });
    });

    it("keeps public response bytes and continuations identical across hidden-only changes", async () => {
      await withFixture(backend, async ({ login, post, page, mutate }) => {
        const bob = await login("bob");
        const reader = await login("privateReader");
        const label = "paired-private";
        const first = await post(bob, { limit: 1 });
        const { nextCursor, hiddenArchivedCount } = parseInvestigationLabelSearchPage(first.json());
        expect(nextCursor).toBeTruthy();
        expect(hiddenArchivedCount).toBe(1);
        const follow = { limit: 1, cursor: nextCursor };
        const second = await post(bob, follow);
        const absent = await post(bob, { label });
        expect(absent.statusCode).toBe(200);
        await mutate("E", label, "add", "owner_only");
        await mutate("E", label, "add", "share_safe", 1);
        expect((await page(reader, { label })).items).toHaveLength(1);
        expect((await post(bob, { limit: 1 })).body).toBe(first.body);
        expect((await post(bob, follow)).body).toBe(second.body);
        expect((await post(bob, { label })).body).toBe(absent.body);
        await mutate("A", label, "add", "share_safe"); // outside Bob's membership
        await mutate("H", label, "add", "share_safe"); // excluded archive
        expect((await post(bob, { label })).body).toBe(absent.body);
        expect((await page(bob, { label, includeArchived: true })).items).toHaveLength(1);
      });
    });

    it("applies the collection graph, text, contributor, status and date filters before computing facets", async () => {
      await withFixture(backend, async ({ login, page, accounts, id, manifest, entities, impacts }) => {
        const alice = await login("alice");
        const entity = await entities.createEntity(accounts.admin, { kind: "service", label: "Synthetic Queue" }, "fixture");
        await entities.recordInvolvement(id("A"), accounts.admin, true, { entityId: entity.id, relationship: "affected" }, "fixture");
        await impacts.record(id("A"), accounts.admin, true, { ...impact, status: "observed" }, "fixture");
        const recorded = manifest.cases[0]!.createdAt;
        for (const filters of [
          { q: "QUEUE" }, { entityId: entity.id }, { impactIdentity: impact },
          { recordedFrom: recorded, recordedTo: recorded },
          { q: "disk", entityId: entity.id, impactIdentity: impact, contributorId: accounts.alice.id, status: ["open"] },
        ]) {
          const result = await page(alice, filters);
          expect(result.items.map((row) => row.id)).toEqual([id("A")]);
          expect(result.labelFacet).toEqual({ state: "complete", capped: false, top: [{ label: "disk-full", count: 1 }] });
        }
        const filtered = await page(alice, { contributorId: accounts.bob.id, label: "Disk-full" });
        expect(filtered.items).toEqual([]);
        expect(filtered.labelFacet).toEqual({
          state: "complete", capped: false, top: [{ label: "disk-full", count: 1 }, { label: "rare-label", count: 1 }],
        });
        const tie = manifest.cases.find((row) => row.name === "D")!.createdAt;
        const both = { recordedFrom: tie, recordedTo: tie, limit: 1 };
        const a = await page(alice, both);
        expect(a.nextCursor).toBeTruthy();
        const b = await page(alice, { ...both, cursor: a.nextCursor });
        expect([...a.items, ...b.items].map((row) => row.id)).toEqual([id("D"), id("E")].sort());
        expect(b.nextCursor).toBeNull();
      });
    });

    it("rejects malformed, altered and wrong-purpose tokens and stale queries, authority or anchors", async () => {
      await withFixture(backend, async ({ app, login, post, page, accounts, id, grants, mutate, revokeMembership }) => {
        const alice = await login("alice");
        const reader = await login("privateReader");
        const filters = { label: "disk-full", q: "disk", limit: 1 };
        const first = await page(alice, filters);
        const cursor = first.nextCursor!;
        expect(first.items[0]?.id).toBe(id("F"));
        expect(cursor).toBeTruthy();
        const envelope = Buffer.from(cursor, "base64url").toString("utf8");
        expect(envelope).not.toContain(filters.label);
        expect(envelope).not.toContain(accounts.alice.id);
        expect(envelope).not.toContain(id("A"));
        expect(envelope).toContain(id("F"));
        expect(envelope).toContain(first.items[0]!.createdAt);
        const continuation = { ...filters, cursor };
        const last = await page(alice, { ...continuation, q: "  disk  " });
        expect(last.items.map((row) => row.id)).toEqual([id("A")]);
        expect(last.nextCursor).toBeNull();
        expect(last.labelFacet).toEqual(first.labelFacet);

        const collection = `/api/cases?schemaId=${INVESTIGATION_COLLECTION_QUERY_SCHEMA_ID}&limit=1`;
        const get = (url: string) => app.inject({ method: "GET", url, headers: { cookie: alice } });
        const other = parseInvestigationCollectionPage((await get(collection)).json());
        const changed = Buffer.from(envelope.replace(id("F"), id("A"))).toString("base64url");
        for (const token of ["!", "abcdefgh", changed, other.nextCursor]) {
          const res = await post(alice, { ...filters, cursor: token });
          expect(res.statusCode).toBe(400);
          expect(res.json()).toEqual({ error: "malformed_cursor" });
        }
        const reversed = await get(`${collection}&cursor=${cursor}`);
        expect(reversed.statusCode).toBe(400);
        expect(reversed.json()).toEqual({ error: "malformed_cursor" });

        async function stale(cookie: string, body: Filters) {
          const res = await post(cookie, body);
          expect(res.statusCode).toBe(400);
          expect(res.json()).toEqual({ error: "stale_cursor" });
        }
        for (const change of [{ label: "Disk-full" }, { q: "" }, { limit: 2 }, { includeArchived: true }]) {
          await stale(alice, { ...continuation, ...change });
        }
        await stale(await login("bob"), continuation);
        const privatePage = await page(reader, filters);
        expect(privatePage.nextCursor).toBeTruthy();
        await grants.revoke(accounts.privateReader.id, "evidence:private:read");
        await stale(reader, { ...filters, cursor: privatePage.nextCursor });
        expect((await page(reader, { label: "hidden-only" })).items).toEqual([]);

        // C is outside the selected label and the text filter. F remains a valid anchor.
        await revokeMembership(id("C"), accounts.alice.id);
        await stale(alice, continuation);
        expect((await get(`/api/cases/${id("C")}`)).statusCode).toBe(404);
        const restarted = await page(alice, filters);
        expect(restarted.items[0]?.id).toBe(id("F"));
        await mutate("F", filters.label, "remove", "share_safe");
        await stale(alice, { ...filters, cursor: restarted.nextCursor });
        expect((await page(alice, filters)).items.map((row) => row.id)).toEqual([id("A")]);
      });
    });

    it("uses one consistent read when a label and entity change between case and history reads", async () => {
      await withFixture(backend, async ({ login, page, store, mutate, id, entities, accounts }) => {
        const alice = await login("alice");
        const entity = await entities.createEntity(accounts.admin, { kind: "system", label: "Original" }, "fixture");
        for (const name of ["F", "A"]) {
          await entities.recordInvolvement(id(name), accounts.admin, true, {
            entityId: entity.id, relationship: "affected",
          }, "fixture");
        }
        const listCases = store.listCases.bind(store);
        let write: Promise<void> | undefined;
        vi.spyOn(store, "listCases").mockImplementationOnce(async () => {
          const rows = await listCases();
          write = mutate("F", "disk-full", "remove", "share_safe").then(async () => {
            await entities.updateEntity(accounts.admin, entity.id, { label: "Renamed" }, "fixture");
          });
          // The memory store queues the write. PostgreSQL can commit it on a second connection.
          if (backend === "postgres") await write;
          return rows;
        });
        const before = await page(alice, { label: "disk-full", q: "Original", limit: 1 });
        expect(write).toBeDefined();
        await write;
        expect(before.items.map((row) => row.id)).toEqual([id("F")]);
        expect(before.nextCursor).toBeTruthy();
        expect(before.labelFacet).toMatchObject({ top: expect.arrayContaining([{ label: "disk-full", count: 2 }]) });
        const after = await page(alice, { label: "disk-full", q: "Renamed", limit: 1 });
        expect(after.items.map((row) => row.id)).toEqual([id("A")]);
        expect(after.nextCursor).toBeNull();
        expect(after.labelFacet).toMatchObject({ top: expect.arrayContaining([{ label: "disk-full", count: 1 }]) });
      });
    });

    it("keeps labels out of Fastify and auth logs on success, invalid input and storage failure", async () => {
      await withFixture(backend, async ({ login, domain, audit, store, sessionAuth }) => {
        const cookie = await login("alice");
        const lines: string[] = [];
        const app = Fastify({ logger: { stream: { write: (line) => { lines.push(line); } } } });
        registerBrowserMutationCsrfGuard(app);
        await registerCaseRoutes(app, { domain, audit, sessionAuth, maxUploadBytes: 1024 });
        try {
          const label = "synthetic-sensitive-needle";
          const request = (payload: string) => app.inject({
            method: "POST", url: path, headers: { cookie, "content-type": "application/json" }, payload,
          });
          const valid = JSON.stringify({ schemaId, label });
          const ok = await request(valid);
          expect(ok.statusCode).toBe(200);
          expect(parseInvestigationLabelSearchPage(ok.json()).label).toBe(label);
          for (const invalid of [JSON.stringify({ schemaId, label: ` ${label}` }), valid.slice(0, -1)]) {
            const res = await request(invalid);
            expect(res.statusCode).toBe(400);
            expect(res.headers["cache-control"]).toBe("no-store");
            expect(res.json()).toEqual({ error: "invalid_query" });
          }
          vi.spyOn(store, "listLabelHistoryForCases").mockRejectedValueOnce(new Error(label));
          const failed = await request(valid);
          expect(failed.statusCode).toBe(500);
          expect(failed.headers["cache-control"]).toBe("no-store");
          expect(failed.json()).toEqual({ error: "unavailable" });
          expect(lines.join("")).toContain(path);
          const logs = JSON.stringify([lines, sessionAuth.auth.log.lines(), await audit.list()]);
          expect(logs).not.toContain(label);
          expect(logs).not.toContain("disk-full");
          expect(logs).not.toContain("hidden-only");
        } finally {
          await app.close();
        }
      });
    });

    it("traverses all 500 wide cases and every common, rare and out-of-cap match in 50-row pages", async () => {
      await withFixture(backend, async ({ login, page, id, manifest }) => {
        const alice = await login("alice");
        const counts = manifest.labelCounts.member;
        const labels = Object.keys(counts).sort();
        expect(labels).toHaveLength(40);
        const top = labels.slice(0, 32).map((label) => ({ label, count: counts[label] }));
        expect(top).not.toContainEqual(expect.objectContaining({ label: "wide-label-38" }));
        for (const label of [null, "disk-full", "rare-label", "wide-label-38"]) {
          const expected = manifest.cases
            .filter((row) => label === null || row.expectedLabels.member.includes(label))
            .reverse().map((row) => id(row.name));
          const seen: string[] = [];
          let cursor: string | null = null;
          for (let offset = 0; offset < expected.length; offset += 50) {
            const result = await page(alice, { label, cursor });
            expect(result.label).toBe(label);
            expect(result.labelFacet).toEqual({ state: "complete", capped: true, top });
            expect(result.items.map((row) => row.id)).toEqual(expected.slice(offset, offset + 50));
            seen.push(...result.items.map((row) => row.id));
            cursor = result.nextCursor;
            expect(cursor !== null).toBe(offset + 50 < expected.length);
          }
          expect(seen).toHaveLength(label === null ? 500 : counts[label]!);
          expect(new Set(seen).size).toBe(seen.length);
        }
        expect((await page(alice, { limit: 100 })).items).toHaveLength(100);
      }, "wide");
    }, 180_000);
  });
}

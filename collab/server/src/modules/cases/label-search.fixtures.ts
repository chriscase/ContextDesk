import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import {
  ARTIFACT_ANNOTATION_BULK_REQUEST_SCHEMA_ID,
  INVESTIGATION_LIFECYCLE_ACTION_REQUEST_SCHEMA_ID,
  type AppRole,
  type Capability,
} from "@cd-collab/contracts";
import type { CaseService } from "./service.js";

type AccountName = "alice" | "bob" | "admin" | "viewer" | "privateReader";
type FixturePrivacy = "share_safe" | "owner_only";
type LabelOperation = "add" | "remove";

type FixtureAccount = { username: string; role: AppRole | null; grants?: Capability[] };
type ExpectedLabels = { member: string[]; privateReader: string[] };
type CaseRecipe = {
  name: string;
  title: string;
  timeSlot: number;
  members: AccountName[];
  archived?: boolean;
  privateFiles?: number[];
  labels: {
    label: string;
    files: number[];
    privacyClass?: FixturePrivacy;
    operations?: LabelOperation[];
  }[];
  expectedLabels: ExpectedLabels;
};

export type LabelSearchFixtureOptions = {
  shape?: "narrow" | "wide";
  /** The narrow recipe always has eight named investigations. */
  caseCount?: number;
  /** The narrow recipe requires at least two files per investigation. */
  filesPerCase?: number;
  seed?: string | number;
};

const origin = "label-search-fixture";
const epoch = Date.UTC(2026, 0, 1);

function syntheticId(seed: string, ...parts: string[]): string {
  return createHash("sha256").update(JSON.stringify([origin, seed, ...parts])).digest("hex").slice(0, 32);
}

function wideRecipes(caseCount: number): CaseRecipe[] {
  const labelsByCase = Array.from({ length: caseCount }, () => [] as string[]);
  // Spread the other 38 labels even in a reduced fixture with fewer than 38 cases.
  for (let index = 0; index < Math.max(caseCount, 38); index++) {
    labelsByCase[index % caseCount]!.push(`wide-label-${String(1 + index % 38).padStart(2, "0")}`);
  }
  return labelsByCase.map((labels, index) => {
    if (index < Math.round(caseCount * 0.6)) labels.push("disk-full");
    if (index >= caseCount - 3) labels.push("rare-label");
    const name = `W${String(index + 1).padStart(String(caseCount).length, "0")}`;
    return {
      name,
      title: `Synthetic ${name} wide collection`,
      timeSlot: index,
      members: ["alice", "privateReader"],
      labels: labels.map((label) => ({ label, files: [1] })),
      expectedLabels: { member: labels, privateReader: labels },
    };
  });
}

function createCaseAt(service: CaseService, actor: { id: string; username: string }, title: string, createdAt: string) {
  // createCase captures its recorded instant synchronously, before its first
  // await. Override only that call window, then restore the clock before its
  // persistence code or any other asynchronous task resumes.
  const clock = globalThis.Date;
  globalThis.Date = new Proxy(clock, {
    construct(target, args, newTarget) {
      return Reflect.construct(target, args.length === 0 ? [createdAt] : args, newTarget);
    },
  });
  try {
    return service.createCase(actor, { title, clientTime: createdAt }, origin);
  } finally {
    globalThis.Date = clock;
  }
}

/** Seed an isolated CaseService. Persisted UUIDs are returned separately from the stable manifest. */
export async function seedLabelSearchFixture(service: CaseService, options: LabelSearchFixtureOptions = {}) {
  const shape = options.shape ?? "wide";
  const caseCount = options.caseCount ?? (shape === "narrow" ? 8 : 500);
  const filesPerCase = options.filesPerCase ?? 2;
  if (!Number.isSafeInteger(caseCount) || caseCount < 3 || (shape === "narrow" && caseCount !== 8)) {
    throw new RangeError("caseCount must be 8 for the narrow fixture or at least 3 for the wide fixture");
  }
  if (!Number.isSafeInteger(filesPerCase) || filesPerCase < (shape === "narrow" ? 2 : 1)) {
    throw new RangeError("filesPerCase must be at least 2 for narrow or 1 for wide");
  }
  const seed = String(options.seed ?? "goal-11");
  const seedOffset = Number.parseInt(syntheticId(seed, "date").slice(0, 8), 16);
  // Both source and compiled server modules sit four levels below collab/.
  const narrow = JSON.parse(readFileSync(new URL("../../../../e2e/fixtures/label-search/narrow.json", import.meta.url), "utf8")) as {
    accounts: Record<AccountName, FixtureAccount>;
    cases: CaseRecipe[];
  };
  const recipes = shape === "narrow" ? narrow.cases : wideRecipes(caseCount);
  const actors = Object.fromEntries(Object.entries(narrow.accounts).map(([name, account]) => [
    name, { ...account, id: `local:${account.username}` },
  ])) as Record<AccountName, FixtureAccount & { id: string }>;
  const labelCounts = { member: new Map<string, number>(), privateReader: new Map<string, number>() };
  const bindings = new Map<string, { caseId: string; artifactIds: Map<string, string> }>();
  const cases = [];
  for (const recipe of recipes) {
    const fixtureId = syntheticId(seed, shape, recipe.name);
    const createdAt = new Date(epoch + seedOffset + recipe.timeSlot * 1000).toISOString();
    const created = await createCaseAt(service, actors.admin, recipe.title, createdAt);
    if (created.createdAt !== createdAt) {
      throw new Error(`CaseService did not use the fixture's recorded time for ${recipe.name}`);
    }
    const caseId = created.id;
    for (const member of recipe.members) {
      const { id: identityId, username } = actors[member];
      await service.addParticipant(caseId, actors.admin, { identityId, username }, origin);
    }
    const artifactIds = new Map<string, string>();
    bindings.set(fixtureId, { caseId, artifactIds });
    const files: { fixtureId: string; filename: string; privacyClass: FixturePrivacy }[] = [];
    for (let number = 1; number <= filesPerCase; number++) {
      const filename = `synthetic-${recipe.name.toLowerCase()}-${number}.txt`;
      const fileId = syntheticId(seed, shape, recipe.name, filename);
      const privacyClass = recipe.privateFiles?.includes(number) ? "owner_only" : "share_safe";
      const { artifact } = await service.addEvidence(caseId, actors.admin, {
        kind: "attachment",
        filename,
        bytes: Buffer.from(`Synthetic evidence ${fileId}\n`),
        summary: filename,
        privacyClass,
        clientTime: createdAt,
      }, origin);
      artifactIds.set(fileId, artifact.id);
      files.push({ fixtureId: fileId, filename, privacyClass });
    }
    for (const [labelIndex, entry] of recipe.labels.entries()) {
      const ids = entry.files.map((number) => artifactIds.get(files[number - 1]!.fixtureId)!);
      for (const [step, operation] of (entry.operations ?? ["add"] as const).entries()) {
        const result = await service.addArtifactAnnotationsBulk(caseId, actors.admin, {
          schemaId: ARTIFACT_ANNOTATION_BULK_REQUEST_SCHEMA_ID,
          artifactIds: ids,
          body: `${operation}: ${entry.label}`,
          labelMutation: { label: entry.label, operation },
          privacyClass: entry.privacyClass ?? "share_safe",
          idempotencyKey: syntheticId(seed, shape, recipe.name, "intent", String(labelIndex), String(step)),
          clientTime: createdAt,
        }, origin, true);
        if (!result.items.every(item => item.outcome === "applied")) {
          throw new Error(`Label fixture failed to apply ${operation} for ${recipe.name}/${entry.label}`);
        }
      }
    }
    if (recipe.archived) {
      const { status, legalHold, restoreTarget } = await service.lifecycleFor(caseId);
      await service.applyLifecycleAction({
        schemaId: INVESTIGATION_LIFECYCLE_ACTION_REQUEST_SCHEMA_ID,
        investigationId: caseId,
        expected: { status, legalHold, restoreTarget },
        action: "archive",
        clientTime: createdAt,
      }, actors.admin, origin);
    }
    for (const view of ["member", "privateReader"] as const) {
      for (const label of new Set(recipe.expectedLabels[view])) {
        labelCounts[view].set(label, (labelCounts[view].get(label) ?? 0) + 1);
      }
    }
    cases.push({
      fixtureId, name: recipe.name, title: recipe.title, createdAt, members: recipe.members,
      archived: recipe.archived ?? false, files, expectedLabels: recipe.expectedLabels,
    });
  }
  const manifest = {
    shape, seed, caseCount, filesPerCase, accounts: actors, cases,
    labelCounts: {
      member: Object.fromEntries(labelCounts.member),
      privateReader: Object.fromEntries(labelCounts.privateReader),
    },
  };
  return { manifest, bindings };
}

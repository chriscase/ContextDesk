// Source of truth for the Goal 11 Codex handoff page.
// Edit this file, then run: node docs/codex-handoff/goal-11-label-search/build.mjs
// The build writes index.html next to this file. See README.md.

export const meta = {
  epic: 1210,
  title: "Goal 11 Codex handoff",
  goal: "Cross-investigation label search and facets (Goal 11), plus tracker reconciliation slice D",
  repo: "chriscase/ContextDesk",
  base: "main",
  folder: "docs/codex-handoff/goal-11-label-search/",
  packet: "docs/goals/11-CROSS-INVESTIGATION-LABEL-SEARCH.md",
  baseCommit: "9eb5c68d999f87de94a9e5afd04c432d962e3f5c",
  updated: "2026-12-22",
  // One sentence at the top of the page: what happens next, and who acts.
  ask: "Waves 0 to 3 are merged. Send W4A, the browser journey, to Codex; Claude reviews the draft PR in place and then writes the Goal 11 receipt.",
};

// Badge vocabulary. Keep keys stable: stories reference them.
export const statuses = {
  gated: { label: "Waiting on gate", tone: "wait" },
  ready: { label: "Ready to send", tone: "go" },
  sent: { label: "Sent to Codex", tone: "run" },
  pr: { label: "PR in review", tone: "run" },
  merged: { label: "Merged", tone: "done" },
  mapped: { label: "Mapped, prompt later", tone: "plan" },
  claude: { label: "Claude's track", tone: "claude" },
};

export const lanes = [
  { id: "claude", name: "Claude", note: "contracts, design, review, receipt", color: "#6d28d9" },
  { id: "data", name: "Server data", note: "case stores, both backends", color: "#0f766e" },
  { id: "query", name: "Server query", note: "query, cursor, route", color: "#1d4ed8" },
  { id: "runtime", name: "Web runtime", note: "gateway, scoped controller", color: "#c2410c" },
  { id: "ui", name: "Web UI", note: "control, strategy mounts", color: "#be123c" },
  { id: "qa", name: "Evidence and docs", note: "fixtures, browser journey, Help", color: "#4d7c0f" },
  { id: "recon", name: "Tracker", note: "issue reconciliation", color: "#57534e" },
];

export const waves = [
  {
    id: "W0",
    name: "Foundations",
    gate: "Your go-ahead. Then Claude reviews and merges #1204 (Goal 11 packet, marked selected) and slices A-C (#1206, #1207, #1208), and lands the contract (CL-1) and the UI design reference (CL-2).",
    written: true,
  },
  {
    id: "W1",
    name: "Read path and client seam",
    gate: "Everything in W0 merged to main: #1204, #1206, #1207, #1208, CL-1 and CL-2.",
    written: true,
  },
  {
    id: "W2",
    name: "Query and control",
    gate: "W1A, W1C and W1D merged. W1B (tracker) is independent and does not gate W2.",
    written: true,
  },
  {
    id: "W3",
    name: "Mount and document",
    gate: "W2A and W2B merged. Prompts are written after W2 lands, against what actually merged.",
    written: false,
  },
  {
    id: "W4",
    name: "Qualify and hand off",
    gate: "W3A and W3C merged. Both are on main, so W4A is ready. W4B waits for the receipt and your selection.",
    written: false,
  },
];

// Files that more than one story might want to touch. Exactly one story owns
// each. Everyone else reads them but does not change them.
export const ownership = [
  ["collab/contracts/src/investigation-label-search.ts, its test, contracts index.ts and package.json exports", "CL-1"],
  ["docs/goals/11-LABEL-SEARCH-UI.md", "CL-2"],
  ["collab/server/src/modules/cases/store.ts (CaseStore interface, MemoryCaseStore, PgCaseStore)", "W1A"],
  ["collab/server/src/modules/cases/label-visibility.ts (new)", "W1A"],
  ["collab/server/src/db/migrations/034+ (only if W1A proves an index is needed)", "W1A"],
  ["collab/server/src/modules/cases/label-search.fixtures.ts (new)", "W1C"],
  ["collab/e2e/fixtures/label-search/ (new)", "W1C"],
  ["docs/audits/issue-reconciliation-2026-12/slice-d-epics-ci.md", "W1B"],
  ["collab/web/src/investigations/runtime/gateway.ts, public.ts, types.ts", "W1D"],
  ["collab/web/src/investigations/runtime/controllers/use-investigation-label-search.ts (new) and controllers/index.ts", "W1D"],
  ["collab/web/src/investigations/dependency-boundary.test.ts", "W1D"],
  ["collab/server/src/modules/cases/collection-cursor.ts", "W2A"],
  ["collab/server/src/modules/cases/collection-query.ts (server; export keywords only)", "W2A"],
  ["collab/server/src/modules/cases/label-search-query.ts (new)", "W2A"],
  ["collab/server/src/modules/cases/routes.ts and service.ts", "W2A"],
  ["collab/web/src/investigations/strategies/shared/EvidenceLabelSearchControl.tsx (new), shared/index.ts", "W2B"],
  ["collab/web/src/styles/label-search.css (new)", "W2B"],
  ["collab/web/src/investigations/strategies/collection-query.ts (web), InvestigationFirstStrategy.tsx, KeystoneStrategy.tsx, collab/web/src/main.tsx (one stylesheet import line)", "W3A"],
  ["collab/e2e/specs/45-cross-investigation-label-search.spec.ts (new)", "W4A"],
  ["collab/web/src/investigations/runtime/controllers/use-investigation-label-search.ts and its test, after W1D (restart notice only)", "W4A"],
  ["docs/help/war-room/war-room-evidence-review.md, docs/design/proven-methods/INVESTIGATION_LOOP.md, docs/design/WAR_ROOM_CONTINUOUS_DELIVERY_BACKLOG.md", "W3C"],
  ["docs/codex-handoff/**", "Claude"],
];

export const houseRules = `HOUSE RULES (apply to every story; they override anything softer below)

Repository: chriscase/ContextDesk. Base branch: main.
Read first and follow: AGENTS.md, docs/AGENT_WORKFLOW.md, docs/ISSUE_HONESTY.md, docs/CLOSE_PROOF.md. The living backlog is docs/design/WAR_ROOM_CONTINUOUS_DELIVERY_BACKLOG.md; docs/BACKLOG_AUDIT.md and docs/ROADMAP.md are stale. The clone may be shallow: run git fetch --unshallow origin before any history search.

1. Branch and PR. Branch from the current origin/main as codex/<issue>-<slug> (the exact name is given in the story). Open exactly one draft PR into main. Title as given in the story. The PR body follows .github/PULL_REQUEST_TEMPLATE.md (Summary, Issue, Checklist, Proof, Residual) and says "Related to #<issue>", never "Fixes": issues close only after review with literal close proof. Do not close, reopen, relabel or comment on any issue or other PR. Do not delete or force-push any branch but your own.

2. Full gates, not focused tests. Before publishing, run all of these from a clean tree and paste the last lines of each into the PR's Proof section:
   cd collab && npm ci && npm run typecheck && npm run lint && npm test && npm run migrate:dry-run && npm run build
   cd collab && npm run e2e   (needs Chromium: npx playwright install chromium)
   node scripts/check_war_room_fixtures.mjs
   cargo fmt --all -- --check && cargo clippy --workspace --all-targets -- -D warnings && cargo test --workspace
   cd desktop && npm ci && npm run typecheck && npm run lint && npm run test && npm run build
   Collab Postgres tests need COLLAB_TEST_ADMIN_URL (see .github/workflows/collab.yml for the exact env). Run focused tests while you work, but the full list above is the bar.

3. Blocked checks. If any check cannot run here (no Postgres, no Chromium, missing system libraries, timeouts), publish the draft PR anyway. In the PR body, list each blocked command, the exact error, and "Unverified locally, relying on hosted CI". Never skip, filter, quarantine or weaken a test to get green, and never mark a blocked check as passed.

4. Locales. This repository has no locale or i18n catalogs today (checked on main 9eb5c68: no locale files are tracked). Put user-facing strings where the neighbouring strings already live. If your branch finds or adds a locale catalog, update every locale file in the same PR.

5. Shared files. Each shared file or module has exactly one owning story (table below). Change only files your story owns or creates. If you need a change in a file another story owns, do not make it: describe the exact change under "Needs from other stories" in the PR body and work around it with a local adapter or test double.

6. Migrations. Migrations live in collab/server/src/db/migrations/ as NNN_name.up.sql and NNN_name.down.sql (033 is the newest on main 9eb5c68). Only a story that owns a migration adds one. Number it after the highest number on origin/main AND after any migration in an open codex/* PR, then fetch main again just before publishing and rename it if something merged in between, so it always sorts after everything already merged. Always ship both up and down files.

7. Honesty. Every claim in the PR cites a file:line, a test name, a commit SHA or pasted command output. If you cannot prove something, write Unverified. Use synthetic data only: no real hostnames, names, keys or tokens. Tests run offline without API keys.

8. Handbook. If the change touches trust boundaries, evidence flow, permissions or investigation state, either update the owning Proven Methods chapter (only if your story owns it) or write "Handbook impact: deferred to W3C" in the PR body.

SHARED FILE OWNERS
{{OWNERSHIP}}
`;

export const defaultsTaken = [
  ["Goal and epics", "Goal 11 cross-investigation label search, as specified in the #1204 decision packet, which you approved on 6 Dec to start after slice D. Slice D reconciliation runs as its own lane in W1 rather than blocking Goal 11, because it only writes one audit file and touches no code."],
  ["Base branch", "main. Each story is additive and the UI only appears in W3, so main never shows a half-built feature. The repo's integrate/<slug> workflow would cost an extra branch only you can create from your Mac, so I left it out."],
  ["Folder", "docs/codex-handoff/goal-11-label-search/ holds prompts.mjs (the prompts file), build.mjs (the build script, plain Node with no dependencies) and the generated index.html."],
  ["Locale files", "The repo has none, so rule 4 says that and requires updating every locale only if one appears."],
  ["Full suites", "Every story runs the collab, e2e, root Rust and desktop gates. Hosted CI never runs desktop/src-tauri tests, so those are not in the bar."],
  ["Issues", "One epic plus one issue per story, labelled agent:codex or agent:claude-code. Every PR says Related to, never Fixes. I close issues later with literal proof, one at a time."],
  ["Claude's track", "Shared foundations (the versioned contract), the design-critical UI reference, review and merge of every wave, the adversarial authorization review and the qualification receipt. This goal has no cross-repo work."],
  ["Gate", "Codex does nothing until you confirm W0. I don't start reviewing or merging any wave until you say go."],
  ["Out of scope", "#1205 (#898 CI artifacts) and #1209 (#1106 guides) stay separate. They don't gate this goal and I won't merge them as part of it."],
];

export const stories = [
  // ---------------- W0 (Claude) ----------------
  {
    id: "CL-0", wave: "W0", lane: "claude", owner: "claude", status: "merged", issue: null,
    title: "Review and merge the gate PRs",
    noIssue: true,
    summary: "Review #1204 and slices A-C (#1206-#1208) in place, mark the Goal 11 packet as selected, fix gaps in one push per PR, merge after green CI.",
    deps: [],
  },
  {
    id: "CL-1", wave: "W0", lane: "claude", owner: "claude", status: "merged", issue: 1211, key: "contract",
    title: "Freeze the versioned label-search contract",
    summary: "collab/contracts/src/investigation-label-search.ts: opt-in query and page V1, parsers, schema IDs, limits, fixtures, subpath export @cd-collab/contracts/investigation-label-search.",
    deps: ["CL-0"],
  },
  {
    id: "CL-2", wave: "W0", lane: "claude", owner: "claude", status: "merged", issue: 1212, key: "uispec",
    title: "Write the label search UI design reference",
    summary: "docs/goals/11-LABEL-SEARCH-UI.md: layout, every state and its copy, keyboard and focus order, test ids, narrow reflow, forced colors.",
    deps: ["CL-0"],
  },

  // ---------------- W1 (Codex) ----------------
  {
    id: "W1A", wave: "W1", lane: "data", owner: "codex", status: "merged", issue: 1213, slug: "label-history-read",
    title: "Batched visible label-history read on every case store",
    deps: ["CL-0"],
    prTitle: "Goal 11: batched visible label-history read on case stores",
    goal: "Give the server one batched, privacy-correct way to read current evidence labels for many investigations at once, on the memory store (also used by local SQLite) and on PostgreSQL, so the later label search never loops over cases one by one and never sees hidden labels.",
    readFirst: [
      "docs/goals/11-CROSS-INVESTIGATION-LABEL-SEARCH.md (CLS-02 and Risks; on branch codex/goal-11-cross-investigation-label-search until #1204 merges)",
      "docs/goals/10-STRUCTURED-EVIDENCE-LABELS.md (privacy section)",
      "collab/contracts/src/evidence-labels.ts (parseEvidenceLabelEvent, projectEvidenceLabels)",
      "collab/server/src/modules/cases/service.ts listArtifactAnnotations (around lines 1724-1741): the visibility rule you must match exactly",
      "collab/server/src/modules/cases/store.ts: CaseStore interface (around line 392), MemoryCaseStore.listArtifactAnnotationsByCase (around 875), PgCaseStore.listArtifactAnnotationsByCase (around 1601)",
      "collab/server/src/db/sqlite.ts (SQLite persists MemoryCaseStore, so it gets the memory implementation)",
      "collab/server/src/db/migrations/025_artifact_annotations.up.sql and 033_evidence_label_events.up.sql",
      "collab/server/src/modules/cases/evidence-labels.test.ts (existing backend label fixture)",
    ],
    owns: [
      "collab/server/src/modules/cases/store.ts (add one method to CaseStore and both implementations; change nothing else)",
      "collab/server/src/modules/cases/label-visibility.ts (new) and label-visibility.test.ts (new)",
      "collab/server/src/modules/cases/label-history-read.pg.test.ts (new; follow the existing *.pg.test.ts pattern such as coordination.pg.test.ts)",
      "A migration 034+ only if your measurements show the PostgreSQL read needs an index; see house rule 6",
    ],
    spec: `Add to CaseStore:

  listLabelHistoryForCases(caseIds: readonly string[]): Promise<ReadonlyMap<string, readonly CaseLabelHistoryRow[]>>

where CaseLabelHistoryRow = { caseId, artifactId, artifactPrivacyClass, annotationPrivacyClass, labelEvent } and labelEvent is the parsed EvidenceLabelEventV1. Only annotation rows with a label_event are returned, and only rows whose artifact still exists in the same case (an inner join on artifact id and case id). Every requested case id appears in the map, with an empty array when it has no label history. The PostgreSQL implementation is one SQL statement using case_id = ANY($1), not one query per case, and reads no evidence bytes. Order rows by case_id, then label sequence, so results are deterministic.

In label-visibility.ts export a pure function:

  visibleCurrentLabels(rows: readonly CaseLabelHistoryRow[], canReadPrivate: boolean): EvidenceLabelStateV1[]

It applies exactly the rule in CaseService.listArtifactAnnotations (owner_only artifacts and owner_only annotation lanes are dropped unless canReadPrivate) BEFORE calling projectEvidenceLabels from @cd-collab/contracts, so privacy lanes never cancel each other. Do not reimplement the projection.`,
    acceptance: [
      "listLabelHistoryForCases exists on CaseStore, MemoryCaseStore and PgCaseStore, and PostgreSQL uses a single statement for any number of case ids (prove it with a test that counts queries or inspects the statement).",
      "Parity test: for a fixture with several cases, files and privacy lanes, visibleCurrentLabels over the batched rows equals projectEvidenceLabels over CaseService.listArtifactAnnotations for every case, for both canReadPrivate=true and false, on the memory store and on disposable PostgreSQL.",
      "Fixture includes add, remove and re-add of the same label; the same label on two files in one case; case variants (\"Disk\" and \"disk\") kept separate; a non-ASCII label; an owner_only artifact; an owner_only annotation lane on a public artifact; an annotation whose artifact was deleted.",
      "A hidden-only label (only in owner_only lanes) produces no row in the non-private projection, and its presence changes nothing else in the non-private output (paired fixtures that differ only in hidden labels give identical output).",
      "Unknown or empty caseIds return empty arrays and never throw. Malformed stored label_event JSON fails closed the same way the existing asArtifactAnnotation path does.",
      "Cost note in the PR body: rows read and timing for 200 cases x 20 files x 5 labels on PostgreSQL, with and without any index you add. No migration unless the numbers justify it.",
    ],
    done: [
      "Full gates from house rule 2 run, output pasted; any blocked check listed.",
      "No file outside the owned list changed (paste git diff --stat origin/main).",
      "PR body says Related to #{{ISSUE}} and Handbook impact: deferred to W3C.",
    ],
  },
  {
    id: "W1B", wave: "W1", lane: "recon", owner: "codex", status: "merged", issue: 1214, slug: "reconcile-slice-d",
    title: "Issue reconciliation slice D: epics, CI and release meta",
    deps: ["CL-0"],
    prTitle: "Issue reconciliation 2026-12: slice D (epics, CI, meta)",
    goal: "Tell the owner, for each open epic and meta issue below, whether it can close, must stay open or needs rewriting, using the merged slice A-C verdicts for child issues instead of re-auditing them.",
    readFirst: [
      "docs/audits/issue-reconciliation-2026-12/slice-a-log-ui.md, slice-b-log-core.md, slice-c-chat-providers.md (from main once merged, otherwise from their PR branches; use their verdicts for children)",
      "docs/design/WAR_ROOM_CONTINUOUS_DELIVERY_BACKLOG.md (current product shape)",
      ".github/workflows/gui-accept.yml and .github/workflows/ci.yml (for #899)",
    ],
    owns: ["docs/audits/issue-reconciliation-2026-12/slice-d-epics-ci.md (new). No other file."],
    spec: `Issues (this slice only): #91 #99 #275 #290 #292 #353 #363 #467 #480 #496 #511 #525 #722 #731 #826 #845 #861 #862 #876 #883 #895 #899 #900

For each issue read the body and every comment (gh api repos/chriscase/ContextDesk/issues/N and .../comments). For each epic, list its children (from the body and linked issues), each child's open or closed state and its slice A-C verdict, then recommend one of: KEEP-OPEN (open P0 or P1 children remain), READY-TO-CLOSE (all children closed or DONE-ON-MAIN, with proof), SPLIT/REWRITE (scope no longer matches the product in the living backlog; propose new wording).

Known leads to verify, not assume: #895 is the August branch inventory, superseded by the December cleanup that deleted 46 branches (47 retained remain by written policy). #899 asks for path filters and a nightly gui-accept; main has a cron in gui-accept.yml and a changed-path classifier in ci.yml, so check each checkbox. #900's last comment says the code reached main through #945 and only current-main CI evidence is missing: find that evidence or name the run that would provide it. #525 is an owner action and stays with Chris.

Output: the one Markdown file, with a summary table (issue, title, kind, verdict, evidence, what is left) then one section per issue. Every READY-TO-CLOSE section includes a ready-to-paste draft close comment meeting docs/CLOSE_PROOF.md (a)-(d).`,
    acceptance: [
      "Every listed issue has exactly one verdict and cited evidence. No issue outside the list is touched.",
      "Each READY-TO-CLOSE verdict cites SHAs reachable from main (git merge-base --is-ancestor output pasted) and the child verdicts it relies on.",
      "No code changes. The PR adds only the one Markdown file.",
      "PR body lists the count per verdict.",
    ],
    done: [
      "Full gates from house rule 2 run, output pasted; any blocked check listed. (This is a docs-only change, but the bar is the same.)",
      "git diff --stat origin/main shows exactly one file.",
      "PR body says Related to #{{ISSUE}}.",
    ],
  },
  {
    id: "W1C", wave: "W1", lane: "qa", owner: "codex", status: "merged", issue: 1215, slug: "label-search-fixtures",
    title: "Synthetic wide-collection label fixture and cost harness",
    deps: ["CL-0"],
    prTitle: "Goal 11: synthetic label-search fixture and query-cost harness",
    goal: "Build one deterministic synthetic fixture of many investigations with evidence labels, reusable by server tests, the later query-cost measurement and the later browser journey, so every Goal 11 story proves itself against the same data.",
    readFirst: [
      "docs/goals/11-CROSS-INVESTIGATION-LABEL-SEARCH.md (Risks, Qualification and receipt; on branch codex/goal-11-cross-investigation-label-search until #1204 merges)",
      "collab/server/src/modules/cases/evidence-labels.test.ts (how labels are written through the service today)",
      "collab/server/src/modules/cases/collection-query.http.test.ts (sessions, members, admins, archived cases)",
      "collab/e2e/fixtures/ and collab/e2e/specs/44-structured-evidence-labels.spec.ts (how e2e seeds data)",
    ],
    owns: [
      "collab/server/src/modules/cases/label-search.fixtures.ts (new) and label-search.fixtures.test.ts (new)",
      "collab/server/scripts/label-search-cost.mjs (new; a measurement script, not part of npm test)",
      "collab/e2e/fixtures/label-search/ (new directory)",
    ],
    spec: `label-search.fixtures.ts exports seedLabelSearchFixture(service, options) that writes ONLY through existing CaseService methods (create case, add participant, upload or register artifact, add label annotations) so it exercises the real write path, and returns a manifest describing what it wrote. Options: caseCount, filesPerCase, a seed for deterministic ids and timestamps, and a "shape" of "narrow" (about 8 cases, hand-written for tests) or "wide" (generated; default 500 cases).

The narrow shape must contain, with names in the manifest: two accounts (alice member of cases A-F, bob member of D-H), one admin, one viewer without investigation:read, one private reader (evidence:private:read); labels "disk-full", "Disk-full" (case variant), "réseau" (non-ASCII), "rare-label" on exactly one case; a label only present in owner_only lanes ("hidden-only"); the same label on two files in one case; a removed then re-added label; a label removed and not re-added; one archived case carrying "disk-full"; two cases with identical createdAt to test tie order.

The wide shape spreads a common label over about 60% of cases and a rare label over 3 cases, with 40 distinct labels overall so the 32-bucket facet cap is exceeded.

label-search-cost.mjs seeds the wide shape on a disposable PostgreSQL (COLLAB_TEST_ADMIN_URL) and prints rows and timings for the existing listCollectionPage call as a baseline; W2A extends it later.

collab/e2e/fixtures/label-search/ holds the narrow shape as data the e2e harness can seed, following the existing e2e fixture pattern. Synthetic names and hosts only.`,
    acceptance: [
      "seedLabelSearchFixture is deterministic: two runs with the same seed produce identical manifests (test).",
      "A test seeds the narrow shape and asserts, through the existing CaseService.listArtifactAnnotations plus projectEvidenceLabels, that each named case carries exactly the labels the manifest says for both a private reader and a non-private member.",
      "The wide shape exceeds 32 distinct labels and the manifest records the expected per-label investigation counts.",
      "label-search-cost.mjs runs against disposable PostgreSQL and prints case count, row count and timing; its output is pasted in the PR.",
      "The fixture writes nothing outside existing service methods and adds no new production code paths.",
    ],
    done: [
      "Full gates from house rule 2 run, output pasted; any blocked check listed.",
      "No file outside the owned list changed.",
      "PR body says Related to #{{ISSUE}}.",
    ],
  },
  {
    id: "W1D", wave: "W1", lane: "runtime", owner: "codex", status: "merged", issue: 1216, slug: "label-search-runtime",
    title: "Runtime gateway and scoped controller for label search",
    deps: ["CL-1"],
    prTitle: "Goal 11: runtime gateway and scoped label-search controller",
    goal: "Give the web app a protected, fail-closed way to request label search pages and a controller hook that keeps results strictly inside the current identity and query scope, ready for the control component in W2.",
    readFirst: [
      "docs/goals/11-CROSS-INVESTIGATION-LABEL-SEARCH.md (CLS-03, CLS-04)",
      "docs/goals/04-ACTIVITY-CENTER-SCOPE-SAFETY.md (first-render concealment; the precedent to copy)",
      "collab/contracts/src/investigation-label-search.ts (CL-1; the contract is authoritative: if any name in this prompt differs, follow the file)",
      "collab/web/src/investigations/runtime/gateway.ts: InvestigationCollectionQueryGateway (around line 316), the optional-method resolver (around 1815) and the HTTP collection request (around 1913-1968)",
      "collab/web/src/overview/use-activity-center.ts and use-activity-center.test.tsx (abort, fence, restart once, dedupe, first-render concealment)",
      "collab/web/src/investigations/runtime/controllers/use-investigation-operations-queue.ts (nearest controller precedent inside runtime)",
      "collab/web/src/app-location.ts (shareable location boundary: label text must never reach it)",
    ],
    owns: [
      "collab/web/src/investigations/runtime/gateway.ts, public.ts and types.ts (additions only)",
      "collab/web/src/investigations/runtime/controllers/use-investigation-label-search.ts (new), its test, and controllers/index.ts",
      "collab/web/src/investigations/runtime/testkit/ (additions only, for a label-search gateway double)",
      "collab/web/src/investigations/dependency-boundary.test.ts (register the new POST label-search operation only)",
    ],
    spec: `Gateway: add an optional InvestigationLabelSearchGateway with searchInvestigationLabels(query: InvestigationLabelSearchQueryV1, options: GatewayRequestOptions): Promise<GatewayResult<InvestigationLabelSearchPageV1>>, and a resolver that fails closed (returns an explicit unsupported result, never falls back to the ordinary collection list) when a gateway lacks the method. The HTTP implementation sends POST /api/cases/label-search with a JSON body built only from the contract's parser, same credentials and CSRF handling as the existing POST calls, and parses the response with the CL-1 page parser. A 400 with error malformed_cursor or stale_cursor maps to the same typed cursor failure the collection gateway uses (classifyCollectionCursorFailure, around line 741). Label text never goes into a URL, a query string, console output, or any storage API.

Controller: useInvestigationLabelSearch({ scopeKey, enabled, canRead, query }) returns a discriminated state: idle | loading | ready(items, labelFacet, hasMore, hiddenArchivedCount) | empty | denied | invalid | malformed | transport-failure, plus loadMore() and retry(). Rules, each with a test:
- canRead false or enabled false: zero gateway calls.
- On scopeKey (identity, authority, private-read) or query change, the FIRST render after the change already shows no previous rows, labels, counts, cursor, error or actions, before any passive effect runs.
- In-flight requests are aborted and late results are ignored, including the A to B to A case and retained loadMore handlers from an old scope.
- A stale or malformed continuation discards appended rows, facets and cursor and restarts at page one exactly once for the still-current query; a second failure surfaces as an error, not a loop.
- Appended pages are de-duplicated by case id.
- A failed refresh drops label results (no stale rows kept) and offers retry.

No UI in this story. Use the activity-center controller as the model; do not import from overview/.`,
    acceptance: [
      "Gateway double in testkit plus tests for the HTTP adapter: request method, path, JSON body, no label text in the URL, no-store response accepted, both cursor errors classified.",
      "Resolver test: a gateway without the method yields the explicit unsupported result and makes no request.",
      "Mounted controller tests (React Testing Library, as in use-activity-center.test.tsx) for every rule in the spec, including first-render concealment on identity change and A to B to A.",
      "Behavioral guard tests: temporarily removing the scope fence or the concealment makes at least one test fail (describe how you checked in the PR).",
      "Public exports added to runtime/public.ts and covered by public.test.ts.",
    ],
    done: [
      "Full gates from house rule 2 run, output pasted; any blocked check listed.",
      "No file outside the owned list changed.",
      "PR body says Related to #{{ISSUE}} and Handbook impact: deferred to W3C.",
    ],
  },

  // ---------------- W2 (Codex) ----------------
  {
    id: "W2A", wave: "W2", lane: "query", owner: "codex", status: "merged", issue: 1217, slug: "label-search-query",
    title: "Server label search query, cursor purpose and protected route",
    deps: ["W1A", "W1C", "CL-1"],
    prTitle: "Goal 11: server label search query, cursor and protected route",
    goal: "Serve POST /api/cases/label-search: exact label match and per-investigation label facets over the caller's authorized view, with bound continuation cursors, so the web control in W3 has a trustworthy server answer.",
    readFirst: [
      "docs/goals/11-CROSS-INVESTIGATION-LABEL-SEARCH.md (all of CLS-01 to CLS-03, Risks, Qualification)",
      "collab/contracts/src/investigation-label-search.ts (CL-1, authoritative)",
      "collab/server/src/modules/cases/collection-query.ts (buildInvestigationCollectionPage, matchesFilters, admitsArchived, compareRecordingOrder, comesAfterCursor)",
      "collab/server/src/modules/cases/collection-cursor.ts (HMAC purpose binding)",
      "collab/server/src/modules/cases/routes.ts GET /api/cases (around line 795) and the annotation read route (around 1786-1796)",
      "collab/server/src/modules/cases/service.ts listCollectionPage (around 818-835)",
      "collab/server/src/modules/cases/label-visibility.ts and store.ts listLabelHistoryForCases (W1A, merged)",
      "collab/server/src/modules/cases/label-search.fixtures.ts (W1C, merged)",
      "collab/server/src/modules/activity/service.ts (around 180-294: authorized page and reauthorize-before-open precedent)",
    ],
    owns: [
      "collab/server/src/modules/cases/label-search-query.ts (new) and label-search-query.test.ts (new)",
      "collab/server/src/modules/cases/collection-cursor.ts (add a new purpose and binding; do not change existing purposes)",
      "collab/server/src/modules/cases/collection-query.ts (add export keywords to existing pure helpers only)",
      "collab/server/src/modules/cases/routes.ts and service.ts (one new route and one new service method)",
      "collab/server/src/modules/cases/label-search.http.test.ts (new)",
      "collab/server/scripts/label-search-cost.mjs (extend the W1C script)",
    ],
    spec: `Route: POST /api/cases/label-search. Resolve the session; without investigation:read return 403 before any label data is read. Parse the body with the CL-1 query parser (400 invalid_query on violation). Respond with cache-control: no-store. Never log the body or label text.

Service: listLabelSearchPage(actor, isAdmin, canReadPrivate, query). Inside one consistent read (use the store's existing transaction or snapshot helper if it has one, such as runWithCaseQueryable; if PostgreSQL needs REPEATABLE READ to make the case list and label read consistent, do it here and say so): list cases, keep only readable ones (member or admin, exactly as listCollectionPage), call listLabelHistoryForCases once for those ids, and compute visibleCurrentLabels per case with canReadPrivate.

Query builder in label-search-query.ts:
- Apply every ordinary collection filter and archive admission exactly as collection-query.ts does, by importing its pure helpers (matchesFilters, admitsArchived, compareRecordingOrder, comesAfterCursor). You may add export keywords to those helpers in server collection-query.ts; change nothing else in that file.
- Label facet: for each distinct label, count distinct readable investigations under the other active filters and archive admission, before the selected label and paging apply. One investigation counts once however many files or lanes carry the label. Case variants stay separate. Return at most 32 buckets in exact code-unit order and set capped when more exist. A valid label outside the buckets can still be selected directly.
- Selected label: keep investigations whose visible current labels include it exactly.
- The page echoes the normalized selected label in its label field and reports labelFacet as { state: "complete", top, capped } or { state: "unavailable" }, exactly as the contract types say.
- Hidden archived count must not be label-specific (CLS-02): compute it the way the ordinary collection does, never from label matches in excluded archives.
- Order createdAt descending then id ascending; default 50, max 100.
- Cursor: new purpose "investigation-label-search.v1". Bind actor id, isAdmin, canReadPrivate, a digest of the readable case-id set, the query fingerprint (all normalized filters including the exact label, and limit) and the last row's createdAt and id. Keep the fingerprint keyed server-side; no raw label text in the token. Malformed token: 400 malformed_cursor. Any binding mismatch or a missing anchor: 400 stale_cursor.`,
    acceptance: [
      "CLS-01: exact, case-sensitive match; distinct-investigation counts; 32-bucket cap with capped flag; direct lookup outside the buckets; counts computed before the selected label and page limit (tests on the W1C narrow and wide shapes).",
      "CLS-02: synthetic member, non-member, admin, no-read and private-reader sessions. Denied sessions read no label data (assert the store method is never called). Paired fixtures that differ only in hidden-only labels give byte-identical responses for a non-private reader, including counts, hiddenArchivedCount and cursor presence.",
      "CLS-03: complete traversal of the wide shape in 50-row pages with no gaps or duplicates; tied createdAt order; wrong-purpose, malformed and tampered tokens rejected; membership revocation or private-read revocation between pages yields stale_cursor.",
      "Response carries cache-control: no-store; a log-capture test shows no label text in server logs.",
      "Every test above passes on the memory store and on disposable PostgreSQL.",
      "Cost evidence: label-search-cost.mjs output for the wide shape with a common and a rare label, pasted in the PR. If complete facets cannot be computed within the bounded read, the response reports the facet as unavailable and the PR says so with numbers.",
      "Existing GET /api/cases behaviour is unchanged (existing collection tests pass untouched).",
    ],
    done: [
      "Full gates from house rule 2 run, output pasted; any blocked check listed.",
      "No file outside the owned list changed.",
      "PR body says Related to #{{ISSUE}} and Handbook impact: deferred to W3C.",
    ],
  },
  {
    id: "W2B", wave: "W2", lane: "ui", owner: "codex", status: "merged", issue: 1218, slug: "label-search-control",
    title: "Evidence label search control component",
    deps: ["W1D", "CL-2"],
    prTitle: "Goal 11: evidence label search control component",
    goal: "Build the opt-in label search control exactly as the design reference describes, driven by the W1D controller, as a self-contained shared component that W3 will mount in Investigation First and Keystone.",
    readFirst: [
      "docs/goals/11-LABEL-SEARCH-UI.md (CL-2; the design reference is authoritative for layout, copy, states, accessible names and keyboard behaviour)",
      "docs/goals/11-CROSS-INVESTIGATION-LABEL-SEARCH.md (CLS-04)",
      "collab/web/src/investigations/runtime/controllers/use-investigation-label-search.ts (W1D, merged)",
      "collab/web/src/investigations/strategies/CollectionDiscoveryFilters.tsx and collab/web/src/styles/collection-discovery.css (visual language to match)",
      "collab/web/src/investigations/strategies/shared/EvidenceLabelBrowser.tsx (the within-investigation browser; reuse its vocabulary, do not change it)",
      "AGENTS.md UI quality bar and modular CSS rules",
    ],
    owns: [
      "collab/web/src/investigations/strategies/shared/EvidenceLabelSearchControl.tsx (new) and its test",
      "collab/web/src/investigations/strategies/shared/index.ts (one export line)",
      "collab/web/src/styles/label-search.css (new; tokens from existing CSS variables only)",
    ],
    spec: `Props: the controller state and actions from useInvestigationLabelSearch, plus onOpenInvestigation(caseId) supplied by the strategy (the shell owns navigation; this component never builds URLs). The component renders the label input, the facet list, the selected-label chip with clear, the result count line, and each state from the design reference: idle, loading, ready, no visible matches, denied, invalid input, malformed response, transport failure (with retry), and the capped-facet note.

Input rules: trim at the control; validate with the contract's parseEvidenceLabel before calling the controller; show the invalid state for rejected text without sending a request. Never write label text to the URL, saved views, localStorage, sessionStorage, console, or analytics.

Accessibility: keyboard reachable in the documented order, visible focus, a polite live region for result counts, labels on every control, works at 390 and 560 pixel widths, forced-colors and prefers-reduced-motion respected.

Do not mount the component in any strategy yet (W3A does that).`,
    acceptance: [
      "Component tests cover every state in the design reference and query elements by the role and accessible names it lists.",
      "Typing then pressing Enter, choosing a facet bucket, clearing, and Load more each call the controller exactly once; invalid text makes zero calls.",
      "A test asserts no label text reaches window.location, history, localStorage or sessionStorage during a full interaction.",
      "Keyboard order and focus return after clear match the design reference (test).",
      "CSS uses only existing tokens and semantic class names; no inline style objects.",
    ],
    done: [
      "Full gates from house rule 2 run, output pasted; any blocked check listed.",
      "No file outside the owned list changed.",
      "PR body includes real screenshots from the dev server if you can capture them, otherwise says none were captured. Says Related to #{{ISSUE}}.",
    ],
  },

  // ---------------- W3 (mapped) ----------------
  {
    id: "W3A", wave: "W3", lane: "ui", owner: "codex", status: "merged", issue: 1219, slug: "label-search-mount",
    title: "Mount label search in Investigation First and Keystone",
    deps: ["W2A", "W2B"],
    prTitle: "Goal 11: mount evidence label search in Investigation First and Keystone",
    goal: "Make cross-investigation label search usable: mount the merged EvidenceLabelSearchControl (W2B) in the Investigation First and Keystone collection views, driven by the merged useInvestigationLabelSearch controller (W1D) against the merged POST /api/cases/label-search route (W2A), and load its stylesheet. No other view changes.",
    readFirst: [
      "docs/goals/11-LABEL-SEARCH-UI.md (authoritative for placement, copy, states, focus and accessible names; read 'What the investigator sees' and 'Scope and privacy rules')",
      "docs/goals/11-CROSS-INVESTIGATION-LABEL-SEARCH.md (CLS-04)",
      "collab/web/src/investigations/strategies/shared/EvidenceLabelSearchControl.tsx (W2B, merged; its props are the integration surface)",
      "collab/web/src/investigations/runtime/controllers/use-investigation-label-search.ts (W1D, merged; exported from runtime/public.ts)",
      "collab/web/src/investigations/strategies/collection-query.ts (useInvestigationCollectionQuery: how a strategy derives the ordinary collection query from the shell location)",
      "collab/web/src/investigations/strategies/investigation-first/InvestigationFirstStrategy.tsx (filters row with CollectionDiscoveryFilters, list rows calling props.onOpenCase)",
      "collab/web/src/investigations/strategies/keystone/KeystoneStrategy.tsx (CollectionDiscoveryFilters around line 350, collection list around line 430)",
      "collab/web/src/investigations/runtime/public.ts (evidenceLabelModel, useInvestigationRuntime: identity, presentationScopeKey, capabilities.canRead and canReadPrivate)",
      "Review notes to carry forward: https://github.com/chriscase/ContextDesk/pull/1243#issuecomment-7805535624 and https://github.com/chriscase/ContextDesk/pull/1244#issuecomment-7805535927",
    ],
    owns: [
      "collab/web/src/investigations/strategies/collection-query.ts (add one shared hook, for example useStrategyLabelSearch; change nothing else)",
      "collab/web/src/investigations/strategies/investigation-first/InvestigationFirstStrategy.tsx",
      "collab/web/src/investigations/strategies/keystone/KeystoneStrategy.tsx",
      "collab/web/src/main.tsx (exactly one line: import \"./styles/label-search.css\"; directly after the collection-discovery.css import)",
      "New tests: collab/web/src/investigations/strategies/label-search-mount.test.tsx, plus additions to KeystoneStrategy.test.tsx",
    ],
    spec: `Shared hook in collection-query.ts. Add a small hook both strategies call, for example useStrategyLabelSearch(collectionQueryLocation). It owns the label query as React state only: null (closed), {label: null} (open, facets) or {label: "..."} (selected). It builds the controller input from the current ordinary collection filters (q, status, includeArchived, entityId, impactIdentity, contributorId, recordedFrom, recordedTo) plus that label, and calls useInvestigationLabelSearch({ scopeKey, enabled, canRead, query }). It returns what EvidenceLabelSearchControl needs.
- scopeKey must rotate on identity, authority and private-read changes: build it from runtime.presentationScopeKey, runtime.identity.id and runtime.capabilities.canReadPrivate, and the strategy's collection scope.
- enabled is true only where the ordinary collection query is enabled (the same condition that shows CollectionDiscoveryFilters today). canRead is runtime.capabilities.canRead.
- Label state never goes into the shell location, CollectionQueryLocation, onCollectionQueryChange, saved views or storage. When the ordinary filters change, keep the selected label; the controller restarts at page one by itself.
- On identity or scope change, reset the label state to closed as well (the controller already conceals; this prevents a label typed by one identity from being re-run for another).

Mounting, both strategies. Render EvidenceLabelSearchControl directly after the CollectionDiscoveryFilters group, only where CollectionDiscoveryFilters renders today. Pass labelModel={evidenceLabelModel} from runtime/public.ts and onOpenInvestigation={props.onOpenCase} (the shell already reauthorizes on open; build no URLs).
- While a label is selected and the controller is ready, the strategy's existing collection list shows the label results instead of the ordinary rows, with the strategy's own row markup. Use the control's renderResults prop so rows look exactly like today's rows and open through the control's guarded open(caseId). Load more under the list calls the controller's loadMore, not the ordinary nextPage.
- While the control is closed, or open with no label selected, the ordinary collection list, its counts and its paging behave exactly as today.
- Beacon, War Room, Overview and the desktop app get nothing. Do not touch WarRoomCollectionList.tsx or BeaconStrategy.tsx.

Stylesheet. Add the one import line to main.tsx. W2B merged label-search.css but nothing loads it yet (see the #1244 review note).

Carry-forward notes:
- #1244: the controller reports an unsupported gateway as transport-failure with retry. Retry stays user-initiated; never retry automatically.
- #1243: a new readable investigation makes open continuations stale and the controller restarts once with the "Results changed" notice. Don't treat that notice as an error and don't add retries.

Don't change contracts, the server, the runtime gateway or controller, or EvidenceLabelSearchControl itself. If you find a defect in a merged W1/W2 file, describe it in the PR body under "Needs from other stories" instead of editing it.`,
    acceptance: [
      "Both strategies: closed by default, and with the control closed the ordinary collection renders and pages exactly as before (existing collection and strategy tests pass unchanged).",
      "Both strategies, mounted with the real runtime provider and a mocked fetch: open, choose a facet chip, see only matching investigations in the strategy's own row markup, Load more appends via POST /api/cases/label-search, Clear label and Close return to the ordinary list. Query by the accessible names in the UI reference.",
      "Opening a label result calls onOpenCase with that id exactly once; a row callback retained from a previous label or identity does nothing.",
      "Identity change (and canReadPrivate change) while a label is selected: the first render after the change shows no label, rows, facets or counts from before, and the label state resets to closed. Covers A to B to A.",
      "A test asserts label text never reaches window.location, history state, onCollectionQueryChange, localStorage or sessionStorage during a full interaction.",
      "Denied or disabled scope (canRead false, or the ordinary collection disabled): the control does not render and zero label requests are sent.",
      "collab/web/src/main.tsx imports styles/label-search.css; a 390px and a 560px screenshot of each strategy with a label selected is attached to the PR, or the PR says why none could be captured.",
      "Beacon, War Room and Overview: no diff and their tests pass unchanged.",
    ],
    done: [
      "Full gates from house rule 2 run, output pasted; any blocked check listed.",
      "No file outside the owned list changed.",
      "PR body says Related to #{{ISSUE}} and Handbook impact: deferred to W3C (#1220).",
    ],
  },
  {
    id: "W3C", wave: "W3", lane: "qa", owner: "codex", status: "merged", issue: 1220, slug: "label-search-docs",
    title: "Help, Proven Methods and backlog for label search",
    deps: ["W2A", "W2B"],
    summary: "Update the evidence review Help page, the Investigation Loop handbook chapter and status matrix, and move successor 1 to shipped-pending-receipt in the living backlog.",
  },
  {
    id: "CL-W", wave: "W3", lane: "claude", owner: "claude", status: "claude", issue: 1221,
    title: "Adversarial authorization and fencing review",
    deps: ["W2A", "W2B"],
    summary: "Try to refute authorization-before-aggregation and first-render fencing on main after W2, by removing each gate and confirming a test fails. Findings become fixes in the W3 PRs.",
  },

  // ---------------- W4 (mapped) ----------------
  {
    id: "W4A", wave: "W4", lane: "qa", owner: "codex", status: "ready", issue: 1222, slug: "label-search-e2e",
    title: "Real-server Chromium journey for label search",
    deps: ["W3A"],
    prTitle: "Goal 11: browser journey for cross-investigation label search",
    goal: "Prove the merged label search works in a real browser against the real SQLite server, in both Investigation First and Keystone: select, type, clear, page, open and inspect, with exact variants, an archived case, a second account and a private-read change. Also fix one small defect the journey exposes: the \"Results changed\" notice stays on screen after the user loads more.",
    readFirst: [
      "docs/goals/11-CROSS-INVESTIGATION-LABEL-SEARCH.md (CLS-01 to CLS-04 and 'Qualification and receipt', row 'Mounted UI and browser')",
      "docs/goals/11-LABEL-SEARCH-UI.md (exact copy, states, focus order and the accessible names to query by)",
      "collab/e2e/fixtures/label-search/narrow.json and README.md (W1C; the only source for accounts, cases A-H and expected labels)",
      "collab/e2e/specs/44-structured-evidence-labels.spec.ts (how a spec starts its own SQLite server on a free port with local accounts, and switches presentation)",
      "collab/e2e/specs/37-trusted-investigation-discovery.spec.ts and 38-activity-center-scope-safety.spec.ts (discovery and scope patterns; regressions to re-run)",
      "collab/e2e/playwright.config.ts and .github/workflows/collab.yml, job collab-browser (how the suite runs today; read only)",
      "collab/web/src/investigations/strategies/shared/EvidenceLabelSearchControl.tsx and collab/web/src/investigations/strategies/collection-query.ts (useStrategyLabelSearch)",
      "collab/web/src/investigations/runtime/controllers/use-investigation-label-search.ts and use-investigation-label-search.test.tsx",
      "Review note behind the notice fix, section 'Outside this docs PR': https://github.com/chriscase/ContextDesk/pull/1247#issuecomment-7896169086",
    ],
    owns: [
      "collab/e2e/specs/45-cross-investigation-label-search.spec.ts (new)",
      "collab/e2e/src/label-search-harness.ts (new, optional: server start/stop and seeding, if the spec gets too long)",
      "collab/web/src/investigations/runtime/controllers/use-investigation-label-search.ts (the restart notice only, as described below)",
      "collab/web/src/investigations/runtime/controllers/use-investigation-label-search.test.tsx (additions only)",
    ],
    spec: `Server. Start a real server per spec file, as spec 44 does: a temporary root, a free port, COLLAB_STORAGE=sqlite, COLLAB_AUTH_MODE=local, COLLAB_COOKIE_SECURE=0, COLLAB_STATIC_DIR=collab/web/dist, passwords from randomUUID. Always stop it and delete the root in finally.
- The hosted collab-browser job builds contracts and web but not the server, so collab/server/dist does not exist there. By default start collab/server/src/index.ts from source with node --import tsx/esm and cwd collab/e2e. When CD_LABEL_SEARCH_SERVER=dist is set, start collab/server/dist/index.js instead. Same assertions either way.
- The spec must run in the ordinary npm run e2e with no env var. Do not gate it behind test.skip, and do not add or edit a workflow, job, trigger, Playwright config or package script. CI policy is in AGENTS.md.
- Keep it bounded: one server, seeding over HTTP, and a target under 60 seconds for the whole file. A prototype of this journey, including 109 cases, took about 18 seconds.

Accounts. Give each its own group, local:<username>, in COLLAB_LOCAL_USERS and COLLAB_GROUP_ROLE_MAP: label-admin=admin, alice=contributor, bob=contributor, label-private-reader=viewer. Identity ids are local:<username>. Grant the private reader evidence:private:read with POST /api/admin/people/local%3Alabel-private-reader/grants (schemaId cd-collab.admin_people_grant_request.v1, capability, idempotencyKey) after that account has signed in once; before that the profile does not exist and the route answers 404. Revoke with DELETE on the same path (cd-collab.admin_people_revoke_request.v1).

Seeding. Read narrow.json; do not copy its data into the spec. As label-admin, with header x-cd-collab-csrf: 1: POST /api/cases, /api/cases/:id/participants, /api/cases/:id/evidence, /api/cases/:id/evidence/annotations and, for H, GET then POST /api/cases/:id/lifecycle. The README beside the fixture gives filenames, privacy classes and order. The annotation body must be exactly "add: <label>" or "remove: <label>", or the server returns 400. Cases D and E cannot share createdAt over HTTP; that tie is already covered by server tests, so do not assert it here.
For paging, add 101 more synthetic cases that only bob and the admin can open, each with one share_safe file labelled page-label. Three real pages result (50, 100, 101). Do not route-inject pages or change the limit.

Journey 1, in Investigation First and again in Keystone, as alice:
- The control is closed at first, and the ordinary list shows alice's cases.
- Open it. The facet chips are exactly: "Disk-full, 1 investigation", "disk-full, 2 investigations", "rare-label, 1 investigation", "réseau, 1 investigation", in that order. hidden-only and removed-only are absent.
- Choose the disk-full chip: rows are F then A, not B. The status line says "2 investigations with this label on evidence you can see" and focus is on Clear label.
- Clear label: the ordinary list is back and focus is in the empty input. Type Disk-full and press Enter: only B. Clear, type "disk-ful" and press Enter: the no-match text. Clear, type hidden-only: the same no-match text, word for word.
- Clear, search disk-full again and open A through its row. The URL is that case's page. On its capture page, the existing region "Browse evidence by label" with "Current evidence label" set to disk-full lists two files.
- Escape in the input closes the control and returns focus to "Search by evidence label".

Journey 2, archive and second account:
- With disk-full results showing for alice, sign out and sign in as bob in the same tab, without page.goto between them; reach Investigations again through the primary navigation. No row, label or count from alice's search is visible at any point after bob's shell appears, and the control is closed.
- As bob, disk-full gives only F. Tick Include archived: H then F. Untick: only F again. The label stays selected throughout.

Journey 3, paging and restart, as bob with page-label:
- "50 investigations so far…", Load more gives "100 investigations so far…", Load more gives "101 investigations…" with no Load more button. Row ids are unique and in one consistent order.
- Search again and load the first page. Then create one more case bob can open, unlabelled, through the API. Load more now gets a real stale cursor: the list returns to 50 rows, the notice "Results changed, so the list started again from the top." shows, and there are no duplicate rows and no alert.
- Load more once: 100 rows, and the notice is gone.

Journey 4, private read:
- label-private-reader with the grant finds E for hidden-only. Revoke the grant through the API, then tick Include archived so the search re-runs: E, its count and its open button are gone, and the no-match text shows.
- Remove the account's role mapping with DELETE /api/authz/group-role-map and body {"group":"local:label-private-reader"}, then untick Include archived. The control and every previous result are gone from the page.

Privacy, for the whole run: record every request. Label search is only ever POST /api/cases/label-search with no query string. No page URL, request URL, history.state, localStorage or sessionStorage value and no console message contains a searched label.

Presentation: in each strategy with a label selected, check 390x844 with forced colors and reduced motion. The control and the document do not scroll sideways, Clear label is at least 44px tall and shows a visible focus outline when reached with the keyboard. Save one screenshot per strategy with testInfo.outputPath.

The notice fix. In use-investigation-label-search.ts the restarted flag does two jobs: it limits a search to one automatic restart, and it shows the notice. loadMore passes it on, so the notice is repeated on every later page and announced again by the live region. Publish restarted as true only for the restarted first page (for example restarted: restarted && previous === null). Leave the restart limit alone: the existing test "surfaces a second cursor rejection on later continuation without looping" must pass unchanged. Add one unit test: restart, then Load more succeeds, then restarted is false and rows from both pages are present.
The existing behaviour after a second stale cursor ("Label search returned something unexpected. Try again.") is deliberate and tested today. Do not change it, and do not assert its copy in spec 45. If you think it should change, say so in the PR body.

If the journey exposes any other product defect, do not fix it and do not weaken the assertion silently. Report it under "Needs from other stories" with the exact steps, and leave the draft open for review.`,
    acceptance: [
      "All four journeys pass in both presentations where stated, against the real SQLite server, with no route injection, no fixed sleeps (waitForTimeout) and no test.skip.",
      "Expected labels and memberships come from narrow.json, not from constants copied into the spec. Exact chip names and rows are asserted, not just counts.",
      "Spec 45 runs in the plain npm run e2e, and passes with --retries=0 three times in a row. Paste the three results and durations.",
      "It also passes once with CD_LABEL_SEARCH_SERVER=dist after npm run build -w @cd-collab/server. Paste the result; this is the built-server proof the packet asks for.",
      "Regressions: specs 37 and 38 pass, and spec 44 passes through its own config: cd collab/e2e && CD_GOAL10_JOINED=1 npx playwright test --config evidence-labels.playwright.config.ts (after a full npm run build). Paste each result.",
      "Notice fix: with the one-line change reverted, both the new unit test and the last step of journey 3 fail. Paste both failures. With it, every existing label-search unit test passes unchanged.",
      "The privacy check is shown to work: temporarily searching for a string that does appear in a request URL makes it fail. Say in the PR how you checked it.",
      "One screenshot per strategy is attached to the PR, or the PR says why none could be captured.",
    ],
    done: [
      "Full gates from house rule 2 run, output pasted; any blocked check listed.",
      "No file outside the owned list changed; git diff --stat pasted. No workflow, config or package file in it.",
      "PR body says Related to #{{ISSUE}}. It also says: Handbook impact: none, W3C (#1247) already describes the notice as a restart at the top. This replaces the 'deferred to W3C' wording in house rule 8.",
      "PR stays a draft. Do not add the ready-for-merge label; Claude reviews in place and merges.",
    ],
  },
  {
    id: "CL-3", wave: "W4", lane: "claude", owner: "claude", status: "claude", issue: 1223,
    title: "Qualification receipt and hands-on evidence",
    deps: ["W4A", "W3C"],
    summary: "Write the Goal 11 receipt with base, tested and merged SHAs, acceptance ledger, hosted run identities, hands-on click path and screenshots, then close issues one at a time with literal proof.",
  },
  {
    id: "W4B", wave: "W4", lane: "recon", owner: "codex", status: "mapped", issue: null, slug: "portable-labels-packet",
    title: "Decision packet: portable label round-trip",
    deps: ["CL-3"],
    summary: "The next backlog candidate after Goal 11. A proposal only, for your selection. No issue filed until you want it.",
    noIssue: true,
  },
];

// Single-file batches to hand to Codex. Build one with:
//   node build.mjs --codex <id> <output.html>
export const codexBatches = [
  {
    id: "W1-now",
    title: "Codex wave 1: three stories to run in parallel",
    stories: ["W1A", "W1B", "W1C"],
    gateLine: "Start now. These three stories don't depend on each other and own disjoint files, so run them in parallel as three separate tasks, each with its own branch and draft PR.",
    preface: [
      "Run W1A, W1B and W1C as three separate Codex tasks. Each section below is complete on its own: the house rules, then the story.",
      "Some files these prompts cite are still on open PR branches, not yet on main. Read them from the branch with git show, and do not merge or cherry-pick those branches into yours:",
      "- docs/goals/11-CROSS-INVESTIGATION-LABEL-SEARCH.md: git fetch origin codex/goal-11-cross-investigation-label-search && git show origin/codex/goal-11-cross-investigation-label-search:docs/goals/11-CROSS-INVESTIGATION-LABEL-SEARCH.md",
      "- docs/audits/issue-reconciliation-2026-12/slice-a-log-ui.md, slice-b-log-core.md and slice-c-chat-providers.md: on branches codex/issue-reconciliation-2026-12-slice-a, -slice-b and -slice-c. Read each with git show origin/<branch>:<path>. Their verdicts are not yet reviewed, so W1B must cite the slice file and verdict it relied on for each child issue.",
      "W1D (runtime gateway) is deliberately not in this file. It needs a contract that Claude has not landed yet.",
    ],
  },
  {
    id: "W1D-now",
    title: "Codex wave 1, last story: runtime gateway and controller (W1D)",
    stories: ["W1D"],
    gateLine: "Start now. The label-search contract (CL-1) and the UI reference (CL-2) are merged on main, so this story is unblocked. Branch from the latest main.",
    preface: [
      "Run W1D as one Codex task. The section below is complete on its own: the house rules, then the story.",
      "Everything it cites is on main: the decision packet, collab/contracts/src/investigation-label-search.ts and docs/goals/11-LABEL-SEARCH-UI.md.",
      "The other wave 1 stories (W1A, W1B, W1C) are open PRs that Claude is merging now. W1D owns no file they touch. If main moves while you work, merge main into your branch; do not rebase.",
    ],
  },
  {
    id: "W2-now",
    title: "Codex wave 2: two stories to run in parallel",
    stories: ["W2A", "W2B"],
    gateLine: "Start now. Wave 1 (W1A-W1D) is merged on main. These two stories own disjoint files (server versus web), so run them in parallel as two separate tasks, each with its own branch and draft PR.",
    preface: [
      "Run W2A and W2B as two separate Codex tasks. Each section below is complete on its own: the house rules, then the story.",
      "Everything both prompts cite is merged on main: the contract (collab/contracts/src/investigation-label-search.ts), the UI reference (docs/goals/11-LABEL-SEARCH-UI.md), W1A's label history read, W1C's fixtures and cost script, and W1D's runtime gateway and useInvestigationLabelSearch controller. Branch from the latest main.",
      "W2A builds the server route that W1D's gateway already calls. W2B builds the control on top of W1D's controller and must not mount it in a strategy (W3A does that). If main moves while you work, merge main into your branch; do not rebase.",
    ],
  },
  {
    id: "W3A-now",
    title: "Codex wave 3, first story: mount label search (W3A)",
    stories: ["W3A"],
    gateLine: "Start now. Waves 1 and 2 are merged on main: the contract, the runtime gateway and controller, the server route and the search control. Branch from the latest main.",
    preface: [
      "Run W3A as one Codex task. The section below is complete on its own: the house rules, then the story.",
      "This is the only wave 3 story in this file. W3C (docs, #1220) comes later. Mobile M3 is out of scope.",
      "Raise questions and findings in PR comments; Claude reviews the PR in place there. If main moves while you work, merge main into your branch; do not rebase.",
    ],
  },
  {
    id: "W4A-now",
    title: "Codex wave 4: browser journey for label search (W4A)",
    stories: ["W4A"],
    gateLine: "Start now. Waves 1 to 3 are merged on main, including the strategy mounts (#1246) and the docs (#1247). Branch from the latest main, at or after 6f8bd1b3.",
    preface: [
      "Run W4A as one Codex task. The section below is complete on its own: the house rules, then the story.",
      "This is the only story in this file. Mobile M3 (#1240) and the backlog PRs (#1234 to #1238) are separate; do not touch them.",
      "Raise questions and findings in PR comments; Claude reviews the PR in place there. If main moves while you work, merge main into your branch; do not rebase.",
    ],
  },
];

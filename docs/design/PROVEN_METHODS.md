# Proven methods handbook

**Status:** first substantive handbook for issue #682. Markdown is the source of
truth. Status statements distinguish production behavior on `main` from local
integration work and future design.

## Audience and purpose

This handbook is for engineering teams that want to adapt or reimplement the
useful methods proven in ContextDesk without copying its product shape, desktop
stack, or storage layout. It focuses on the decisions that made evidence-heavy
AI workflows safer, more bounded, more inspectable, and more useful:

- retrieve and shape evidence deterministically before model synthesis;
- preserve log truth while reducing repetitive data into searchable structure;
- turn transient investigation state into durable, reversible, human-controlled
  work; and
- verify claims at the contract, core, host, UI, and packaged-product layers.

It is not an API specification, a promise that every designed feature ships, or
a replacement for the canonical architecture and feature designs. Each chapter
separates the reusable method from ContextDesk-specific production anchors and
uses the status legend below.

## Presentation and source-of-truth policy

The handbook remains reviewable Markdown in the repository. GitHub renders its
tables, links, and Mermaid diagrams as a rich HTML presentation. ContextDesk
also bundles these exact Markdown files in a separate read-only engineering
handbook window; the application does not maintain a second prose copy. A
generated static documentation site may be added later, but it must be produced
from these Markdown files and must not become an independent source of claims.

Do not add manually synchronized HTML chapters. If a future renderer cannot
represent a diagram or table, improve the generation pipeline or the Markdown
source.

## Handbook maintenance contract

The handbook is an engineering claim surface, not promotional copy. Maintain it
under these rules:

1. **Canonical source:** edit only this Markdown family for handbook content.
   Generated HTML, SVG, screenshots, and packaged views are presentations, not
   independent sources.
2. **Diagram identity:** every Mermaid block has a specific `%% title:` that
   states the relationship being shown. Adjacent prose must explain its scope
   and any shipped, partial, local, accepted, or planned boundary.
3. **Renderer fidelity:** authored diagrams use only syntax faithfully supported
   by the bundled renderer. Unsupported semantics must fail visibly; do not let
   a decorative approximation imply relationships the source does not express.
4. **Theme and nonvisual access:** generated diagrams use application theme
   tokens and retain a semantic text equivalent plus inspectable Mermaid source.
   Required operating information cannot depend on color, animation, or hover.
5. **Claim synchronization:** when a production contract, trust boundary,
   status, or residual changes, update the affected prose, status table,
   diagram, production anchor, and issue reference in the same change.
6. **Review and proof:** reviewers compare every diagram node and edge with its
   adjacent prose and cited production anchors. Run the handbook structural
   check, claims check, Markdown formatter, and link/diff checks before
   promotion.

If a useful relationship exceeds the current safe Mermaid subset, simplify the
diagram without losing the contract or improve the renderer in a separately
reviewed production change. Never encode additional behavior in a diagram that
the canonical prose does not claim.

## Status legend

| Status                | Meaning                                                                              | Evidence required                                              |
| --------------------- | ------------------------------------------------------------------------------------ | -------------------------------------------------------------- |
| **Shipped**           | Present on current `main` through a real production path                             | Production anchor plus automated or packaged-path proof        |
| **Partial**           | A useful slice ships, but named acceptance criteria or lifecycle work remains        | Shipped anchors plus explicit residual issue                   |
| **Local integration** | Implemented or verified on an unmerged integration branch of this product only; not a separate local server | Branch/commit evidence; never described as available on `main` |
| **Accepted design**   | A reviewed contract constrains implementation, but it is not itself shipped behavior | Canonical design or ADR link                                   |
| **Planned**           | Intended behavior with no complete production path                                   | Open issue/design; no shipped claim                            |

Status is scoped to the exact row. A chapter can contain shipped, partial, and
planned elements at the same time. “Tests exist” does not upgrade a local or
planned method to shipped. **Local integration** names unmerged work in this
same product; it is not a separate local server.

## Method map

```mermaid
flowchart LR
%% title: Evidence-to-investigation method map
    A["Raw sources<br/>logs · files · memory · DB · connectors · skills"]
    B["Deterministic eligibility<br/>scope · capability · permission"]
    C["Bounded retrieval<br/>filter · rank · cap · redact"]
    D["Evidence envelope<br/>identity · provenance · quality · failures"]
    E["Model synthesis<br/>evidence only"]
    F["Human investigation<br/>evidence · findings · notes"]
    G["Reversible views<br/>preview · apply · restore"]
    H["Report / handoff<br/>accepted-state projection + export"]

    A --> B --> C --> D --> E
    D --> F
    E --> F
    F --> G
    F --> H
```

| Method                         | Primary question                                                                       | Current status                                                                                                                      | Chapter                                                                            |
| ------------------------------ | -------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| Offline browser sample | Can someone check a citation before choosing a model or a folder? | **Local integration** on `integrate/design-studio`. From `desktop/`, `npm run demo` serves only built sample assets on loopback. The static build embeds the same demo assets in one HTML file. The first-run reader runs keyword search over three bundled files. Its four time links reuse those files. Reload clears the session. `npm run test:demo` exercises the browser build and checks the requests, storage and absence of a native bridge. | [Try the demo](../../README.md#try-the-demo) · [Browser test](../../desktop/scripts/demo-browser.mjs) |
| Browser access to scoped indexes | How can a single operator read two indexes without giving the browser an upstream credential or merging permissions? | **Local integration** on `integrate/design-studio`. A reviewed private plan creates a member key. The optional gateway checks the server protocol, refuses anonymous membership and intersects an explicit workspace list with current roles before and after bounded searches. A lost grant discards both results. The optional phone browser uses the same cookie, role checks and expiry. Visible tabs revalidate the original session generation. Opaque source numbers distinguish equal filenames within each index. The terminal code is for one operator. Durable identity, device enrollment, revisions and multi-user access remain open. | [Gateway and limits](../../web/README.md) · [authorization tests](../../web/server.test.mjs) · [browser proof](../../web/browser.test.mjs) · [disposable Rust integration](../../web/live-server.mjs) |
| Reviewing a chat answer for memory | When can answer text become a durable workspace note? | **Local integration** on `integrate/design-studio`. Require a witnessed workspace-bound conversation, matching completed host turn and explicit approval of editable note text. Recheck on save. The host compares the reviewed ID and roots with the active store under its lock, then applies existing redaction. Unverified history opens the inbox without transferring text. The host still lacks durable idempotency and an atomic transcript check. | [Answer review](../../desktop/src/lib/engine/answerMemory.ts) · [host write](../../desktop/src-tauri/src/lib.rs) · [tests](../../desktop/src/components/shell/MessageRowMemory.test.tsx) |
| Manual investigation handoff | How can a case operator share a question without exporting the case or granting authority? | **Local integration** on `integrate/design-studio`. Recheck case visibility and export and write capabilities. Require manual input, preview and approval before downloading an unsigned, disabled JSON summary. Automated field and credential exclusions are incomplete. Human review and an approved transfer channel are still necessary. The recipient cannot authenticate this summary. No service-to-service delivery or execution is involved. | [Handoff](../../collab/web/src/investigations/war-room/ManualHandoff.tsx) · [contract tests](../../collab/web/src/investigations/war-room/reviewed-evidence.test.ts) |
| Review before import and comparison | How does a user distinguish selected evidence from the rest of an archive and observed timing from a causal claim? | **Local integration** on `integrate/design-studio`. Confirmation applies to the reviewed inventory and selection. Compare only loaded events, retaining source identities, clock uncertainty and exact timestamps. Chat citations reopen through existing host checks. The War Room chart counts recorded actions in the loaded activity window. None of these views implies complete coverage or causal attribution. | [Import review](../../desktop/src/components/importFlow/ImportReview.tsx) · [Event comparison](../../desktop/src/components/logExplorer/EventComparison.tsx) · [Case activity](../../collab/web/src/investigations/war-room/IncidentActivity.tsx) |
| Deterministic context assembly | What evidence is eligible, bounded, and safe to give a model?                          | **Partial**: linked-log isolation, one explicit main-chat corpus attachment, bounded reversible model-picker curation, phase-aware deadlines (friendly product controls for the whole-turn ceiling; adaptive latency learning remains future work), and evidence-preserving synthesis retry ship, and ambient-memory / plan-inventory injections are nonce-fenced untrusted blocks; **local integration** aligns provider transport with the sanitized host deadline and removes error-triggered protocol replay; multi-corpus remains #693 and native slow-provider acceptance remains #649 | [Deterministic context assembly](proven-methods/DETERMINISTIC_CONTEXT_ASSEMBLY.md) |
| Bounded multi-stage broad-log triage | How can candidate interpretations stay citation-confined while a final answer remains typed and host-authoritative? | **Live refinement accepted**: four bounded candidate ledgers, vocabulary-neutral structural-support admission, a strict typed final proposal, content-free manifest/scaffold/correction, shared live progress, a half-turn synthesis reserve, redacted candidate citation excerpts, invalid-candidate isolation, and literal-signal slot protection are on the integration path; the final 33,723-event Vercel/DeepSeek run completed grounded comparison in 115.9 seconds under the 180-second adaptive default; **local integration** adds a host-grounded fast-triage route (complete evidence packet, bounded neighborhood classification with a fail-closed clock gate, typed-only parsing, local validation, one host-authored correction, one visible escalation with a byte-identical packet), selected only by exact persisted profile/model/workflow evidence and disabled by default — hermetic only, so live fast-model usefulness remains unproven | [Bounded multi-stage broad-log triage](proven-methods/BOUNDED_MULTI_STAGE_BROAD_TRIAGE.md) |
| Log evidence pipeline          | How do raw records become honest, searchable, scalable evidence? | **Partial**: inventory-bound reviewed import, bounded logical-record framing, deterministic grammar fingerprints, explainable noise review, and a host-authoritative exact-template lens ship; typed source-severity evidence is in local integration (#790); **local integration** adds actual-attempt, aggregate-only desktop import diagnostics with bounded host handles and native no-clobber export (#853; packaged acceptance pending); custom format profiles, full timestamp policy, broader suppression lifecycle, and cross-corpus baselines remain #751/#670/#671/#690; **Partial** War Room path on `main` (PR #1090) keeps a durable case-bound corpus with per-source preview/apply/clear/undo, revision and preview-fingerprint provenance, DST gap/fold reporting, and retained order-only evidence — no zone is inferred and bare abbreviations are refused | [Log evidence pipeline](proven-methods/LOG_EVIDENCE_PIPELINE.md) · [War Room log time review v1](../benchmarks/WAR_ROOM_LOG_TIME_REVIEW_V1.md) |
| Operational metric alignment   | How can unlike time-series signals share log time without implying comparable values?  | **Partial**: schema, shared host validation, bounded renderer, fixtures, durable one-per-corpus attachment, restore/replace/remove, and seek ship; incident-bundle/multiple attachment import and responsive docking remain #763/#667/#707 | [Operational metric tracks](OPERATIONAL_METRIC_TRACKS.md)                         |
| S3 upload outcome reconciliation | How can an investigator inspect uncertain storage without changing the original upload? | **Merged #1184 on main**: scoped one-attempt canonical copy, conservative journals/reopen recovery, causal inventory barrier and frozen File retry in Investigation First/Beacon; external qualification limits remain in the receipt. Existing War Room/Keystone workflows remain compatible. | [Goal 05 receipt](../goals/S3_EVIDENCE_RECONCILIATION_RECEIPT.md) |
| Trusted external handoff | How can selected evidence leave the browser with honest provenance? | **Shipped through #1185**: shared browser-safe nested export parser, request-bound prepared result, deliberate JSON/Markdown download, scope/authority revocation, and manual importer-reported package snapshot. No external model call or evidence-exposure proof. | [Investigation loop](proven-methods/INVESTIGATION_LOOP.md) · [Goal 06 receipt](../goals/TRUSTED_EXPORT_HANDOFF_RECEIPT.md) |
| Human review of imported responses | How can a team inspect outside-output provenance and disagree without converting a reading into model truth? | **Shipped through #1186**: a focused War Room append-only human assessment history, cited readings, server-owned sequence and actor attribution, deliberate same-intent recovery, and separate legacy Save review status. Assessment rows are not in the portable archive schema; affected exact transfers refuse. No benchmark or correctness claim. | [Investigation loop](proven-methods/INVESTIGATION_LOOP.md) · [Goal 07 receipt](../goals/TRUSTED_HUMAN_REVIEW_RECEIPT.md) |
| Recorded software context reuse | How can an investigator enter a recorded product/version/build without inventing catalog authority? | **Shipped through #1187**: bounded exact suggestions from already loaded authorized investigations, exact-parent dependent values, and deliberate local tuple application across existing create and Situation editors. Manual entry and existing save normalization remain; no new software identity, server catalog, or software-impact mapping. | [Investigation loop](proven-methods/INVESTIGATION_LOOP.md) · [Goal 08 contract](../goals/08-RECORDED-SOFTWARE-CONTEXT-REUSE.md) |
| Structured evidence labels and shared review | How can an investigator apply one exact label across selected evidence and retain trustworthy history? | **Shipped** through #1189. Investigation First and Keystone share explicit add/remove controls and recovery after uncertain writes. Current labels come from visible, append-only events. Exact portable export rechecks history after assembly and migration downgrade excludes concurrent inserts before checking history. Within one investigation, #1194 groups loaded files by exact label without changing selection. | [Investigation loop](proven-methods/INVESTIGATION_LOOP.md) · [Evidence review](../help/war-room/war-room-evidence-review.md) · [Goal 10 contract](../goals/10-STRUCTURED-EVIDENCE-LABELS.md) |
| Cross-investigation label search and facets | Which investigations have a particular label on evidence the reader can see? | **Shipped** through #1243, #1244 and #1246. Investigation First and Keystone offer one exact, case-sensitive label alongside collection filters. Each visible label counts distinct readable investigations before paging. Goal 11 qualification and its receipt remain pending (#1222, #1223). | [Investigation loop](proven-methods/INVESTIGATION_LOOP.md#cross-investigation-label-search-and-facets) · [Goal 11 contract](../goals/11-CROSS-INVESTIGATION-LABEL-SEARCH.md) · [Evidence review](../help/war-room/war-room-evidence-review.md#find-investigations-by-evidence-label) |
| Trusted benchmark handoff | How does an accepted human decision become a versioned offline comparison without claiming truth? | **Shipped through #1188**: explicit eligible-evidence promotion with same-intent recovery, exact-version owner-only export, and a browser-saved file imported by the offline triage bench for matching task/snapshot report. The share-safe review export keeps aliases; alignment is not correctness. | [Investigation loop](proven-methods/INVESTIGATION_LOOP.md) · [Benchmark loop](../benchmarks/GOLD_BACKTEST_LOOP_V1.md) · [Goal 09 contract](../goals/09-TRUSTED-BENCHMARK-HANDOFF.md) |
| Investigation loop             | How does an engineer preserve, revisit, and act on discoveries without losing control? | **Partial**: manual evidence/findings/notes, view recipes, the SoftWrite proposal review queue (findings + report sections), and the versioned accepted-state report projection with deterministic Markdown export have production anchors; **local integration** adds investigation-scoped War Room file/ZIP/directory intake that lands ordinary freeze/triage evidence, plus a fail-closed activity/resource-locator projection consumed by Overview as human-readable, copyable deep links; **local integration** also binds ordinary evidence/import writes to the staged content-addressed case transaction, compares held `expectedHash` before metadata/blob commit, freezes snapshots and hypothesis/tombstone revisions atomically, persists every successful SQLite CaseStore mutator, projects accepted board decisions only from the selected snapshot fingerprint, replays identical authorized contribution retries, fails closed on stale contribution revisions, records honest same-snapshot identity, and refuses expired or superseded triage-lease updates plus recovered queued execution that re-resolves current requester authority (profile/status/provenance, roles/grants, case access, `run:strategies`, `evidence:private:read`) before lease claim; **local integration** also records, once per time change, whether each existing snapshot now merely *reads* differently (`revised`, bytes unchanged) or whether a run's conclusions are superseded (`invalidated`), and says `unknown_basis` for work frozen before the case had a log corpus rather than implying it is still current; Overview's Activity Center conceals a previous identity, authority, filter, or read scope on the first committed render, before passive effects run, and keeps prior rows only during a same-scope refresh; proposal ranking/walkthroughs, feed pagination/filter controls, and the fuller #532 report workflow remain residual | [Investigation loop](proven-methods/INVESTIGATION_LOOP.md) · [War Room activity locators](../benchmarks/WAR_ROOM_ACTIVITY_RESOURCE_LOCATOR_V1.md) |
| Investigation loop             | How does an engineer preserve, revisit, and act on discoveries without losing control? | **Partial**: manual evidence/findings/notes, view recipes, the SoftWrite proposal review queue (findings + report sections), and the versioned accepted-state report projection with deterministic Markdown export have production anchors; **local integration** adds investigation-scoped War Room file/ZIP/directory intake that lands ordinary freeze/triage evidence and rejects ZIP names with invalid encodings, a missing UTF-8 language bit (`0x0800`), or a confused Info-ZIP Unicode Path extra (`0x7075`), plus a fail-closed activity/resource-locator projection consumed by Overview as human-readable, copyable deep links; **local integration** also binds ordinary evidence/import writes to the staged content-addressed case transaction, compares held `expectedHash` before metadata/blob commit, freezes snapshots and hypothesis/tombstone revisions atomically, persists every successful SQLite CaseStore mutator, projects accepted board decisions only from the selected snapshot fingerprint, replays identical authorized contribution retries, fails closed on stale contribution revisions, records honest same-snapshot identity, and refuses expired or superseded triage-lease updates plus recovered queued execution that re-resolves current requester authority (profile/status/provenance, roles/grants, case access, `run:strategies`, `evidence:private:read`) before lease claim; concurrent corpus digest classification, unpaired `file_server_ref` rollback, kind-strict locator resolve after portable identity remapping (including remapped decision ids, remapped gold snapshot ids from `experiment_gold_promoted`, remapped helpfulness observation ids from `experiment_helpfulness_recorded`, remapped `${experimentId}:${traceId}` interaction-trace locators from `experiment_trace_imported`, remapped experiment ids from `experiment_imported`, `${jobId}:${candidateId}` workstream attempts, and intake-batch ids from `corpus_intake_committed`), and pending-write journal recovery of unreferenced promote-before-COMMIT CAS residue, plus triage create/cancel/claim+started/candidate persist/finish and stale-lease recovery joining the case atomic boundary, running progress `update` preserving the later of store vs payload `leaseExpiresAt` so a concurrent heartbeat cannot be shortened by a stale candidate persist, and SQLite-wrapped experiment/run `capture`/`restore` awaited so timeline failure cannot leave a durable satellite row after reopen, plus human trace annotations persisting unique `(experimentId, candidateId, sequence)` inside the experiment lock without read-time renumbering, concurrent first gold promotions locking the experiment so identical fingerprints stay idempotent and a forked first gold is `stale_gold` rather than PostgreSQL `23505`, concurrent first interaction traces locking the experiment so identical fingerprints stay idempotent and a forked first trace is `trace_conflict` rather than PostgreSQL `23505`, with key-order-canonical `traceFingerprint` so PostgreSQL jsonb round-trips match memory, are covered in the investigation-loop chapter; Overview's Activity Center conceals a previous identity, authority, filter, or read scope on the first committed render, before passive effects run, and keeps prior rows only during a same-scope refresh; proposal ranking/walkthroughs, feed pagination/filter controls, and the fuller #532 report workflow remain residual | [Investigation loop](proven-methods/INVESTIGATION_LOOP.md) · [War Room activity locators](../benchmarks/WAR_ROOM_ACTIVITY_RESOURCE_LOCATOR_V1.md) |
| Deterministic demo and model evaluation | How can product behavior and provider/model grounding be compared without leaking the answer key? | **Partial**: deterministic fixtures, production evaluation paths, and the bundled/exportable lab chapter ship; **local integration** adds the hermetic #867 quality-evaluation harness with gateway-scoped quality units that never write readiness evidence; live provider quality remains environment-dependent | [Demo and model evaluation lab](proven-methods/DEMO_EVALUATION_LAB.md) and [Quality-evaluation harness](../benchmarks/QUALITY_EVAL_HARNESS.md) |
| Provider/model compatibility qualification | Which exact gateway model has demonstrated the contracts required for one role without confusing compatibility with answer quality? | **Local integration**: shared GUI/CLI `Discover → Verify → Choose`, secret-free exact-identity evidence, subset-first large-catalog selection, explicit synthetic probes, production auto-tool continuation (not an unprompted marker), and drift-aware re-verification are implemented; native `json_object` / forced `tool_choice` remain exact-contract measurements that must not false-limit a passing auto-tool path; ordinary-chat, attachment, multimodal, and answer-quality evidence remain separate residuals. Mixed live comparisons refuse a process-wide provider API key override so employer and Vercel profiles cannot cross-use credentials. | [Demo and model evaluation lab](proven-methods/DEMO_EVALUATION_LAB.md#64-run-ordinary-chat-and-capability-controls) |
| Gateway-scoped model routing | How can several gateways and models coexist without sharing evidence or silently changing privacy, egress, and cost? | **Partial**: exact gateway-scoped `ModelRef` plus the provider-free Triage Policy V2 compiler distinguish Standard/Enhanced/Advanced, required/optional roles, contributors/finalizer/conditional reviewer, independent budgets, and same-model independence inputs. The CLI now validates/compiles explicit policy and preflight files and can execute the admitted contributor subset through the trusted host resolver; GUI policy management and broader role support remain open | [Multi-gateway and multi-model routing](MULTI_GATEWAY_MODEL_ROUTING.md) · [Triage Policy V2 core proof](../testing/TRIAGE_POLICY_CORE_V2.md) · [Provider-free CLI proof](../testing/TRIAGE_POLICY_CLI_V2.md) |
| Triage Policy V2 and SDK parity | How can one or several qualified models contribute without making multi-model setup mandatory or creating separate CLI, GUI, and SDK truth? | **Partial**: the additive request/event/result/replay contracts live in the leaf `cd-triage-sdk` crate (re-exported in `cd-core`); the pure compiler and trusted host resolver remain in `cd-core` / `cd-workflow`. Standard remains the default. **Local integration** connects Standard/Saved/Inline execution to one `WorkflowTriageEngineV1` behind the provider-free `cd-triage-runtime` façade, and the live bench bridge can run bounded concurrent candidate lists against one prepared snapshot with proof-bound immutable results. Broader role support, provider-quality evidence, incremental Collab per-lane progress, and richer operator surfaces remain open | [Triage Policy V2](TRIAGE_POLICY_V2.md) · [runtime/bench bridge](TRIAGE_RUNTIME_BENCH_BRIDGE_V1.md) · [core proof](../testing/TRIAGE_POLICY_CORE_V2.md) · [production subset proof](../testing/TRIAGE_POLICY_V2_PRODUCTION_ADAPTER_V1.md) · [#872](https://github.com/chriscase/ContextDesk/issues/872) |
| Gateway/model differential diagnostic | For one selected model, does a gap sit at the gateway/model layer, ContextDesk's own product-path integration, or answer usefulness? | **Local integration**: bounded direct-vs-product two-lane differential (`gateway diagnose`) reusing capability qualification, the real chat workflow, and triage rubric scoring; consent-gated request bounds, guaranteed cleanup, and a share-safe checksummed artifact ship; the OpenAI-compatible embedding product-lane adapter and offline capture replay remain open residuals | [Gateway/model differential diagnostic](proven-methods/GATEWAY_MODEL_DIFFERENTIAL_DIAGNOSTIC.md) |
| Gateway cost/reliability ledger | How can share-safe diagnostic runs be compared over time without inventing live observations or readiness badges? | **Local integration**: versioned ledger schema, ingest of diagnostic report/manifest JSON plus documented historical rows, redaction/rejection of secrets, unknown-preserving cost/token aggregates, and a deterministic CLI comparison report (`gateway ledger`); independent of the Luna tool-continuation hardening lane; owner-local Luna raw import remains an offline documented path only | [Gateway cost/reliability ledger](../benchmarks/GATEWAY_COST_RELIABILITY_LEDGER_V1.md) |
| Retrieval-quality diagnostic | Which retrieval lane actually finds the decisive rows, and is the corpus's vector space even comparable to the configured one? | **Local integration**: typed embedding-space identity that fails closed on legacy and drift, a rerank candidate pool wider than the final K with pinned exact/structured/chronology anchors, mandatory explicit rerank dialects, an explicit re-analysis plan with locality and egress consent (CLI parity via `retrieval-reanalyze`), and six executable lanes driven through the real `search_logs` tool surface and the production RRF path; live retrieval quality on a real corpus is deliberately **not claimed** | [Retrieval-quality diagnostic](proven-methods/RETRIEVAL_QUALITY_DIAGNOSTIC.md) |
| Incident evidence interchange | How can authorized logs and metrics move from a producer into a validated, versioned hand-off? | **Partial**: v1 normative schema, fixtures, offline directory/ZIP validation, deterministic ZIP packing, producer templates, and Help ship (#764/#765); product import/attachment remains #763 | [Incident Evidence Bundle](proven-methods/INCIDENT_EVIDENCE_BUNDLE.md) |
| Incident-triage evaluation bench | How can whole-strategy triage attempts on frozen historical incidents be recorded, adjudicated, and compared without a GUI and without inventing readiness? | **Local integration**: versioned case/snapshot/task/run/adjudication/score records, file-backed store, manual import for human/web/other-product runs with byte-exact raw capture, immutable fairness, unknown-preserving provenance, rubric v1 plus packet-bound blinded adjudication, and deterministic JSON/JSONL/Markdown reports over same-task/same-snapshot groups. Replay ingestion, the deterministic mock, and bounded live candidate orchestration now share proof-bound recording; live runs persist into the same comparison groups. **Local integration** also adds a hermetic share-safe → `interaction_trace` / `strategy_package` converter so bench-compare or recorded-replay lanes can land on Experiment Lab without inventing gold/cost/usage, without inventing `providerCalls` / `evidenceAcquisitionSteps` from role-slot or accepted-evidence counts, and without fabricating null-excerpt question paths or cause hypotheses from `root_cause_established`; composite leaderboards, object storage, richer web collaboration, and synthesis remain future scope | [Triage bench v1](../benchmarks/TRIAGE_BENCH_V1.md) · [runtime/bench bridge](TRIAGE_RUNTIME_BENCH_BRIDGE_V1.md) · [trace/strategy comparison](../benchmarks/INTERACTION_TRACE_STRATEGY_COMPARISON_V1.md) · [Rubric v1](../../crates/cd-triage-bench/docs/RUBRIC_V1.md) |
| Composable investigation strategy connector | How can built-in triage, gateway lanes, manual imports, and future third-party methods share one snapshot-bound, append-only, comparison-ready contract? | **Accepted design**: versioned connector capability, run request/result/history, provider-free dry-run planner, and a no-winner comparison projection live in `@cd-collab/contracts`. No execution, credentials, networking, UI, or persistence ship in this slice | [Investigation strategy connector v1](../benchmarks/INVESTIGATION_STRATEGY_CONNECTOR_V1.md) |
| Bundled Help truth and delivery | How does shipped in-app documentation stay checkably true instead of silently rotting? | **Partial**: structural validation, bidirectional link/anchor resolution, whole-asset-set safety and theme-independent legibility, packaging assertion, and offline delivery ship; **local integration** adds a War Room cross-surface drift gate for Markdown image references, structured Help alt/captions, true PNG bytes, synchronized public/docs assets, complete static inlining, and canonical anchor identity, plus an accessible image lightbox; rendered visual quality remains human review | [Bundled Help truth and delivery](proven-methods/HELP_TRUTH_AND_DELIVERY.md) |
| Activity transparency | How can a person inspect model, host, connector, permission, and governed-write work without turning activity into evidence? | **Partial**: one causal provider/host timeline, metadata-only default retention (including live multi-model role stages), opaque evidence ids, actual permission decisions, an explicit redacted/bounded process-local developer stream, shared elapsed phase/tool/reviewer progress across CLI text/JSONL and desktop timelines, a nested human CLI Activity/trace hierarchy (ASCII-safe, TTY-aware), and host-neutral OpenAI-compatible provider telemetry (`ProviderTurnTelemetry`) ship; import/reanalysis detail, connector-internal retries, live-provider qualification, and durable chat hydration remain residual | [Activity Inspector](ACTIVITY_INSPECTOR.md) |
| War Room offline review | Which links can a reviewer follow without the running demo server? | **Local integration** on `integrate/design-studio`. The [synthetic snapshot](../../collab/README.md#synthetic-demo) includes unfiltered activity pages and exact responses from the authenticated demo account. An unavailable destination is omitted. An uncaptured locator cannot resolve through a generic route. The snapshot remains read-only. | [Export](../../collab/server/src/demo-static.ts) · [Route coverage](../../collab/server/src/demo-scenarios.test.ts) |
| War Room activity and deep links | How can an engineer read recent investigation activity and open the exact resource without treating a locator as an authorization token or inventing human labels? | **Local integration**: versioned `cdl.v1` locators, a deterministic timeline projection (not a second feed) that collapses rows describing one recorded action written under more than one event kind while keeping genuinely repeated work, membership/privacy fail-closed resolution, cursor pagination over that same collapsed list, memory/PostgreSQL store paging, an Overview consumer whose copyable pathnames land on shipped Discussion / workstream / run records, comparison lanes addressable as first-class records so a review-queue entry opens the lane's own row, and a presentation boundary that rejects shortened hashes as labels; restored history stays in the feed with its provenance stated but never counts as open work; Overview additionally groups repeats of one recorded activity before its window is taken — same investigation, kind, wording, target, actor, and provenance — and states the repeat count rather than dropping it, so two people's identical work stays two rows; and an arrival announcement never claims to have opened a record the surface does not show, reporting the surface while the record is still being looked for and saying so once it has not appeared; imported-run locators still address the evidence board rather than Capture, which needs an `imported_run` resource kind, and UI filtering/pagination and unbounded history remain residual | [War Room activity and resource locator v1](../benchmarks/WAR_ROOM_ACTIVITY_RESOURCE_LOCATOR_V1.md) |
| War Room activity and deep links | How can an engineer read recent investigation activity and open the exact resource without treating a locator as an authorization token or inventing human labels? | **Local integration**: versioned `cdl.v1` locators, a deterministic timeline projection (not a second feed), membership/privacy fail-closed resolution that also refuses kind-confused resource ids (including an intake-batch id presented as `evidence_item`), cursor pagination, memory/PostgreSQL store paging, and an Overview consumer whose copyable pathnames land on shipped Discussion / workstream / run / Capture intake-batch records; UI filtering/pagination and unbounded history remain residual | [War Room activity and resource locator v1](../benchmarks/WAR_ROOM_ACTIVITY_RESOURCE_LOCATOR_V1.md) |
| Identity, profile, capability, and administration | How does a collab installation give every authenticated person a stable, provenance-aware profile and enforce fine-grained capabilities, without ever letting a historical/imported actor gain authority? | **Partial**: canonical profile contract, capability model v3 with 12 fine-grained capabilities and additive local grants (`investigation:coordinate` is enforced by the action-specific coordination route; **local integration** enforces `catalog:write` on strict source-catalog CAS before parse/store access), Memory+PostgreSQL stores with CAS and fail-closed identity-collision resolution, domain-wide `authorizeSession` enforcement (including suspension/historical fail-closed and local grants), **local integration** of cookie-free `authorizeRecoveryRequester` for queued triage restart recovery so stale admin/private authority is never inherited, admin search/effective/suspend/grant routes, self-service profile API **and** `/profile` UI, and a first-class `/admin/people` shell location (with `/administration` as the roles alias) gated by `admin:users` ship; live LDAP attribute sync and automatic directory-removal detection remain residual (named non-claims, not gaps); CSRF retrofit of older mutation routes remains residual | [Identity, profile, capability, and administration](proven-methods/IDENTITY_AND_ADMINISTRATION.md) |
| Investigation coordination / Operations Queue | Who is currently coordinating a visible investigation without inventing priority, SLA, presence, or automatic assignment? | **Partial**: `InvestigationCoordinationV1` defines one nullable coordinator, monotonic revision, action/target-bound claim/release/assign envelopes, bounded refusals, and durable idempotency rules. Capability v2 protects privileged server actions. The server provides concealed coordination routes and a joined, server-ordered queue query. Runtime V1 exposes that query read-only (it is not a write path), and the first-class `/operations` shell area renders recorded title, status, and coordinator with server scope counts, cursor continuation, and query-only saved views. Investigation First already applies `claim_self` / `release_self` / `assign_participant` / `release_participant` on the mounted active case through `POST /api/cases/:id/coordination`. Named-row `claim_self` / `release_self` controls are a separate write seam from that read-only queue query: the merged Operations Queue self-coordination slice on `main` uses the public Runtime command `applyNamedCoordinationSelf` on that same case route (`investigation:write`). PR #1152 is a qualification-only e2e lane; hosted acceptance is not claimed until that lane is accepted or closed. There is no queue-side writer, operations write endpoint, GET-per-row coordination, or active-case retargeting. **Accepted design**: the next named-row privileged participant assign/release seam after this docs freeze reuses existing `assign_participant` / `release_participant` on that same case route (`investigation:coordinate`); it does not add a queue write, operations endpoint, GET-per-row coordination, active-case retargeting, people-search API, priority, SLA, ranking, presence, or automatic membership. This docs change ships no privileged queue controls. Packet order: contracts/docs → server proof → Runtime named-row privileged command/controller → Operations UI/e2e. This index does not authorize code until these docs are merged and a separate bounded implementation packet is issued. | [Investigation loop](proven-methods/INVESTIGATION_LOOP.md#operations-queue-coordination-foundation-partial-existing-server-integration) · [Named-row self-action](proven-methods/INVESTIGATION_LOOP.md#named-row-self-action-seam-partial-merged-on-main-qualification-pending) · [Named-row privileged assign and release](proven-methods/INVESTIGATION_LOOP.md#named-row-privileged-participant-assign-and-release-seam-accepted-design) · [Identity and administration](proven-methods/IDENTITY_AND_ADMINISTRATION.md#63-investigation-coordination-capability) · [Investigation Runtime V1](../development/INVESTIGATION_RUNTIME_V1.md) |
| War Room investigation lifecycle | How does an investigation leave the working list without leaving the record, and come back to where it actually was? | **Shipped**: archiving is a confirmed, explained act separate from the ordinary status control; the action-specific lifecycle route locks and reloads the case, status history, and legal hold, compares the parsed preview state, re-evaluates the action, and writes only the server-derived target in the same case/timeline/audit transaction. Changed state returns a versioned conflict with the current lifecycle and no action writes; bounded refusals preserve investigation identity and action. Restore returns to the most recent recorded working status, falling back to `open` and never to `resolved`; legal hold refuses archive and never refuses restore. Archived investigations leave the inventory with the withheld count reported beside the control that reveals them. Deletion does not exist and is answered rather than offered. Software/version/build tags, activity-filter UI, private notes, and `retentionClass` enforcement are named non-claims | [Investigation loop](proven-methods/INVESTIGATION_LOOP.md#14-shipped--partial--planned-matrix) · [Lifecycle gap report v1](WAR_ROOM_INVESTIGATION_LIFECYCLE_GAPS_V1.md) · [Investigation Runtime V1](../development/INVESTIGATION_RUNTIME_V1.md#lifecycle-command-integrity) |
| UI strategy presentation | How can teams try a faster investigation workflow without creating a second authority over data or permissions? | **Shipped**: a pure, fail-closed registry resolves War Room, Investigation First, and Keystone while preserving canonical URLs, record identities, and shared authority. Runtime V1 places investigation behavior behind one browser-safe typed gateway and mounted, race-safe controller boundary, provides an atomic server-derived lifecycle command, and holds remaining War Room direct calls to a non-growing legacy allowlist. **Local integration** adds UI Strategy Governance V1 plus Beacon/Rapid Intake: audited revision-checked instance/role rollout, an internal-identity-keyed personal preference, War Room-only malformed-policy recovery, a correctly split `admin:system_config` console, and an append-first presentation using only public create/upload/contribution/Situation commands. Policy/preference/audit writes are atomic; Beacon append, Situation promotion, and cited-hypothesis promotion remain separate caller actions. Server data/access/lifecycle/storage authority does not move. Trash and raw LDAP-group strategy rules remain planned | [Strategy governance and Beacon](../development/UI_STRATEGY_GOVERNANCE_AND_BEACON.md) · [Investigation First strategy](../development/INVESTIGATION_FIRST_STRATEGY.md) · [Investigation Runtime V1](../development/INVESTIGATION_RUNTIME_V1.md) · [UI-strategy bakeoff v2](UI_STRATEGY_BAKEOFF_CONCEPTS_V2.md) |
| Investigation software impact | How can a triage engineer record which named product, version, build, component, or environment identities are observed, suspected, confirmed, or ruled out without inventing build order? | **Local integration**: investigation-scoped impact records, recording-order lists, case-insensitive identity keys that are not version comparators, visible-case suggestion values, and a Situation panel with accessible combo-boxes; PostgreSQL persistence, portable-archive inclusion, activity-kind projection, investigation tags/facets, and Help copy remain residual | [War Room software impact v1](../benchmarks/WAR_ROOM_SOFTWARE_IMPACT_V1.md) · [War Room next-release review](WAR_ROOM_NEXT_RELEASE.md) |
| Future method documentation    | How should another process be documented and challenged?                               | **Shipped**: maintenance contract, chapter template, structural checks, and export path                                             | [Method chapter template](proven-methods/METHOD_TEMPLATE.md)                       |

## From-scratch staged implementation path

The stages are deliberately ordered by trust dependency. A team can stop after
any stage and still have a coherent product; it should not add model autonomy
before the underlying evidence and permission contracts are testable.

### Stage 0 — freeze truth and authority

1. Define stable source, record, event, and citation identities.
2. Classify time, provenance, and authorship explicitly.
3. Decide which component is trusted to enforce paths, credentials, caps, and
   write permissions.
4. Separate user content, retrieved content, policy, and evaluator-only test
   truth.
5. Write hard bounds and fail-closed behavior before storage or UI code.

Exit test: malformed identities, untrusted instructions, unsupported
capabilities, and over-limit requests fail without broadening access or
fabricating evidence.

### Stage 1 — build deterministic retrieval without an LLM

1. Index allowlisted files and Markdown with bounded chunks.
2. Add durable memory with explicit provenance and redaction.
3. Add read-only database and connector adapters behind host-owned policy.
4. Return structured hits with stable identity, source, quality, and truncation
   state.
5. Make keyword retrieval always usable; treat embeddings as optional ranking.

Exit test: representative questions return inspectable evidence offline, and
every result can be reopened from its identity.

### Stage 2 — add the log evidence plane

1. Stream and redact records before persistence.
2. Parse only time evidence that can be defended; retain order-only fallbacks.
3. Store events in a scan-efficient analytical store.
4. Template repeated messages and embed templates rather than every event.
5. Add bounded filters, facets, search, timeline summaries, and keyset paging.
6. Preserve a bounded redacted original representation for fidelity checks.

Exit test: deterministic fixtures prove counts, shared instants, ambiguity,
gaps, redaction, original representation, and bidirectional navigation.

### Stage 3 — add durable investigation state

1. Save exact payload-free evidence identities.
2. Re-resolve payloads from the authoritative source for preview.
3. Add human-authored observations, inferences, hypotheses, and cited notes.
4. Persist logical view recipes separately from data payloads.
5. Preview without mutation; apply explicitly; restore the prior logical view.
6. Publish revisions atomically with optimistic concurrency.

Exit test: restart, stale evidence, duplicate actions, competing windows, and a
failed publication cannot silently corrupt or widen evidence.

### Stage 4 — add governed model synthesis

1. Classify the turn as ordinary or source-linked.
2. Compute eligible tools from scope, capability, and permission state.
3. Require deterministic grounding for source-linked answers.
4. Package bounded host-returned evidence for a tool-closed synthesis round.
5. Validate cited identities and withhold ungrounded model prose.
6. Make unavailable tools, partial retrieval, timeouts, and cancellation visible.

Exit test: a model cannot turn prose into a tool result, cannot make an
ordinary chat inherit a corpus, and cannot present an answer as grounded before
required evidence succeeds.

### Stage 5 — improve operator leverage

Add ranked finding proposals, approval history, noise policies, time-rule
previews, clock-skew diagnostics, report assembly, and richer visualizations
only after they preserve the prior stages' identity, provenance, bounds, and
human-control invariants.

## Canonical ContextDesk references

These documents remain authoritative for ContextDesk-specific architecture and
feature decisions:

- [Architecture](../ARCHITECTURE.md)
- [Capability claims](../CLAIMS.md)
- [Threat model](../THREAT_MODEL.md)
- [`cd.v1` protocol](../PROTOCOL.md)
- [Log and large-corpus analysis](LOG_ANALYSIS.md)
- [Log Investigation Workspace](LOG_EXPLORER.md)
- [Operational metric tracks](OPERATIONAL_METRIC_TRACKS.md)
- [Memory infrastructure](MEMORY.md)
- [In-app Help Center](HELP_CENTER.md)
- [External module substrate ADR](../adr/0001-external-module-substrate.md)
- [Server-authoritative sync ADR](../adr/0002-server-authoritative-sync.md)
- [Chat permission authority ADR](../adr/0003-chat-bridge-permission-authority.md)
- [Composition preview ADR](../adr/0007-composition-preview-pane.md)

Repository contribution and claim discipline are defined by
[AGENTS.md](../../AGENTS.md), [agent workflow](../AGENT_WORKFLOW.md),
[issue honesty](../ISSUE_HONESTY.md), and
[close proof](../CLOSE_PROOF.md).

## How to add a method

Start from [the method template](proven-methods/METHOD_TEMPLATE.md). A useful
chapter must:

1. name the problem and the trust boundary;
2. show inputs, outputs, stable identities, and bounds;
3. distinguish reusable algorithm from product-specific anchors;
4. enumerate recovery behavior, not only the happy path;
5. include testable invariants and a reimplementation recipe;
6. mark each meaningful capability shipped, partial, local, accepted, or
   planned; and
7. link evidence rather than copying large sections of another design.

## Known handbook residuals

This first version intentionally leaves several chapters for follow-up:

- permission mediation and UI-originated write grants;
- durable memory capture, recall, supersession, and privacy;
- bounded workspace/file indexing and hybrid retrieval;
- connector and database read isolation;
- package/import safety and compatibility evolution;
- provider-specific native acceptance for the phase-aware lifecycle on #649;
- timestamp policy after the remaining #670 work ships;
- the remaining report/proposal workflow after #646/#532 (ranking,
  walkthroughs, report patches, richer section vocabulary, HTML/PDF export);
  the accepted-state report projection, Markdown export, and the
  propose/accept/dismiss queue themselves ship; and
- future chapters and diagrams for the remaining methods as their contracts and
  production evidence become stable enough to document without speculation.

Those gaps do not change the status of the methods documented here. They
are the next candidates for the template, not behavior to imply in advance.

HTML diagnostic evidence (#750): local integration; see [pipeline chapter](proven-methods/LOG_EVIDENCE_PIPELINE.md#passive-html-diagnostic-evidence-750). Qualification pending.

Source severity facet summaries use bounded same-query aggregates and accessible exact-count disclosure; see the Log Evidence Pipeline chapter. Packaged native viewport acceptance remains a separate proof gate.

Find cancellation separates backend acknowledgement from immediate request-local navigation suppression; the Log Evidence Pipeline chapter documents the completion race and truthful locating phase.

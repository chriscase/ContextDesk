# Compare triage runs in the CLI

Use `contextdesk bench-compare` to run two or more candidates against one prepared evidence snapshot. Use `cd-triage-bench report` to inspect stored outcomes and reviews, and `cd-triage-bench agreement` to see which candidates cited the same evidence in the same role. Both readers work offline. [Live command](CLI.md#same-snapshot-comparison-contextdesk-bench-compare) · [Reader definitions](../crates/cd-triage-bench/src/cli.rs#L92-L113)

## Inputs and prerequisites

- **Benchmark library.** Import a case, an evidence snapshot with its content-addressed blobs, and an evaluation task. The task records the question, protocol, and which evidence is visible. The live bridge accepts visible raw log blobs with summaries disabled and no task time constraint. It checks the manifest against the byte limits, verifies the content while copying it, and checks the imported sources before launching any candidate. [Task visibility example](../fixtures/triage-comparison-demo/task.json#L2-L17) · [Live input checks](../crates/cd-triage-bench-live/src/lib.rs#L350-L449)
- **Live candidates.** Supply 2–16 JSON files, each with a policy, unique cancellation ID, strategy name, operator, and creation time. Optional metadata includes version, build, and request bounds. The host resolves exact profile/model choices and credentials. The `bench-compare` concurrency default is two, with a range of one to four. Use per-profile credentials for a mixed credentialed comparison. [Candidate schema and validation](../crates/cd-cli/src/commands/bench_compare.rs#L48-L85) · [Candidate count and concurrency checks](../crates/cd-cli/src/commands/bench_compare.rs#L336-L381) · [Host setup and bounds](CLI.md#same-snapshot-comparison-contextdesk-bench-compare)
- **Offline candidates.** Import existing human, web, or other-product records with `import-run`. Ingest a compatible public-SDK replay with `record-replay`, which rebuilds the bounded task packet and validates the replay against it. Both operate on a local library using files. [Import kinds](../crates/cd-triage-bench/src/cli.rs#L46-L64) · [Replay ingestion](../crates/cd-triage-bench-adapter-cli/src/main.rs#L217-L265)

## How the comparison runs

```mermaid
flowchart TD
    A["Case, snapshot and task"] --> B["Live comparison"]
    A --> C["Import records or validate replays"]
    B --> D["Verify blobs and prepare one corpus"]
    D --> E["Run bounded candidate lanes"]
    E --> F["Validate replays and store outcomes"]
    C --> F
    F --> G["Read report and evidence agreement"]
```

The live bridge shares one prepared corpus across lanes. The runtime validates the request and checks the execution event stream and its bindings when it validates replay. The library keeps run records with their raw output blobs. The live command returns a final comparison, and if infrastructure, deadline, or cancellation stops it early, the failure identifies any runs already persisted. [Shared corpus](../crates/cd-triage-bench-live/src/comparison.rs#L394-L461) · [Runtime validation](../crates/cd-triage-runtime/src/lib.rs#L340-L447) · [Run storage](../crates/cd-triage-bench/src/store.rs#L573-L614) · [Partial outcomes](CLI.md#same-snapshot-comparison-contextdesk-bench-compare)

## Try it with the synthetic checkout fixture

Run these from the repository root with `cd-triage-bench` and `cd-triage-bench-adapter` on your `PATH`. To build them from source, see the [tool build steps](benchmarks/TRIAGE_COMPARISON_DEMO.md#0-build-the-tools). The example uses one 487-byte synthetic log, one question, two prerecorded SDK outcomes, and two imported runs. Live execution is a separate workflow. [Fixture inventory](../fixtures/triage-comparison-demo/README.md#L9-L24) · [Blob identity](../fixtures/triage-comparison-demo/identities.json#L3-L10)

```bash
demo=fixtures/triage-comparison-demo
library=$(mktemp -d)
task=task-162aec8ca84e72ecfc9164d4168d18b6e41367e7c10e9c23aef086bf83bfd007

cd-triage-bench --library "$library" init
cd-triage-bench --library "$library" import-case "$demo/case.json"
cd-triage-bench --library "$library" import-snapshot "$demo/snapshot.json" --blob "$demo/blobs/checkout.log"
cd-triage-bench --library "$library" import-task "$demo/task.json"
cd-triage-bench-adapter --library "$library" record-replay "$task" \
  --replay "$demo/replay/replay-completed.json" --operator demo-operator --created-at 2026-01-15T08:30:00Z
cd-triage-bench-adapter --library "$library" record-replay "$task" \
  --replay "$demo/replay/replay-failed.json" --operator demo-operator --created-at 2026-01-15T08:31:00Z
cd-triage-bench --library "$library" import-run "$demo/recorded/human-run.json"
cd-triage-bench --library "$library" import-run "$demo/recorded/other-product-run.json"
cd-triage-bench --library "$library" report --task "$task" --format markdown
cd-triage-bench --library "$library" agreement --task "$task" --format markdown
```

For a live rehearsal on the same fixture, make local copies of [candidate A](../fixtures/triage-comparison-demo/candidates/candidate-a.json#L2-L16) and [candidate B](../fixtures/triage-comparison-demo/candidates/candidate-b.json#L2-L16). Fill in exact configured profile/model IDs in the copies. Point `candidate_a` and `candidate_b` at those copies and `host_data_dir` at your configured host data directory. The command below makes provider calls when configured. The offline example above supplies the transcript for this guide. [Command arguments](../crates/cd-cli/src/cli.rs#L405-L441) · [Host configuration](CLI.md#same-snapshot-comparison-contextdesk-bench-compare)

```bash
contextdesk --data-dir "$host_data_dir" --json bench-compare \
  --library "$library" --task "$task" \
  --candidate "$candidate_a" --candidate "$candidate_b" --concurrency 1
```

## Read the results

1. **Check the comparison basis.** Check the task, snapshot, and fairness before comparing statuses or reviews. A report can list runs with unknown or extra evidence visibility. The agreement view groups by exact case, task, and snapshot, excludes runs without same-snapshot fairness, and excludes SDK rows when their packet fingerprints diverge. [Report fairness](../crates/cd-triage-bench/src/report.rs#L950-L957) · [Agreement grouping and exclusions](../crates/cd-triage-bench/src/agreement.rs#L462-L603)
2. **Read the evidence anchor and its role.** Agreement reads the full validated SDK claim graph. For live runs it maps host evidence references back to the benchmark snapshot items, then checks task visibility. It groups citations by evidence item and causal role, such as cause, symptom, or observation. Different roles on the same item produce a conflict. Text similarity plays no part. Imported citations use the unknown role, and repeated runs of one exact model count as one model witness. [Anchor and identity rules](../crates/cd-triage-bench/src/agreement.rs#L9-L29) · [Role buckets and exclusions](../crates/cd-triage-bench/src/agreement.rs#L62-L123) · [Host citation mapping](../crates/cd-triage-bench/src/agreement.rs#L791-L939)
3. **Separate execution from judgment.** A failed lane with no validated answer contributes no anchors. A partial answer contributes only validated claims. Read the report's adjudication dimensions and any eligible gold alignment separately from agreement. An unscored run has no numeric adjudication in the library. Agreement supplies neither a quality score nor a winner. [Run contributions](../crates/cd-triage-bench/src/agreement.rs#L62-L70) · [Score visibility and alignment](../crates/cd-triage-bench/src/report.rs#L902-L988)

The offline report and agreement output contain these excerpts, respectively. The source records are the [checked-in checkout fixture](../fixtures/triage-comparison-demo/README.md#L9-L21).

```text
- runs: 4 (scored 0, partial-scored 0, unscored 4, withheld 0, failed 1, partial 0, unscorable 0)

| evidence | role | concurring | sources | models | independent | sole support |
| --- | --- | --- | --- | --- | --- | --- |
| `ev-demo-checkout-log` | observation | 1 | 1 | 1 | no | yes |
```

In the fixture, the completed SDK replay cites the checkout log as an **observation**. The failed SDK replay has no answer. The human and other-product imports are recorded sources, so they add context without adding independent model witnesses. [Completed replay](../fixtures/triage-comparison-demo/replay/replay-completed.json#L91-L110) · [Failed replay](../fixtures/triage-comparison-demo/replay/replay-failed.json#L38-L55) · [Imported-source treatment](../crates/cd-triage-bench/src/agreement.rs#L62-L78)

### Current limits and review decisions

- The CLI takes one task per live invocation, and the live bridge's supported evidence is bounded raw logs. For a repeatable comparison, keep visibility, question, and budgets fixed across runs and vary only the policy or lane you are investigating. [Command inputs](../crates/cd-cli/src/cli.rs#L405-L441) · [Live input checks](../crates/cd-triage-bench-live/src/lib.rs#L350-L382) · [Fairness and bounds](CLI.md#same-snapshot-comparison-contextdesk-bench-compare)
- Keep the live report owner-only. For a War Room handoff, take the JSON payload's `share_safe` rows and label the lanes in the import format. A benchmark `report --privacy share-safe` omits owner-only live rows. `record-replay` persists a run and prints its identity and status, so it supplies no ready-to-paste War Room package. [CLI output privacy](CLI.md#same-snapshot-comparison-contextdesk-bench-compare) · [Replay command output](../crates/cd-triage-bench-adapter-cli/src/main.rs#L302-L324) · [War Room import contract](../collab/contracts/src/bench-artifact.ts#L437-L531)

## How this differs from the War Room

The CLI is file-backed and task-first. The War Room is investigation-first, with server-owned job history and a human review workflow. Its gateway runner invokes `collab-triage-run`, which adapts a case request to the same live comparison implementation. Artifact import starts a review in the War Room without executing the lanes again. [Server bridge](../collab/server/src/modules/triage-runs/runner.ts#L367-L386) · [CLI adapter](../crates/cd-cli/src/commands/collab_triage_run.rs#L297-L354) · [Artifact projection](../collab/contracts/src/bench-artifact.ts#L534-L571)

### Shared comparison matrix

| Aspect | CLI | War Room |
| --- | --- | --- |
| Workflow | Import the benchmark records, run live candidates or ingest existing records, then read the report and agreement. [Commands](../crates/cd-triage-bench/src/cli.rs#L45-L113) | Capture evidence, freeze it on **Analyze**, then launch a job or open a recorded comparison in **Compare**. [Stage wiring](../collab/web/src/Cases.tsx#L2721-L2778) |
| Inputs | One task and snapshot plus live candidate policies or imported runs and replays. [Live arguments](../crates/cd-cli/src/cli.rs#L405-L441) · [Replay binding](../crates/cd-triage-bench-adapter-cli/src/main.rs#L217-L265) | A visible investigation, frozen evidence, a question and selected lanes, or a supported analysis artifact. [Launcher](../collab/web/src/TriageRunPanel.tsx#L883-L941) · [Import](../collab/web/src/TriageRunPanel.tsx#L1163-L1200) |
| Execution | Live provider lanes share one prepared corpus. Offline imports and projections use files. [Live execution](../crates/cd-triage-bench-live/src/comparison.rs#L394-L461) · [Offline commands](../crates/cd-triage-bench/src/cli.rs#L29-L35) | Provider-free synthetic simulation or a server-queued gateway run via the host bridge. Artifact import projects existing lanes. [Modes](../collab/web/src/TriageRunPanel.tsx#L883-L919) · [Bridge](../collab/server/src/modules/triage-runs/runner.ts#L367-L386) |
| Storage | Local benchmark library, run records and content-addressed output blobs. [Store](../crates/cd-triage-bench/src/store.rs#L573-L614) | Investigation-scoped server job records and separate Experiment Lab records. [Job store](../collab/server/src/modules/triage-runs/store.ts#L275-L315) · [Experiment record](../collab/server/src/modules/experiments/service.ts#L503-L535) |
| Result presentation | Terminal report and separate causal-role agreement projection, in structured or Markdown output. [Report and agreement flags](../crates/cd-triage-bench/src/cli.rs#L92-L142) | Lane progress, finished-job overlap, and Experiment Lab views for evidence, traces, and human review. [Run history](../collab/web/src/TriageRunPanel.tsx#L1248-L1318) · [Comparison views](../collab/web/src/ExperimentLab.tsx#L297-L323) |
| Current gaps | Live runs require a configured host and bounded raw logs. Agreement supplies no automatic ranking. [Live input checks](../crates/cd-triage-bench-live/src/lib.rs#L350-L382) · [Agreement limits](../crates/cd-triage-bench/src/agreement.rs#L62-L70) | Synthetic runs establish UI behavior only. Imported share-safe lanes omit raw answers and causal roles, and labels alone cannot prove equivalent execution. [Simulation handoff](../collab/server/src/modules/experiments/service.ts#L618-L654) · [Import fields and agreement](../collab/contracts/src/bench-artifact.ts#L50-L66) · [Imported evidence roles](../collab/contracts/src/bench-artifact.ts#L326-L358) |

For the paired checkout walkthrough and the difference between War Room job overlap and Experiment Lab evidence review, see the [War Room triage comparison guide](war-room/TRIAGE_COMPARISON_WAR_ROOM.md).

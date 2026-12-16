# ContextDesk

**Ask AI about your files, wikis and logs. Follow the answer back to the source.**

[Try the demo](#try-the-demo) · [Install the desktop app](#install) · [Explore the gallery](storybook/implementation/README.md) · [Run the CLI](#cli-and-log-normalization) · [Documentation](#documentation-map)

![ContextDesk Studio Home in dark mode with recent chats and a draft question about GitHub Copilot access](docs/media/gallery/studio-home.png)

ContextDesk is a local-first desktop app for research and troubleshooting. Find your team's setup guide, investigate a slow checkout across services, or keep a reviewed finding in workspace memory for your next shift.

This guide follows the [Studio preview branch](https://github.com/chriscase/ContextDesk/pull/1233). The screenshots show working interfaces with synthetic data. Released builds can differ. [See how the images were made](docs/media/README.md).

## Try the demo

**What changed just before checkout slowed down?** Explore three small files in your browser. You'll need Git and [Node.js 24 LTS](https://nodejs.org/) with npm. You can leave Rust, API keys and your own logs out of this first step.

```sh
git clone --branch integrate/design-studio https://github.com/chriscase/ContextDesk.git
cd ContextDesk/desktop
npm ci
npm run demo
```

Open the local URL printed in the terminal. To take the demo with you, run `npm run demo:static` instead and open `desktop/.demo/ContextDesk.html` in a browser. The single file includes the sample data and artwork.

1. Choose **What changed at 14:04?** Open **releases.log · Line 2** to see the connection pool drop from 40 to 10.
2. Choose **Show latency chart**. Follow **Peak latency** to the recorded 1,860 ms measurement at 14:07 UTC.
3. Compare **Rollback** with **Recovery**. Which line confirms the pool size was restored, and when did latency recover?

![Offline sample showing three matching passages and checkout latency peaking at 14:07 UTC](docs/media/gallery/studio-sample.png)

The reader searches bundled examples by keyword. It has no model or access to your workspace. Reload to start over. If you started the local server, press Ctrl+C in the terminal to stop it.

## Install

Build this branch from source for the Studio features. For a packaged version, check [Releases](https://github.com/chriscase/ContextDesk/releases) for a published installer and its release notes.

### Run from source

Use the [checkout above](#try-the-demo), [stable Rust](https://rustup.rs/) and the [Tauri 2 platform prerequisites](https://v2.tauri.app/start/prerequisites/), including a C++ compiler for DuckDB. From the repository root, run the following. Skip `npm ci` if you just ran it in `desktop`.

```sh
cd desktop
npm ci
npm run tauri:dev
```

On first launch choose **Try sample data** or **Start on this computer**. To use the Home screen pictured above, enable **Settings → Appearance → Show workspace Home in new chats** and open **New chat**.

[First run](docs/help/getting-started/first-run.md) · [Build a desktop package](docs/PACKAGING.md) · [Developer setup](docs/DEV.md)

### Connect your own sources

| Start with a question | Where to look |
| --- | --- |
| Where does my team request Copilot access? | [Index a workspace folder](docs/help/workspace-indexing/workspace-indexing.md) or [connect Confluence](docs/help/connectors/connectors-and-confluence.md). Scope the search to the relevant material and check the cited page. |
| Is the delay visible in both services? | [Open Log Explorer](docs/help/log-analysis/log-explorer.md). Load log files or a ZIP, line up sources side by side, then merge the timeline and compare trace IDs. |
| What did we learn last time? | Search chat history. In Studio, review a completed answer, edit the useful part and explicitly save it to workspace memory. |

Desktop tools also support read-only SQLite and PostgreSQL queries, approved HTTP GET requests and configured MCP tools. Review [permission tiers](docs/help/permissions/permission-tiers.md) before enabling a tool. For Confluence, an empty space allowlist can include every space the account can see.

## Configure a provider

Local search and log inspection work without a model. For AI assistance, [set up a provider](docs/help/providers/provider-setup.md) such as local Ollama, an OpenAI-compatible endpoint or Anthropic Messages. For investigations that need tool calls, choose a model that supports them. You can also opt in to reuse an existing Grok Build session on this computer.

**Local storage and remote inference are separate choices.** A remote model can receive excerpts from your sources. Review the [security boundaries](docs/help/security/security-boundaries.md) before using private data.

## From two log lines to a team decision

Use Log Explorer to check your own observations. When the team needs a shared investigation, War Room lets you freeze evidence, compare findings against the same snapshot and record who decided what to do next. The examples below show separate investigations.

| Log Explorer · desktop | War Room · web |
| --- | --- |
| ![Log Explorer comparing two errors with the same trace ID, 377 ms apart](docs/media/gallery/studio-logs.png) | ![War Room Studio case timeline with synthetic evidence for team review](docs/media/gallery/studio-war-room.png) |
| The payments error and gateway timeout share a trace ID. The clocks may differ, so 377 ms of apparent separation alone cannot establish cause. | The chart counts case activity, including decisions and reviews. It shows what the team did during triage. |

[War Room](docs/war-room/README.md) is a separately deployed collaboration app. To try a disposable local case, start from the repository root.

```sh
cd collab
npm ci
npm run demo
```

Sign in with **demo** / **demo** at the printed loopback URL. In the account menu, choose **Interface theme → Studio**. Open the checkout investigation and select **Situation** for the pictured view. You can also [build a read-only snapshot](collab/README.md#synthetic-demo) with `npm run demo:static` from `collab`.

[War Room walkthrough](docs/war-room/END_TO_END.md) · [Team deployment guide](docs/war-room/OPERATOR_GUIDE.md)

**Hand off a follow-up.** In Studio, use **Decide → Case export tools → Write a summary**. Review the text before taking the unsigned JSON into [GrokPtah's agent builder](https://github.com/chriscase/GrokPtah/blob/integrate/design-studio/README.md). It opens as a disabled proposal. Transferring the summary grants no permission and starts no job.

To collect logs and metrics from an application, see [incident evidence bundles](docs/help/log-analysis/incident-evidence-bundle.md) (`contextdesk.incident_evidence.v1`). You can validate the directory or ZIP offline. Importing the bundle in the app is still planned.

## CLI and log normalization

The CLI shipped with this source tree supports offline import, search and log normalization. From the repository root, use a separate data directory to explore a public fixture.

```sh
cargo run --locked -p cd-cli -- --data-dir ./cd-demo-data import ./fixtures/cli-release-demo
cargo run --locked -p cd-cli -- --data-dir ./cd-demo-data explore timeout
```

Look for the request ID `req-demo-1`. For automation, add the global `--json` option before the command. Use [normalize](docs/NORMALIZATION.md) to turn raw logs into JSONL, a manifest and a report.

[CLI reference](docs/CLI.md) · [Offline runbook](docs/DEMO_RUNBOOK.md) · [Normalized events v1](docs/specs/NORMALIZED_LOG_EVENTS_V1.md) · [Language integration](docs/LANGUAGE_INTEGRATION.md) · [CLI packaging](docs/CLI_PACKAGING.md) · [Client protocol](docs/CLI_CLIENT_PROTOCOL.md)

## Documentation map

| I want to… | Start here |
| --- | --- |
| Explore more logs | [Demo datasets](docs/help/log-analysis/demo-datasets.md) · [Assess logging quality](docs/help/log-analysis/logging-quality-assessment.md) |
| Use a browser or phone | The [single-operator web client](web/README.md) includes a read-only phone view at `/companion/`. The [native mobile prototype](mobile/README.md) runs on offline samples. |
| Host my data | [Headless server](docs/DEV.md#cd-server-headless) · [Web setup](web/SETUP.md). Server roles, memory and sync APIs require configuration. Automatic sync across all clients is still planned. |
| Explore the redesign | [Storybook](storybook/README.md) · [Implementation status](storybook/implementation/STATUS.md) · [Design handoff](storybook/HANDOFF.md) |
| Build or contribute | [Architecture](docs/ARCHITECTURE.md) · [Verified capabilities](docs/CLAIMS.md) · [Contributing](CONTRIBUTING.md) · [Agent guide](AGENTS.md) |

## Security

Report vulnerabilities privately using the [security policy](SECURITY.md). Keep credentials, private logs and unredacted exports out of public issues.

## License

[Apache License 2.0](LICENSE)

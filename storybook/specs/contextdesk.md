# ContextDesk screen specifications

Open the [Storybook](../README.md) with a section name as its URL fragment, such as `#logs`. Select a thumbnail to inspect the reference image. [Routes](../src/main.tsx) and the [screen registry](../src/stories.ts) describe the live mockups. The tour strip and gallery links belong to the review tools. The examples run on fictional data and their edits reset on reload.

Each section describes the layout and interaction in the prototype. **Production** identifies the contract to implement or verify. The story numbers point to [shared foundations](../plan/01-foundations.md), [desktop, CLI and War Room](../plan/02-contextdesk.md) and [Spaces](../plan/03-spaces.md). They describe proposed work, including new hosted services.

**Shared frame** · Follow [Shell.tsx](../src/Shell.tsx) and [shell.css](../src/styles/shell.css) except where a standalone layout is specified. Use a 62px header, a 222px sidebar and an independently scrolling main region. Default to a 68px icon rail at 760–1119px and a 244px drawer at 759px or less. Keep keyboard search with Ctrl/⌘ K, Escape dismissal and visible focus. Reset the main scroll position on navigation. Width thresholds below are inclusive viewport maxima unless marked as container widths.

**Common controls** · Use [tokens.css](../src/styles/tokens.css) and [ui.tsx](../src/ui.tsx) for both themes, Inter text, JetBrains Mono values, 14px panel radii and dialogs capped at 492px wide and 88dvh high. The default screen width caps at 1440px with `clamp(18px, 3vw, 48px)` padding. [Composer.tsx](../src/Composer.tsx) and [composer.css](../src/styles/composer.css) share model, source and skill choices across Home and Ask. [Workspace state](../src/workspace.ts) and [evidence fixtures](../src/knowledge.ts) model the transitions. Resolve real data and permissions through the active host before display or action.

## home

**Home** · [Home.tsx](../src/Home.tsx) · [home.css](../src/styles/home.css) · E2-01

[![Home with mountain landscape, composer, recent work, sources and activity](../src/previews/home.webp)](../src/previews/home.webp)

- **Layout** Center the 1260px workspace over the [landscape canvas](../src/Landscape.tsx). Scale the landscape height from 280 to 396px. Put a composer with a 56–150px text area above three recent cards. Sources and Activity use 1.13fr and 1fr, equal at 1040px and stacked at 850px. At 700px stack recent cards and reduce the landscape to 200px.
- **Interaction** Select sources, a model and optional context. Enter starts [Ask](#ask) with the trimmed question. Shift+Enter adds a line and IME composition defers submission. Quick actions open [Search](#research), [Import](#import) and [#agents](grokptah.md#agents). Recent work reopens INC-248, the Copilot thread or the Atlas run. View all expands each history.
- **Production** Render cached readiness, activity and pending decisions without contacting a model. Resolve recents by scoped ID, handle an empty workspace and keep new questions separate from resumed threads. The attachment chip only simulates a file selection.

## ask

**Ask** · [Ask.tsx](../src/Ask.tsx) · [ask.css](../src/styles/ask.css) · E2-05 · E2-06

[![Copilot access answer with numbered citations and source preview](../src/previews/ask.webp)](../src/previews/ask.webp)

- **Layout** Center a 744px transcript in a conversation column up to 930px wide. The evidence rail uses `clamp(300px, 26vw, 390px)`. At 989px present the chosen citation in a dialog. Keep the follow-up composer below the answer.
- **Interaction** Open earlier questions, [History](#archive) or the retrieval trail. Select a numbered citation to see its exact excerpt, path and update. In the Copilot answer, follow the request and SSO steps to their two wiki pages. Enable an excluded source before Retry. Save to memory opens an editable draft with Engineering or Personal scope. Add to review opens [Memory](#memory).
- **Production** Snapshot model, selected source IDs and cited revisions per turn. Changes in the composer affect the next turn. Distinguish no evidence, denied access, unavailable content and an interrupted answer. Replace the topic matcher with scoped retrieval. Retain citations by ID and recheck access before reopening.

## archive

**History** · [Archive.tsx](../src/Archive.tsx) · [archive.css](../src/styles/archive.css) · E2-08

[![Session history with selected chat, linked sources and follow-ups](../src/previews/archive.webp)](../src/previews/archive.webp)

- **Layout** Place a 0.9fr session list beside a sticky 1.12fr detail panel. At a 770px container stack the panels and limit the list to 35dvh. Keep task controls with the selected session.
- **Interaction** Switch Chats, Archived and Trash. Match titles, questions, source names and follow-ups. Pin, rename, archive, restore or confirm permanent removal. Toggle or clear completed tasks and undo the clear. Open a chat in [Ask](#ask) or inspect its sources. Exclude trashed sessions from open tasks.
- **Production** The demo replays one question. Restore a real session by ID with ordered turns, follow-ups, skill version and current access checks. Store transitions durably. Keep recoverable trash separate from permanent deletion and handle stale task edits.

## research

**Search** · [Ask.tsx](../src/Ask.tsx) · [ask.css](../src/styles/ask.css) · E2-05

[![Knowledge search results beside the selected passage](../src/previews/research.webp)](../src/previews/research.webp)

- **Layout** Use a full-width query and source selector above two equal columns. Show result count and selectable rows opposite the dated excerpt. At 879px cap the result list at 42dvh and stack the preview below it.
- **Interaction** Filter by title, text, source, path or sample question. Reset selection on filter changes. On narrow screens scroll the selected preview into view. Reset filters recovers an empty result. Open [Sources](#sources) to manage connections or start [Ask](#ask) with the question for that passage.
- **Production** Apply authorization and selected scopes before ranking and counting. Discard late results for older queries. Preserve the exact document revision and passage locator when starting a chat. The fixture only seeds a question, so the production request must explicitly carry that reference.

## memory

**Memory** · [Library.tsx](../src/Library.tsx) · [library.css](../src/styles/library.css) · E2-07

[![Memory library with review queue, saved facts and source details](../src/previews/memory.webp)](../src/previews/memory.webp)

- **Layout** Use a 1230px library with Saved and Review counts above a 1fr searchable list and 1.35fr detail panel. At 900px stack them and limit the list to 46dvh. Show scope, origin and storage beside the fact.
- **Interaction** Default to Review when proposals exist. Edit or confirm discard there. Accept memory moves the item to Saved and selects it. Recall in chat opens [Ask](#ask). New memory saves a manually entered fact directly. Require title and content. Confirm retraction and offer undo.
- **Production** Bind each record to an ID, revision, origin, scope and review status. Exclude pending and retracted items from recall and indexing. Recheck scope on edits and propagate retractions to derived indexes. Manual notes and model proposals need distinct audit records.

## skills

**Skills** · [Library.tsx](../src/Library.tsx) · [library.css](../src/styles/library.css) · E2-08

[![Playbook selector and skill instructions for the conversation](../src/previews/skills.webp)](../src/previews/skills.webp)

- **Layout** Reuse the 1230px library split of 1fr and 1.35fr. Three cards show icons, summaries and an independent pin marker. At 900px show the cards in a scrollable 46dvh region above the selected playbook.
- **Interaction** Inspect Incident triage, Developer onboarding or Decision brief. Selecting a card previews the steps. Pin or unpin explicitly. New chat with skill clears the thread and opens [Ask](#ask) with that playbook. Permissions opens [Access](#access).
- **Production** Persist the skill ID and version on the conversation. Show a missing or changed skill before resuming. Keep tool and source grants independent of the playbook. Never treat an instruction in a skill as authorization.

## personal

**Personal workspace** · [Personal.tsx](../src/Personal.tsx) · [personal.css](../src/styles/personal.css) · E2-09

[![Private travel planner with train schedule and personal documents](../src/previews/personal.webp)](../src/previews/personal.webp)

- **Layout** Use a standalone 1140px workspace with a warm illustrated landscape, a 1.8fr Weekend away conversation and a 1fr source list. Stack at 820px. Keep the workspace switch and theme controls reachable.
- **Interaction** Ask about the train, packing or tickets. Open numbered sources to inspect the reservation, preferences and packing list. Toggling the 20-minute buffer changes departure from 07:55 to 08:15 for an 08:40 train with a 25-minute journey. Confirm the sample ticket reminder for Thursday at 7 PM separately. Return to Engineering via [Home](#home).
- **Production** Keep device-only travel data, history and preferences separate from the hosted Personal space on studio-01. Handle unrelated prompts without inventing details. Only show a scheduled reminder after the user confirms the local time and the scheduler acknowledges it.

## welcome

**First run** · [FirstRun.tsx](../src/FirstRun.tsx) · [first-run.css](../src/styles/first-run.css) · E1-06 · E2-01 · E2-03

[![First-run wizard with workspace folder selection](../src/previews/welcome.webp)](../src/previews/welcome.webp)

- **Layout** Center a 1060px setup panel. Use a 0.7fr illustrated progress rail with a 265px minimum and a 1fr form. Stack at a 730px container and compact the selection rows at 420px.
- **Interaction** Choose at least one folder, then Ollama, OpenAI-compatible, Anthropic or Grok Build. Gate Grok Build on session opt-in. Preflight checks workspace, provider, memory, Confluence and MCP. Ready and Partial allow [Home](#home) with the unavailable wiki flagged. Blocked offers Retry or Back to change provider.
- **Production** Validate readable roots and actual provider capabilities before saving configuration. Keep credentials in host secure storage. Preserve selections when retrying and identify optional failures separately from blockers. The scenario selector is a test control.

## sources

**Sources** · [Connections.tsx](../src/Connections.tsx) · [connections.css](../src/styles/connections.css) · E2-02

[![Connection inventory and read activity for the selected connection](../src/previews/sources.webp)](../src/previews/sources.webp)

- **Layout** Place a 1.65fr inventory beside a 1fr inspector at least 310px wide. Show name, read trend and status in each row with the 24-hour chart in detail. Hide row trends at a 900px container and stack at 695px.
- **Interaction** Filter the six initial connections by type, name or scope. Select one to inspect read scope, test it, pause or resume. Pausing disables testing and preserves earlier citations. For Confluence choose an allowed space, preview the page and save or update a local copy. Logs open [Explorer](#logs). Add source opens [Connect](#connect).
- **Production** Read connection state from the same registry used by Ask. Propagate a pause to new reads and queued jobs. Store harvest provenance including space, page and revision. Keep local capture separate from remote publishing. Distinguish zero reads from unavailable telemetry.

## connect

**Add source** · [Connections.tsx](../src/Connections.tsx) · [connections.css](../src/styles/connections.css) · E2-02

[![Source type cards for selecting a new connection](../src/previews/connect.webp)](../src/previews/connect.webp)

- **Layout** Center a 1060px picker. Use four preset columns, reduced to two at a 900px container. Show the connection and scope review side by side, then stack the split at 695px.
- **Interaction** Select a preset or route log files to [Import](#import). Choose at least one allowed target. Review the sample read test and selected targets. Back permits corrections. Add or Update returns to [Sources](#sources) with the revised connection.
- **Production** The mock matches by name. Use stable connection IDs and host-held credential references. Test only requested targets. Enforce allowed paths, read-only database queries, HTTP destinations and MCP permissions in the connector. Invalidate a successful test if the configuration changes.

## models

**Models** · [Connections.tsx](../src/Connections.tsx) · [connections.css](../src/styles/connections.css) · E2-03

[![Provider list and triage capability checks](../src/previews/models.webp)](../src/previews/models.webp)

- **Layout** Arrange provider cards and capability detail in 1fr and 1.45fr columns. Reduce the detail side to 1.25fr at a 900px container and stack at 695px. Separate the ChatGPT plan study from provider qualification.
- **Interaction** Inspect data destination and credentials. Test generation, native tools, tool-result follow-up and structured output. Require all four before selecting the triage model. The gateway fixture fails the last check. Grok Build requires opt-in. The plan study simulates consent, active use, limits and disconnect.
- **Production** Key qualification by host, provider, model and configuration revision. Invalidate stale tests. Explain unavailable capabilities and never silently switch providers. Implement only documented, eligible authorization flows. A plan or session label alone gives no API entitlement. The mock performs no sign-in.

## access

**Permissions** · [Connections.tsx](../src/Connections.tsx) · [connections.css](../src/styles/connections.css) · E2-04

[![Host permission policy and pending Confluence publication](../src/previews/access.webp)](../src/previews/access.webp)

- **Layout** Use Permissions, Audit history and Backup tabs. Place host policy beside the pending request in equal columns. At a 695px container stack the panels and reduce the four-column audit rows to two columns.
- **Interaction** Inspect the target Confluence page and proposed INC-248 content. Deny directly or type exactly `WRITE` to approve once. Changing tabs clears the phrase. Inspect audit history. Preview the 216-file, 6.8 MB workspace export, then cancel or simulate completion.
- **Production** Bind consent to the actor, host, operation, destination, content digest and expiry. Consume the grant once and report the executor outcome separately. Recompute the export manifest and exclude credentials. No external write or file export occurs in the prototype.

## setup

**Get started** · [Setup.tsx](../src/Setup.tsx) · [setup.css](../src/styles/setup.css) · E3-01

[![Product selector and local, hosted and sample setup paths](../src/previews/setup.webp)](../src/previews/setup.webp)

- **Layout** Use the standalone setup frame with an 80px minimum header and a 1050px body. Place the orbit illustration opposite four choices in 1fr and 1.06fr columns. At 820px stack in a 550px body and shrink the illustration.
- **Interaction** Switch products before choosing a path. ContextDesk routes local setup to [First run](#welcome), existing access to [Join](#join), self-hosting to [Server setup](#server) and the sample to [Logs](#logs). GrokPtah routes to [#command](grokptah.md#command), [#service](grokptah.md#service) or [#run](grokptah.md#run).
- **Production** Resolve available paths from installed clients and host capabilities. Keep the sample isolated from real workspaces. Preserve product choice when returning from a flow. Entering setup must leave existing configuration intact.

## server

**Server setup** · [Setup.tsx](../src/Setup.tsx) · [setup.css](../src/styles/setup.css) · E3-02 · E3-03 · E3-04

[![Deployment wizard with private and organization host choices](../src/previews/server.webp)](../src/previews/server.webp)

- **Layout** Use a standalone 900px wizard with a 30% progress rail at least 218px wide. At 820px move progress above the form. At 520px wrap readiness rows into two columns. Keep host identity visible through all five steps.
- **Interaction** Choose private studio-01 or organization work-01 and container or native delivery. Review database, evidence store and sign-in. Organization defaults to PostgreSQL and LDAP over TLS. Simulate migration, storage or sign-in failure and recheck. Only a ready host can issue or revoke an invitation, continue to [Join](#join) or open [Devices](#sync).
- **Production** Separate per-space memory from War Room storage. Store secret references on the host. Bind installation to a reviewed plan, run migrations idempotently and gate invite creation on live readiness. Retry must rerun the affected checks. The mock changes local state only.

## join

**Join a host** · [Setup.tsx](../src/Setup.tsx) · [setup.css](../src/styles/setup.css) · E3-06

[![Join flow with host and client selection](../src/previews/join.webp)](../src/previews/join.webp)

- **Layout** Reuse the standalone 900px wizard with a minimum 218px step rail for Server, Sign-in, Device approval and Access. At 820px show step numbers and the active label above the form. At 520px keep the server, role and client readable on wrapped lines.
- **Interaction** Choose invitation or existing host, then Desktop or Browser. Block expired, revoked or used invitations. Review account and scope. Match the sample phrase “Orbit · Fern · 29” in the trusted view. Approve or decline. Approval opens [Spaces](#spaces) for desktop or [Web](#web) for browser. Revocation requires confirmation.
- **Production** Authenticate membership independently. Generate a fresh expiring challenge bound to client and host and require a separate trusted approver. Consume invitations atomically. Store a desktop key in the OS keychain or issue a browser session. Never ship the preview’s role switch as a trust check.

## spaces

**Spaces** · [Spaces.tsx](../src/Spaces.tsx) · [spaces.css](../src/styles/spaces.css) · E3-07

[![Four spaces with active role and connected hosts](../src/previews/spaces.webp)](../src/previews/spaces.webp)

- **Layout** Use a 1370px screen with five navigation links, illustrated space cards, selected-space actions and two management panels. At a 940px container switch four cards to two. At 720px stack management panels. At 490px retain two cards per row and hide secondary text.
- **Interaction** Select a card to update the active host, role and destination. Open Engineering in [Home](#home), Company or hosted Personal in [Search spaces](#scope), and Local lab in [Personal workspace](#personal). Surface device, conflict and policy status. Join and setup remain separate actions.
- **Production** Bind state to immutable host, account and space IDs. Cancel obsolete reads and clear previous results, draft context and cached permissions on switch. The prototype only links a few sample spaces. Real newly created spaces need their own empty state and access check.

## scope

**Search spaces** · [Spaces.tsx](../src/Spaces.tsx) · [spaces.css](../src/styles/spaces.css) · E3-08

[![Authorized space selection and cited sample answer](../src/previews/scope.webp)](../src/previews/scope.webp)

- **Layout** In the 1370px Spaces frame, give location, checkboxes and model a 1fr column at least 300px wide. Place the question, selected badges and answer in 1.65fr. Stack at a 720px container.
- **Interaction** Choose work-01 to combine Engineering and Company or switch to studio-01 or this device for a single isolated space. A location change resets the model and selection. Any filter change clears the previous answer. Disable search with no selection. Search, inspect citations and clear the result.
- **Production** Bind the request to one host, the approved model and the selected space IDs. Check each source before retrieval and again on citation open. Label passages by space. Prevent cross-host fallback and suppress unauthorized names, counts and excerpts.

## members

**Space settings** · [Spaces.tsx](../src/Spaces.tsx) · [spaces.css](../src/styles/spaces.css) · E3-05 · E3-11

[![Engineering membership and shared history policies](../src/previews/members.webp)](../src/previews/members.webp)

- **Layout** Place an account preview and receipt above equal membership and policy panels. At a 940px container let policy fields fill the row. At 720px stack the panels and wrap role controls.
- **Interaction** Use the owner preview to create a uniquely named space, invite or withdraw, change another member’s role and review changes to visibility, invitation policy, retention and agent access. Switch profile to inspect read-only controls. Pending invitations appear separately from active members.
- **Production** Enforce owner and role rules on the server. Protect the last owner and require acceptance before membership. Check policy revision on save. Limit agent access to approved runbooks when permitted. Private history and credentials stay outside shared policy. The profile switch is a demonstration only.

## sync

**Sync & devices** · [Spaces.tsx](../src/Spaces.tsx) · [spaces.css](../src/styles/spaces.css) · E3-09 · E3-10 · E3-14

[![Host selection, paired devices, offline cache and sync status](../src/previews/sync.webp)](../src/previews/sync.webp)

- **Layout** Show work-01 and studio-01 host selectors above equal device and cache/conflict panels. At a 720px container stack the panels. Keep the two compact host buttons side by side at 490px.
- **Interaction** Switch hosts to inspect paired devices and per-host cache. Go offline to see remaining read access and disabled server actions. Reconnect to compare the Checkout handoff versions. Keep both, keep the server version or propose a revision. Block clearing an affected cache until resolution. Confirm cache changes and device revocation.
- **Production** Encrypt approved notes per host with device-bound keys and enforce the lease, up to 24 hours in the sample. Exclude logs and secrets. Revalidate membership and base revision when replaying changes. Preserve originals. Revocation stops future requests while offline copies can remain readable until expiry.

## web

**Browser workspace** · [Spaces.tsx](../src/Spaces.tsx) · [spaces.css](../src/styles/spaces.css) · E3-12 · E3-13

[![Hosted workspace with Ask, Sources, Activity and session details](../src/previews/web.webp)](../src/previews/web.webp)

- **Layout** Within the Spaces shell, the browser illustration frames its own host address and product header. Use a 1.85fr work area and 1fr host panel at least 280px wide. Reduce the gap from 32px to 18px at a 940px container. Stack at 720px.
- **Interaction** Switch work spaces to reset the question, tab and paired selection. Ask offers two sample questions and optional same-host context on the first. Inspect Sources and Activity. Engineering links to [War Room](#war). Manage devices opens [Sync](#sync). Sign-out, offline and device-only states offer reconnect or [Join](#join).
- **Production** The address bar is review framing. Serve the actual workspace through a live authenticated host session with server-permitted features. Clear results on sign-out and session loss. Keep device keys, local folders and offline copies inaccessible to browser requests.

## import

**Import logs** · [Incident.tsx](../src/Incident.tsx) · [incident.css](../src/styles/incident.css) · E2-10

[![Checkout archive manifest and local import plan](../src/previews/import.webp)](../src/previews/import.webp)

- **Layout** Use a 1.65fr archive manifest beside a 1fr plan at least 305px wide. Stack at an 820px container. Keep included and skipped files separate and expand the first sample by default.
- **Interaction** Inspect `checkout.zip`, containing `gateway.jsonl` at 3.1 MB and `payments.log` at 2.1 MB. Show JSON and logfmt samples in UTC. Explain why README.md is skipped. Import 2 files replaces the plan with 28,128 events and 184 templates and links to [Explorer](#logs) or [Quality](#quality). Cancel returns to Explorer.
- **Production** Generate a bounded, redacted manifest locally. Validate archive members, sizes, timestamp interpretation and file digests again before indexing. Expose progress, cancellation and partial failures. Link only to the corpus revision that actually committed.

## logs

**Log Explorer** · [Incident.tsx](../src/Incident.tsx) · [incident.css](../src/styles/incident.css) · E2-11

[![Event volume and UTC-aligned gateway and payments logs](../src/previews/logs.webp)](../src/previews/logs.webp)

- **Layout** Plot two series in a 100–168px chart covering 14:20–14:40 UTC in 120 ten-second buckets. Align rows in a 125px timestamp column and equal service lanes. Condense labels at a 960px container. At 725px force a single stream with 106px timestamps.
- **Interaction** Hover previews counts. Click, drag or use arrow keys to commit a time. Filter the sample by text or severity, isolate trace `8fa21d`, merge lanes and open event details. The payments pool reached 40/40 at 14:32:02.104, then the gateway returned 504 at 14:32:02.481. Open the cited [Ask](#ask) question, [Map](#map) or [War Room](#war).
- **Production** Use real bucket totals and paged records sharing a corpus revision and UTC basis. Retain original timestamps, precision and clock uncertainty. Preserve duplicate timestamps with stable event IDs. Deep links must resolve the exact event. Treat 377 ms as a measured interval, with causation unproven.

## map

**Evidence map** · [EvidenceMap.tsx](../src/EvidenceMap.tsx) · [map.css](../src/styles/map.css) · E2-12

[![Trace and timing relationships with selected evidence details](../src/previews/map.webp)](../src/previews/map.webp)

- **Layout** Use a 2.15fr graph at least 432px tall and a 1fr inspector at least 290px wide. Stack at 940px. At 500px use 44% node widths and a 100px central trace. Pair line styles with a text legend.
- **Interaction** Select nodes to update the relationship, path and excerpt. Shared trace hides the timing-only release and retry aggregate. Payments and gateway nodes open [Logs](#logs) on event 16954 or 16967. Release v2.18.4 and 7 retries in 42 attempts open distinct [Ask](#ask) questions. The header also links to the room.
- **Production** Derive edges from explicit trace matches or a documented time window. Store the matching rule and source revision with each edge. Never infer that deployment caused the timeout or that a window aggregate belongs to a single trace. Reset hidden selections when filtering.

## quality

**Log quality** · [Incident.tsx](../src/Incident.tsx) · [incident.css](../src/styles/incident.css) · E2-10

[![Log quality score, six dimensions and engineering hints](../src/previews/quality.webp)](../src/previews/quality.webp)

- **Layout** Lead with a circular score, plain-language summary and assessment version. Use a 1.65fr dimension panel and a 1fr hint panel at least 305px wide. At an 820px container stack the summary and panels.
- **Interaction** The sample scores 81/100 across time, selection, structure, level, noise and trace coverage. Expand each hint to inspect 3,376 parsed trace IDs or 9,001 successful health checks. Link to [Explorer](#logs) for individual records and [Console](#console) for the report workflow.
- **Production** Read versioned scores, denominators, findings and coverage from the same corpus assessment as the CLI. Show unknown or partial results explicitly. Distinguish unparsed IDs from absent IDs. Frequent probes alone cannot establish noise or justify dropping events.

## console

**Console** · [Console.tsx](../src/Console.tsx) · [console.css](../src/styles/console.css) · E2-13

[![CLI command preview with active corpus and command examples](../src/previews/console.webp)](../src/previews/console.webp)

- **Layout** Place a terminal at least 610px high beside a 280–320px corpus and command sidebar. At 965px stack with a 610px terminal. At 580px reduce its height to 580px. Keep command output independently scrollable.
- **Interaction** Select or type a supported context, explore, exception-episodes or corpus example. Switch Text and JSON and copy the command. Unsupported input shows an error. In the text context result, open `log_event:16954` or `log_event:16967` to land in [Explorer](#logs) with the event dialog selected.
- **Production** The preview only matches example strings. Generate arguments from typed requests and verified corpus IDs. Never forward arbitrary input to a shell. Preserve schema version, uncertainty, partial flags and distinct template and event IDs. Compare both renderings against real CLI output.

## team

**Investigations** · [Team.tsx](../src/Team.tsx) · [team.css](../src/styles/team.css) · E2-14

[![War Room investigation queue and recent activity](../src/previews/team.webp)](../src/previews/team.webp)

- **Layout** Place four tabs above an investigation list and a 286–370px activity panel. At an 800px container stack the panels. At 600px arrange tabs two by two and hide sparklines while retaining case and lead.
- **Interaction** Search IDs, names, entities, owners or stages. Filter All visible, Mine or Unassigned. Entities and Attribution regroup cases. INC-248 opens [War Room](#war). Other cases show details. Create a Situation with a title of up to 60 characters, entity and question of up to 240. People & access previews directory group role changes.
- **Production** Scope cases, feed items and counts to the signed-in user. Allocate IDs on the server. Check administrator rights and review all affected users before updating group mappings. Directory membership remains unchanged. The prototype only implements one full room.

## war

**War Room** · [Incident.tsx](../src/Incident.tsx) · [incident.css](../src/styles/incident.css) · E2-14

[![INC-248 situation, frozen evidence timeline and team discussion](../src/previews/war.webp)](../src/previews/war.webp)

- **Layout** Lead with INC-248, SEV 2, lead, stage and a situation panel with a volume sparkline. Put Timeline or Evidence in 1.65fr beside a 1fr discussion at least 305px wide. At an 820px container hide the sparkline and stack the panels.
- **Interaction** Switch between UTC timeline and Files views of the same three items. Open the 14:29 release record and both 14:32 log excerpts. Log references jump to [Explorer](#logs). Post a nonblank note and keep it through navigation. Snapshot 04 freezes three items at 14:47 UTC. Compare findings opens [Review](#review). All investigations returns to [Team](#team).
- **Production** Review and redact local evidence before any upload. Store immutable snapshot item IDs and digests. Recheck room access on reads and posts, use server authorship and timestamps, reconcile duplicate or delayed updates and keep discussion separate from frozen evidence.

## review

**Compare & decide** · [Incident.tsx](../src/Incident.tsx) · [incident.css](../src/styles/incident.css) · E2-15

[![Independent findings and the human decision form for Snapshot 04](../src/previews/review.webp)](../src/previews/review.webp)

- **Layout** Show the Snapshot 04 match strip, equal comparison lanes and a common-ground callout. Put action and owner in 1.65fr and 1fr columns with a 305px minimum on the second, then a full-width rationale. Stack both grids at an 820px container.
- **Interaction** Inspect source buttons for Qwen 3 Timeline and GPT-OSS Skeptic. Choose a regression test or pre-release metrics. Changing the action suggests a rationale. Select an owner and record a nonblank rationale. Revise the recorded decision or, for the test choice, preview the GrokPtah handoff in [#build](grokptah.md#build).
- **Production** Verify snapshot digest equality before claiming a match. Identify model, attempt and citation IDs per lane. Surface failed or incomplete attempts. Preserve disagreement and baseline gaps. Append attributed decision revisions. Transfer a reviewed, scoped proposal only. Execution requires separate approval.

## foundations

**Design language** · [Foundations.tsx](../src/Foundations.tsx) · [foundations.css](../src/styles/foundations.css) · E1-01 · E1-02 · E1-05

[![Product marks, color swatches and interactive contrast check](../src/previews/foundations.webp)](../src/previews/foundations.webp)

- **Layout** Use a standalone 1256px design reference. Place two product identity cards above four-column swatches and a contrast checker in 1.85fr and 1fr columns, the latter at least 288px wide. Stack the checker at 870px. At 690px stack the identities and use two swatch columns.
- **Interaction** Resize marks from 16 to 96px in 4px steps. Open [Home](#home) or [#command](grokptah.md#command) from the cards. Change theme, palette, text and surface to recompute contrast. Show AA and AAA thresholds of 4.5 and 7. Review a one-time read for run 184, cancel or allow, then reset. Chapter links open their first screen.
- **Production** Read [brand configuration](../src/brand.ts) and use the [GrokPtah mark](../src/PtahMark.tsx) with shared semantic tokens. Keep the permission exercise isolated. Test keyboard focus return, screen-reader announcements, zoom and contrast on real product states as well as isolated token pairs.

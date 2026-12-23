# ContextDesk mobile app scope and connection plan

**M1 · Storybook design only · Server baseline `d6699506` on main**

This plan covers a full ContextDesk client for people away from their desk. A member can find a passage in Engineering, ask a question, check the evidence, review memory and follow activity. An eligible person can answer a specific request once. Setup, indexing, connector secrets and broad administration stay with the desktop or server. GrokPtah runs, commands and delegation stay in the [existing companion](../../specs/mobile.md).

**Use a separate grant for each phone and server.** Until servers can issue and revoke those grants, offer the existing private browser layout for keyword search. A compatible host alone grants no access.

[Today](#1-today) · [Capability matrix](#2-capability-matrix) · [Connection and sign-in](#3-connection-and-sign-in) · [Companion](#4-relation-to-the-existing-companion) · [Server prerequisites](#5-server-prerequisites) · [Decisions](#6-open-questions-for-chris)

## 1. Today

### What the server exposes

The [router in `crates/cd-server/src/main.rs`](../../../crates/cd-server/src/main.rs#L3211-L3239) registers **21 operations on 19 paths**. The watcher detail path has three methods. Each source link below points to the handler on this baseline.

On a keyed server, **Bearer** means a valid API key for the selected workspace. Membership itself only requires a valid key. The server [maps each key to workspaces and roles](../../../crates/cd-server/src/main.rs#L778-L784), [checks authorization](../../../crates/cd-server/src/main.rs#L826-L872) and [looks up admin rights separately](../../../crates/cd-server/src/main.rs#L874-L910). The [two roles](../../../crates/cd-server/src/main.rs#L96-L109) are per workspace. The server owner operates the installation outside this role model. A missing or invalid key gives 401. An excluded workspace or failed admin check gives 403. Keyless loopback development treats the caller as admin and is ineligible for phone access ([main.rs:3422–3449](../../../crates/cd-server/src/main.rs#L3422-L3449)).

| Method | Path | Auth needed | Role needed | Successful result | Handler |
| --- | --- | --- | --- | --- | --- |
| GET | `/health` | Public | None | `ok`, product, version and protocol. | [main.rs:912–919](../../../crates/cd-server/src/main.rs#L912-L919) |
| POST | `/v1/search` | Bearer | member or admin | Ranked keyword hits with score, path, line range and up to 240 characters of text. Default 8 hits, maximum 50. | [main.rs:928–955](../../../crates/cd-server/src/main.rs#L928-L955) |
| POST | `/v1/memory/publish` | Bearer | admin | ID of the new workspace project note. | [main.rs:964–1025](../../../crates/cd-server/src/main.rs#L964-L1025) |
| POST | `/v1/memory/list` | Bearer | member or admin | Workspace notes with ID, title and body from a list limited to 500. | [main.rs:1032–1060](../../../crates/cd-server/src/main.rs#L1032-L1060) |
| POST | `/v1/research` | Bearer | member or admin | Turn events, `degraded` flag and optional model. Supports local retrieval. | [main.rs:1071–1113](../../../crates/cd-server/src/main.rs#L1071-L1113) |
| GET | `/v1/research/stream` | Bearer | member or admin | Server-sent events (SSE) for a query in the URL. Disconnect signals cancellation. | [main.rs:1115–1246](../../../crates/cd-server/src/main.rs#L1115-L1246) |
| POST | `/v1/triage/replay` | Bearer | member or admin | SSE of a supplied, validated V2 event sequence. No new provider turn. | [main.rs:1320–1371](../../../crates/cd-server/src/main.rs#L1320-L1371) |
| POST | `/v1/session/prompt` | Bearer | member or admin | Creates or reuses a trusted-client session. Returns its ID and research or tool events, possibly a pending request. | [main.rs:1464–1515](../../../crates/cd-server/src/main.rs#L1464-L1515) |
| POST | `/v1/permission/respond` | Bearer | member or admin, matching trusted-client session and pending request | Session ID, request ID and events for deny, allow once or allow session path. External origins are refused. | [main.rs:1517–1563](../../../crates/cd-server/src/main.rs#L1517-L1563) · [decisions](../../../crates/cd-server/src/main.rs#L1408-L1415) |
| GET | `/v1/sync/membership` | Bearer | member or admin, no space selected | Sorted `workspaces` with `workspace_id` and `role` for this key. | [main.rs:1575–1603](../../../crates/cd-server/src/main.rs#L1575-L1603) |
| POST | `/v1/sync/changes_since` | Bearer | member or admin | Workspace ID, memory records, next cursor, `has_more` and server time. Default 200, maximum 500. | [main.rs:1660–1703](../../../crates/cd-server/src/main.rs#L1660-L1703) |
| POST | `/v1/sync/apply` | Bearer | admin | Workspace ID, server time and per-mutation status, record, conflicting record or detail for 1–100 mutations. | [main.rs:1779–1988](../../../crates/cd-server/src/main.rs#L1779-L1988) |
| POST | `/v1/chat/telegram/webhook` | Configured bridge and Telegram webhook secret | No role to acknowledge delivery. Mapped member or admin for message handling | Quick `ok`, with `duplicate` for a repeat. Processing and replies are separate. | [main.rs:2331–2449](../../../crates/cd-server/src/main.rs#L2331-L2449) |
| POST | `/v1/chat/pair` | Bearer and configured bridge | admin | Trusted desktop pairing ID, workspace ID and creation time. | [main.rs:2457–2487](../../../crates/cd-server/src/main.rs#L2457-L2487) |
| GET | `/v1/chat/approvals` | Bearer and valid workspace desktop pairing | admin | Pending bridge proposals for the workspace. | [main.rs:2495–2516](../../../crates/cd-server/src/main.rs#L2495-L2516) |
| POST | `/v1/chat/approvals/respond` | Bearer and matching desktop pairing and proposal | admin | Request ID and events for deny or allow once. Remote or destructive approval requires typed confirmation. | [main.rs:2528–2599](../../../crates/cd-server/src/main.rs#L2528-L2599) |
| GET | `/v1/watchers` | Bearer | member or admin | Workspace ID, workspace enablement and watcher records. | [main.rs:3074–3089](../../../crates/cd-server/src/main.rs#L3074-L3089) |
| GET | `/v1/watchers/{watcher_id}` | Bearer | member or admin in the stored workspace | Definition and last-run state. | [main.rs:3091–3103](../../../crates/cd-server/src/main.rs#L3091-L3103) |
| PUT | `/v1/watchers/{watcher_id}` | Bearer | admin | Validated definition after creation or update. | [main.rs:3105–3149](../../../crates/cd-server/src/main.rs#L3105-L3149) |
| DELETE | `/v1/watchers/{watcher_id}` | Bearer | admin | 204, no body. | [main.rs:3151–3185](../../../crates/cd-server/src/main.rs#L3151-L3185) |
| POST | `/v1/watchers/{watcher_id}/run` | Bearer | admin | Run report with watcher ID, outcome and optional event key and request ID. | [main.rs:3187–3209](../../../crates/cd-server/src/main.rs#L3187-L3209) |

### Phone pieces already here

- **Gallery.** Ten offline studies cover home, answers, an incident, run progress, approval, inbox, spaces, pairing, capture and assignment. [Mobile.tsx](../../src/Mobile.tsx#L62-L76) registers them. [MobileTools.tsx](../../src/MobileTools.tsx#L52-L107) holds product, space and device fixtures in memory. See the [reuse decisions](#4-relation-to-the-existing-companion).
- **Expo.** The [iOS, Android and web companion](../../../mobile/README.md#try-the-samples) has bundled answers, an incident, sample progress and private session notes. Its [optional HTTPS check](../../../mobile/src/health.ts#L27-L76) only reads public metadata. The [hosted phone layout](../../../mobile/README.md#hosted-phone-layout) adds real read-only keyword search and passage comparison via the web gateway. The [browser adapter](../../../mobile/src/gateway.ts#L1-L25) is absent from native bundles.
- **E5.** Compare the [12 stories](../05-mobile.md) with the [delivery register](../../implementation/STATUS.md#e5--one-mobile-companion). E5-01 supplies the shell direction. E5-02/03 plan device grants and invitations. E5-04/05 cover isolation and cited answers. E5-07/08/09 inform activity, incident reading and reviewed notes. E5-06/10/11/12 concern agent progress, delegation and decisions. Only their review and receipt principles carry over to ContextDesk decisions.

### Boundaries that affect the phone

- [Server-authoritative sync](../../../docs/adr/0002-server-authoritative-sync.md) covers shared workspace memory. [Personal rows stay local](../../../crates/cd-core/src/memory/facade.rs#L445-L447). A hosted workspace named Personal is an explicit, separate destination.
- [Watchers](../../../crates/cd-server/src/watchers.rs#L12-L113) already support queries, read-only connector polls and schedules with conditions and notify or propose actions. [The scheduler runs](../../../crates/cd-server/src/main.rs#L3409-L3413) despite the design-only status of [ADR 0004](../../../docs/adr/0004-watchers-triggers.md). Last outcome and event claims are [stored](../../../crates/cd-server/src/watchers.rs#L177-L216), but the router offers no event history.
- [Jira](../../../crates/cd-server/src/jira.rs#L1-L40) is a server MCP preset with reads and HardWrite tools. [Credential resolution](../../../crates/cd-server/src/jira.rs#L120-L160) stays on the host. There is no separate Jira HTTP route for a phone.
- [Telegram](../../../crates/cd-server/src/telegram.rs#L190-L199) holds proposals and desktop pairings in process. [ADR 0003](../../../docs/adr/0003-chat-bridge-permission-authority.md) keeps HardWrite with the trusted desktop. Only the [explicitly enabled, matching Telegram admin](../../../crates/cd-server/src/main.rs#L2270-L2310) may confirm a chat SoftWrite with the required phrase. [Watcher proposals](../../../crates/cd-server/src/main.rs#L2813-L2820) stay with the desktop.

## 2. Capability matrix

**Today** means the named route, gateway or local feature exists. **Proposed** names the [server work](#5-server-prerequisites) a phone feature needs. A current data source does not imply native sign-in. **Every authenticated native read or action also depends on SP-1, SP-2 and SP-3**. Treat support for an unknown method as unavailable. Keep these labels in the spec and reviewer panel, off the handset.

**Full** covers the stated phone task within the current grant. **Read-only** allows inspection. **Status only** gives a summary and points to the owning host. **Desktop only** also covers server-only work. Roles describe who can use the underlying operation or proposed view, even when it stays off the phone. A role alone never authorizes a decision.

### Server operations

| Method and path | On the phone | Roles | Today or Proposed | Reason |
| --- | --- | --- | --- | --- |
| `GET /health` | Status only | public | Today | Show compatibility and version before sign-in. |
| `POST /v1/search` | Full | member, admin | Today | Search one index and inspect a bounded match. Hide directory paths as the gateway does. |
| `POST /v1/memory/publish` | Desktop only | admin | Today | Direct publication skips the phone review flow. Use the review process under Memory. |
| `POST /v1/memory/list` | Read-only | member, admin | Today | Read shared notes without inferring review state or a complete history. |
| `POST /v1/research` | Full | member, admin | Today for one turn · Proposed SP-5 for evidence review | Send a question in the body. Show any citations and degraded retrieval honestly. |
| `GET /v1/research/stream` | Desktop only | member, admin | Today | The GET query puts prompt text in a URL. Use POST on the phone. |
| `POST /v1/triage/replay` | Desktop only | member, admin | Today | This replays a supplied ledger. It cannot fetch a case or run fresh triage. |
| `POST /v1/session/prompt` | Desktop only | member, admin | Today | Keep direct tool invocation and trusted session control with the original client. |
| `POST /v1/permission/respond` | Desktop only | member, admin | Today | The existing session responder remains with its client. See Approvals for the phone alternative. |
| `GET /v1/sync/membership` | Full | member, admin | Today | Choose from the returned spaces and show the effective role in each. |
| `POST /v1/sync/changes_since` | Read-only | member, admin | Today | Use ordered pages and server time to explain refresh progress. |
| `POST /v1/sync/apply` | Desktop only | admin | Today | Leave bulk mutation, conflict resolution and uncertain retries on the originating host. |
| `POST /v1/chat/telegram/webhook` | Desktop only | mapped member, admin | Today | The bridge receives updates. A phone never impersonates that transport. |
| `POST /v1/chat/pair` | Desktop only | admin | Today | This pairs a trusted desktop for external requests. |
| `GET /v1/chat/approvals` | Desktop only | admin + pairing | Today | Even reading the external queue requires the paired desktop. |
| `POST /v1/chat/approvals/respond` | Desktop only | admin + pairing | Today | Keep external approval and its confirmation rules on that desktop. |
| `GET /v1/watchers` | Read-only | member, admin | Today for state · Proposed SP-7 for a reduced response | Show enablement and recent outcomes without transferring raw arguments. |
| `GET /v1/watchers/{watcher_id}` | Read-only | member, admin | Today for state · Proposed SP-7 for a reduced response | Inspect schedule, last run and last firing. Omit chat destinations and payloads. |
| `PUT /v1/watchers/{watcher_id}` | Desktop only | admin | Today | Authoring or pausing a watcher changes persistent server behavior. |
| `DELETE /v1/watchers/{watcher_id}` | Desktop only | admin | Today | Removing a watcher is a configuration change. |
| `POST /v1/watchers/{watcher_id}/run` | Desktop only | admin | Today | Run can notify or propose a write. Refresh only reads status. |

### Gallery features

The [screen index](../../README.md#screen-index) and [ContextDesk studies](../../specs/contextdesk.md) define the jobs below. The [delivery register](../../implementation/STATUS.md) distinguishes local desktop features from exposed HTTP operations. A desktop-only entry refers to the named local task, even when the gallery simulates more.

| Feature | On the phone | Roles | Today or Proposed | Reason |
| --- | --- | --- | --- | --- |
| [Home](../../specs/contextdesk.md#home) | Full | member, admin | Today for membership and search · Proposed SP-6, SP-7, SP-9 | Resume permitted work and see current activity and readiness without starting a model. |
| [Ask](../../specs/contextdesk.md#ask) | Full | member, admin | Today for POST research · Proposed SP-5, SP-6 | Read a short answer with sources, inspect a checked passage and resume an authorized thread. |
| [Research](../../specs/contextdesk.md#research) | Full | member, admin | Today for keyword search · Proposed SP-5 | Search and inspect results. Source filtering before ranking and carrying the exact revision into Ask need support. |
| [Archive](../../specs/contextdesk.md#archive) | Read-only | member, admin | Proposed SP-6 | Read ordered history and follow-ups. Rename, trash and deletion stay on desktop. |
| [Memory](../../specs/contextdesk.md#memory) | Full | member reads and reviews drafts, admin may publish | Today for list and admin writes · Proposed SP-8 | Review the exact text, evidence and audience, then discard or explicitly accept when authorized. |
| [Skills](../../specs/contextdesk.md#skills) | Read-only | member, admin | Proposed SP-7 | Inspect allowed playbooks and versions. Editing, installation and activation stay with the host. |
| [Personal](../../specs/contextdesk.md#personal) | Read-only | member, admin | Today for an explicitly hosted workspace | Read separately hosted Personal material. Device-only travel notes and reminders remain on their original device. |
| [First run](../../specs/contextdesk.md#welcome) | Desktop only | admin or local operator | Today for [desktop setup](../../../docs/help/getting-started/first-run.md) | Keep folders, provider selection and preflight on the computer that owns them. |
| [Sources](../../specs/contextdesk.md#sources) | Read-only | member, admin | Today for result passages · Proposed SP-5, SP-7 | Inspect a Confluence or GitHub source, its allowed scope and freshness. Results alone give no inventory. |
| [Connect](../../specs/contextdesk.md#connect) | Status only | member, admin | Proposed SP-7 | Explain connection and indexing state. Keep setup, tests and credentials on the host. |
| [Models](../../specs/contextdesk.md#models) | Status only | member, admin | Today for turn metadata · Proposed SP-7 | Show degraded retrieval and permitted readiness, without provider setup or a model inventory. |
| [Access](../../specs/contextdesk.md#access) | Read-only | member, admin | Today for own role · Proposed SP-3, SP-11 | Explain effective permissions and device limits. Policy changes, audit export and backup stay on desktop. |
| [Setup](../../specs/contextdesk.md#setup) | Full | before sign-in | Today for public compatibility · Proposed SP-1, SP-2 | Connect to an existing installation or leave setup without disturbing another server. |
| [Server](../../specs/contextdesk.md#server) | Status only | public, then member or admin | Today for health · Proposed SP-7 | Separate reachability from readiness. Provisioning and migrations stay with the operator. |
| [Join](../../specs/contextdesk.md#join) | Full | invited member or admin | Proposed SP-1, SP-2, SP-3 | Review the address, identity, account and rights before accepting an invitation. |
| [Spaces](../../specs/contextdesk.md#spaces) | Full | member, admin | Today for memberships · Proposed SP-1, SP-3 | Switch server and workspace while isolating every account, role, result and draft. |
| [Search spaces](../../specs/contextdesk.md#scope) | Full | member, admin | Today via gateway | Allow explicit comparison of two authorized indexes on one server. Keep generated answers in one workspace. |
| [Members](../../specs/contextdesk.md#members) | Read-only | member sees own role, admin sees permitted roster | Today for self · Proposed SP-11 | Show membership and allowed roster details. Leave invitations and role edits with the owner. |
| [Sync](../../specs/contextdesk.md#sync) | Status only | member, admin | Today for cursor progress · Proposed SP-3, SP-4 | Show last refresh, whether more pages remain, cache expiry and devices. Hand conflicts back to desktop. |
| [Web](../../specs/contextdesk.md#web) | Read-only | single operator, member or admin role | Today via gateway | Use browser search as the interim path. Browser access stays read-only for admins too. |
| [Import](../../specs/contextdesk.md#import) | Status only | member, admin | Proposed SP-12 | Show progress, partial failure and last index time. Keep files and ingestion on the host. |
| [Logs](../../specs/contextdesk.md#logs) | Read-only | member, admin | Proposed SP-12 | Inspect allowed redacted events and original times for one trace without raw log downloads. |
| [Map](../../specs/contextdesk.md#map) | Read-only | member, admin | Proposed SP-12 | List evidence links and distinguish a shared trace from a timing coincidence. |
| [Quality](../../specs/contextdesk.md#quality) | Status only | member, admin | Proposed SP-12 | Show version, coverage and gaps for the same corpus as Logs. |
| [Console](../../specs/contextdesk.md#console) | Desktop only | local operator, neither workspace role suffices | Today for the [local CLI](../../../docs/CLI.md) | No remote shell or command entry. Keep investigation commands on desktop. |
| [Investigations](../../specs/contextdesk.md#team) | Read-only | member or admin with separate case access | Proposed SP-13 | See only permitted case summaries. Case creation and directory changes stay in War Room. |
| [War Room incident read](../../specs/contextdesk.md#war) | Read-only | member or admin with separate case access | Proposed SP-13 | Inspect frozen INC-248 evidence for trace 8fa21d. The 377 ms gap establishes order only. |
| [Compare and decide](../../specs/contextdesk.md#review) | Desktop only | separate case authority | Today for [War Room review](../../../docs/war-room/README.md) | Keep team discussion and decisions in the separate War Room service. |

### Account, activity and operations

| Capability | On the phone | Roles | Today or Proposed | Reason |
| --- | --- | --- | --- | --- |
| Account and devices | Full | member, admin for own device | Proposed SP-1, SP-2, SP-3 | Verify, connect, renew, sign out and recover without distributing a workspace key. |
| App lock and offline reading | Read-only | member, admin within policy | Proposed SP-3, SP-4 | Unlock only approved cached summaries and show age and expiry. |
| Activity and notifications | Read-only | member, admin | Today for watcher state · Proposed SP-9 | Follow events and read receipts by workspace. A notification opens a fresh access check. |
| Approvals | Full | member, admin with explicit decision rights | Proposed SP-10 | Allow once or deny an eligible ContextDesk request online. Route all other decisions to the owning desktop. |
| Operations | Status only | member, admin | Today for health and watcher state · Proposed SP-7, SP-9 | Explain failed checks, partial results and last successful updates. Configuration stays on the host. |
| Settings | Full | member, admin for this phone | Proposed SP-3, SP-4, SP-9 | Control local lock, cache and notification preferences within server limits. |

**What counts as evidence.** [Research events](../../../crates/cd-core/src/research.rs#L86-L102) can supply a source ID, label, locator and optional corpus ID. A search hit provides an excerpt. Neither guarantees a freshly authorized copy of the exact cited revision. Until SP-5, show what was returned and identify missing evidence. Distinguish local retrieval from a generated answer using [turn metadata](../../../crates/cd-server/src/main.rs#L239-L257). The server starts with [empty model history](../../../crates/cd-server/src/main.rs#L219-L237) for the turn. A session ID alone cannot restore Archive.

## 3. Connection and sign-in

### Add and check a server

Simulate these design states entirely in memory. The gallery must never access a camera, network, model, filesystem or persistent storage, handle credentials or enroll a device.

| Step | Support | What the person sees and can do |
| --- | --- | --- |
| 1. Choose how to add | Today for typed HTTPS compatibility · Proposed SP-1, SP-2 for invitations | Type `https://desk.example.com` or scan a QR invitation issued by the authenticated server owner. Include only the canonical address and an opaque invitation reference. Offer manual entry when the camera is unavailable. |
| 2. Review address | Today for HTTPS input · Proposed SP-1 for the paired host policy | Display the normalized origin including any port. Refuse plain HTTP and loopback for an off-device server, embedded credentials, paths, queries and fragments. Confirm the address before continuing. An edit cancels any old check. |
| 3. Check product | Today · [health check](../../../mobile/src/health.ts#L27-L75) | Require a trusted HTTPS connection and a credential-free, non-redirecting `GET /health`. Expect 200, JSON within 4 KiB, `ok: true`, product [ContextDesk](../../../crates/cd-core/src/branding.rs#L8) and protocol [`cd.v1`](../../../crates/cd-core/src/lib.rs#L152). Show the version separately. |
| 4. Check access boundary | Today · [gateway](../../../web/server.mjs#L185-L219) | Require exactly 401 from anonymous `GET /v1/sync/membership` before sending any credential. The gateway checks its configured upstream. The existing standalone Expo check ends at step 3. |
| 5. Confirm identity | Proposed SP-1 | Compare the full address and installation fingerprint with the trusted desktop or server owner’s display. Require an explicit match. The two compatibility checks cannot identify a replacement server at the same address. |
| 6. Review invitation | Proposed SP-2, SP-3 | For manual setup enter the invitation reference for this verified server. Review the account, workspaces, rights and expiry. Match the request on a trusted host. Confirm to exchange once, or cancel and clear pending material. Bind the installation only after enrollment succeeds. |

The [offline discovery examples](../../contracts/README.md) describe identity review. Their fields are proposals. When installation identity is missing, stop native setup. Offer only the separately configured, trusted browser route below. Never enter an invitation or key into an unverified origin.

| If the check stops | Support | Recovery |
| --- | --- | --- |
| Incompatible | Today for compatibility checks | Explain a product or protocol mismatch, malformed reply or unexpected membership status. Keep sign-in disabled. Check the address or ask the owner about server support. |
| Unreachable | Today for unavailable health | Show the selected address and a retry or edit action. A timeout or loss of connectivity leaves other servers usable. |
| Redirected | Today for refusal · Proposed SP-1 for origin review | Stop without following. Ask for the owner’s canonical HTTPS address and restart checks there. |
| Untrusted connection or changed identity | Proposed SP-1, SP-3 | Block sign-in and renewal. Hide old content, retain the known binding and require independent verification and fresh enrollment. Never offer a bypass. |
| Expired, used, revoked or mismatched invitation | Proposed SP-2 | End the attempt without creating a grant. Request a new invitation on the trusted host. Cancel leaves existing connections alone. |

### Choose a sign-in method

| Method | Support | Decision and trade-off |
| --- | --- | --- |
| A. Paste a member key | Today for [bearer authentication](../../../crates/cd-server/src/main.rs#L826-L855) | **Do not offer.** A copied key carries all its workspace permissions, with no phone-specific expiry or revocation. Removing the copy cannot invalidate it elsewhere. |
| B. One-use gateway code | Today for [hosted browser search](../../../web/README.md#phone-layout) | **Interim for one operator.** The gateway holds a dedicated member key. The browser gets a short search session limited to configured memberships. There is no individual team login or native grant. |
| C. Invited per-device grant | Proposed SP-1, SP-2, SP-3 · [E5-02 and E5-03](../05-mobile.md#e5-02-issue-scoped-device-grants) | **Recommended.** Tie access to the verified installation, principal, device public key, workspace, allowed methods, expiry and grant revision. A lost phone can be removed individually. Start with read access. |

**Interim path today.** The same operator uses a private, dedicated HTTPS gateway with the [phone layout enabled](../../../mobile/README.md#hosted-phone-layout). Open `/companion/` on that gateway, enter its private terminal’s 24-character one-use code within five minutes and check the displayed index host, workspace and role. Keep the code out of links and never share it. The gateway consumes a valid code even when upstream access then fails. The [30-minute, non-renewing HttpOnly session](../../../web/README.md#trust-boundary) is shared across both layouts in the same browser. The gateway rechecks visible tabs every 20 seconds and on return. Search returns up to 12 passages, or six per index in a same-server comparison. If one side fails, show neither. There is no Ask, write access or device enrollment in this path.

**Native path with SP-1 through SP-3.** Protect the device key in iOS Keychain or Android Keystore. Prove possession during exchange and renewal. Keep the private key on the device and all model keys, connector credentials and operator keys on their hosts. Neither a gateway cookie nor a chat desktop pairing can be exchanged for a device grant.

### Stay connected and leave safely

| Situation | Support | Behavior |
| --- | --- | --- |
| Choose an active workspace | Today for membership · Proposed SP-3 for the device | Use authenticated `GET /v1/sync/membership` and intersect with the grant. Show the server and role beside each workspace, for example Engineering · member and Company · admin. Require a choice when several are available. With none, show no content and offer refresh or sign out. |
| Switch workspace or server | Today for [browser selection](../../../mobile/src/gateway.ts#L326-L334) · Proposed SP-1, SP-3 | Keep several servers signed in independently. Show one active server, account and workspace. A private Personal space on `https://home.test` is separate. On switch close sheets and streams, clear visible drafts, results, badges and back history, cancel pending requests and ignore late replies. Never move content between hosts. |
| Resume or follow a link | Proposed SP-3, SP-9 | Cover private content in the background. Unlock with biometrics or the device passcode on return. Recheck the binding, grant, membership and item before showing detail. Offline, follow the cache policy below. Give unavailable links an “Outside this scope” state without old titles or counts. A device unlock cannot grant server rights. |
| Session expires | Today for [gateway expiry and logout](../../../mobile/src/gateway.ts#L256-L324) | Clear results on expiry, changed session or failed check. Obtain a fresh code. Signing out revokes the shared session across tabs. If unconfirmed, report that only the local view was cleared and revoke at the terminal. |
| Renew or lose a native grant | Proposed SP-3 | Renew before expiry with the bound key and current server permission. On expiry without renewal or 401, stop live access and require sign-in. On 403, show lost access and refresh membership. On a role downgrade or lost workspace remove affected cached data and stale decisions immediately. Other servers remain available. |
| Sign out on the phone | Proposed SP-3, SP-4 | Revoke that device grant on the selected server, close subscriptions and clear local keys, drafts, history, notifications and cache for that account. If offline or acknowledgement is lost, clear locally, say remote revocation is unconfirmed and direct the person to the trusted host. |
| Lost phone | Proposed SP-3, SP-4 | On each trusted desktop or server, identify the phone by label and last use, confirm revocation and check the receipt. Block future access and renewal. Re-enroll a replacement with a new invitation. Offline copies may remain readable until their lease expires. Never promise remote erasure. |
| Work offline | Proposed SP-4 | Default to no cache. With explicit policy and opt-in, unlock only encrypted, approved summaries under an unexpired lease. Show host, workspace, last successful update and “Available until” time. At expiry hide and purge them. No live searches, new questions, writes, approvals or queued actions. |
| Reconnect | Today for memory pages · Proposed SP-3, SP-4, SP-9 | Revalidate access first. Resume from the last complete cursor, apply retractions, deduplicate events and show a gap until a refresh finishes. An interrupted page cannot advance freshness. Never replay a decision. |

Partition data by product, origin, installation, principal, workspace and grant revision. For [memory sync](../../../crates/cd-server/src/main.rs#L1660-L1703), preserve the complete ordered cursor `(updated_at, rev, id)`. Show conflicts for review. If a host reports an [indeterminate mutation](../../../crates/cd-server/src/main.rs#L1824-L1839), pull changes and reconcile before considering a retry.

## 4. Relation to the existing companion

All [ten routes](../../specs/mobile.md) keep their current behavior and [browser tests](../../tests/mobile.mjs). “Extend” means adapting the interaction for a ContextDesk-only study. “Replace” applies only to the job in this app. Link to a fitting study instead of copying it. Keep reviewer links separate from the phone’s active account and permissions.

| Companion route | Decision | Reason |
| --- | --- | --- |
| [`#mobile`](../../specs/mobile.md#mobile) | Replace | Lead with active workspace, search and recent ContextDesk work. The two-service home includes agent decisions. |
| [`#answer`](../../specs/mobile.md#answer) | Extend | Keep numbered evidence and the passage sheet. Add scope, missing evidence and degraded answers. |
| [`#alert`](../../specs/mobile.md#alert) | Reuse as is | Link to the frozen INC-248 study for the reading example. A real case requires separate access under SP-13. |
| [`#watch`](../../specs/mobile.md#watch) | Not used | GrokPtah run progress is unrelated to a ContextDesk watcher. |
| [`#approval`](../../specs/mobile.md#approval) | Replace | That study simulates approval of an agent test. Use a specific eligible ContextDesk request with a new receipt under SP-10. |
| [`#inbox`](../../specs/mobile.md#inbox) | Extend | Reuse filtering and detail disclosure for scoped activity, watcher outcomes and eligible decisions. Omit agent tasks. |
| [`#pocket`](../../specs/mobile.md#pocket) | Extend | Keep space selection and expose server, account, role, device and freshness separately. |
| [`#pair`](../../specs/mobile.md#pair) | Replace | Keep match and cancel cues. Replace product choice and the sample device code with verified ContextDesk enrollment. |
| [`#capture`](../../specs/mobile.md#capture) | Reuse as is | Link to the existing draft review example. The simulated save provides no proof of publication. Workspace review needs SP-8. |
| [`#assign`](../../specs/mobile.md#assign) | Not used | Task delegation and agent execution remain in the companion. |

Follow the [handset rules](../../specs/mobile.md), [handoff](../../HANDOFF.md) and [studio roles](../../design/TOKENS.md) for new work. Reuse the frame, reviewer, sheets, tab bar, shared controls and styles. Check 320, 390 and 430 px, both themes, 200% text, safe areas, keyboard and focus return, screen-reader names, reduced motion and at least `--studio-target-touch` (44 px) in both dimensions. Use synthetic in-memory state that resets on reload.

## 5. Server prerequisites

These describe missing contracts for the mock-ups. They add no endpoints or issues. The last column refers to [capability rows](#2-capability-matrix). SP-1 through SP-3 apply across the signed-in native experience.

| ID | What the owning server must add and why | Capabilities that need it |
| --- | --- | --- |
| **SP-1** | Supply a stable installation ID, verifiable fingerprint and versioned capabilities bound to product and HTTPS origin. Show the same identity on a trusted host so a replacement at the same address requires new review. | Setup, Join, Spaces, Account and devices |
| **SP-2** | Let a trusted owner issue an expiring, single-use invitation with QR and rate-limited manual entry. Verify the intended account and trusted confirmation, then consume once to prevent unintended enrollment. | Setup, Join, Account and devices |
| **SP-3** | Register the device public key and issue short-lived grants scoped to account, installation, workspace and methods. Check proof, revision, membership and revocation on renewal, reads, actions and streams. Provide device list, last use, sign-out and revocation receipts so a lost phone can be removed alone. | Join, Spaces, Access, Sync, Account and devices, App lock and offline reading, Settings, all authenticated native operations |
| **SP-4** | Define cacheable summaries, signed freshness, lease deadline, retractions and invalidation. Limit offline exposure, including after revocation. Exclude secrets, raw logs, pending decisions and device-only memory. Enforce lock and expiry locally. | App lock and offline reading, Sync, Settings |
| **SP-5** | Enforce selected sources before ranking. Bind question, turn and authorized evidence to a source ID, locator, revision and digest. Recheck access when resolving a bounded excerpt. For desktop handoff, recheck the original and its destination without forwarding excerpt text. Support cancellation and require a body-based transport before adding streamed answers. | POST `/v1/research`, Ask, Research, Sources |
| **SP-6** | Return a principal’s permitted threads, ordered turns, follow-ups and source references with current access checks. Prevent one account from reopening another’s history. | Home, Ask, Archive |
| **SP-7** | Return only permitted readiness, source scope, index freshness, model availability, playbook versions and safe watcher summaries. Exclude credentials, raw tool arguments, private paths and chat destinations. Distinguish missing data from zero activity. | Home, Sources, Connect, Models, Skills, Server, Operations, both watcher GETs |
| **SP-8** | Separate candidates from saved memory. Bind edit, discard and explicit acceptance to the reviewed revision, audience and evidence. Recheck admin authority for shared publication and return a retrievable receipt for one mutation. Keep unaccepted text out of recall. | Memory |
| **SP-9** | Offer a scoped, paged activity feed with event IDs, revisions, timestamps, origin, read position and gap recovery. Provide per-space preferences and optional generic notifications with opaque references. Reauthorize details after unlock to avoid leaking titles. | Home, Activity and notifications, Operations, Settings |
| **SP-10** | Provide an eligible ContextDesk request list, exact reviewed action, origin, target, digest, revision and expiry. Require a fresh, explicit one-time decision bound to the actor, device, grant and workspace. Consume atomically and return an idempotent decision receipt and separate outcome. Prevent double decisions after disconnect. | Approvals |
| **SP-11** | Expose a policy-filtered roster and explanation of effective access. A membership list describes the caller’s roles and cannot reveal who else belongs. | Members, Access |
| **SP-12** | Provide authorized import progress, assessment coverage, redacted event pages and evidence links for one corpus revision. Preserve event IDs, timestamp uncertainty and the reason for each link so timing alone cannot imply cause. | Import, Logs, Map, Quality |
| **SP-13** | Have the [War Room service](../../../docs/war-room/README.md) independently authorize case summaries, frozen snapshot identity, fingerprint and visible excerpts. Require a deliberate switch to a newer snapshot. Workspace membership alone cannot open a case. | Investigations, War Room incident read |

**Decision boundary for SP-10.** Start with a low-risk ContextDesk [SoftWrite](../../../crates/cd-core/src/tools.rs#L7-L16) explicitly allowed by server policy and the device grant. For example, an authorized admin could review saving a workspace note for INC-248 under SP-8. Offer **Allow once** or **Deny** after review. Preserve any required confirmation. No blanket grants, HardWrite, chat or watcher proposals, or GrokPtah controls. If details are missing, changed, expired, offline, revoked or already answered, disable both choices. Show the latest request or winning receipt. If the answer to a submission is lost, check its decision ID before another attempt.

## 6. Open questions for Chris

| Question | Recommended default |
| --- | --- |
| Which existing servers should the first version support? | Allow private single-operator gateway search on older hosts. Require SP-1 through SP-3 for native access. |
| How broad should search be? | Start in one workspace. Allow explicit two-index comparison on one server, with separate rankings and no combined model answer. |
| Who can save a memory? | Let members review and discard their own drafts. Require an authorized admin and explicit acceptance for shared publication. |
| Which decisions can leave the desktop? | Begin with eligible, low-risk ContextDesk SoftWrite requests under SP-10. Keep external and high-risk decisions on desktop. |
| What can survive disconnection? | Start with cache off. Offer only unlocked, encrypted summaries for a host-defined period with a visible deadline. |
| How much incident work belongs on the phone? | Link to the existing frozen brief. Require separate case permission for real reads and keep decisions in War Room. |

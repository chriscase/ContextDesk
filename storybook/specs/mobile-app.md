# Mobile app screen specifications

The [Mobile app chapter](../src/MobileApp.tsx) uses [synthetic session data](../src/mobileAppData.ts), [connection and account flows](../src/MobileAppConnect.tsx), [workspace flows](../src/MobileAppWorkspace.tsx) and [activity and settings](../src/MobileAppActivity.tsx). Open an individual hash such as `#app-welcome` or follow the [screen inventory](../plan/mobile-app/SCREENS.md). [E6 stories](../plan/06-mobile-app.md) describe future implementation. [The browser checks](../tests/mobile-app.mjs) exercise only the offline gallery.

**Review frame.** Use the [companion frame and sheet](mobile.md), [studio tokens](../design/TOKENS.md) and [chapter styles](../src/styles/mobile-app.css). Above 840 px, place a panel up to 336 px wide beside a 414 × 866 px handset. Scale the handset from 65% to 100% to fit the available height with 48 px of clearance. The panel shows purpose, [Today and Proposed calls](../plan/mobile-app/SCOPE.md#5-server-prerequisites), scope, screen, state, role, relevant grant and reset. At 840 px and below, hide the panel, bezel and imitation system bar. Fill the available height and width up to 520 px. **Review settings** opens the same controls in a dialog. Gallery navigation and simulated trusted desktop actions sit outside the phone workflow.

**Handset layout.** Respect safe areas and keep the header and five destinations outside the scrolling page. Use the studio title, heading, body, label, caption and code roles, 44 px minimum targets and 48 px primary actions. Below 360 px reduce side padding from 24 to 16 px. Check 320, 390 and 430 px, both themes, 200% text, reduced motion, keyboard access and visible focus. Wrap labels, stack actions and keep focused fields above the keyboard. Home, Search and Ask open pages. Activity and More open full-width bottom sheets with independent scrolling, a 44 px close target and an inert background. **View full page** expands the same route. Close, Escape or the backdrop restores focus to the invoking control. A native implementation also needs system Back. The pending count on Home opens full-height Activity.

**Scope contract.** Every signed-in native screen assumes **Proposed SP-1, SP-2 and SP-3** for a verified installation, one-use invitation and revocable device grant. Before restoring a page or [opening a generic notification](../plan/mobile-app/SCREENS.md#notification-and-restored-route-checks), unlock and recheck the origin, installation, account, workspace membership, role, device grant and item revision. Recheck independent case or decision rights. A hash selects a study and grants no rights. Clear the old view and pending work on a switch. Keep private browser search separate and all provider keys and connectors on the host.

**Recovery and offline use.** Hide private details while loading, locked or disconnected. Only Home, History, Memory, Sync, Activity and Watchers may show an opted-in, unlocked **Proposed SP-4** summary with origin, workspace, last successful update and expiry. Never cache search results or queue decisions. Permission loss shows **Outside this scope**. Clear the affected connection before sending an expired session to [Sign in](#app-sign-in), a revoked device to [Servers and accounts](#app-accounts) or an incompatible host to [Verify host](#app-verify). Reload resets the in-memory samples. Storybook never uses a real camera, credential, model, network, persistent cache or device action.

## app-welcome

**Welcome** · [MobileAppConnect.tsx · Welcome](../src/MobileAppConnect.tsx) · [mobile-app.css](../src/styles/mobile-app.css) · E6-01 · E6-03

[![A single Add a server action and a separate browser link](../src/previews/app-welcome.webp)](../src/previews/app-welcome.webp)

- **Layout** Center the product mark, an illustration of a protected connection and one primary Add a server action. Give the private browser a secondary link. Keep setup free of workspace controls.
- **Interaction** Add a server starts with the sample scanner. Returning users can view accounts. Offline explains why setup is unavailable and offers Retry. Cancelling reports that previous connections are unchanged.
- **Production** **Today** the choices are local and the private browser uses the [hosted phone layout](../../mobile/README.md#hosted-phone-layout). **Proposed SP-1, SP-2** add independently verified setup and an owner-issued invitation.

## app-add-server

**Add server** · [MobileAppConnect.tsx · AddServer](../src/MobileAppConnect.tsx) · [mobile-app.css](../src/styles/mobile-app.css) · E6-01

[![Simulated invitation scanner, manual entry and camera fallback](../src/previews/app-add-server.webp)](../src/previews/app-add-server.webp)

- **Layout** Show the first connection step with a framed sample QR icon and a typed alternative. In manual mode put guidance and the validation message beside the labeled HTTPS field.
- **Interaction** Scan the sample or decline camera access and type `https://desk.example.com`. Refuse malformed input, HTTP, loopback, embedded login details, paths, queries and fragments. Allow an explicit port. Editing clears the old validation result. Cancel discards the attempt.
- **Production** **Today** address validation is local. Storybook accepts only synthetic example.com and .test origins and never opens a camera. **Proposed SP-1, SP-2** bind the normalized origin and opaque invitation reference to the intended installation.

## app-verify

**Verify host** · [MobileAppConnect.tsx · Verify](../src/MobileAppConnect.tsx) · [mobile-app.css](../src/styles/mobile-app.css) · E6-01 · E6-02

[![Server address, short installation fingerprint and an unchecked confirmation](../src/previews/app-verify.webp)](../src/previews/app-verify.webp)

- **Layout** Put the complete normalized origin and short sample fingerprint together. Show product, version, protocol and sign-in requirement separately. Keep Confirm server disabled until the address and fingerprint are explicitly matched.
- **Interaction** Compare against a trusted display. Try checking, unreachable, wrong product, incompatible version, unexpected access, redirect, untrusted transport and absent or changed identity. Retry an unreachable server or edit the address. Missing identity offers a separate browser path. Cancel and Back discard confirmation.
- **Production** **Today** [health](../../mobile/src/health.ts) requires a successful `GET /health` reporting the configured product and `cd.v1`. The [gateway](../../web/server.mjs) also requires 401 from anonymous `GET /v1/sync/membership`. Refuse redirects. **Proposed SP-1** supplies the installation identity for independent comparison. A matching health response alone cannot establish identity.

## app-sign-in

**Sign in** · [MobileAppConnect.tsx · SignIn](../src/MobileAppConnect.tsx) · [mobile-app.css](../src/styles/mobile-app.css) · E6-02 · E6-05

[![Invitation details with per-workspace roles and device limits](../src/previews/app-sign-in.webp)](../src/previews/app-sign-in.webp)

- **Layout** After manual setup ask for a sample reference. For either path show account, verified origin, per-workspace roles, read and search limits, single use and expiry. Keep the trusted-host match and final approval separate.
- **Interaction** Enter `DEMO-INVITE` after a typed address. Request access, compare the sample words on the trusted host, check approval and continue to the picker. Cancel clears the attempt. A used, expired, mismatched or revoked invitation requires a fresh start. Session expired hides prior details and offers Sign in again.
- **Production** **Today** bearer access remains on the host. **Proposed SP-1, SP-2, SP-3** verify the installation, exchange the invitation once with independent approval and issue a device-bound grant. A future native client would use Keychain or Android Keystore. No real key or code is requested in this study.

## app-browser

**Browser search access** · [MobileAppConnect.tsx · BrowserAccess](../src/MobileAppConnect.tsx) · [mobile-app.css](../src/styles/mobile-app.css) · E6-03

[![A private browser code with no native navigation](../src/previews/app-browser.webp)](../src/previews/app-browser.webp)

- **Layout** Label the path Private browser. Show a one-use field and sample filler, then the index host, workspace, role and shared session lifetime. Keep native tabs and enrollment absent.
- **Interaction** Fill the sample and start a browser session. Try a consumed code, no indexes, replacement, expiry, confirmed logout or an unconfirmed reply. A new code is needed to restart. Continue to [Search](#app-search), Results and Passage with browser-only permissions. Signing out affects every tab of this shared browser session.
- **Production** **Today** the [private gateway](../../web/README.md#trust-boundary) uses `GET /api/session`, `POST /api/session`, `GET /api/watch` and `POST /api/logout`. A 24-character code lasts five minutes and is consumed once. The search-only session lasts 30 minutes without renewal. A missing logout reply requires trusted-host follow-up.

## app-spaces

**Choose workspace** · [MobileAppConnect.tsx · Spaces](../src/MobileAppConnect.tsx) · [mobile-app.css](../src/styles/mobile-app.css) · E6-02 · E6-04

[![Engineering and Company choices with separate Member and Admin roles](../src/previews/app-spaces.webp)](../src/previews/app-spaces.webp)

- **Layout** Show server and account above a list of full-width choices. Mark selection with a check and pressed state. Put the effective role beside each name. Keep Open, Workspace access and Switch server separate.
- **Interaction** Select, then explicitly open the workspace. Use the signed-in header to change it. Compare one, several, changed role, removed workspace and hosted Personal. With none, offer refresh, sign-out or switching. Open [Home](#app-home) only after confirming the choice.
- **Production** **Today** `GET /v1/sync/membership` returns the caller’s roles for that server. **Proposed SP-3** narrows them to the device grant. Clear stale content and pending work before changing scope. Hosted Personal excludes notes held only on another device.

## app-accounts

**Servers and accounts** · [MobileAppConnect.tsx · Accounts](../src/MobileAppConnect.tsx) · [mobile-app.css](../src/styles/mobile-app.css) · E6-04 · E6-05

[![Two independent connections, with the active one labeled](../src/previews/app-accounts.webp)](../src/previews/app-accounts.webp)

- **Layout** Group each origin, account, selected workspace and active status. Give each Remove action its server name for assistive technology. Keep Add a server, Devices and Sign out distinct.
- **Interaction** Choose a server and confirm its workspace. Try matching workspace names, no servers, one unreachable connection or renewal due. Cancel a separate setup attempt without losing the existing selection. Remove opens confirmation. Device revoked replaces private details with a fresh invitation path.
- **Production** **Today** `GET /v1/sync/membership` provides the caller’s visible spaces per server. **Proposed SP-1, SP-3** bind each installation and connection independently, recheck grant revision and expiry, and block stale restoration or renewal.

## app-devices

**Devices** · [MobileAppConnect.tsx · Devices](../src/MobileAppConnect.tsx) · [mobile-app.css](../src/styles/mobile-app.css) · E6-05

[![This phone and a second tablet with last use and a sign-out action](../src/previews/app-devices.webp)](../src/previews/app-devices.webp)

- **Layout** Lead with this phone, last use and device limits. List other permitted devices or an explicit empty state. Put Sign out here below the list.
- **Interaction** Open the Travel tablet detail sheet and choose Lost this device? Preview desktop step opens a separate trusted desktop simulation outside the handset. Confirm there and inspect the receipt on the phone. Cancelling that step leaves the tablet active. An offline device may retain an approved summary until its lease expires.
- **Production** **Proposed SP-3** adds scoped devices, last-use information, revocation and receipts. Only the trusted host revokes another device. Repeat recovery for each connected server. **Proposed SP-4** bounds any offline lease.

## app-access

**Workspace access** · [MobileAppConnect.tsx · Access](../src/MobileAppConnect.tsx) · [mobile-app.css](../src/styles/mobile-app.css) · E6-04

[![The caller’s workspace role and effective device permissions](../src/previews/app-access.webp)](../src/previews/app-access.webp)

- **Layout** Keep the workspace title, caller role and phone limits together. Show a filtered roster only with both admin role and sufficient grant. Show a self-only explanation or unavailable-policy message otherwise.
- **Interaction** Use the reviewer role selector. Check self only, permitted roster, restricted grant, unavailable policy and role reduction. A downgrade clears visible roster details. Return to the workspace picker to switch. Role editing stays on desktop.
- **Production** **Today** `GET /v1/sync/membership` supplies the caller’s role. **Proposed SP-3, SP-11** determine effective methods and provide a separately authorized roster. A missing policy must hide other members.

## app-sign-out

**Sign out** · [MobileAppConnect.tsx · SignOut](../src/MobileAppConnect.tsx) · [mobile-app.css](../src/styles/mobile-app.css) · E6-05

[![A named connection and the effects of signing out on this phone](../src/previews/app-sign-out.webp)](../src/previews/app-sign-out.webp)

- **Layout** Identify the exact server and account before confirmation. Explain which local copies will be cleared and whether other accounts remain. Keep Cancel separate. Replace the confirmation with one outcome and its next step.
- **Interaction** Cancel to leave the account intact. Confirm to clear just the selected connection. Compare a server acknowledgement, remaining accounts and the last account. Offline removal and a lost reply report local clearance with remote uncertainty. Direct the owner to verify revocation on the trusted host.
- **Production** **Proposed SP-3, SP-4** revoke the device grant, return an acknowledgement and bound cached material. Local clearance covers drafts, notifications and summaries even without a reply. Keep independent accounts intact.

## app-home

**Home** · [MobileAppWorkspace.tsx · Home](../src/MobileAppWorkspace.tsx) · [mobile-app.css](../src/styles/mobile-app.css) · E6-06

[![Engineering, recent work, two pending items and the last complete sync](../src/previews/app-home.webp)](../src/previews/app-home.webp)

- **Layout** Lead with the role, account and workspace header. Put Search and Ask side by side above recent work. Follow with a separate Activity count, refresh time, cache setting and shortcuts to workspace and server selection.
- **Interaction** Start with First visit or resume the last question or opened file. Partial data omits unavailable sources and counts. Degraded generation keeps Search usable. Activity opens [the workspace inbox](#app-activity). The count reflects outstanding decisions and the cache indicator follows [offline settings](#app-cache). Compare hosted Personal and the time-limited summary. Switching cancels pending work and clears the previous view.
- **Production** **Today** `GET /v1/sync/membership` supplies the caller’s roles. **Proposed SP-6, SP-7, SP-9** provide permitted recent work, readiness and activity count. **Proposed SP-4** covers the unlocked summary. Sync time comes from the last completed [refresh](#app-sync).

## app-search

**Search** · [MobileAppWorkspace.tsx · SearchForm](../src/MobileAppWorkspace.tsx) · [mobile-app.css](../src/styles/mobile-app.css) · E6-07

[![One permitted index with optional comparison, source filter and keyword input](../src/previews/app-search.webp)](../src/previews/app-search.webp)

- **Layout** Keep the selected workspace above the query. Add Compare with only when another index is available on this server. Offer source selection for a single supported native index. In the browser show host, index, role, limits and Sign out.
- **Interaction** Submit nonblank keywords. Changing either index removes the old search. Choose a second workspace to compare separate rankings, or pick a supported source. An unavailable filter requires a deliberate broader search. No second index explains why comparison is absent. Offline offers Retry with Search disabled.
- **Production** **Today** `GET /v1/sync/membership` narrows allowed indexes. Issue a separate `POST /v1/search` for each permitted native index. The private browser sends one `POST /api/search` for one or two indexes. **Proposed SP-5** applies the source restriction before ranking. Never put question text in a URL.

## app-results

**Search results** · [MobileAppWorkspace.tsx · Results](../src/MobileAppWorkspace.tsx) · [mobile-app.css](../src/styles/mobile-app.css) · E6-07

[![Grouped matches with original line ranges, scores and within-index rank](../src/previews/app-results.webp)](../src/previews/app-results.webp)

- **Layout** Show the query and optional filter along with Edit search. Group passages by filename within each workspace. Keep each passage’s original rank, local source number, line range, score and excerpt visible. Omit directory paths.
- **Interaction** Open an excerpt in a sheet. Close to the trigger or open the full study and return to this list. Distinguish no hits from a partial failure. Withhold both lists if either side fails or loses access. Require an explicit single workspace before asking. Offline clears hits and offers a fresh search.
- **Production** **Today** reuse the `POST /v1/search` hits or the gateway `POST /api/search` response. The browser returns up to 12 passages for one index or six per side, with up to 240 characters per excerpt. Source numbers last for one result. **Proposed SP-5** supports filtered results. Neither rank nor score proves a revision.

## app-passage

**Source passage** · [MobileAppWorkspace.tsx · PassageView](../src/MobileAppWorkspace.tsx) · [mobile-app.css](../src/styles/mobile-app.css) · E6-07

[![Bounded excerpt with a source location and an explicit revision check](../src/previews/app-passage.webp)](../src/previews/app-passage.webp)

- **Layout** Use the same excerpt panel in a result sheet, a citation sheet and the full passage view. Show workspace, filename, line range and bounded text. Keep source and revision checks in native mode. Browser mode shows only the returned match and score.
- **Interaction** Open without a second search. Check revision before attaching a passage to Ask or preparing a desktop handoff. A comparison requires a single workspace and a fresh check. A missing revision leaves the excerpt readable. A digest change, loss of permission or unavailable original hides it. Closing a citation restores the exact claim.
- **Production** **Today** `POST /v1/search` or gateway `POST /api/search` supplies the match. **Proposed SP-5** checks source identity, locator, revision, digest and live access. Reauthorize the original on desktop before opening it. The mock prepares a local message and transfers nothing.

## app-ask

**Ask** · [MobileAppWorkspace.tsx · Ask](../src/MobileAppWorkspace.tsx) · [mobile-app.css](../src/styles/mobile-app.css) · E6-08

[![A scoped question with two numbered claims and links to the cited passages](../src/previews/app-ask.webp)](../src/previews/app-ask.webp)

- **Layout** Keep History beside Ask and identify one workspace. Present the question, then claims in reading order with named, numbered citation buttons. Repeat the file and lines in a compact source list. Follow with Review as note and a labeled composer.
- **Interaction** Send a new question or a follow-up. Cancel while pending or change workspace to ignore a late reply. Open a claim in a sheet and return focus on dismissal. Retrieval only and No provider offer keyword matches without generated text. Missing evidence withholds the answer. Offline disables sending. The reviewer links to the [companion answer](mobile.md#answer).
- **Production** **Today** `POST /v1/research` takes a body with query and workspace, can carry a session ID and returns events plus degradation status. **Proposed SP-5** binds evidence and cancellation, **SP-6** supplies ordered turns, **SP-7** describes provider availability and **SP-8** creates a candidate only by explicit choice. Avoid the URL-based stream.

## app-history

**History** · [MobileAppWorkspace.tsx · HistoryList](../src/MobileAppWorkspace.tsx) · [mobile-app.css](../src/styles/mobile-app.css) · E6-08

[![A recent question with two ordered turns and the option to start another thread](../src/previews/app-history.webp)](../src/previews/app-history.webp)

- **Layout** Keep the scoped thread title, turn count and time together. Show the ordered questions below, followed by New question. Label a retrieval-only turn explicitly.
- **Interaction** Reopen permitted turns in Ask. Starting a separate question retains earlier threads in this workspace. A blank history starts a question. Degraded turns link to retrieval only. A withdrawn thread hides its earlier text and citations. Cached summary shows only the approved question, server, workspace, freshness and deadline.
- **Production** **Today** the research response covers one invocation. **Proposed SP-6** authorizes each thread, ordered turn and source reference. **Proposed SP-4** permits an unlocked, unexpired summary. A session ID alone cannot restore history.

## app-sources

**Sources** · [MobileAppWorkspace.tsx · Sources](../src/MobileAppWorkspace.tsx) · [mobile-app.css](../src/styles/mobile-app.css) · E6-09

[![Confluence and GitHub with independent index timestamps and readiness](../src/previews/app-sources.webp)](../src/previews/app-sources.webp)

- **Layout** List each allowed source with its name, icon, status and last index update. Keep the desktop ownership note and Skills link below the list.
- **Interaction** Open a source to inspect coverage. Distinguish an empty inventory, current or partial coverage, indexing, stale data and disconnection. Never infer hidden source counts. Leave connection changes and indexing on desktop.
- **Production** **Proposed SP-7** supplies only authorized source metadata, freshness, readiness and safe failure summaries. **Today** the search response alone cannot enumerate connectors or establish coverage.

## app-source

**Source details** · [MobileAppWorkspace.tsx · SourceDetails](../src/MobileAppWorkspace.tsx) · [mobile-app.css](../src/styles/mobile-app.css) · E6-09

[![Permitted files, exclusions, last check and a filter scoped to Confluence](../src/previews/app-source.webp)](../src/previews/app-source.webp)

- **Layout** Show the workspace, source type, last check, included filenames and broad exclusion rules. Keep private paths out of view. End with a single-source search and a return to Sources.
- **Interaction** Compare ready, limited and outdated coverage. A failed check withholds file details. Start a search scoped to the source, or explain unavailable filtering without silently searching every source.
- **Production** **Proposed SP-7** returns scope, exclusions and freshness. **Proposed SP-5** filters before ranking. **Today** unfiltered `POST /v1/search` remains available through an explicit new choice in Search.

## app-skills

**Skills** · [MobileAppWorkspace.tsx · Skills](../src/MobileAppWorkspace.tsx) · [mobile-app.css](../src/styles/mobile-app.css) · E6-09

[![An available workspace playbook and its read-only version](../src/previews/app-skills.webp)](../src/previews/app-skills.webp)

- **Layout** Use a single list of permitted names and version labels. Put the instructions, read-only state and version changes in a sheet.
- **Interaction** Open a playbook, inspect the current version and close back to its row. Distinguish none, a changed version and restricted access. Hide restricted text. Installation, activation and editing stay on desktop.
- **Production** **Proposed SP-7** supplies approved playbook names, text and versions with a fresh read check. **Today** the server provides no such mobile inventory. No model or tool runs here.

## app-memory

**Memory** · [MobileAppWorkspace.tsx · Memory](../src/MobileAppWorkspace.tsx) · [mobile-app.css](../src/styles/mobile-app.css) · E6-10

[![Saved workspace notes, private candidates and a separate device-only section](../src/previews/app-memory.webp)](../src/previews/app-memory.webp)

- **Layout** Separate Saved and For review with explicit audience and recall labels. Place New note after the candidates. Give On this phone a distinct treatment below both groups. End with Sync status.
- **Interaction** Read a saved note or open a candidate. Distinguish empty, drafts only, a list limit and retraction. Device-only text is held in memory and disappears on reload. Hosted Personal is read-only. Cached summary excludes local notes, drafts and evidence. See [companion capture](mobile.md#capture) for media.
- **Production** **Today** `POST /v1/memory/list` supplies permitted saved text with a bounded result. **Proposed SP-8** separates candidates from recall and tracks acceptance. **Proposed SP-4** limits offline summaries and invalidates retractions. A device-only note has no server call.

## app-note

**Review note** · [MobileAppWorkspace.tsx · Note](../src/MobileAppWorkspace.tsx) · [mobile-app.css](../src/styles/mobile-app.css) · E6-10

[![A draft with checked evidence, the named server and the future audience](../src/previews/app-note.webp)](../src/previews/app-note.webp)

- **Layout** Show saved text read-only. For a new note, require title and text. For review, show the exact text, any checked citation, origin, workspace and audience. Keep edit, discard and explicit confirmation separate.
- **Interaction** Propose text for private review or carry a checked claim from Ask. Editing returns to review. Confirm discard separately. A member may keep, edit or discard their own draft. An admin needs the separate publication grant. Check the confirmation sheet before publishing. A changed revision stops publication and a lost reply offers only a receipt check for that mutation.
- **Production** **Today** `POST /v1/memory/list` backs saved titles and bodies. Direct `POST /v1/memory/publish` remains a desktop operation. **Proposed SP-3, SP-5, SP-8** recheck admin role and grant, exact evidence, candidate revision and audience before one acceptance. Reconcile the same mutation ID before retrying.

## app-sync

**Sync status** · [MobileAppWorkspace.tsx · Sync](../src/MobileAppWorkspace.tsx) · [mobile-app.css](../src/styles/mobile-app.css) · E6-11

[![The last complete refresh, pending changes, local notes and offline policy](../src/previews/app-sync.webp)](../src/previews/app-sync.webp)

- **Layout** Show the last complete refresh and continuation status first. Separate pending changes, phone-only material and cache policy. Show both retained revisions for a conflict. Leave Devices reachable from the live view.
- **Interaction** Fetch another page, retry an interruption and check access before resuming. A failed page leaves freshness unchanged. Follow a pending publication to its receipt. Show retraction and supersession separately. A cached summary names server, workspace, last update and deadline. Lease expiry removes it.
- **Production** **Today** `POST /v1/sync/changes_since` returns records, `has_more`, `next_cursor` and server time. Advance `(updated_at, rev, id)` only after the whole page succeeds. Keep both versions under [server-authoritative sync](../../docs/adr/0002-server-authoritative-sync.md) and resolve on desktop. **Proposed SP-3, SP-4, SP-8** cover device checks, offline invalidation and pending receipts.

## app-activity

**Activity** · [MobileAppActivity.tsx · Inbox](../src/MobileAppActivity.tsx) · [mobile-app.css](../src/styles/mobile-app.css) · E6-12

[![Pending decisions above filtered watcher results, incident briefs and sync problems](../src/previews/app-activity.webp)](../src/previews/app-activity.webp)

- **Layout** Show the workspace inbox, pending count and read state above a labeled filter. Place outstanding decisions first. Group watcher updates, permitted incident briefs, sync interruptions and receipts below them. Link to [Watchers](#app-watchers), [Notifications](#app-notify) and permitted [evidence](#app-trace).
- **Interaction** Open from Home, the Activity tab or a checked generic alert. Mark all read without deciding a request. Reopen the list with the same filter and read position. Empty, partial and gap have different messages. A gap or partial page withholds totals and disables read advancement. Duplicate delivery produces one entry. A withdrawn link shows Outside this scope. Offline offers only a time-limited summary.
- **Production** **Proposed SP-9** scopes delivery, deduplication by ID and revision, read position and recovery. **Proposed SP-10, SP-13** filter decisions and cases independently. **Proposed SP-4** permits freshness without a pending count or decision detail. No current chat inbox supplies this contract.

## app-request

**Permission request** · [MobileAppActivity.tsx · Request](../src/MobileAppActivity.tsx) · [mobile-app.css](../src/styles/mobile-app.css) · E6-13

[![One private draft change with session, digest, deadline and two decision choices](../src/previews/app-request.webp)](../src/previews/app-request.webp)

- **Layout** Show the actor and originating session, decision ID, exact text, audience, server, workspace, revision, digest and expiry together. Pair Deny with Allow once. The confirmation sheet repeats the target, decision and fingerprint. Keep the receipt separate from the later outcome.
- **Interaction** Use the private draft sample or open the shared candidate in [Activity](#app-activity). Role changes clear the decision grant. The reviewer can supply the separate matching right. Cancel or Escape leaves the request pending. Recheck the five-minute deadline while the check is open. Changed, blocked, expired, already answered and offline requests cannot be decided. A lost reply offers only Check receipt. A recorded allow can then check completion and open [Memory](#app-memory). Reset the study for a new sample.
- **Production** **Proposed SP-3, SP-10** require fresh device and decision authority, an atomic one-time response and a stable receipt. **Proposed SP-8** governs the reviewed candidate. Publication also requires admin. The sample uses eligible low-risk ContextDesk changes only. The [desktop chat authority](../../docs/adr/0003-chat-bridge-permission-authority.md) and companion agent approval stay separate. No session, external, watcher or high-risk decision is sent or queued.

## app-watchers

**Watchers** · [MobileAppActivity.tsx · Watchers](../src/MobileAppActivity.tsx) · [mobile-app.css](../src/styles/mobile-app.css) · E6-14

[![Workspace enablement and the last permitted result for each watcher](../src/previews/app-watchers.webp)](../src/previews/app-watchers.webp)

- **Layout** Show the workspace, enablement and check time above a read-only list. Each row pairs a safe name with the run time and result. Keep Refresh status and notification preferences reachable.
- **Interaction** Compare enabled, disabled, empty, partial and cached states. Pausing leaves historical checks recognizable. Empty offers a return to Activity. Incomplete access never implies a zero count. Open a row to inspect its [details](#app-watcher).
- **Production** **Today** `GET /v1/watchers` supplies workspace enablement and watcher state for members and admins. **Proposed SP-7** returns only permitted summaries without raw arguments or chat destinations. **Proposed SP-4** limits unlocked offline display to an approved summary and its freshness.

## app-watcher

**Watcher details** · [MobileAppActivity.tsx · Watcher](../src/MobileAppActivity.tsx) · [mobile-app.css](../src/styles/mobile-app.css) · E6-14

[![Schedule, last check and last firing, with desktop guidance](../src/previews/app-watcher.webp)](../src/previews/app-watcher.webp)

- **Layout** Separate schedule, last run, last outcome and last firing. Put refresh and related Activity together. Explain who may start a run and where.
- **Interaction** Compare a first check, a quiet check after an earlier firing, a new match, failure, stale data and removal. Refresh updates only the observation. Follow the watcher filter in Activity. A member sees why execution is unavailable. An admin can reveal directions to Run now on desktop.
- **Production** **Today** `GET /v1/watchers/{watcher_id}` provides definition and last-run state. **Proposed SP-7, SP-9** supply safe summaries and related updates. Both roles read only. The [scope matrix](../plan/mobile-app/SCOPE.md#2-capability-matrix) keeps the run POST on desktop because it can notify others or propose a write under [ADR 0004](../../docs/adr/0004-watchers-triggers.md).

## app-incidents

**Incident briefs** · [MobileAppActivity.tsx · Incidents](../src/MobileAppActivity.tsx) · [mobile-app.css](../src/styles/mobile-app.css) · E6-15

[![INC-248 at frozen snapshot 04 with its identity, case visibility and trace link](../src/previews/app-incidents.webp)](../src/previews/app-incidents.webp)

- **Layout** Lead with the allowed brief, severity, frozen snapshot number and fingerprint. Show case visibility before any excerpt. The reviewer links to the original [companion brief](mobile.md#alert) for the #04 reading layout.
- **Interaction** Select INC-248 in Activity. Checking for #05 leaves #04 intact. Switch explicitly before the identity changes. A limited brief withholds evidence. No cases, mismatch and access loss show distinct recovery paths. Recheck [trace access](#app-trace) before revealing the event pair.
- **Production** **Proposed SP-13** independently authorizes the case, snapshot, fingerprint and excerpts. **Proposed SP-12** revalidates evidence visibility. Neither workspace role confers War Room access. Creation and case changes stay outside this reader.

## app-trace

**Trace evidence** · [MobileAppActivity.tsx · Trace](../src/MobileAppActivity.tsx) · [mobile-app.css](../src/styles/mobile-app.css) · E6-15

[![Two redacted trace events with original UTC times and the reason for the link](../src/previews/app-trace.webp)](../src/previews/app-trace.webp)

- **Layout** Identify the frozen selection, corpus revision and original clock basis. Explain the link before listing permitted events by ID, UTC timestamp and source. Keep text sufficient to read without a chart.
- **Interaction** Read the payments pool peak at 14:32:02.104 and checkout 504 at 14:32:02.481 for `8fa21d`. The 377 ms interval establishes order only. Compare timing alone, uncertain clocks, hidden events, a page gap, no matches and a changed revision. Return to the frozen selection to recheck it.
- **Production** **Proposed SP-12** supplies per-event access, redaction, stable IDs, timestamp precision, uncertainty and link reasons for one corpus revision. A case link also needs **Proposed SP-13**. Never infer causality, download raw logs or preserve evidence offline.

## app-more

**More** · [MobileAppActivity.tsx · More](../src/MobileAppActivity.tsx) · [mobile-app.css](../src/styles/mobile-app.css) · E6-16

[![Workspace tools, connection controls and local preferences in separate groups](../src/previews/app-more.webp)](../src/previews/app-more.webp)

- **Layout** Group Memory, Sources, Skills, Sync, Workspace access and switching first. Follow with Servers and accounts, Devices and Server status. Keep Notifications and App settings under This phone. End with Sign out.
- **Interaction** Open the tab sheet or its full page. Use the existing workspace and account routes. Compare a restricted grant with local settings only. Close the sheet to return to the invoking tab or follow a destination.
- **Production** **Today** the menu is local navigation. `GET /v1/sync/membership` supplies roles for a selected workspace. **Proposed SP-3** controls methods available on this device. Reauthorize each destination independently. The browser-only path has no native tabs.

## app-status

**Server status** · [MobileAppActivity.tsx · Status](../src/MobileAppActivity.tsx) · [mobile-app.css](../src/styles/mobile-app.css) · E6-16

[![Public server version and separate provider, source, import and coverage status](../src/previews/app-status.webp)](../src/previews/app-status.webp)

- **Layout** Separate server origin, version, protocol and last check from workspace readiness. Distinguish model generation, source indexing, import progress and quality coverage. Keep setup on desktop.
- **Interaction** Compare healthy, unreachable and incompatible checks. Degraded generation retains keyword search. Indexing, partial imports and a coverage gap lead to targeted follow-up through source status, watchers, permitted trace evidence or desktop directions. Neither role can edit server configuration.
- **Production** **Today** public `GET /health` supplies product, version, `cd.v1` and health. The check time is local. **Proposed SP-7, SP-9** cover authorized operational summaries. **Proposed SP-12** covers import progress and coverage for the same revision as the evidence. No provider inventory or credentials reach the handset.

## app-notify

**Notifications** · [MobileAppActivity.tsx · Notifications](../src/MobileAppActivity.tsx) · [mobile-app.css](../src/styles/mobile-app.css) · E6-12

[![Optional generic alerts and a lock-screen preview without workspace information](../src/previews/app-notify.webp)](../src/previews/app-notify.webp)

- **Layout** Show the active workspace beside one device preference. Keep the generic preview separate from confirmed delivery and the link to foreground Activity.
- **Interaction** Start off. Save or cancel a preference, check a failure or restored choice, and compare OS denial with policy restrictions. The foreground inbox remains usable. Preview a permitted alert. Cancel unlock to keep all titles and counts hidden, then unlock to recheck the destination. Changing workspace selects its own preference.
- **Production** **Proposed SP-9** provides per-workspace preferences and opaque references. **Proposed SP-3** checks the bound installation, account, grant, membership and destination after local unlock. Permission and delivery are simulated. A notification never carries a decision action.

## app-settings

**App settings** · [MobileAppActivity.tsx · Settings](../src/MobileAppActivity.tsx) · [mobile-app.css](../src/styles/mobile-app.css) · E6-17

[![Phone appearance choices, enlarged-text sample, local lock and links to account controls](../src/previews/app-settings.webp)](../src/previews/app-settings.webp)

- **Layout** Keep Follow system, Light and Dark together. Place a live text preview beneath Larger text. Separate lock policy from offline storage, server and device links and the About sheet.
- **Interaction** Follow the gallery appearance as the simulated system or override this phone only. Preview 125% text in addition to browser scaling. Turn optional lock on or off. Lock now covers protected routes even after a hash change. Cancel unlock keeps the cover. Required lock cannot be weakened. About separates the sample app build from server product, version and protocol.
- **Production** **Today** appearance, text scaling and the preview build are local. `GET /health` supplies the product, protocol and server version. Installation identity requires **Proposed SP-1**. **Proposed SP-3, SP-4** bind minimum protection and offline access to the grant and host policy. The device check is a simulation with no native calls.

## app-cache

**Offline cache** · [MobileAppActivity.tsx · Cache](../src/MobileAppActivity.tsx) · [mobile-app.css](../src/styles/mobile-app.css) · E6-17

[![Per-workspace opt-in, offline time limit and explicit removal of approved summaries](../src/previews/app-cache.webp)](../src/previews/app-cache.webp)

- **Layout** Name the workspace and host above opt-in, policy, time limit and last successful update. Display Available until on every usable summary. Show the exclusions and clear action together.
- **Interaction** Compare default off, prohibited, empty, available, expired, cleared and invalidated. Limit the sample to 30 minutes or one hour from the 09:38 UTC update. Cancel or confirm removal for this workspace. Clearing turns off offline reading. Expiry and a role change remove the copy. Keep private notes and server content separate.
- **Production** **Proposed SP-3, SP-4** enforce eligible scopes, local unlock, host-defined maximum duration, invalidation and retractions. Only approved summaries can survive disconnection. Keep evidence, raw logs, pending decisions and private notes out. The gallery holds only in-memory sample state and simulates time from 09:41 UTC.

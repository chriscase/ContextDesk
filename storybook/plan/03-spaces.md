# Spaces, browser access and deployment

Start on one computer with no account. Add a private host for access away from that computer, then join a team or organization without combining their data. A hosted Personal space is an explicitly created, single-member workspace. Existing device-only personal memory never syncs.

The accepted decision in `docs/adr/0002-server-authoritative-sync.md` and the current wire contract in `docs/PROTOCOL.md` anchor this work. The Rust research server, War Room service and optional GrokPtah agent host each retain their own authority. These stories propose a common experience while keeping existing desktop installations and server clients usable.

## E3-01 Pick a starting point without a configuration file
- **Story** As a first-time user, I want to start locally, try a sample, join a server or prepare my own so I can reach useful work quickly.
- **Screens** #setup #welcome #join #server #command #service
- **Fit** Extend
- **Owner** Desktop startup and onboarding
- **Depends** E1-01, E1-02, E1-06
- **Today** `docs/help/getting-started/first-run.md` covers local desktop setup. `desktop/src/components/settings/AiSetupWizard.tsx` handles models. `collab/web/src/SetupWizard.tsx` is a separate host flow.
- **Change** Offer four entry choices on a clean install. Start offline with a disposable sample workspace, or hand local setup to the existing folder and model flow. Keep setup progress per product and profile. Open GrokPtah through its own launcher without starting either product's services for the other.
- **Acceptance** 1. An offline user reaches a cited sample result in under five minutes with no keys or stack setup. 2. Back and restart preserve nonsecret choices. 3. Existing users keep their last workspace and can reopen setup from Settings.
- **Verify** Time a scripted clean install and returning-profile run on Windows, macOS and Linux. Assert zero external requests on sample launch.
- **Rollout** Add an optional startup route. Retain the current first-run wizard and previous profile preference.

## E3-02 Identify each host and its capabilities
- **Story** As a user with home and work servers, I want to verify the destination before signing in so my credentials and requests stay with the intended host.
- **Screens** #join #server #spaces #web
- **Fit** New
- **Owner** Rust server, desktop transport and deployment gateway
- **Depends** E1-04, E3-01
- **Today** `crates/cd-server/src/main.rs` exposes health and authenticated membership. `collab/deploy/README.md` describes a separate HTTP service behind TLS. Neither provides a combined host identity.
- **Change** Publish a versioned discovery document with stable installation ID, canonical HTTPS origin, protocol ranges, login methods and supported features. Keep workspace names and user details behind authentication. Verify TLS, origin and service identity before credentials. Persist host ID separately from its display alias. Isolate the existing local development mode.
- **Acceptance** 1. A valid host offers only advertised clients and actions. 2. Unknown versions, changed identity, insecure remote addresses and offline hosts have distinct recovery steps. 3. Redirects cannot transfer login data to a different origin.
- **Verify** Contract-test two hosts with the same display name, a certificate renewal and a changed installation at a known address.
- **Rollout** Ship discovery before requiring it. Keep existing explicit server configuration available for legacy clients.

## E3-03 Prepare a private or organization installation
- **Story** As an operator, I want the wizard to choose safe storage and identity defaults so I can review a deployment without writing configuration by hand.
- **Screens** #setup #server
- **Fit** Extend
- **Owner** Deployment tooling and War Room setup
- **Depends** E3-02
- **Today** `collab/server/src/modules/setup/claim.ts` and `deployment-config.ts` cover owner claim and drafts. `collab/deploy/docker-compose.example.yml` deploys War Room. `docs/DEV.md` describes separate Rust server configuration.
- **Change** Claim the installation once through a host-owned bootstrap. Generate a revisioned, redacted plan with distinct service listeners, ingress address, secret references and storage paths. Private defaults to single-node SQLite and local identity. Organizations use PostgreSQL with separate migration and runtime roles, verified LDAP transport and explicit group mapping. War Room evidence stays on disk or a designated bucket. Each research workspace retains its own SQLite memory.
- **Acceptance** 1. A fresh private host needs no directory. 2. Invalid paths, port collisions or unavailable references identify the failing field. 3. An obsolete draft or second claimant cannot replace the active plan.
- **Verify** Exercise both deployment profiles, competing claims and interrupted preparation. Scan rendered summaries and logs for fixture secret values.
- **Rollout** Introduce dry-run plans first. Leave hand-managed deployments unchanged.

## E3-04 Install only a reviewed plan and verify readiness
- **Story** As an operator, I want startup to tell me exactly what failed so I can retry without repeating migrations or inviting people too soon.
- **Screens** #server
- **Fit** New
- **Owner** Installer, service supervisors and storage maintainers
- **Depends** E3-03
- **Today** `collab/server/src/doctor-cli.ts` validates configuration without live probes. `collab/server/src/db/migrate.ts` and `sqlite.ts` handle database initialization. The current setup wizard leaves installation and restart to the operator.
- **Change** Bind confirmation to the plan digest. Journal backup, schema changes, configuration activation and service startup under one installer lock. Start on loopback behind HTTPS. Distinguish process health, storage readiness, sign-in verification and a scoped evidence round trip. Record remediation and the last safe restart stage.
- **Acceptance** 1. Failed migration prevents application startup. 2. A running process with unavailable evidence storage cannot issue invitations. 3. A second run resumes completed steps without duplicate records. Optional agent failure leaves research available.
- **Verify** Interrupt each step in a disposable deployment. Check filesystem and bucket failures, denied login, worker identity collisions and reapplication of the same plan.
- **Rollout** Qualify container installation first. Offer native services after equivalent tests. Restore the previous compatible deployment and verified snapshot on failure.

## E3-05 Give each space an explicit owner and permissions
- **Story** As an administrator, I want to create private, team and organization spaces so the right people can find information without receiving unrelated access.
- **Screens** #spaces #members #team
- **Fit** Extend
- **Owner** Research authorization and workspace administration
- **Depends** E3-02
- **Today** `crates/cd-server/src/main.rs` implements workspace membership and admin or member keys. War Room uses separate roles and capabilities in `collab/server/src/modules/authz`.
- **Change** Add durable principal and group membership with stable space IDs, a policy revision and owner. Keep readers and contributors within the existing member ceiling. Contributors submit proposals for review. Only admins publish shared memory. Organization visibility reveals the approved directory label and owner. Check underlying source authorization separately. Revalidate every operation, including queued work, against current policy.
- **Acceptance** 1. A new space starts restricted to its creator. 2. Directory discovery alone exposes no sources, counts or snippets. 3. Changing roles requires a reviewed diff and records an audit result. Prevent removal of the final owner. 4. War Room permissions remain independent.
- **Verify** Matrix-test roles, group removal, competing edits, guessed IDs and a reader attempting direct mutation.
- **Rollout** Import legacy admin and member mappings conservatively. Leave new grants empty until explicitly approved.

## E3-06 Join with a revocable invitation and approve one device
- **Story** As a member, I want to check my host and device before connecting so a forwarded invitation cannot grant access on its own.
- **Screens** #join #server #members #pair #sync
- **Fit** New
- **Owner** Host identity service and enrollment clients
- **Depends** E3-04, E3-05
- **Today** `docs/PROTOCOL.md` describes bearer membership and process-lifetime chat approval pairing. That pairing has a narrower purpose than general account enrollment. `crates/cd-core/src/keychain_store.rs` supplies host-side secret storage.
- **Change** Issue single-use invitations bound to host, intended identity, space, maximum role and expiry. Persist only the verifier. After authentication, bind the device challenge to the client, origin and requested scopes. Show a matching phrase on an independently trusted console. Issue revocable device credentials through the OS keychain or a browser session after separate approval.
- **Acceptance** 1. Waiting, denied, cancelled, expired, used and revoked requests reveal no workspace contents. 2. Two simultaneous redemptions produce at most one grant. 3. The device cannot approve its own pending request.
- **Verify** Use two isolated clients, a fake clock and a restart between approval and acknowledgement. Check URLs, logs and browser storage for credentials.
- **Rollout** Enable new device enrollment per host. Preserve existing CLI keys and chat approval behavior.

## E3-07 Switch between local and hosted spaces safely
- **Story** As someone working across several organizations, I want each space to remember its own context so a draft or citation never appears under the wrong identity.
- **Screens** #spaces #home #personal #scope #sync
- **Fit** Extend
- **Owner** Desktop shell, Rust configuration and profile storage
- **Depends** E1-03, E3-05, E3-06
- **Today** `desktop/src/components/settings/WorkspaceSection.tsx` concerns local roots. `docs/DEV.md` documents device-local personal memory and workspace-specific server storage.
- **Change** Namespace navigation, drafts, sessions, citations, caches and permission requests by installation, account and immutable space ID. Represent this device with its own local profile. Refresh membership on activation. Cancel stale subscriptions and reject late results from earlier profile generations. Allow simultaneous saved connections with independent keychain references.
- **Acceptance** 1. Two hosts can both name a space Engineering. Switching restores only the selected draft. 2. A disconnected work host leaves private and local spaces usable. 3. A hosted Personal space starts empty. Nothing reads or uploads existing personal memory automatically.
- **Verify** Race delayed search results, reconnects and account changes. Confirm the correct scope after restart and after removing one host.
- **Rollout** Preserve all legacy data in the original device profile. Allow reverting to the local-only switcher.

## E3-08 Search several approved spaces on one host
- **Story** As a team member, I want to search Engineering and Company together so I can compare guidance and verify which source supports each answer.
- **Screens** #scope #ask #research #web
- **Fit** Extend
- **Owner** Research service and citation inspector
- **Depends** E3-07
- **Today** `crates/cd-core/src/research.rs` and `crates/cd-server/src/main.rs` provide bounded research and per-workspace authorization. Existing research calls target a single workspace.
- **Change** Accept an explicit bounded list of space IDs on one installation. Check policy and source access before each read. Run separate retrieval budgets and merge authorized excerpts with host, space, source and revision in every citation. Validate the model destination against all selected policies. Recheck access when opening citations and before sharing.
- **Acceptance** 1. No selection means no query. Changing selection clears stale answers. 2. Cross-host scope is refused. 3. A failed source is identified without disclosing inaccessible content. Partial retrieval requires a visible decision before synthesis. 4. Block mixed results when no common model destination is allowed.
- **Verify** Seed same-named documents and restricted passages across two hosts. Assert no denied text enters requests, saved history or citations.
- **Rollout** Begin with single-space read-only search and advertise combined search separately.

## E3-09 Pull approved memory into an encrypted offline cache
- **Story** As a desktop user, I want recently approved notes available during a connection loss so I can continue working within the access period my host permits.
- **Screens** #sync #spaces #memory
- **Fit** Extend
- **Owner** Rust desktop sync worker and memory storage
- **Depends** E3-07
- **Today** `docs/adr/0002-server-authoritative-sync.md` describes the pending desktop worker. Historical epic #287 is closed. `crates/cd-server/src/main.rs` implements membership and paged changes. `crates/cd-core/src/memory/sqlite_store.rs` implements local storage.
- **Change** Require both host permission and explicit device opt-in. Store only allowed workspace notes in an encrypted per-profile cache with OS-protected keys. Apply each complete page and its updated_at, rev and id cursor atomically. Preserve supersession links and retractions. Show freshness and the expiry of a host-issued offline lease.
- **Acceptance** 1. A failed page leaves the previous cursor intact. 2. Reconnecting after a retraction hides the stale note. 3. Expired or unverifiable leases lock cached reads. 4. Raw logs, provider credentials, private conversations and personal memory are absent from sync.
- **Verify** Replay equal-timestamp pages, crash mid-commit and simulate clock rollback, lost keys and cache deletion.
- **Rollout** Start with opt-in pull only. Drop and rebuild this disposable cache independently of local data.

## E3-10 Queue confirmed changes and reconcile conflicts
- **Story** As an authorized editor, I want to review conflicting versions after reconnecting so an offline change cannot silently replace someone else's work.
- **Screens** #sync #memory #members
- **Fit** Extend
- **Owner** Desktop sync worker and server mutation journal
- **Depends** E3-09
- **Today** `docs/PROTOCOL.md` specifies admin-only apply, revision comparison and per-mutation outcomes. `crates/cd-server/src/main.rs` persists retry results in a sync journal.
- **Change** Queue confirmed workspace edits with stable mutation ID, origin, base revision, client timestamp and revision. Revalidate membership on reconnect, pull first and batch at most 100 operations. Distinguish applied, duplicate, conflict, rejected, missing and indeterminate results. Compare server and draft side by side. Keeping both creates a separate approved note with provenance.
- **Acceptance** 1. Lost acknowledgements reuse the original ID without duplicate writes. 2. Indeterminate results force a pull before any new intent. 3. A downgraded writer sees a blocked draft. No automatic promotion to admin occurs. 4. Conflict resolution preserves revision history.
- **Verify** Restart during apply, inject clock skew, supersede one base on two devices and replay mixed outcomes.
- **Rollout** Enable pushes independently of pulls. A rollback pauses the queue and preserves unresolved drafts.

## E3-11 Publish selected knowledge with retention and agent limits
- **Story** As a space owner, I want to share a reviewed answer or runbook without exposing private conversations or granting an agent broad access.
- **Screens** #members #memory #scope #web #knowledge
- **Fit** New
- **Owner** Space policy, publication service and agent adapter
- **Depends** E3-05, E3-08
- **Today** `docs/DEV.md` covers shared memory publication and audit. `crates/cd-core/src/memory/facade.rs` separates personal records. Memory sync does not publish an entire conversation or establish GrokPtah delegation.
- **Change** Create a distinct publication containing approved excerpts, provenance, eligible audience, retention deadline and policy revision. Preview redactions and destination before acceptance. Authorize the source and destination separately. Give a named agent an expiring read grant for approved runbooks only, with no credentials, private chats or write capability. Recheck the grant per retrieval.
- **Acceptance** 1. Private history stays with its author. 2. Expired records disappear from search, shared history and offline refresh. 3. Revoking one grant stops further retrieval without changing human membership. 4. Missing authorization blocks publication.
- **Verify** Test retention with a fake clock, permission changes during review, citation reopening and an unrelated agent identity.
- **Rollout** Release human publication first. Keep all agent grants disabled by default.

## E3-12 Open the same hosted workspace from a browser
- **Story** As a browser-only user, I want to sign in, search and inspect citations so I can use shared knowledge without installing a desktop client.
- **Screens** #web #join #scope #war
- **Fit** New
- **Owner** Web client and same-origin session gateway
- **Depends** E1-02, E3-06, E3-08
- **Today** `collab/web/src/protected-api.ts` handles same-origin cookies and CSRF for War Room. `docs/PROTOCOL.md` describes Rust server research and streaming. The hosted knowledge client is proposed.
- **Change** Serve a browser shell under the trusted origin. Keep upstream service credentials server-side. Bind secure HTTP-only sessions to principal, host and device. Use origin and CSRF checks for mutations. Stream host-authorized answers and expose only readable sources. Open War Room through its own session and permission checks.
- **Acceptance** 1. An invited user completes a cited search entirely in a browser. 2. Local folders, keychain actions and desktop caches never appear as hosted sources. 3. Session expiry cancels streams. Sign-out clears in-memory data and rejects stale tabs and deep links.
- **Verify** Test two browser contexts, revoked membership during streaming, keyboard navigation and widths of 390, 768 and 1440 pixels.
- **Rollout** Start with hosted reads and a sign-out path. Keep existing War Room routes independently deployable.

## E3-13 Bring supported desktop workflows to the web
- **Story** As a team user, I want familiar tools and clear capability limits on every device so I can continue an investigation without relearning navigation.
- **Screens** #web #ask #archive #sources #logs #war #review
- **Fit** Extend
- **Owner** Shared React surfaces, client contracts and host adapters
- **Depends** E3-11, E3-12
- **Today** `packages/client/src/engine.ts` defines transport-neutral import and triage contracts. `packages/client/src/conformance.ts` tests adapters. War Room already provides an investigation-scoped log workbench in `collab/web/src/LogWorkbench.tsx`.
- **Change** Share presentation and typed operations across Tauri and HTTP clients. Add capability discovery for hosted chat history, source inspection, log import, analysis, comparison, publishing and decisions. Bind every continuation and approval to account, workspace and request. Require a reviewed upload for local evidence. Offer a desktop handoff for device-only workflows.
- **Acceptance** 1. Supported browser and desktop actions produce equivalent evidence IDs and decisions on the same snapshot. 2. Unsupported features explain the missing capability. 3. Cancelling an upload publishes nothing. Reconnecting cannot resubmit a confirmed decision.
- **Verify** Run shared adapter conformance, cancellation and stale-approval tests against both transports with synthetic fixtures.
- **Rollout** Activate verified features one at a time. Retain read-only web access when capabilities disappear.

## E3-14 Revoke a lost device and audit the outcome
- **Story** As an owner, I want to revoke one device and understand remaining exposure so I can respond to loss without disrupting other work.
- **Screens** #sync #members #join #web #pair
- **Fit** New
- **Owner** Identity service, audit and desktop cache worker
- **Depends** E3-06, E3-09, E3-10, E3-12
- **Today** `crates/cd-core/src/audit.rs` records scrubbed audit entries. Existing server key roles and process-lifetime chat pairings do not provide a durable device inventory.
- **Change** Track per-host device identity, last observed activity, scopes, grant revision and offline expiry. Show exactly what will stop. On confirmation, revoke refresh rights, end online sessions and reject pending writes for that grant. On reconnect, purge cached keys and derived data for the affected profile. Retain a minimal revocation receipt.
- **Acceptance** 1. The next online request fails and active subscriptions close. 2. Disconnected clients show the remaining offline window. Never claim remote erasure before confirmation. 3. Another server, another device and device-local memory remain unaffected. Revocation survives restart.
- **Verify** Exercise two hosts and three clients, revoked offline queues, partial purge, duplicate revocation and secret-free audit review.
- **Rollout** Introduce device inventory before allowing durable enrollment. Keep a recovery path for the last administrator.

## E3-15 Recover hosted data without merging installations
- **Story** As an operator, I want a tested recovery path so an upgrade or host replacement cannot silently separate evidence from its investigation.
- **Screens** #server #sync #spaces
- **Fit** New
- **Owner** Deployment tooling and storage operators
- **Depends** E3-04, E3-10, E3-14
- **Today** `docs/adr/0006-s3-object-storage.md` and `collab/deploy/README.md` distinguish storage selection from migration. `crates/cd-core/src/workspace_backup.rs` supports an export path. A workspace export cannot reconstruct the entire installation.
- **Change** Coordinate a consistent snapshot of each authoritative database, memory journal, audit chain and evidence manifest. Verify schema and byte digests in an isolated restore. Keep credentials outside archives. Require distinct confirmation for cutover, preserve the previous installation until verification and invalidate stale sync cursors and enrollment grants on identity change.
- **Acceptance** 1. Missing evidence or a failed integrity check blocks cutover. 2. Restored memberships and retractions match the checkpoint. 3. Clients require re-enrollment on a replacement authority. 4. Optional agent runtime homes follow their separate single-writer recovery procedure.
- **Verify** Restore fixtures for SQLite and PostgreSQL, interrupt a staged upgrade and rehearse return to the old host.
- **Rollout** Ship restore verification before live cutover. Never select a new evidence backend as an implicit data migration.

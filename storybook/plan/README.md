# From prototype to working software

**Start with one local question and one persistent agent.** A new user should be able to open ContextDesk without an account, ask how to request GitHub Copilot, inspect the source and choose whether to remember it. A GrokPtah user should be able to schedule a private daily brief without installing ContextDesk. Each workflow needs to remain useful if the other application is absent.

Five GitHub epics track the first 65 stories. The [Mobile app](06-mobile-app.md) adds 17 proposals for a ContextDesk-only client. Each linked story is an implementation proposal. The source survey covers [ContextDesk at 9c8ce82](https://github.com/chriscase/ContextDesk/tree/9c8ce8250fadd020123da1874cb7e9e46eb8e1be) and [GrokPtah at ab444e9](https://github.com/chriscase/GrokPtah/tree/ab444e960fd215aff654161fcf3a1168666cc07d). A story tagged **Extend** has relevant code to build on. **New** requires a missing capability. Neither tag indicates how much work is complete. Proposed acceptance tests describe the future products. The Storybook tests exercise synthetic examples.

## Six epics

| Epic | Stories | Extend | New | Review question |
| --- | ---: | ---: | ---: | --- |
| [E1 · Design foundations](01-foundations.md) | 8 | 7 | 1 | Can each app ship independently with consistent controls and accessible states? |
| [E2 · ContextDesk](02-contextdesk.md) | 15 | 13 | 2 | Can a user trace an answer to its source, preserve it and share only reviewed evidence? |
| [E3 · Spaces, web and setup](03-spaces.md) | 15 | 8 | 7 | Can a user choose local, private or shared access and predict who sees each change? |
| [E4 · GrokPtah](04-grokptah.md) | 15 | 13 | 2 | Can a long-running agent work within a budget, stop safely and explain what happened? |
| [E5 · One mobile companion](05-mobile.md) | 12 | 5 | 7 | Can a phone connect to either host, verify an action and reconcile its receipt? |
| [E6 · Mobile app](06-mobile-app.md) | 17 | 12 | 5 | Can a member verify a server, trace a claim to an authorized passage and tell what a decision actually changed? |
| **Total** | **82** | **58** | **24** | |

Open the [Storybook](../README.md) at `#plan`. Select any row to get a shareable fragment such as `#plan/E4-12`. Filter by epic, change type or text. The screen links open real interactive studies. **Stories** in the review strip returns the related work, also addressable as `#plan/screen-builder`. Download a story as Markdown or export the complete graph as JSON. Downloads stay local.

Use the **Mobile app** filter or open `#plan/E6-01` to start the [connection and workspace plan](mobile-app/SCREENS.md). The [JSON export](../src/Plan.tsx) retains five tracking groups. The E5 group includes E6 subgroup metadata and the 17 items with `epic` set to `E6`. Each story keeps its own ID and dependencies.

### GitHub tracking

- [E1 · Design foundations](https://github.com/chriscase/ContextDesk/issues/1229)
- [E2 · Desktop and investigations](https://github.com/chriscase/ContextDesk/issues/1230)
- [E3 · Hosted Spaces and setup](https://github.com/chriscase/ContextDesk/issues/1231)
- [E4 · Agent operations and builder](https://github.com/chriscase/GrokPtah/issues/633)
- [E5 · Mobile companion](https://github.com/chriscase/ContextDesk/issues/1232)
- [E6 · Mobile app](06-mobile-app.md) has no tracking issue. See the [server prerequisites](mobile-app/SCOPE.md#5-server-prerequisites) before planning native work.

Before scheduling work, match each story to the current issue tracker and release branch. Use the [closed sync epic](https://github.com/chriscase/ContextDesk/issues/287) for historical context. Reuse active work in [shared clients](https://github.com/chriscase/ContextDesk/issues/826), [GrokPtah agent platform](https://github.com/chriscase/GrokPtah/issues/301) and [GrokPtah desktop](https://github.com/chriscase/GrokPtah/issues/308). Story IDs are local planning references. No external issues are created by the gallery.

## Delivery order

Build each stage behind a reversible switch. Follow the explicit prerequisites in each story. The stages below add integration checks where a feature crosses team or repository boundaries. They describe release order, so independent teams can prototype earlier with fixtures.

| Stage | Work | Exit test |
| --- | --- | --- |
| 1 · Shared language | Begin E1-01 and E1-04 in parallel. Complete the navigation, accessibility, setup, error and visual contracts through E1-08. | Package each product independently. Compare both themes at phone, laptop and wide sizes. An unknown host capability stays disabled. |
| 2 · First useful session | E3-01 and E2-01 through E2-07. In parallel, E4-01 through E4-06 bring up the separate agent host and permission review. | On a clean machine, reach a cited sample in under five minutes offline. In a configured profile, inspect a real passage, exclude its source and repeat. An edited memory becomes recallable only after acceptance. GrokPtah reconnects without starting duplicate work. |
| 3 · Specialist work | E2-08 through E2-15 and E4-07 through E4-14. Give research jobs and coding jobs the same lifecycle. | A CLI event ID opens the matching raw log record. A teammate sees a frozen, redacted brief. A daily agent stops at its first budget limit. Its proposed change stays isolated. |
| 4 · Hosted access | E3-02 through E3-15. Prefer read-only membership, retrieval and browser sessions before offline writes. Exercise revocation and restore before general release. | Pair two desktops, interrupt a sync page, change access and recover. Work and private hosts remain isolated. A browser-only member can check a citation without installing desktop software. |
| 5 · Optional handoff and phone reads | E4-15 integrates with E2-15. E5-01 through E5-08 can begin independently with sample adapters. For live reads require E3-05 through E3-08 on a ContextDesk host or E4-02 and E4-04 on a GrokPtah host, plus E5-02 and E5-03 on each paired host. | Pair only one product. Verify zero traffic to the other. A reviewed evidence transfer arrives as a proposal with source attribution. Disconnect and reconnect while following a run. |
| 6 · Phone changes | E5-09 through E5-12. Require the host permission gate in E2-04 and E3-10 for note changes, or E4-06, E4-07 and E4-10 for agent actions. | Revoke a phone, replay a receipt, change the proposed command, expire a request and disconnect during confirmation. No stale action executes. A lost response can be reconciled by request ID. |

The [Mobile app stories](06-mobile-app.md) have a separate rollout path. E6-03 can build on the existing single-operator browser gateway. Native reads require a verified installation, an owner invitation and scoped grants (SP-1 through SP-3). Check the prerequisites in each story before adding cached summaries, verified citations or one-time decisions. The companion keeps its own product grants.

## Decisions that protect existing installations

- **Retain Tauri.** The desktop owns local files, native credentials and offline interaction. The browser uses authorized server operations. Share UI primitives and typed contracts where practical. Offer a desktop handoff for local-only capabilities. Keep the existing War Room a separate collaboration service with its own membership and case history.
- **Give personal data two clear homes.** Current device-only memory stays local. A hosted Personal space is a new single-member workspace. Publishing an item there requires explicit selection and confirmation. Team and organization spaces can share a host. Intersect access and model policies for each multi-space question. Do not merge search results across installations by default.
- **Reuse the server as sync authority.** Use [ADR 0002](../../docs/adr/0002-server-authoritative-sync.md) and [the protocol](../../docs/PROTOCOL.md). Membership, paged changes and admin-only apply already exist. The desktop pull worker, encrypted cache, offline lease and conflict review require work. Preserve the server's mutation journal and version order. The War Room investigation planner handles different data.
- **Keep GrokPtah independently useful.** A service can stay up while the laptop sleeps. Each attempt has a time limit, scope, budget and cancellation path. A long-running agent is a durable identity with a schedule of finite attempts. The [read SDK](https://github.com/chriscase/GrokPtah/blob/ab444e960fd215aff654161fcf3a1168666cc07d/docs/AGENT_SDK_READ_SEAM.md) supports observation. Add scoped, revocable host grants before enabling phone mutations. Existing operator credentials are too broad for a companion.
- **Separate plan access from API billing.** Offer an authorized local engine or explicit API billing first. Only expose a subscription flow for verified provider, deployment and account combinations. Stop visibly at a limit. See [provider research and links](../DIRECTION.md#provider-options-to-investigate).
- **Make migration reversible.** Keep the old shell, existing profile IDs, original memory store and current deep links available during adoption. Introduce new host fields additively. If a feature is disabled, preserve queued work for explicit review, remove its ability to execute and keep prior records inspectable.

## Working with a story

Start with the user outcome and source references. Verify current behavior, then turn each numbered criterion into an observable test. Record a baseline and changed screenshot, a failure case, the relevant host test and a short rollback exercise. Keep issuer identity, source permissions and side effects under host enforcement. A passing UI fixture alone cannot establish any of those properties.

The six numbered Markdown files are the source for the interactive plan. Keep the ten existing fields on single lines, use registered screen fragments and refer to earlier dependencies by ID. The browser suite checks the exported graph for duplicate IDs, missing or forward dependencies, and orphan screens. The `Verify` field names proposed production tests.

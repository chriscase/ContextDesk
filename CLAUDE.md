## CI run policy (standing rule)

CI must never run its full suite on every push. A push to a branch that is not a promotion branch runs only the lightest fast checks: unit tests and lint at most.

Heavy suites, emulator jobs, end-to-end tests, and the full quality, consumer, export and audio gates run only at ready-for-merge or promotion events. Those events are a pull request marked ready to merge with the `ready-for-merge` label, a promotion pull request into main, integration or staging (for example integration to main), and a merge to main. This is the tiered CI Chris approved on December 11, 2026, based on the 7-day CI audit. Don't add a workflow, job or trigger that breaks it.

No CI gate may depend on Chris doing anything by hand. Every gating check must be automated, deterministic and fast. Labels that agents apply, such as `ready-for-merge`, count as automated. Real-phone and other hands-on testing happens outside CI and never blocks a merge or promotion.

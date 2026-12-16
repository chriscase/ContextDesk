# Read-only browser workspace

Search a configured ContextDesk index from a browser, inspect the matching lines and compare two approved workspaces on one server. The browser talks to a small Node gateway. The gateway uses the [existing cd-server HTTP API](../crates/cd-server/src/main.rs). It has no model calls or write tools. War Room continues to run as a [separate service](../collab/web/).

**One operator per gateway.** The private terminal and browser belong to the same person. A code gives its bearer access to the selected indexes under the operator's key. Never distribute codes to other users or place them in URLs. Invitations, device approval, team sign-in and remote session management still need their own identity and authorization service.

## First run

For a new local folder, use the [review-first setup guide](SETUP.md). It creates a private server configuration only after confirmation. The gateway needs Node.js 22.18+ or 24, an interactive terminal and this checkout. There are no runtime npm dependencies. Opening the HTML file alone cannot establish a session.

For an existing [configured server](../docs/DEV.md#cd-server-headless), choose a dedicated member key with access only to the intended indexes. Verify the origin and the owner of the server process before starting. A local no-key server is refused. Use a private Bash terminal at the repository root. Replace the example origin and exact, case-sensitive workspace IDs. Keep shell tracing off.

```bash
set +x
read -rsp 'Server member key  ' member_key
printf '\n'
CONTEXTDESK_WEB_TOKEN="$member_key" \
CONTEXTDESK_WEB_UPSTREAM=http://127.0.0.1:8787 \
CONTEXTDESK_WEB_SPACES=engineering,company \
node web/server.mjs
unset member_key
```

1. Open [the local gateway](http://127.0.0.1:4312). Enter the one-use code from the terminal within five minutes. It is consumed on the first valid submission even when the server subsequently refuses access.
2. Check the index host, workspace and role. Search by keyword. **Sources** groups matching passages by their original file within each workspace. Source numbers are temporary and meaningful only within this result.
3. Optionally select **Compare with**. The same query goes to both named indexes. Changing either selection erases the prior search. The gateway requests up to 12 passages for one index or six for each of two. Each retains its own ordering and match scores. If either request fails or loses access, neither result is displayed.
4. **Sign out** clears the tab, notifies other open tabs and revokes the server session. Press Enter in the terminal to revoke and issue another code. Stop the gateway with Ctrl+C. Both layouts cover private content while hidden and revalidate on return. Open tabs check the original session and workspace roles every 20 seconds while visible. Any changed grant, failed check or expiration clears that view. A suspended browser may delay those checks. A terminal rotation cannot remotely erase already delivered text. If sign-out cannot be confirmed, revoke from the terminal.

## Phone layout

To use the [Expo web client](../mobile/README.md#hosted-phone-layout) with the same single-operator session, build a trusted checkout first. Run these commands from the repository root.

```sh
npm ci --prefix mobile
npm run build --prefix mobile
```

Add `CONTEXTDESK_WEB_COMPANION=1` alongside the other environment variables when starting the gateway. Select **Open phone layout** in the signed-in browser or visit `/companion/` on the same origin. A fresh browser needs a new one-use code, which replaces the previous session. To switch back, open `/`. Each view starts with an empty query.

The host serves one Expo JavaScript entry and three Inter fonts, pinned in memory until restart. It constructs the HTML itself. It does not serve the export directory, its metadata or source maps. The phone document allows generated inline styles. Scripts still require the same origin. **Only enable an export you built and trust.** The filename and compatibility checks cannot authenticate JavaScript. Restart the gateway after rebuilding. Without this option the route and all mobile assets are disabled.

Loopback on a phone points to the phone itself. For access from another device, use a private network and a dedicated trusted HTTPS reverse proxy as described below. Keep the gateway and upstream listeners private. This option only enables browser search. It does not pair a native device, sync notes or grant agent access.

## Trust boundary

- The listener binds only to 127.0.0.1. The default is port 4312. Change it with `CONTEXTDESK_WEB_PORT`. Only use loopback HTTP on a trusted machine. Browser cookies are shared across ports on the same hostname. Avoid other local applications on that hostname while signed in.
- The upstream and optional `CONTEXTDESK_WEB_ORIGIN` must be canonical origins without paths, trailing slashes, credentials or queries. Remote origins require HTTPS. If using an existing trusted TLS reverse proxy, give this client a dedicated origin, preserve the exact Host and Origin headers and disable caches and request-body logging. Do not expose a shared operator session publicly.
- The product and protocol from public `GET /health` must match the checkout and `cd.v1`. An anonymous `GET /v1/sync/membership` must return 401 before a member credential is used. Compatibility checks cannot identify a replacement installation at the same address. Use a trusted upstream. Redirects are rejected.
- A 30-minute, non-renewing, HttpOnly, SameSite=Strict session cookie is Secure and host-prefixed over HTTPS. API requests require an application header. POST also checks the exact origin and JSON type. Search, logout, background checks and suspended page restores require the original session generation. A new page may resume the active browser cookie. The long-lived credential is confined to the gateway and upstream. As with other environment secrets, protect the operator account and process environment.
- Workspace IDs that would produce indistinguishable labels after whitespace and Unicode normalization cannot be configured together. Every search intersects explicit IDs with authenticated membership before and after `POST /v1/search`. The browser receives only approved workspace names and roles, the index origin, filenames, line ranges, up to 240 characters from each indexed passage, local source numbers and scores. **Excerpts can contain sensitive information.** Only index material that the holder of this key should read. There is no additional per-document redaction, revision lookup, answer synthesis, local file opener or durable transcript.
- Shut down the gateway to disable this route. Rotate the upstream credential separately if it may have been exposed. The setup helper never modifies an existing installation.

## Automated verification

From the repository root run `node --test web/server.test.mjs web/setup.test.mjs web/companion.test.mjs`. For the full browser exercise, install development dependencies with `npm ci --prefix storybook` and run `node --test web/*.test.mjs`. Set `CHROMIUM_PATH` if needed. Set `WEB_SCREENSHOT_DIR` to an output directory for synthetic captures. The tests use disposable directories, a real loopback gateway and simulated upstream replies. They do not require a member key or running Rust server.

After building the phone layout, run the same Chromium tests against **both** shells.

```sh
TEST_HOSTED_COMPANION=1 node --test web/*.test.mjs
```

For a separate POSIX integration check, install the same Storybook dependencies, build the phone layout, then run the following from the repository root.

```sh
cargo build --locked --bin cd-server
node --test web/live-server.mjs
```

Set `CONTEXTDESK_TEST_SERVER` to the absolute executable path if using a custom target directory. The test creates a private temporary root, confirms the setup plan, starts its own Rust server and gateway on loopback, checks a cited phrase in each layout and signs out. It signs in again, restarts the server with a different member key and checks that the old view loses access. It uses only a generated credential and one synthetic document. No operator token, live index or model is required.

# Search one local folder from a browser

Use an installed `cd-server` on your own computer with Node.js 22.18+ or 24 and a
POSIX shell. Run these commands from the repository root. No package install,
provider account, model, or API key is required for search.

## 1. Review the folder and storage

Choose an existing folder containing only documents you want to make searchable,
including its subfolders. Replace the example path with yours.

```sh
node web/setup.mjs --root "$HOME/Documents/Runbooks"
```

This prints a plan and a confirmation command. It checks directory metadata
without reading document contents, writing files, contacting a server, or
testing ports. The plan uses one workspace named `personal`, one `member` key
and disabled watchers.

The default storage location is a **new** `$HOME/.cd-web` directory. To choose a
different location, add `--dir "$HOME/.cd-web-personal"` before review. Use a
local filesystem that enforces POSIX permissions. The parent must already exist,
belong to you, and deny group and public writes. The helper rejects storage
inside the selected folder or a source checkout. Keep it outside other indexed,
shared and synced folders too.

## 2. Create the reviewed files

Read the paths and ports. If they are correct, run the printed command ending in
`--confirm` and the review ID. Changing the plan or replacing a reviewed directory
requires a new review. Setup refuses to overwrite an existing destination.

The private directory (0700) contains two files (0600 each).

- `server.toml` contains the root, state path, role, and SHA-256 verifier.
- `member.token` holds a generated 256-bit bearer credential. Keep it private.
  Never paste it into the browser, shell history, a shared log or a project file.

Setup stops here. No services are installed or started.

## 3. Start and verify locally

Use two private terminals on the same trusted machine. The helper prints the
commands with your chosen paths. With the default location, run this first.

```sh
cd-server --bind 127.0.0.1:8787 --config "$HOME/.cd-web/server.toml" \
  --data-dir "$HOME/.cd-web/state"
```

Wait for the server to start and stay running. **If the port is already in use
or the command exits, stop here.** A different listener could receive your
credential. The server creates its persistent state under `state/`.

Run the gateway in the second interactive terminal with shell tracing disabled.
The token is passed only to the gateway process through its environment. Other
processes running as your user or as an administrator may be able to inspect it.

```sh
set +x
CONTEXTDESK_WEB_UPSTREAM=http://127.0.0.1:8787 \
CONTEXTDESK_WEB_SPACES=personal \
CONTEXTDESK_WEB_PORT=4312 \
CONTEXTDESK_WEB_ORIGIN=http://127.0.0.1:4312 \
CONTEXTDESK_WEB_TOKEN="$(cat "$HOME/.cd-web/member.token")" node web/server.mjs
```

Open [the local gateway](http://127.0.0.1:4312), enter the single-use code
printed by the gateway within five minutes, and search for a distinctive word
from a document. Check the cited filename and lines. Press Enter in the gateway
terminal to revoke the session and issue a fresh code. Stop the gateway first,
then the server, with Ctrl+C. Restart using the same two commands.

To add the optional [phone layout](README.md#phone-layout), build the mobile web export first. Include `CONTEXTDESK_WEB_COMPANION=1` on the gateway command and open [the companion](http://127.0.0.1:4312/companion/) on the same computer. A separate phone requires a dedicated private HTTPS origin. Keep both listeners on loopback.

The browser gateway exposes membership and read-only search. The upstream
member credential has [additional permissions](../docs/DEV.md#cd-server-headless).
Loopback binding comes from the launch command. Keep both services on this
machine. For a partial setup, inspect the private directory and review another
unused destination. To test the helper with disposable folders, run
`node --test web/setup.test.mjs`.

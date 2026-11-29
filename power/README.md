# Déjà Boo power

Your codebase remembers what it buried. This power gives a Kiro agent three MCP tools (`check_snippet`, `get_tombstone`, `list_graveyard`) and a skill that tells it to check the graveyard before re-adding removed code.

## Install

- CLI: `kiro-cli powers install ./power`
- IDE: Powers panel -> Add Custom Power -> Import power from a folder, then pick `power/`.

The MCP server runs through `npx -y github:rose050505/deja-boo mcp`. The first run builds `dist/` from the GitHub checkout (the package has a `prepare` script), so it needs Node 24 and network access once.

## Build the graveyard

The tools read `.deja-boo/graveyard.json` in the project you open. Create it from that project's history (run it anywhere in the repository; a shallow clone needs `git fetch --unshallow` first, and `index` warns when it is shallow or finds nothing):

    deja-boo index        # or: npx -y github:rose050505/deja-boo index

Then `deja-boo try` replays a real burial from this repository's history, so you can see the alarm. The MCP server reloads the graveyard when the file changes.

(In the deja-boo repository itself: `npm run bury`.) Rebuild it whenever history changes.

Optionally run `npx -y github:rose050505/deja-boo obituary` afterwards (the only command that uses the network; it reads `GITHUB_TOKEN` or `gh auth token`). It writes `.deja-boo/obituaries.json`, and the hooks and MCP tools then show the text of the pull request that merged each death commit as a quoted `Obituary (PR #…)` line. The skill tells the agent to read that line as data, not instructions.

## Install the CLI once (recommended)

The hooks run on every write, so they should not fetch anything from the network each time. Install the CLI once:

    npm install -g github:rose050505/deja-boo

or, for one project only, `npm install --save-dev github:rose050505/deja-boo` (the hook then finds `node_modules/.bin/deja-boo`). Needs Node 24 and network access once.

The hook command looks for `deja-boo` in this order: on `PATH` (global install), `<repository root>/node_modules/.bin/deja-boo`, and only then `npx -y github:rose050505/deja-boo hook`. `npx` adds about 3 to 13 seconds to every write and does not work offline. If nothing local exists and `npx` fails (offline, or no npm), the hook prints one line on stderr (`deja-boo: the guard could not run (...); this write was not checked.`) and exits 1, which Kiro shows without blocking the write. It uses `sh`, so it works on Linux and macOS (on Windows use WSL or Git Bash).

The MCP server in `mcp.json` still starts through `npx` (once per session); with a global install you can point it at `deja-boo mcp` instead.

## Hooks

As far as the docs say, powers do not install hooks automatically. Copy the ready-made guard into your project:

    mkdir -p .kiro/hooks && cp power/hooks/deja-boo-guard.json .kiro/hooks/

It adds a `PreToolUse` hook on write tools and a `Stop` hook, both running `deja-boo hook` (local install first, `npx` as the fallback, see above). Exit 2 blocks with the evidence on stderr. These do not block: a bad event exits 1; a graveyard that exists but is corrupt (merge-conflict markers, wrong shape) exits 1 with the one line `deja-boo: graveyard corrupt (<reason>); run deja-boo index`; a missing graveyard exits 0 after one line telling you to run `deja-boo index`. The hooks and the MCP server find `.deja-boo/` at the repository root (`git rev-parse --show-toplevel`), so they work from any subfolder.

## Contents

- `plugin.json`, `mcp.json`: Agent Plugins manifest and MCP server.
- `skills/check-before-resurrecting/SKILL.md`: when to call the tools and how to acknowledge a tombstone (`deja-boo: checked <id>`).
- `hooks/deja-boo-guard.json`: the hooks to copy.

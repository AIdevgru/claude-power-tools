# claude-power-tools

Skills and hooks for running several [Claude Code](https://claude.com/claude-code) sessions on one
repository without them stepping on each other's work.

- **Coordinate sessions:** a PR and CI dashboard, and one message to every session at once.
- **Ride out usage limits:** near the limit every session writes a handoff and stops, and the work
  restarts by itself at the reset. A status line shows the model, the account and each window's
  usage.
- **Deliver work:** take a plan, ticket or PR all the way to a reviewed pull request.
- **Design and test UI:** mockups, score-gated critique and fixes, and a screen reader test with
  NVDA.
- **Stay safe:** a hook blocks the git commands that lose another session's work.

Not running parallel sessions? The delivery and UI skills work fine on their own.

**What it never does:** force-push, skip CI, or deploy. Every skill follows your repo's own
`CLAUDE.md` and `AGENTS.md` first.

**Terms:** the skills call you, the person running the sessions, the *owner*. Other Claude Code
sessions on the same repo are *peers*.

[Start here](#start-here) · [Install](#install) · [Top commands](#top-commands) ·
[Skills](#skills) · [Hooks](#hooks) · [Configuration](#configuration) ·
[Development](#development) · [License](#license)

## Start here

| If you... | Start with |
|---|---|
| run one session and want a task built, reviewed and opened as a PR | `/implement-to-pr "<what to build>"` |
| run several sessions on one repo | `/pr-dashboard` |
| have a page that needs to look and work better | `/ui-critique-loop <url>` (power-tools-ui) |

Everything else builds on those. You don't need to learn the rest to get value.

## Install

You need Node 20+, git and the GitHub CLI (`gh`, signed in). `pr-dashboard` also
needs Python 3.10+.

**One line**, from a terminal (core skills; add the other plugins below as you like):

```sh
claude plugin marketplace add aidevgru/claude-power-tools && claude plugin install power-tools@aidevgru
```

Or with the installer, for short names linked so `git pull` updates them:

```sh
git clone https://github.com/aidevgru/claude-power-tools && node claude-power-tools/scripts/install.mjs --link
```

In Windows PowerShell 5.1, use `;` instead of `&&`. Pick one of the two, then open `/hooks` once
(or restart Claude Code).

### Step by step

The collection comes as two plugins. Install the ones you want:

| Plugin | What you get |
|---|---|
| **power-tools** | The PR dashboard, `/all`, the delivery pipelines, usage-handoff and its status line, git-guard, and their hooks. Start here. |
| **power-tools-ui** | The UI skills (`ux-mockup`, `ui-critique-loop`, `screenreader`) and the bundled Impeccable. The pipelines use it for their UI gate when it's installed. |

**Plugin** (recommended):

```text
/plugin marketplace add aidevgru/claude-power-tools
/plugin install power-tools@aidevgru
/plugin install power-tools-ui@aidevgru          # optional
```

Plugin skills carry the plugin's name: `/power-tools:pr-dashboard`, `/power-tools-ui:ux-mockup`.

**Or the installer**, for short names like `/pr-dashboard`:

```sh
git clone https://github.com/aidevgru/claude-power-tools
cd claude-power-tools
node scripts/install.mjs --dry-run                  # show what would change
node scripts/install.mjs --link                     # core, linked so `git pull` updates it
node scripts/install.mjs --link --with ui           # or --all; add graphify with --with graphify
```

Pick **one** method. Using both runs every hook twice. The installer backs up
`~/.claude/settings.json` before adding hooks, never removes your settings, and changes nothing
when run twice. Options and the opt-in graphify skill are covered in
[docs/installer.md](docs/installer.md).

Either way, open `/hooks` once (or restart Claude Code) so running sessions load the hooks.
Update later with `/update` (it shows what would change) and `/update --force` (it applies it).

### Upgrading from 0.5

0.6 split the single `claude-power-tools` plugin up, and moved the skill folders. The 0.5
`/update` can't follow that, so upgrade once by hand. After that, `/update` works again.

- **Plugin:**

  ```text
  /plugin marketplace update aidevgru
  /plugin install power-tools@aidevgru
  /plugin install power-tools-ui@aidevgru          # if you used the UI skills
  ```

- **Linked install:** `git -C <clone> pull --ff-only`, then
  `node <clone>/scripts/install.mjs --link --all`. This re-links every skill to its new folder.
- **Copied install:** from a fresh clone, run `node scripts/install.mjs --force --all`.

### Skills that were removed

After 0.7.0 the collection was cut to the skills that get used. The next `/update --force` or
installer run removes a retired skill's link (a copy is moved to the backups) and its hooks.

| Removed | Use instead |
|---|---|
| `fleet-manager`, `fleet-status` | `/pr-dashboard` |
| `drain-pr-queue` | `/combine-prs` |
| `ticket-triage` | `/ticket-to-pr` |
| `issues-to-plan` | `/implement-to-pr --review-plan` |
| `ui-finalize` | `/ui-critique-loop`, then `/impeccable polish` |
| `show-model`, `show-email`, `show-usage` | `/usage-handoff show <part> on` or `off` |
| `request-inbox`, `video`, `new-project`, `project`, `deploy` | Nothing. They stay in git history, up to the commit before the removal. |

The `power-tools-projects` plugin is gone. If you installed it, run
`claude plugin uninstall power-tools-projects@aidevgru` before you update.

## Top commands

Each line is something you can type as-is. With the plugin, put the plugin's name in front, as in
`/power-tools:pr-dashboard`.

**See what's going on**

```text
/pr-dashboard                     Open PRs in merge order, their CI, queue ETAs and what needs you
/pr-dashboard line                The same, as one line
/all "commit your work as WIP"    Message every agent, then close this session
/all --at 5:30 "continue"         The same, at the next 5:30
```

**Ride out usage limits**

```text
/usage-handoff off                Turn off the usage hook: near 95%, every session writes a
                                  handoff and stops; the work restarts when the limit resets
/usage-handoff accounts           Usage and resets for every account you've logged in with
/usage-handoff statusline         Put the model, account and usage in Claude Code's status line
/usage-handoff show email off     Leave the account out of the status line (show model and show
                                  usage switch the other parts; all start on)
```

**Build and ship**

```text
/implement-to-pr "add CSV export to the Reports page"
                                  Builds it with subagents, opens a PR, reviews until clean
/implement-to-pr docs/plans/billing.md --review-plan --merge
                                  Reviews the plan against the code first; merges once green
/finish-pr 142                    Finishes an open PR: remaining work, two reviews; never merges
/ticket-to-pr ABC-12              One Jira ticket (or #42 for a GitHub issue) to a reviewed PR,
                                  then asks you: merge or hold
/combine-prs 101 104 105          Folds several PRs into one integration PR
```

**Design UI** (power-tools-ui)

```text
/ux-mockup "onboarding flow"       UX plan plus an interactive mockup; changes no product code
/ui-critique-loop --score 36 http://localhost:5173/settings
                                  Fixes and re-scores a page until it beats 36/40
/screenreader http://localhost:5173 "join the newsletter"
                                  A vision-impaired NVDA user tries it by keys and speech; barrier report
```

**Safety and upkeep**

```text
/git-guard check "git stash"      Would the guard block this command, and why?
/git-guard enable merge-gate      Claude merges only PRs you approve with "approve merge #N"
/update                           What a newer version would change (--force applies it)
```

## Skills

Skills marked † start only when you type them; Claude won't pick them on its own.

### Coordinate sessions (power-tools)

| Skill | What it does | Needs |
|---|---|---|
| **all** † | `/all "<message>"` sends the message to every running agent and session, then closes this session. `--at 5:30` does it at the next 5:30 instead, through a one-time job in this session. | — |
| **pr-dashboard** | Shows open PRs in merge order with CI, queue ETAs, owners and a "Needs you" list. A script gathers every fact. | Python 3.10+ |
| **usage-handoff** | A hook, on by default, that watches your Claude usage limits. Near the top it has every session and its subagents write a handoff, and one session uses up the rest of the window. A restart job at the reset tells every running agent to carry on and reopens closed sessions with `claude --resume`. Logging in to another account cancels the restart. `/usage-handoff off` turns it off; `/loop /usage-handoff` adds a watcher session. It also keeps each account you log in with, so `/usage-handoff accounts` (or a click on its status line) shows every account's usage and resets. `/usage-handoff statusline` sets up that status line: `Opus 5.5 · lee@example.com (+1) · 5h 64% (resets 12:10 AM EST) · week 49% (resets Sun 4:00 PM EST)`. | A Claude subscription login |

### Deliver work (power-tools)

Which one to use:

| You have | Use | Merges? |
|---|---|---|
| A task, plan or ticket to build (`--review-plan` improves the plan first) | `implement-to-pr` | Only with `--merge` |
| An existing PR to finish | `finish-pr` | Never |
| One tracker ticket | `ticket-to-pr` | Asks you |

All three share one rule set, including one UI gate (`reference/delivery-rules.md` in each skill). `/ship-plan` was removed in 0.7.0; use `/implement-to-pr --review-plan --merge`.

| Skill | What it does | Needs |
|---|---|---|
| **implement-to-pr** | Implements a task with subagents, opens the PR, fixes review findings until clean, and runs the UI gate for UI changes. `--review-plan` reviews and improves the plan first; `--merge` merges once green. Works without a GitHub remote. | `code-review`; `ui-critique-loop` for UI |
| **finish-pr** | Updates a PR from main, lists the remaining work, implements it, and reviews twice, with the UI gate for UI changes. | `code-review`; `ui-critique-loop` for UI |
| **ticket-to-pr** | Takes one Jira or GitHub ticket to a reviewed PR in a worktree and moves it through the tracker. | `code-review`; Atlassian MCP for Jira |
| **combine-prs** | Folds several PRs into one integration PR using parallel subagents. Never touches the source branches. | — |

### Design UI (power-tools-ui)

The first two run real `/impeccable` commands for every design step, and add scoring gates,
persona reviews and stopping rules around them. `ux-mockup` takes Impeccable's recommended
options itself. `screenreader` doesn't use Impeccable; it tests with NVDA and runs on Windows only.

| Skill | What it does | Needs |
|---|---|---|
| **ux-mockup** | Writes a UX plan backed by an interactive HTML mockup, iterated until its scores pass. Never changes product code. | `impeccable`, `ui-critique-loop` |
| **ui-critique-loop** | Critiques, fixes and blindly re-scores a UI until its design score (out of 40) beats a threshold. | `impeccable` |
| **screenreader** | A vision-impaired persona does a task on a web page with NVDA's keys and speech only, never the screen. You get a report of every barrier, quoting what NVDA said. Sets up NVDA and its MCP server first. | Windows; NVDA 2026.3+, the [NVDA MCP](https://github.com/InfiArtt/nvda-mcp) add-on and uv, which it installs |

### Maintain (power-tools)

| Skill | What it does | Needs |
|---|---|---|
| **update** † | Shows what a newer version would change; `--force` applies it. Ends with a check that every hook runs. | gh |
| **git-guard** † | Shows the git-guard rules, tests a command against them, switches one off for a repo, and turns on the opt-in merge gate. | — |

### Bundled and companion skills

Two third-party skills ship unmodified (see [THIRD_PARTY.md](THIRD_PARTY.md)). Impeccable comes
with **power-tools-ui**; graphify is installer-only (`--with graphify`), because its description
claims every question about a codebase:

| Skill | What it does | Version · License |
|---|---|---|
| **impeccable** | Designs, critiques, audits, polishes and hardens frontend UI (`/impeccable critique`, `/impeccable polish`, ...). Downloads its native engine on first use, checksum-verified. | 4.8.0 · Apache-2.0 |
| **graphify** | Turns a codebase, docs or media into a queryable knowledge graph. Needs its Python CLI: `uv tool install graphifyy` (or `pipx install graphifyy`). | 0.9.97 · Apache-2.0 |

`code-review` and `loop` come with Claude Code, as do `ListAgents` and `SendMessage`, which the
coordination skills use to talk to peers.

## Hooks

A hook is a script Claude Code runs on an event, such as a command or the start of a session.
These run on their own once installed. If one errors, your command still runs.

- **git-guard** blocks `--no-verify`, force-push, committing on a shared `main`, switching
  branches over another session's uncommitted files, and deleting a folder through a link. Each
  denial names the safe alternative.
- **Merge gate** (opt-in, `/git-guard enable merge-gate`): Claude merges a PR only after you
  send `approve merge #N` as the first line of a message, and only once its checks are green.
- **usage-handoff** reads your usage on each prompt and tool call, from a cache shared by every
  session (refreshed every 1 to 10 minutes, faster near the limit). Near 95% it tells each session
  and subagent once to write its handoff and stop. Silent otherwise; `/usage-handoff off` turns
  it off.
- **Hook doctor** speaks up at session start only when an installed hook is broken.

Events, details and the exact settings the installer writes: [docs/hooks.md](docs/hooks.md).

## Configuration

Nothing to set up. Every enhancement starts on and has a switch:

- **Remote Control in every new session:** a core install (a plain installer run, `--all`, or
  `/update` of one) sets `remoteControlAtStartup: true` in `settings.json`. That's the same
  switch as `/config`'s "Enable Remote Control for all sessions". It does this only when
  `settings.json` doesn't set it yet, so your own choice stays. `--no-remote-control` stores
  `false`. A plugin install leaves it to `/config`.
- **Disk hygiene rules:** a core install adds a `## Disk hygiene` block to `~/.claude/CLAUDE.md`
  (and Codex's `~/.codex/AGENTS.md` when Codex is installed). It tells every agent to remove the
  worktrees, build output and scratch files it creates, and to check free space before large
  work. Only the block between its markers is ever rewritten. `--no-disk-hygiene` takes it out.
  A plugin install can't edit those files; see [docs/installer.md](docs/installer.md#instruction-files-it-edits).
- **The status line's parts:** `/usage-handoff show model off`, and the same for `email` and `usage`.
- **The usage hook:** `/usage-handoff off`.

Per-repo settings (tracker, push command, PR title format, merge method) go in
a `## Power tools` section of the repo's `CLAUDE.md` or `AGENTS.md`; see
[docs/configuration.md](docs/configuration.md). On Windows, read
[docs/windows.md](docs/windows.md) for PowerShell 5.1 quirks that look like real failures.

## Development

```sh
npm test
```

Runs every suite and repo check. Evals, shared files and vendoring are covered in
[docs/development.md](docs/development.md).

See [CONTRIBUTING.md](CONTRIBUTING.md) before opening a PR, and [CHANGELOG.md](CHANGELOG.md) for
what changed in each version.

## License

[Apache License 2.0](LICENSE). The bundled Impeccable and graphify skills keep their own licenses;
see [THIRD_PARTY.md](THIRD_PARTY.md).

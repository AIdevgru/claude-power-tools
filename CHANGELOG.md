# Changelog

All notable changes to claude-power-tools. Versions follow [semver](https://semver.org/). The
version lives in `package.json` and in each `plugins/<plugin>/.claude-plugin/plugin.json`, which
`npm test` keeps equal.

## Unreleased

### Added

- **Disk hygiene rules in `CLAUDE.md` and `AGENTS.md`.** A core install (a plain installer run,
  `--all`, or `/update` of one) adds a `## Disk hygiene` block to `~/.claude/CLAUDE.md`, and to
  Codex's `~/.codex/AGENTS.md` when Codex is installed. The rules tell agents to check free
  space before large work, keep scratch files in the scratch folder, remove the worktrees,
  build output, downloads and containers they made once the work is finished, stop what they
  started, and delete only their own things.
  - The block sits between marker comments. Later runs rewrite only that block, keep the file's
    line endings, and back the old file up first.
  - `--no-disk-hygiene` swaps the block for a one-line marker that keeps it out; deleting the
    line brings it back. `--codex-home DIR` names Codex's folder for a custom `--target`.
  - The text is `scripts/instructions/disk-hygiene.md`, and the blocks are one table,
    `INSTRUCTION_BLOCKS` in `scripts/install.mjs`.

- **Every enhancement has a switch, and starts on.**
  - **Remote Control in every session:** a core install (a plain installer run, `--all`, or
    `/update` of one) sets `remoteControlAtStartup: true` in `settings.json` when it isn't set
    yet. `--skills pr-dashboard` alone gets only the skill. A value already
    there (from `/config` or by hand) stays. `--no-remote-control` stores `false`. The defaults
    live in one table, `SETTING_DEFAULTS` in `scripts/install.mjs`, so more can be added.
  - **`/show-model`, `/show-email`, `/show-usage`:** switch each part of usage-handoff's status
    line. With no argument the command flips its part; `on` or `off` sets it. The setting is in
    `~/.claude/usage-handoff/config.json` and covers every session. Email off also drops the
    `(+1)` account count; usage off keeps a handoff in progress on the line. If the status line
    isn't set up yet, the command says how.

- **usage-handoff restarts everyone at the reset, and one session uses up the rest of the window.**
  - **The coordinator:** the first session the hook tells about the limit.
    - Once its own handoff is written, it runs `await-handoffs`. That waits, without using usage,
      until every other open session's handoff is written (at most 9 minutes).
    - It schedules a **restart job**: a one-time CronCreate task a minute after the reset (never on
      :00 or :30). The job runs `/usage-handoff continue`.
  - **The finisher:** the coordinator then keeps working on its own Next steps to 99%
    (`--finish-at N`), so the last few percent aren't wasted. The hook stays quiet for it and its
    subagents until then, then tells it once to stop. Only one session finishes per limit.
  - **At the reset:** the job tells **every** running agent to carry on. Sessions with a handoff
    resume from it; the rest are told to carry on if the limit stopped them. Closed sessions
    reopen. The job and the background waker share one claim, so only one restarts everyone. The
    waker waits 10 more minutes while the job's session is open.
  - **When the reset moves:** if another window fills, the hook records the later reset and tells
    the job's session to move its job. A job that runs early is given a new time.
  - **Locked to the login:** the restart belongs to the account that hit the limit. Logging in to
    another account cancels it, so the job does nothing and the waker exits.
    - The next main session the hook sees hears how many handoffs are pending and that
      `/usage-handoff resume` restarts them. So does the session holding the job, which deletes it.
    - If the new account reaches its limit too, sessions are told again and a new round starts.
    - A token renewal for the same account changes nothing.
  - **Safe finishing:** if the usage reading fails while finishing, the finisher stops. A restart
    that stalls halfway doesn't block the next limit.
  - `/usage-handoff continue` by hand restarts everyone now.
  - Usage is re-read every 30 seconds above the threshold, so the finisher stops close to its line.
- **`/screenreader <url> <task>` tests a page the way a vision-impaired NVDA user would.**
  - **Setup:** the first run picks the screen reader and sets up the rest one step at a time,
    asking before each install and before allowing key presses.
    - It installs NVDA from NV Access and checks the SHA-1.
    - It installs the [NVDA MCP](https://github.com/InfiArtt/nvda-mcp) add-on from its GitHub
      release and checks the SHA-256.
    - It registers the `nvda-mcp` server, pinned to the add-on's version.
    - It lets MCP clients press keys, by default only in the default browser.
    - JAWS is detected, but no MCP server drives it, so the skill offers NVDA.
  - **Verify:** `verify` talks MCP to the registered server itself and checks NVDA's status
    before the run.
  - **The run:** a `screenreader-persona` subagent does the task. Its only tools are NVDA's key,
    typing and speech tools, so it never sees the page.
  - **The report:** `docs/accessibility/<date>-<slug>-screenreader.md` covers the outcome,
    barriers by severity with what NVDA said, a WCAG criterion and a fix, the walk-through and
    tester checks. A transcript of everything NVDA said goes with it.
  - `/screenreader keys-off` stops key presses again. Windows only.
- **`/video <request>` makes the video you describe and hands back an MP4.**
  - **Plan:** `video.mjs plan` settles the length (20 s by default, at most 10 minutes), the size
    (`1080p`, `720p`, `4k`, `vertical`, `square`, `portrait` or `WxH` with even sides) and the fps.
    The skill says what it picked and asks only when something essential is missing.
  - **Storyboard:** Claude writes `storyboard.md`. Its frame counts must add up to the planned total.
  - **Build:** Claude builds the video in a Remotion project copied from the bundled template.
    - The template has one 2D scene, one `@remotion/three` scene, a fade between them and Inter
      from Google Fonts.
    - Every package is pinned to an exact version; `video.mjs add` keeps added `@remotion/*`
      packages on the same version.
  - **Check and render:** the skill renders stills at key frames and looks at them, fixing problems
    for up to three rounds. Then it renders the MP4 and reports the path, duration, size, fps and
    file size.
  - **Output:** videos go to `videos/<date>-<slug>/` in a git repo, otherwise to `~/.claude/video/`.
  - **Rules:**
    - Audio comes only from files you give it, with captions when there's no voice.
    - It never uses characters, logos or music you didn't supply.
    - SKILL.md states Remotion's license: free for individuals, companies with up to 3 employees
      and non-profits; other companies need a Company License.
  - **Windows:** `npm` is run through node's own `npm-cli.js` where it can be found, because cmd can
    miss programs that are on PATH.
- **usage-handoff keeps track of every account you log in with.** Each usage reading is filed
  under the account it was taken with (from Claude Code's `.claude.json`, never the token), in
  `~/.claude/usage-handoff/accounts.json`. After `/login` to another account, the others keep
  their last usage and resets. The status line now starts with the logged-in account
  (`lee@example.com (+1) · 5h 64% (resets ...)`), and the whole line is a link to
  `accounts.html`: a page with every account's usage meters, resets and countdowns.
  `/usage-handoff accounts` prints the same list in the terminal; `accounts forget <email>`
  drops one; `statusline --no-link` drops the link.
- **`/all "<message>"` messages every running agent, then closes this session.** It sends the
  message word for word to every row `ListAgents` shows and reports who got it. Then its
  `quit.mjs` walks up from its own process to this session's Claude process and ends only that one,
  3 seconds later. With no message, or when no message was delivered, the session stays open.
  It works through a linked install too: the script compares real paths to tell it was run directly.
- **`/all --at <time> "<message>"` does the same at a set time.** `at.mjs` reads `5:30`, `17:30`,
  `5:30am` or `7 pm` and picks the next time the clock shows it, tomorrow if it has passed today.
  The skill schedules one job in this session for then, and that job sends, reports and closes.
  A scheduled `/all` prompt can't start the skill, since only the owner can, so the job's prompt
  carries the steps itself. Nothing is sent or closed when you schedule it.
- **The usage-handoff status line names the session's model.** It comes first, before the logged-in
  account: `Opus 5.5 · lee@example.com (+1) · 5h 64% (resets ...) · week 49% (resets ...)`.
  It's whatever `/model` selected, from the JSON Claude Code sends the status line command, so
  each session shows its own. Run by hand with nothing piped in, `statusline` leaves it out.

### Fixed

- **The usage-handoff status line stays current with the hook off.** It only showed the hooks'
  last reading, so after `/usage-handoff off` its numbers froze until the login token was renewed,
  hours later. It now reads again by the hooks' rule, through their shared cache, once the
  reading is older than the cache time: 10 minutes far from the limit, down to 30 seconds at it.
  All sessions' lines and hooks together still make one request per interval.
- **usage-handoff resumes when a limit resets early.** It used to wait for the predicted reset
  time even when the window had already reset. While waiting, the waker now checks the shared
  reading, and the status line says `reset early, resuming`.
- **The status line no longer shows a bare weekday for next week's same day.** On a Monday, next
  Monday's reset shows its date (`Mon, Nov 9 1:59 PM EST`), not `Mon`.
- **Usage is read again as soon as you log in.** The shared reading now remembers which login it
  was taken under (a short hash of the token, never the token). After `/login`, a logout or a
  renewed token, the next hook call or status line refresh reads usage again instead of showing
  the old reading, or "no reading yet", for up to 10 minutes. When the reading failed, the status
  line now says why (`usage: not logged in ...`).
- **The hidden resume session no longer takes focus on Windows.** The waker runs without a console,
  so a program it started without hiding (finding `claude` with `where`) opened its own console
  window and took focus. So could anything the resume session ran (hooks, git, shells), because
  it had no console either. Every process usage-handoff starts now hides its window, and the
  resume session gets one hidden console that what it runs shares. On Windows the waker waits for
  that session to end (an attached child ends with its parent) and logs its exit code.

### Changed

- **The usage status line shows each window's own reset**: `5h 68% (resets 5:10 AM EST) · week 23%
  (resets Sun 4:00 PM EST)`, with 5h always first. Before, one reset time followed both windows, so it wasn't clear which
  one it belonged to.
- **Times shown to the owner are 12-hour with AM or PM** (`12:10 AM EST`), in usage-handoff, the
  status line and the fleet-manager and fleet-status reports. Logs and handoff files keep UTC.
- **ux-mockup follows four new design rules:**
  - **Core flows first.** Stage 1 names the few tasks most users come to do. The mockup, the
    critique and the persona reviews start there.
  - **Fixers remove or fold before they add.** A fixer adds a feature only when removing or
    folding can't fix the finding, and the Decisions log says why.
  - **A score that sits steady between rounds is diagnosed.** The skill works out why and changes
    the approach instead of repeating the same kind of fix.
  - **The shared kit is updated if needed.** Reusable tokens and components go into the project's
    shared mockup kit. A kit inside product code is left alone and goes into the plan instead.

## 0.7.0 (2026-11-02)

Upgrading: run `/update --force` (or the installer) once; it removes the retired `ship-plan` skill.

### Removed

- **`ship-plan`**, deprecated in 0.6.0. Use `/implement-to-pr --review-plan --merge` (omit
  `--merge` for the old `--no-merge`). The plugin no longer ships it, and on installer installs the
  next installer run or `/update --force` removes it if the manifest records it: a linked skill's
  link is removed, a copied one moves to `<target>/backups/claude-power-tools/<UTC>/`, and it
  leaves `claude-power-tools.json`.

### Added

- **`usage-handoff`**, with a hook that is on by default (`UserPromptSubmit`, `PostToolUse`).
  When a Claude usage window reaches 95% (`--threshold N` changes it), each session is told once
  to have its subagents report, save its work and fill in a handoff in
  `~/.claude/usage-handoff/handoffs/`, which the hook creates with the session id, folder and
  branch. Subagents are told to stop at a safe point. A background waker restarts the work after
  the reset: open sessions are messaged, closed ones reopen with `claude --resume <id>`.
  `/usage-handoff off` (or `USAGE_HANDOFF_HOOK=off`) turns the hook off; `/loop /usage-handoff`
  adds a watcher session that also messages sessions without the hook.

- **`/usage-handoff rehearse`** plays the whole handoff-and-resume cycle in a scratch folder with
  made-up usage in about ten seconds, printing `ok` or `FAIL` per step and any leftovers in the
  real state folder. `reset` and `finish-resume` now remove old resume claims.
- **`/usage-handoff statusline`** puts usage in Claude Code's status line
  (`5h 64% · week 49% · resets 00:10 EST`), read from the hooks' shared reading with no extra
  call to the usage endpoint.

### Changed

- **The usage-handoff hook skips Read, Grep, Glob and other quick lookups** on `PostToolUse`. Each
  hook call costs a Node start (about 140 ms on Windows) and those tools run most often. A linked
  install keeps its old hook entry: add the new `matcher` from `docs/hooks.md` to settings.json
  for the speedup.

### Fixed

- **usage-handoff resumes without extra windows.** The waker used to open a visible resumer
  session, and a hook call could start a second waker that opened another one; both stayed open.
  Now the resumer is a hidden `claude -p` (output in `~/.claude/usage-handoff/resumer.log`), it
  starts only when a handoff is pending, a waker never re-takes a waker's claim, and the hook
  restarts a waker only while waiting for the reset. Open sessions resume in their own window;
  a closed session reopens in a window that closes when you exit it. The waker starts `claude` by
  its full path (`USAGE_HANDOFF_CLAUDE` overrides), because `cmd.exe` can miss it in a long PATH.

- **usage-handoff shows times in your time zone.** The note, the handoff's `Resets:` line
  (`2026-11-02T05:10:00Z (00:10 EST)`) and `check`/`status` (`resumeAtLocal`) give local time,
  with the date when the reset isn't today. Sessions are told never to quote UTC.

## 0.6.0 (2026-10-31)

Upgrading from 0.5? See "Upgrading from 0.5" in the README. The old `/update` can't follow the
new folder layout, so it takes one manual step.

### Breaking

- **The single `claude-power-tools` plugin is now three plugins** in the `aidevgru` marketplace.
  Each registers only its own hooks.

  | Plugin | Contents | Skill names |
  |---|---|---|
  | `power-tools` | fleet, PR and delivery skills, git-guard, `/update` | `/power-tools:<skill>` |
  | `power-tools-ui` | ux-mockup, ui-critique-loop, ui-finalize, Impeccable and its agents | `/power-tools-ui:<skill>` |
  | `power-tools-projects` | new-project, project, deploy | `/power-tools-projects:<skill>` |

- **The marketplace renames `claude-power-tools` to `power-tools`.** This moves only the enabled
  setting, not the install. The 0.6 `/update` installs `power-tools` itself and lists the other
  two plugins.
- **graphify is no longer in any plugin.** It lives in `extras/graphify` and is installer-only
  (`--with graphify`).
- **The installer's default is now the core group.** Add groups with `--with ui,projects,graphify`,
  or use `--all` for core, ui and projects. `--skills` and `--with <skill>` still work.
- **Skills moved** from `skills/<name>` to `plugins/<plugin>/skills/<name>`. The installer and
  `/update` re-link every recorded skill of a `--link` install and report it.


### Added

- `LICENSE` (Apache-2.0) and `NOTICE`. The bundled Impeccable and graphify keep their own
  licenses (see `THIRD_PARTY.md`).
- `CONTRIBUTING.md`, this changelog, and the release-readiness plan in
  `docs/plans/2026-10-31-release-readiness.md`.
- Trigger evals for `ticket-to-pr`, `ticket-triage` and `ui-finalize`. Evals now live in each
  plugin, and `npm run eval` runs `claude plugin eval` once per plugin.
- `scripts/layout.mjs`: the one map of which skill lives in which plugin. The installer, the
  scripts and the tests all read it.
- README: "Start here" and "Top commands" with examples. `npm test` checks that every command it
  shows names a real skill and switch.

### Changed

- **`ship-plan` is folded into `implement-to-pr`.**
  - `/implement-to-pr <plan> --review-plan --merge` does what `/ship-plan` did. `--review-plan`
    reviews and improves the plan against the code, then writes an implementation plan to
    `plans-dir`.
  - `/ship-plan` still works as a deprecated shim that forwards there. It will be removed in 0.7.0.
- **Merging is opt-in in every remaining pipeline.**
  - `implement-to-pr` merges only with `--merge`.
  - `finish-pr` never merges.
  - `ticket-to-pr` asks you.

  The deprecated `/ship-plan` shim keeps its old behavior and still merges unless you pass
  `--no-merge`.
- **One UI gate, defined once in `delivery-rules.md`.** It runs when a PR touches UI:
  `ui-critique-loop --score N` on each touched surface, then the UX and Design persona review.
  - `implement-to-pr`, `finish-pr` and `ticket-to-pr` all use it, and `--no-ui` skips it.
  - Overdrive is no longer part of any automatic pipeline. It stays in `ui-finalize`, where you
    pick the direction, and in `ux-mockup`, which picks it itself.
- **Ticket tracking moves into the shared delivery rules.** With a configured tracker, every
  pipeline moves the ticket through In Progress, In Review and Done.
- **Flags use double dashes:** `--score`, `--rating`, `--no-overdrive`. The single-dash forms
  still work until 0.7.0.
- **`ui-critique-loop` and `ui-finalize` are rewritten in plain language with the same rules.**
  You can now invoke them directly (`user-invocable`), and they have argument hints.
- **`fleet-status` reads each session's status file first.** It messages only sessions whose
  line is missing or over 15 minutes old, so busy sessions aren't interrupted.
- **`fleet-manager` loads less by default.** Its auto-mode threat levels and debounce details
  moved to `reference/auto-mode.md` and `reference/debounce.md`.
- **Every first-party skill description is 300 characters or less**, so the skill listing costs
  less context in every session. `npm test` enforces the limit.
- The README is now a first-run guide. Reference material moved to `docs/hooks.md`,
  `docs/installer.md` and `docs/development.md`.

### Fixed

- `/update` reads the version from `package.json`, and every plugin's `plugin.json` must match
  it (`npm test` checks).
- `/update` offers new skills only in the installer groups an install has, which the manifest now
  records (older manifests get them from their skills). A core install isn't offered the ui,
  projects or graphify skills, and `/update --all` never adds graphify unless it is installed.
- A plugin `/update` only updates our plugins installed at user scope or in the current project.
  It installs nothing except `power-tools` when migrating from the 0.5 `claude-power-tools`
  record, and only then names the plugins that aren't installed.
- Only a `--link` installer run re-links stale skill links. A copy run (including a copy-mode
  `/update` from its temporary download) replaces a selected stale link with a copy, backed up,
  so the manifest's mode matches what is on disk.
- `npm run eval` starts `claude` without a shell where it can, so arguments with spaces survive
  on Windows.
- `/update` and the hook doctor no longer mistake a linked clone's `plugins/` folder for a plugin
  install.
- The git-guard tests no longer depend on the checkout that runs them. A `main` checkout with
  other worktrees made one case fail with `commit-on-main`.

## 0.5.0 (2026-10-28)

### Added

- Hook doctor. Every hook script answers `--self-test`, and a `SessionStart` doctor (also run by
  `/update`) names any hook that is installed but not running.
- git-guard merge gate (opt-in). `gh pr merge` runs only after the owner writes
  `approve merge #N` as the first line of a message and every check on #N is green.
  - Each approval is bound to the repo and to the PR's head commit.
  - `--admin` is always refused.
- `/pr-dashboard` messages only sessions whose status line is over 15 minutes old. Delivery
  pipelines rewrite their status line when their PR changes.
- CI runs `npm test`, the vendor check and the shared-file check on Linux and Windows.
- `docs/windows.md` covers the PowerShell 5.1 traps.

### Fixed

- The git-guard ledger keeps real paths, so Windows 8.3 short names match git's long names.
- Fixes from the code review of the merge gate, the doctor and the dashboard.

## 0.4.1 (2026-10-27)

### Changed

- Bundles graphify 0.9.97.

## 0.4.0 (2026-10-27)

### Added

- The git-guard hook blocks:
  - `--no-verify` and force-push
  - commits on a shared `main`
  - checkout, stash or pull over another session's dirty files
  - deletes through junctions
- `/project`: a registry of project folders and stages, with a session-start resume hint.
- `/new-project`: empty folder to a running app (Tauri 2 or web), with an optional Docker and
  Postgres setup, VISION.md, docs, a mockup and `/implement-to-pr`.
- `/deploy`: a splash page on GitHub Pages and the app via GitHub Actions.
- `/update`: a dry run by default; `--force` applies.
- Shared `reference/delivery-rules.md` for the delivery pipelines.
- Trigger evals (`npm run eval`).

### Fixed

- Scripts detect a direct run by its real path. Before this, every hook did nothing in a `--link`
  install.

## 0.3.0 (2026-10-26)

### Changed

- The UI skills run every design step as a real `/impeccable <command> <target>` Skill call.

## 0.2.0 (2026-10-26)

### Added

- Bundles Impeccable 4.8.0 and graphify 0.9.96 unmodified. They are pinned by commit and sha256
  in `vendor.lock.json`.

## 0.1.0 (2026-10-26)

### Added

- The first fifteen skills:
  - fleet-manager, fleet-status, pr-dashboard, request-inbox
  - ship-plan, implement-to-pr, finish-pr, combine-prs, drain-pr-queue
  - issues-to-plan, ticket-triage, ticket-to-pr
  - ux-mockup, ui-critique-loop, ui-finalize
- Their hooks, an installer and a plugin manifest.

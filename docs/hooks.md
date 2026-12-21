# Hooks

A hook is a script Claude Code runs on an event, such as a tool call or the start of a session.
Each plugin registers the hooks of its own skills, from its own `hooks/hooks.json`, and
`power-tools-ui` has none. The installer registers the same
hooks for the skills it installs. Every hook script fails open: if it errors, your prompt,
command or session start goes ahead as if the hook weren't there.

| Hook | Plugin | Event | What it does | Without it |
|---|---|---|---|---|
| git-guard | `power-tools` | `PreToolUse` (`Bash\|PowerShell`) | Denies git and delete commands that lose another session's work (list below), naming the safe alternative. | The rules are only advice in the skills. |
| git-guard ledger | `power-tools` | `PostToolUse` (`Edit\|Write\|MultiEdit\|NotebookEdit`) | Records the files this session wrote, so git-guard doesn't stop you over your own changes. | git-guard also stops on files you wrote. |
| git-guard approvals | `power-tools` | `UserPromptSubmit` | Records merges you approve for the opt-in merge gate: a first line that is only `approve merge #12`. | With the gate on, every `gh pr merge` is denied. |
| hook doctor | `power-tools` | `SessionStart` | Checks that every installed hook script runs (under the plugins, the `power-tools` ones). Silent unless one is broken, since a broken hook otherwise looks the same as one with nothing to do. | A broken hook goes unnoticed. |
| usage-handoff | `power-tools` | `UserPromptSubmit`, `PostToolUse` (every tool except Read, Grep, Glob and the like, which run often and would each pay for a Node start) | Reads Claude usage from a cache shared by every session (re-read every 30 seconds to 10 minutes). At 95% it tells the session, or the subagent, once per window to wrap up and fill in a handoff, creates the handoff file, and starts a background waker. The first session it tells coordinates: once every open session's handoff is written, it schedules a one-time restart job for the reset and uses up the rest of the window, to 99%, before it stops too. The restart is locked to the account that hit the limit: logging in to another account cancels it. Each reading is filed under the logged-in account (`accounts.json`), so other accounts keep their last usage and resets. After the reset the waker runs a hidden `claude -p` that messages open sessions (they resume in their own window) and reopens only closed ones, each in a window that closes when you exit it. Turn it off with `/usage-handoff off` or `USAGE_HANDOFF_HOOK=off`. | Sessions stop mid-task at the limit, unless `/loop /usage-handoff` is running. |
| completion gates | `power-tools` | `Stop` (in the skills' own frontmatter) | Keep `implement-to-pr` and `finish-pr` working until they end with a `*-COMPLETE:` or `*-BLOCKED:` line. | Nothing to install: they come with the skills. |

**git-guard denies:**

- `--no-verify`, `commit -n` and `core.hooksPath` overrides
- force-push (a `--force-with-lease` push is fine, except to `main`)
- committing on `main` while other worktrees share the checkout
- `checkout`, `switch`, `stash`, `pull`, `reset --hard` and `clean` in a main checkout with another
  session's uncommitted files
- deleting a folder that holds a junction or symlink, such as a linked `node_modules`
- `gh pr merge` without your approval and green checks, when the opt-in merge gate is on

Switch a rule off for one repo with `/git-guard allow <rule>`. See the `git-guard` skill for the
rule names.

Impeccable's design-detector hook is **not** installed. It is opt-in per project: run
`/impeccable hooks on` in a repo, and Impeccable adds it to that repo's
`.claude/settings.local.json`. Without it, Impeccable asks for one manual detector run at the end
of a UI session.

## What the installer writes

The installer adds this to `~/.claude/settings.json`, with absolute paths (shown here for a
`~/.claude` install). The
plugin uses the same commands with `${CLAUDE_PLUGIN_ROOT}`, which is the plugin's own folder;
see [its hooks.json](../plugins/power-tools/hooks/hooks.json). When a release retires a skill, the
installer takes that skill's hooks out again.

<details><summary>The settings JSON</summary>

```json
{
  "hooks": {
    "UserPromptSubmit": [
      { "hooks": [{ "type": "command", "command": "node \"~/.claude/skills/git-guard/scripts/git-guard.mjs\"", "timeout": 15 }] },
      { "hooks": [{ "type": "command", "command": "node \"~/.claude/skills/usage-handoff/scripts/usage.mjs\" --hook", "timeout": 15 }] }
    ],
    "PreToolUse": [
      { "matcher": "Bash|PowerShell", "hooks": [{ "type": "command", "command": "node \"~/.claude/skills/git-guard/scripts/git-guard.mjs\"", "timeout": 15 }] }
    ],
    "PostToolUse": [
      { "matcher": "Edit|Write|MultiEdit|NotebookEdit", "hooks": [{ "type": "command", "command": "node \"~/.claude/skills/git-guard/scripts/git-guard.mjs\"", "timeout": 10 }] },
      { "matcher": "Bash|PowerShell|Edit|Write|MultiEdit|NotebookEdit|Agent|Task|Skill|WebFetch|WebSearch|SendMessage|mcp__.*", "hooks": [{ "type": "command", "command": "node \"~/.claude/skills/usage-handoff/scripts/usage.mjs\" --hook", "timeout": 15 }] }
    ],
    "SessionStart": [
      { "hooks": [{ "type": "command", "command": "node \"~/.claude/skills/update/scripts/doctor.mjs\" --hook", "timeout": 30 }] }
    ]
  }
}
```

</details>

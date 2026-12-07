# Use case: agents stop filling the disk

Dana runs several Claude Code sessions and Codex on one workstation. Every few weeks a drive
fills up: sessions leave worktrees, per-ticket build folders, test reports and scratch files
behind, and nobody deletes them. Dana wants every agent to be told to clean up after itself,
without pasting rules into each config file by hand.

1. Dana runs `node scripts/install.mjs --link`. Besides the skills, hooks and settings, the
   installer adds a `## Disk hygiene` block to `~/.claude/CLAUDE.md`, which every Claude Code
   session on the machine reads. The log names the file and says `--no-disk-hygiene` takes the
   block out. The rules tell agents to check free space before anything large, keep scratch
   files in the scratch folder, keep one copy of heavy things, remove what they made once the
   work is finished, stop what they started, delete only their own things (never through a
   link), and check what they leave before ending a session.
2. Dana's `CLAUDE.md` already has rules of her own. The block is appended after them, between
   two marker comments, and her text stays byte for byte the same. A copy of the old file is
   saved under `~/.claude/backups/claude-power-tools/<UTC>/instructions/` first. If she had no
   `CLAUDE.md`, the installer creates one that holds only the block.
3. Codex is installed too (`~/.codex` exists), so its `AGENTS.md` gets the same block. On a
   machine without Codex nothing is created for it. The installer looks for Codex by itself only
   when it installs into the default `~/.claude`; for any other `--target` Dana names it with
   `--codex-home DIR`.
4. Dana runs the installer again, or `/update --force` does. The block is already there and
   matches, so both files stay byte for byte the same and nothing is backed up.
5. A later release rewords the rules. The next install or update replaces only what is between
   the markers. Notes Dana added above or below the block are untouched. The first line of the
   block says it is rewritten by the installer, so she keeps her own rules outside it.
6. Her file uses Windows line endings. The block is written with the same line endings, so the
   file isn't left with a mix.
7. Dana's teammate Eli has his own cleanup rules and runs the installer with
   `--no-disk-hygiene`. The block is taken out of both files and a one-line marker comment is
   left in its place. Later installs and updates see the marker and leave the rules out. Eli
   deletes that line when he wants them back, and the next run adds the block again. On a fresh
   machine the flag writes only the marker.
8. The rules come with the core group, like the setting defaults. A teammate who runs
   `--skills pr-dashboard` gets only the dashboard and no `CLAUDE.md`. `/update` of an install
   whose manifest recorded `core` still keeps the block current.
9. A dry run shows the block it would add and writes nothing.
10. Someone deleted the end marker by hand. The installer can't tell where the block stops, so
    it leaves the file alone and says to fix or delete the block.
11. The rules live in one file, `scripts/instructions/disk-hygiene.md`, and the list of blocks
    is one table, `INSTRUCTION_BLOCKS` in `scripts/install.mjs`, so the next set of rules is one
    more row and one more file. The plugins can't edit instruction files, so this is an
    installer feature; a plugin user copies the file's text into `CLAUDE.md` by hand.

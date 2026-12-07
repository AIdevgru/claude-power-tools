## Disk hygiene

Agents fill disks with output nobody deletes: worktrees, per-task build folders, dependency
installs, test reports and downloads. Clean up what you create, when you finish with it.

- **Check free space before anything large:** a new worktree or clone, a dependency install, a
  full build, an image pull, a model download or a video render. If the drive has less than
  20 GB or 10% free, stop and tell the owner instead of starting.
- **Put scratch files in the session's scratch or temp folder,** not in the repo and not in a new
  folder at the root of a drive. Delete them when the task ends. Anything the owner will want to
  keep goes somewhere durable, and you say where.
- **Keep one copy of heavy things.** Use a worktree, not a second clone. Share the dependency
  install and the build cache the repo already has, where it allows that. Don't give each task
  or ticket its own build output folder (for example one Cargo target directory per ticket)
  unless builds must run side by side, and then remove it when the task ends.
- **Remove what you made once the work is finished:** the PR merged or closed, the branch was
  carried into another PR, or the work was dropped.
  - Worktrees and clones, after proving nothing is lost: `git status --porcelain` and
    `git rev-list --no-merges HEAD --not --remotes` both print nothing.
  - Build and test output you produced only to check something: build folders, coverage, test
    reports, traces, screenshots and rendered video.
  - Downloads, archives, their extracted copies, and logs.
  - Containers, volumes and images you started for the task.
- **Stop what you started:** dev servers, watchers, log tails and background jobs. A process that
  keeps writing a log is a disk leak.
- **Delete only what this session or its subagents created.** List other sessions' leftovers for
  the owner, with sizes.
  - Never delete through a link. Remove a junction or symlink by itself first and check that it
    is gone; otherwise the delete empties the folder it points at.
  - Never force-remove a worktree.
  - Ask before clearing a shared cache (a package manager store, a container prune, a model
    cache) or deleting a folder you didn't create.
- **Use the machine's reclaim tool if it has one** (a cleanup skill or script) instead of
  deleting by hand.
- **Before you end a session,** check what you leave behind: `git worktree list`, untracked files
  in `git status`, your scratch folder, containers and background processes. Remove what is
  finished, and tell the owner what you kept and why.

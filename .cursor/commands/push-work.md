# push-work

When this command is used, drive the work to a successful push end-to-end.

1. **Push** — Attempt to push the current branch to its remote (e.g. `git push`). Use the project’s normal workflow if documented (branch, upstream, etc.).

2. **On failures** — If the push fails because of checks (pre-push hooks, CI on the PR, required status checks, or local verification the project expects), **do not stop** after one error:
   - Diagnose and **fix** the underlying issues (tests, lint, typecheck, build, formatting, etc.).
   - **`git add`** the fixes and **`git commit`** with a clear, conventional message summarizing what changed.
   - Push again and repeat until the branch is pushed and checks are green (or the user’s stated gate is satisfied).

3. **Commits must be normal Git commits** — Use the shell: `git add` / `git commit` / `git push` with the **existing Git `user.name` and `user.email`** from the environment (or repo config). Do **not** attribute commits to Cursor as author, and do **not** use Cursor-specific commit metadata or “commit as Cursor” flows. Write messages like any human contributor would.

This command will be available in chat with `/push-work`.

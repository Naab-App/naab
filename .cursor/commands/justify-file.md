# justify-file

When this command is used, the user must supply **one file** (repo-relative path or `@` mention). If no file is given, ask for it and stop.

1. **Read** — Open that file and skim how it is imported or referenced in the repo (only enough to understand its role).

2. **Answer briefly** (a few short sentences total, no long essays):
   - **What it does** — One plain-language sentence on its purpose in this project.
   - **Why keep it** — Why this file matters and why the user should **not** delete it: what depends on it, what user-facing or operational behavior would be lost, and the concrete risk of removing it. If usage is truly negligible, say so honestly and whether deletion is still safe.

Keep the reply short. Skip boilerplate, file trees, and line-by-line walkthroughs unless essential.

This command will be available in chat with `/justify-file`.

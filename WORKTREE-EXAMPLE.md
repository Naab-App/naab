# Git worktree example – commands and merge instructions

This doc records the exact commands used to create an example worktree, make a change, and how to merge it back to `main`. The worktree branch is `example-worktree-demo` and the worktree directory is `../dms-fe-example-worktree` (sibling to this repo).

---

## 1. Commands we ran (in order)

### Check current state

```powershell
git status
git branch
```

### See existing worktrees

```powershell
git worktree list
```

### Create the worktree (new branch + new directory)

```powershell
git worktree add ../dms-fe-example-worktree -b example-worktree-demo
```

- `../dms-fe-example-worktree` = path where the worktree files live (new folder).
- `-b example-worktree-demo` = create and use this new branch in that worktree.
- Without `-b <branch>`, Git would expect the branch to already exist.

### Confirm it’s there

```powershell
git worktree list
```

You should see a second line with `dms-fe-example-worktree` and `[example-worktree-demo]`.

### Do work in the worktree

We switched into the worktree directory and created a file:

```powershell
cd ../dms-fe-example-worktree
# Then created WORKTREE-TEST.md (e.g. in editor or: Set-Content -Path WORKTREE-TEST.md -Value "...")
```

### Stage and commit in the worktree

```powershell
cd ../dms-fe-example-worktree
git add WORKTREE-TEST.md
git commit -m "chore: add WORKTREE-TEST.md from example worktree"
```

### Optional: see what’s only on the worktree branch

From the **main** repo directory:

```powershell
git log main..example-worktree-demo --oneline
```

---

## 2. How to merge the worktree branch back to main

Do these from the **main** repo (`dms-fe`), not from inside the worktree folder.

### Option A: Merge the branch into main (keeps branch history)

```powershell
git checkout main
git merge example-worktree-demo -m "Merge example-worktree-demo (worktree test)"
```

### Option B: Squash into a single commit on main

```powershell
git checkout main
git merge example-worktree-demo --squash
git commit -m "chore: add WORKTREE-TEST.md from example worktree"
```

### After merging (optional cleanup)

Remove the worktree and delete the branch if you no longer need them:

```powershell
git worktree remove ../dms-fe-example-worktree
# Or if the folder was already deleted:
# git worktree prune

git branch -d example-worktree-demo
```

---

## 3. Quick reference

| Goal                           | Command                                       |
| ------------------------------ | --------------------------------------------- |
| List worktrees                 | `git worktree list`                           |
| Add worktree (new branch)      | `git worktree add <path> -b <branch>`         |
| Add worktree (existing branch) | `git worktree add <path> <branch>`            |
| Remove worktree                | `git worktree remove <path>`                  |
| Prune stale worktree refs      | `git worktree prune`                          |
| Merge branch into main         | `git checkout main` then `git merge <branch>` |

The important idea: a **worktree** is a second (or third, etc.) working directory that shares the same `.git` repo and can be on a different branch. You edit in the worktree, commit on that branch, then merge that branch into `main` from your main worktree whenever you’re ready.

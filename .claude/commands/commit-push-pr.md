Commit staged + unstaged changes, push, and open a draft PR.

Pre-compute context before doing anything:

```bash
git status --short
git diff HEAD
git log --oneline -5
git branch --show-current
git remote get-url origin
```

Then:
1. Stage all tracked modifications (no `git add -A` — ask me if there are untracked files you're unsure about)
2. Write a commit message based on the actual diff (what changed and why, not what files)
3. Commit
4. Push (with `-u origin <branch>` if first push)
5. Create a draft PR with `gh pr create --draft` — title under 70 chars, body with Summary + Test plan sections
6. Return the PR URL

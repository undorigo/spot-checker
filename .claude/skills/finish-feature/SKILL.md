---
name: finish-feature
description: Closes a work session on Spot Checker in a fixed order - tests, lint and build, feature_list.json, PROGRESS.md, commit. Use it once a feature is implemented and the reviewer's findings are resolved.
---

# Finish a feature

Work through the steps in this order. If a step fails, stop, fix the cause and
start again at step 1. Do not skip a step, and do not weaken a test or a rule to
get past one.

Before you start:

- The current branch is a feature branch, not `main`.
- The `reviewer` subagent has checked this change, and its findings are fixed or
  answered.

## Steps

1. **Tests:** run `npm test`. Every test passes.
2. **Lint and build:** run `npm run lint`, then `npm run build`. The build
   contains the type check. Both pass.
3. **Feature list:** in `feature_list.json`, set `"passes": true` for the one
   feature of this session, but only if you carried out its `steps` and they
   work. `git diff feature_list.json` must show exactly one changed line. If the
   session did not complete a feature, leave the file alone.
4. **Progress:** update `PROGRESS.md`: what is done, the next step, open
   questions. Replace outdated text. The history is in Git.
5. **Decisions:** if the user approved something from the escalation list in
   `CLAUDE.md` during this session, `SECURITY_DECISIONS.md` has an entry with
   date and reasoning.
6. **Commit:** stage the files of this feature by name, check `git status` for
   leftovers, and commit with an English message that says what changed and why.

Stop here. Push or open a pull request only if the user asked for it. Only the
user merges.

## Report

Tell the user which feature is finished, the test result, what the reviewer
found, and what they need to decide or provide next.

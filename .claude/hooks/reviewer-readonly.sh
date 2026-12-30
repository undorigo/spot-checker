#!/bin/bash
# PreToolUse hook for the reviewer subagent: allows only commands that read.
#
# This is an allowlist. Exit code 2 blocks everything else. reviewer.md sets
# "onFailure: block", so a crash of this script blocks the command as well.
set -euo pipefail

command=$(jq -r '.tool_input.command // empty')

deny() {
  echo "Blocked: the reviewer is read-only. Allowed, one plain command per call:" >&2
  echo "git diff, git log, git show, git status, npm test, npm run lint." >&2
  exit 2
}

if [[ "$command" == "npm test" || "$command" == "npm run lint" ]]; then
  exit 0
fi

# Harmless characters only. This rules out chaining, quoting, substitution,
# redirects and line breaks.
plain='^[A-Za-z0-9 ./:=@^~,%+_-]+$'
[[ "$command" =~ $plain ]] || deny

reading='^git (diff|log|show|status)( |$)'
[[ "$command" =~ $reading ]] || deny

# --output writes a file, --ext-diff and --textconv start other programs.
# Git accepts shortened option names, so the prefixes count.
risky='--(ou|ext|textc)'
if [[ "$command" =~ $risky ]]; then
  deny
fi

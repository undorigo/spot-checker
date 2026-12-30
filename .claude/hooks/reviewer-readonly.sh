#!/bin/bash
# PreToolUse hook for the reviewer subagent: allows only commands that read.
#
# This is an allowlist. Exit code 2 blocks everything else. That includes a
# missing jq or unreadable input, because the command stays empty then.
# reviewer.md sets "onFailure: block" in case this script cannot start at all.
#
# Limit: npm test and npm run lint run code from the branch under review.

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
# redirects and line breaks. Without %, a --format cannot make Git start gpg.
plain='^[A-Za-z0-9 ./:=@^~,+_-]+$'
[[ "$command" =~ $plain ]] || deny

reading='^git (diff|log|show|status)( |$)'
[[ "$command" =~ $reading ]] || deny

# --output writes a file. --ext-diff, --textconv and --show-signature start
# other programs. Git accepts shortened option names, so the prefixes count.
risky='--(ou|ext|textc|show-si)'
if [[ "$command" =~ $risky ]]; then
  deny
fi

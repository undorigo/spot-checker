#!/bin/bash
# PreToolUse hook for every tool: blocks calls that name a .env file.
#
# Exit code 2 blocks the call. settings.json sets "onFailure": "block", so the
# call is blocked as well if this script crashes, for example without jq.
#
# Limit: it only sees names. A wildcard such as `cat .e*` or a recursive search
# still reaches the file.
set -euo pipefail

# Collect every string that can address a file: commands, paths, globs, URLs.
# Free text such as file contents stays out, so documents may mention the name.
# The pattern of a Grep call is a search text, not a path.
targets=$(jq -r '
  (if .tool_name == "Grep" then del(.tool_input.pattern) else . end)
  | .tool_input
  | .. | objects | to_entries[]
  | select(.key | test("command|path|file|glob|pattern|uri|url"; "i"))
  | .value | .. | strings
')

# Case-insensitive, because the default macOS file system is as well.
# process.env and import.meta.env do not match: a letter precedes the dot.
if grep -Eiq '(^|[^[:alnum:]_])\.env($|[^[:alnum:]_])' <<<"$targets"; then
  echo "Blocked: .env files are off limits in this project (see CLAUDE.md)." >&2
  echo "If a commit message or search text only mentions the name, write 'dotenv' instead." >&2
  exit 2
fi

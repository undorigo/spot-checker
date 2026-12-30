#!/bin/bash
# PreToolUse hook for every tool: blocks calls that name a .env file, including
# variants such as .env.local, .env_backup, .envrc and prod.env.
#
# Exit code 2 blocks the call. Only a clear "false" from jq lets a call pass, so
# a missing jq or unreadable input blocks as well. settings.json sets
# "onFailure": "block" in case this script cannot start at all.
#
# Limit: it only sees names. A wildcard such as `cat .e*`, quotes inside the
# name or a recursive search still reach the file.

# Check every string that can address a file: commands, paths, globs, URLs.
# Free text such as file contents stays out, so documents may mention the name.
# The pattern of a Grep call is a search text, not a path.
# process.env and import.meta.env are variables, not files.
# Case does not matter, because the default macOS file system ignores it too.
names_env=$(jq '
  (if .tool_name == "Grep" then del(.tool_input.pattern) else . end)
  | [
      .tool_input
      | .. | objects | to_entries[]
      | select(.key | test("command|cmd|args|path|file|glob|pattern|source|uri|url"; "i"))
      | .value | .. | strings | ascii_downcase
      | test("(?<!process)(?<!import\\.meta)\\.env(rc)?(?![a-z])")
    ]
  | any
')

case "$names_env" in
  false)
    exit 0
    ;;
  true)
    echo "Blocked: .env files are off limits in this project (see CLAUDE.md)." >&2
    echo "If a commit message or search text only mentions the name, write 'dotenv' instead." >&2
    ;;
  *)
    echo "Blocked: block-env.sh could not check this call. SECURITY_DECISIONS.md says how to repair it." >&2
    ;;
esac
exit 2

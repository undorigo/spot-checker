#!/bin/bash
# PostToolUse hook for Edit and Write: formats the changed file with Biome.
#
# The edit has already happened, so nothing is blocked here. Exit code 2 only
# shows Claude the error, usually a syntax error in the file.
set -uo pipefail

file=$(jq -r '.tool_input.file_path // empty')
biome="$CLAUDE_PROJECT_DIR/node_modules/.bin/biome"

# Skip files outside the project and fresh clones without node_modules.
[[ "$file" == "$CLAUDE_PROJECT_DIR"/* && -x "$biome" ]] || exit 0
cd "$CLAUDE_PROJECT_DIR" || exit 0

if ! output=$("$biome" format --write --files-ignore-unknown=true --no-errors-on-unmatched "$file" 2>&1); then
  echo "Biome could not format $file:" >&2
  echo "$output" >&2
  exit 2
fi

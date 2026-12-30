// Plain JavaScript on purpose: these tests need Node APIs, and the project has
// no Node type definitions.
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const hooksDir = join(import.meta.dirname, "../../.claude/hooks");
const ALLOWED = 0;
const BLOCKED = 2;

function runHook(script, input) {
  const stdin = typeof input === "string" ? input : JSON.stringify(input);
  return spawnSync(join(hooksDir, script), { input: stdin, encoding: "utf8" });
}

const bash = (command) => ({ tool_name: "Bash", tool_input: { command } });

describe("block-env.sh", () => {
  it.each([
    ["Read", { file_path: "/project/.env" }],
    ["Read", { file_path: ".env.local" }],
    ["Read", { file_path: "/project/.ENV" }],
    ["Edit", { file_path: "/project/.env", old_string: "a", new_string: "b" }],
    ["Write", { file_path: "/project/.env", content: "" }],
    ["Grep", { pattern: "KEY", path: "/project/.env" }],
    ["Grep", { pattern: "KEY", glob: ".env*" }],
    ["Glob", { pattern: "**/.env" }],
    ["Bash", { command: "cat .env" }],
    ["Bash", { command: "cat <.env" }],
    ["Bash", { command: "npm test && source ./.env" }],
    ["Bash", { command: 'cp "$HOME/project/.env" /tmp/copy' }],
    ["Bash", { command: "node --env-file=.env app.js" }],
    ["Bash", { command: "cat .env-backup" }],
    ["mcp__server__upload", { files: [{ as: "a.txt", path: "/project/.env" }] }],
  ])("blocks %s with %o", (tool_name, tool_input) => {
    const result = runHook("block-env.sh", { tool_name, tool_input });
    expect(result.status).toBe(BLOCKED);
    expect(result.stderr).toContain("off limits");
  });

  it.each([
    ["Read", { file_path: "/project/src/main.ts" }],
    ["Read", { file_path: "/project/.claude/hooks/block-env.sh" }],
    ["Write", { file_path: "/project/CLAUDE.md", content: "Never read or print `.env`" }],
    ["Edit", { file_path: "/project/.gitignore", old_string: "dist", new_string: ".env" }],
    ["Grep", { pattern: "\\.env", path: "/project/docs" }],
    ["Bash", { command: "npm test" }],
    ["Bash", { command: "node -e 'console.log(process.env.HOME)'" }],
    ["Bash", { command: "ls .environment" }],
    ["TaskList", {}],
  ])("allows %s with %o", (tool_name, tool_input) => {
    expect(runHook("block-env.sh", { tool_name, tool_input }).status).toBe(ALLOWED);
  });

  it("fails on unreadable input, which settings.json turns into a block", () => {
    expect(runHook("block-env.sh", "not json").status).not.toBe(ALLOWED);
  });
});

describe("reviewer-readonly.sh", () => {
  it.each([
    "git diff main...HEAD",
    "git diff main...HEAD -- src/rules/index.ts",
    "git log main..HEAD --oneline",
    "git show HEAD:package.json",
    "git status",
    "npm test",
    "npm run lint",
  ])("allows %s", (command) => {
    expect(runHook("reviewer-readonly.sh", bash(command)).status).toBe(ALLOWED);
  });

  it.each([
    "",
    "touch file",
    "git commit -m x",
    "git push",
    "git difftool",
    "git diff && touch file",
    "git diff; touch file",
    "git diff > file",
    "git diff $(touch file)",
    "git diff `touch file`",
    "git status\ntouch file",
    "git diff --output=file",
    'git diff "--output=file"',
    "git diff --{o,}utput=file",
    "git log --ext-diff",
    "git -c core.pager=touch log",
    "npm test -- --outputFile=file",
    "npm run format",
    "npm install left-pad",
  ])("blocks %j", (command) => {
    const result = runHook("reviewer-readonly.sh", bash(command));
    expect(result.status).toBe(BLOCKED);
    expect(result.stderr).toContain("read-only");
  });
});

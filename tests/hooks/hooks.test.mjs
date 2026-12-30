// Plain JavaScript on purpose: these tests need Node APIs, and the project has
// no Node type definitions.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const claudeDir = join(import.meta.dirname, "../../.claude");
const ALLOWED = 0;
const BLOCKED = 2;

function runHook(script, input, env = process.env) {
  const stdin = typeof input === "string" ? input : JSON.stringify(input);
  return spawnSync(join(claudeDir, "hooks", script), { input: stdin, encoding: "utf8", env });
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
    ["Bash", { command: "grep -f.env README.md" }],
    ["Bash", { command: "cat .env-backup" }],
    ["Bash", { command: "cat .env_backup" }],
    ["Bash", { command: "cat .env2" }],
    ["Bash", { command: "cat .envrc" }],
    ["Bash", { command: "cat config/prod.env" }],
    ["WebFetch", { url: "file:///project/.env", prompt: "Show it" }],
    ["mcp__server__open", { uri: "file:///project/.env" }],
    ["mcp__server__copy", { source: "/project/.env" }],
    ["mcp__server__run", { cmd: "cat .env" }],
    ["mcp__server__run", { command: "cat", args: [".env"] }],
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
    ["Bash", { command: "npm test", description: "Test the .env hook" }],
    ["Bash", { command: "node -e 'console.log(process.env.HOME)'" }],
    ["Bash", { command: "git grep import.meta.env src" }],
    ["Bash", { command: "ls .environment" }],
    ["TaskList", {}],
  ])("allows %s with %o", (tool_name, tool_input) => {
    expect(runHook("block-env.sh", { tool_name, tool_input }).status).toBe(ALLOWED);
  });

  it("blocks unreadable input", () => {
    expect(runHook("block-env.sh", "not json").status).toBe(BLOCKED);
  });

  it("blocks when jq is missing", () => {
    const result = runHook("block-env.sh", bash("npm test"), { PATH: "/nonexistent" });
    expect(result.status).toBe(BLOCKED);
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
    "git diff --textconv",
    "git log --show-signature",
    "git log --format=%GG",
    "git -c core.pager=touch log",
    "npm test -- --outputFile=file",
    "npm run format",
    "npm install left-pad",
  ])("blocks %j", (command) => {
    const result = runHook("reviewer-readonly.sh", bash(command));
    expect(result.status).toBe(BLOCKED);
    expect(result.stderr).toContain("read-only");
  });

  it("blocks unreadable input", () => {
    expect(runHook("reviewer-readonly.sh", "not json").status).toBe(BLOCKED);
  });
});

describe("wiring", () => {
  const read = (path) => readFileSync(join(claudeDir, path), "utf8");

  it("runs block-env.sh before every tool call and blocks if it cannot start", () => {
    expect(JSON.parse(read("settings.json")).hooks.PreToolUse).toContainEqual({
      matcher: "*",
      hooks: expect.arrayContaining([
        expect.objectContaining({
          type: "command",
          command: expect.stringMatching(/\/block-env\.sh$/),
          onFailure: "block",
        }),
      ]),
    });
  });

  it("limits the reviewer to reading tools and to reviewer-readonly.sh", () => {
    const frontmatter = read("agents/reviewer.md").split("---\n")[1];
    expect(frontmatter).toContain("\ntools: Read, Grep, Glob, Bash\n");
    expect(frontmatter).toMatch(
      /matcher: Bash\n\s+hooks:\n\s+- type: command\n\s+command: \S+\/reviewer-readonly\.sh\n\s+args: \[\]\n\s+onFailure: block\n/,
    );
  });
});

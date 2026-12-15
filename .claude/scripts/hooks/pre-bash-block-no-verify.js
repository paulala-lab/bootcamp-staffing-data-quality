#!/usr/bin/env node
// Vendored from block-no-verify@1.1.2 (npm) — blocks git-hook bypasses in Bash tool calls.

const GIT_COMMANDS_WITH_NO_VERIFY = ['commit', 'push', 'merge', 'cherry-pick', 'rebase', 'am'];
const VALID_BEFORE_GIT = ' \t\n\r;&|$`(<{!"\']/.~\\';

function isInComment(input, idx) {
  const lineStart = input.lastIndexOf('\n', idx - 1) + 1;
  const before = input.slice(lineStart, idx);
  for (let i = 0; i < before.length; i++) {
    if (before.charAt(i) === '#') {
      const prev = i > 0 ? before.charAt(i - 1) : '';
      if (prev !== '$' && prev !== '\\') return true;
    }
  }
  return false;
}

function findGit(input, start) {
  let pos = start;
  while (pos < input.length) {
    const idx = input.indexOf('git', pos);
    if (idx === -1) return null;
    const isExe = input.slice(idx + 3, idx + 7).toLowerCase() === '.exe';
    const len = isExe ? 7 : 3;
    const after = input[idx + len] || ' ';
    if (!/[\s"']/.test(after)) {
      pos = idx + 1;
      continue;
    }
    const before = idx > 0 ? input[idx - 1] : ' ';
    if (VALID_BEFORE_GIT.includes(before)) return { idx, len };
    pos = idx + 1;
  }
  return null;
}

function detectGitCommand(input) {
  let start = 0;
  while (start < input.length) {
    const git = findGit(input, start);
    if (!git) return null;
    if (isInComment(input, git.idx)) {
      start = git.idx + git.len;
      continue;
    }
    for (const cmd of GIT_COMMANDS_WITH_NO_VERIFY) {
      const cmdIdx = input.indexOf(cmd, git.idx + git.len);
      if (cmdIdx === -1) continue;
      const before = cmdIdx > 0 ? input[cmdIdx - 1] : ' ';
      const after = input[cmdIdx + cmd.length] || ' ';
      if (!/\s/.test(before)) continue;
      if (!/[\s;&#|>)\]}"']/.test(after) && after !== '') continue;
      if (/[;|]/.test(input.slice(git.idx + git.len, cmdIdx))) continue;
      if (isInComment(input, cmdIdx)) continue;
      return cmd;
    }
    start = git.idx + git.len;
  }
  return null;
}

function hasNoVerifyFlag(input, command) {
  if (/--no-verify\b/.test(input)) return true;
  // -n is shorthand for --no-verify only on commit (push -n is --dry-run, merge -n is --no-commit)
  if (command === 'commit') {
    if (/\s-n(?:\s|$)/.test(input) || /\s-n[a-zA-Z]/.test(input)) return true;
  }
  return false;
}

function hasHooksPathOverride(input) {
  return /-c\s+["']?core\.hooksPath\s*=/.test(input);
}

function extractCommand(raw) {
  const trimmed = raw.trim();
  if (!trimmed.startsWith('{')) return raw;
  try {
    const parsed = JSON.parse(trimmed);
    const command = parsed && parsed.tool_input && parsed.tool_input.command;
    return typeof command === 'string' ? command : raw;
  } catch {
    return raw;
  }
}

let data = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', chunk => (data += chunk));
process.stdin.on('end', () => {
  if (!data.trim()) process.exit(0);
  const command = extractCommand(data);
  const gitCommand = detectGitCommand(command);
  if (!gitCommand) process.exit(0);
  if (hasNoVerifyFlag(command, gitCommand)) {
    console.error(`BLOCKED: --no-verify flag is not allowed with git ${gitCommand}. Git hooks must not be bypassed.`);
    process.exit(2);
  }
  if (hasHooksPathOverride(command)) {
    console.error(`BLOCKED: Overriding core.hooksPath is not allowed with git ${gitCommand}. Git hooks must not be bypassed.`);
    process.exit(2);
  }
  process.exit(0);
});
if (process.stdin.isTTY) process.exit(0);

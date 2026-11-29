import type { RawCommit, Hunk, ParsedCommit } from '../core/types.js';

import { DEFAULT_SKIP_PATTERNS, shouldSkip, isSkippedPath } from '../core/skip.js';

export { DEFAULT_SKIP_PATTERNS, shouldSkip };

/** @internal Parse `@@ -oldStart,oldLen +newStart,newLen @@` header (a missing length is 1). */
function parseHunkHeader(line: string): { oldStart: number; newStart: number; oldLen: number; newLen: number } | null {
  const m = /^@@\s+-(\d+)(?:,(\d+))?\s+\+(\d+)(?:,(\d+))?\s+@@/.exec(line);
  if (!m) return null;
  return {
    oldStart: parseInt(m[1] as string, 10),
    newStart: parseInt(m[3] as string, 10),
    oldLen: m[2] === undefined ? 1 : parseInt(m[2], 10),
    newLen: m[4] === undefined ? 1 : parseInt(m[4], 10),
  };
}

const C_ESCAPES: Record<string, number> = { a: 7, b: 8, f: 12, n: 10, r: 13, t: 9, v: 11, '\\': 92, '"': 34 };

/**
 * Undo git's C-style path quoting (`"a/\355\225\234.txt"`): escapes `\a \b \f \n \r \t \v \\ \"` and three-digit octal bytes, decoded as UTF-8.
 * Invariant: a path that does not start and end with `"` is returned unchanged; quoting any string with `quoteGitPath` and unquoting gives the string back.
 */
export function unquoteGitPath(raw: string): string {
  if (raw.length < 2 || !raw.startsWith('"') || !raw.endsWith('"')) return raw;
  const body = raw.slice(1, -1);
  const bytes: number[] = [];
  for (let i = 0; i < body.length; i++) {
    const ch = body[i] as string;
    if (ch !== '\\') {
      bytes.push(...Buffer.from(ch, 'utf8'));
      continue;
    }
    const oct = /^[0-7]{3}/.exec(body.slice(i + 1));
    if (oct !== null) {
      bytes.push(parseInt(oct[0], 8) & 0xff);
      i += 3;
      continue;
    }
    const next = body[i + 1];
    const code = next === undefined ? undefined : C_ESCAPES[next];
    if (code !== undefined) {
      bytes.push(code);
      i++;
    } else {
      bytes.push(92);
    }
  }
  return Buffer.from(bytes).toString('utf8');
}

/** The path in a `--- ` / `+++ ` header line: unquoted, without git's trailing tab, without the `a/` or `b/` prefix; null for /dev/null. */
function headerPath(rest: string, prefix: 'a/' | 'b/'): string | null {
  const raw = rest.startsWith('"') ? unquoteGitPath(rest.trimEnd()) : (rest.split('\t', 1)[0] as string);
  if (raw === '/dev/null') return null;
  return raw.startsWith(prefix) ? raw.slice(2) : raw;
}

/**
 * Whether the old file is inside a `/* ... *\/` block comment after `line`, given the state before it.
 * Cheap on purpose: only a line that starts with `/*` opens a comment (a `/*` inside a string or glob is ignored), and any `*\/` closes it.
 */
function nextCommentState(inComment: boolean, line: string): boolean {
  if (inComment) return !line.includes('*/');
  const t = line.trimStart();
  return t.startsWith('/*') && !t.includes('*/', 2);
}

/**
 * Parse a RawCommit's diff into structured hunks.
 * Lines prefixed with `-` (but not `---`) go into deletedLines *without* the prefix.
 * Lines prefixed with `+` (but not `+++`) go into addedLines *without* the prefix.
 * Hunks whose filePath matches skipPatterns are omitted entirely.
 */
export function parseDiff(commit: RawCommit, skipPatterns: string[]): ParsedCommit {
  const lines = commit.rawDiff.split('\n');
  const hunks: Hunk[] = [];

  let currentFile: string | null = null;
  let oldPath: string | null = null;
  let currentHunk: Hunk | null = null;
  let skipCurrentFile = false;
  /** True from a `diff --git` line to the first `@@` of that file: the only place `--- ` and `+++ ` are headers. */
  let inHeader = true;
  /** Whether the old file is inside a block comment after the old-side lines of this git hunk seen so far. */
  let inComment = false;
  /** Line numbers (old and new file) of the next line in the git hunk, and the old/new lines the `@@` header still promises. */
  let oldLine = 0;
  let newLine = 0;
  let oldLeft = 0;
  let newLeft = 0;
  /** `@@` old start of the git hunk being read; every block of the hunk shares it for its id. */
  let groupStart = 0;

  const fresh = (): Hunk => ({
    filePath: currentFile as string,
    oldStart: oldLine,
    newStart: newLine,
    groupStart,
    deletedLines: [],
    addedLines: [],
    startsInComment: inComment,
  });

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i] as string;

    if (line.startsWith('diff --git ')) {
      inHeader = true;
      currentHunk = null;
      currentFile = null;
      oldPath = null;
      skipCurrentFile = false;
      continue;
    }

    // A header-less diff (no `diff --git` line) starts a file after the previous hunk is used up: `--- ` followed by `+++ `.
    if (!inHeader && oldLeft <= 0 && newLeft <= 0 && line.startsWith('--- ') && (lines[i + 1] ?? '').startsWith('+++ ')) inHeader = true;

    // Binary-file marker
    if (inHeader && /^Binary files .* differ/.test(line)) {
      currentHunk = null;
      continue;
    }

    if (inHeader && line.startsWith('--- ')) {
      currentHunk = null;
      oldPath = headerPath(line.slice(4), 'a/');
      continue;
    }

    if (inHeader && line.startsWith('+++ ')) {
      currentHunk = null;
      // A deleted file has `+++ /dev/null`: it is a burial like any other, under its old path.
      currentFile = headerPath(line.slice(4), 'b/') ?? oldPath;
      skipCurrentFile = currentFile !== null && isSkippedPath(currentFile, skipPatterns);
      continue;
    }

    // Hunk header
    if (line.startsWith('@@')) {
      const coords = parseHunkHeader(line);
      if (coords === null) continue;
      inHeader = false;
      if (currentFile === null || skipCurrentFile) {
        currentHunk = null;
        continue;
      }
      inComment = false;
      oldLine = coords.oldStart;
      newLine = coords.newStart;
      oldLeft = coords.oldLen;
      newLeft = coords.newLen;
      groupStart = coords.oldStart;
      currentHunk = fresh();
      hunks.push(currentHunk);
      continue;
    }

    if (currentHunk === null) continue;

    // Deleted line: starts with '-' (a '--- ' line inside a hunk is a deleted '-- ' line, e.g. an SQL or Lua comment)
    if (line.startsWith('-')) {
      currentHunk.deletedLines.push(line.slice(1));
      inComment = nextCommentState(inComment, line.slice(1));
      oldLine++;
      oldLeft--;
      continue;
    }

    if (line.startsWith('+')) {
      currentHunk.addedLines.push(line.slice(1));
      newLine++;
      newLeft--;
      continue;
    }

    // Context line: close the current sub-hunk and open a fresh one at the next old line, so each
    // deletedLines/addedLines is one contiguous run with its real start line.
    if (line.startsWith(' ') || line === '') {
      if (line.startsWith(' ')) inComment = nextCommentState(inComment, line.slice(1));
      oldLine++;
      newLine++;
      oldLeft--;
      newLeft--;
      if (currentFile !== null && !skipCurrentFile) {
        currentHunk = fresh();
        hunks.push(currentHunk);
      }
      continue;
    }

    // Other lines (`\ No newline at end of file`, index lines etc.) — ignore
  }

  // Filter out empty hunks (sub-hunks created by context-line splits with no actual changes).
  const nonEmptyHunks = hunks.filter(h => h.deletedLines.length > 0 || h.addedLines.length > 0);

  return { meta: { hash: commit.hash, authorEmail: commit.authorEmail, subject: commit.subject, body: commit.body, authorDate: commit.authorDate, committerTimestamp: commit.committerTimestamp }, hunks: nonEmptyHunks };
}

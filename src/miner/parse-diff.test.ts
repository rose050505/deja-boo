import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { parseDiff, shouldSkip, unquoteGitPath } from './parse-diff.js';
import { extractBlocks } from './block-extract.js';
import type { RawCommit } from '../core/types.js';

function makeCommit(rawDiff: string): RawCommit {
  return {
    hash: 'a'.repeat(40),
    authorEmail: 'test@example.com',
    subject: 'test commit',
    body: '',
    authorDate: '2024-01-01T00:00:00Z',
    committerTimestamp: 1704067200,
    rawDiff,
  };
}

const DIFF_TWO_FILES = `\
diff --git a/src/foo.ts b/src/foo.ts
--- a/src/foo.ts
+++ b/src/foo.ts
@@ -1,4 +1,3 @@
 const a = 1;
-const b = 2;
-const c = 3;
+const bc = 23;
 const d = 4;
diff --git a/src/bar.ts b/src/bar.ts
--- a/src/bar.ts
+++ b/src/bar.ts
@@ -5,3 +5,4 @@
 function hello() {
-  return 'old';
+  return 'new';
+  // extra comment
 }`;

describe('parseDiff', () => {
  it('parses two hunks across two files correctly', () => {
    const result = parseDiff(makeCommit(DIFF_TWO_FILES), []);
    expect(result.hunks).toHaveLength(2);

    const h0 = result.hunks[0]!;
    expect(h0.filePath).toBe('src/foo.ts');
    expect(h0.oldStart).toBe(2); // the first deleted line is old line 2; the @@ start (1) is kept in groupStart
    expect(h0.groupStart).toBe(1);
    expect(h0.newStart).toBe(2);
    expect(h0.deletedLines).toEqual(['const b = 2;', 'const c = 3;']);
    expect(h0.addedLines).toEqual(['const bc = 23;']);

    const h1 = result.hunks[1]!;
    expect(h1.filePath).toBe('src/bar.ts');
    expect(h1.deletedLines).toEqual(["  return 'old';"]);
    expect(h1.addedLines).toEqual(["  return 'new';", '  // extra comment']);
  });

  it('file matching skip-pattern produces no hunks', () => {
    const result = parseDiff(makeCommit(DIFF_TWO_FILES), ['src/foo.ts']);
    const paths = result.hunks.map(h => h.filePath);
    expect(paths).not.toContain('src/foo.ts');
    expect(paths).toContain('src/bar.ts');
  });

  it('node_modules/ directory is skipped', () => {
    const diff = `\
diff --git a/node_modules/pkg/index.js b/node_modules/pkg/index.js
--- a/node_modules/pkg/index.js
+++ b/node_modules/pkg/index.js
@@ -1,2 +1,2 @@
-old line
+new line`;
    const result = parseDiff(makeCommit(diff), ['node_modules/']);
    expect(result.hunks).toHaveLength(0);
  });

  it('--- / +++ header lines are not treated as deleted/added lines', () => {
    const result = parseDiff(makeCommit(DIFF_TWO_FILES), []);
    for (const hunk of result.hunks) {
      for (const line of hunk.deletedLines) {
        expect(line.startsWith('-- ')).toBe(false);
      }
      for (const line of hunk.addedLines) {
        expect(line.startsWith('++ ')).toBe(false);
      }
    }
  });

  it('diff with no hunks returns empty array', () => {
    const diff = `diff --git a/README.md b/README.md\n`;
    const result = parseDiff(makeCommit(diff), []);
    expect(result.hunks).toHaveLength(0);
  });

  it('binary file markers produce no hunks', () => {
    const diff = `\
diff --git a/image.png b/image.png
Binary files a/image.png and b/image.png differ`;
    const result = parseDiff(makeCommit(diff), []);
    expect(result.hunks).toHaveLength(0);
  });

  it('meta fields are copied from the commit', () => {
    const commit = makeCommit('');
    const result = parseDiff(commit, []);
    expect(result.meta.hash).toBe(commit.hash);
    expect(result.meta.authorEmail).toBe(commit.authorEmail);
    expect(result.meta.subject).toBe(commit.subject);
    expect(result.meta.authorDate).toBe(commit.authorDate);
  });

  it('deleted lines have the leading - prefix stripped exactly once', () => {
    // A line like '-1' in source appears as '-1' in diff (actual diff prefix + content).
    // After prefix removal it must be '1'... wait: the diff line is '-<content>',
    // so '-1' as diff content means the original source had '-1'. After stripping
    // the diff '-' prefix we get '1'. But if original source is '--count', the diff
    // line is '---count', and we strip one '-', leaving '--count'. Let's verify:
    const diff = `\
diff --git a/main.c b/main.c
--- a/main.c
+++ b/main.c
@@ -1,2 +1,1 @@
---count;
+doSomething();`;
    const result = parseDiff(makeCommit(diff), []);
    expect(result.hunks[0]!.deletedLines).toEqual(['--count;']);
  });
});

describe('shouldSkip', () => {
  it('directory prefix skip works', () => {
    expect(shouldSkip('node_modules/pkg/index.js', ['node_modules/'])).toBe(true);
  });
  it('exact basename skip works', () => {
    expect(shouldSkip('some/path/package-lock.json', ['package-lock.json'])).toBe(true);
  });
  it('non-matching path is not skipped', () => {
    expect(shouldSkip('src/main.ts', ['node_modules/'])).toBe(false);
  });
});

describe('parseDiff – block comment context', () => {
  const diff = (ctx: string[], del: string[]): string => [
    'diff --git a/lib/request.js b/lib/request.js', '--- a/lib/request.js', '+++ b/lib/request.js', '@@ -10,7 +10,3 @@',
    ...ctx.map(l => ' ' + l), ...del.map(l => '-' + l), ' tail();',
  ].join('\n');

  it('a hunk after context lines that open a comment starts inside it', () => {
    const r = parseDiff(makeCommit(diff(['/**', ' * Request.'], [' * a', ' * b', ' * c', ' */'])), []);
    expect(r.hunks.map(h => h.startsInComment)).toEqual([true]);
  });
  it('a closed comment, a plain hunk, and a `/*` inside a string do not start a hunk inside a comment', () => {
    for (const ctx of [['/** x */', 'a();'], ['a();', 'b();'], ["glob('src/**/*.js');"]]) {
      expect(parseDiff(makeCommit(diff(ctx, ['x();', 'y();'])), []).hunks.map(h => h.startsInComment)).toEqual([false]);
    }
  });
});

/** git's own quoting (core.quotePath on): control characters, quote, backslash and non-ASCII bytes become escapes. */
function quoteGitPath(p: string): string {
  let out = '"';
  for (const b of Buffer.from(p, 'utf8')) {
    const named: Record<number, string> = { 7: '\\a', 8: '\\b', 9: '\\t', 10: '\\n', 11: '\\v', 12: '\\f', 13: '\\r', 34: '\\"', 92: '\\\\' };
    if (named[b] !== undefined) out += named[b];
    else if (b < 32 || b >= 127) out += '\\' + b.toString(8).padStart(3, '0');
    else out += String.fromCharCode(b);
  }
  return out + '"';
}

describe('parseDiff – every block of a git hunk keeps its own start line', () => {
  // old file: lines 1..20; deletes 3-4 and 9-11 and 15 (context 5-8 and 12-14 between them)
  const diff = [
    'diff --git a/src/a.ts b/src/a.ts', 'index 1..2 100644', '--- a/src/a.ts', '+++ b/src/a.ts', '@@ -1,17 +1,11 @@',
    ' l1', ' l2', '-l3', '-l4', ' l5', ' l6', ' l7', ' l8', '-l9', '-l10', '-l11', ' l12', ' l13', ' l14', '-l15', ' l16', ' l17',
  ].join('\n');

  it('gives each run its real old line and all runs the @@ start for the id', () => {
    const r = parseDiff(makeCommit(diff), []);
    expect(r.hunks.map(h => h.oldStart)).toEqual([3, 9, 15]);
    expect(r.hunks.map(h => h.groupStart)).toEqual([1, 1, 1]);
    expect(r.hunks.map(h => h.deletedLines.length)).toEqual([2, 3, 1]);
  });

  it('block hunkStart is the real line of the first kept line; groupStart is the @@ start', () => {
    const r = parseDiff(makeCommit(diff), []);
    const blocks = r.hunks.flatMap(h => extractBlocks(h, 'deleted', 2));
    expect(blocks.map(b => [b.hunkStart, b.groupStart])).toEqual([[3, 1], [9, 1]]);
  });

  it('property: each run starts at the old line of its first deleted line', () => {
    fc.assert(fc.property(
      fc.array(fc.tuple(fc.integer({ min: 1, max: 4 }), fc.integer({ min: 1, max: 4 })), { minLength: 1, maxLength: 6 }),
      fc.integer({ min: 1, max: 500 }),
      (runs, start) => {
        // runs: [context length, deleted length] pairs, then one trailing context line
        const body: string[] = [];
        const expected: number[] = [];
        let old = start;
        for (const [ctx, del] of runs) {
          for (let i = 0; i < ctx; i++) { body.push(` c${old}`); old++; }
          expected.push(old);
          for (let i = 0; i < del; i++) { body.push(`-d${old}`); old++; }
        }
        body.push(` c${old}`);
        const text = ['diff --git a/f.ts b/f.ts', '--- a/f.ts', '+++ b/f.ts', `@@ -${start},${old - start + 1} +${start},1 @@`, ...body].join('\n');
        const hunks = parseDiff(makeCommit(text), []).hunks;
        expect(hunks.map(h => h.oldStart)).toEqual(expected);
        for (const h of hunks) expect(h.deletedLines[0]).toBe(`d${h.oldStart}`);
      },
    ));
  });
});

describe('parseDiff – whole-file deletions', () => {
  const diff = [
    'diff --git a/lib/old.js b/lib/old.js', 'deleted file mode 100644', 'index 1..0', '--- a/lib/old.js', '+++ /dev/null', '@@ -1,3 +0,0 @@', '-a();', '-b();', '-c();',
  ].join('\n');

  it('mines a deleted file under its old path', () => {
    const r = parseDiff(makeCommit(diff), []);
    expect(r.hunks.map(h => [h.filePath, h.oldStart, h.deletedLines])).toEqual([['lib/old.js', 1, ['a();', 'b();', 'c();']]]);
  });
  it('still applies the skip list to a deleted file', () => {
    expect(parseDiff(makeCommit(diff), ['lib/']).hunks).toEqual([]);
    expect(parseDiff(makeCommit(diff.replaceAll('lib/old.js', 'package-lock.json')), ['package-lock.json']).hunks).toEqual([]);
  });
  it('does not carry a deleted file path into the next file', () => {
    const next = ['diff --git a/x.js b/x.js', '--- a/x.js', '+++ b/x.js', '@@ -1,1 +1,1 @@', '-q', '+r'].join('\n');
    expect(parseDiff(makeCommit(`${diff}\n${next}`), []).hunks.map(h => h.filePath)).toEqual(['lib/old.js', 'x.js']);
  });
  it('a created file (--- /dev/null) has no deleted lines', () => {
    const add = ['diff --git a/n.js b/n.js', 'new file mode 100644', '--- /dev/null', '+++ b/n.js', '@@ -0,0 +1,2 @@', '+a', '+b'].join('\n');
    const r = parseDiff(makeCommit(add), []);
    expect(r.hunks.map(h => [h.filePath, h.deletedLines.length, h.addedLines.length])).toEqual([['n.js', 0, 2]]);
  });
});

describe('parseDiff – deleted lines that look like headers', () => {
  const diff = (del: string[]): string => [
    'diff --git a/q.sql b/q.sql', 'index 1..2 100644', '--- a/q.sql', '+++ b/q.sql', `@@ -1,${del.length + 1} +1,1 @@`, ...del.map(l => '-' + l), ' end;',
  ].join('\n');

  it('keeps deleted SQL and Lua comment lines (`-- x` shows as `--- x`)', () => {
    const r = parseDiff(makeCommit(diff(['-- first', 'select 1;', '-- second', 'select 2;'])), []);
    expect(r.hunks).toHaveLength(1);
    expect(r.hunks[0]!.filePath).toBe('q.sql');
    expect(r.hunks[0]!.deletedLines).toEqual(['-- first', 'select 1;', '-- second', 'select 2;']);
  });
  it('keeps an added `++ x` line (`+++ x`) and the file it is in', () => {
    const t = ['diff --git a/c.txt b/c.txt', '--- a/c.txt', '+++ b/c.txt', '@@ -1,2 +1,2 @@', '-old', '+++ plus', ' keep'].join('\n');
    const r = parseDiff(makeCommit(t), []);
    expect(r.hunks.map(h => [h.filePath, h.addedLines])).toEqual([['c.txt', ['++ plus']]]);
  });
  it('a header-less diff still starts the next file after the hunk is used up', () => {
    const t = ['--- a/a.txt', '+++ b/a.txt', '@@ -1,1 +1,1 @@', '-x', '+y', '--- a/b.txt', '+++ b/b.txt', '@@ -1,1 +1,1 @@', '-p', '+q'].join('\n');
    expect(parseDiff(makeCommit(t), []).hunks.map(h => [h.filePath, h.deletedLines])).toEqual([['a.txt', ['x']], ['b.txt', ['p']]]);
  });
  it('property: any deleted lines, however they start, stay deleted lines of the file', () => {
    const line = fc.oneof(fc.string({ maxLength: 12 }), fc.string({ maxLength: 8 }).map(s => '-- ' + s), fc.string({ maxLength: 8 }).map(s => '-- a/' + s));
    fc.assert(fc.property(fc.array(line.filter(l => !l.includes('\n') && !l.includes('\r')), { minLength: 1, maxLength: 8 }), del => {
      const r = parseDiff(makeCommit(diff(del)), []);
      expect(r.hunks.flatMap(h => h.deletedLines).length).toBe(del.length);
      expect(r.hunks.flatMap(h => h.deletedLines)).toEqual(del);
      expect(new Set(r.hunks.map(h => h.filePath))).toEqual(new Set(['q.sql']));
    }));
  });
});

describe('parseDiff – quoted paths', () => {
  it('unquotes octal UTF-8 escapes (Korean file name)', () => {
    expect(unquoteGitPath('"a/\\355\\225\\234.txt"')).toBe('a/\ud55c.txt');
  });
  it('reads a quoted header path and strips the prefix', () => {
    const t = ['diff --git "a/\\355\\225\\234.txt" "b/\\355\\225\\234.txt"', '--- "a/\\355\\225\\234.txt"', '+++ "b/\\355\\225\\234.txt"', '@@ -1,1 +1,1 @@', '-x', '+y'].join('\n');
    expect(parseDiff(makeCommit(t), []).hunks.map(h => h.filePath)).toEqual(['\ud55c.txt']);
  });
  it('a path with a space has git\'s trailing tab removed', () => {
    const t = ['diff --git a/my file.txt b/my file.txt', '--- a/my file.txt\t', '+++ b/my file.txt\t', '@@ -1,1 +1,1 @@', '-x', '+y'].join('\n');
    expect(parseDiff(makeCommit(t), []).hunks.map(h => h.filePath)).toEqual(['my file.txt']);
  });
  it('a quoted deleted file uses its old path', () => {
    const t = ['diff --git "a/d\\303\\251j\\303\\240.js" "b/d\\303\\251j\\303\\240.js"', '--- "a/d\\303\\251j\\303\\240.js"', '+++ /dev/null', '@@ -1,1 +0,0 @@', '-x'].join('\n');
    expect(parseDiff(makeCommit(t), []).hunks.map(h => h.filePath)).toEqual(['d\u00e9j\u00e0.js']);
  });
  it('property: unquote(quote(path)) is the path; unquoted text is unchanged', () => {
    fc.assert(fc.property(fc.string({ unit: 'binary', maxLength: 20 }), p => {
      expect(unquoteGitPath(quoteGitPath(p))).toBe(p);
    }));
    fc.assert(fc.property(fc.string({ maxLength: 20 }).filter(p => !(p.startsWith('"') && p.endsWith('"'))), p => {
      expect(unquoteGitPath(p)).toBe(p);
    }));
  });
});

const seen = new Set<string>();

/**
 * Write one `deja-boo: <message>` line to stderr, once per distinct message per process: a git call that failed must not pass silently, nor repeat on every file.
 * Invariant: the same message is written at most once; the line always ends with a newline.
 */
export function gitWarn(message: string): void {
  if (seen.has(message)) return;
  seen.add(message);
  process.stderr.write(`deja-boo: ${message}\n`);
}

/** First non-empty line of git's stderr, for a one-line message. */
export function firstLine(text: string): string {
  return text.split(/\r?\n/).find(l => l.trim() !== '')?.trim() ?? 'no message';
}

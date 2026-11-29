import { statSync } from 'node:fs';
import { join } from 'node:path';
import type { ObituaryFile } from '../core/types.js';
import { GRAVEYARD_FILE, OBITUARY_FILE, loadObituaries, readGraveyard, type GraveyardLoad } from '../watch/load.js';

export interface GraveyardSource {
  /** The graveyard and obituaries as they are on disk now (re-read when either file's mtime or size changed since the last call). */
  current(): { graveyard: GraveyardLoad; obituaries: ObituaryFile | null; reloaded: boolean };
}

function stamp(root: string, file: string): string {
  try {
    const s = statSync(join(root, file));
    return `${s.mtimeMs}:${s.size}`;
  } catch {
    return 'absent';
  }
}

/**
 * Serve `<root>/.deja-boo/` data to a long-running process: reads once, then again only when `graveyard.json` or `obituaries.json` changed on disk, so a re-index is picked up without a restart.
 * Invariant: `current()` equals a fresh `readGraveyard(root)` whenever the files changed since the previous call, and the previous result otherwise.
 */
export function createGraveyardSource(root: string): GraveyardSource {
  let key: string | undefined;
  let last: { graveyard: GraveyardLoad; obituaries: ObituaryFile | null } | undefined;
  return {
    current() {
      const now = `${stamp(root, GRAVEYARD_FILE)}|${stamp(root, OBITUARY_FILE)}`;
      if (last === undefined || now !== key) {
        key = now;
        last = { graveyard: readGraveyard(root), obituaries: loadObituaries(root).file };
        return { ...last, reloaded: true };
      }
      return { ...last, reloaded: false };
    },
  };
}

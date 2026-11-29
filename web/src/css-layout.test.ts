import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { BOO_END_MS } from './ghost.ts';

const css = readFileSync(new URL('./style.css', import.meta.url), 'utf8');
const rule = (sel: string): string => {
  const m = css.match(new RegExp(`(?:^|\\n)${sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\{([^}]*)\\}`));
  return m?.[1] ?? '';
};

// vitest has no layout engine, so this checks the CSS text. The real check
// (scrollWidth <= innerWidth at 1920 and 375) was done in headless Chrome.
describe('graveyard scroll containment', () => {
  it('main grid column cannot be stretched by the wide .gy-inner', () => {
    expect(rule('main')).toMatch(/grid-template-columns:\s*minmax\(0,\s*1fr\)/);
  });
  it('#gy-scroll scrolls on its own', () => {
    expect(rule('.gy-scroll')).toMatch(/overflow:\s*auto/);
  });
});

describe('stamp and BOO bubble', () => {
  it('the stamp starts after the bubble is gone (BOO_END_MS) and fades out after it started', () => {
    const m = css.match(/\.stamp \{ animation: stamp-in [^;]* ([\d.]+)s both, stamp-out [\d.]+s ease ([\d.]+)s forwards;/);
    expect(m).not.toBeNull();
    expect(Number(m![1]) * 1000).toBeGreaterThanOrEqual(BOO_END_MS);
    expect(Number(m![2])).toBeGreaterThan(Number(m![1]) + 0.35);
  });
});

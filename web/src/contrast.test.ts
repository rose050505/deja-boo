import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('./style.css', import.meta.url), 'utf8');
const vars = Object.fromEntries([...css.matchAll(/--([a-z]+):\s*(#[0-9a-fA-F]{6})/g)].map(m => [m[1]!, m[2]!.toLowerCase()]));

function lum(hex: string): number {
  const ch = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * ch[0]! + 0.7152 * ch[1]! + 0.0722 * ch[2]!;
}
const ratio = (a: string, b: string): number => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
};

describe('palette contrast (WCAG AA)', () => {
  it('uses the steering palette', () => {
    expect(vars).toMatchObject({ navy: '#0b1020', moss: '#3d5a40', bone: '#e8e2d0', ecto: '#7cffb2', blood: '#c0392b' });
  });
  const text: [string, string][] = [['bone', 'navy'], ['bone', 'panel'], ['mist', 'navy'], ['mist', 'panel'], ['ecto', 'navy'], ['ecto', 'panel'], ['bone', 'moss'], ['navy', 'ecto'], ['navy', 'bone'],
    // Batch G: text over the night sky (header, graveyard backdrop, stamp lines).
    ['bone', 'sky'], ['mist', 'sky'], ['ecto', 'sky'], ['bone', 'skytop'], ['mist', 'skytop'], ['ecto', 'skytop']];
  for (const [fg, bg] of text) {
    it(`text ${fg} on ${bg} >= 4.5:1`, () => expect(ratio(vars[fg]!, vars[bg]!)).toBeGreaterThanOrEqual(4.5));
  }
  // Blood is used for borders and cracks only (graphical objects need 3:1); its words are always bone on navy.
  for (const bg of ['navy', 'panel']) it(`blood edge on ${bg} >= 3:1`, () => expect(ratio(vars['blood']!, vars[bg]!)).toBeGreaterThanOrEqual(3));
  // Batch G: stone shading, ground and the stamp border sit on the sky gradient.
  for (const bg of ['sky', 'skytop']) it(`blood stamp border on ${bg} >= 3:1`, () => expect(ratio(vars['blood']!, vars[bg]!)).toBeGreaterThanOrEqual(3));
  for (const fg of ['bone', 'ecto']) it(`stone edge ${fg} on the lightest stone shade >= 3:1`, () => expect(ratio(vars[fg]!, vars['stonehi']!)).toBeGreaterThanOrEqual(3));
  it('ground and stone base stay darker than the stone top, so the base reads as shade', () => {
    expect(lum(vars['ground']!)).toBeLessThan(lum(vars['stonehi']!));
    expect(lum(vars['stonelo']!)).toBeLessThan(lum(vars['moss']!));
  });
  // Batch H: the drop zone dashed border (mist) and error edge (bone) sit on the panel; the slug field is bone on navy with a bone border.
  it('drop zone border mist on panel >= 3:1', () => expect(ratio(vars['mist']!, vars['panel']!)).toBeGreaterThanOrEqual(3));
  it('slug field text bone on navy >= 4.5:1', () => expect(ratio(vars['bone']!, vars['navy']!)).toBeGreaterThanOrEqual(4.5));
  it('stone edge (bone) on moss >= 3:1', () => expect(ratio(vars['bone']!, vars['moss']!)).toBeGreaterThanOrEqual(3));
  it('every animation sits under no-preference, and reduce turns animations off', () => {
    const outside = css.replace(/@media \(prefers-reduced-motion: no-preference\) \{[\s\S]*?\n\}\n/, '');
    expect(outside).not.toMatch(/animation:\s*(?!none)[a-z]/);
    expect(css).toMatch(/prefers-reduced-motion: reduce[\s\S]*animation: none !important/);
  });

  // Batch I: text over the hero picture, under the scrim. Worst cases are computed, not eyeballed.
  type Rgb = [number, number, number];
  const rgb = (hex: string): Rgb => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)) as Rgb;
  const hex = (c: Rgb): string => `#${c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
  /** `color` painted over `under` with the given alpha (what the browser composites). */
  const over = (color: Rgb, alpha: number, under: Rgb): Rgb => color.map((v, i) => v * alpha + under[i]! * (1 - alpha)) as Rgb;
  const alphaOf = (re: RegExp): number => Number(css.match(re)?.[1]);
  const navy = rgb(vars['navy']!);
  const textOnPicture = ['bone', 'mist', 'ecto'];
  // Left 55 % of hero.webp: brightest area about rgb(96, 115, 113) (owner's estimate); the single brightest pixel there is rgb(165, 178, 194).
  const heroLeft: [string, Rgb][] = [['smoothed brightest', [96, 115, 113]], ['brightest pixel', [165, 178, 194]]];
  const scrimAlpha = alphaOf(/\.sky-scrim \{[^}]*?background:\s*[^}]*?linear-gradient\(rgba\(11, 16, 32, ([0-9.]+)\), rgba\(11, 16, 32, \1\)\)/);
  it('hero scrim is at least 0.85 opaque navy where the text is', () => expect(scrimAlpha).toBeGreaterThanOrEqual(0.85));
  for (const [label, px] of heroLeft) {
    for (const fg of textOnPicture) {
      it(`hero text ${fg} on scrim 0.85 over the ${label} of the picture (${px}) >= 4.5:1`, () => expect(ratio(vars[fg]!, hex(over(navy, scrimAlpha, px)))).toBeGreaterThanOrEqual(4.5));
    }
  }
  // Where the left-to-right scrim has faded to 0.6 (right end of the headline), the picture is still the left-55 % worst case.
  for (const fg of textOnPicture) it(`hero text ${fg} on scrim 0.6 over rgb(96, 115, 113) >= 4.5:1`, () => expect(ratio(vars[fg]!, hex(over(navy, 0.6, [96, 115, 113])))).toBeGreaterThanOrEqual(4.5));
  // Below 1300 px the scrim is uniform, so text can sit over the moon (brightest pixel rgb(236, 251, 253) in hero-800.webp).
  for (const fg of textOnPicture) it(`hero text ${fg} on the uniform scrim over the moon >= 4.5:1`, () => expect(ratio(vars[fg]!, hex(over(navy, scrimAlpha, [236, 251, 253])))).toBeGreaterThanOrEqual(4.5));
  // Header links sit under the top scrim (0.8 over the brightest pixel in the top 9 % of the picture, rgb(172, 185, 199)).
  const topAlpha = alphaOf(/\.sky-scrim \{[^}]*?background:\s*linear-gradient\(rgba\(11, 16, 32, ([0-9.]+)\) 0/);
  for (const fg of textOnPicture) it(`header text ${fg} on the top scrim over the brightest top pixel >= 4.5:1`, () => expect(ratio(vars[fg]!, hex(over(navy, topAlpha, [172, 185, 199])))).toBeGreaterThanOrEqual(4.5));
  // horizon.webp behind the graveyard: brightest area about rgb(67, 73, 81) (owner's estimate), single brightest pixel rgb(109, 117, 125), under a 0.5 navy veil.
  const veil = alphaOf(/\.gy-wrap \{[^}]*?linear-gradient\(rgba\(11, 16, 32, ([0-9.]+)\), rgba\(11, 16, 32, \1\)\)/);
  it('the horizon veil exists', () => expect(veil).toBeGreaterThan(0));
  for (const [label, px] of [['brightest area', [67, 73, 81]], ['brightest pixel', [109, 117, 125]]] as [string, Rgb][]) {
    it(`mist tick labels on the horizon ${label} (${px}), with and without the veil: with >= 4.5:1`, () => expect(ratio(vars['mist']!, hex(over(navy, veil, px)))).toBeGreaterThanOrEqual(4.5));
  }
  it('without the veil the brightest horizon area would fail for mist (so the veil is needed)', () => expect(ratio(vars['mist']!, hex([67, 73, 81]))).toBeLessThan(4.5));
});

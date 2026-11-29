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
  // Wide screens: a left-to-right scrim, navy `peak` up to `plateau` % of the width, then fading to 0 at `zero` %. Only the headline, subline and buttons sit on it,
  // inside `.hero { max-width: N% }`. The picture's left part: smoothed brightest about rgb(115, 140, 139); the single brightest pixel there is rgb(153, 173, 197).
  const heroLeft: [string, Rgb][] = [['smoothed brightest', [115, 140, 139]], ['brightest pixel', [153, 173, 197]]];
  const scrim = css.match(/\.sky-scrim \{[^}]*?linear-gradient\(90deg, rgba\(11, 16, 32, ([0-9.]+)\) 0, rgba\(11, 16, 32, \1\) ([0-9.]+)%, rgba\(11, 16, 32, 0\) ([0-9.]+)%\)/);
  const peak = Number(scrim?.[1]), plateau = Number(scrim?.[2]), zero = Number(scrim?.[3]);
  const textWidth = Number(css.match(/\.hero \{[^}]*?max-width: ([0-9.]+)%/)?.[1]);
  /** Scrim alpha at `x` % of the stage width. */
  const alphaAt = (x: number): number => (x <= plateau ? peak : x >= zero ? 0 : (peak * (zero - x)) / (zero - plateau));
  it('scrim is navy 0.9 at the left edge and gone by 50 to 55 % of the width, so the right half is undimmed', () => {
    expect(peak).toBeGreaterThanOrEqual(0.9);
    expect(zero).toBeGreaterThanOrEqual(50);
    expect(zero).toBeLessThanOrEqual(55);
    expect(alphaAt(50)).toBeLessThanOrEqual(0.35);
  });
  it('the hero text block ends before the scrim has faded below 0.7', () => {
    expect(textWidth).toBeGreaterThan(0);
    expect(alphaAt(textWidth)).toBeGreaterThanOrEqual(0.7);
  });
  for (const [label, px] of heroLeft) {
    for (const fg of textOnPicture) {
      it(`hero text ${fg} at the right end of the text block (scrim ${alphaAt(textWidth).toFixed(2)}) over the ${label} of the picture (${px}) >= 4.5:1`, () => expect(ratio(vars[fg]!, hex(over(navy, alphaAt(textWidth), px)))).toBeGreaterThanOrEqual(4.5));
      it(`hero text ${fg} on the full scrim over the ${label} (${px}) >= 4.5:1`, () => expect(ratio(vars[fg]!, hex(over(navy, peak, px)))).toBeGreaterThanOrEqual(4.5));
    }
  }
  // r28: the bottom 150 px of the picture were cropped. Re-measured on the cropped file: the left part, the top strip and the moon are unchanged or darker (the crop only removes pixels), so these worst cases still hold.
  // Header links sit on the picture at the top right (the moon is there: about rgb(248, 255, 255)) with their own slim navy backing; the brand sits on the left scrim.
  const linksAlpha = alphaOf(/\.links \{[^}]*?background: rgba\(11, 16, 32, ([0-9.]+)\)/);
  for (const [label, px] of [['top strip', [172, 185, 199]], ['moon', [248, 255, 255]]] as [string, Rgb][]) {
    for (const fg of textOnPicture) it(`header link ${fg} on its 0.85 backing over the ${label} (${px}) >= 4.5:1`, () => expect(ratio(vars[fg]!, hex(over(navy, linksAlpha, px)))).toBeGreaterThanOrEqual(4.5));
  }
  it('header link backing is a slim pill behind the links only, not a band across the whole width', () => {
    expect(linksAlpha).toBeGreaterThanOrEqual(0.85);
    expect(css).toMatch(/\.links \{[^}]*?border-radius: 999px/);
  });
  it('below 800 px no text sits on the picture (band, then text on navy)', () => {
    const narrow = css.match(/@media \(max-width: 799px\) \{\n  \.stage \{ display: block[\s\S]*?\n\}\n/)?.[0] ?? '';
    expect(narrow).toMatch(/\.sky \{ position: relative;[^}]*aspect-ratio: 1344 \/ 606/);
    expect(narrow).toMatch(/\.hero \{ max-width: none/);
  });
  // horizon.webp (r28: right edge trimmed; the cropped file's brightest pixel is rgb(80, 91, 110), so the older worst case below is a safe upper bound) behind the graveyard: brightest blurred area about rgb(91, 100, 110), single brightest pixel rgb(119, 128, 141), under a 0.6 navy veil.
  const veil = alphaOf(/\.gy-wrap \{[^}]*?linear-gradient\(rgba\(11, 16, 32, ([0-9.]+)\), rgba\(11, 16, 32, \1\)\)/);
  it('the horizon veil exists', () => expect(veil).toBeGreaterThan(0));
  for (const [label, px] of [['brightest area', [91, 100, 110]], ['brightest pixel', [119, 128, 141]]] as [string, Rgb][]) {
    it(`mist tick labels on the horizon ${label} (${px}), with and without the veil: with >= 4.5:1`, () => expect(ratio(vars['mist']!, hex(over(navy, veil, px)))).toBeGreaterThanOrEqual(4.5));
  }
  it('without the veil the brightest horizon area would fail for mist (so the veil is needed)', () => expect(ratio(vars['mist']!, hex([91, 100, 110]))).toBeLessThan(4.5));

  // Batch J: the design system. Surfaces, the badge pill, the segmented chips, row labels and the faint dotted ticks.
  const surfaces = ['surfa', 'surfb', 'inset'];
  for (const bg of surfaces) {
    for (const fg of ['bone', 'mist', 'ecto']) it(`text ${fg} on surface ${bg} >= 4.5:1`, () => expect(ratio(vars[fg]!, vars[bg]!)).toBeGreaterThanOrEqual(4.5));
  }
  it('surface colours are the spec ones (#151d36 to #10172b, darker inset)', () => {
    expect(vars).toMatchObject({ surfa: '#151d36', surfb: '#10172b' });
    expect(lum(vars['inset']!)).toBeLessThan(lum(vars['surfb']!));
  });
  for (const bg of ['navy', 'surfa', 'surfb']) it(`blood accent bar on ${bg} >= 3:1`, () => expect(ratio(vars['blood']!, vars[bg]!)).toBeGreaterThanOrEqual(3));
  it('ecto accent bar on the surface >= 3:1', () => expect(ratio(vars['ecto']!, vars['surfa']!)).toBeGreaterThanOrEqual(3));
  it('BLOCK pill: white on blood >= 4.5:1; WARN pill: navy on ecto >= 4.5:1', () => {
    expect(css).toMatch(/\.block \.badge \{ background: var\(--blood\); color: #ffffff; \}/);
    expect(ratio('#ffffff', vars['blood']!)).toBeGreaterThanOrEqual(4.5);
    expect(ratio(vars['navy']!, vars['ecto']!)).toBeGreaterThanOrEqual(4.5);
  });
  it('selected chip: bone on the whole moss to mosshi gradient >= 4.5:1; plain chips mist on inset', () => {
    for (const end of [vars['moss']!, vars['mosshi']!]) expect(ratio(vars['bone']!, end)).toBeGreaterThanOrEqual(4.5);
    expect(ratio(vars['mist']!, vars['inset']!)).toBeGreaterThanOrEqual(4.5);
  });
  it('primary button: navy on ecto; secondary: bone on the page and on surfaces; its 30 % hairline is decoration (the label carries the meaning)', () => {
    expect(ratio(vars['navy']!, vars['ecto']!)).toBeGreaterThanOrEqual(4.5);
    for (const bg of ['navy', 'surfa', 'surfb']) expect(ratio(vars['bone']!, vars[bg]!)).toBeGreaterThanOrEqual(4.5);
  });
  // Row labels: navy 0.96 over the horizon or a stone. Worst cases: the brightest horizon pixel and a pure white pixel (a stone highlight).
  const rowAlpha = Number(css.match(/\.row-labels \{[^}]*?linear-gradient\(90deg, rgba\(11, 16, 32, ([0-9.]+)\)/)?.[1]);
  it('the row-label column is navy 0.96 (nothing reads through), with a 14px fade strip', () => { expect(rowAlpha).toBeGreaterThanOrEqual(0.94); expect(css).toMatch(/\.row-labels \{[^}]*calc\(100% - 14px\), rgba\(11, 16, 32, 0\)\)/); });
  for (const [label, px] of [['brightest horizon pixel', [119, 128, 141]], ['white pixel', [255, 255, 255]]] as [string, Rgb][]) {
    it(`row label name (bone) on the 0.96 column over the ${label} >= 4.5:1`, () => expect(ratio(vars['bone']!, hex(over(navy, rowAlpha, px)))).toBeGreaterThanOrEqual(4.5));
  }
  it('row count pill: mist on navy >= 4.5:1', () => expect(ratio(vars['mist']!, vars['navy']!)).toBeGreaterThanOrEqual(4.5));
  it('year labels (mist) keep AA on the horizon under the 0.6 veil; the dotted tick lines are faint decoration', () => {
    expect(veil).toBeGreaterThanOrEqual(0.6);
    expect(css).toMatch(/\.tick \{ stroke: rgba\(232, 226, 208, 0\.18\); stroke-width: 1; stroke-dasharray: 1 5;/);
    expect(css).toMatch(/\.tick-label \{ fill: var\(--mist\)[^}]*small-caps/);
  });
  it('focus ring ecto on the horizon veil and on the inset surface >= 3:1', () => {
    expect(ratio(vars['ecto']!, hex(over(navy, veil, [119, 128, 141])))).toBeGreaterThanOrEqual(3);
    expect(ratio(vars['ecto']!, vars['inset']!)).toBeGreaterThanOrEqual(3);
  });
  it('the red edge tint falls to a faint steady 0.14 (half of the old 0.28), also under reduced motion', () => {
    expect(css).toMatch(/\.edge-block \{ opacity: 0\.14;/);
    expect(css).toMatch(/@keyframes edge-flash \{[^\n]*100% \{ opacity: 0\.14; \}/);
    expect(css).toMatch(/prefers-reduced-motion: reduce[\s\S]*\.edge-block \{ opacity: 0\.14; \}/);
  });
  it('the content column is 1200 px, panels have a hairline edge, 14 px radius and the soft shadow', () => {
    expect(css).toMatch(/--col: 1200px/);
    expect(css).toMatch(/border-radius: 14px;\n  box-shadow: 0 0 0 1px var\(--hair\), inset 0 1px 0 rgba\(255, 255, 255, 0\.04\), 0 12px 32px rgba\(0, 0, 0, 0\.35\)/);
    expect(css).toMatch(/--hair: rgba\(232, 226, 208, 0\.12\)/);
  });

  // Batch K: alive. Meter fill and marks sit on the inset track; the BOO bubble is navy on bone; the REVERT badge is white on blood; labels are mist on the card.
  it('meter: ecto and blood fills and the bone marks on the inset track >= 3:1; mark labels mist on the card >= 4.5:1', () => {
    for (const fg of ['ecto', 'blood', 'bone']) expect(ratio(vars[fg]!, vars['inset']!)).toBeGreaterThanOrEqual(3);
    for (const bg of ['surfa', 'surfb']) expect(ratio(vars['mist']!, vars[bg]!)).toBeGreaterThanOrEqual(4.5);
  });
  it('BOO bubble text navy on bone >= 4.5:1; REVERT badge white on blood >= 4.5:1', () => {
    expect(ratio(vars['navy']!, vars['bone']!)).toBeGreaterThanOrEqual(4.5);
    expect(ratio('#ffffff', vars['blood']!)).toBeGreaterThanOrEqual(4.5);
    expect(css).toMatch(/\.tip-badge \{[^}]*background: var\(--blood\); color: #ffffff/);
  });
});

# Artwork

The pictures on the web page are AI-generated. The ghost is not: it is a hand-written SVG (see below). The Déjà Boo team made them on 2026-11-29 with **Google Gemini** (image generation, in the Gemini app), in one conversation so that they share one style. No stock photos or third-party art are used.

- **Originals:** in this folder, exactly as Gemini returned them. They carry Gemini's visible sparkle mark and its invisible SynthID watermark.
- **Web copies:** in `web/public/art/`, resized and compressed to WebP.
  - The tombstones were cut out of a chroma-green sheet, one file per design.

Google does not claim ownership of images you generate with Gemini. We publish them with this repository under its MIT licence, as far as the generator's terms allow.

| Web file | Original | Used for | Prompt (abridged) |
|---|---|---|---|
| `hero.webp` (1344×756), `hero-800.webp` | `hero-original.jpg` | first-screen stage | wide night graveyard in the same clean, softly shaded game-art style as the tombstones: big full moon upper right, curly bare tree, iron fence, tombstones in the five designs on a hill, the cracked red-glowing tombstone in front; no ghost (the page's SVG ghost pops out behind that stone); left half calm sky and mist for the headline; no text |
| `ghost.svg` (vector, 2.5 KB) | — | the ghost: the hero, every hit in the graveyard, the BOO moment | not AI-generated. The team drew it as SVG with Claude Code after the owner reviewed two AI ghosts (too scary, then too sweet): a deleted code page with a folded corner that tries to look scary (angry brows, round "boo" mouth, raised arms), with one red struck-out line of code. The parts (arms, body, hem, brows, eyes, mouth, code) are separate groups so the page can animate them. |
| `stone-round.webp`, `stone-gothic.webp`, `stone-cross.webp`, `stone-scroll.webp`, `stone-cracked.webp` (180 px tall, transparent) | `tombstones-original.png` | the tombstones in the graveyard | sprite sheet of five tombstones in the same style: round top, gothic arch, small cross, scroll shoulders, and a round top split by a jagged crack glowing faint red; blue-grey granite, moss at the base, stepped plinth, blank faces; chroma-green background; no text |
| `horizon.webp` (1493×640) | `horizon-original.jpg` | backdrop behind the graveyard grid | very wide, very dark graveyard horizon in the same style: rolling hills, tiny tombstones, fence, one bare tree, low mist; no moon; no text |

The cracked red tombstone is a picture of what the page shows for real: a Revert stone. The demo raises the ghost from the real requests Revert of 2020.

Earlier versions were replaced the same day at the owner's request: a painterly set with a scary ghost (commit `d8d586a`) and a raster cute ghost (commit `53d7267`). They are in the git history.

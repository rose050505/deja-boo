# Artwork

The images on the web page are AI-generated. The Déjà Boo team made them on 2026-11-29 with **Google Gemini** (image generation, in the Gemini app), in one conversation so that they share one style. No stock photos or third-party art are used.

- **Originals:** in this folder, exactly as Gemini returned them. They carry Gemini's visible sparkle mark and its invisible SynthID watermark.
- **Web copies:** in `web/public/art/`, resized and compressed to WebP, 144 KB in total.
  - The ghost was cut out of its black background. The background was flood-filled from the edges, so the eyes stay opaque and the glow fades out.
  - The tombstones were cut out of a chroma-green sheet, one file per design.

Google does not claim ownership of images you generate with Gemini. We publish them with this repository under its MIT licence, as far as the generator's terms allow.

| Web file | Original | Used for | Prompt (abridged) |
|---|---|---|---|
| `hero.webp` (1344×756), `hero-800.webp` | `hero-original.jpg` | first-screen stage | wide night graveyard in the same clean, softly shaded game-art style as the ghost and tombstones: big full moon upper right, curly bare tree, iron fence, tombstones in the five designs on a hill, the cracked red-glowing tombstone in front with the cute ghost popping out behind it; left half calm empty sky for the headline; no text |
| `ghost.webp` (373×400, transparent) | `ghost-original.jpg` | the ghost that rises when a summon hits | cute, friendly little ghost mascot, round soft body, wavy hem, big glossy eyes, small smile, pink blush, tiny raised arms, pale mint with ecto rim glow, polished game-art shading; black background; no text |
| `stone-round.webp`, `stone-gothic.webp`, `stone-cross.webp`, `stone-scroll.webp`, `stone-cracked.webp` (180 px tall, transparent) | `tombstones-original.png` | the tombstones in the graveyard | sprite sheet of five tombstones in the same style: round top, gothic arch, small cross, scroll shoulders, and a round top split by a jagged crack glowing faint red; blue-grey granite, moss at the base, stepped plinth, blank faces; chroma-green background; no text |
| `horizon.webp` (1493×640) | `horizon-original.jpg` | backdrop behind the graveyard grid | very wide, very dark graveyard horizon in the same style: rolling hills, tiny tombstones, fence, one bare tree, low mist; no moon; no text |

The cracked red tombstone is a picture of what the page shows for real: a Revert stone. The demo raises the cute ghost from the real requests Revert of 2020.

An earlier set (painterly, with a scarier ghost) was replaced the same day at the owner's request. It is in the git history (commit `d8d586a`).

Reviewer: r24 (46a0849) is live and works. The owner wants the ghost's entrance to feel like a real little scare, both on the first screen and when a summon hits. The ghost hides, slips out like smoke, takes shape, then suddenly grows and says BOO before settling.

Today the ghost simply rises from behind the stone and pops (scale 1 → 1.12 → 1). Replace that entrance with this sequence, in one shared implementation used by the hero ghost and the big graveyard ghost:

1. **Hidden (0 – 0.3 s):** nothing visible except the stone. A faint wisp of smoke starts curling up from the top edge of the stone.
2. **Smoke (0.3 – 1.4 s):** the ghost slips out as smoke.
   - It starts thin and stretched (about scaleX 0.45, scaleY 1.35), very blurred (about `blur(8px)`), at low opacity, and partly below the stone edge (keep today's clip or mask).
   - It rises with a gentle S-shaped sway, as smoke does. Its opacity and sharpness grow as it rises.
   - A few smoke puffs come with it: 5–8 soft, blurred ecto/bone circles rising and fading from the stone top, made with CSS.
   - Optional, if cheap: a short-lived SVG turbulence/displacement on the ghost during this phase only, so its edges look smoky. Remove the filter as soon as it has formed. Never keep it running.
3. **Forms (1.4 – 1.65 s):** the blur goes to 0 and the scale goes to normal. The ghost hangs for a beat in the calm pose with calm eyes, so the scare lands.
4. **Scare (1.65 – 1.9 s):** the ghost suddenly lunges toward the viewer.
   - It grows quickly to about 1.6× (from its centre, slightly toward the screen centre).
   - Its arms snap up, the brows go angry and the mouth opens.
   - The "BOO!" bubble pops.
   - The frame gives a very short shake: the hero stage, or the graveyard frame, 2–3 px, about 150 ms.
   - With sound on, the boo chirp plays exactly here.
   - In the graveyard with a block, the `#deleted` line flashes red at this moment.
5. **Settle (1.9 – 2.5 s):** it eases back to its normal size (a small overshoot is fine) and goes into idle (float, blink).
   - The hero ghost floats above its stone. The graveyard ghost floats above the haunted stone, with the percentage beside it.

Details:
- **Hero:** this plays once on load, about 0.8 s after the picture is visible. Clicking the hero ghost replays only steps 4–5 (scare and settle) from where it floats. Keep the button and its label.
- **Graveyard:** this plays for the first hit on every summon. The small ghosts on the other hits just fade in from smoke (steps 1–3 shortened to about 0.6 s, no scare).
- **Opacity:** opacity = `ghostOpacity(similarity)` still applies as the final opacity of the graveyard ghost. The smoke phase ramps up to that value.
- **Centring:** `centerInView` must keep the ghost visible at the 1.6× peak, or let the peak overflow the scroll area visibly. Check 1280×720 and 375 px. The stamp and evidence card timing stay as they are; they appear without waiting for the scare.
- **Performance:** animate transform, opacity and filter on one element per ghost, plus a few puffs. Remove the blur and turbulence filters at the end of the entrance. Express must not get new long tasks.
- **Reduced motion:** no smoke, no lunge, no shake. The ghost appears in its final idle pose, as now.
- **Code shape:** put the sequence timings in one place, as constants or a CSS custom property set, so they can be tuned.

Tests:
- The entrance phases are applied in order (class or state sequence).
- Reduced motion skips straight to idle.
- The hero click replays only the scare.
- The small ghosts never get the scare.

Spec: add the entrance to batch K (REQ-14) with a task and a one-line note.

Done means:
- `npm test`, `npx tsc --noEmit`, `npm run build` and `npm run web:build` pass.
- Commit with a message ending in "(Kiro CLI)". Don't push, and don't use `git stash`.
- Report what you changed. I will check frame by frame in a browser at 1440×900 and 375×812.

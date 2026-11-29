Reviewer: r22 (53d7267) looks good in my browser. I checked 1440×900, 1280×720, 800 and 375 px, with the demo pressed and with express (1,134 stones, render 255 ms, no long tasks while scrolling). Keep everything.

There are two small fixes.

1. **Row-label column:** at 0.75 navy, the stones that scroll under the sticky column show through it. At 1440×900 after the demo you can see grey tombstones behind "REQUESTS 355", and the same happens at 375 px. It looks like a rendering glitch. Fix:
   - Make the column opaque enough that nothing reads through it: navy at about 0.94, or a solid panel colour.
   - Keep the soft fade only as a narrow gradient strip (about 12–16 px) on its right edge.
   - The labels stay as they are.
2. **Hover state:** in a headless check, hovering a stone left `filter` and `translate` as `none` on the `.stone` group. If the lift and ecto shadow are on the child `<image>`, that is fine. Otherwise make hover visibly lift by 2 px and show the ecto shadow, as specified. Check it in your browser if you can; otherwise add a CSS rule test.

Done means:
- `npm test`, `npx tsc --noEmit`, `npm run build` and `npm run web:build` pass.
- Commit with a message ending in "(Kiro CLI)". Don't push.
- Report in a few lines.

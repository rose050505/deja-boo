Reviewer: r32's scroll reset works, but a live check of 1e664b5 shows the `haunted-http (fixture)` graveyard still opens on an empty frame, even on a fresh page load without visiting another graveyard first.

What I measured on the live page (1440 px wide window, frame `#gy-scroll` 790 px wide):
- Click the `haunted-http (fixture)` chip. The scroll goes to 0 (r32's reset), then something moves it to `scrollLeft` 1216.
- The only stone (`g.stone.cracked.has-sprite`) is drawn near the left edge, about 24 px into the SVG (left of the frame at that scroll). The frame shows only sky, and the caption says "1 tombstone watched".
- The SVG is 2600 px wide for this one stone.

So the code that scrolls to 1216 (probably `centerFocus` in `web/src/graveyard-view.ts`, from the ResizeObserver or the open stone) is using a box that is not where the stone is drawn. The other cause could be a layout box that doesn't match the sprite position for small graveyards. Find which one it is and fix it, so that every graveyard opens with its focus stone, or its first stone, inside the visible area. Check `haunted-http`, `requests` (the demo stone must still be centred as now) and `express`, at 1440×900 and 375×812.

Add a test for the cause you find (a pure function if possible). Run all of CI's checks: `npm test`, `npx tsc --noEmit`, `npm run web:check`, `npm run build` and `npm run web:build`. Commit with a message ending in "(Kiro CLI)". Don't push, don't use `git stash`, and don't edit `README.md` or `docs/`. Report in a few lines, including the final test count.

Reviewer: the final demo video is now public at https://youtu.be/6Q-BQme9Lf4 (2:58). It replaces https://youtu.be/E0bHgE6uA8I, which will be removed later.

Replace every link to the old video with the new one:
- `web/index.html`: the header "Demo video" link, the hero "Watch the video" button, and the judges list item "Watch the video."
- `web/src/first-screen.ts`: the `video` URL.
- `.kiro/specs/haunted-graveyard/requirements.md` E2: the Demo video URL.
- Any test that checks the URL.

Search the whole repository outside `docs/` and `README.md` for `E0bHgE6uA8I` afterwards, and make sure nothing is left. Don't change anything else.

Run all of CI's checks: `npm test`, `npx tsc --noEmit`, `npm run web:check`, `npm run build` and `npm run web:build`. Commit with a message ending in "(Kiro CLI)". Don't push, don't use `git stash`, and don't edit `README.md` or `docs/`. Report in a few lines, including the final test count.

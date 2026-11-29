Reviewer: the Pages deploy for 617dbe3 failed at `npx tsc --noEmit && npm run web:check`, because `web:check` (`tsc -p web`) reports two type errors in test files from r28/r29:

- `web/src/art.test.ts(74,69): error TS2554: Expected 2 arguments, but got 3.`
- `web/src/web-fixes.test.ts(77,39): error TS2345: Argument of type 'string' is not assignable to parameter of type '"warn" | "block"'.`

Fix both, in the tests or in the signatures, whichever matches the intended API, without changing behaviour. Then run exactly what CI runs (read `.github/workflows/pages.yml`): `npm ci` is not needed, but run `npm test`, `npx tsc --noEmit`, `npm run web:check`, `npm run build` and `npm run web:build`. All must pass. From now on, include `npm run web:check` in your own checks. Commit with a message ending in "(Kiro CLI)". Don't push, and don't use `git stash`. Report in two lines.

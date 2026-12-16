# Release rules

- Every change bumps `version` in `chrome/manifest.json` (and the version in the comment at the top of `src/marriott.js`) and adds a `CHANGELOG.md` entry.
- Then run `./build.sh` and commit `iphone/marriott-tweaks.user.js` and `iphone/marriott-tweaks.meta.js` with the change.
- Installed iPhone copies update from `main` via `@updateURL`/`@downloadURL`, and only when `@version` goes up.

# Marriott Tweaks

## Desktop Chrome
1. Download this repo (Code → Download ZIP) and unzip it.
2. Go to `chrome://extensions`, turn on **Developer mode** (top right).
3. Click **Load unpacked** and pick the `chrome` folder inside it.
4. For updates: replace the folder's files, then click the reload ⟳ on the add-on's card.

## iPhone Safari
1. Install the free **Userscripts** app from the App Store, open it once and pick a folder for scripts.
2. Settings → Safari → Extensions → Userscripts → turn on, and allow it on marriott.com.
3. Save `iphone/marriott-tweaks.user.js` into that Userscripts folder (Files app).

## Use
- A small dark pill sits bottom-left on marriott.com. Tap it to turn either feature off/on.
- Any search is reloaded once with rate code MMP and Use Points on.

## Development
- Edit `src/marriott.js`, bump `version` in `chrome/manifest.json`, run `./build.sh`.
- `node test/mock-page.test.js` runs the script against a mock results page (needs Playwright).
- Chrome: load the `chrome/` folder unpacked. iPhone: use `iphone/marriott-tweaks.user.js`.

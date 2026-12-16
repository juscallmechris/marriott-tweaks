# Changelog

## v1.1.1 (2026-12-16)
- Automatic updates on iPhone: the userscript now has update links to this repo, so the Userscripts app (or Tampermonkey) picks up each new version without saving the file again.

## v1.1.0 (2026-11-26)
- Compact rows now work on the real results page: cards are found by their "View Rates" button instead of hotel links.
- Each row: small photo, name, rating and distance on the left; points, cash price and View Rates on the right. Description and "View Details" hidden. About 112px tall instead of about 356px.
- Phone-width layout stacks the price under the name.
- Switch menu shows the rate code on the current page and has a "Copy page address" button.


## v1.0.0 (2026-11-26)
- Every hotel search on marriott.com uses rate code MMP with Use Points checked (reloads once with the code added; best rate left alone).
- Search results shown as thin rows: small photo, name, one line of description, price.
- Bottom-left switch to turn either feature on or off.
- Chrome add-on (Manifest V3) and iPhone Safari userscript (Userscripts app).

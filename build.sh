#!/bin/sh
# Builds chrome/marriott.js and iphone/marriott-tweaks.user.js from src/marriott.js
set -e
cd "$(dirname "$0")"
VERSION=$(sed -n 's/.*"version": "\(.*\)".*/\1/p' chrome/manifest.json)
RAW=https://raw.githubusercontent.com/juscallmechris/marriott-tweaks/main/iphone
cp src/marriott.js chrome/marriott.js
cat > iphone/marriott-tweaks.user.js <<HDR
// ==UserScript==
// @name         Marriott Tweaks
// @description  Always search with rate code MMP plus points, and show compact result rows.
// @version      $VERSION
// @match        https://www.marriott.com/*
// @match        https://marriott.com/*
// @run-at       document-start
// @inject-into  content
// @updateURL    $RAW/marriott-tweaks.meta.js
// @downloadURL  $RAW/marriott-tweaks.user.js
// ==/UserScript==
HDR
# Header-only copy that iPhone apps download to check for a newer @version.
cp iphone/marriott-tweaks.user.js iphone/marriott-tweaks.meta.js
cat src/marriott.js >> iphone/marriott-tweaks.user.js
node --check chrome/marriott.js
node --check iphone/marriott-tweaks.user.js
echo "Built v$VERSION"

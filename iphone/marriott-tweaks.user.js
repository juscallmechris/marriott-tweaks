// ==UserScript==
// @name         Marriott Tweaks
// @description  Always search with rate code MMP plus points, and show compact result rows.
// @version      1.1.1
// @match        https://www.marriott.com/*
// @match        https://marriott.com/*
// @run-at       document-start
// @inject-into  content
// @updateURL    https://raw.githubusercontent.com/juscallmechris/marriott-tweaks/main/iphone/marriott-tweaks.meta.js
// @downloadURL  https://raw.githubusercontent.com/juscallmechris/marriott-tweaks/main/iphone/marriott-tweaks.user.js
// ==/UserScript==
/* Marriott Tweaks v1.1.1
 * 1. Every hotel search uses rate code MMP and shows points (Use Points checked).
 * 2. Search results show as thin, scannable rows instead of tall cards.
 * Runs only in your own browser. Sends nothing anywhere.
 */
(function () {
  'use strict';
  if (window.__mmxLoaded) return;
  window.__mmxLoaded = true;

  var CODE = 'MMP';
  var KEY = 'mmx-settings';
  var DEFAULTS = { rate: true, compact: true };

  function load() {
    try { return Object.assign({}, DEFAULTS, JSON.parse(localStorage.getItem(KEY) || '{}')); }
    catch (e) { return Object.assign({}, DEFAULTS); }
  }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
  var S = load();

  /* ---------- 1. Rate defaults: MMP + points on every search link ---------- */

  // Search result / availability pages. A URL only counts as a search if it carries criteria.
  var SEARCH_PATH = /(search|availability|findhotels|reservation)[^?]*\.mi$|\/search\//i;
  var CRITERIA = /destination|propertycode|fromdate|todate|checkin|arrival|latitude|searchtype/i;

  function hasCriteria(params) {
    var found = false;
    params.forEach(function (v, k) { if (CRITERIA.test(k) && v) found = true; });
    return found;
  }

  function fixedUrl(href) {
    var u;
    try { u = new URL(href); } catch (e) { return null; }
    if (!SEARCH_PATH.test(u.pathname)) return null;
    var p = u.searchParams;
    if (!hasCriteria(p)) return null;
    var changed = false;
    function set(k, v) {
      if ((p.get(k) || '').toLowerCase() !== v.toLowerCase()) { p.set(k, v); changed = true; }
    }
    set('clusterCode', 'corp');
    set('corporateCode', CODE);
    set('useRewardsPoints', 'true');
    return changed ? u.toString() : null;
  }

  // Loop guard: never redirect the same search more than once per tab session.
  function alreadyTried(url) {
    try {
      var k = 'mmx-tried:' + url;
      if (sessionStorage.getItem(k)) return true;
      sessionStorage.setItem(k, '1');
    } catch (e) {}
    return false;
  }

  var lastHref = '';
  function checkLocation() {
    if (location.href === lastHref) return;
    lastHref = location.href;
    if (!S.rate) return;
    var next = fixedUrl(location.href);
    if (next && !alreadyTried(next)) {
      location.replace(next);
    } else if (next) {
      notice('Marriott dropped the MMP code from this search. Use the Special Rates menu to re-add it.');
    }
  }

  // Also rewrite search links before they are followed (covers most clicks with no reload).
  document.addEventListener('click', function (e) {
    if (!S.rate) return;
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a) return;
    var next = fixedUrl(a.href);
    if (next) a.href = next;
  }, true);

  // Pre-fill the search form itself where we can find it (best effort, never fights the user).
  var touched = new WeakSet();
  function setNativeValue(input, value) {
    var proto = Object.getPrototypeOf(input);
    var desc = Object.getOwnPropertyDescriptor(proto, 'value');
    if (desc && desc.set) desc.set.call(input, value); else input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }
  function labelText(el) {
    var t = [el.name, el.id, el.placeholder, el.getAttribute('aria-label')].join(' ');
    if (el.id) {
      var l = document.querySelector('label[for="' + CSS.escape(el.id) + '"]');
      if (l) t += ' ' + l.textContent;
    }
    var wrap = el.closest('label');
    if (wrap) t += ' ' + wrap.textContent;
    return t;
  }
  function prefillForm() {
    if (!S.rate) return;
    document.querySelectorAll('input[type="text"], input:not([type])').forEach(function (el) {
      if (touched.has(el) || el.value) return;
      if (/corporate|promo|corp.?code|special.?rate/i.test(labelText(el))) {
        touched.add(el);
        setNativeValue(el, CODE);
      }
    });
    document.querySelectorAll('input[type="checkbox"]').forEach(function (el) {
      if (touched.has(el)) return;
      if (/use.?(rewards.?)?points|points.?(&|and|\/)?.?award|userewardspoints/i.test(labelText(el))) {
        touched.add(el);
        if (!el.checked) el.click();
      }
    });
  }

  /* ---------- 2. Compact result rows ---------- */

  // Each result card has a "View Rates" button (and often a hotel link). Those mark a card.
  var HOTEL_LINK = 'a[href*="/hotels/"], a[href*="propertyCode="], a[href*="hotel-overview"]';
  var ACTION_TEXT = /^\s*(view rates|view details|view hotel|check availability|select)\b/i;

  function tagAnchors() {
    document.querySelectorAll('a, button, [role="button"]').forEach(function (el) {
      if (el.hasAttribute('data-mmx-a')) return;
      var t = el.textContent || '';
      if (t.length < 40 && ACTION_TEXT.test(t)) el.setAttribute('data-mmx-a', '1');
      else if (el.matches(HOTEL_LINK)) el.setAttribute('data-mmx-a', '1');
    });
  }

  function cardFor(anchor) {
    // Walk up until this ancestor is one of 3+ siblings that each hold an anchor.
    var el = anchor;
    for (var i = 0; i < 16 && el && el.parentElement && el.parentElement !== document.body; i++) {
      var parent = el.parentElement;
      var n = 0;
      for (var c = parent.firstElementChild; c; c = c.nextElementSibling) {
        if (c.querySelector('[data-mmx-a]')) n++;
        if (n >= 3) break;
      }
      if (n >= 3) return el;
      el = parent;
    }
    return null;
  }

  function markCards() {
    if (!S.compact) return;
    tagAnchors();
    document.querySelectorAll('[data-mmx-a]').forEach(function (a) {
      if (a.closest('.mmx-card, header, footer, nav, form, [role="dialog"]')) return;
      var card = cardFor(a);
      if (!card || !card.querySelector('img, picture')) return;
      if (card.parentElement) card.parentElement.classList.add('mmx-list');
      card.classList.add('mmx-card');
      shapeCard(card);
    });
  }

  var KEEP_TEXT = /\d[\d,.]*\s*(points|pts|usd|eur|gbp)|[$€£]\s*\d|review|\bmi from|\bkm from|sold out|unavailable/i;

  function shapeCard(card) {
    var img = card.querySelector('img, picture');
    // The media block is the highest ancestor of the image that holds no heading or button.
    var media = img;
    while (media.parentElement && media.parentElement !== card &&
           !media.parentElement.querySelector('h1, h2, h3, h4, [data-mmx-a]')) {
      media = media.parentElement;
    }
    media.classList.add('mmx-media');
    var row = media.parentElement;
    if (row) row.classList.add('mmx-row');
    // Move the price + View Rates block to the right edge of the text column.
    var info = null;
    if (row) for (var c = row.firstElementChild; c; c = c.nextElementSibling) {
      if (c !== media && c.querySelector('[data-mmx-a]')) { info = c; break; }
    }
    if (info) {
      info.classList.add('mmx-info');
      var rates = null;
      info.querySelectorAll('[data-mmx-a]').forEach(function (b) {
        if (!rates && /view rates|check availability|select/i.test(b.textContent || '')) rates = b;
      });
      var block = rates;
      while (block && block.parentElement && block.parentElement !== info) block = block.parentElement;
      if (block && block !== info && block.parentElement === info && !block.querySelector('h1, h2, h3, h4')) {
        block.classList.add('mmx-price');
      }
    }
    // Hide marketing blurbs and the "View Details" link; keep name, rating, distance, price, View Rates.
    card.querySelectorAll('p, div, span').forEach(function (el) {
      if (el.closest('.mmx-media') || el.children.length > 1) return;
      var t = (el.textContent || '').trim();
      if (t.length > 60 && !KEEP_TEXT.test(t) && !el.querySelector('h1, h2, h3, h4, [data-mmx-a]')) {
        el.classList.add('mmx-hide');
      }
    });
    card.querySelectorAll('[data-mmx-a]').forEach(function (el) {
      if (/^\s*view details/i.test(el.textContent || '')) el.classList.add('mmx-hide');
    });
  }

  var CSS_TEXT = [
    'html.mmx-compact .mmx-list{gap:8px!important;row-gap:8px!important}',
    'html.mmx-compact .mmx-card{margin:0 0 8px!important;min-height:0!important;height:auto!important;border-radius:10px!important;overflow:hidden!important}',
    'html.mmx-compact .mmx-card *:not(img):not(svg):not(path){min-height:0!important}',
    'html.mmx-compact .mmx-card .mmx-row,html.mmx-compact .mmx-card.mmx-row{display:flex!important;flex-direction:row!important;align-items:stretch!important;gap:14px!important;height:auto!important}',
    'html.mmx-compact .mmx-card .mmx-media{flex:0 0 170px!important;width:170px!important;max-width:170px!important;height:112px!important;max-height:112px!important;overflow:hidden!important;position:relative!important;padding:0!important}',
    'html.mmx-compact .mmx-card .mmx-media *{max-height:112px!important}',
    'html.mmx-compact .mmx-card .mmx-media img{width:100%!important;height:112px!important;object-fit:cover!important}',
    'html.mmx-compact .mmx-card .mmx-media button,html.mmx-compact .mmx-card .mmx-media [class*="dot" i],html.mmx-compact .mmx-card .mmx-media [class*="indicator" i],html.mmx-compact .mmx-card .mmx-media [class*="pagination" i]{display:none!important}',
    'html.mmx-compact .mmx-card .mmx-row>*:not(.mmx-media),html.mmx-compact .mmx-card.mmx-row>*:not(.mmx-media){flex:1 1 auto!important;min-width:0!important;width:auto!important;height:auto!important}',
    'html.mmx-compact .mmx-card .mmx-row>*:not(.mmx-media) *,html.mmx-compact .mmx-card.mmx-row>*:not(.mmx-media) *{padding-top:2px!important;padding-bottom:2px!important;margin-top:0!important;margin-bottom:0!important}',
    'html.mmx-compact .mmx-card h2,html.mmx-compact .mmx-card h3,html.mmx-compact .mmx-card h4{font-size:17px!important;line-height:1.25!important}',
    'html.mmx-compact .mmx-hide{display:none!important}',
    'html.mmx-compact .mmx-card .mmx-info{position:relative!important;padding:8px 330px 8px 0!important;justify-content:center!important}',
    'html.mmx-compact .mmx-card .mmx-info>.mmx-price{position:absolute!important;right:14px!important;top:50%!important;transform:translateY(-50%)!important;border:0!important;margin:0!important;padding:0!important;width:auto!important}',
    '@media (max-width:700px){html.mmx-compact .mmx-card .mmx-info{padding-right:0!important}html.mmx-compact .mmx-card .mmx-info>.mmx-price{position:static!important;transform:none!important}html.mmx-compact .mmx-card .mmx-media{flex-basis:110px!important;width:110px!important;height:90px!important}html.mmx-compact .mmx-card .mmx-media img{height:90px!important}}',
    'html.mmx-compact .mmx-card ul{display:flex!important;flex-wrap:wrap!important;gap:0 10px!important;list-style:none!important;padding:0!important;max-height:1.4em!important;overflow:hidden!important;font-size:13px!important}',
    '#mmx-pill{position:fixed;left:10px;bottom:calc(10px + env(safe-area-inset-bottom));z-index:2147483646;font:600 12px/1 -apple-system,system-ui,sans-serif;background:#1c1c1c;color:#fff;border-radius:999px;padding:8px 12px;box-shadow:0 2px 8px rgba(0,0,0,.3);cursor:pointer;user-select:none;opacity:.85}',
    '#mmx-pill:hover{opacity:1}',
    '#mmx-menu{position:fixed;left:10px;bottom:calc(46px + env(safe-area-inset-bottom));z-index:2147483647;background:#fff;color:#1c1c1c;border-radius:10px;padding:10px 12px;box-shadow:0 4px 16px rgba(0,0,0,.25);font:14px/1.4 -apple-system,system-ui,sans-serif;min-width:220px}',
    '#mmx-menu[hidden]{display:none!important}',
    '#mmx-menu label{display:flex;align-items:center;gap:8px;padding:6px 0;cursor:pointer}',
    '#mmx-menu input{width:18px;height:18px}',
    '#mmx-note{position:fixed;left:10px;right:10px;bottom:calc(52px + env(safe-area-inset-bottom));z-index:2147483646;max-width:420px;background:#fff4d6;color:#3a2a00;border-radius:8px;padding:8px 10px;font:13px/1.35 -apple-system,system-ui,sans-serif;box-shadow:0 2px 8px rgba(0,0,0,.2)}'
  ].join('\n');

  function injectCss() {
    if (document.getElementById('mmx-style')) return;
    var st = document.createElement('style');
    st.id = 'mmx-style';
    st.textContent = CSS_TEXT;
    (document.head || document.documentElement).appendChild(st);
  }

  function applyMode() {
    document.documentElement.classList.toggle('mmx-compact', !!S.compact);
  }

  /* ---------- Small on-page switch ---------- */

  function pillText() {
    return (S.rate ? 'MMP + Points' : 'Rates: site default') + (S.compact ? ' · Compact' : '');
  }

  function buildUi() {
    if (document.getElementById('mmx-pill') || !document.body) return;
    var pill = document.createElement('div');
    pill.id = 'mmx-pill';
    pill.textContent = pillText();
    var menu = document.createElement('div');
    menu.id = 'mmx-menu';
    menu.hidden = true;
    [['rate', 'Always search with MMP + points'], ['compact', 'Compact result rows']].forEach(function (row) {
      var l = document.createElement('label');
      var cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = !!S[row[0]];
      cb.addEventListener('change', function () {
        S[row[0]] = cb.checked;
        save(S);
        applyMode();
        pill.textContent = pillText();
        if (row[0] === 'rate' && cb.checked) { lastHref = ''; checkLocation(); }
        if (row[0] === 'compact' && cb.checked) markCards();
      });
      var span = document.createElement('span');
      span.textContent = row[1];
      l.appendChild(cb);
      l.appendChild(span);
      menu.appendChild(l);
    });
    var status = document.createElement('div');
    status.style.cssText = 'font-size:12px;color:#555;padding:6px 0 4px;border-top:1px solid #eee;margin-top:4px';
    var copy = document.createElement('button');
    copy.type = 'button';
    copy.textContent = 'Copy page address';
    copy.style.cssText = 'font:13px -apple-system,system-ui,sans-serif;padding:6px 10px;border-radius:6px;border:1px solid #ccc;background:#f6f6f6;cursor:pointer';
    copy.addEventListener('click', function () {
      var done = function () { copy.textContent = 'Copied'; setTimeout(function () { copy.textContent = 'Copy page address'; }, 1500); };
      if (navigator.clipboard) navigator.clipboard.writeText(location.href).then(done, function () { prompt('Copy this address:', location.href); });
      else prompt('Copy this address:', location.href);
    });
    menu.appendChild(status);
    menu.appendChild(copy);
    pill.addEventListener('click', function () {
      var p = new URLSearchParams(location.search);
      status.textContent = 'This page: rate code ' + (p.get('corporateCode') || 'none') +
        ', points ' + (p.get('useRewardsPoints') || 'not set');
      menu.hidden = !menu.hidden;
    });
    document.body.appendChild(menu);
    document.body.appendChild(pill);
  }

  var noteTimer;
  function notice(text) {
    if (!document.body) return;
    var n = document.getElementById('mmx-note');
    if (!n) { n = document.createElement('div'); n.id = 'mmx-note'; document.body.appendChild(n); }
    n.textContent = text;
    clearTimeout(noteTimer);
    noteTimer = setTimeout(function () { n.remove(); }, 8000);
  }

  /* ---------- Start ---------- */

  checkLocation(); // as early as possible, before the page renders

  function onReady() {
    injectCss();
    applyMode();
    buildUi();
    prefillForm();
    markCards();
    var pending = false;
    new MutationObserver(function () {
      if (pending) return;
      pending = true;
      setTimeout(function () { pending = false; prefillForm(); markCards(); buildUi(); }, 300);
    }).observe(document.body, { childList: true, subtree: true });
    // The site changes pages without reloading; watch the address.
    setInterval(checkLocation, 700);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', onReady);
  else onReady();
})();

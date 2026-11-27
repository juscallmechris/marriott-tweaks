// Runs src/marriott.js against a mock results page modelled on marriott.com (Nov 2026 layout).
const { chromium } = require('playwright');
const fs = require('fs');
const script = fs.readFileSync(__dirname + '/../src/marriott.js', 'utf8');
const GIF = 'data:image/gif;base64,R0lGODlhAQABAIAAAMzMzP///ywAAAAAAQABAAACAkQBADs=';
const card = i => `
<div class="property-card" style="display:flex;height:356px;background:#fff;border-radius:14px;margin-bottom:22px">
  <div class="image-carousel" style="width:632px;position:relative">
    <div class="slides"><img src="${GIF}" style="width:100%;height:356px;object-fit:cover"></div>
    <button class="prev">‹</button><button class="next">›</button>
    <div class="carousel-dots"><span>•</span><span>•</span></div>
    <img class="brand-logo" src="${GIF}" style="position:absolute;left:20px;bottom:20px;width:100px;height:30px">
  </div>
  <div class="details" style="flex:1;padding:30px;display:flex;flex-direction:column">
    <h3 style="font-size:28px">Hotel ${i} by Marriott New York Brooklyn</h3>
    <div class="meta">★ 4.3 (417 reviews) | 2.1 mi from destination</div>
    <p style="margin:20px 0">Stay near Barclays Center, Brooklyn Bridge, Industry City and Park Slope at our Brooklyn, NY hotel.</p>
    <button class="link">View Details →</button>
    <div class="rate" style="margin-top:auto;border-top:1px solid #ddd;padding:20px 0;display:flex;justify-content:flex-end;gap:30px">
      <div><span style="font-size:28px">103,000</span> Points / Stay<br>182 USD / Night</div>
      <button class="cta">View Rates</button>
    </div>
  </div>
</div>`;
const html = `<html><head><meta charset="utf-8"></head><body style="background:#f4f4f4;font-family:sans-serif"><header><a href="/hotels/x">x</a></header>
<main style="width:1400px;margin:auto"><div class="results">${[1,2,3,4,5].map(card).join('')}</div></main></body></html>`;
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1600, height: 900 } });
  await ctx.addInitScript(script);
  await ctx.route('https://www.marriott.com/**', r => r.fulfill({ contentType: 'text/html', body: html }));
  const p = await ctx.newPage();
  await p.goto('https://www.marriott.com/search/findHotels.mi?fromToDate_submit=11/30/2026&fromDate=11/28/2026&toDate=11/30/2026&destinationAddress.destination=Brooklyn');
  await p.waitForTimeout(1500);
  console.log('URL after:', p.url());
  console.log(await p.evaluate(() => ({
    cards: document.querySelectorAll('.mmx-card').length,
    cardHeight: Math.round(document.querySelector('.mmx-card').getBoundingClientRect().height),
    hidden: document.querySelectorAll('.mmx-hide').length,
    pill: document.getElementById('mmx-pill')?.textContent
  })));
  await p.screenshot({ path: __dirname + '/shot.png' });
  await b.close();
})();

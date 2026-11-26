const { chromium } = require('playwright');
const fs = require('fs');
const script = fs.readFileSync(__dirname + '/../src/marriott.js','utf8');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext();
  await ctx.addInitScript(script);
  const card = i => `<div class="pc"><div class="media"><div class="car"><img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" style="width:100%;height:240px"><button>›</button></div></div><div class="body"><h2><a href="/en-us/hotels/den${i}-hotel/overview/">Hotel ${i}</a></h2><p>${'Long description '.repeat(20)}</p><ul><li>Pool</li><li>Gym</li><li>WiFi</li></ul><div>$199 / 40,000 pts</div><a href="/reservation/availabilitySearch.mi?propertyCode=DEN${i}&fromDate=12/10/2026">View Rates</a></div></div>`;
  const html = `<html><body><header><a href="/hotels/x">x</a></header><main><div class="list">${[1,2,3,4,5].map(card).join('')}</div></main></body></html>`;
  await ctx.route('https://www.marriott.com/**', r => r.fulfill({ contentType: 'text/html', body: html }));
  const p = await ctx.newPage();
  await p.goto('https://www.marriott.com/search/findHotels.mi?destinationAddress.destination=Denver&fromDate=12/10/2026&toDate=12/11/2026&clusterCode=none&useRewardsPoints=false');
  await p.waitForTimeout(1500);
  console.log('URL after:', p.url());
  console.log(await p.evaluate(() => ({cards: document.querySelectorAll('.mmx-card').length, list: !!document.querySelector('.list.mmx-list'), media: document.querySelectorAll('.mmx-media').length, h: document.querySelector('.mmx-card').getBoundingClientRect().height, pill: document.getElementById('mmx-pill')?.textContent})));
  // no-criteria page: no redirect
  await p.goto('https://www.marriott.com/default.mi'); await p.waitForTimeout(500); console.log('home URL:', p.url());
  await p.screenshot({path:__dirname + '/shot.png'});
  await b.close();
})();

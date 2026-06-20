const { chromium } = require('@playwright/test');
const fs = require('fs');
const widths = [320,375,390,414,768,1024,1280,1440,1920];
const pages = [['dashboard','/dashboard'],['learning-tree','/goals'],['focus','/focus'],['notes','/notes'],['revision','/revision'],['challenges','/challenges'],['analytics','/analytics'],['profile','/profile'],['settings','/settings']];
fs.mkdirSync('artifacts/responsive', { recursive: true });
(async () => {
  const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
  const results = [];
  for (const [name, route] of pages) {
    const page = await browser.newPage();
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      const consoleErrors = [];
      page.removeAllListeners('console');
      page.on('console', msg => { if (msg.type() === 'error') consoleErrors.push(msg.text().slice(0, 240)); });
      try {
        const response = await page.goto('http://127.0.0.1:3000' + route, { waitUntil: 'domcontentloaded', timeout: 45000 });
        await page.waitForTimeout(350);
        const metrics = await page.evaluate(() => {
          const doc = document.documentElement;
          const body = document.body;
          const viewport = doc.clientWidth;
          const maxScroll = Math.max(doc.scrollWidth, body.scrollWidth);
          const offenders = Array.from(document.querySelectorAll('body *')).map((el) => {
            const rect = el.getBoundingClientRect();
            return { tag: el.tagName, cls: String(el.className || '').slice(0,140), text: (el.textContent || '').trim().replace(/\s+/g,' ').slice(0,80), left: Math.round(rect.left), right: Math.round(rect.right), width: Math.round(rect.width) };
          }).filter(x => x.width > 0 && (x.right > viewport + 1 || x.left < -1)).filter(x => !/absolute left-\[-12rem\]|absolute right-\[-10rem\]|absolute bottom-\[-16rem\]|-translate-x/.test(x.cls)).slice(0, 8);
          const smallControls = Array.from(document.querySelectorAll('button,a,input,select,textarea')).map(el => {
            const r = el.getBoundingClientRect();
            return { tag: el.tagName, text: (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0,60), w: Math.round(r.width), h: Math.round(r.height) };
          }).filter(x => (x.w > 0 && x.h > 0) && (x.w < 36 || x.h < 36)).slice(0, 8);
          return { viewport, scrollWidth: maxScroll, hasHorizontalScroll: maxScroll > viewport + 1, offenders, smallControls, bodyText: body.textContent.includes('Application error') ? 'Application error' : 'ok' };
        });
        results.push({ name, route, width, httpStatus: response && response.status(), consoleErrors, ...metrics });
      } catch (e) {
        results.push({ name, route, width, error: String(e).slice(0, 400) });
      }
    }
    await page.close();
  }
  await browser.close();
  fs.writeFileSync('artifacts/responsive/metrics-after.json', JSON.stringify(results, null, 2));
  const issues = results.filter(r => r.error || r.httpStatus >= 500 || r.hasHorizontalScroll || r.bodyText !== 'ok' || (r.offenders && r.offenders.length));
  console.log(JSON.stringify({total: results.length, issues: issues.length, issues: issues.slice(0,40)}, null, 2));
})();

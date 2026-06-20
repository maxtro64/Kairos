const { chromium } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const widths = [320,375,390,414,768,1024,1280,1440,1920];
const pages = [
  ['dashboard','/dashboard'],
  ['learning-tree','/learning-tree'],
  ['focus','/focus'],
  ['notes','/notes'],
  ['revision','/revision'],
  ['challenges','/challenges'],
  ['analytics','/analytics'],
  ['profile','/profile'],
  ['settings','/settings'],
];
const outDir = path.resolve('artifacts/responsive/before');
fs.mkdirSync(outDir, { recursive: true });

(async () => {
  const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
  const results = [];
  for (const [name, route] of pages) {
    for (const width of widths) {
      const page = await browser.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: 1, isMobile: width < 768, hasTouch: width < 768 });
      page.on('console', msg => { if (msg.type() === 'error') results.push({ name, route, width, kind: 'console-error', message: msg.text().slice(0, 240) }); });
      try {
        const response = await page.goto('http://127.0.0.1:3000' + route, { waitUntil: 'domcontentloaded', timeout: 60000 });
        await page.waitForTimeout(1200);
        const metrics = await page.evaluate(() => {
          const doc = document.documentElement;
          const body = document.body;
          const viewport = doc.clientWidth;
          const offenders = Array.from(document.querySelectorAll('body *')).map((el) => {
            const rect = el.getBoundingClientRect();
            const style = getComputedStyle(el);
            return { tag: el.tagName, cls: el.className && String(el.className).slice(0,160), text: (el.textContent || '').trim().slice(0,80), left: Math.round(rect.left), right: Math.round(rect.right), width: Math.round(rect.width), display: style.display, position: style.position };
          }).filter(x => x.width > 0 && (x.right > viewport + 1 || x.left < -1)).slice(0, 12);
          return {
            status: document.body.textContent.includes('Application error') ? 'application-error' : 'ok',
            clientWidth: viewport,
            scrollWidth: Math.max(doc.scrollWidth, body.scrollWidth),
            bodyScrollWidth: body.scrollWidth,
            hasHorizontalScroll: Math.max(doc.scrollWidth, body.scrollWidth) > viewport + 1,
            offenders,
          };
        });
        const file = `${name}-${width}.png`;
        await page.screenshot({ path: path.join(outDir, file), fullPage: true });
        results.push({ name, route, width, httpStatus: response && response.status(), screenshot: file, ...metrics });
      } catch (error) {
        results.push({ name, route, width, error: String(error).slice(0, 500) });
      } finally {
        await page.close();
      }
    }
  }
  await browser.close();
  fs.writeFileSync(path.resolve('artifacts/responsive/before-results.json'), JSON.stringify(results, null, 2));
  const summary = results.filter(r => r.error || r.hasHorizontalScroll || r.status !== 'ok' || (r.httpStatus && r.httpStatus >= 500));
  console.log(JSON.stringify({ total: results.length, issues: summary.length, summary: summary.slice(0, 80) }, null, 2));
})();

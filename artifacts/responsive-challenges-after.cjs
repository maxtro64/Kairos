const { chromium } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const widths = [320, 375, 390, 414, 768];
const outDir = 'artifacts/responsive/after';
fs.mkdirSync(outDir, { recursive: true });
(async () => {
  const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
  const page = await browser.newPage();
  const results = [];
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    const consoleErrors = [];
    page.on('console', (msg) => { if (msg.type() === 'error') consoleErrors.push(msg.text()); });
    await page.goto('http://127.0.0.1:3000/challenges', { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForTimeout(900);
    if ([320, 768].includes(width)) {
      await page.screenshot({ path: path.join(outDir, `challenges-${width}.png`), fullPage: false });
    }
    const metrics = await page.evaluate(() => {
      const doc = document.documentElement;
      const body = document.body;
      const viewport = doc.clientWidth;
      const scrollWidth = Math.max(doc.scrollWidth, body.scrollWidth);
      const controls = Array.from(document.querySelectorAll('button,a,input,select,textarea')).map((el) => {
        const r = el.getBoundingClientRect();
        const text = (el.textContent || el.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 60);
        return { text, w: Math.round(r.width), h: Math.round(r.height), visible: r.width > 0 && r.height > 0 };
      }).filter((x) => x.visible && ['recommended', 'attempted', 'create', 'Close navigation', 'View All Notifications'].includes(x.text));
      return { width: viewport, scrollWidth, hasHorizontalScroll: scrollWidth > viewport + 1, controls };
    });
    results.push({ ...metrics, consoleErrorCount: consoleErrors.length });
    page.removeAllListeners('console');
  }
  await browser.close();
  fs.writeFileSync('artifacts/responsive/challenges-after-controls.json', JSON.stringify(results, null, 2));
  console.log(JSON.stringify(results, null, 2));
})();

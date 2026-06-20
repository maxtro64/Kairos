const { chromium } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const widths = [320,768,1440];
const pages = [['dashboard','/dashboard'],['learning-tree','/goals'],['focus','/focus'],['notes','/notes'],['revision','/revision'],['challenges','/challenges'],['analytics','/analytics'],['profile','/profile'],['settings','/settings']];
const outDir = 'artifacts/responsive/before';
fs.mkdirSync(outDir, { recursive: true });
(async () => {
  const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
  const shots = [];
  for (const [name, route] of pages) {
    const page = await browser.newPage();
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('http://127.0.0.1:3000' + route, { waitUntil: 'domcontentloaded', timeout: 60000 });
      await page.waitForTimeout(700);
      const file = `${name}-${width}.png`;
      await page.screenshot({ path: path.join(outDir, file), fullPage: false });
      shots.push(file);
    }
    await page.close();
  }
  await browser.close();
  console.log(JSON.stringify(shots, null, 2));
})();

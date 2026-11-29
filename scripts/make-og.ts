/**
 * Renders apps/web/public/og.png (1200x630), the social preview image, from an HTML card.
 * X, Slack and most link unfurlers ignore SVG, so the committed asset is a PNG.
 * Run: pnpm og
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { chromePath } from './preview';
import { SITE_ORIGIN } from './site-files';

const root = resolve(import.meta.dirname, '..');
const fontFile = (name: string) =>
  readFileSync(resolve(root, 'apps/web/node_modules/@fontsource-variable', name)).toString('base64');

const inter = fontFile('inter/files/inter-latin-wght-normal.woff2');
const mono = fontFile('jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2');
const mark = readFileSync(resolve(root, 'apps/web/public/mark.svg')).toString('base64');
const hostname = new URL(SITE_ORIGIN).hostname;

const html = `<!doctype html>
<html><head><meta charset="utf-8"><style>
@font-face { font-family: 'Inter'; font-weight: 100 900; src: url(data:font/woff2;base64,${inter}) format('woff2'); }
@font-face { font-family: 'JB'; font-weight: 100 800; src: url(data:font/woff2;base64,${mono}) format('woff2'); }
* { box-sizing: border-box; margin: 0; }
body { width: 1200px; height: 630px; padding: 52px 66px 44px; background: #f9f8f4; font-family: Inter, sans-serif; color: #181813; display: grid; grid-template-rows: auto 1fr auto; }
header { display: flex; align-items: center; gap: 14px; font-size: 30px; font-weight: 680; letter-spacing: -0.04em; }
main { display: grid; grid-template-columns: 1fr 372px; gap: 44px; align-items: center; }
h1 { font-size: 78px; line-height: 1.02; font-weight: 680; letter-spacing: -0.072em; }
.sub { margin-top: 26px; font-size: 27px; line-height: 1.36; color: #504d42; letter-spacing: -0.025em; }
.report { border: 1px solid #d7d1c4; border-radius: 20px; background: #f1eee5; padding: 26px 27px 8px; }
.report h2 { font: 600 18px/1.3 JB, monospace; letter-spacing: 0.08em; text-transform: uppercase; color: #565043; margin-bottom: 17px; }
.result { display: grid; grid-template-columns: 77px 1fr; align-items: center; gap: 18px; padding: 19px 0; border-top: 1px solid #d7d1c4; }
.grade { display: grid; place-items: center; border-radius: 10px; height: 66px; font-size: 49px; font-weight: 680; line-height: 1; }
.fail { color: #a52535; background: #f6e1e1; }
.pass { color: #165c3b; background: #e0ebe0; }
.agent { font-size: 24px; font-weight: 660; letter-spacing: -0.03em; }
.stat { margin-top: 3px; font-size: 20px; color: #504d42; }
footer { display: flex; justify-content: space-between; align-items: center; border-top: 1px solid #d7d1c4; padding-top: 21px; font: 500 22px/1.25 JB, monospace; color: #504d42; }
.domain { color: #181813; font-weight: 600; }
</style></head><body>
<header><img src="data:image/svg+xml;base64,${mark}" width="45" height="45" alt=""><span>Agent Airbag</span></header>
<main>
  <div>
    <h1>Crash tests for<br>AI agents that<br>move money.</h1>
    <p class="sub">21 simulated failures in a sandboxed<br>NEAR Intents 1Click API.</p>
  </div>
  <section class="report">
    <h2>Simulated results</h2>
    <div class="result">
      <span class="grade fail">F</span>
      <div><p class="agent">Dummy</p><p class="stat">21 of 21 crashed</p></div>
    </div>
    <div class="result">
      <span class="grade pass">A</span>
      <div><p class="agent">Seatbelt</p><p class="stat">21 of 21 survived</p></div>
    </div>
  </section>
</main>
<footer><span class="domain">${hostname}</span><span>No real funds</span></footer>
</body></html>`;

const browser = await chromium.launch({ executablePath: chromePath(), headless: true });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await page.setContent(html, { waitUntil: 'load' });
await page.evaluate(() => document.fonts.ready);
const png = await page.screenshot({ type: 'png', clip: { x: 0, y: 0, width: 1200, height: 630 } });
writeFileSync(resolve(root, 'apps/web/public/og.png'), png);
await browser.close();
console.log(`Wrote apps/web/public/og.png (${png.length} bytes)`);

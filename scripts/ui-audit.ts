import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PREVIEW_URL, chromePath } from './preview';
import { settle } from './settle';

/**
 * Responsive audit. For every route at every width it checks:
 *  - no horizontal page overflow
 *  - no visible text below 12px
 *  - no console or page errors
 * and writes a full-page screenshot to a temp folder (AIRBAG_AUDIT_DIR overrides).
 */
const WIDTHS = [360, 390, 768, 1024, 1280, 1440, 1920];
const ROUTES = [
  { name: 'lab', path: '' },
  { name: 'run', path: 'run' },
  { name: 'report', path: 'report' },
  { name: 'replay', path: 'replay/timeout-after-transfer' },
  { name: 'scenarios', path: 'scenarios' },
  { name: 'connect', path: 'connect' },
];
const themes = ['light']; // the UI ships a single light theme
const footerCredit = '© 2026 Md. Rakib • made with love and passion.';
const auditDir = process.env.AIRBAG_AUDIT_DIR ?? join(tmpdir(), 'airbag-audit');
const shots = process.env.AUDIT_SHOTS !== '0';

const browser = await chromium.launch({ executablePath: chromePath(), headless: true });
const problems: string[] = [];

for (const theme of themes) {
  // Screenshots are scratch output: a temp folder, never the repository.
  mkdirSync(join(auditDir, theme), { recursive: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: width < 700 ? 844 : 900 });
    for (const route of ROUTES) {
      await page.goto(`${PREVIEW_URL}${route.path}`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(250);
      const result = await page.evaluate(() => {
        const doc = document.documentElement;
        const overflow = doc.scrollWidth - doc.clientWidth;
        const small: string[] = [];
        const clipped: string[] = [];
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        let node: Node | null = walker.nextNode();
        while (node) {
          const text = node.textContent?.trim();
          const el = node.parentElement;
          if (text && el) {
            const style = getComputedStyle(el);
            const box = el.getBoundingClientRect();
            const visible =
              box.width > 0 &&
              box.height > 0 &&
              style.visibility !== 'hidden' &&
              style.display !== 'none' &&
              !el.closest('.sr-only');
            if (visible && parseFloat(style.fontSize) < 12) {
              small.push(`${style.fontSize} "${text.slice(0, 32)}"`);
            }
            if (
              visible &&
              box.right > doc.clientWidth + 1 &&
              !el.closest(
                'pre, .timeline-wrap, .drawer, .code-line, .trace-list, .compare-table-wrap, .filter-chips, .section-nav',
              )
            ) {
              clipped.push(`"${text.slice(0, 32)}" right=${Math.round(box.right)}`);
            }
          }
          node = walker.nextNode();
        }
        const tiny: string[] = [];
        if (window.innerWidth < 700) {
          for (const el of document.querySelectorAll<HTMLElement>(
            'a.btn, button, a.nav-link, a.law-scenario-pill',
          )) {
            const box = el.getBoundingClientRect();
            if (box.width === 0 || box.height === 0) continue;
            if (box.height < 36)
              tiny.push(
                `${Math.round(box.height)}px ${el.className.toString().slice(0, 30)} "${(el.textContent ?? '').trim().slice(0, 20)}"`,
              );
          }
        }
        const footerItems = document.querySelectorAll(
          '.app-footer .footer-brand, .app-footer .footer-note, .app-footer .footer-links, .app-footer .footer-bottom > span',
        );
        const footerCentered =
          footerItems.length === 4 &&
          Array.from(footerItems).every((item) => {
            const { left, right } = item.getBoundingClientRect();
            return Math.abs((left + right - doc.clientWidth) / 2) <= 2;
          });
        return {
          overflow,
          footerCentered,
          footerCredit: document.querySelector('.app-footer .footer-bottom > span')?.textContent,
          footerHasTopLink: Boolean(document.querySelector('.app-footer a[href="#main"]')),
          small: [...new Set(small)],
          clipped: [...new Set(clipped)],
          tiny: [...new Set(tiny)],
        };
      });
      const label = `${theme}/${route.name}@${width}`;
      if (result.footerCredit !== footerCredit)
        problems.push(`${label}: footer credit is missing or incorrect`);
      if (!result.footerCentered) problems.push(`${label}: footer items are off-center`);
      if (result.footerHasTopLink) problems.push(`${label}: footer still links back to the top`);
      if (result.overflow > 1) problems.push(`${label}: horizontal overflow ${result.overflow}px`);
      if (result.small.length)
        problems.push(`${label}: text <12px → ${result.small.slice(0, 4).join(' | ')}`);
      if (result.clipped.length)
        problems.push(`${label}: text past viewport → ${result.clipped.slice(0, 3).join(' | ')}`);
      if (result.tiny.length)
        problems.push(`${label}: tap targets <36px → ${result.tiny.slice(0, 3).join(' | ')}`);
      if (shots) {
        await settle(page);
        await page.screenshot({
          path: join(auditDir, theme, `${route.name}-${width}.png`),
          fullPage: true,
        });
      }
    }
  }
  if (errors.length)
    problems.push(`${theme}: console errors → ${[...new Set(errors)].slice(0, 3).join(' | ')}`);
  await context.close();
}

// Behaviour checks: mobile menu.
{
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  await page.goto(`${PREVIEW_URL}`, { waitUntil: 'networkidle' });
  const navHidden = !(await page.locator('#primary-nav').isVisible());
  if (!navHidden) problems.push('menu: nav should be collapsed on mobile');
  await page.getByRole('button', { name: 'Open menu' }).click();
  if (!(await page.locator('#primary-nav').isVisible())) problems.push('menu: did not open');
  await page.locator('#primary-nav').getByRole('link', { name: 'Report', exact: true }).click();
  await page.waitForTimeout(200);
  if (!page.url().endsWith('/report')) problems.push(`menu: Report link went to ${page.url()}`);
  if (await page.locator('#primary-nav').isVisible())
    problems.push('menu: did not close after navigation');

  // Light only: there must be no theme toggle left in the header.
  if ((await page.getByRole('button', { name: /theme/i }).count()) > 0) {
    problems.push('theme: a theme toggle is still rendered');
  }
  await context.close();
}

// Wallet picker: opens from the header, lists the primary wallets, expands, and closes.
// A static host has no wallet API, so the button is disabled there and this check is skipped.
walletCheck: {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  await page.goto(`${PREVIEW_URL}`, { waitUntil: 'networkidle' });
  if (await page.getByRole('button', { name: /Connect a NEAR wallet/ }).isDisabled()) {
    console.log('Wallet picker check skipped: this host has no wallet API.');
    await context.close();
    break walletCheck;
  }
  await page.getByRole('button', { name: /Connect a NEAR wallet/ }).click();
  await page.waitForSelector('.wallet-picker-row', { timeout: 10_000 }).catch(() => undefined);
  const rows = await page.locator('.wallet-picker-row').count();
  if (rows < 3) problems.push(`wallet picker: expected at least 3 primary wallets, saw ${rows}`);
  if (
    !(await page
      .locator('.wallet-picker-more')
      .isVisible()
      .catch(() => false))
  ) {
    problems.push('wallet picker: More wallets is missing');
  } else {
    await page.locator('.wallet-picker-more').click();
    await page.waitForTimeout(200);
    const expanded = await page.locator('.wallet-picker-row').count();
    if (expanded <= rows)
      problems.push('wallet picker: More wallets did not reveal another wallet');
  }
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
  if ((await page.locator('.wallet-picker').count()) > 0)
    problems.push('wallet picker: Escape did not close it');
  await context.close();
}

await browser.close();
if (problems.length) {
  console.log(`${problems.length} problem(s):`);
  for (const problem of problems) console.log(` - ${problem}`);
  process.exit(1);
}
console.log(`UI audit clean: ${ROUTES.length} routes × ${WIDTHS.length} widths (light only).`);

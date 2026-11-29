/**
 * After `pnpm build`: verify the published documents and social preview in apps/web/dist.
 * Run by `pnpm verify`. With a URL argument it checks the live site instead:
 *   pnpm tsx scripts/check-site-docs.ts https://agentairbag.rakibhq.xyz/
 */
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { GENERATED_SITE_FILES, PUBLISHED_FILES, RETIRED_SITE_FILES, SITE_ORIGIN } from './site-files';

const root = resolve(import.meta.dirname, '..');
const dist = join(root, 'apps', 'web', 'dist');
const files = [...PUBLISHED_FILES, ...GENERATED_SITE_FILES];
const live = process.argv[2];
const problems: string[] = [];

function looksLikeAppShell(text: string): boolean {
  return /^\s*<!doctype html/i.test(text);
}

for (const file of files) {
  let text: string;
  let type = '';
  if (live) {
    const response = await fetch(new URL(file, live));
    text = await response.text();
    type = response.headers.get('content-type') ?? '';
    if (response.status !== 200) problems.push(`${file}: HTTP ${response.status}`);
    if (!/text\/(plain|markdown|yaml)|application\/json/.test(type)) problems.push(`${file}: content type is "${type}"`);
  } else {
    const path = join(dist, file);
    if (!existsSync(path)) {
      problems.push(`${file}: missing from apps/web/dist`);
      continue;
    }
    text = readFileSync(path, 'utf8');
  }
  if (looksLikeAppShell(text)) problems.push(`${file}: returned the app shell, not the document`);
  if (text.trim().length < 20) problems.push(`${file}: is empty`);
}

for (const file of RETIRED_SITE_FILES) {
  if (live) {
    const response = await fetch(new URL(file, live), { method: 'HEAD' });
    if (response.status !== 404) problems.push(`${file}: expected HTTP 404, got ${response.status}`);
  } else if (existsSync(join(dist, file))) {
    problems.push(`${file}: retired document is still in apps/web/dist`);
  }
}

const socialImage = new URL('og.png', SITE_ORIGIN).href;
const metadata = [
  ['rel="canonical"', 'href', SITE_ORIGIN],
  ['property="og:url"', 'content', SITE_ORIGIN],
  ['property="og:image"', 'content', socialImage],
  ['name="twitter:image"', 'content', socialImage],
  ['name="twitter:card"', 'content', 'summary_large_image'],
  ['property="og:image:width"', 'content', '1200'],
  ['property="og:image:height"', 'content', '630'],
] as const;
const html = live
  ? await (await fetch(new URL('/', live))).text()
  : readFileSync(join(dist, 'index.html'), 'utf8');
const tags = html.match(/<(?:link|meta)\b[^>]*>/g) ?? [];
for (const [key, attribute, value] of metadata) {
  if (!tags.some((tag) => tag.includes(key) && tag.includes(`${attribute}="${value}"`))) {
    problems.push(`index.html: expected ${value} for ${key}`);
  }
}

const imagePath = new URL(socialImage).pathname.slice(1);
let image: Buffer | undefined;
if (live) {
  const response = await fetch(new URL(imagePath, live));
  if (response.ok && response.headers.get('content-type')?.startsWith('image/png')) {
    image = Buffer.from(await response.arrayBuffer());
  }
} else if (existsSync(join(dist, imagePath))) {
  image = readFileSync(join(dist, imagePath));
}
if (
  !image ||
  image.length < 24 ||
  image.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a' ||
  image.readUInt32BE(16) !== 1200 ||
  image.readUInt32BE(20) !== 630
) {
  problems.push(`${imagePath}: expected a 1200×630 PNG`);
}

if (problems.length > 0) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(`${files.length} published documents are served as real files${live ? ` by ${live}` : ' in the build'}.`);
console.log('Canonical URL, social metadata and preview PNG match.');

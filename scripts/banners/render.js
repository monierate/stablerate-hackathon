// Renders blog cover banners. Rules: docs/banner-guide.md.
//
//   node scripts/banners/render.js                 every cover in scripts/banners/covers/
//   node scripts/banners/render.js what-is-a-stablecoin [--guides]
//
// Each covers/<slug>.html is a fragment: the inside of the 1200x630 canvas. This
// script wraps it with banner.css and the logo, screenshots it in headless Chrome
// at 2x, and writes static/blog/<slug>.jpg at 1200x630. --guides draws the safe zone
// (writes to scripts/banners/preview/ instead, never to static/blog/).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import sharp from 'sharp';

const ROOT = path.resolve(import.meta.dirname, '../..');
const DIR = path.join(ROOT, 'scripts/banners');
const args = process.argv.slice(2);
const guides = args.includes('--guides');
const only = args.filter((a) => !a.startsWith('--'));

const CHROME = [
	process.env.CHROME,
	'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
	'/Applications/Chromium.app/Contents/MacOS/Chromium',
	'/usr/bin/google-chrome',
	'/usr/bin/chromium'
].find((p) => p && fs.existsSync(p));
if (!CHROME) throw new Error('No Chrome found: set CHROME=/path/to/chrome');

const logo = fs.readFileSync(path.join(ROOT, 'src/lib/logo.ts'), 'utf8');
const viewBox = logo.match(/LOGO_VIEWBOX = \[([^\]]+)\]/)[1].replace(/,\s*/g, ' ');
const paths = [...logo.matchAll(/'(m[^']+)'/gi)].map((m) => `<path d="${m[1]}"/>`).join('');
const LOGO = `<div class="logo"><svg viewBox="${viewBox}">${paths}</svg>stablerate</div>`;

const css = pathToFileURL(path.join(DIR, 'banner.css')).href;
const base = pathToFileURL(DIR + '/').href;
const slugs = only.length ? only : fs.readdirSync(path.join(DIR, 'covers')).filter((f) => f.endsWith('.html')).map((f) => f.slice(0, -5));
const outDir = guides ? path.join(DIR, 'preview') : path.join(ROOT, 'static/blog');
fs.mkdirSync(outDir, { recursive: true });
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'banner-'));

for (const slug of slugs) {
	const body = fs.readFileSync(path.join(DIR, 'covers', slug + '.html'), 'utf8');
	const html = `<!doctype html><html><head><meta charset="utf-8"><base href="${base}"><link rel="stylesheet" href="${css}"></head><body><div class="b${guides ? ' guides' : ''}">${LOGO}${body}</div></body></html>`;
	const file = path.join(tmp, slug + '.html');
	const png = path.join(tmp, slug + '.png');
	fs.writeFileSync(file, html);
	execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files', '--force-device-scale-factor=2', '--virtual-time-budget=6000', '--window-size=1200,630', `--screenshot=${png}`, pathToFileURL(file).href], { stdio: 'ignore' });
	const out = path.join(outDir, slug + '.jpg');
	await sharp(png).resize(1200, 630).jpeg({ quality: 84, mozjpeg: true }).toFile(out);
	console.log(path.relative(ROOT, out), Math.round(fs.statSync(out).size / 1024) + ' KB');
}
fs.rmSync(tmp, { recursive: true, force: true });

// Step 1 of the Cycles plates: each prop and seal label -> transparent PNG (2x).
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { ITEMS, PROP_CSS } from '../scenes/props.js';

const HERE = dirname(fileURLToPath(import.meta.url)); const ROOT = resolve(HERE, '../../..');
const OUT = join(HERE, '../build/cycles'); mkdirSync(OUT, { recursive: true });
const font = (f, family, style) => `@font-face{font-family:'${family}';font-style:${style};font-weight:100 900;src:url(data:font/woff2;base64,${readFileSync(join(ROOT, 'node_modules/givemotion/src/runtime/fonts', f)).toString('base64')})}`;
const css = font('jetbrains-mono-latin-wght-normal.woff2', 'JetBrains Mono', 'normal') + font('playfair-display-latin-wght-italic.woff2', 'Playfair Display', 'italic')
  + `body{margin:0;background:transparent;font-family:'JetBrains Mono',monospace}#t{display:inline-block}#t:has(.prop),#t:has(.id){padding:40px}${PROP_CSS}.msg.new{opacity:1}
.seal{width:700px;height:90px;background:#e8462e;color:#fff;font:700 40px/90px 'JetBrains Mono',monospace;text-align:center;border-radius:24px 24px 0 0;letter-spacing:.08em}`;
const shots = Object.fromEntries(Object.entries(ITEMS).map(([k, v]) => [`prop_${k}`, v]));
for (const t of 'ABCDE') shots[`seal_${t}`] = `<div class="seal">BUKTI · ${t}</div>`;

const { chromium } = createRequire(import.meta.url)('playwright-core');
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/opt/pw-browsers/chromium' });
const page = await browser.newPage({ viewport: { width: 1000, height: 1000 }, deviceScaleFactor: 2 });
for (const [name, html] of Object.entries(shots)) {
  await page.setContent(`<style>${css}</style><div id="t">${html}</div>`);
  await page.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode())]));
  await page.locator('#t').screenshot({ path: join(OUT, `${name}.png`), omitBackground: true });
}
await browser.close();
console.log(Object.keys(shots).length, 'textures');

#!/usr/bin/env node
// Capture screenshots with Playwright (optional dep). Usage:
//   capture.js <url> <out.png> [--width 1440 --height 900 --scale 2 --transparent]
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
export async function capture(url, out, { width = 1440, height = 900, scale = 2, transparent = false, fullPage = false } = {}) {
  let pw; try { pw = require('playwright-core'); } catch { pw = require('playwright'); }
  const cands = [process.env.CHROME_PATH, '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome'].filter(Boolean);
  const executablePath = cands.find(existsSync);
  const b = await pw.chromium.launch({ executablePath, args: ['--no-sandbox'] });
  const p = await b.newPage({ viewport: { width, height }, deviceScaleFactor: scale });
  await p.goto(url); await p.waitForTimeout(400);
  await p.screenshot({ path: out, omitBackground: transparent, fullPage });
  await b.close();
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const [url, out, ...r] = process.argv.slice(2); const o = {};
  for (let i = 0; i < r.length; i++) { if (r[i] === '--transparent') o.transparent = true; else if (r[i].startsWith('--')) o[r[i].slice(2)] = +r[++i]; }
  await capture(url, out, o); console.log('saved', out);
}

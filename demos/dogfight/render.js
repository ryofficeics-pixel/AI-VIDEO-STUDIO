// Usage: node render.js [--w 1920] [--from 0] [--to 3600] [--workers 2] [--stills 1,2.5]
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile, access } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('../../node_modules/playwright'); }
const root = path.dirname(new URL(import.meta.url).pathname);
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const types = { '.html': 'text/html', '.js': 'text/javascript' };
const server = createServer(async (req, res) => {
  const f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!f.startsWith(root)) return res.writeHead(403).end();
  try { const b = await readFile(f); res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }).end(b); }
  catch { res.writeHead(404).end(); }
}).listen(0, '127.0.0.1');
await new Promise(r => server.on('listening', r));
const W = arg('w', '1920'), out = path.join(root, 'build', arg('out', 'frames'));
await mkdir(out, { recursive: true });
const stills = arg('stills', null)?.split(',').map(Number);
const todo = stills ? stills.map(t => Math.round(t * 60)) : [];
if (!stills) for (let i = +arg('from', 0); i < +arg('to', 3600); i++) {
  try { await access(path.join(out, `f${String(i).padStart(5, '0')}.jpg`)); } catch { todo.push(i); }
}
let next = 0, done = 0; const t0 = Date.now();
async function worker() {
  const browser = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage();
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log(m.text().slice(0, 1500)); });
  page.on('pageerror', e => { console.log(String(e)); process.exit(1); });
  await page.goto(`http://127.0.0.1:${server.address().port}/index.html?w=${W}`);
  await page.waitForFunction(() => window.ready, null, { timeout: 180000 });
  while (next < todo.length) {
    const i = todo[next++];
    const url = await page.evaluate(t => window.renderFrame(t), i / 60);
    await writeFile(path.join(out, `f${String(i).padStart(5, '0')}.jpg`), Buffer.from(url.split(',')[1], 'base64'));
    if (++done % 100 === 0 || stills) console.log(`${done}/${todo.length} ${((Date.now() - t0) / done / 1000).toFixed(2)}s/frame`);
  }
  await browser.close();
}
await Promise.all(Array.from({ length: +arg('workers', 2) }, worker));
server.close();

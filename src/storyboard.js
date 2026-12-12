import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { STYLES, FORMATS } from './styles.js';
const KINDS = ['title', 'screenshot', 'product', 'statement', 'steps', 'diagram', 'stat', 'outro', 'custom'];
const inBox = (b) => Array.isArray(b) && b.length === 4 && b.every((v) => v >= 0 && v <= 1) && b[0] + b[2] <= 1.001 && b[1] + b[3] <= 1.001 && b[2] > 0 && b[3] > 0;
export function validate(sb, dir, ocr = null) {
  const errors = [], warnings = [], ids = new Set();
  if (sb.version !== 1) errors.push('version must be 1');
  if (!FORMATS[sb.format]) errors.push(`format must be one of ${Object.keys(FORMATS)}`);
  if (!STYLES[sb.direction?.style]) errors.push(`unknown style ${sb.direction?.style}`);
  if (!sb.scenes?.length) errors.push('no scenes');
  for (const s of sb.scenes || []) {
    const at = `scene ${s.id}`;
    if (!KINDS.includes(s.kind)) errors.push(`${at}: unknown kind ${s.kind}`);
    if (ids.has(s.id)) errors.push(`${at}: duplicate id`); ids.add(s.id);
    const words = (s.narration || '').trim().split(/\s+/).filter(Boolean).length;
    if (words > 22) warnings.push(`${at}: narration ${words} words (>22)`);
    if (s.image && dir && !existsSync(join(dir, s.image))) errors.push(`${at}: missing image ${s.image}`);
    for (const h of s.holds || []) {
      if (h.focus && !inBox(h.focus)) errors.push(`${at}: focus box outside 0..1`);
      if ((h.highlights || []).length > 2) warnings.push(`${at}: >2 highlights in one hold`);
      for (const x of [...(h.highlights || []), ...(h.callouts || [])]) {
        if (!inBox(x.box)) errors.push(`${at}: highlight/callout box outside 0..1`);
        const label = x.label || x.text;
        if (label && label.length > 60) warnings.push(`${at}: label >60 chars`);
        if (x.quote && ocr) {
          const hay = JSON.stringify(ocr).toLowerCase();
          if (!hay.includes(label.toLowerCase())) warnings.push(`${at}: quoted text "${label}" not found in OCR (fact check)`);
        }
      }
    }
  }
  return { ok: !errors.length, errors, warnings };
}

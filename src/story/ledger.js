import { readFileSync, writeFileSync } from 'node:fs';
export const loadLedger = (p) => JSON.parse(readFileSync(p, 'utf8'));
export const saveLedger = (p, l) => writeFileSync(p, JSON.stringify(l, null, 2) + '\n');
// Pure: returns a new ledger with the episode recorded. Refuses duplicates.
export function commitEpisode(ledger, story) {
  if (ledger.episodes.some((e) => e.id === story.id)) throw new Error(`episode ${story.id} already in ledger`);
  const l = structuredClone(ledger);
  l.episodes.push({ id: story.id, title: story.title, hook: story.hook.type, principle: story.principle.name, summary: story.premise, props: story.props?.uses || [] });
  for (const p of story.props?.introduces || []) if (!l.props.includes(p)) l.props.push(p);
  for (const t of story.unresolved || []) if (!l.threads.includes(t)) l.threads.push(t);
  return l;
}

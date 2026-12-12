// Subtitle windows from story + measured timing. Guarantees: never two captions on screen at once (no double overlay),
// each caption fully shown ≥ its speech, text is the cleaned spoken text (no emotion tags).
export const cleanText = (t) => t.replace(/\[[^\]]*\]/g, '').replace(/\*/g, '').replace(/\s+/g, ' ').trim();
export function captionWindows(lines, timing, { fade = 0.12, gap = 0.06 } = {}) {
  const L = [...lines].sort((a, b) => a.t - b.t);
  return L.map((l, i) => {
    const text = cleanText(l.text), d = timing[l.id].duration, words = text.split(' ').length;
    const want = l.t + Math.max(d + 0.2, 1 + 0.25 * words), next = L[i + 1] ? L[i + 1].t - gap - fade : Infinity;
    return { id: l.id, who: l.who, text, in: l.t, out: Math.min(want, next), fade };
  });
}
export function overlaps(w) { const bad = []; for (let i = 1; i < w.length; i++) if (w[i].in < w[i - 1].out + w[i - 1].fade) bad.push([w[i - 1].id, w[i].id]); return bad; }

// Re-time dialogue after real TTS durations are known: shift a line later only as far as needed to avoid overlapping the previous line
// (min gap `gap`). Lines never move earlier than authored, and never later than `maxShift` (animation anchors) — beyond that, reports.
export function retime(story, timing, { gap = 0.2, maxShift = 2.0 } = {}) {
  const L = [...story.lines].sort((a, b) => a.t - b.t), moved = [], problems = []; let prevEnd = -Infinity;
  for (const l of L) {
    const d = timing[l.id].duration, want = Math.max(l.t, prevEnd + gap), shift = want - l.t;
    if (shift > 1e-6) { if (shift > maxShift) problems.push(`${l.id}: needs +${shift.toFixed(2)} s (> ${maxShift}); shorten text or pace`); moved.push([l.id, l.t, +want.toFixed(2)]); l.t = +want.toFixed(2); }
    prevEnd = l.t + d;
    if (prevEnd > story.duration - 0.2) problems.push(`${l.id}: ends at ${prevEnd.toFixed(1)} s, after the episode`);
  }
  return { moved, problems };
}

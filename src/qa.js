import { spawnSync } from 'node:child_process';
const sh = (c, a) => spawnSync(c, a, { encoding: 'utf8', maxBuffer: 1 << 26 });
export function qa(video, expect = {}) {
  const pr = JSON.parse(sh('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', video]).stdout || '{}');
  const v = pr.streams?.find((s) => s.codec_type === 'video'), a = pr.streams?.find((s) => s.codec_type === 'audio');
  const dur = +pr.format?.duration; const fps = v ? eval(v.r_frame_rate) : 0;
  const loud = sh('ffmpeg', ['-nostats', '-i', video, '-af', 'ebur128=peak=true', '-f', 'null', '-']).stderr;
  const I = +(loud.match(/I:\s+(-?[\d.]+) LUFS/g)?.pop()?.match(/-?[\d.]+/)?.[0] ?? NaN);
  const TP = +(loud.match(/Peak:\s+(-?[\d.]+) dBFS/g)?.pop()?.match(/-?[\d.]+/)?.[0] ?? NaN);
  const bd = sh('ffmpeg', ['-nostats', '-i', video, '-vf', 'blackdetect=d=0.3:pix_th=0.05', '-an', '-f', 'null', '-']).stderr;
  const black = [...bd.matchAll(/black_start:([\d.]+) black_end:([\d.]+)/g)].map((m) => [+m[1], +m[2]]);
  const checks = {
    codec_h264: v?.codec_name === 'h264', size: v ? `${v.width}x${v.height}` : null, size_ok: !expect.size || `${v?.width}x${v?.height}` === expect.size,
    fps_30: Math.abs(fps - 30) < 0.01, pix_fmt_yuv420p: v?.pix_fmt === 'yuv420p', has_audio: !!a,
    audio_video_sync_ms: a && v ? Math.round(Math.abs(+a.duration - +v.duration) * 1000) : null,
    loudness_lufs: I, loudness_ok: Math.abs(I + 16) <= 2, true_peak_db: TP, peak_ok: TP <= -1,
    duration_s: dur, duration_ok: !expect.duration || Math.abs(dur - expect.duration) < 0.5, black_segments: black, no_black: black.filter(([s, e]) => s > 0.5 && e < dur - 0.5).length === 0,
  };
  const pass = checks.codec_h264 && checks.size_ok && checks.fps_30 && checks.pix_fmt_yuv420p && checks.has_audio && checks.loudness_ok && checks.peak_ok && checks.duration_ok && checks.no_black;
  return { pass, checks };
}

---
tags: [spec]
---
# Scene specification
Common: `id, kind, narration, minDuration, variant (seed for look), transition (override)`.
| kind | fields |
|---|---|
| `title` | `title`, `subtitle`, `accentWord` |
| `statement` | `lines:[string]` (use `*word*` for accent), `kicker` |
| `screenshot` | `image`, `device: browser|window|phone|none`, `holds:[{focus:[x,y,w,h]|null, zoom?, highlights:[{box,label?,quote?}], callouts:[{box,text,side?}], at?}]` |
| `product` | `image` (transparent PNG preferred), `holds` as above, `backdrop:"spot|gradient"` |
| `steps` | `heading`, `items:[{title,text?}]` (2–4) |
| `diagram` | `heading`, `nodes:[{id,label,x,y}]` (x,y 0..1), `edges:[[from,to,label?]]` |
| `stat` | `value`, `prefix`, `suffix`, `label` |
| `outro` | `title`, `tagline` |
Camera: each hold lands at `at` (default evenly spread over narration), eases in 0.9 s, holds, highlights draw in 0.3 s after landing. Images are never stretched: contain-fit, aspect preserved. Implemented in `src/compile.js`.

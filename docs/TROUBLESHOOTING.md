---
tags: [support]
---
# Troubleshooting
| Symptom | Fix |
|---|---|
| `doctor` says no Chrome | `npx givemotion install` or set `CHROME_PATH` |
| TTS fails: model not found | run `scripts/install.sh` (downloads into `models/`) |
| No OCR boxes | install tesseract; analysis continues without text |
| Text cut off / check ✖ | shorten copy or lower font; run `npx givemotion check build/composition.html` |
| Slow render | `--quality draft`, fewer WebGL, `--workers 2` |
| Captions drift | long lines: split narration in shorter sentences |

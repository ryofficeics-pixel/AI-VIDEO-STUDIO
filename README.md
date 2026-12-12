# AI-VIDEO-STUDIO
Give it screenshots, images or an idea → get a directed, professionally animated MP4. Local, free, open-source; no API keys, no subscriptions.

```bash
./scripts/install.sh && node src/cli.js doctor
node src/cli.js serve                       # UI at http://127.0.0.1:4173
node src/cli.js make demos/a-app-presentation   # or: CLI end to end
```
Stack: [givemotion](https://www.npmjs.com/package/givemotion) (HTML→MP4, MIT) · Chromium · ffmpeg · Kokoro-82M TTS · numpy-synthesized music/SFX · Tesseract OCR. No GPU required. Honest limits: no generative video without a GPU; local compute still costs electricity ([docs/HARDWARE_REQUIREMENTS.md](docs/HARDWARE_REQUIREMENTS.md)).

Docs: [docs/Home.md](docs/Home.md) (Obsidian vault) · AI agents: [AGENTS.md](AGENTS.md).
Key idea: the **Creative Director** is a replaceable step that writes `storyboard.json`; Claude Code (vision) is the intended director, a heuristic director is the offline fallback. Real screenshots are never altered — animation happens *around* them.

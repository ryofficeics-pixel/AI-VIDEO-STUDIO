---
tags: [spec]
---
# Storyboard specification (`storyboard.json`, version 1)
```jsonc
{
 "version": 1, "title": "…", "format": "landscape|portrait|square",
 "direction": {
   "concept": "one sentence", "style": "midnight|paper|aurora|mono|sunset",
   "palette": {"bg":"#…","ink":"#…","accent":"#…","accent2":"#…","muted":"#…"},   // optional override
   "transitions": ["push-left","blur","zoom"],                                    // cycled
   "music": {"mood":"calm|uplift|tech|cinematic","bpm":92,"seed":7}, "voice":"af_heart","speed":1.0
 },
 "scenes": [ {"id":"s1","kind":"title|screenshot|product|statement|steps|diagram|stat|outro",
   "narration":"spoken text (also captions)", "minDuration":3, "variant":0, …kind fields } ]
}
```
Normalized boxes `[x,y,w,h]` are fractions of the **original image**. Kind fields → [[SCENE_SPECIFICATION]].
## Validation (`src/storyboard.js`)
Errors: unknown kind/style, missing image file, box outside 0..1, duplicate ids. Warnings: narration > 22 words, >2 highlights per hold, camera zoom > 2.6, `quote:true` label not found in OCR (fact check), text > 60 chars.
## Fact rule
`highlight.label`/`callout.text` with `"quote": true` must equal text visible in the screenshot (checked against OCR). Other labels are the director's *description* and must not assert features that the image does not show.

# Decisions
## 2027-01-02 — kb_blender_cli
| Decision | Reason | Cost |
|---|---|---|
| New folder `blender_cli/`, branch `feature/kb-blender-cli` | existing scenes/models untouched | second character pipeline |
| MPFB2 mandatory, no mesh fallback | a primitive fallback would fail the quality bar silently | setup step needed |
| Rigify from MPFB `rigify.human_toes` metarig | fingers, face bones, IK/FK, limb twist included | ~1000 bones per character |
| Height applied to mesh and metarig before generation | transforms stay 1,1,1 | — |
| Spec visemes mixed from MPFB visemes + ARKit face units | exact names: A I U E O Blink_L ... Fearful | weights are hand-picked, not tuned against audio |
| Clothes = offset shells of the body; coat tails/apron draped | share skin weights; no new assets; deterministic | looks smooth/simple: no seams, collars, folds |
| Shoes = convex hull of the foot | no toes visible | plain shape |
| Covered body faces deleted | no poke-through | clothes cannot be removed in the built file |
| `out/` not committed | repo rule: no large binaries | build locally |
| `kb_actor.py` added, `actor.py` unchanged | old characters keep working | two actor classes |
## Not decided
- Canon likeness: these characters do **not** replace the approved models in `series/kantong-bukti/characters`.

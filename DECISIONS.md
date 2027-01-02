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
## 2027-01-02 — Bram uses the approved model (option A, owner)
- Approved mesh, UVs, textures and body weights kept; Rigify human metarig (face bones removed) fitted to its joints.
- Data stored as `.npz`: the approved `.blend` is from Blender 5.x and 4.2 cannot open it.
- GLB gets a baked atlas; `.blend` keeps the four approved UVs.
- Export/render after build run in a separate Blender process (same process segfaulted on exit).

## 2027-01-02 — Dimas and Sari use their repo models
- Same path as Bram (glasses exported as mesh). Sari: hand is welded to the apron in the source mesh; the extreme-pose gate fails and is left failing.

## Not decided
- Canon likeness: the six MPFB characters do **not** replace the approved models in `series/kantong-bukti/characters`.

# Male 3D Student Character Assets (`public/assets/characters/male/`)

## Expected Drop-In GLB Assets

Place valid binary glTF 2.0 (`.glb`) files generated from `references/turnaround.png` and `references/additional-views.png` into `models/`:

- `models/student-male-rigged.glb` — Primary rigged humanoid GLB (1.55m height, PBR 2K textures, skeleton + skinning)
- `models/student-male.glb` — Static textured GLB fallback (used if rigged GLB is not present yet)
- `models/student-male-walk.glb` — Skeletal Walk animation clip GLB
- `models/student-male-run.glb` — Skeletal Run animation clip GLB

Optional additional skeletal animation clip GLBs in `animations/` (auto-detected by `CharacterLoader`):
- `animations/idle.glb`, `animations/wave.glb`, `animations/jump.glb`, `animations/think.glb`,
  `animations/talk.glb`, `animations/interact.glb`, `animations/celebrate.glb`,
  `animations/point.glb`, `animations/sit.glb`, `animations/read.glb`, `animations/look-around.glb`

## Generating GLB Files via Meshy API v2

From the project root:
```bash
python -m pip install requests pillow
export MESHY_API_KEY="YOUR_MESHY_API_KEY"
python scripts/character/create_character.py
```

After files are generated, reload `/character-test` or `/student/character` — the Three.js `CharacterViewer` will automatically detect and render the real 3D GLB model.

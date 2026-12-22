# LogLens build kit

1. Create an empty repo and copy this folder into it.
2. Save your reference poster as `reference/loglens-reference.png`.
3. Give your coding agent the text in `MASTER_PROMPT.md`.
4. Build one phase at a time (`docs/TASKS.md`) and review each before the next.
5. Make the art assets in `docs/ASSETS.md` in parallel. The site runs on fallbacks until they exist.

| File | What it controls |
|---|---|
| CLAUDE.md | Standing rules for the agent (rename to AGENTS.md if your tool uses that) |
| docs/PRD.md | Audience, UX flow, sections, copy |
| docs/DESIGN_SYSTEM.md | Colour, type, glass, components |
| docs/MOTION.md | Scroll storyboard |
| docs/ASSETS.md | Renders, frames, Rive files |
| docs/PIPELINE.md | AWS backend |
| docs/TASKS.md | Build phases and checks |

What an agent cannot do for you: author `.riv` files or render photoreal liquid and 3D lettering.
Those come from the Rive editor and Blender (or an image/video tool), and they decide how close you get to the reference.

# ASCII / Still Water

Design experiment, not a production replacement until reviewed.

Visual references researched from [ascii-magic-art](https://github.com/kailashsr38/ascii-magic-art): [Lit Sphere](https://github.com/kailashsr38/ascii-magic-art/blob/main/pieces/lit-sphere.js), [Moonlit Sea](https://github.com/kailashsr38/ascii-magic-art/blob/main/pieces/moonlit-sea.js), [Wave Divider](https://github.com/kailashsr38/ascii-magic-art/blob/main/pieces/wave-divider.js). Their lighting, tidal reflection and sine-wave motifs inspired original procedural renderers; no upstream code, assets, CDN or npm dependency was copied into this branch.

- Home: quiet two-column editorial layout, original glyph moon and sea composition.
- AI desk: real model lifecycle state, low-amplitude idle motion, stronger surface waves and orbiting glyphs on inference.
- All routes share a restrained ink and paper palette, monospace typography, dashed rules, native hit targets and keyboard focus.
- Cursor: soft local halo, limited trailing glyphs and a brief click burst. Touch has press feedback; reduced-motion disables animated cursor and freezes artwork.
- Existing routes, local AI, game rules, language/theme switching, article content and downloadable CVs remain. PDF documents are intentionally not converted into ASCII.

Review desktop and mobile layouts, all routes, keyboard navigation, reduced motion, and WebGPU initialization/generation before merging. The existing PR workflow checks TypeScript, build, and game invariants.

## Interaction priority
Visual confirmation and satisfaction are the primary design goals: immediate hover response, brief press feedback, keyboard focus, state confirmation, subtle motion, and optional discoverable toys. Both artworks are interactive: tap/click the canvas or use PULSE, HOLD and RESUME. The homepage waves react to the pulse; the AI core responds with a surface wave. In the AI core, actual accepted WebLLM streamed text deltas (not fabricated tokens, and not deterministic fallback messages) supply the changing surface characters and incoming particles. The counter measures stream fragments, not tokenizer IDs, and is reset on each generation. The effect handles CJK glyphs and keeps only a bounded recent history. Existing reduced-motion behavior remains.

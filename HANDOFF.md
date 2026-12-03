# Handoff: eric.exe

Personal portfolio of Eric Tung (software engineer and registered nurse).
It is a static site. The local AI runs in the visitor's browser. There is no backend.

## Run it

```bash
npm ci
npm run dev      # http://localhost:5173/
npm run build    # tsc + vite build -> dist/
```

`predev` and `prebuild` run `scripts/sync-fonts.mjs` and `scripts/sync-resume.mjs`.
The font script downloads pinned Geist files and checks their Git blob hashes.
The resume script rewrites `src/resume.generated.ts` from the CV PDF.
That file can show as modified after a build. Commit it only when the CV changed.

## Stack

React 18, TypeScript, Vite 6, Tailwind 3 (build only), `@mlc-ai/web-llm`.
Routes use the URL hash: `#/portfolio`, `#/chat`, `#/weekly`, `#/writing/<slug>`.

## Design intent

`docs/ascii-design.md` is the source of truth. Read it before you change the look.
Short version:

- Warm paper, charcoal ink, desaturated green. A dark variant exists.
- Geist Mono for structure and controls. Geist Sans for long reading.
- One moving signature: the ray-cast ASCII eight ball.
- No decoration that does not show real state. No fake agent activity.
- Reduced-motion users get the full page at once.

## Where things are

| Path | What it holds |
|---|---|
| `src/App.tsx` | Routing, header, home, writing list, Local AI page |
| `src/terminal-portfolio.css` | Active theme. Later rules override earlier ones. |
| `src/eight-ball.tsx`, `src/ball-behavior.ts` | The eight ball and its rules |
| `src/components/ChatPanel.tsx`, `src/chat-*.ts`, `src/llm.worker.ts` | Local AI |
| `src/data/knowledge.json`, `src/localization.ts` | Profile facts and zh translations |
| `content/posts/` and `content/posts/zh/` | Articles. Each English post has a zh file. |
| `public/admin/` | Content editor config |
| `scripts/test-*.mjs` | Node checks. CI runs them. |

`.agents/` and `.taste-skill/` are tooling output and agent skills.
They are not part of the site build.

## Hidden layer

Small details that appear only when a visitor does something ordinary.
The full list, with triggers and data sources, is in
`docs/superpowers/specs/2026-12-04-hidden-layer-design.md`.
Code: `src/hidden-layer.tsx` (components and listeners), `src/hidden-helpers.ts` (pure, tested),
`src/hidden-layer.css`. Test: `scripts/test-hidden-helpers.mjs`.

## Known gaps

- Local AI quality and GPU memory need real-device tests. The docs say so too.
- The main bundle is over 500 kB. The model worker chunk is about 6 MB.
  It loads only when a visitor opens Local AI.
- About 250 kB of source is not reachable from `src/main.tsx`: the old game and scene shells
  (`department`, `retro`, `scene`, `case-*`, `archive`, `ascii-*`) and several old CSS files.
  CI still tests `case-engine`. Decide whether to delete them.
- `src/*.tsx` files use very long lines. Review diffs with a wrap-aware tool.

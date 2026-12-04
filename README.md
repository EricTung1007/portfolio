# eric.exe / portfolio

Eric Tung's personal portfolio: software engineering, nursing, research, and local-first AI. The public website is a static React application with a terminal-inspired interface, bilingual content, and a collection of deliberately discoverable interactions. Its eight ball is one enlarged persistent ASCII-rendered object at the exact horizontal and vertical viewport center shared by every route. The homepage's empty window follows the identity and precedes the work; only its overlap with the stationary ball illuminates and activates it. Elsewhere the ball remains visible as a masked background (43% minimum opacity, shared with the cursor trail; hidden terminal history does not mask it). The stable displayed canvas composites foreground cuts and sparse aligned cursor-trail cell overwrites synchronously, preserving the complete private frame for scene handoffs. AI idle rotation mirrors the scroll axis by 30 degrees; real generation turns the existing sphere toward its upright status window, and disassembly separates the live source canvas without changing its facing. The interactive portrait toggles its reversible identity state on a single click/tap (or native keyboard activation), between Eric Tung and his localized real name (Che-Hao,Tung / 董哲豪), with three borderless native-ratio images. The separate automatic afterimage uses its original image and lasts 60 ms; manual portrait selection uses a separate asset.

**Site:** https://erictung1007.github.io/portfolio/  
**Start here:** [HANDOFF.md](HANDOFF.md) for the implementation and current engineering state. [FEATURES.md](FEATURES.md) is the maintained feature register (contains spoilers).

## Develop locally

Requirements: Node.js 22, npm, Git, and Poppler (`pdftotext`, `pdfinfo`). Install Poppler with `brew install poppler` on macOS or `sudo apt-get install poppler-utils` on Ubuntu. On Windows use WSL or add Poppler binaries to PATH. A first build may download pinned fonts and npm packages.

```sh
npm ci
npm run dev
npm run build
npm run preview
```

Vite prints the local development URL. The output is `dist/` and uses relative asset URLs. `npm run build:archive` additionally builds historical Git revisions and requires access to their Git objects and dependencies. The normal build generates public-profile provenance and an archive manifest; missing historical builds are represented honestly, not replaced with fabricated screenshots. The CI build job builds the historical pages once and shares its artifact with the browser jobs. Do not manually edit `src/resume.generated.ts`: `scripts/sync-resume.mjs` extracts `public/CV.pdf`.

## User-facing application

| Route | Purpose |
|---|---|
| `#/portfolio` | Work, profile, experience, research, education and CV |
| `#/chat` | Evidence-grounded profile questions and opt-in WebGPU local inference |
| `#/weekly` | Bilingual weekly publications with full-text search |
| `#/writing/<slug>` | Article reader with code/table controls and reading memory |

The footer is a small read-only virtual shell, not a real OS shell. Local AI uses the same mounted input, caret, width and footer dock; its shared chronological command/reply transcript follows both sessions and preserves AI and shell drafts separately. AI entry focuses that input and presents immediate profile-query examples, optional model loading, and a separate interactive ball window. Try `help`, `pwd`, `ls`, `cd projects`, `ls`, or `cat profile.en`. Arrow Up/Down recall commands; Tab completes; Ctrl+R searches backwards. `ls .eggs` shows the discovery index without revealing locked entries. Gravity and games are optional experiences; the ordinary CV and navigation never require discovering them.

## Architecture

| Area | Entry points |
|---|---|
| Application/routing | `src/main.tsx`, `src/App.tsx` |
| Active theme and responsive layout | `src/terminal-portfolio.css`, `src/hidden-layer.css`, `src/secret-scenes.css` |
| Source of public facts | `src/data/knowledge.json`, `src/localization.ts`, `public/CV.pdf` |
| Publications | `content/posts/`, `content/posts/zh/`, `src/posts.ts`, `src/markdown.ts` |
| Oracle and transitions | `src/eight-ball.tsx`, `src/ball-state.ts`, `src/ball-behavior.ts`, `src/ascii-snapshot.ts` |
| Gravity and repair | `src/gravity-world.ts`, `src/gravity-physics.ts`, `src/gravity-repair.ts`, `src/orbit-transition.ts` |
| Billiards and disassembly | `src/billiards*.ts*`, `src/oracle-split.tsx`, `src/secret-scenes.tsx` |
| Shell and visitor state | `src/hidden-terminal.tsx`, `src/virtual-shell.ts`, `src/easter-eggs.ts`, `src/visitor-memory.ts` |
| Local AI | `src/components/ChatPanel.tsx`, `src/hooks.tsx`, `src/chat-engine.ts`, `src/llm.worker.ts` |

The site does not have an application backend. Model weights are downloaded only with opt-in; browser/runtime capabilities vary. Visitor memory, billiards state and preferences use local browser storage. Shell command recall is tab-session storage. No new tracking or external permission is needed for the portfolio; motion sensing is explicitly consented to by the browser. Historical iframes and external links have their own boundaries.

## CI/CD

Two workflows: `.github/workflows/ci.yml` checks PRs (and manual runs), and `.github/workflows/deploy.yml` publishes main to GitHub Pages. Documentation-only PRs run CI planning checks but skip the site build. Article-only PRs build and run browser smoke; other changes run the complete suite. The single CI build includes all historical snapshots and shares `dist/` with both browser jobs; those install only Playwright and browser dependencies. The `Required checks` job verifies that every expected job passed. Superseded runs of the same PR are cancelled. Deployment regenerates both CVs, audits their facts, builds independently on Node 22, and publishes on main pushes or manual runs. Daily scheduled runs compare the live publication stamp with the current commit and eligible `publish_on` dates; an unavailable stamp triggers deployment rather than skipping. For branch protection require the CI job `Required checks` (remove obsolete workflow requirements after migration).

## Verification

`npm run build` type-checks, bundles, executes pure hidden-world checks and generates provenance. To run the browser suites exactly as CI does:

```sh
npm install --no-save --package-lock=false playwright@1.56.1
npx playwright install chromium webkit --with-deps
mkdir -p /tmp/site/portfolio
cp -a dist/. /tmp/site/portfolio/
python3 -m http.server 4173 --bind 127.0.0.1 --directory /tmp/site
# in another terminal:
node scripts/test-browser.mjs
node scripts/test-persistent-ball.mjs
node scripts/test-gravity-repair.mjs
node scripts/test-gravity-portrait.mjs
node scripts/test-gravity-permission.mjs
node scripts/test-billiards-responsive.mjs
node scripts/test-terminal-transmission.mjs
node scripts/test-build-agents.mjs
node scripts/test-hidden-polish.mjs
node scripts/test-gravity-zoom.mjs
```

Use `PORTFOLIO_ARCHIVE_REQUIRED=1 npm run build:archive` before the full smoke test if historical builds are not available. Run `node --test scripts/test-ci-planning.mjs` for the scope and scheduled-release checks. For exact workflow steps see `.github/workflows/`. Screenshots are saved to `artifacts/ui/`. Browser emulation is not a physical iPhone sensor or GPU test. See [HANDOFF.md](HANDOFF.md) for verification evidence and remaining risks.

## Contribute

Read the active design principles in `HANDOFF.md`, preserve ordinary portfolio navigation, and treat transitions as continuity of real objects and states. Prefer small changes with tests over a new framework. Preserve the ASCII character surface, the single real terminal caret, and the original document geometry. Update `FEATURES.md` and `HANDOFF.md` when you change a feature. Old design specs and unmounted experiments are historical references, not the current requirements.

Billiards uses the same quaternion path in both directions: the captured ball rotates to an upright front-facing eight before joining the table, and returns to its saved orientation on exit. Ordinary route changes retract and assemble real terminal blocks in layout order, without page opacity fades or duplicate snapshots. The shared ball and terminal input stay mounted.

Zero gravity retains the original command input without an opaque footer slab and fits the ball and orbital ring to the current visual viewport, including phone keyboard-height changes.

The AI sphere idles on a right-tilted axis, smoothly aligns its window for real loading/generation, then resumes rotation from that pose. Token flow uses fixed projected cells on the ordinary shell and is occluded by the intact front eight and rear window; the final drain continues as the ball resumes its motor.

Gravity folds the live footer to a compact command row while preserving history and document space. The cursor trail uses an ordered sparse lattice. Billiards aligns the upright eight during the initial camera zoom, not after it.

Maintainers: [TRANSITIONS.md](TRANSITIONS.md) records the transition contract, finite state families, directed coverage, source audit and evidence boundaries. Run `node scripts/test-transition-matrix.mjs` against the built preview for the route/scene transition matrix (see HANDOFF for current verification status).

The oracle, scroll and AI motors and pool camera share quaternion geometry and the same sampled shell/window material. Normal navigation and physical scene chrome share the real block retraction/reveal primitive. Builder roles: eric (identity and recent writing), engineering/工程 (software projects), nursing/護理 (clinical/career records), academia/學術 (research, publications and education; stable internal ID: research). Typing agents track their insertion directly during scrolling; the terminal uses a natural-width prompt with one character space before the live input.

The eric.exe brand returns to the home route at scroll zero. Billiards borrows and returns the actual gravity ball without repairing the suspended world; the original gravity mode and world resume on close. Hidden terminal history has neither a pointer hitbox nor a reserved physics obstacle. Four shared cursor identities (eric, engineering, nursing, academia) build and repair; repair cursors follow their actual offscreen work.

The live gravity command row and AI composer share one visual-viewport bottom anchor; mobile keyboard resize and pan move the existing row without resetting the simulation.

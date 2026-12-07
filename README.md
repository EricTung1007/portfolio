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

## Terminal command reference

Use the footer prompt `eric@local:~# eric.exe / portfolio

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

. Type a command and press Enter (or tap `[enter]`). This is a read-only virtual filesystem for the portfolio, not a system shell. In Local AI (`eric@ai >`), prefix a command with a literal dollar sign and space, e.g. `$ help`, to explicitly request shell execution instead of a profile answer. Some distinctive commands are also recognized without the prefix. AI commands are unavailable while the model is loading or generating. AI command execution uses its own default home directory; persistent working-directory navigation and shell completion belong to the local prompt.

### General commands

| Command | Description |
|---|---|
| `help`, `man portfolio` | Show the built-in command help |
| `whoami` | Display the public profile identity and tagline |
| `pwd` | Print the current virtual directory |
| `cd [directory]` | Change directory; no argument returns home. Use `cd ..`, `cd ~` or an absolute virtual path |
| `ls [directory]` | List virtual files and directories |
| `ls -a [directory]` | Include hidden files |
| `tree`, `tree .` | Show the current directory's entries in tree form |
| `cat <file>` | Read a public virtual file or record |
| `grep [-i] [-F] [-n] <pattern> <file>` | Find lines containing a literal, case-insensitive pattern; `-n` adds line numbers |
| `wc -l <file>` | Count lines in a virtual file |
| `diff <file1> <file2>` | Compare two virtual files line by line |
| `checksum <file>` | Compute the FNV-1a checksum of a public virtual file; not a cryptographic hash |
| `find . -name '.*'` | List hidden entries at the virtual root (double quotes also accepted) |
| `date` | Display the current local date and time |
| `uptime` | Display elapsed page-session time |
| `uname` | Display the browser/platform-derived device filename |
| `clear` | Clear the current session's displayed command output (AI messages when explicitly used in AI) |
| `exit` | Clear local command output, return the local shell to home and dismiss focus; in AI, dismiss the submitted command without clearing the conversation |

### Virtual files

| Command | Content |
|---|---|
| `cat profile.en` / `cat profile.zh` | English / Traditional Chinese public profile JSON |
| `cat projects` | Project summary |
| `cat experience` | Experience summary |
| `cat research` | Publications and education summary |
| `cat weekly` | Weekly publication index |
| `cat CV.pdf` | Open the CV for the current interface language |
| `cd projects`, `cd experience`, `cd research`, `cd weekly` | Browse individual records using `ls` and `cat <filename>` |
| `diff profile.en profile.zh` | Compare the two public profile records |

Pipelines support up to eight stages using the implemented subset of `cat`, `ls`, `grep`, `wc -l`, and `diff`. Example:

```sh
cat experience | grep AI | wc -l
grep -n "software" profile.en
```

### Gravity

| Command | Effect |
|---|---|
| `gravity enabled`, `gravity on` | Earth gravity |
| `gravity moon` | Lunar gravity |
| `gravity zero`, `gravity space` | Zero gravity / orbital mode |
| `gravity australia`, `gravity aus`, `gravity reverse`, `reverse gravity` | Reverse gravity (AUS) |
| `gravity reset`, `gravity off` | Repair and restore the page |
| `cat .gravity` | Display the in-site gravity command guide |

The compact terminal remains available in gravity mode. Switch modes with the command or the gravity selector. On mobile the prompt follows the keyboard. Billiards borrows the ball from the active gravity world and returns it to that world on exit.

<details>
<summary>Games, hidden commands and visitor memory (spoilers)</summary>

| Command | Effect |
|---|---|
| `billiards`, `billiards --8ball`, `pool` | Open the ASCII eight-ball game |
| `disassemble`, `disassemble 8ball` | Open the ball. The die inside is the oracle: roll it for a real reading |
| `fortune` | Read an oracle answer |
| `instrument` | Open the oracle instrument |
| `sbar` | Open the SBAR (Situation, Background, Assessment, Recommendation) panel |
| `moon` | Display the current lunar phase and illumination |
| `cat .answer`, `0x2a` | Discover the hidden answer |
| `42`, `42 --replay` | Play the Deep Thought and Earth narrative; Escape restores the oracle |
| `pong` | ASCII Pong, computer or two players |
| `pendulum` | Drag the suspended oracle; change gravity and length; inspect energy |
| `minerva` | Explore a simulated local research mainframe, inspired by The Thinker |
| `ouroboros` | Explore a simulated autonomous experiment loop with candidate inspection |
| `cat .plan` | Read the design principles |
| `cat .sig` | Display the public profile checksum and record counts |
| `cat .dream` | Link to the hidden dream page |
| `cat .history`, `time travel` | Link to the historical portfolio archive |
| `cat .morse`, `morse` | Start the Morse transmission |
| `sudo` | Return a playful response; grants no privileges |
| `git blame` | Inspect public record provenance |
| `git diff --since-last-visit` | Compare with the previous recorded revision, when available |
| `cat .visit` | Display locally recorded visitor information |
| `ls .eggs`, `ls -a .eggs`, `tree .eggs` | List discoveries without revealing locked entries |
| `cd .eggs` | Browse the discovery directory |
| `cat .eggs/<ID-or-name>` | Read a discovery; undiscovered entries require confirmation |
| `cat .eggs/<ID-or-name> --spoiler` | Explicitly reveal the selected discovery |
| `forget` | Explain what local visitor data can be cleared |
| `forget --confirm` | Clear local visit, reading, oracle and discovery records; preserves pool saves, shell recall and language/theme preferences |

</details>

### Keyboard shortcuts

| Shortcut | Behavior |
|---|---|
| Enter | Submit the current command |
| Up / Down | Recall commands or AI prompts, depending on the active session |
| Tab | Complete a local command or virtual path when matches exist |
| Ctrl+R | Search local command history backwards |
| Ctrl+L | Clear local command output |
| Ctrl+C | Cancel the local input line when no text is selected |
| Escape | Dismiss terminal focus, restore gravity, or close the active scene, depending on context |

The reference follows the implemented handlers in [virtual-shell.ts](src/virtual-shell.ts), [easter-eggs.ts](src/easter-eggs.ts), [hidden-terminal.tsx](src/hidden-terminal.tsx), and [ChatPanel.tsx](src/components/ChatPanel.tsx). It documents supported syntax rather than promising full POSIX shell compatibility.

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

The four builder cursors are application-owned. They start in a compact upper-right dock, depart for visible work, and return to their assigned berths when waiting or finished. The same nodes remain available across normal routes even when no construction tasks are registered. Gravity and secret scenes keep their existing exclusive visual ownership; reduced motion suppresses decorative cursors.

Ordinary navigation uses the existing four builders to carry actual foreground blocks outside the viewport and bring the new route in. AI uses Eric and engineering; writing uses Eric, academia and engineering; home follows its four content owners. The shared ball stays at its current pose, and the same prompt/header survive. Model inference still loads only on request.

Research galleries: `minerva` / `ouroboros` open the full art; `minerva --documents` / `ouroboros --documents` (also `-d` or `-documents`) open art alongside the live published topic index. Toggle the document panel without restarting the scene. Pause, focus on the centerpiece, or open inspect controls for speed/zoom/front view. On phones the documents are below the art; on larger screens they sit alongside it.

The footer shows the deployed build's short Git commit after the copyright, linked to its GitHub revision. Clicking the copyright still opens build diagnostics; a local build without Git metadata displays `dev` without a link.

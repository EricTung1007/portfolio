# Feature register (spoilers)

Updated 2026-12-07. This is a maintainer-facing inventory, not the public easter-egg menu. Active code and `src/visitor-memory.ts` are authoritative. Keep the IDs stable. `Implemented` means code is present; it does not mean current-head CI or manual hardware verification has passed. For evidence and current blockers read [HANDOFF.md](HANDOFF.md). Add a row or update the relevant row when a feature changes.

## Core experience

| ID | Feature / behavior | Main source | Verification / open boundary |
|---|---|---|---|
| C01 | Work homepage, identity, current role, projects, experience, publications, education, CV | App, data, localization | browser smoke, public CV audit |
| C02 | English/Traditional Chinese, light/dark, platform filename, favicon. A language switch runs every changed visible word through random characters of the new script (same length, case and glyph width), resolving left to right in a top-down wave (about 0.75 s); words that are the same in both languages stay still; a second switch settles the first; reduced motion switches at once | App, hidden-layer, platform-filename, language-scramble | localization + browser smoke; test-language-scramble (unit), test-language-anchor (browser). Not verified: WebKit, a physical phone |
| C03 | Eric/engineering/nursing/academia builders; one persistent cursor per agent, sequential visible task queue, continuous viewport-relative steering and typing while scrolling, visible-backlog and velocity-based catch-up up to 20x, collision-aware corner parking, pause/resume, departure only after all assigned work | build-text, build-agents | build-agents and hidden-polish; visual pacing review |
| C04 | Aligned portrait, repeatable 60 ms afterimage after real ball use, single-click/tap or keyboard distinct selected portrait and borderless native-ratio images and reversible Eric Tung / localized real name rewrite | profile-identity, portrait-memory | hidden-polish Chromium/WebKit |
| C05 | Identity negation in English and Chinese (`這不是工程師`), full phrase scramble including article, fixed phrase origin. Portrait click rewrites the subtitle with the name (erase, pause, write; same end; interruptible from the text on screen) | role-scramble, rewrite-text, profile-identity | pure checks + hidden-polish |
| C06 | Real ray-cast ASCII eight ball, drag, keyboard, inertia, resize, oracle and A/B roll; the ASCII spin rail under the ball teaches the drag until the first real turn (stored locally, cleared by `forget`), then rests as a quiet instrument that scrolls and leans with the ball's real rotation | eight-ball, ball-behavior, ball-state, spin-cue | ball behavior + spin rail unit test + smoke; shared state across 2D/3D remains bounded |
| C23 | Enlarged exact-center fixed viewport eight ball (43% background, right-tilted idle motor, upright generation window, protected-shell token flow), empty window below identity controls illumination and interaction, AI transcript depth, tilted scroll rotation at a constant rate whose starting angle puts the upright eight in the middle of the interactive window on every screen size, foreground protection clipped to real visible text, matching trail opacity, double-click/tap face alignment and cross-route continuity | persistent-ball, ball-scroll, eight-ball | pure quaternion checks, persistent-ball Chromium/WebKit, test-upright-scroll (11 viewports); visual review pending |
| C07 | Sparse global cursor trace on the ball lattice, single-cell overwrite, fall under gravity, fade and protection of readable content | cursor-trace, trace-field, trace-motion, trace-protection | unit + gravity zoom; inspect orbit/scene overlap |
| C22 | Shared physical footer input and dock, chronological command/reply history across routes, authored `eric@local` transmissions and `eric@ai` conversation, live model stream vs verified records | terminal-notices, terminal-transmission, hidden-terminal, ChatPanel | pure timing + terminal-transmission browsers; real GPU pending |
| C08 | Single-line footer shell, one real caret, selection, draft, arrows, Tab, repeated Ctrl+R, IME, clear/exit | hidden-terminal, shell-history | hidden-polish, repair tests |
| C09 | Read-only VFS: cwd, ls, tree, cat, grep, wc, diff, checksum, suggestions | virtual-shell, shell-paths | pure shell checks |
| C10 | Earth, Moon, Space/Zero, Australia/AUS/Reverse, fixed viewport/document height and live footer | gravity-world, gravity-mode, gravity-physics | repair, portrait, zoom, gravity tests |
| C11 | Motion permission on initial user gesture, tilt, retry/denial, orientation mapping | gravity-sensor, gravity-world | permission emulation; physical phone pending |
| C12 | Repair by eric, engineering, nursing and academia; exact placement and off-screen cues | gravity-repair, gravity-world | pure plan, repair browsers |
| C13 | Space ball moves from actual source, ring grows/retracts, same pose and reading | orbit-transition, ball-state, gravity-world | pure interpolation + zoom browsers; visual review |
| C14 | ASCII 8-ball billiards (bidirectional 3D alignment to upright 8): CPU/local 2P, rules, pocket call, foul reason, aim, touch, nudge, save | billiards-engine, billiards-camera, billiards | unit + responsive + smoke; approximate 2D physics |
| C15 | Reversible ASCII zoom, character-surface morph, interruption/exit | billiards-transition, ascii-snapshot, secret-scenes | zoom tests; perceptual continuity manual; gravity-to-billiards handoff |
| C16 | D20 exploded oracle, original live canvas cut at its current facing and center, reversible close. The die is the mechanism: it opens turned to the answer the ball last gave (`currentReading`), `[roll]` / Space / Enter tumbles it (decaying angular velocity, a flick only turns it) and lands on the face of a real `nextReading` draw, which is recorded so the shell `fortune` reads the same one. The landed answer is written on the face; rolled faces stay lit; stepping or clicking a face is inspection, not a reading. Readings that are not on the die (42, a seasonal greeting) land on no face: the die dims and the answer appears in the gap (42 offers `0x2A ↗` and counts as the answer discovery). Reduced motion lands at once | oracle-split, secret-scenes, season-state | test-discovery-meaning (desktop and phone, forced draws); visual review of tumble pacing |
| C17 | Weekly full-text search, highlight/snippet, keyboard selection and route return | App, posts | smoke |
| C18 | Article Markdown, responsive tables, line-numbered code/copy/expand, sources, resume | article-body, markdown, hidden-layer | smoke + markdown; semantic anchors not implemented |
| C19 | Local AI autofocus, initial guide and optional model controls, profile records and WebGPU LFM3, cache/capability, worker fallback, real stream glyphs, cancel/unload | ChatPanel, hooks, chat-engine, llm.worker | pure/filter/context and profile smoke; actual GPU pending |
| C20 | Build metadata/provenance and executable historical snapshots | build-history, secret-scenes, secret-worlds | build + smoke; loaded-frame handoff visual review |
| C21 | Recovery, reduced motion, focus ownership, interrupted route assembly, scene ownership and cleanup | App, route-assembly, secret-scenes, gravity-world | [transition contract and matrix](TRANSITIONS.md), smoke/repair/zoom; real devices pending |
| C24 | Manual pages: `man`, `man portfolio` index, 31 bilingual pages for the shell, its keys and every Tab-completed command; hidden files and secret commands have no page; on the AI page `man` runs only when the page exists; long output keeps the log open longer | man-pages, easter-eggs, virtual-shell, hidden-terminal | pure checks in test-easter-eggs; browser spot check desktop and phone |
| C25 | RSS 2.0 feeds `feed.xml` (English) and `feed.zh.xml`, generated at build from the same Markdown and release rules (`isReleased`) as the Weekly page; `<link rel=alternate>` in index.html; `rss` shell command | vite-feed, post-parse, easter-eggs | test-feed (release rules, escaping, translation fallback); build output parsed as XML |
| C26 | Tab identity and safe-dial haptics. The favicon is the live ball (same material and pose as the page, theme palette, load ring while the local model loads, answer window while the tab is hidden). The tab title is written like a terminal line (backspace to the shared prefix, type the rest, underline caret) when visible; hidden tabs and reduced motion set it at once. Scroll, drag, coast and arrow keys turn one dial: click every 60 px of scroll, mark every 300, zero every 1800, a stop at the page ends. `navigator.vibrate` plays it on Android; every device sees the rail needle click. `haptics [on\|off]`, `man haptics` | dynamic-favicon, tab-title, haptics, eight-ball, persistent-ball, hidden-layer | test-haptics (unit), test-tab-identity (Chromium). Not verified on a physical phone. iOS Safari and desktop browsers have no web haptics |
| C27 | Seasonal greetings on the visitor's local date: Christmas Eve and Day, New Year (1/1), Lunar New Year (eve and days 1-5, from a 2000-2100 date table), Pi Day (3/14). Each is an authored `eric@local` message in the footer log, the first oracle reading of the visit (outside the 20-face die), a seasonal cursor trail (`* + .`, year digits, `8 * .`, `3 1 4`) and one `CALENDAR` boot line. Added: October 7 (`birthday`, "Today is my birthday", reading "It's my birthday", trail `i ^ .`). Preview on any day: `?season=<name>` or the secret shell command `season <name>` / `season off`; a preview is never saved and finds no discovery | seasons, season-state, terminal-notices, terminal-transmission, ball-behavior, eight-ball, cursor-trace, boot-screen, easter-eggs | test-seasons (every day of 2026-2027, all years 2000-2100, table vs published dates, previews, notices, reading, glyphs, shell); browser spot check desktop; phone and real calendar days pending |
| C28 | Terminal inside scenes: billiards, disassemble and 42 leave the footer terminal live (same input, draft and history), raised above the scene, which reserves its height and folds the footer to its prompt. Text commands answer in the floating log; page commands wait for the scene's own exit; Escape in the terminal closes the log first, `:` focuses it, Tab loops scene and terminal; on the AI page the prompt is the local shell while a scene is open | secret-scenes, hidden-terminal, hidden-layer, App, secret-scenes.css | test-scene-terminal (desktop and phone, Chromium); WebKit and real phones pending |

| C29 | The ball opens on the page's topic: Ouroboros articles show the serpent, Minerva's Den articles the Thinker, a novel (unpublished, previewed with `?topic=novel`) a quill. Same ball and shell pose (frozen while open), scroll turns the sculpture, a page turn, scene or gravity closes the ball first. A topic article opens with a cover window: the ball opens fully like the disassembly, pinned for a runway of scroll, then shuts; the weekly topic stage opens it fully too; `topic <name> [words]`, `minerva`, `ouroboros` set the search; `view the art` link on articles. Secret shell command `topic` | ball-topic, open-ball, topic-objects, eight-ball, secret-scenes | unit + desktop/phone Chromium + any-state matrix; WebKit, phone, feel unverified |

## Discovery index (35 registered entries)

| Egg | Name | Trigger / feature | Source and verification |
|---|---|---|---|
| 01 | answer | `cat .answer`, oracle or search `0x2a`; interactive byte lattice and real decimal/hex/bin/ASCII delta | hidden-terminal, ball-behavior; smoke/polish |
| 02 | plan | `cat .plan` | easter-eggs; unit |
| 03 | signature | `cat .sig`, FNV-1a of actual public profile | easter-eggs; unit |
| 04 | gravity | `gravity enabled`, moon, zero/space, reverse/australia/aus, reset/off | C10-C13 |
| 05 | dream | `cat .dream`; seven stars, each the real page or article it names (title, date, minutes). Walking a line draws it in ink from the star you left; all eight lines write the home-page sentence. Lines are kept in `eric_dream_v1` (cleared by `forget --confirm`) and return drawn at once | secret-worlds; test-browser, test-discovery-meaning |
| 06 | morse | `morse`, `cat .morse`; real HELLO timing, pause/background/stop/reduced | secret-worlds; polish |
| 07 | history | `time travel`, `cat .history`; real historical builds and revision scroll | C20 |
| 08 | portrait | real ball interaction then return; single-click/tap or Enter toggles covered portrait and rewrites identity | C04-C05 |
| 09 | handover | `sbar` / type sbar; structured handover dialog | hidden-layer; polish |
| 10 | instrument | `instrument` (sticky; Esc or the command again closes) / hold d over ball. Reads the real mounted ball wherever it is, also behind the text: θ, ω from the real quaternion, q, spin, the scroll dial in revolutions. A dashed ring marks the sphere and an arrow shows the direction its face is moving | hidden-layer/eight-ball; test-discovery-meaning |
| 11 | platform | triple-click brand / `uname`; browser-reported platform vs inferred suffix | hidden-layer/platform-filename; smoke |
| 12 | build | copyright toggle; real commit/build/resource timing | hidden-layer; smoke |
| 13 | moon | theme button inspection / `moon`; computed approximate phase | hidden-helpers; unit |
| 14 | night | 00:00-04:59 local clock; Eric's authored terminal message | terminal-notices/transmission; unit/browser |
| 15 | calendar | May 12 nurses day, Nov 21 Magritte message from Eric | terminal-notices/transmission; unit/browser |
| 16 | tab | switch tabs; temporary title, restore visible route title | hidden-layer; manual/browser |
| 17 | eof | article end; actual source checksum, copy and `checksum weekly/<slug>.md` | hidden-layer/virtual-shell; unit/smoke |
| 19 | sudo | `sudo` | easter-eggs; unit |
| 20 | billiards | `billiards`, `pool` | C14-C15 |
| 21 | disassemble | `disassemble` | C16 |
| 22 | blame | `git blame`; actual provenance, changed fields and source links | secret-scenes/build-history; smoke |
| 23 | return | revisit, `cat .visit`, `git diff --since-last-visit`; clear visitor memory | visitor-memory/secret-scenes; unit/polish |
| 24 | window | rapid desktop resize affects physical ball | eight-ball; ball behavior/smoke |
| 25 | roll | press 8 on home | eight-ball; smoke |
| 26 | keys | ? shortcut help | hidden-layer; smoke |
| 27 | shell | footer or : | C08-C09 |
| 28 | resume | return to partly read article | hidden-layer; browser/manual |
| 29 | not-found | nonexistent route, terminal-like error and suggestion | hidden-layer, hidden-helpers; smoke/unit |
| 31 | forty-two | `42`, `42 --replay`; narrated 3D ASCII scene: the oracle's bowls open on Deep Thought (turnable), close, then the closed ball turns into a turnable Earth; discovery on completion | forty-two, secret-scenes; test-forty-two.mjs |
| 30 | print | browser print -> A4 SBAR handover sheet | hidden-layer/print CSS; automated Chromium PDF check; printer/device pending |
| 32 | season | Visit on Dec 24-25, Jan 1, Lunar New Year (eve to day 5), Mar 14 or Oct 7; the greeting arrives in the log and as the first oracle reading. `season <name>` previews without a discovery | C27; seasons, season-state; unit |
| 33 | pong | `pong`; the oracle is the ball in a fixed-step court, paddles by drag or W/S/arrows, spin from paddle motion, CPU or two players | oracle-machines, oracle-machine-engine; verify-hidden-worlds, test-oracle-machines.mjs |
| 34 | pendulum | `pendulum`; the oracle hangs from a pivot, drag to hold it, signed gravity (inherits the gravity it came from), length slider, real kinetic/potential/total energy and angle traces | oracle-machines, oracle-machine-engine; verify-hidden-worlds, test-oracle-machines.mjs |
| 35 | minerva | `minerva`; dense projected ASCII mainframe, 12 bus rings, packets through seven stages with retries, a Thinker-inspired computer at the centre. A simulation, not inference | oracle-machines, oracle-machine-engine; verify-hidden-worlds |
| 36 | ouroboros | `ouroboros`; an articulated loop of candidate mutations with validation and holdout scores, commit or rollback, retained records. A toy simulation, not a research result | oracle-machines, oracle-machine-engine; verify-hidden-worlds |

ID 18 is not registered. Never silently renumber existing eggs or count historical unmounted experiments as active features. `ls .eggs`, `cat .eggs/<id>`, and `--spoiler` are themselves part of C09; reading spoilers does not mark discoveries as completed. Additional public context includes `/humans.txt`, email/time-zone overlap, actual CV links, resource-size disclosure and source-grounded profile responses. The function register must be updated with the implementation and verification status, not used as a marketing list.

Shared object implementation and remaining visual boundaries: [TRANSITIONS.md](TRANSITIONS.md). `ball-geometry.ts`, `ball-material.ts` and `route-assembly.ts` share pose, shell/window projection and real DOM reveal; builders share exact scroll-following insertion and the common prompt uses natural width.

Builder and gravity-repair display labels share `src/agent-labels.ts` (eric, engineering/工程, nursing/護理, academia/學術); internal research identity remains unchanged.

Builder lifecycle: the four persistent application-owned cursors depart from and return to fixed upper-right berths, including on task-free routes. No automatic departure/removal after finishing. Reduced motion and exclusive physical scenes retain their prior ownership rules.

Ordinary route transitions: the persistent builder team physically carries real visible blocks beyond the screen and back, with semantic assignments and the existing ball/input retained. The special-scene clipping path remains separate because its camera is the owner.

Pong, Pendulum, Minerva and Ouroboros are exclusive scenes like billiards. They keep the footer terminal live (C28), are in the transition matrix, and `pong`, `pendulum`, `minerva`, `ouroboros` from a shell prompt open them (on the AI page only after `$ `, so a question about Minerva stays a question).

E35/E36 refinement: art-first gallery, core isolation, speed/zoom/front inspection and `--documents` topic index (bilingual, released posts only); shared scene camera and local shell seam; browser visual acceptance pending.

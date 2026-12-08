# Transition contract and audit

Audit baseline: `2abf278`, 2026-12-04. This is a state-machine review of the active application, not the historical archive or unmounted experiments. See [FEATURES.md](FEATURES.md) for the 29 registered discoveries and [HANDOFF.md](HANDOFF.md) for implementation and evidence.

## Five acceptance dimensions

| Dimension | Observable requirement |
|---|---|
| Continuity | One physical ball and one command input; preserve pose, center, glyph lattice, drafts, histories, scroll anchor and object ownership. Transfer a complete matching frame. |
| Reactivity | Input takes effect on actual state; reverse or cancel from the current progress; latest navigation wins. No stale timer, async completion, keyboard or resize may revive a dismissed owner. |
| Detail | One glyph per cell; protect the eight/window and readable text; align light, masks, cursor, focus, touch and viewport bounds. No duplicate object, invisible obstruction or clipped controls. |
| Intention | Movement reflects a command, physical force, real model state, user gesture or actual loading. No fake waiting, gratuitous effects or undisclosed state changes. |
| Overall style | Terminal assembly, ASCII material, real physical motion, consistent type metrics and unobtrusive discovery. No generic whole-page opacity crossfade. |

## Finite state families

The following are equivalence classes of the implementation, not an enumeration of every possible quaternion or string. Numeric geometry, scroll, token sequence, simulation position, text, time, model output and article slug are parameters. Independent dimensions compose; illegal combinations are not new features.

* Routes: Home, Local AI, Weekly, article, .answer, .dream, .history, missing article, missing route. Nine classes, 72 directed non-self edges; same-route aliases and article-to-article changes use the same route contract.
* Exclusive physical ownership: Normal, Earth, Moon, Zero, Reverse, Billiards, Disassemble. The Normal + four gravity states have 20 directed non-self edges. Billiards and Disassemble have entering/active/closing phases; gravity has loading/active/repairing and zero has ring entering/settled/leaving phases.
* AI: not initialized, downloading, ready, generating, error; stopping and unloading are asynchronous operations. Stream drain is a visual substate, not a separate model execution.
* Oracle: background/interactive, manual drag/inertia, face alignment, answer dwell/reveal, roll, pause, idle motor, generation alignment, upright status, drain/resume. These are ownership rules over a continuous quaternion, not independent balls.
* Terminal: local/AI/compact gravity, editable/submitting/busy, draft/recall/selection/IME, hidden/visible/frozen history, notice queued/sending/sent.
* Other interaction families: agent task movement/typing/waiting/parking/done; normal/automatic-glimpse/selected portrait and name rewrite; theme/language; overlay/help/SBAR/instrument; history loading/ready/error; search/no results; dream selection; binary answer; Morse play/pause/stop; article resume/copy/expand; metadata/provenance; visitor memory; print; visibility; viewport/keyboard/permission.

## Exclusive physical-state transition matrix

Codes: **D** direct legal transition; **R** repair and handoff; **X** close first, then issue a new command from the restored route (no hidden controls in the table or split scene); **=** idempotent. This is all 49 ordered pairs of stable physical-state classes.

| From / to | Normal | Earth | Moon | Zero | Reverse | Billiards | Disassemble |
|---|---|---|---|---|---|---|---|
| Normal | = | D | D | D | D | D | D |
| Earth | D | = | D | D | D | R | R |
| Moon | D | D | = | D | D | R | R |
| Zero | D | D | D | = | D | R | R |
| Reverse | D | D | D | D | = | R | R |
| Billiards | D | X | X | X | X | = | X |
| Disassemble | D | X | X | X | X | X | = |

D entering gravity keeps document space separate from the compact live dock. Mode-to-mode retains the same rigid bodies, camera and velocities; zero enters/collapses the ring around the physical ball. D leaving gravity repairs, unfolds and restores. R repairs before the target scene takes ownership. Billiards and Disassemble return to the actual originating route, not a forced home. The X edges compose these existing paths, not an overlay of two physical solvers. Escape during a pending summon cancels it; Escape during scene entrance closes through the scene's current progress. Browser navigation requests close/repair before committing the next route.

## Source review and acceptance matrix

Status is **source reviewed**, **previous regression evidence**, or **open visual/runtime verification**; none is a blanket claim that every frame is visually perfect.

| Transition family (both directions where applicable) | Required behavior / source audit result | Evidence / boundary |
|---|---|---|
| All 72 route-family edges; self navigation; repeated hash/history/back/forward | Real blocks retract/assemble; no ball/header/input remount; rapid reversal retains current clipping. Route commit owns scroll restoration; stale route requests cannot replace a physical scene. Fixed cancellation reset and premature visit restore. | New transition matrix checks every ordered non-self route pair on Chromium desktop and WebKit phone; existing smoke passed baseline. New runtime pending. |
| Route to/from AI, background/active window, model guide/settings/transcript, keyboard | Real prompt docks and focuses; AI session and drafts retained, settings/readable content masks protect ball; moving input and viewport must remain coherent. | Baseline persistent-ball and terminal-transmission passed both browsers. Real mobile keyboard and lazy first-load visual review open. |
| All 20 gravity/normal directed edges; same-mode repeats | Shared world/body identity, eased acceleration, ring handoff, compact prompt, original page geometry; restoration exact. | Baseline repair/portrait/permission passed both browsers. New matrix exercises all ordered pairs under reduced motion; existing gravity zoom covers continuous multi-mode path. Prior zoom run stopped at pre-capture document-height mismatch, now checks actual capture and reports bounded pre-entry difference; latest run required. |
| All 8 gravity-to-modal handoffs; modal close; route changes while gravity or modal owns viewport | Restore before scene capture; no late summon after route changes; pending loading and modal cannot both acquire ownership; external navigation wins over scene-internal link. Fixed ownership and hash-navigation races. | New matrix covers 8 handoffs, scene and gravity interruption; normal-motion visual transition remains open. |
| Billiards entry/exit from all 9 routes | Shared camera and quaternion path, simultaneous rotation/zoom, upright eight at peak, reverse from current progress, source brightness and pose restored; trail suppressed. | 18 route-specific scene edges included in new matrix (reduced motion); continuous zoom regression checks camera/pose and trail. Gameplay/resize passed baseline; physical visual verification open. |
| Disassemble entry/exit from all 9 routes, face/slider/close and answer link | Real captured shell splits/rejoins; actual pose and center retained; external route wins over internal link. | 18 route-specific scene edges included; prior smoke and split/portrait regressions. Live resize while split and material/lighting handoff require visual review. |
| AI idle/loading/generating/ready/error, stop, unload, retry, hidden route, drain | Right-axis motor; actual generation aligns rear window; protected tokens independent; stop/retry/operation epochs guard late callbacks; ready/error resumes current pose. Fixed automatic idle motor competing with oracle dwell. | Pure motor/token tests and verified-record smoke passed baseline; real GPU success, failure, cancel and unload streams remain unverified. |
| Manual ball interaction, face alignment, roll, oracle answer, pause, foreground/background | Keep real quaternion and material; active controls only in window; manual owns pose until released. | Pure quaternion/ball behavior, persistent-ball and hidden-polish baseline; rapid motor/manual/scroll boundary and real phone review open. |
| Trail and text, route assembly, gravity, billiards, split | Ordered lattice and same glyph metrics/opacity; visible text wins; actual tokens/windows protected; billiards no trail. | Pure occupancy and persistent canvas baseline; trail during split/keyboard/rapid route scroll needs visual review. |
| Agent movement/typing/parking/complete, offscreen/scroll/route/locale | Real visible backlog and insertion target; no detached idle agent over foreground; cancel on leaving owner. | Baseline build-agents/hidden-polish passed both browsers; actual fast swipe and all screen sizes open. |
| Portrait default/selected/flash/name/language/physics | Same 3:4 frame, 60 ms automatic glimpse, click/tap persistent selection, exact name for locale. | Baseline portrait and hidden-polish passed both browsers. Updated stale discovery hint. |
| Language/theme, tab hidden/visible, reduce motion, browser resizing | Preserve semantic content, reading position and focus; no motion replay on tab return; real theme lighting transition; respect accessibility. | Localization, smoke, gravity permission and responsive billiards baseline; live OS change/rotation and split resize open. |
| Search, missing routes, article links, copy/expand/EOF, article resume | Search remains real; correct result and anchor; clipboard feedback from actual operation; route changes preserve shared objects. | Smoke and unit baseline; exhaustive article-specific translations and anchors not proved. |
| Dream, binary answer, history revisions, provenance, visit restore | Actual discovery and historical frame readiness; rapid revision changes must not show wrong revision; restored scroll tied to destination. | Smoke/helper baseline, new visit restore regression; historical iframe rapid revision loading and browser back within archived frame open (historical apps out of scope). |
| SBAR/help/instrument/build toggle, shell drafts/IME/recall/clear/exit, Morse, print, calendar notices | Focus owner restores only valid connected element; controls reflect actual content; notices pause offscreen and during scenes, Morse stops/pauses appropriately. | Hidden-polish, terminal-transmission, helper baseline; focus restoration guarded; real clipboard denial, IME, physical keyboard and print output require manual checks. |

## Reproducible verification

Run `npm ci && npm run build`, `npm run preview -- --host 127.0.0.1`, then `node scripts/test-transition-matrix.mjs` (Chromium and WebKit installed via Playwright). The matrix targets 72 route pairs, 20 gravity pairs, 36 route-specific scene edges, 8 direct gravity-to-scene handoffs and 5 interrupted/restoration cases per engine. Routes are exercised with animation; the combinatorial physical smoke uses reduced motion, while the existing gravity-zoom/repair/portrait/billiards-responsive tests exercise real motion. Existing pure tests remain authoritative for numerical interpolation and physics. New tests are wired into CI. No claim of all 282 browser checks passing until the new CI result is known.

## Known limits and remaining manual audit

The baseline build/unit and smoke passed. Full interaction regression passed persistent ball, gravity repair, portrait, sensor, responsive billiards, terminal transmission, builders and hidden polish on Chromium/WebKit, then failed at gravity-zoom's pre-capture document-height comparison (4719 vs 4737). This is recorded rather than hidden: wait for fonts and compare exact frozen document height with actual capture, with a separate one-line maximum pre-entry drift assertion. If the latter still fails, inspect layout rather than widening the bound.

The automated suite cannot prove subjective style, physical iPhone keyboard/sensor behavior, all frame-level visual glitches, real GPU token streaming, historical iframe loading or all viewport sizes. Review screenshots/recordings on real devices before considering the five visual criteria certified. A finite graph bounds coverage; it does not establish that every continuous input trajectory is correct.

## Object lifecycle follow-up

The shared geometry/material modules replace separate quaternion and sphere implementations. Window text is projected by the same function during ordinary rendering and scene rotation. Scene chrome uses the ordinary route clipping primitive rather than independent opacity keyframes. Tiny pool symbols are a resolution-dependent rendering of the same eight, not a separate physical object. Gravity captures, transient portrait flash, actual offscreen culling, reduced motion, user-requested clear, and compact pool glyphs are intentional exceptions to persistent DOM rendering; temporary captures must retain one visible owner and restore the original state. Open source-review items: abrupt settings toggle, idle agent parking in an exhausted viewport, and ephemeral overlays. CI and real-device verification remain open. Typing cursors use exact insertion coordinates under scroll rather than a chasing velocity cap; the prompt has one natural character-space gap.

Agent display labels remain identical between construction and physical repair through the shared role-label mapping; localization does not reset their identities or work.

Latest correction: gravity-to-billiards is a suspend/borrow/return edge, not repair-first. The four gravity modes remain mounted and resume their exact simulation on exit. Gravity-to-disassemble still repairs first. Header brand uses the same route-restoration path to home at zero. See HANDOFF for current CI evidence and limitations.

Motion evidence correction: the previous 282-case matrix is planned coverage, not a passed run. The fe1edea regression stopped before it. The additional early normal-motion test samples 14 origin/browser pairs in both directions, with intermediate frame geometry and quaternion checks, actual brightness endpoints and original world/canvas identity, and captures mid-transition screenshots. Human playback and physical devices remain required to certify visual continuity. Do not mark all transitions passed from a green build or endpoint-only checks.

Keyboard docking follow-up: shared visual viewport anchor for AI and gravity; keyboard height/pan changes must preserve the live input, focus, draft and physical camera. Automated synthetic viewport regression added; real mobile keyboard verification remains required. Corrected the undefined route argument that prevented the prior matrix from running.

Builder lifecycle correction: idle → moving → typing → returning → idle, with retargeting from the current position if new visible work arrives. Four application-owned nodes survive ordinary route changes, including task-free routes. Parked labels are compact and pointer-transparent. Gravity/secret-scene exclusive ownership and reduced-motion suppression remain intentional exceptions. Regression now requires visible parking and stable node identity rather than final departure/removal.

Latest ordinary-route contract: carry the actual visible DOM groups beyond the viewport rather than retract by clipping. Each of four persistent builders owns one parallel lane; AI uses Eric/engineering, writing Eric/academia/engineering, home its four roles. Empty layout reservations preserve geometry. Mid-route reversal starts from retained translations; the ball pose is frozen while real tokens continue. Existing physical scene camera transitions still use clipping. New route-carrier browser checks are pending; no visual certification.

Route hands (page switch): a hand that writes sits exactly on its row's insertion point (the typed edge is the clock); between blocks it flies on a schedule that ends on the next first letter; only a finished hand glides home on a spring. A spring cannot follow a caret that sweeps a short phone row in a few frames, and a block with no letter yet keeps the hand on its first letter, not at the block's far end. `scripts/test-route-builders.mjs` asserts that writing hands stay on the typed edge.

## Environment toggles (2026-12-07 audit)

A frame-by-frame probe (every animation frame, bounding boxes, colors and text of the header, portrait, ball, prompt and footer) over theme, language and viewport changes found two jumps and one correct hard cut.

* **Theme (light ↔ dark): fixed.** The whole page used to flip in one frame while the ball's lamp took 420 ms and only the header faded (350 ms). `src/theme-shift.ts` now moves paper, ink and the other palette variables on the lamp's clock (420 ms, smoothstep). `data-theme` changes at once, so every reader sees the real state; only the painted palette travels. A second toggle retargets from the colors on screen. Reduced motion snaps. The ball reads the palette each frame while `data-theme-shift` is set (`eight-ball.tsx`). The text and ball pass through a low-contrast mid tone for a few frames, which any ink/paper swap must do. Test: `scripts/test-theme-shift.mjs`.
* **Language (EN ↔ 繁): fixed.** Only articles kept the reader's place. Home and other routes jumped by 42 px (desktop) to 147 px (phone) because the text changed length. `src/reading-anchor.ts` holds the block under the header line before the change and restores it after the commit, on every route and in both directions. Test: `scripts/test-language-anchor.mjs`.
* **Phone rotation and window resize: intentional hard cut.** Layout reflows in one frame and the canvas ball re-fits. The OS owns the rotation animation, and a live window drag is continuous input. No FLIP layer was added: it would fight the ball's own resize physics (`window` discovery).
* Under gravity the theme and language buttons are hidden by design, so those pairs are not reachable.

## Four additional exclusive scenes

Pong, Pendulum, Minerva and Ouroboros share the existing exclusive scene controller. Normal → scene summons the current canvas; gravity → scene repairs first and passes the originating gravity to Pendulum. Scene → Normal reverses the current camera and restores the saved source; other scenes/modes require closing first. Hash navigation and reboot use the existing `portfolio-scene-close` path. Reduced motion starts settled and paused. The four scenes are in the scene section of `scripts/test-transition-matrix.mjs` (every route × every scene, reduced motion), the gravity handoff (Pendulum inherits the gravity it came from) and the terminal test; `scripts/test-oracle-machines.mjs` covers early Escape, navigation out of a scene in normal motion, pause/step, held pendulum and the article link. Not verified: WebKit, a real phone, performance on a slow GPU.

Research gallery art ↔ documents is now an in-scene layout change, not a physical scene exit. The canvas, simulator clock and camera remain mounted. Desktop side panel and phone stacked panel target a continuously eased art center/scale. Article navigation still closes through the normal source-ball return. Visual regression pending.

## Ball topics (2026-12-07)

One more state on the persistent ball: `topic.shown` and its openness (0 closed, 1 open, `data-topic`, `data-topic-open`). Invariants: the canvas, the shell pose and the glyph lattice are the same objects as when shut; the shell pose does not change while open; the contents change only at openness 0.

| From | Event | To | Reason and behavior |
|---|---|---|---|
| shut | route lands on a topic article, or the weekly search is exactly a topic word, or `topic x` | opening (1.15 s) | smooth swing; the ball shrinks only as much as the screen needs |
| open | scroll | open | shell frozen; the sculpture turns at the ball's rate |
| open (article cover) | scroll until the cover window has left the screen | closing (0.8 s) | the ball follows the window, so it never lies over text; scrolling back reopens it and the sculpture starts from the scroll's angle |
| open (article cover) | scroll inside the window | open | the ball moves with the window, the sculpture turns at the ball's rate |
| open (article cover) | terminal `topic x` (a listed topic, no words) | closing, then opening on the other sculpture | in place: the page, its words and its address stay; reset when the view changes |
| open | drag on the ball | open | nothing: the cursor stays an arrow, scroll is the only way to turn the art |
| open | terminal `topic x [words]` / `minerva` | open on the weekly stage | the page changes under the ball; a different topic closes then opens |
| open (topic) | scene command `minerva` / `ouroboros` | closing fast, then the machine scene; its ball bowls stay beside it | Esc leaves the scene and the ball reopens at the page's level |
| open / opening | a different topic is wanted | closing, then opening on the other sculpture | contents change at 0; an interrupted close or open continues from the value on screen |
| open | page turn (route transition), boot, local AI generation | closing (0.8 s; 0.4 s for a scene) | the ball is whole for the turn; it still turns with the route spin |
| open | any exclusive scene | closing fast, then the scene starts | the scene's locate loop waits for `data-topic-open` = 0, so it captures the whole ball |
| open | gravity | closing fast, then gravity starts | `sealBall()` awaited before `startGravity` (1.5 s fallback) |
| closed after open | latch | seam glint 0.8 s | none with reduced motion or when a scene asked for the ball |
| any | reduced motion | instant | same states, no animation, no glint |

Hard cut: none. Every change of the ball's contents passes through openness 0.

Shell seam correction: the cut plane belongs to the material quaternion (`x=0`), not the viewport. A topic opens after a short real pose alignment; scene handoff still closes the bowls first. The closing glint rotates and can be occluded as a real great circle. 42's vertical opening rolls the actual shell rather than moving its seam. Geometry regression added; live visual review pending.

Disassembly: same canvas and radius, actual material pose aligns before the halves slide apart; separation and presentation reverse together to restore the captured source. Research galleries: complete material hemispheres rotate with the gallery camera while opening or returning and use the shared depth-aware shell raycast. No changes to die controls, simulation clocks, document layout, or non-shell scene state transitions.

Portrait → vertical opening; landscape → horizontal opening. Both use the real material quaternion. Reading-topic rotation of the viewport eases the open shell toward the new orientation without restarting the sculpture. The exclusive disassembly scene captures its orientation at entry; the 42 and gallery layouts follow the viewport. Existing animation behavior and controls are preserved by design; CI verification pending.

Viewer-facing aperture correction: the hinge rotates each half's actual concave normal toward the camera, not around a fixed local Y axis. Full opening exposes both interiors; closure reverses the same quaternion interpolation. Portrait/landscape separation remains independent of the aperture angle, and no internal sculpture or simulation state changes.

Minerva gallery now uncovers the canonical 3D Thinker sculpture from the reading ball, not a flat overlay. The field bake gates the opening, while the shell and interior retain their original independent transforms. Camera rotation and focus redraw the same model; document toggles preserve the simulation.

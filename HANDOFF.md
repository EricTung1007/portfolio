# Handoff: eric.exe

Updated 2026-12-04. PR #64 merged; active work: PR #65, branch `feat/bidirectional-billiards-pose`. See [README.md](README.md) for onboarding and [FEATURES.md](FEATURES.md) for the live function register. This file describes the active implementation, not every experimental module in the repository.

## Seasonal greetings (2026-12-07)

Four seasons greet on the visitor's local calendar date (`src/seasons.ts`, pure and tested): Christmas Eve and Day (Dec 24, 25), New Year (Jan 1), Lunar New Year (the eve and days 1 to 5) and Pi Day (Mar 14). The date is the visitor's own, read from the clock, not from the server or the time zone of Taiwan.

Lunar New Year comes from a table of 101 dates (2000 to 2100, base 36, in `seasons.ts`), not from the browser. The browser's Chinese calendar (`Intl`, `ca-chinese`) is wrong for 2027 (it says Feb 7, the real day is Feb 6) and 2030 (Feb 2, real Feb 3), so `Intl` is not used. The table was checked against two independent published tables (they agree for all 101 years) and against known dates 2020 to 2040. Outside 2000 to 2100 there is no Lunar New Year greeting and nothing crashes. To extend the range, add characters and change `LNY_LAST`.

One greeting has four voices, so it reads as part of this site and not as a banner:
- The footer log. An authored `eric@local` message, typed in by the same transmission code as the night and calendar messages (`terminal-notices.ts`). A real greeting finds discovery 32 `season`. A preview does not.
- The oracle. The first reading of each page load on a festival day is the greeting, drawn into the ball's window (`SEASON_ANSWERS` in `ball-behavior.ts`, indices 21 to 24, outside the twenty-face die and the disassembled die). The line under the ball shows the date (`12/25`, `lunar 1/1`, like `0x2A` for 42). After that the die is fair again. The shell `fortune` shares the reading.
- The cursor trail. The three trail levels swap to season glyphs: `* + .` (Christmas), the digits of the year (New Year), `8 * .` (8 sounds like 發, and this is an eight ball), `3 1 4` (Pi Day). `portfolio-season` makes the trail atlas rebuild at once. Touch devices have no trail and still get the other three voices.
- The boot. First visit only, one more line `CALENDAR ... christmas eve [ OK ]`. Other days print no line.

Preview on any day: open `?season=<name>` (the page acts as that day; nothing is saved), or type `season <name>` in the footer (a secret command: no help line, no manual page). `season` alone says what is on today and lists the names, `season off` ends a preview. Names: `christmas-eve`, `christmas`, `newyear`, `lny-eve`, `lny`, `lny-2` to `lny-5`, `pi`; aliases such as `xmas`, `cny`, `ny`, `pi-day`. A preview replaces the real greeting, is sent again each time it is typed, and arms the oracle again. Test: `scripts/test-seasons.mjs` (CI step "Test seasonal greetings"). Spot checked in Chromium on desktop (notice, shell preview, oracle window, `3 1 4` trail, boot line). Not verified: WebKit, a phone, and a real festival day on a real clock.

## Upright eight on every screen, boot text cleanup (2026-12-07)

Scrolling the home page now brings the ball to an upright, front-facing eight exactly where the empty window makes it interactive, on every screen size. `ballInteractiveRange` (ball-scroll.ts) solves, from live slot, sphere and clip geometry, the scroll interval where the window covers at least 98% of the sphere. `ballUprightGuide` returns a weight that is 0 at the page top, eases to 1 on a plateau in the middle of that interval and eases out again below it. `persistent-ball.tsx` publishes it as `scrollMotion.guide` (and `data-guide`, `data-upright-at`). In `eight-ball.tsx` the stored pose is the scroll-only pose (`free`) slerped toward the identity by that weight, so scene captures, saved pose and `data-q` always see what is drawn. Anything else that writes the pose (drag, roll, face alignment, thrown spin, a scene handoff) takes the ball over and releases the guide (`data-guide` on the canvas: `on`, `armed`, `released`). It re-arms when the weight is 0 again, or when the ball is already upright at weight 1. The guide is off on other routes, during scenes and route turns, with reduced motion and while paused. Scrolling back to the window therefore presents the upright eight again, even after a manual turn (previously the user pose was restored). Tests: `scripts/test-upright-scroll.mjs` (11 viewports: upright and interactive, drag takes over, comes back on the next pass) and unit checks in verify-hidden-worlds.

The boot text no longer leaves a text-shaped hole in the ball. After the boot ended nothing asked the ball to cut again, so the cuts of the removed boot text stayed until some other event. The boot now keeps frame ticks through the wipe, the text mask follows the boot's `clip-path` wipe (trace-protection.ts), and the boot dispatches one last cut when it unmounts. Boot lines get the largest spacing that still fits every line on the screen (16 to 44 px, set in boot-screen.tsx), so the ball shows between them. Test: `scripts/test-boot-mask.mjs` (Playwright must report `navigator.webdriver` as false, otherwise the boot is skipped). Chromium only locally; the WebKit phone runs happen in CI.

## Boot warm-up (2026-12-07)

The boot animation uses its idle time to fill caches (`src/warmup.ts`, started from `src/boot-screen.tsx`). Both fonts have `<link rel="preload">` in `index.html`. During boot, idle callbacks fetch and decode the three portrait images and load the gravity chunk. Billiards, oracle and article chunks already load by themselves. Rules: boot never waits for the warm-up; the PREFETCH boot line only reads its true state; data saver skips the chunk; WebLLM is never warmed (it loads only after START LOCAL AI).

## Manual pages and RSS (2026-12-07)

`man <command>` and `man portfolio` read from `src/man-pages.ts` (30 pages, English and Traditional Chinese, same five sections). Update a page whenever its command changes. Secret commands and hidden files (`morse`, `sudo`, `uname`, `.answer`, `.dream` and so on) have no page, and the index lists only everyday commands, so reading the manual never spoils a discovery. On the AI page `man <topic>` runs only when the page exists, so a question that starts with "man" still goes to the AI. A long result keeps the footer log open longer (40 ms per character past 200, up to 25 s extra). `help` points to `man`. RSS feeds `feed.xml` and `feed.zh.xml` come from `vite-feed.ts`. Items link to `#/writing/<slug>` on the Pages URL (override with `SITE_URL`). `isReleased` in `post-parse.ts` is the one release rule for the site and the feeds. The daily deploy refreshes the feeds, so a scheduled post enters them on its day. Feed descriptions are the article excerpt, not the full text. CI runs `scripts/test-feed.mjs`. Not verified: a real feed reader, and visual review on a physical phone.

## Whole-site transition audit (2026-12-04)

See [TRANSITIONS.md](TRANSITIONS.md) for the finite route/physical-state families, all stable physical pairs, five acceptance dimensions, source review of interaction families, verification matrix and open visual/runtime boundaries. This audit repairs interrupted route retraction (resume from current cut), restores previous-visit scroll at the actual route commit, and defers route changes until the current physical scene closes or gravity repairs. Pending summons cancel on route change; lazy gravity import cannot acquire ownership while a scene is pending/active. Escape/scene close retains the original route and input. Automatic AI idle orientation now excludes competing oracle dwell alignment. The discovery hint uses the actual single-click portrait gesture.

Baseline 2abf278 passed build/unit and smoke; interaction regression passed persistent-ball, gravity repair, portrait, permissions, responsive billiards, terminal, agents and hidden polish before the final gravity-zoom pre-capture document height assertion (4719 vs 4737). The test now waits for fonts, records pre-entry drift separately and requires the captured document height to remain exact throughout gravity. Added scripts/test-transition-matrix.mjs to CI (72 route pairs, 20 gravity pairs, 36 per-route modal edges, 8 gravity handoffs, 5 interruption/restoration cases per engine). New CI and real visual/device review remain pending.

## Compact gravity terminal, ordered trail and synchronized billiards approach (2026-12-04)

Gravity reserves the original document height independently of the floating command row. The actual footer folds its history and metadata over 420 ms, interpolating the real prompt coordinate from its visible location to the compact dock. History remains mounted and inert, rather than becoming a large fixed panel. After repair the same footer unfolds toward its original location; offscreen history is not revealed. AI transcript remains excluded from the floating dock. Reduced motion skips animation. The zero-gravity orbit uses the dock's actual compact height. Ordered trail occupancy replaces the hash mask with nested periodic checker cells (50%, 25%, 12.5% by brush strength); glyph lattice, sphere density and overwrite semantics are unchanged. Billiards pose progression now shares the initial zoom interval from zero to FOCUS_POINT (.48), reaches upright eight at maximum zoom, and reverses along the same path. Tests check ordered density, compact dock with history, history restoration and overlapping zoom/rotation. Previous 1d7a4ca passed build/unit, persistent-ball and gravity-repair checks on desktop and phone. Remaining browser checks stopped at legacy portrait width and fractional-pixel comparisons after removing letterboxing; those checks now use native-aspect height and actual fractional bounds. Latest CI and visual device review required.

## AI state motor and portrait refinement (2026-12-04)

The existing quaternion is driven by a damped world-space motor on the AI route: .62 rad/s around screen-up tilted 30 degrees right, mirrored against the homepage left-tilted scroll axis. Real model loading and generation drive the full upright rear-window quaternion; the existing surface status displays LOADING/GENERATING and the real load rim. On completion or cancellation the idle motor resumes from that actual pose, including during the token drain. Manual drag/rotation/face alignment temporarily owns the motion; pause, reduced motion and scene handoffs retain precedence. Reduced motion aligns without animation for real generation. No decorative fake generation or reinitialization.

Token addresses remain fixed across quaternion changes. The front disc and rear window occlude tokens rather than deleting/remapping slots; only ordinary shell glyphs are replaced. The status label remains visible; cursor-trail compositing yields to active token cells and the two protected faces during generation/drain. Tests cover axis, normalized continuous motion, upright alignment, resume and protected cell indices.

The default portrait/name is Eric Tung in either interface language. Single-click selection shows the existing painted portrait and the actual name in the current language (Che-Hao,Tung or 董哲豪); automatic 60 ms glimpses still use the original doodle without switching the name. All three images now share their native 3:4 frame at the existing display height, with no CSS border or square letterboxing. Existing image assets unchanged. CI and actual model/device review pending.

## Gravity zero viewport and terminal continuity (2026-12-04)

The zero-gravity orbit now targets the actual visual viewport between header and terminal dock, with room for the full tilted ring. Keyboard and viewport-height changes retarget from the current geometry, without resetting the quaternion. The original physical sphere remains visible until the orbital canvas paints; the motion begins on that first frame. The orbital stage and canvas use identical full-layer geometry, the projected glyph size is retained from the original sphere, and collapse waits for the final radius and ring-free frame before copying it into the rigid body. Continuous orbital geometry does not have an independent bob or drag offset. The real terminal input remains available and unchanged, with measured docking motion, no viewport-wide opaque shadow or clipping slab; frozen history may be scrolled. Fixed AI footer is excluded from document-flow space accounting, and AI layout stays measured during gravity. Added resize/viewport-fit and live-footer regression checks. Previous build/unit and browser smoke passed; mobile regression detected the exact 40 px viewport expansion clamping document scroll (4995 to 4955). The dock resize handler now explicitly restores the saved scroll coordinate when the original range becomes available, with a bound at the actual current scroll limit. Physical iOS keyboard and device-orientation review still required.

## Bidirectional physical billiards pose (2026-12-04)

PR #64 was merged at main 7039b8e. The previous entrance changed glyph material without rotating the source's quaternion; the return path already ray-cast the shell. Both directions now sample `poolTransitionPose(cameraProgress, savedPose)` and use the same projected spherical renderer. From progress 0 to .06 the captured pose and raster are retained, from .06 to .62 the shell rotates in 3D, and by .62 the upright eight faces the viewer. The .63–.82 glyph-resolution transition then transfers to the table representation. Escape during entry traverses the same pose path in reverse, not a separate rotation. The saved quaternion, answer and live source canvas remain intact for return. Added normalized-pose, intermediate-orientation and settled-before-table regression assertions. The prior merged CI passed build/unit but stopped on route-smoke and hidden-polish assertions: the former navigated from an intentionally empty ball window, and the latter awaited a typed span removed after completion. The follow-up exercises visible outgoing blocks and reads either the complete or partial text without changing production builder behavior. New CI and visual review pending.

## Terminal route assembly (2026-12-04)

Navigation retracts actual visible blocks for about 115–157 ms, commits the requested route and restores its scroll position, then expands its real rows and panels in layout order for about 265–365 ms. Short terminal rows grow left-to-right; taller records open top-to-bottom. The final layout is reserved from the start; no opacity fade, screenshot, duplicate content or moving ball. Shared header, ball and terminal input retain their DOM nodes; the terminal's existing measured docking motion runs independently. Route clipping is included in foreground protection, with frame updates to the ball and trail masks. New navigation cancels an in-flight animation, and reduced motion/physics scenes bypass it. Browser regression checks both directions and shared node identity.

## Portrait asset and billiards return refinement (2026-12-04)

The automatic 60 ms afterimage still uses `portrait-son.webp`. The explicit single-click state uses `portrait-selected.webp` (174×232 WebP, uniformly cropped and scaled from the supplied artwork to match the original ball center and diameter); both use the same portrait frame. Gravity captures only the selected visible image. No new explanatory UI text. Billiards suppresses and clears the cursor trail for the whole scene. On return the camera uses a quintic ease, the shell is ray-cast from the table's front-facing eight through a tilted-axis quaternion revolution to the saved orientation, with a settled endpoint, and the original window brightness and text cuts are restored during the final part of the zoom. The actual source canvas is composited before the transition overlay is removed. The current quaternion is preserved rather than replaced with a default 8 pose. Reduced motion skips the roll. Added regression tests; latest CI/device review pending.

## Portrait identity refinement (2026-12-04)

The English identity string is exactly `Che-Hao,Tung`, including the comma with no space. The existing Chinese identity and role rewrite remain separate from the interface language. Native button click activation replaces the double-click/tap handlers, so one tap, click, Enter or Space toggles the persistent portrait/name selection without duplicate keyboard events. The automatic afterimage is now 60 ms (previously 180 ms); explicit selection persists until the next activation. The longest name reserves its full width; a container-relative font cap keeps it within the space next to the portrait on narrow screens. Updated tests for one-tap, desktop click, the short flash and 320 px name fit.

## Guided AI entry and single-cell trail overwrite (2026-12-04)

AI entry focuses the existing footer input, including direct URL entry; draft input is usable before the lazy AI controller mounts, submission waits for the controller. The navigation click also focuses synchronously for mobile user-gesture restrictions. Browsers may still suppress the software keyboard. No second prompt or forced document scroll. The default view is a concise bilingual guide with immediate record queries, example questions, and opt-in model loading. Model settings open before the ball's reserved window and scroll to their actual region. [help] returns to guidance, [ball] targets the actual window. The ball stays centered, full-sized and interactive only in its empty window; the keyboard may reduce available space without resizing the sphere. 

Trace density is now a stable sparse subset of the original projected lattice (42% core, 30% middle, 20% edge), with unchanged glyph size, origin, brush width and lifetime. Cells inside the ball canvas overwrite their original terminal cell through ball-composite; the outer canvas does not draw them again. Foreground text retains precedence. The raw unmasked ball frame is unchanged for physics, disassembly and scene transitions. Added regression checks for autofocus, guide/model visibility, sparse occupancy and absence of duplicate trail pixels. Prior ec1dbad passed build/unit, browser smoke, desktop/phone persistent ball and gravity/billiards regressions, then stopped at the deferred notice test because the notice remained clipped inside the terminal's scrollable history. The test now explicitly scrolls the new notice into view, preserving the intentional visibility-driven delivery behavior. Latest CI and real-device visual review pending.

## Stable mobile composite and visible work backlog (2026-12-04)

The persistent ball now renders into an unmounted backing frame and synchronously composites text-line cuts into its one displayed canvas. This replaces per-scroll SVG data-URL masks, a plausible WebKit layer flicker source. Source captures for gravity, billiards and disassembly read the unmasked backing frame. No extra visible ball, reset of orientation or change to stage geometry. Interaction uses a narrow overlap hysteresis; opacity remains continuous. Mobile regression samples canvas dimensions, frame advancement, opacity and mask during repeated scrolling; actual iOS Safari visual review is still needed.

Each builder calculates a per-role visible queue in authored milliseconds and the visible unfinished fraction. It maintains acceleration for the entire backlog, even after the 1.8s scroll impulse expires; target roughly 900ms of work per role, pressure based on unfinished fraction, maximum 20x. Offscreen tasks retain their progress and are not silently finished. Added deterministic pacing tests and scroll regression. PR #63 merged at 7799c53; this follow-up carries the unmerged gravity handoff commits into a new branch from current main.

Builder hops keep their 240 ms floor only while no scroll boost is active. During a scroll boost a hop may be as short as the boosted pace allows; with the floor, workers flew for 240 ms per hop and typing never caught up (`test-build-agents`, "typing advances during scroll"). `render` in `build-agents.ts` writes only changed values and caches the label width, because a layout read after each write cost one forced layout per cursor per frame.

## Gravity to billiards handoff (2026-12-04)

A billiards command issued during gravity queues exactly once and reserves the illuminated source before repair completes. Repair returns the rigid ball angle to zero; its texture state is restored without reapplying that discarded angle. The repaired frame is copied into the existing source canvas before the gravity layer is disposed, and the ordinary renderer adopts the restored quaternion before zoom capture. No forced navigation to Portfolio, no second summon delay, no keyboard refocus during the handoff. The billiards renderer paints its first camera frame in a layout effect before hiding the source. Escape cancels a queued handoff. Regression coverage drives the actual gravity-to-billiards command path in Chromium and WebKit, checks source brightness, scroll retention and the interval between repair disposal and the zoom. Prior head 7799c53 passed build/unit checks, browser smoke, persistent-ball, gravity repair/portrait/permission and responsive billiards checks; interaction regression then stopped on a terminal sender assertion comparing a trailing space. The follow-up normalizes that assertion and invalidates the frozen ball's paint cache so an unchanged restored quaternion still produces a fresh frame. New handoff CI and real-device visual review pending.

## Exact-center oracle and physical continuity (2026-12-04)

The projected ball center is exactly half the stable stage viewport on both axes; its radius uses 98% of available width or 96% of canvas height. The homepage and AI blank windows are sized around that stationary object. The background minimum is .43; the same opacity and transition drive the cursor trail. The trail reads the live sphere's exact glyph font, measured cell width/height and screen-space grid origin, with fractional spacing and phase preserved across routes. Foreground protection now clips every nested overflow container and excludes hidden, transparent, untyped and collapsed elements. Only visible text and controls cut the background. Broad specular and contact highlights scale in sphere coordinates. The actual inference state drives a rapid tilted-axis motor even without token arrival or with text over the ball, with manual drag/pause/reduced motion taking precedence. AI's [ball] control returns the transcript to the interactive window. Double-click/tap or Enter aligns the nearest face when oblique and flips an already aligned face; manual alignment briefly overrides the inference motor.

Builders retain the continuous visible work queue and now allow a 20x measured scroll catch-up. Waiting workers park in a measured right-edge stack below the header, avoid rendered foreground rectangles, the interactive ball and other workers, and fall back to another clear location or a compact label. If no safe rectangle exists they stay temporarily hidden rather than obstructing content. The shared prompt is the same DOM row and input, docked to the viewport bottom in AI and in document flow on the portfolio. Navigation measures its old/new viewport positions; an offscreen footer enters or exits through the bottom edge rather than scrolling the entire document or cloning the prompt. Visible rows interpolate from their actual previous position, without reinitializing draft or history. The same copyright/build toggle remains in the shared footer metadata row on every route.

Disassembly stays on the current route. The original mounted canvas is temporarily expanded into the viewport and draws the two clipped halves of its exact captured raster at the original scale, center and facing. No generic replacement sphere, alpha crossfade or camera recentering. A narrow viewport separates vertically; the interior D20 remains independently interactive. On close the same canvas restores its geometry and pixels, and its live renderer resumes. The raster copy is an internal immutable frame at native scale, not a second displayed ball. Initial commit 70d2d8c passed build/unit checks but browser tests timed out on the AI ball window and a reset button following a full-page screenshot. Follow-ups use the actual projected sphere interval (not the entire canvas), move AI controls above the scroll pane, keep desktop ball controls alongside the sphere where room allows, and avoid resizing the viewport in the oracle screenshot. Latest-head CI and real-device review remain required.

## Fixed oracle window and continuous terminal (historical, superseded 2026-12-04)

The ball is one fixed viewport object on every route. It does not move when the homepage's empty window moves. The empty window is below identity and above work; the shared AI scroll area has its own empty window. The visible overlap with the ball controls brightness, text protection and interaction. Outside the window the ball previously remained visible at 30% minimum opacity, with real foreground geometry masked. Larger desktop and phone projection uses up to 95% of canvas width and 93% of height; the stage reserves room for terminal controls and keeps the same geometry during mobile keyboard height changes. Scroll rotation, actual AI state, gravity and scene handoff retain the same canvas and pose.

Builders continuously type visible tasks while scrolling, steer in viewport space toward current insertion geometry, accelerate with measured scroll velocity, and hand off to visible tasks when work leaves the screen. They no longer wait for scrolling to stop. Offscreen progress is preserved and all roles keep their independent queue and cursor.

The original FooterPrompt now owns the single real input and measured caret for both sessions. The dock and typing window use identical geometry; the AI prompt is `eric@ai >`. AI dispatches to the existing ChatPanel model controller, not a second input. One chronological in-memory command/reply transcript (local and AI entries sequenced at submission) is rendered in the AI scroll window when active and in the actual footer otherwise. Authored transmissions retain their delivery state; local shell entries remain local, AI replies identify model/record/shell sources, and separate drafts and recall histories survive navigation. The compact footer scrolls lengthy AI output internally; gravity freezes both entry sources. The footer stays mounted and gravity retains its local command path. Model controls and opt-in inference remain available. Initial commit 609050f passed build and unit tests (run 47292236669); browser smoke timed out on the old section scroll target for the projects heading, now explicitly scrolled into view. Interaction regression passed desktop ball geometry but timed out on mobile AI reactivation; the follow-up makes the latest-answer control non-flowing and reduces toolbar wrapping. Commit 7804ad9 failed TypeScript compilation because Array.at is outside the configured library; the follow-up uses array indexing. Final-head CI and real-device visual verification remain pending.

## Identity-first stage and scroll-aware builders (historical, superseded 2026-12-04)

The previous homepage presented the identity and links before an enlarged centered ASCII ball. Its renderer moved up with the initial stage reveal before pinning; this moving anchor is superseded by the fixed oracle window above. Route changes preserve the canvas and pose and ease any anchor difference. Short screens can scroll to the controls before the background transition. AI keeps its independent transcript stage. The portrait toggles the existing covered image on click/tap or keyboard activation and retains the name rewrite; explicit state is separate from the brief afterimage. The entire profession phrase, including the article, scrambles and resolves to lowercase `a nurse` and `an engineer` with one space, a fixed left origin and reserved width. The explicit covered portrait takes precedence over the transient afterimage, including when gravity captures the selected image. The prior agents held viewport coordinates until scrolling settled; the new implementation follows and types continuously during scrolling, retaining bounded velocity-based acceleration. Offscreen tasks retain progress. Reduced motion and scene suspension remain intact.

Tests updated in persistent-ball, hidden-polish, build-agents and verify-hidden-worlds; the main branch's gravity portrait regression remains included. CI and actual visual/device review are pending; no local build was executed in the connector environment. This section supersedes the prior stage-first layout and scroll-following cursor behavior.

## Terminal conversation update (2026-12-04)

PR #58 merged after all four checks passed on `33bfd73`. Follow-up branch `feat/terminal-transmissions` moves timed authored messages into the live footer transcript and mirrors the same shared delivery state in Local AI. All authored notices use `eric@local >`; AI answers use `eric@ai >` with record/model/notice provenance, and shell results retain `eric@local >`. The model's real streaming callbacks still drive generation output and the ball. This is not a live human chat. Both inputs share the measured underline-caret hook in `terminal-caret.ts`; AI messages use the same inline sender syntax as authored notices. Full message geometry is reserved while graphemes appear; no extra caret, forced scroll, new focus, or extra command is introduced. Notice delivery pauses offscreen or during gravity/scenes; language changes preserve progress; a received notice does not replay on route changes. Previously delivered notices are recorded per tab. Clear affects command output, not the shared authored notices. New date messages are deferred while gravity locks geometry. Verify with `scripts/test-terminal-transmission.mjs`; real WebGPU still needs manual testing.

## Persistent eight ball (2026-12-04)

The ordinary site owns exactly one mounted EightBall in PersistentBall. Home and AI have reserved layout slots, not separate canvases. Historical layout (superseded by the identity-first stage above): the viewport anchor and projected radius were route-independent; desktop placed AI conversation to the left of the same right-hand object. On mobile the object is above content on both routes. Scroll displacement applies a normalized quaternion rotation around a screen-space axis tilted 30 degrees left; a full revolution takes 1800 px. Reversing displacement returns to the prior user pose. Decorative mode disables focus/pointer/automatic oracle alignment, fades opacity toward .075, and masks actual foreground text-line rectangles without damaging the stored ASCII surface. Reading routes keep the same faint ball. Route scroll restoration is excluded from rotation. Reduced motion disables scroll-driven rotation. Gravity captures the fixed ball once and hides the source; scene commands deliberately summon the ball for the existing ASCII handoff. The AI status surface uses the same orientation, so the visitor may explicitly turn to the status window rather than being forcibly reset. The scroll angle eases toward the cumulative displacement without overshooting; header and terminal measurements are coalesced to an animation frame to avoid ResizeObserver write loops. Test via scripts/test-persistent-ball.mjs; latest CI and real-device visual review remain required.

## Builder continuity (2026-12-04)

Each role owns one cursor and a queue of actual text tasks. `build-agents.ts` schedules visible tasks in document order, moves the same pointer to the next insertion point, and starts typing only after arrival. Offscreen work pauses with its exact count and elapsed time; if other work is visible the agent may take that task, otherwise it waits by the last insertion point or at the nearest visible edge with a waiting/direction label. A completed chunk is not a completed agent. Only when every assigned task is finished does the pointer travel beyond the viewport before removal. Page changes retain unfinished progress for the live session; scenes suspend work; reduced motion reveals the actual content immediately. No duplicate cursors, layout growth or pointer interception. The default role is profile, with engineering/clinical/research body text assigned to their corresponding roles. Tests: scripts/test-build-agents.mjs and scripts/test-hidden-polish.mjs. This replaces the prior independent per-chunk cursor lifecycle.

## Centered shared stage (2026-12-04)

User approved the centered redesign; the later identity-first revision supersedes its vertical ordering. The persistent canvas stays horizontally centered. Home now places identity before the reserved stage and portfolio sections. AI is a single transcript, including a blank stage spacer inside its real scroll area; the model toolbar and composer stay below the independently scrolling transcript, in the same DOM and visual order. Wheel input over the foreground ball is routed to the conversation. As messages move through the ball, scroll depth fades it and disables interaction, using the existing text-line mask (now clipped to the scroll viewport). The same canvas remains mounted; route changes do not count as physical scrolling, and the user's home scroll is restored on returning directly from AI. AI auto-follow never drives the globe rotation; actual model activity retains its existing animation. The conversation and model stay mounted when hidden. A short information-layer fade does not animate ball geometry. Coarse-pointer stage height stays fixed across height-only viewport changes to avoid software-keyboard-induced resizing; the chat itself adapts to visual viewport height. The keyboard simulation is not a physical iPhone test. This supersedes the earlier right-column layout. See scripts/test-persistent-ball.mjs for geometry, opacity, transcript, route and keyboard regression checks.

## CI/CD consolidation (2026-12-04)

The approved centered-stage commit `30a0f10` passed all four previous CI workflows (Build [47284654150](https://github.com/EricTung1007/portfolio/actions/runs/47284654150), Validate [47284654142](https://github.com/EricTung1007/portfolio/actions/runs/47284654142), Smoke [47284654112](https://github.com/EricTung1007/portfolio/actions/runs/47284654112), Interaction [47284654135](https://github.com/EricTung1007/portfolio/actions/runs/47284654135)). The follow-up consolidates four PR workflows into `ci.yml` and retains `deploy.yml`. No previous test command was removed. One Node 22 build runs all original Node checks, postbuild hidden-world checks and strict archive validation; both browser jobs consume that same dist artifact and install isolated Playwright dependencies. `ci-scope.mjs` classifies only explicit documentation paths and article Markdown as reduced scopes; unknown changes and manual runs are full. The always-running Required checks job fails if any expected stage fails or is unexpectedly skipped. Documentation-only PRs intentionally skip site tests, article-only PRs run smoke but skip interaction regression. New pushes cancel superseded CI for the same PR. Build-history no longer depends on the workflow name, and nested builds explicitly disable archive recursion. The previous four-workflow evidence below is historical.

CD remains separate and generates and audits both CVs before deployment. Push/manual events always deploy; scheduled events compare the current commit and release dates against `publication-build.json` on the deployed Pages site, failing open if unavailable or invalid. It stamps the actual published artifact; dates are UTC and the gate is conservative, so it can perform an extra build rather than miss a release. Unit checks cover scope and publication decisions. Live scheduled skip behavior requires a successful new deployment followed by a scheduled run. Repository branch protection could not be read (403 integration permissions); maintainers must replace obsolete required checks with the new Required checks job if applicable. Do not assume a branch-protection change was performed. Latest CI evidence: see [PR #59 checks](https://github.com/EricTung1007/portfolio/pull/59/checks); the old results do not certify the new workflow.

## Portrait identity refinement (2026-12-04)

A single click, tap, or Enter/Space explicitly toggles the separate `portrait-selected.webp` cover and the English/Chinese name rewrite. The cover stays selected until the next toggle, survives ordinary route remounts with the identity, and takes precedence over the automatic 60 ms afterimage. Returning to the normal portrait restores the separate ball-triggered afterimage behavior. Gravity captures exactly the selected image, not two overlapping portraits. The full English phrase (`a nurse` / `an engineer`) now scrambles as one string including the lowercase article, with a single space and a fixed left origin. The later identity-first revision uses lowercase professions as requested. The longest phrase reserves the layout width; reduced motion keeps the static legible alternative. Updated pure phrase, touch, and gravity portrait tests. See this change's PR checks for current verification.

## Current design contract

The visitor operates a personal computer that contains Eric's identity, memory, writing and an eight ball with physical behavior. This is the working interpretation of the user's established design decisions, not user research. Ordinary visitors must be able to read the professional portfolio without interacting with an easter egg. Preserve warm paper/ink and the dark variant, readable typography, actual state-driven feedback, bilingual content, and explicit exits. Exceptions to continuity are intentional: the 60 ms portrait substitution should feel like a barely noticed anomaly; it must not turn into a regular flashing loop. Gravity never changes the underlying document coordinates, automatically follows falling objects, expands the footer, or scrolls the page. The author cursor is monochrome; the four specialist agents retain their roles. In reduced motion use immediate state changes or legible static substitutes.

The original `docs/ascii-design.md` and hidden-layer design spec document earlier approved designs. Their statements retiring the game, global pointer trace, shell, archive or permission prompts are superseded by the later explicit requests for those experiences. Do not remove current features based on those older documents.

## Current construct

```text
src/main.tsx -> App.tsx (hash routing, language/theme, persistent footer)
  Home -> ProfileIdentity / BuildText / EightBall
  LocalAI -> ChatPanel -> useWebLLM -> ChatEngine -> llm.worker.ts
  Writing -> search index / ArticleBody / ArticleEnd
  HiddenLayer / VisitMemory / ProfileBlame / CursorTrace / MorseSignal
  FooterPrompt -> shellCommand -> virtualCommand + event effects
    gravity -> GravitySession / Matter.js -> whole-document rigid bodies
      space -> EightBall (same captured pose, ring interpolation)
      reset -> gravity-repair planner -> 5 agent cursors -> original coordinates
    billiards / disassemble -> SecretScenes -> portal + focus/scroll lifecycle
  build -> provenance manifest, historical build archive, CV text, static assets
```

- `src/ball-state.ts` owns a normalized quaternion, angular velocity vector and last visible oracle answer shared by the home and orbital renderers. The physical body retains its own document position and 2D angle. The ball snapshot is handed off during gravity entry/exit. Pool and the internal D20 retain separate physics intentionally; do not claim a fully shared 3D pool spin or a shared inference state. `ascii-snapshot.ts` caches actual rendered character cells for scene transitions. Do not replace the camera zoom with bitmap enlargement; the fallback is only for missing snapshot data.
- `GravitySession` in `gravity-world.ts` captures full document line/image/canvas geometry. Physics runs fixed steps at 120 Hz with Matter.js. Viewport camera is fixed at entry scroll coordinate. Footer remains the same real React DOM; its measured height/width and transcript layout are locked. `data-gravity-*` and `data-repair-*` expose actual state for tests and the cursor trail.
- App coordinates `portfolio-gravity-started`, `portfolio-gravity-repairing`, and `portfolio-gravity-restored`. The shell freezes its rendered transcript, not the underlying history; commands submitted during repair queue and replay after disposal. Normal link-producing commands request restoration so their full output and link become available. Scene activation waits for restoration instead of destroying the physics world. Navigation and emergency cleanup cancel obsolete sessions. Keep asynchronous callbacks versioned and cleanup idempotent.
- Repair planner groups real source pieces and records their actual positions. `eric himself` restores name, portrait and ball individually; other agents restore their own content in bounded batches. The dashed selection marks actual held members; edge arrows communicate off-screen work without changing the viewport. Exact restoration is tested, but batch movement is an authored approximation, not a human drag robot.
- The shell exposes read-only profile data, article files and deliberately hidden virtual files. No commands execute an OS process. History is bounded to 100 commands per tab, supports arrows/draft restoration/repeated Ctrl+R, and does not transmit content. Visit memory (`eric_visit_v2`, `eric_eggs_v1`, `eric_read:*`), game (`eric_pool_v1` and related keys), tab session portrait encounter and preferences are independent. `forget --confirm` clears visit/discovery/reading/oracle memory; game and preferences are deliberately retained. The name rewrite is preserved for the live app session.
- The AI instrument is an independent renderer of actual model/stream state. `useWebLLM` operation IDs guard stale load/generation/unload completion. The verified profile record path and actual local model inference remain separate. No measured real-device GPU throughput or memory claim is made. Runtime/weights may still be cached or active when navigating away, by design; use explicit unload to release the model.

## Changes in the latest pass

| Audit issue | Implementation / correction |
|---|---|
| Smoke failure after Escape from zero gravity | `ead78a5`: wait for entire `.gravity-world` to detach; lifecycle events; queue commands during reassembly; freeze output layout while preserving results; replay after release. |
| Scene activation during gravity | `ead78a5` and `b3d098e`: defer billiards/disassembly until repair complete; queue incompatible shell actions; delay answer link navigation until split closes; guard stale route/scroll restoration. |
| Stale AI operations | `ead78a5`: generation callbacks and completion use the same operation epoch and engine identity as initialize/unload. |
| Footer / full-document invariants | Actual DOM `scrollHeight` assertion added alongside measured footer and fixed camera; hidden chat footer is temporarily measured outside normal flow before activation; no permanent growth. |
| Shared oracle and ASCII continuity | `0d12dc4`: normalized shared snapshot, screen rotation handoff, actual velocity/reading data; one ASCII character surface morph instead of two overlapping balls. Reduced motion and cleanup return the captured state. |
| Agent repair | `0d12dc4`: selected-member set, per-agent pointer phases and off-screen direction cues, original exact coordinates. |
| Pointer trail | Limit orbital protection to ball/ring bounds, not the full-screen canvas. |
| Shell precision | `5a8cca8`: session recall, repeated Ctrl+R, IME guard, path suggestions, checksum command; gravity aliases synced to discovery list. |
| Portrait and identity | `5a8cca8`, `b3d098e`: name choice survives route remount; pending rewrite settles on interruption; scramble pauses in scenes/background; jittered dwell; return time is calculated on actual viewport exit/reentry. |
| Returning visitors | Faster builder cadence without changing content; existing scroll-paused typing remains. |
| Calendar and platform | Local calendar-day relative dates, Nov 21 line rather than forced portrait, distinguish reported platform from inferred extension. |
| Dream and Morse | Traversed adjacent constellation edges persist in the visit; Morse pauses with remaining unit time in hidden tabs. |
| Archive | Keep prior loaded iframe visible until selected revision loads, retain per-revision hash/scroll and isolate frame input. |
| Byte lattice and EOF | Actual bit delta, focus marker, checksum verification through shell; copy success/error resets. |
| Accessibility / print | Physical clones hidden from AT while orbital controls remain accessible; hidden pool controls lose tab stops; added generated A4 print assertion in smoke. |

## Evidence and remaining work

Baseline before this pass: `181a573` had 3/4 CI checks green. Smoke failed at `scripts/test-browser.mjs:128` while opening `.dream` after premature wait on orbital removal. `ead78a5` passed **all four** workflows: Build check [47274687309](https://github.com/EricTung1007/portfolio/actions/runs/47274687309), Validate [47274687419](https://github.com/EricTung1007/portfolio/actions/runs/47274687419), Browser smoke [47274687395](https://github.com/EricTung1007/portfolio/actions/runs/47274687395), Billiards responsive [47274687383](https://github.com/EricTung1007/portfolio/actions/runs/47274687383). Later `0d12dc4` passed build/validate/smoke but WebKit portrait return timed out; `b3d098e` changes return tracking. `5a8cca8` had a JSX syntax regression in ArticleEnd; corrected in the following commit. Do not inherit green results across commits. [Current checks](https://github.com/EricTung1007/portfolio/pull/58/checks) are the source of truth.

At `e80d9d5`, Build and Validate passed. Browser smoke generated an actual one-page A4 PDF (594.96 × 841.92 pt) and failed only on the overly exact size matcher; the subsequent test accepts a one-point tolerance and retains the page-count and content checks. Responsive repair passed desktop and reached the mobile author-label assertion; the new off-screen direction indicator is valid, so the assertion now accepts the exact author name with an optional ↑ or ↓. These are test-contract corrections, not removed coverage. Final-head CI is still required.

The latest refinements require fresh CI and visual review. Real-device iOS motion permission, orientation sensor calibration, actual WebGPU model loading/inference/abort/release, OS/browser print variations, and final cross-mode surface fidelity need manual confirmation. The A4 automated check is Chromium output, not a physical printer. Pool physics is 2D with approximated spin and does not implement a full professional ruleset. Long article anchor recovery is still paragraph-index based (especially translations with different block counts); it is not semantic paragraph matching. The old docs contain historical instructions, not additional live functions. Finish a current-head CI Required checks run before merge; update this section with exact run IDs/results and any new limitations.

## Handoff procedure

1. Read README and FEATURES, inspect current HEAD and check branch/PR state. Do not assume this document is ahead of the code.
2. Use the smallest relevant source edit; preserve the active feature contracts above. Add targeted tests for changes and interruption paths; run the full CI suite.
3. Use actual screenshots and real-device tests where relevant. If evidence is missing, mark it as such. Update FEATURES and this file with what changed, why, how it was verified, and remaining gaps.
4. Do not merge a failing PR or claim physical-device/GPU verification from emulation. Keep the archive and profile source content intact.

## Previous handoff (historical reference)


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

`.agents/`, `.taste-skill/` and `skills-lock.json` are local tooling output.
They are ignored by git and are not part of the site build.

## Hidden layer

Small details that appear only when a visitor does something ordinary.
The full list, with triggers and data sources, is in
`docs/superpowers/specs/2026-12-04-hidden-layer-design.md`.
Code: `src/hidden-layer.tsx` (components and listeners), `src/hidden-helpers.ts` (pure, tested),
`src/hidden-layer.css`. Test: `scripts/test-hidden-helpers.mjs`.

## Known gaps

- Local AI quality and GPU memory need real-device tests. The docs say so too.
- The main bundle is about 408 kB (143 kB gzip). The Vite 500 kB warning comes only from the two
  WebLLM chunks (`chat-engine` and `llm.worker`, about 6.1 MB each). WebLLM does not tree-shake:
  any import from `@mlc-ai/web-llm` pulls the full runtime. Both chunks now download only when the
  visitor starts a model (in parallel). The AI page checks the LFM3 cache with `src/model-cache.ts`,
  a small copy of WebLLM's Cache API check; keep it in step when WebLLM changes its cache layout.
- 2026-12-05: removed about 290 kB of source not reachable from `src/main.tsx` (old game and
  scene shells `department`, `retro`, `scene`, `case-*`, `archive`, `ascii-*`, unused components
  and old CSS) with its CI steps (`test-case`, `balance-case`). Historical builds use Git worktrees
  of old commits, so they are not affected.
- `src/*.tsx` files use very long lines. Review diffs with a wrap-aware tool.

## Shared physical object audit and cursor/prompt refinement (2026-12-04)

Baseline main f224b59 includes merged PR #65. Its build/unit and smoke passed; interaction regression stopped in hidden-polish at an immediate clear-output count (1 vs 0), before the new matrix ran. The new test waits for the actual detached response. This is not proof the previous full matrix passed.

The ordinary, AI, scroll and pool rotations now share ball-geometry.ts; ball-material.ts owns the common projected number, window, shading and spherical window text. Billiards uses the same material during camera movement and for the full-size table eight; only the tiny table token uses the compact readable representation. The captured full raster still anchors the first/last frame. The independent table physics engine and orbital/rigid-body ownership are intentionally retained. Normal route assembly and billiards/disassemble chrome now share actual DOM clipping, replacing competing opacity fades. Disassemble restores the original canvas and foreground cuts before release. No blanket replacement of legitimate temporary captures.

Four builder identities remain: eric (current role, weekly headings/titles), engineering/工程 (software introduction and projects), nursing/護理 (experience), academia/學術 (research, publication and education; stable ID research). Typing follows the actual insertion point directly on scrolling and React commits; inter-task travel still eases. All four roles use the same scheduler. The terminal retains the one original row and input, but the label uses natural width rather than an 18ch reserved column. Both eric@local and eric@ai leave one character space, the underscore follows measured input selection and horizontal scrolling. Tests assert row identity, actual prompt gap and profile insertion tracking. Remaining source audit: gravity uses temporarily captured pieces and an orbital canvas; settings toggle, idle parking with no free space, and some ephemeral overlays still have abrupt visibility changes. Full actual-device visual and CI verification pending.

Construction and gravity-repair labels now come from the same `src/agent-labels.ts`: eric and academia/學術 replace the old display labels without changing stable task identifiers, CSS or saved progress. Added label assertions.

Builder and repair display labels are eric, engineering/工程, nursing/護理, academia/學術. Editorial owns personal introduction and weekly writing. Stable internal IDs remain profile, eng, care, research; no task ownership or saved progress changes. All eight localized labels are asserted in the unit suite.

## Borrowed gravity ball and home entry (2026-12-04)

Billiards now borrows the existing gravity ball immediately instead of running a full-page repair. The same gravity world, mode, body positions, velocities, orbital canvas and in-flight orbit progress remain suspended under the pool camera. The rigid-ball path captures its actual rotated raster/pose and screen center; the orbital path borrows the live canvas and retracts the recorded ring glyphs into the sphere. On close the same world resumes, including its original orbital state. Navigation while suspended closes pool first, then repairs before switching route. Disassemble retains its existing repair-first path. The zero-gravity lattice scales with sphere radius relative to the captured source, rather than changing the number of glyphs abruptly. Hidden history is display-none after folding, inert throughout gravity; no pointer hit targets, and the physical floor uses the full reserved document height instead of subtracting the former footer. Eric replaces editorial in both languages, merging the prior author and profile repair tracks into four agents. The core name, portrait and sphere are repaired individually first; ordinary work is batched. Repair pointers use their actual world coordinates and may go offscreen above/below instead of sticking at the edge. The brand uses the route-restore contract for home at scroll zero. Tests updated for live world identity, prompt hitbox, floor, four repair agents and home entry. Prior fa3933b build/unit and smoke passed; regression stopped on a short-lived engineering typing phase in WebKit (test now also accepts completed work). New CI and actual device visual review required.

## Follow-up: motion evidence, not just endpoint identity

Baseline fe1edea: build/unit passed; smoke stopped at the obsolete Chinese brand accessible name (changed to 首頁頂端); interaction regression passed persistent ball, gravity repair, portrait, permissions, billiards responsive, terminal transmission and builders on both engines, then timed out at shell clear. The full transition matrix did not run. Corrected the stale selector and read the actual native input at submit, handling clear explicitly rather than retaining a previous response. The precise cause of the previous clear failure is not yet established. Pool summon no longer has a fixed minimum 330 ms wait and retains the currently displayed background opacity/mask during acquisition. Both camera directions ease brightness from/to the actual source and protect only actual visible foreground glyphs. Exact endpoints capture the whole source including ring and glyph margins; ring glyphs retract only once instead of overlapping the cropped original. New early CI script exercises normal-motion billiards in home, AI, weekly and all four gravity states on Chromium/WebKit, records entry/exit screenshots and samples camera/pose/light/identity. These measurements are not visual certification of every trajectory or a real device frame-rate test. Remaining risk includes split, interrupted scene capture, offscreen rigid-ball entry, real GPU generation and viewport resize during transitions. New CI pending.

## Gravity mobile keyboard docking (2026-12-04)

The gravity footer and AI composer now consume the same `terminal-viewport.ts` measurement and CSS bottom variable. VisualViewport resize and scroll events, plus gravity input focus changes, update the dock. While a coarse-pointer terminal is focused and the keyboard has reduced/panned the visible viewport, the scroll lock does not fight native focus panning; the simulation camera remains at its captured position. Closing the keyboard restores the normal anchor and scroll lock. The new test injects visual viewport height/offset events in Chromium and WebKit, checking the actual footer/input position, hit target, focus, draft and world identity across all four gravity modes. This emulates viewport readings, not an actual iOS keyboard. Also corrected the matrix runner's undefined `v` argument (the previous 8b7287d run passed build, smoke, and interaction tests through gravity-zoom, then failed before the matrix could start). New CI and real phone verification pending.

## Persistent builder parking (2026-12-04)

Four builders now mount with App rather than with the first text task. Each starts at a distinct upper-right berth below the header, moves from that location to visible work, and returns along an eased path when work completes, scrolls out of view, or unmounts. A new visible task can interrupt the return from its current position. Parking is compact and deterministic, including when no free text gap is found; labels remain pointer-transparent, and the viewport/keyboard events reposition the berths. Normal route navigation does not remove or recreate workers, including routes without BuildText. Existing reduced-motion suppression and gravity/secret-scene ownership remain. Updated builder regression asserts four persistent nodes, continuous return, visible parking during resize, and route handoff. Latest CI not yet run; prior ec01a70 build/smoke passed but interaction stopped in gravity-zoom at line 27, before the matrix. No claim of completed full-suite verification.

## Builder-driven physical navigation (2026-12-04)

Normal navigation now lifts visible original DOM blocks into fixed viewport coordinates, with empty measured layout reservations and preserved visible slices. Each semantic role carries its group in one parallel lane (Eric left, engineering right, nursing down, academia up); the cursor travels to its grip before the group moves. Outgoing groups reach beyond the viewport before commit. Incoming groups start beyond the viewport, and original nodes restore their styles/layout after placement. No screenshot copy, opacity disappearance or independent fake cursor. Reversal retains the actual translated positions; the app-owned worker lease pauses typing while moving material, then releases the same workers to return or resume. AI uses profile/engineering, writing profile/engineering/research; offscreen home typing tasks remain unchanged. Eager profile interface removes the lazy fallback swap; model engine/weights remain opt-in. The persistent ball retains its quaternion while the route moves, including during token flow. The shared input/header are excluded. Scene chrome retains its existing clipping primitive. Added normal-motion browser checks for actual offscreen coordinates, ownership, pose and original DOM identity. New CI and real-device visual quality are unverified.

## Portrait subtitle rewrite (2026-12-05)

Clicking the portrait rewrites the subtitle together with the name. Both lines use the same erase, pause and write phases and end together (`src/rewrite-text.ts`, started from `changeName` in `src/profile-identity.tsx`). A second click retargets from the text on screen, including a half-scrambled role phrase. The covered subtitle has an English and a Chinese phrase (`這不是工程師`) and follows the language switch; a language change during a rewrite settles it in the new language. Reduced motion switches instantly. Verify with the subtitle assertions in `scripts/test-hidden-polish.mjs` and the pure checks in `scripts/verify-hidden-worlds.mjs`. The first CI run of this change failed once in `test-route-builders` on WebKit (page closed during the phone run); desktop passed and the route code does not read the subtitle.

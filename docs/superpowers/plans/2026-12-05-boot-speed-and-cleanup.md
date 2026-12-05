# Boot speed and cleanup Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Shrink the main JS chunk without any change in look, motion or interaction, and remove unused tracked files.

**Architecture:** Post metadata becomes a build-time virtual module (eager, tiny). Post bodies move to one lazy chunk that starts loading at boot. Routes that render bodies wait for it inside the existing "out" transition. Billiards and the oracle scene load lazily, prefetched after first paint; the scene's existing "locate" loop waits for them.

**Tech Stack:** Vite 6, React 18, TypeScript, Playwright (CI).

**Spec:** `docs/superpowers/specs/2026-12-05-boot-speed-and-cleanup-design.md`

## Global Constraints

- No visible change: same DOM, text, tooltips, animations, timings.
- No interaction may wait on the network when the chunk could already be cached.
- Home page "tail weekly" rows must render on first paint with the same titles and `title` tooltips.
- Draft / `publish_on` filtering stays a runtime check against today's UTC date.
- Git history is not rewritten.

## Review Focus

- Deep link to `#/writing/<slug>` or `#/weekly` on a cold load: page must render the full article / search, no empty body.
- Typing `cat weekly/<slug>.md` in the hidden terminal right after load: must print the body.
- Body chunk fails to load (offline): routes must still commit, not hang.
- Billiards summoned within the first second after load: scene must still open with its normal animation.
- Language switch en↔zh on Weekly: search must cover both languages' bodies.

---

### Task 1: Cleanup

**Files:** delete `.taste-skill/`, `.agents/`, `skills-lock.json`, `assets/`, `avatar.png`, `public/avatar.png`, `public/desk.png`, `src/components/JawAnimation.tsx`, `src/components/index.ts`; modify `.gitignore`, `HANDOFF.md:219`.

- [ ] Delete, add `.taste-skill/`, `.agents/`, `skills-lock.json` to `.gitignore`, fix the HANDOFF line.
- [ ] `npm run build` passes. Commit.

### Task 2: Post index + lazy bodies

**Files:**
- Create: `src/post-parse.ts` — `parseFrontmatter`, `excerptOf` (moved from `posts.ts`, unchanged).
- Create: `src/post-index-plugin.ts` — Vite plugin, virtual module `virtual:post-index`.
- Create: `src/post-bodies.ts` — the two eager `?raw` globs, exports `{en, zh}` maps path→body.
- Modify: `src/posts.ts`, `src/hidden-helpers.ts`, `src/App.tsx`, `src/main.tsx`, `src/virtual-shell.ts` (if needed), `vite.config.ts`, `src/vite-env.d.ts`.
- Test: `scripts/test-post-index.mjs`.

**Interfaces:**
- `virtual:post-index` default export: `{en: IndexEntry[], zh: IndexEntry[]}`, `IndexEntry = {path, slug, meta: Record<string,string|string[]>, excerpt: string, minutes: number}`.
- `posts.ts` adds: `postsReady: Promise<void>`, `postsLoaded(): boolean`, `viewNeedsPosts(view: string): boolean` (true for `weekly` and `post:<slug>` not starting with `post:.`). `Post` gains `minutes: number`. `getPosts`/`getPost` keep signatures; `body` is `''` until loaded.
- `hidden-helpers.ts` adds `dateNoteMinutes(date, minutes, lang, now?)`; `dateNote` delegates to it.

- [ ] Test: for every post in both languages, index `slug/meta/excerpt/minutes` equal the values computed from the full file by the old code path.
- [ ] Implement; App home/weekly/post `dateNote` calls use `p.minutes`; `commit` in route `go()` waits on `postsReady` (`.catch` → still commit) when `viewNeedsPosts(to)`; `main.tsx` awaits `postsReady` before first render only when the start view needs posts.
- [ ] Build: main chunk smaller, a separate `post-bodies` chunk exists. Commit.

### Task 3: Lazy billiards and oracle scene

**Files:** Modify `src/secret-scenes.tsx`.

- [ ] Module-level loader `loadScenes(): Promise<void>` importing `./billiards.js` and `./oracle-split.js`; call it after first paint (`requestIdleCallback`, fallback `setTimeout`) and on `activate`.
- [ ] The `locate` loop only starts the scene when the modules are loaded (keeps looping otherwise, inside its existing 3.5 s window).
- [ ] Build. Commit.

### Task 4: Verify

- [ ] Compare chunk sizes before/after.
- [ ] Run node tests from CI, and browser tests (`test-browser`, `test-transition-matrix`, `test-motion-continuity`, `test-persistent-ball`, `test-billiards-responsive`, `test-route-builders`, `test-terminal-transmission`) against the built site, before and after.
- [ ] Screenshots before/after: home, weekly, a post.
- [ ] Push branch, open PR.

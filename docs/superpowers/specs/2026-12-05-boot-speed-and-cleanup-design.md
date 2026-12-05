# Boot speed and repo cleanup — design

Date: 2026-12-05

## Intent

Make the site boot faster. Keep every function, look, animation and interaction the same.
Make the repo clean.

## Goals

- Smaller main JS chunk, so first paint comes sooner.
- No change to how anything looks or behaves.
- Remove tracked files that the site does not use.

## Non-goals

- No redesign, no new features, no refactor of the dense one-line style.
- No change to the local AI runtime (it is already lazy).

## Anti-goals (failure even if it "works")

- Any animation or interaction that waits on the network when the user triggers it.
- A visible fallback, flash or blank frame during a route transition or scene.

## Findings

Main chunk: 790 KB raw / 293 KB gzip. About 300 KB of its source is the raw
Markdown of all posts (both languages), loaded eagerly by `src/posts.ts`.
Billiards (+engine, camera) and the oracle split scene add about 70 KB more.
These only appear on the Weekly/post routes or in secret scenes.

## Approaches

1. **Preload only** (fonts, portrait). Very safe, small gain.
2. **Split route-only code, prefetch it right after first paint, and make every
   trigger wait for the already-prefetched module** — chosen by Eric. Large gain.
   Interactions do not wait in practice because the chunks are already in cache
   when the user acts.
3. **Lazy per-post bodies with a metadata index.** Biggest gain, but changes the
   search and shell code paths. Rejected: too much behaviour risk.

## Design (approach 2)

- **Posts:** move the eager globs into a separate chunk. `posts.ts` starts loading
  it at module start, exposes `postsReady`, and keeps its synchronous getters.
  - Change during implementation: the home page lists the latest posts (title, date,
    reading-time tooltip) on first paint. So a build-time index (`vite-post-index.ts`,
    module `virtual:post-index`) carries frontmatter, excerpt and reading time eagerly.
    Only bodies are lazy. `postsReady` never rejects; on failure bodies stay empty.
  - The first render waits for `postsReady` only when the start route is Weekly or a post.
  - A route change to Weekly or a post waits for `postsReady` during the existing
    "out" animation, before commit. So the "in" animation never shows a fallback.
  - Shell commands that read posts wait for `postsReady` (already resolved in practice).
- **Billiards and oracle split:** load with dynamic `import()` from `secret-scenes.tsx`.
  Prefetch both right after first paint. The scene trigger awaits the module before
  it starts its animation.
- **Stay eager:** eight-ball, persistent ball, cursor trace, build agents, route
  assembly, profile identity, hidden layer, gravity sensor — everything on the home
  page or in an instant interaction.

## Cleanup

Delete: `.taste-skill/`, `.agents/`, `skills-lock.json`, `assets/` (4 unused photos +
credits), root `avatar.png`, `public/avatar.png`, `public/desk.png`,
`src/components/JawAnimation.tsx`, `src/components/index.ts`. Add tool folders to
`.gitignore`. Update the `HANDOFF.md` line that mentions those folders.
Git history is not rewritten unless Eric asks (it needs a force push and cannot be undone).

## Verification

- Build, compare chunk sizes before and after.
- Run the repo's existing test scripts (transitions, motion continuity, gravity, ball).
- Before/after screenshots of home, Weekly, a post, and a secret scene.

## Delivery

A branch and a pull request on `EricTung1007/portfolio`. Eric merges.

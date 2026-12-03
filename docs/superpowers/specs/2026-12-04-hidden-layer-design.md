# Hidden layer: design

Status: approved by Eric in chat on 2026-12-04. Size: a project (many small parts).

## Intent

The surface stays as it is: calm, paper, terminal grammar, one eight ball.
Behind it, a visitor who pokes, waits, prints, opens DevTools or reads the source finds
small things that belong to this site: nursing, Magritte, the eight ball, the terminal.
A visitor who finds nothing loses nothing.

## Goals

- Every detail comes from real state: the visitor's clock, moon, timezone, page, bytes, scroll.
- Every trigger is ordinary (double-click, wait, print, type a word, hover).
- Every detail has a keyboard path and respects reduced motion.
- No new dependency. No network request. No tracking. Local storage holds reading position only.

## Non-goals and anti-goals

- No visible new controls on the default screens.
- No fake activity or fake progress. No sound. No permission prompts.
- A detail never blocks the CV, navigation, the eight ball or the chat.

## Approaches considered

1. One module per detail, wired into each component. Clear, but touches many files and repeats listeners.
2. **One `HiddenLayer` component plus a pure helper module.** Global listeners live in one place.
   Only the details that must sit inside a view (portrait, footer, article end, print sheet, 404) are small components.
   Chosen. It keeps diffs small and the helpers testable in Node.
3. A plugin or event bus. More machinery than 20 small details need.

## The details

| # | Detail | Trigger | Source of truth |
|---|---|---|---|
| 1 | SBAR handover | type `sbar` | `knowledge.json` |
| 2 | Night line in footer | local time 00:00-04:59 | visitor clock |
| 3 | Son of Man portrait + name retype + caption | double-click portrait (Enter on keyboard) | user artwork |
| 4 | Print as a handover sheet | print | `knowledge.json` |
| 5 | Favicon follows theme; tab title when hidden | theme / tab switch | DOM state |
| 6 | Moon-phase theme button | always | computed from date |
| 7 | Build info | click last footer line | commit, date, Resource Timing |
| 8 | Keys: `?` help, `g w`, `g h`, `g a`, `j`/`k`, `:` | keyboard | n/a |
| 9 | Not-found terminal page with did-you-mean | unknown `#/route` | edit distance |
| 10 | 5/12 nurses line; 21/11 Magritte portrait default | visitor date | calendar |
| 11 | `EOF` + FNV-1a checksum of the article | end of article | article text |
| 12 | Relative date and read time | hover date | post data |
| 13 | `/humans.txt` | open the file | static |
| 14 | Ball instrument | hold `d` over the ball | quaternion in `data-q` |
| 15 | Detected device | click brand 3 times | `deviceFilename()` |
| 16 | Verified answers: Magritte, 42 | ask in Local AI | `desk-answers.ts` |
| 17 | `8` rolls the ball | key `8` on home | existing `roll` prop |
| 18 | Terminal too small | viewport < 280x180 | viewport |
| 19 | Time zone overlap | hover/focus email in footer | `Intl` |
| 20 | Resume reading | return to an article | localStorage |

## Left to the builder

Wording of small strings, exact timings, CSS values. Choices are marked in code comments only when not obvious.

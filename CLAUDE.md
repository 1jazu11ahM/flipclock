# CLAUDE.md — Flip (flip clock + Pomodoro)

Notes for Claude. Read this before changing anything in this repo.

## Who this is for

Flip is Ijaz's own flip clock and Pomodoro study timer. He uses it on his iPad (Home Screen app) and as an installed Chrome app on his laptop. He owns this repo.

- Call him Ijaz. Write in plain, simple English and explain what changed and why in a few lines. He is learning to code, so no jargon without a short explanation.
- He wants changes done, not plans. Don't ask "should I?" for normal work.

## Permissions

Without asking first: edit any file, commit, and push to `main` (this repo has no pull-request flow yet; each push goes live).

Ask first before you:

- Force-push or rewrite history on `main`.
- Change the Supabase database (tables, policies, SQL that writes data), sign-in settings, or secrets.
- Delete user data, or remove a feature Ijaz didn't ask to remove.
- Change anything outside this repo (QuizCraft lives in `1jazu11ahM/studydeck` and shares the Supabase project).

## How to make a change

0. Read the top of `CHANGES.md` to see what other chats changed recently.
1. Start from the newest `main` (`git pull`).
2. Make the change.
3. Run `python3 tests/smoke.py` (about 10 s), plus `python3 tests/cycle.py` if you touched the timer. Fix what you broke.
4. Keep the notes current in the same commit:
   - Add one line at the top of `CHANGES.md` (`- YYYY-MM-DD — what changed`).
   - If you moved, added or removed a file, or changed how something works, update this file. Update `README.md` for user-facing features.
5. Commit and push to `main`, then tell Ijaz in a few lines what changed.

GitHub Pages serves `main` at https://1jazu11ahm.github.io/flipclock/ a minute or two after a push. The iPad and Chrome apps pick up the new version the next time they're opened (sometimes it takes a second reopen).

## Where things are

- **No build step.** `index.html` holds the page's HTML (all panels and pop-ups) and loads `css/app.css` and the files in `js/` with plain `<script src>` tags, **in order** (shared global scope, `'use strict'` at the top of each file). Code that runs at startup can only use names from its own file or earlier files. Functions called later (on clicks, timers) can live anywhere. `tests/smoke.py` fails if anything breaks at startup.
- `js/` — one file per area, in load order:
  | File | What's in it |
  |---|---|
  | `core.js` | `$`, settings `S` (defaults in `DEF`, saved as `flip.settings`), `THEMES`, date/format helpers (`fmt`, `dayKey`, `two`, `esc`), `toast()` |
  | `flip.js` | flip cards: `makeCard`, `setCard` (the flip animation), `buildLayout`, `size()` (fits cards to the screen) |
  | `sound.js` | audio unlock, start sound (`playStartSound`, setting `startSound`), the 7 end sounds (`SOUNDS`, `playSound`), `scheduleEndSound()` (plays on time even in a background tab), `resyncEndSound()` (run every second: re-times the end sound if the audio clock slipped), `endSoundOnTime()` (at 00:00, play now if the scheduled one would be late) |
  | `wake.js` | keep the screen awake (Wake Lock) |
  | `log.js` | study log `LOG` (`flip.log`), deletions `DEL` (`flip.del`), `logFocus()`, `secsOn()`, `markMeta()` |
  | `timer.js` | Pomodoro state `P` (`flip.pomo`), `start/pause/reset/nextPhase/complete`, `freshCycle()` (new cycle after a long gap) |
  | `render.js` | `render()` draws Clock or Pomodoro mode, `loop()` |
  | `ui.js` | mode tabs + swipe, main buttons, auto-hide (`poke()`), `openSheet()` |
  | `stats.js` | Stats panel (`renderStats()`) |
  | `subjects.js` | My subjects list and the subject picker |
  | `notes.js` | "What did you cover?" session notes |
  | `exams.js` | exam dates and countdown cards |
  | `sync.js` | Supabase sign-in and sync (`SB_URL`, publishable key, `POMO_KEYS` = settings that sync) |
  | `settings.js` | Settings panel: steppers, toggles, themes, sound picker, volume |
  | `boot.js` | keyboard shortcuts, iPad gesture fixes, service worker, first draw, the 1-second tick. **Loaded last.** |
- `css/app.css` — all styles. Themes are `[data-theme="…"]` blocks near the top (`night` = Nightwatch, the Batman-style one).
- Formatting: Prettier (`.prettierrc.json`). After editing, run `npx -y prettier@3 --write "js/*.js" css/app.css sw.js`.
- `sw.js` — offline support. Network-first, so updates show right away. **When you add, rename or remove a file in `css/`, `js/` or `icons/`, add it to `SHELL` and bump `CACHE`** (`smoke.py` fails if `SHELL` is missing a file).
- `icons/` — app icons (`icon.svg` is the source: gold bat split across a flip card). `manifest.webmanifest` points here.
- `supabase/setup.sql` — creates the `flipclock` table + row-level security. Run once in Supabase → SQL Editor.
- `README.md` — user-facing feature list. `CHANGES.md` — one line per change, newest first.

## How the data works

- Everything is saved in the browser (`localStorage`): `flip.settings`, `flip.pomo`, `flip.log`, `flip.del`. Safari, the iPad Home Screen app and Chrome each keep their own copy until he signs in.
- **Sync** (signed in): one row per user in the Supabase table `flipclock` (`user_id`, `data` jsonb). `merge()` in `sync.js` joins sessions by id (newest `m` wins, `DEL` removes), and takes the newer `meta` (subjects, exams, goal, Pomodoro settings) by `metaM`. Theme, 24h, seconds and auto-hide are per device on purpose.
- Supabase project ref `qwhdrdbryslzpjoewvli` (shared with QuizCraft, **separate table**, never write to QuizCraft's `docs` table: its sync treats every row there as a flashcard set).
- Google sign-in needs `https://1jazu11ahm.github.io/flipclock/` in Supabase → Auth → Redirect URLs. In the iPad Home Screen app, email sign-in works best.

## Design rules (from Ijaz)

- Stylish, minimal, iPad-first; must also work with a mouse (cursor never hidden; mouse movement shows the controls).
- Nightwatch theme: night skyline, searchlights, his bat logo on the moon. No DC/Batman trademark logo.
- While the Pomodoro is running, only the flip cards and progress line stay on screen; when it's stopped, nothing hides.
- Swipe left/right switches Clock ↔ Pomodoro.
- No import links (removed on purpose).

## Tests

Python + Playwright, no network needed (Supabase is stubbed).

| Test | Covers |
|---|---|
| `tests/smoke.py` | opens the app on iPad + desktop, both modes, every panel and pop-up, every theme and toggle; fails on any JS error; checks `sw.js` lists every file |
| `tests/cycle.py` | fresh cycle after a long gap (the Dec 1 bug), short gaps keep the cycle, timers that ended while the app was closed, the setting |

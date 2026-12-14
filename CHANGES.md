# Changes

One line per change, newest first, so any chat can see what other chats changed.
Format: `- YYYY-MM-DD — what changed, in plain words`. Add your line in the same commit.

- 2026-12-14 — Start sound when the timer starts or resumes (new toggle). Fixed the late end-of-focus sound: the scheduled sound is re-checked every second and re-timed if the audio clock slipped; if it would still be late, it plays right at 00:00 instead
- 2026-12-01 — Restructured like QuizCraft: css/app.css, 15 files in js/, icons/, supabase/; CLAUDE.md, CHANGES.md and tests (smoke, cycle). Looks and works the same
- 2026-12-01 — New study session after a long gap: the cycle restarts at Focus 1 after 1 hour (Settings → Start a fresh cycle after); timers that ended while the app was closed are logged quietly
- 2026-11-29 — 7 end sounds with preview + volume; the end sound is scheduled ahead so it plays on time in a background tab
- 2026-11-29 — Mouse cursor always visible; moving the mouse shows the controls
- 2026-11-22 — Pomodoro settings sync across devices
- 2026-11-22 — Session notes, exam countdowns, Supabase cloud sync (table `flipclock`)
- 2026-11-22 — Swipe between Clock and Pomodoro; controls hide only while the timer runs
- 2026-11-22 — Study tracking: subjects, daily goal, 7-day chart, streak, recent sessions
- 2026-11-22 — Nightwatch theme (bat on the moon) and the flip-card bat app icon
- 2026-11-22 — First version: flip clock + Pomodoro for iPad

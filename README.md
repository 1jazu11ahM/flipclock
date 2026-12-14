# Flip — Clock & Pomodoro

A flip clock with a Pomodoro study timer and study tracking, made for iPad (also works as a Chrome app on a computer).

**Live:** https://1jazu11ahm.github.io/flipclock/

## Features

- **Flip clock:** 3D split-flap cards, 12/24h, optional seconds, day and date; fits portrait and landscape
- **Pomodoro:** focus / short / long breaks, session dots, progress bar, auto-start options
- **Fresh cycle:** after a long break (default 1 hour) the next session starts again at Focus 1
- **Focus view:** while the timer runs, only the clock and progress line stay on screen until you tap or move the mouse
- **Swipe** left/right to switch between Clock and Pomodoro
- **Start sound:** a short "go" sound when you start or resume the timer (Settings → Sound when timer starts)
- **7 end sounds** with preview and volume; plays right on time, even in a background tab
- **Study tracking:** subjects, daily goal ring, 7-day chart, streak, recent sessions with notes
- **Exam countdowns** per subject
- **Cloud sync** with Supabase (same account as QuizCraft): sessions, notes, subjects, exams, goal and Pomodoro settings
- 7 themes, including **Nightwatch** (night skyline, searchlights, bat on the moon)
- Keeps the screen awake while a timer runs; works offline; Add to Home Screen for a full-screen app
- Keyboard: Space start/pause · R reset · S skip · C/P switch mode · T stats

## Setup (once)

1. GitHub → Settings → Pages → Deploy from a branch → `main` / root.
2. For sync: run `supabase/setup.sql` in Supabase → SQL Editor. For Google sign-in, add the live URL to Supabase → Authentication → URL Configuration → Redirect URLs.

## For developers

See `CLAUDE.md` for how the code is organized and `CHANGES.md` for recent changes. Tests: `python3 tests/smoke.py` and `python3 tests/cycle.py`.

# PROJECT PSYCHO

### Your Knee Rehab. Your Discipline. No Excuses.

A fully functional, interactive rehabilitation reminder and exercise-tracking PWA built around one philosophy:

> *“You don’t need motivation. You need a system that refuses to let you forget.”*

Dark navy / electric-blue premium UI, mobile-first, with a sarcastic streak.

## Features

- **Dashboard** — responsive app shell (desktop nav + mobile bottom nav), animated progress ring, % complete, remaining, next exercise with live countdown, streak, sessions, consistency score, XP/level, upcoming reminders, and the **PSYCHO COACH** escalating sarcasm feed.
- **Exercise builder** — create completely custom exercises (name, instructions, sets, reps, hold, work/rest durations, estimated time, reminder frequency, image/video URLs, notes, active/paused). Edit, duplicate, pause/resume, delete, and drag-to-reorder.
- **Preloaded ACL programme** (Initial Phase chart): Heel Props, Quad Sets, Straight Leg Raises, Heel Slides, Glute Bridge, Ice Therapy — each fully editable, pausable, schedulable. *Templates, not a prescription — your physiotherapist outranks this app. Never force painful movement.*
- **Programmes** — multiple saved templates, switchable active programme, create-from-active, edit exercise inclusions, delete.
- **Psycho Reminder System** — morning/afternoon/evening/custom slots, per-exercise and per-session tasks, overdue pulsing indicators, configurable re-nag interval and snooze, escalation Friendly → Sarcastic → Extremely Persistent → Final, and real browser notifications *where supported and granted* (see honesty notes in Settings). Snoozed items stay **pending**.
- **Interactive timers** — start/pause/resume/reset, countdowns, rest timers between sets, automatic set transitions, big rep counter (+/−), completion sound (WebAudio), vibration where supported, and an honest “did you complete it pain-free?” check (Yes / Partial / Stopped due to pain) before XP is awarded.
- **PSYCHO MODE** — full-screen one-exercise-at-a-time guided session with next-up queue, live session progress, rotating motivation, and an optional **Session Lock** that asks before you bail — with an always-available emergency exit. It never traps you or your phone.
- **Gamification** — XP, levels, daily streaks, weekly challenges, achievements (FIRST BLOOD, THREE-DAY WARRIOR, NO EXCUSES, REHAB MACHINE, CONSISTENCY KING, 100 CLUB), personal records, confetti. Rewards consistency and safe adherence only — never exercising through pain or exceeding prescriptions for points.
- **Progress tracker** — daily %, last-7-days chart with week-over-week comparison, monthly calendar, total sessions/completions, pain & swelling check-ins with trend chart, daily notes, full history.
- **Daily schedule** — fully editable slots (label, time, enable, per-slot exercise selection).
- **Settings** — notification permission + honest status, reminder/snooze intervals, sound, vibration, auto-next, dark/light theme, JSON export/import backup, reset progress / reset everything.
- **Persistence** — everything lives in `localStorage` (survives refresh/reopen) plus exportable backups. PWA manifest + service-worker app-shell cache for installability/offline shell.

## Run it

No build step. Any static server works:

```bash
# Python
python -m http.server 8000
# then open http://localhost:8000

# or Node
npx serve .
```

> Notifications via the service worker require `http://localhost` or HTTPS hosting — opening via `file://` still works fully in-app, but browser notifications are limited by the OS/browser. The app says so in Settings instead of pretending.

## Tech

Vanilla HTML/CSS/JS (zero dependencies), `localStorage` database, Web Notifications + Service Worker, WebAudio beeps, `navigator.vibrate`, SVG/CSS charts and progress rings.

## Medical disclaimer

PROJECT PSYCHO is a habit/reminder tool. The preloaded ACL exercises are templates from the supplied rehabilitation chart, not medical advice or a prescription. Follow your surgeon/physiotherapist, exercise only within your permitted pain-free range, and seek professional advice for sharp pain, instability, or rapidly increasing swelling.

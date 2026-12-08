# CourtCoach — plain-file build

The whole app is plain files. No build step, no server code, no account.
Your team, sources, and reports are saved in the browser's local storage
on the device you use it on.

## Run it

Option 1 — just open it:
Double-click `index.html` (or open it in any browser).

Option 2 — serve it locally (recommended, closest to the hosted app):

```
cd courtcoach-code
python3 -m http.server 8000
```

Then open http://localhost:8000 in a browser or on your phone
(same Wi-Fi: use your computer's local IP instead of `localhost`).

## Files

- `index.html` — every screen and panel
- `styles.css` — the instrument-panel look (near-black, neon-red arcs, corner brackets), court, timers
- `js/shell.js` — navigation + motion layer: radial hub (Home), ring-split screen frame,
  swipe between pages, arc drawer with A–Z scrubber, dock (React + Framer Motion)
- `js/fx.js` — motion for the parts app.js draws: tap feedback, the half-circle dial
  (drill timer + opening), docked-timer gauge, drag-to-dismiss sheets, unfolding lists
- `vendor/` — React 18, ReactDOM, Framer Motion 11, htm (saved locally: still no build step, works offline)
- `fonts/` — Rajdhani (labels and numerals)
- `js/data.js` — roster, drills, call-outs, evaluation sentences, rules
- `js/evaluator.js` — the position-evaluation logic (see BUILD-NOTES.md)
- `js/coach.js` — Ask Coach + Brief text generation (local module)
- `js/app.js` — state, navigation, timers, court, roster, The Brief

## How it moves

- **Home** is a circular hub. Tap a ring icon: the ring turns it to the top and the
  centre morphs into its live preview. Drag around the hub to turn it (a red arc follows
  your finger; release snaps to the nearest icon). Tap the centre to open it — the ring
  grows past the screen edges and its arcs become the frame of the page.
- **Swipe left/right** on a page to move Evaluator ↔ Court ↔ Practice ↔ Ask Coach.
  Back arrow, the Home button, or the phone's back gesture collapse it into the hub.
- **Swipe up from the dock** for the drawer: your team and every drill along a curved arc.
  Drag along it, scrub A–Z on the right edge, tap a kid for their card or a drill to start
  its timer. Swipe down to close.
- The drill timer is a half-circle dial; sheets drag down to dismiss.

## The four pages

Evaluator (first in the bar; the roster lives on this page, with the
evaluation directly under it) · Home (the app opens here, on the
court) · Practice · Ask Coach

Everything is yours: edit the files, host them anywhere static files can
live, or zip the folder and hand it to any developer.

## AI (js/ai.js)

Ask Coach, the Brief chat, Audio Brief and Reports go through one AI layer that tries three engines in order:

1. **Claude (cloud)**: used when the app runs as the hosted Claude artifact. No API key lives in the code.
2. **On-device model**: Chrome's built-in model (LanguageModel API), used only when the browser already has it. Nothing leaves the phone.
3. **Offline guide**: the local knowledge in coach.js. Always available.

"Private" on the Ask Coach page skips the cloud. Each answer is labelled with the engine that wrote it. The mic uses the host's dictation when it is offered, otherwise the browser's speech recognition. The Position Evaluator is still the local formula in evaluator.js.

## Practice builder, speaking timer, hero plays (December update)

- **Practice page** builds today's **Mission** — a named practice with a Team Code the kids shout and one Mission Focus — split into phases (45 / 60 / 75 min, Mixed or one skill): warm-up → small-sided games → water → classic (Knockout, Around the World, P-I-G, 11) → hero play → Sandlot 3-on-3 → huddle. Tap a phase for its cue, animated diagram, Green/Blue/Black levels and points; ↻ swaps a game. Diagrams, the phase rail and Court mode use the same dial ticks and neon style as the hub.
- **Timer** counts to an end time (stays right when the phone sleeps), calls each phase and cue, calls warm-up moves, says "30 seconds", beeps and buzzes at zero, then moves on by itself after 6 s (tap *Stay here* to hold). Screen Wake Lock keeps the screen on. **Court mode** shows huge digits for across the gym. Voice can be turned off.
- **Evaluator** adds a one-line attitude note per kid. Placement is still CourtCoach's own logic (same picks → same spots); the AI then writes each kid's why, what to work on (naming a practice game), an attitude tip and a team summary. Only jersey numbers go to the AI.
- **Hero plays**: each kid names his hero; the AI turns it into a 3-step play on one of five shapes (give-and-go, backdoor, fast break, pick and roll, post up). Only the hero's name goes to the AI. Offline, a keyword map picks the shape.
- **Drive briefing**: a ~2-minute spoken summary of today's mission, played through the Audio Brief player.
- **Team settings**: team name, team colour, share code, rules, and backup to / restore from a file (everything is saved only on this phone).
- **Navigation**: the dock is the only way to the four pages; the ring holds actions (Start Mission, Warm-up, Hero Plays, Drive Briefing, The Brief, Sideline Fixes, Team). The splash shows once a day and a tap skips it. The drawer handle is labelled "Team · Games".
- The warm-up is CourtCoach's own routine built from the kinds of moves in SHRed Basketball and FIFA 11+ Kids — not either official program.

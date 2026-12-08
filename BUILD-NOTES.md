# BUILD NOTES — plain-file CourtCoach vs the hosted app

Rebuilt 2026-12-08 from the settled spec (PRODUCT-RECORD.md + the
decisions made 2026-12-07/08). Everything below is honest about what
matches, what differs, and what is stubbed. Nothing here is presented as
something it isn't.

**Update 2026-12-08 — Audio Brief playback fixed:** Listen now actually
speaks on iPhone Safari. speak() fires synchronously inside the tap
handler (iOS silently refuses speech started later/async), any stuck
queue is cancelled first and resume() un-wedges iOS's paused state,
the Brief is read as sentence-size utterances queued in order (one
long utterance silently dies on iOS), and a real English voice is
picked from getVoices() — warmed up on load and on voiceschanged,
since the list is empty until then. Pause/Resume/Stop track the real
state (Pause remembers the sentence; Resume re-queues from it) with a
"sentence X of N" status line, and a voice error puts the button back
to Listen with an error line instead of a fake "playing" state. It is
still the device's built-in speech voice — a static file has no TTS
service to call; that would need a server + an API key (see stub 3).

**Update 2026-12-08 — App opens on Home:** the app no longer starts on
the Evaluator page. After the splash it lands on Home (the court). The
Evaluator stays a normal page and remains first in the bottom bar
order (Evaluator, Home, Practice, Ask Coach) — it just isn't the
start screen.

**Update 2026-12-08 — Team + Evaluator merged:** the Team page no longer
exists. The roster (full management) now lives at the top of the
Evaluator page, with the evaluation flow directly under it — one page,
one flow: team in → evaluate → placed. The bottom bar is four tabs:
Evaluator, Home, Practice, Ask Coach. Labels fixed in the same pass:
"Parent view" / "Parent Share" are now "Parent or guardian view" /
"Parent or guardian share" everywhere they appear.

**Update 2026-12-08 — Interface re-skin + new navigation:** the look and
the navigation were rebuilt to an instrument-panel style (near-black,
neon-red arcs, angled corner brackets, circular icons). No feature, data or
logic in data.js / evaluator.js / coach.js / app.js changed. What changed:
- Home is now a radial hub (8 ring icons: Court, Practice, Drill Timer,
  Ask Coach, The Brief, Sideline Fixes, Rules · Share, Evaluator) with a
  live preview in the centre. The court page is reached from the hub.
- The bottom bar became a dock (same four destinations, same order) with
  a swipe-up drawer of the team + all drills on an arc, A–Z scrubber.
- Pages open inside a ring frame; swipe left/right between them.
- The full-screen timer is a half-circle dial; the opening is the dial.
- index.html: the #tabbar nav was replaced by #shell; the timer and
  splash gained dial markup; emoji icons became line icons. Every
  element id app.js uses is unchanged.
- Animation libraries are saved in /vendor, so there is still no build
  step and nothing is fetched from the internet.

Two pre-existing app.js bugs found during the re-skin, fixed 2026-12-08:
- `defaultCourtPos()` returned `[x, y]` but the court reads `.x` / `.y`,
  so kids without a placement had no court position (their tokens piled
  at the court's top-left until "Place everyone"). It now returns
  `{x, y}`, and spots saved in the old shape are repaired on load.
- `shareCode()` used `h >> (i * 4)`, which went negative for hashes over
  2^31, so the code showed "undefined…" (it did for the demo roster). It
  now uses `>>>`. Codes that already worked are unchanged.

## Replicated

- **Four pages, bottom bar in order:** Evaluator (first in the bar; a
  real page, not an overlay; roster merged in), Home (the app opens
  here, after the splash), Practice, Ask Coach. Bottom bar always visible; every scroll area has bottom
  clearance so nothing is buried behind it.
- **Opening:** black NYT-style splash — "CourtCoach" centred with today's
  date under it — fading into the app.
- **Evaluator:** Height as one tap-order pass (tallest → shortest); per
  kid, per station (Shooting, Lay-ups, Passing, Dribbling), pick the one
  sentence that fits, skip allowed. Sentences are the decided sets —
  Andrew's own first two Shooting lines verbatim, the rest plain-worded
  from the researched real forms (Special Olympics assessment ladders,
  PE rubrics, tryout anchors). "Place everyone" writes try-first +
  also-try positions with plain-word reasons quoting the coach's picks,
  one thing to work on per kid, places the team on the Home court, and
  writes it all to the player cards.
- **Home:** hardwood half-court, dashed 1–5 spots, movable named jersey
  tokens (number + name together), tap a kid → his card. The Brief entry
  is the cream editorial card (serif title, hairline rule, one line,
  thin-ring arrow, ~64px).
- **Practice:** one timeline — "STATION PRACTICE · 65 MIN" over
  "Shooting · Lay-ups · Passing · Dribbling"; Call-outs strip directly
  under the header (Airplane / Skyscraper / Radar / Velcro, tap → the
  one-line meaning Andrew supplied); Skill Stations 2×2; 3-on-3 half
  court last, nothing after. Free throws is a drill inside Shooting;
  Dribble warm-up is a drill inside Dribbling. Every drill carries
  Coaching Points / How to Run / Equipment — no "Say this" line, no
  sentence repeated between sections. Picking a drill docks its timer in
  the top band; pulling the docked timer down (or tapping it) expands the
  same timer to the full black screen (Back / Pause / Next; Coach guide
  as a clean full takeover with the clock still visible in its header —
  never a sheet over the digits). Sideline fixes has one home: the
  pull-up sheet on Practice (the full-screen timer's button opens that
  same sheet).
- **Roster (on the Evaluator page):** per-kid remove, tap → card (edit
  name/jersey #, coach note, remove), Add form, "Start with my team —
  clear this roster" with a tap-again confirm, Parent or guardian view,
  Rules · Share (league rule presets + 6-letter share code). Player
  cards show position or plain "No position yet" — no evaluator links
  on cards.
- **The Brief:** Sources | Chat | Studio. Sources starts EMPTY — only
  what the coach adds (+ Source: file, photo, link, pasted text), stored
  on-device. Chat answers from the sources first. Studio: Audio Brief
  (any topic in the coach's own words → readable text + device speech)
  and Reports as the NotebookLM Create Report screen (Briefing Doc /
  Study Guide / Blog Post / Create your own; Generate now / later;
  saved reports readable in Studio).
- **Demo roster:** the same 9 demo kids (Nora #4, Quinn #7, Gemma #10,
  Rosa #12, Lila #15, Maya #22, Ava #24, Harper #29, Zoe #1), fully
  removable. NOTE: Harper's #29 and Zoe's #1 are read off the hosted
  app's court screenshots; the record names them without numbers.

## What differs / is stubbed — read this

1. **The evaluation is local, not live AI.** In the hosted app, "Place
   everyone" grounds the evaluation online at that moment (Andrew's
   order). A plain-file build has no server, so `js/evaluator.js` runs a
   deterministic on-device version of the same logic (guards weighted to
   dribbling+passing, wings to shooting+finishing, bigs to
   height+finishing; max two kids per spot). It does NOT make any
   network call and the code says so. The module's input/output shape is
   documented at the top of the file so a live AI endpoint can replace
   `evaluateTeam()` in one move.
2. **Ask Coach is a local knowledge module, not live AI.** `js/coach.js`
   answers from the researched fundamentals (BEEF, lay-up footwork,
   passing, dribbling, positions, USA Basketball 9–11 rules) with
   topic matching. It is labelled as a local module in the code. In the
   hosted app every question goes to a live AI; replace `coachAnswer()`
   with a fetch to an AI endpoint to match that.
3. **The Brief's chat, Audio Brief text, and Reports are generated
   on-device** from the same local module plus simple source matching —
   not by a live AI, and link sources are stored as the URL + the
   coach's note (a static page cannot fetch and read arbitrary websites;
   the hosted app fetches them server-side). Photo sources store the
   coach's description, not image analysis.
4. **Data lives in this browser's localStorage** on one device — no
   sync, no accounts, no server backup. Clearing browser data clears
   the team. The hosted app stores data server-side.
5. **Parent or guardian share is display-only here:** the 6-letter code
   and parent or guardian view are generated locally; there is no live
   link for parents and guardians (that needs a server).
6. **The docked-timer pull-down** is implemented on the timer element
   itself (pointer capture; >48px pull or a tap expands it) and the
   Practice page has no competing pull-to-close gesture — but, as with
   the hosted app, a literal finger drag can only be proven on Andrew's
   phone.
7. Demo-kid court positions and the exact wood tone are approximations
   of the hosted app's court, drawn fresh in CSS/SVG — same layout and
   behaviour, not pixel-traced artwork.

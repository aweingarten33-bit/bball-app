/* CourtCoach — coach.js
 *
 * LOCAL response module for Ask Coach and The Brief's text generation.
 * (Now the OFFLINE FALLBACK: js/ai.js tries Claude, then an on-device
 * model, and only uses this module when neither is available.)
 *
 * This is NOT a live AI. It is a small on-device knowledge module built
 * from the youth-basketball fundamentals research (BEEF shooting, lay-up
 * footwork, chest/bounce passing, dribbling control, USA Basketball
 * ages 9–11 guidance). It exists so the plain-file build works offline.
 *
 * In the hosted CourtCoach, every Ask Coach question goes to a live AI
 * grounded in the same research. To reproduce that here, replace
 * `coachAnswer()` with a fetch() to your AI endpoint that returns the
 * answer text — the UI does not care which one produced it.
 */

const COACH_TOPICS = [
  {
    keys: ["concussion", "head", "hit", "dizzy", "hurt", "injur", "bleed", "fall", "safety"],
    priority: 10,
    answer:
      "Safety first: if a kid hits their head, seems dizzy, confused, or says something doesn't feel right, stop them from playing immediately (CDC HEADS UP rule: 'When in doubt, sit them out'). Do not let them return the same day, tell their parent or guardian right away, and have a doctor clear them before they play again. For scrapes or twisted ankles: stop, ice, rest, and let the parent decide.",
  },
  {
    keys: ["shoot", "shot", "form", "beef"],
    answer:
      "Teach BEEF, close in. Balance: feet shoulder-width, knees bent. Elbow under the ball, in an L. Eyes on the rim, one target. Follow-through held — reach into the cookie jar and keep it there 2–3 seconds. The guide hand sits on the side of the ball only; it never pushes. Start 2–4 feet out and only step back after 5 good-form shots. The two-handed chest shove is the #1 bad habit at this age — fix it with one-hand form shots, guide hand behind the back.",
  },
  {
    keys: ["lay-up", "layup", "lay up", "finish"],
    answer:
      "Right side: dribble with the right (outside) hand, step right then left, jump off the LEFT foot, right knee up with the right hand — kids chant \u201CRight, left, up.\u201D Aim for the top corner of the backboard square, jump up not forward. Mirror everything on the left side. If they jump off the wrong foot or two feet, walk it with no ball first, then one step, then add the dribble.",
  },
  {
    keys: ["pass", "chest", "bounce"],
    answer:
      "Two hands on the sides of the ball at the chest, thumbs behind it. Step toward your partner, extend the arms, snap the wrists — finish palms out, thumbs down. Chest pass goes straight, chest to chest. Bounce pass is the same motion aimed down: one bounce about two-thirds of the way over, arriving waist-high. The receiver shows target hands and steps to meet the pass.",
  },
  {
    keys: ["dribbl", "handle", "ball handling"],
    answer:
      "Fingertips, not the palm — push the ball, don't slap it. Ball below the waist, knees bent, eyes up. Test eyes-up by holding up fingers while they dribble and having them call the number. Both hands: short blocks right then left, and make the return trip down the court weak-hand only. Dribbling in Place and Dribble Around the Cones are both on the Practice page.",
  },
  {
    keys: ["position", "where", "guard", "center", "centre", "forward"],
    answer:
      "Positions are spots, not identities, at this age — rotate everyone through every spot. As a starting point: the 1 brings the ball up and starts the play; the 2 scores from outside; the 3 does a bit of everything on the wing; the 4 plays near the basket, screens and rebounds; the 5 plays closest to the basket and rebounds. Run the AI Position Evaluator after a practice — it places each kid try-first plus also-try, so nobody is boxed in.",
  },
  {
    keys: ["practice plan", "practice", "session", "structure", "60", "long"],
    answer:
      "Today's practice is already planned on the Practice page: a warm-up, small-sided games for the skills, a classic like Knockout, sandlot 3-on-3 and a closing huddle where the kids shout the Team Code. Pick 45, 60 or 75 minutes and a focus, then tap Start the mission — the timer calls each phase out loud. Keep groups at 2–4 kids so nobody stands in a long line.",
  },
  {
    keys: ["listen", "behav", "wild", "chaos", "attention", "bored", "standing around"],
    answer:
      "Whistle means freeze: balls on the floor, eyes on you, one instruction in under 10 seconds, then go again. If they're bored, the drill is too much standing — shrink the space, add a ball, get everyone moving in pairs. Ask Coach has quick fixes for the common ones: whining, bunching up, not passing, reaching.",
  },
  {
    keys: ["whin", "complain", "moan", "pout", "sulk", "not fair", "unfair", "attitude", "crying", "cries"],
    answer:
      "Whining runs on attention, so give it as little as you can. Say it once, calm: 'I hear you — now show me.' Don't debate the call or the drill. Hand them a job straight away (count the passes, ref the next round). Then catch their next good effort and praise it loud, so effort gets the attention instead. If it keeps going, they sit out one play — no lecture — and goes straight back in. Talk to them one-on-one after practice, not in front of the team. And in the closing huddle, praise the kids who kept going after a bad moment."
  },
  {
    keys: ["bunch", "crowd", "swarm", "spacing", "spread out", "beehive", "clump"],
    answer:
      "Freeze play and walk them out to the spots — wings wide, one at the top — then restart. Call 'Airplane' for spacing. A simple rule helps: no two teammates closer than two big steps."
  },
  {
    keys: ["nobody", "pass", "never pass", "won't pass", "wont pass", "hog", "selfish", "keeps the ball"],
    answer:
      "Add a rule: everyone must touch the ball before a shot, or 3 passes before anyone can shoot. Cheer the pass that led to the basket as loud as the basket."
  },
  {
    keys: ["reach", "foul", "slap", "grab", "hands off"],
    answer:
      "Call 'Airplane' — arms wide, no reaching. Play one round hands-off: defence guards with hands behind the back and has to move the feet to stay in front."
  },
  {
    keys: ["defen", "zone", "press"],
    answer:
      "At ages 9–11 it's player-to-player defence only — no zone, no double-teams (USA Basketball guidance). Teach the four call-outs on the Practice page: Airplane (arms wide, no reaching), Skyscraper (straight up), Radar (head up, see ball and man), Velcro (stick to your man).",
  },
  {
    keys: ["rules", "ball size", "hoop", "rim height", "3-point", "three point"],
    answer:
      "USA Basketball guidance for ages 9–11: size 6 ball, 9-foot basket when the gym allows it, 14-foot free-throw line, no 3-point scoring (every field goal is 2), equal playing time in the first three periods, player-to-player defence only. Local leagues vary — check your own league's rules too. They're under Team settings on the AI Position Evaluator page.",
  },
];

const COACH_FALLBACK =
  "Here's the short version from the fundamentals: keep every kid moving in small groups, teach one thing at a time in plain words, and run today's mission on the Practice page. Ask me about shooting form (BEEF), lay-up steps, chest and bounce passes, dribbling with eyes up, positions 1–5, or the league rules for ages 9–11 and I'll give you the full answer.";

function coachAnswer(question) {
  const q = " " + String(question || "").toLowerCase() + " ";
  let best = null;
  let bestHits = 0;
  for (const t of COACH_TOPICS) {
    let hits = 0;
    for (const k of t.keys) if (q.includes(k)) hits += (t.priority || 1);
    if (hits > bestHits) { bestHits = hits; best = t; }
  }
  return best ? best.answer : COACH_FALLBACK;
}

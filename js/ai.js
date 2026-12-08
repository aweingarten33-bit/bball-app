/* CourtCoach — ai.js
 *
 * One AI layer with four engines, tried in order:
 *
 *   1. Connected API    — coach's own Gemini, OpenAI-compatible, or custom
 *                         proxy endpoint configured in Team settings
 *                         (stored only in this browser's localStorage).
 *   2. Claude (cloud)   — when the app runs as a hosted Claude artifact
 *                         (window.claude.use("sample")).
 *   3. On-device model  — Chrome's built-in LanguageModel API, when
 *                         already downloaded on the device.
 *   4. Offline guide    — the local knowledge module in coach.js. Always works.
 *
 * "Private mode" (saved on this device) skips all cloud engines (1 & 2).
 *
 * Every answer reports which engine wrote it, so the app never calls a
 * fixed rule "AI". */

const CCAI = (() => {
  const PRIV_KEY = "courtcoach-ai-private";
  const CFG_KEY = "courtcoach-ai-config";

  const SYSTEM = [
    "You are Coach, the assistant inside CourtCoach, an app for first-time volunteer coaches of 9-year-old youth basketball.",
    "Ground every answer in this guidance:",
    "- USA Basketball / NBA youth guidelines for ages 9–11: player-to-player defence only (no zone), equal playing time, size-6 ball, no 3-point scoring, at most about 5 hours of organized basketball a week and 2 rest days.",
    "- FIBA mini-basketball: fun first, game-based play with simple rules instead of long lines and drilling; ask kids questions.",
    "- John Wooden: teach with short, specific cues (3–5 words) and demonstrations; Coach Effectiveness Training: specific praise for effort, encouragement after mistakes, correct by showing the right way.",
    "- Skills: BEEF shooting close to the basket, lay-ups 'right, left, up', chest and bounce passes with a step and thumbs-down finish, dribbling on fingertips with eyes up.",
    "- Safety: a warm-up every practice; water breaks; never exercise as punishment; any suspected head injury means the child stops playing and sees a doctor (CDC HEADS UP).",
    "Rules for answers: plain words a parent-volunteer understands; under 150 words unless asked for more; give one concrete thing to do at the next practice; never rank or label kids; say so when something needs a doctor, the league, or a parent; if you do not know, say so.",
  ].join("\n");

  const DEFAULT_CFG = {
    provider: "gemini", // "gemini" | "openai" | "proxy"
    apiKey: "",
    model: "",
    endpoint: "",
  };

  function getConfig() {
    try {
      const raw = localStorage.getItem(CFG_KEY);
      return raw ? { ...DEFAULT_CFG, ...JSON.parse(raw) } : { ...DEFAULT_CFG };
    } catch (e) { return { ...DEFAULT_CFG }; }
  }
  function setConfig(cfg) {
    try { localStorage.setItem(CFG_KEY, JSON.stringify({ ...DEFAULT_CFG, ...cfg })); } catch (e) {}
  }
  function hasAPI() {
    const c = getConfig();
    if (c.provider === "proxy") return !!String(c.endpoint || "").trim();
    return !!String(c.apiKey || "").trim();
  }

  async function callAPI(prompt, opts = {}) {
    const c = getConfig();
    const key = String(c.apiKey || "").trim();
    const sys = SYSTEM;
    const userMsg = prompt;

    if (c.provider === "gemini") {
      if (!key) return null;
      const model = String(c.model || "").trim() || "gemini-2.5-flash";
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: sys }] },
          contents: [{ role: "user", parts: [{ text: userMsg }] }],
          generationConfig: { temperature: 0.6 },
        }),
      });
      if (!res.ok) throw new Error("Gemini API error (" + res.status + ")");
      const data = await res.json();
      const text = (data && data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts || [])
        .map((p) => p.text || "").join("").trim();
      return text ? { text, via: "Gemini" } : null;
    }

    if (c.provider === "openai") {
      if (!key) return null;
      const base = String(c.endpoint || "").trim() || "https://api.openai.com/v1/chat/completions";
      const model = String(c.model || "").trim() || "gpt-4o-mini";
      const res = await fetch(base, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": "Bearer " + key },
        body: JSON.stringify({
          model,
          messages: [
            { role: "system", content: sys },
            { role: "user", content: userMsg },
          ],
          temperature: 0.6,
        }),
      });
      if (!res.ok) throw new Error("OpenAI API error (" + res.status + ")");
      const data = await res.json();
      const text = String((data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || "").trim();
      return text ? { text, via: "OpenAI" } : null;
    }

    if (c.provider === "proxy") {
      const endpoint = String(c.endpoint || "").trim();
      if (!endpoint) return null;
      const headers = { "Content-Type": "application/json" };
      if (key) headers["Authorization"] = "Bearer " + key;
      const res = await fetch(endpoint, {
        method: "POST",
        headers,
        body: JSON.stringify({ system: sys, prompt: userMsg, model: String(c.model || "").trim() || undefined, tier: opts.tier || "quick" }),
      });
      if (!res.ok) throw new Error("Proxy API error (" + res.status + ")");
      const data = await res.json();
      const text = String((data && (data.text || data.reply || (data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content))) || "").trim();
      return text ? { text, via: "API" } : null;
    }

    return null;
  }

  let cloudP = null;
  function cloud() {
    if (cloudP) return cloudP;
    cloudP = (async () => {
      try {
        if (!window.claude || typeof window.claude.use !== "function") return null;
        return await Promise.race([
          window.claude.use("sample"),
          new Promise((r) => setTimeout(() => r(null), 6000)),
        ]);
      } catch (e) { return null; }
    })();
    return cloudP;
  }
  setTimeout(() => { if (window.claude) { cloudP = null; cloud(); } }, 1500);

  let cloudBlocked = false;

  async function device() {
    try {
      const LM = self.LanguageModel;
      if (!LM || typeof LM.availability !== "function") return null;
      return (await LM.availability()) === "available" ? LM : null;
    } catch (e) { return null; }
  }

  function isPrivate() { try { return localStorage.getItem(PRIV_KEY) === "1"; } catch (e) { return false; } }
  function setPrivate(on) { try { localStorage.setItem(PRIV_KEY, on ? "1" : "0"); } catch (e) {} }

  /* ask(prompt, { local: () => string, onText: (wholeTextSoFar) => void, tier })
   * -> { text, via: "Gemini" | "OpenAI" | "API" | "Claude" | "On-device" | "Offline guide" } */
  async function ask(prompt, opts = {}) {
    const local = opts.local || (() => coachAnswer(prompt));

    if (!isPrivate() && hasAPI()) {
      try {
        const apiRes = await callAPI(prompt, opts);
        if (apiRes && apiRes.text) {
          if (opts.onText) opts.onText(apiRes.text);
          return apiRes;
        }
      } catch (e) {
        // Fall through to host/on-device/offline if the network or key fails
      }
    }

    if (!isPrivate() && !cloudBlocked) {
      const sample = await cloud();
      if (sample) {
        try {
          const res = await sample(
            [{ role: "user", content: SYSTEM + "\n\n---\n\n" + prompt }],
            {
              modelTier: opts.tier || "quick",
              cache: false,
              onText: opts.onText ? ({ text }) => opts.onText(text) : undefined,
            }
          );
          const text = String((res && res.text) || "").trim();
          if (text) return { text, via: "Claude" };
        } catch (e) {
          if (e && (e.code === "not_granted")) cloudBlocked = true;
        }
      }
    }

    const LM = await device();
    if (LM) {
      try {
        const session = await LM.create({ initialPrompts: [{ role: "system", content: SYSTEM }] });
        let text = "";
        if (opts.onText && typeof session.promptStreaming === "function") {
          for await (const chunk of session.promptStreaming(prompt)) {
            text = chunk.startsWith(text) ? chunk : text + chunk;
            opts.onText(text);
          }
        } else {
          text = await session.prompt(prompt);
        }
        if (session.destroy) session.destroy();
        text = String(text || "").trim();
        if (text) return { text, via: "On-device" };
      } catch (e) { /* fall through */ }
    }

    return { text: local(), via: "Offline guide" };
  }

  async function testConnection() {
    if (!hasAPI()) return { ok: false, error: "Add an API key or proxy URL first." };
    try {
      const r = await callAPI("Reply with two words: Coach ready.", { tier: "quick" });
      return r && r.text ? { ok: true, via: r.via, reply: r.text } : { ok: false, error: "Empty response from API." };
    } catch (e) {
      return { ok: false, error: e && e.message ? e.message : "Connection failed." };
    }
  }

  /* What the next answer will most likely use — for the status line. */
  async function engine() {
    if (!isPrivate() && hasAPI()) {
      const p = getConfig().provider;
      return p === "gemini" ? "Gemini" : p === "openai" ? "OpenAI" : "API";
    }
    if (!isPrivate() && !cloudBlocked && (await cloud())) return "Claude";
    if (await device()) return "On-device";
    return "Offline guide";
  }

  /* ---- Voice input ---- */
  let dictP = null;
  function hostDictation() {
    if (dictP) return dictP;
    dictP = (async () => {
      try {
        if (!window.claude || typeof window.claude.use !== "function") return null;
        return await Promise.race([
          window.claude.use("dictation"),
          new Promise((r) => setTimeout(() => r(null), 6000)),
        ]);
      } catch (e) { return null; }
    })();
    return dictP;
  }
  setTimeout(() => { if (window.claude) { dictP = null; hostDictation(); } }, 1500);
  const BrowserSR = self.SpeechRecognition || self.webkitSpeechRecognition || null;

  function attachMic(form, input) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "mic-btn hidden";
    btn.setAttribute("aria-label", "Speak your question");
    btn.innerHTML = '<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
    form.insertBefore(btn, form.querySelector('[type="submit"]'));

    let host = null;
    let live = null;
    let base = "";
    const setOn = (on) => btn.classList.toggle("on", on);

    if (BrowserSR) btn.classList.remove("hidden");
    hostDictation().then((d) => {
      if (!d) return;
      host = d;
      btn.classList.remove("hidden");
      d.onPartial(({ text }) => { input.value = (base + " " + text).trim(); });
      d.onFinal(({ text }) => { base = (base + " " + text).trim(); input.value = base; });
      d.onState(({ state }) => setOn(state === "listening"));
    });

    btn.addEventListener("click", () => {
      if (host) {
        if (btn.classList.contains("on")) { host.stop().catch(() => {}); return; }
        base = input.value.trim();
        host.start().catch((e) => {
          if (e && e.code === "not_granted") { host = null; if (!BrowserSR) btn.classList.add("hidden"); }
        });
        return;
      }
      if (!BrowserSR) return;
      if (live) { live.stop(); return; }
      base = input.value.trim();
      const r = new BrowserSR();
      r.lang = "en-US";
      r.interimResults = true;
      r.continuous = false;
      r.onresult = (ev) => {
        let t = "";
        for (const res of ev.results) t += res[0].transcript;
        input.value = (base + " " + t).trim();
      };
      r.onend = () => { live = null; setOn(false); };
      r.onerror = () => { live = null; setOn(false); };
      live = r;
      setOn(true);
      try { r.start(); } catch (e) { live = null; setOn(false); }
    });
  }

  return { ask, engine, isPrivate, setPrivate, getConfig, setConfig, hasAPI, testConnection, attachMic, SYSTEM };
})();

/* Ask the AI for a JSON object. Returns null if no AI answered or the
 * reply isn't usable JSON — callers then use their offline version. */
async function askJSON(prompt, tier) {
  if (typeof CCAI === "undefined") return null;
  try {
    const r = await CCAI.ask(prompt + "\n\nReply with ONLY the JSON object — no other words, no code fences.", { local: () => "", tier: tier || "quick" });
    if (!r || !r.text || r.via === "Offline guide") return null;
    const m = r.text.match(/\{[\s\S]*\}/);
    if (!m) return null;
    return { data: JSON.parse(m[0]), via: r.via };
  } catch (e) { return null; }
}

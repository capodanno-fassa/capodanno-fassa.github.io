/* NYE · Val di Fassa: what the site shows on the night. Loaded in <head>, so the wrong page never flashes.
   day (normal site) > countdown (last hour) > midnight (75 s) > after (thank-you page).
   Always worked out from the clock, so a phone that slept catches up as soon as it wakes. */
window.NIGHT = (function () {
  const T = new Date("2027-01-01T00:00:00+01:00").getTime();
  const START = T - 3600e3, END = T + 75e3;
  const html = document.documentElement;
  const BOX = { countdown: "nightCountdown", midnight: "nightMidnight", after: "nightThanks" };

  // Preview copy only: ?night=... starts the clock at a chosen moment
  const TRY = { before: START - 10e3, countdown: T - 42 * 60e3, last: T - 15e3, midnight: T, after: END };
  const want = new URLSearchParams(location.search).get("night");
  const offset = html.hasAttribute("data-preview") && Object.hasOwn(TRY, want || "") ? TRY[want] - Date.now() : 0;

  const now = () => Date.now() + offset;
  const phaseAt = t => t < START ? "day" : t < T ? "countdown" : t < END ? "midnight" : "after";

  const mods = {};
  let phase = phaseAt(now()), live = false, ready = false, running = null, plain = null, timer;
  html.dataset.night = phase;

  const italian = () => window.I18N ? I18N.lang === "it" : html.lang === "it";

  // ---------- Plain version, if a page's own script is missing or fails ----------
  function plainStart(el) {
    plainStop();
    const box = document.createElement("div"), h = document.createElement("h1");
    box.className = "night-plain"; box.append(h); el.replaceChildren(box);
    const draw = () => {
      const s = Math.max(0, Math.ceil((T - now()) / 1000)), two = n => String(n).padStart(2, "0");
      h.textContent = phase === "countdown" ? two(Math.floor(s / 60)) + ":" + two(s % 60)
        : italian() ? "Buon Anno 2027" : "Happy New Year 2027";
    };
    draw();
    plain = { box, id: setInterval(draw, 250) };
  }
  function plainStop() {
    if (!plain) return;
    clearInterval(plain.id); plain.box.remove(); plain = null;
  }

  // ---------- Start and stop the page of the current phase ----------
  function start() {
    const el = document.getElementById(BOX[phase]);
    if (!el || running === phase) return;
    const mod = mods[phase];
    if (!mod) { if (ready && !plain) plainStart(el); return; }  // its script may still be loading
    plainStop();
    running = phase;
    try {
      mod.show(el, { live });
      if (!el.childElementCount) throw new Error("empty page");
    } catch (e) {
      console.error("night: " + phase, e);
      stop();
      plainStart(el);
      running = phase;
    }
  }
  function stop() {
    if (running) {
      try { mods[running]?.hide?.(document.getElementById(BOX[running])); } catch (e) { console.error("night: " + running, e); }
    }
    running = null;
    plainStop();
  }

  // Things in the normal site that must change once it is no longer on screen
  function arrange() {
    if (phase === "day") return;
    // The drone video would keep playing and downloading behind the page
    const v = document.getElementById("heroVideo");
    if (v && v.childElementCount) { v.pause(); v.removeAttribute("autoplay"); v.replaceChildren(); v.load(); }
    // An open bed window would block every tap
    document.querySelectorAll("dialog[open]").forEach(d => d.close());
    document.getElementById("navLinks")?.classList.remove("open");
    document.getElementById("navToggle")?.setAttribute("aria-expanded", "false");
    if (phase !== "after") return;
    const main = document.querySelector("main"), links = document.getElementById("navLinks");
    if (!main || links.dataset.after) return;
    for (const id of ["contribute", "beds", "gallery"]) { const s = document.getElementById(id); if (s) main.append(s); }
    links.dataset.after = "1";
    document.querySelector(".brand").href = "#nightThanks";
    const items = [["#contribute", "Contribution", "Contributi"], ["#beds", "Beds", "Letti"], ["#gallery", "Gallery", "Galleria"]];
    const nodes = items.map(([href]) => { const a = document.createElement("a"); a.href = href; return a; });
    const words = () => nodes.forEach((a, i) => { a.textContent = items[i][italian() ? 2 : 1]; });
    words();
    links.replaceChildren(...nodes);
    document.addEventListener("langchange", words);
  }

  // ---------- The clock ----------
  function check() {
    clearTimeout(timer);
    const t = now(), next = phaseAt(t);
    if (next !== phase) {
      stop();
      phase = next; live = true;
      html.dataset.night = phase;
      html.classList.add("night-live");
      arrange();
      if (phase === "after") scrollTo({ top: 0, behavior: "instant" });
      start();
    }
    const edge = [START, T, END].find(e => e > t);
    if (edge) timer = setTimeout(check, Math.max(1, Math.min(1000, edge - t)));
  }
  check();
  for (const e of ["pageshow", "focus", "online"]) addEventListener(e, check);
  document.addEventListener("visibilitychange", check);
  document.addEventListener("DOMContentLoaded", () => { ready = true; arrange(); start(); });

  return {
    T, now,
    get phase() { return phase; },
    register(name, mod) { mods[name] = mod; if (name === phase) start(); },
    arrange
  };
})();

/* NYE · Val di Fassa: the last hour of the year, alone on the screen.
   Stages: hour (calm) > ten (last 10 minutes) > minute (seconds only) > final (10 to 1).
   Seconds are rounded up, so 60:00 is exact and 0 is never shown: midnight takes over there. */
(function nightCountdown() {
  if (!window.NIGHT) return;
  const HOUR = 36e5;
  const TEXT = {
    hour: { en: "The last hour of 2026", it: "L'ultima ora del 2026" },
    ten: { en: "The last minutes of 2026", it: "Gli ultimi minuti del 2026" },
    minute: { en: "The last minute", it: "L'ultimo minuto" },
    minutes: { en: "Minutes", it: "Minuti" },
    seconds: { en: "Seconds", it: "Secondi" },
  };
  const RING = 2 * Math.PI * 48;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const two = n => String(n).padStart(2, "0");
  let stop = null;

  function show(el) {
    if (stop) stop();
    el.innerHTML = `<div class="ncd">
      <div class="ncd-sky"></div><div class="ncd-dark"></div>
      <canvas class="ncd-snow" aria-hidden="true"></canvas>
      <div class="ncd-clock" role="timer">
        <p class="eyebrow ncd-title"></p>
        <div class="ncd-unit ncd-min"><span class="ncd-num"></span><span class="ncd-label" data-t="minutes"></span></div>
        <span class="ncd-colon" aria-hidden="true">:</span>
        <div class="ncd-unit ncd-sec"><span class="ncd-num"></span><span class="ncd-label" data-t="seconds"></span></div>
        <div class="ncd-year" aria-hidden="true"><span>2026</span><div class="ncd-line"><i class="ncd-left"></i><i class="ncd-tip"></i></div><span>2027</span></div>
      </div>
      <div class="ncd-minute">
        <svg viewBox="0 0 100 100" aria-hidden="true"><circle class="ncd-track" cx="50" cy="50" r="48"/><circle class="ncd-ring" cx="50" cy="50" r="48"/></svg>
        <p class="eyebrow"></p><span class="ncd-num"></span>
      </div>
      <div class="ncd-final"><i class="ncd-wave" aria-hidden="true"></i><span class="ncd-num"></span></div>
      <div class="ncd-out"></div>
    </div>`;
    const q = s => el.querySelector(s);
    const root = q(".ncd"), min = q(".ncd-min .ncd-num"), sec = q(".ncd-sec .ncd-num"), line = q(".ncd-line"),
      ring = q(".ncd-ring"), last = q(".ncd-minute .ncd-num"), big = q(".ncd-final .ncd-num"), wave = q(".ncd-wave"), out = q(".ncd-out");
    ring.style.strokeDasharray = RING;

    let shown = null, stage = "";
    function words() {
      const l = I18N.lang === "it" ? "it" : "en";
      el.querySelectorAll("[data-t]").forEach(e => { e.textContent = TEXT[e.dataset.t][l]; });
      q(".ncd-title").textContent = TEXT[stage === "hour" ? "hour" : "ten"][l];
      q(".ncd-minute .eyebrow").textContent = TEXT.minute[l];
    }
    function second(n) {
      const s = n > 600 ? "hour" : n > 60 ? "ten" : n > 10 ? "minute" : "final";
      if (s !== stage) { stage = root.dataset.stage = s; words(); }
      min.textContent = two(Math.floor(n / 60));
      sec.textContent = two(n % 60);
      if (s === "minute") {
        last.textContent = n;
        last.animate([{ transform: `scale(${calm ? 1.015 : 1.04})` }, { transform: "none" }], { duration: 500, easing: "ease-out" });
      }
      if (s === "final") {
        big.textContent = n;
        big.classList.toggle("wide", n > 9);
        // Visible in full on the second itself, then it drifts away
        big.animate([
          { transform: `scale(${calm ? 1.06 : 1.22})`, opacity: 1, easing: "cubic-bezier(.1,.8,.2,1)" },
          { transform: "scale(1)", opacity: 1, offset: .22 },
          { transform: "scale(.97)", opacity: 1, offset: .7 },
          { transform: "scale(.92)", opacity: .12 },
        ], { duration: 1000, fill: "forwards" });
        wave.animate([{ transform: "scale(.35)", opacity: calm ? .35 : .7 }, { transform: "scale(1.5)", opacity: 0 }],
          { duration: 1000, easing: "ease-out", fill: "forwards" });
      }
    }

    // ---------- Snow: quiet, a little stronger in the last 10 minutes, almost still for the last 10 seconds ----------
    const cv = q(".ncd-snow"), cx = cv.getContext("2d");
    let W = 0, H = 0, dpr = 1, flakes = [], pace = 1;
    const PACE = { hour: 1, ten: 1.7, minute: 2.6, final: .12 };
    function size() {
      dpr = Math.min(devicePixelRatio || 1, 2);
      const w = Math.round(cv.offsetWidth * dpr), h = Math.round(cv.offsetHeight * dpr);
      if (w === W && h === H) return;
      const grown = w !== W || !flakes.length;
      W = cv.width = w; H = cv.height = h;
      if (grown) flakes = Array.from({ length: Math.min(320, Math.round(cv.offsetWidth * cv.offsetHeight / 2600)) }, () => {
        const z = Math.pow(Math.random(), 2);
        return { x: Math.random() * W, y: Math.random() * H, r: .5 + z * 1.5, v: 12 + z * 34, d: Math.random() * 6.283, a: .25 + z * .5 };
      });
    }
    function snow(t, dt) {
      pace += (PACE[stage] - pace) * Math.min(1, dt * 1.5);
      cx.clearRect(0, 0, W, H);
      cx.fillStyle = "#fff";
      const speed = pace * (calm ? .6 : 1) * dpr * dt;
      for (const f of flakes) {
        f.y += f.v * speed;
        f.x += Math.sin(t / 2600 + f.d) * 7 * speed;
        if (f.y > H + 4) { f.y = -4; f.x = Math.random() * W; }
        cx.globalAlpha = f.a;
        cx.beginPath(); cx.arc(f.x, f.y, f.r * dpr, 0, 6.283); cx.fill();
      }
    }

    let raf = 0, before = 0;
    function frame(t) {
      raf = requestAnimationFrame(frame);
      const left = Math.max(1, NIGHT.T - NIGHT.now()), n = Math.min(3600, Math.ceil(left / 1000));
      if (n !== shown) { shown = n; second(n); }
      line.style.setProperty("--gone", 1 - Math.min(1, left / HOUR));
      if (stage === "minute") ring.style.strokeDashoffset = RING * (1 - left / 6e4);
      out.style.opacity = left < 350 ? 1 - left / 350 : 0; // full black at 00:00
      snow(t, before ? Math.min((t - before) / 1000, .05) : .016);
      before = t;
    }
    size();
    addEventListener("resize", size);
    document.addEventListener("langchange", words);
    frame(performance.now()); // first picture at once
    stop = () => {
      cancelAnimationFrame(raf);
      removeEventListener("resize", size);
      document.removeEventListener("langchange", words);
      el.replaceChildren();
      stop = null;
    };
  }

  NIGHT.register("countdown", { show, hide() { if (stop) stop(); } });
})();

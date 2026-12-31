/* NYE · Val di Fassa: the midnight show (first 75 seconds of 2027) and the fireworks engine.
   Every firework is a function of time: its picture is computed from its age, not stepped.
   So a page opened (or woken up) in the middle of the show is at the right moment at once. */
(function midnight() {
  const NIGHT = window.NIGHT = window.NIGHT || {};
  const CALM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const TAU = Math.PI * 2;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };

  // Repeatable random numbers: the same seed always gives the same firework
  const seeded = s => () => {
    s = s + 0x6D2B79F5 | 0;
    let t = Math.imul(s ^ s >>> 15, 1 | s);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };

  // [stars, tail]
  const COLORS = {
    gold: ["#ffe2a6", "#e0a850"], amber: ["#ffcf8a", "#c9772f"], white: ["#ffffff", "#c9d3e6"],
    champagne: ["#fff3d9", "#d9c39a"], ice: ["#cfe2ff", "#5f8fe0"], rose: ["#ffd0d4", "#cc5a6c"],
  };

  // n stars · k air drag · g sink speed · life seconds · tail seconds of trail · w line width
  const TYPES = {
    peony:  { n: 140, k: 2.3, g: .075, life: 2.5, tail: .16, w: 1.5 },
    chrys:  { n: 130, k: 1.7, g: .08,  life: 3.1, tail: .42, w: 1.25 },
    willow: { n: 120,  k: 1.35, g: .105, life: 5.2, tail: 1.05, w: 1.1, glitter: true },
    palm:   { n: 18,  k: 1.5, g: .1,   life: 3.3, tail: .8,  w: 2.1, glitter: true },
    ring:   { n: 54,  k: 2.1, g: .07,  life: 2.4, tail: .14, w: 1.8 },
    crackle:{ n: 84,  k: 2.2, g: .07,  life: 3.3, tail: .12, w: 1.3, glitter: true, crackle: true },
    grand:  { n: 300, k: 1.25, g: .085, life: 7, tail: 1.15, w: 1.25, glitter: true },
    fan:    { n: 9,   k: 1.15, g: .3,  life: 2.1, tail: .5,  w: 2, fan: true },
  };
  const GROUPS = 4;

  function makeShell({ t, type, x, y, r, color, inner, lift = 1.35, seed = 1, x0 }) {
    const T = TYPES[type], rnd = seeded(seed * 7919 + 13), stars = [];
    const tilt = rnd() * TAU, lean = .32 + rnd() * .4, n = CALM ? Math.ceil(T.n * .75) : T.n;
    for (let i = 0; i < n; i++) {
      let dx, dy, s = 1;
      if (T.fan) {
        const a = -Math.PI / 2 + (i / (n - 1) - .5) * 1.15;
        dx = Math.cos(a); dy = Math.sin(a); s = .86 + rnd() * .14;
      } else if (type === "ring") {
        const a = i / n * TAU, px = Math.cos(a), py = Math.sin(a) * lean;
        dx = px * Math.cos(tilt) - py * Math.sin(tilt); dy = px * Math.sin(tilt) + py * Math.cos(tilt);
      } else if (type === "palm") {
        const a = i / n * TAU + rnd() * .25; dx = Math.cos(a); dy = Math.sin(a); s = .75 + rnd() * .25;
      } else {
        // Evenly spread over a sphere, seen from the side
        const z = 1 - 2 * (i + .5) / n, a = i * 2.39996 + tilt, q = Math.sqrt(1 - z * z);
        dx = Math.cos(a) * q; dy = z; s = .9 + rnd() * .12;
      }
      stars.push([dx * s, dy * s, rnd() * 1000 | 0]);
    }
    const shell = { t, type, T, x, y, r, seed, lift, stars, c: COLORS[color], x0: x0 ?? x + (rnd() - .5) * .08, end: t + T.life, glow: 1 };
    if (inner) shell.inner = makeShell({ t, type: "peony", x, y, r: r * .45, color: inner, lift: 0, seed: seed + 500 });
    return shell;
  }

  // Soft round light, drawn once per colour and stretched
  const sprites = {};
  function sprite(color) {
    if (sprites[color]) return sprites[color];
    const c = document.createElement("canvas"); c.width = c.height = 128;
    const g = c.getContext("2d"), f = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    f.addColorStop(0, color); f.addColorStop(.25, color + "66"); f.addColorStop(.6, color + "18"); f.addColorStop(1, color + "00");
    g.fillStyle = f; g.fillRect(0, 0, 128, 128);
    return sprites[color] = c;
  }

  // At most 3 flashes a second, however many shells burst. Bursts at the same instant count as one
  const GAP = .36;
  function gate(shells) {
    let last = -9;
    [...shells].sort((a, b) => a.t - b.t).forEach(s => {
      if (s.T.fan) s.glow = 0;
      else if (s.t - last < .02) s.glow = 1;
      else if (s.t - last >= GAP) { s.glow = 1; last = s.t; }
      else s.glow = 0;
    });
  }

  function drawShell(cx, s, t, W, H, S, px) {
    const a = t - s.t;
    if (a < -s.lift || a > s.T.life) return;
    const X = s.x * W, Y = s.y * H;

    if (a < 0) {                                   // the shell climbs and slows down
      const at = b => { const u = clamp(1 + b / s.lift); const e = 1 - (1 - u) * (1 - u); return [(s.x0 + (s.x - s.x0) * e) * W, H * .97 + (Y - H * .97) * e]; };
      cx.strokeStyle = COLORS.gold[1];
      for (let j = 0; j < 4; j++) {
        const [x1, y1] = at(a - j * .055), [x2, y2] = at(a - (j + 1) * .055);
        cx.globalAlpha = .6 * (1 - j / 4) * clamp(-a * 5 + .15); cx.lineWidth = (1.9 - j * .35) * px;
        cx.beginPath(); cx.moveTo(x1, y1); cx.lineTo(x2, y2); cx.stroke();
      }
      return;
    }

    const T = s.T, R = s.r * S;
    // Same drag for all stars of a shell, so one sum per moment serves them all
    const spread = b => b <= 0 ? 0 : R * (1 - Math.exp(-T.k * b));
    const drop = b => b <= 0 ? 0 : T.g * S * (b - (1 - Math.exp(-T.k * b)) / T.k);

    if (s.glow) {                                  // light of the burst, then thin smoke
      const f = Math.exp(-a * 1.7) * clamp(a / .08) * (CALM ? .7 : 1), q = R * (2.1 + a * .5);
      if (f > .01) { cx.globalAlpha = .7 * f; cx.drawImage(sprite(s.c[1]), X - q, Y - q, q * 2, q * 2); }
      const m = R * (.7 + a * .16), v = .05 * smooth(.2, 1, a) * (1 - a / T.life);
      if (v > .004) { cx.globalAlpha = v; cx.drawImage(sprite(COLORS.white[1]), X - m + a * 6 * px, Y - m + drop(a) * .4, m * 2, m * 2); }
    }

    const seg = T.tail > .3 ? 7 : 3, tail = T.tail * smooth(0, .5, a + .1);
    for (let g = 0; g < GROUPS; g++) {
      const life = T.life * (1 - g * .07), u = a / life;
      if (u >= 1) continue;
      const fade = 1 - smooth(T.glitter ? .45 : .5, 1, u);
      const step = Math.floor(t * 15);
      for (let j = seg - 1; j >= 0; j--) {
        const b1 = a - tail * (j / seg) ** 1.6, b2 = a - tail * ((j + 1) / seg) ** 1.6;
        const s1 = spread(b1), s2 = spread(b2), d1 = drop(b1), d2 = drop(b2);
        cx.strokeStyle = j > seg * .3 ? s.c[1] : s.c[0];
        cx.beginPath();
        for (let i = g; i < s.stars.length; i += GROUPS) {
          const p = s.stars[i];
          // Old glitter tails break up into sparks
          if (T.glitter && u > .3 && ((p[2] + j * 7 + step * 13) * 2654435761 >>> 0) / 4294967296 < (u - .3) * .85) continue;
          cx.moveTo(X + p[0] * s1, Y + p[1] * s1 + d1); cx.lineTo(X + p[0] * s2, Y + p[1] * s2 + d2);
        }
        const k = 1 - j / seg;
        cx.globalAlpha = fade * k * k * .95; cx.lineWidth = T.w * (.4 + .75 * k) * px; cx.stroke();
      }
      // A soft halo around every star
      const hs = spread(a), hd = drop(a), hr = T.w * (5.5 - 2 * u) * px, halo = sprite(s.c[1]);
      cx.globalAlpha = fade * .6;
      for (let i = g; i < s.stars.length; i += GROUPS) cx.drawImage(halo, X + s.stars[i][0] * hs - hr, Y + s.stars[i][1] * hs + hd - hr, hr * 2, hr * 2);
      if (T.crackle && u > .42 && u < .95) {       // tiny white crackles at the end
        const c1 = spread(a), dd = drop(a); cx.strokeStyle = "#fff"; cx.beginPath();
        for (let i = g; i < s.stars.length; i += GROUPS) {
          const h = (s.stars[i][2] * 31 + step * 17) * 2654435761 >>> 0;
          if (h / 4294967296 > .22) continue;
          const ox = (h % 23 - 11) * px, oy = (h % 19 - 9) * px, x = X + s.stars[i][0] * c1 + ox, y = Y + s.stars[i][1] * c1 + dd + oy;
          cx.moveTo(x - 2 * px, y); cx.lineTo(x + 2 * px, y); cx.moveTo(x, y - 2 * px); cx.lineTo(x, y + 2 * px);
        }
        cx.globalAlpha = .8 * (1 - smooth(.8, .95, u)); cx.lineWidth = 1 * px; cx.stroke();
      }
    }
    if (s.inner) { s.inner.glow = 0; drawShell(cx, s.inner, t, W, H, S, px); }
  }

  // Keeps a canvas as sharp as its box, within reason
  function fit(cv) {
    const w = cv.clientWidth, h = cv.clientHeight;
    const d = Math.min(devicePixelRatio || 1, 2, Math.sqrt(2.6e6 / Math.max(1, w * h)));
    const W = Math.max(1, Math.round(w * d)), H = Math.max(1, Math.round(h * d));
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    return { W, H, S: Math.min(Math.sqrt(W * H), W * 1.5), px: d * clamp(Math.sqrt(w * h) / 800, .85, 1.35) };
  }
  function paint(cv, cx, shells, t, box) {
    cx.globalCompositeOperation = "source-over"; cx.globalAlpha = 1;
    cx.clearRect(0, 0, box.W, box.H);
    cx.globalCompositeOperation = "lighter"; cx.lineCap = "round";
    for (const s of shells) drawShell(cx, s, t, box.W, box.H, box.S, box.px);
  }

  // ---------- Quiet, endless fireworks for any canvas (used by the page after midnight) ----------
  NIGHT.fireworks = function (canvas, { intensity = .5 } = {}) {
    const cx = canvas.getContext("2d");
    let shells = [], t = 0, last = 0, next = .4, raf = 0, seen = true, stopped = false, seed = Math.random() * 1e6 | 0, box = fit(canvas), flash = -9;
    const kinds = ["peony", "chrys", "willow", "palm", "ring", "crackle"], tints = ["gold", "champagne", "white", "gold", "ice", "rose", "amber"];
    const pick = a => a[Math.random() * a.length | 0];
    const add = s => { s.glow = s.t - flash >= GAP ? 1 : 0; if (s.glow) flash = s.t; shells.push(s); };
    const loop = now => {
      raf = 0;
      if (stopped || !seen || document.hidden) return;
      t += last ? Math.min((now - last) / 1000, .1) : 0; last = now;
      if (t >= next && intensity > 0) {
        add(makeShell({ t: t + 1.4, type: pick(kinds), x: .14 + Math.random() * .72, y: .14 + Math.random() * .3, r: .16 + Math.random() * .12, color: pick(tints), seed: seed++ }));
        next = t + (6 - 5.1 * clamp(intensity)) * (.6 + Math.random() * .8) * (CALM ? 1.5 : 1);
      }
      shells = shells.filter(s => t < s.end);
      paint(canvas, cx, shells, t, box);
      raf = requestAnimationFrame(loop);
    };
    const wake = () => { if (!raf && !stopped && seen && !document.hidden) { last = 0; raf = requestAnimationFrame(loop); } };
    const io = new IntersectionObserver(es => { seen = es[es.length - 1].isIntersecting; wake(); });
    const ro = new ResizeObserver(() => { box = fit(canvas); });
    io.observe(canvas); ro.observe(canvas); document.addEventListener("visibilitychange", wake); wake();
    return {
      burst(x, y) {
        if (stopped || shells.filter(s => s.user).length > 7) return;
        const s = makeShell({ t: t + .75, type: pick(kinds), x, y, r: .2 + Math.random() * .06, color: pick(tints), lift: .75, seed: seed++ });
        s.user = true; add(s);
      },
      stop() {
        stopped = true; cancelAnimationFrame(raf); io.disconnect(); ro.disconnect();
        document.removeEventListener("visibilitychange", wake); cx.clearRect(0, 0, canvas.width, canvas.height); shells = [];
      },
    };
  };

  // ---------- The show: when each shell bursts, in seconds after midnight ----------
  function score() {
    const list = []; let seed = 1;
    const add = (t, type, x, y, r, color, more) => list.push(makeShell({ t, type, x, y, r, color, seed: seed++, ...more }));
    const pair = (t, type, d, y, r, color, more) => { add(t, type, .5 - d, y, r, color, more); add(t, type, .5 + d, y, r, color, more); };

    // Midnight: one great gold burst
    add(0, "grand", .5, .3, .52, "gold", { lift: 0 });
    // One at a time
    add(4.6, "peony", .27, .24, .22, "white", { inner: "gold" });
    add(6.6, "chrys", .74, .19, .25, "gold");
    add(8.6, "willow", .4, .16, .27, "champagne");
    add(10.8, "ring", .68, .27, .19, "ice", { inner: "white" });
    // In pairs
    pair(13, "peony", .27, .22, .2, "gold", { inner: "white" });
    pair(15.4, "palm", .2, .16, .25, "amber");
    add(17.2, "crackle", .5, .15, .24, "champagne");
    pair(19.2, "chrys", .3, .26, .21, "white");
    add(21, "willow", .5, .17, .32, "gold");
    pair(23.6, "ring", .24, .2, .18, "rose", { inner: "champagne" });
    // Fans from the valley, colour above
    [26, 30, 34].forEach((t, i) => { [.14, .5, .86].forEach(x => add(t, "fan", x, .86, .52, i % 2 ? "white" : "gold", { lift: 0 })); });
    add(27.4, "peony", .3, .17, .23, "ice", { inner: "white" }); add(28.6, "peony", .7, .22, .23, "rose", { inner: "gold" });
    add(31.4, "chrys", .5, .16, .27, "champagne"); pair(32.8, "crackle", .3, .23, .19, "gold");
    add(35.4, "willow", .33, .17, .27, "gold"); add(36.6, "peony", .72, .2, .24, "white", { inner: "ice" });
    // A sweep across the sky and back
    for (let i = 0; i < 5; i++) add(38.6 + i * .5, "palm", .12 + i * .19, .25 - Math.sin(i / 4 * Math.PI) * .1, .19, "gold");
    for (let i = 0; i < 5; i++) add(42.4 + i * .5, "peony", .88 - i * .19, .25 - Math.sin(i / 4 * Math.PI) * .1, .17, i % 2 ? "ice" : "white");
    pair(46.2, "crackle", .22, .18, .23, "amber");
    // A breath before the end
    add(49.4, "willow", .5, .15, .36, "white");
    // Finale
    [54.5, 57, 59.5].forEach(t => [.06, .28, .5, .72, .94].forEach(x => add(t, "fan", x, .86, .56, "gold", { lift: 0 })));
    pair(55.4, "chrys", .3, .24, .2, "gold"); add(56.2, "peony", .5, .14, .24, "rose", { inner: "white" });
    pair(57, "peony", .2, .17, .2, "white", { inner: "gold" }); add(57.8, "chrys", .5, .16, .23, "gold"); pair(57.8, "ring", .36, .28, .16, "ice");
    add(58.5, "crackle", .5, .17, .27, "champagne"); pair(59.2, "palm", .3, .18, .24, "amber");
    pair(59.9, "chrys", .16, .25, .2, "white"); add(60.6, "peony", .5, .13, .26, "gold", { inner: "rose" });
    pair(60.6, "willow", .36, .22, .22, "champagne"); pair(61.3, "crackle", .28, .17, .22, "gold"); pair(62, "peony", .38, .26, .18, "champagne", { inner: "ice" });
    add(63.6, "grand", .5, .24, .46, "gold", { lift: 1.6 }); pair(63.6, "willow", .33, .2, .3, "champagne", { lift: 1.6 });
    // Embers
    pair(68.6, "willow", .2, .22, .16, "gold");
    const shells = CALM ? list.filter((s, i) => !(s.t > 38 && s.t < 45 && i % 2)) : list;
    gate(shells);
    return shells;
  }

  // ---------- Mountains: the skyline of the drone photo, one height every 8 px (photo is 1920 × 1080) ----------
  const RIDGE = [315,310,305,304,299,289,286,280,279,280,275,263,258,257,255,254,246,240,239,238,236,242,241,241,247,248,248,249,249,250,257,257,258,264,270,275,283,287,291,300,304,305,304,305,285,285,288,286,284,284,283,281,276,275,268,265,261,260,258,255,255,253,253,249,248,254,262,263,270,270,278,298,312,333,350,365,371,375,368,365,369,386,410,415,420,425,425,422,424,428,433,434,438,441,443,443,445,454,457,465,473,476,477,478,476,471,470,470,471,471,469,466,466,466,466,467,468,471,473,475,475,475,472,470,472,475,478,478,480,480,485,487,491,495,498,499,501,503,504,507,509,510,512,514,515,515,518,519,518,517,516,515,513,513,514,515,516,517,518,518,522,524,524,524,524,524,526,528,527,527,530,528,526,526,528,528,531,531,531,531,531,531,531,530,530,529,524,522,518,514,511,509,508,506,503,500,497,495,491,486,483,479,477,475,472,470,470,469,467,465,464,463,459,457,456,456,458,460,460,461,463,463,462,460,457,454,451,450,454,457,458,459,457,455,453,448,443,441,437,433];
  const PHOTO = "media/hero-valley.jpg?v=20261223a";

  function sky(cv) {
    const { W, H, px } = fit(cv), cx = cv.getContext("2d"), rnd = seeded(5);
    const g = cx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#010207"); g.addColorStop(.55, "#060a16"); g.addColorStop(1, "#0d1322");
    cx.fillStyle = g; cx.fillRect(0, 0, W, H);
    cx.fillStyle = "#fff";
    for (let i = 0; i < 150; i++) {
      const r = (.35 + rnd() * rnd() * .8) * px;
      cx.globalAlpha = .12 + rnd() * .4; cx.beginPath(); cx.arc(rnd() * W, rnd() * rnd() * H * .75, r, 0, TAU); cx.fill();
    }
    cx.globalAlpha = 1;
  }

  // Two pictures of the same mountains: asleep (dark), and lit by the fireworks
  function mountains(dark, lit, photo) {
    const { W, H } = fit(dark); fit(lit);
    const tall = H > W, k = tall ? W / 860 : W / 1920;
    const left = tall ? -55 * k : 0, top = (tall ? .665 : .6) * H - 240 * k;
    const shape = cx => {
      cx.beginPath(); cx.moveTo(left, H + 2);
      RIDGE.forEach((y, i) => cx.lineTo(left + i * 8 * k, top + (y + 5) * k));
      cx.lineTo(left + 1920 * k, top + 436 * k); cx.lineTo(left + 1920 * k, H + 2); cx.closePath();
    };
    [dark, lit].forEach((cv, bright) => {
      const cx = cv.getContext("2d");
      cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, W, H);
      cx.save(); shape(cx); cx.clip();
      cx.fillStyle = "#04060b"; cx.fillRect(0, 0, W, H);
      if (photo) {
        cx.globalAlpha = bright ? 1 : .24;
        cx.drawImage(photo, left, top, 1920 * k, 1080 * k);
        if (bright) { cx.globalCompositeOperation = "lighter"; cx.globalAlpha = .9; cx.drawImage(photo, left, top, 1920 * k, 1080 * k); }
        cx.globalAlpha = 1; cx.globalCompositeOperation = "multiply";
        cx.fillStyle = bright ? "#d9bd92" : "#5f7bb0"; cx.fillRect(0, 0, W, H);
        cx.globalCompositeOperation = "source-over";
      }
      const g = cx.createLinearGradient(0, H * .74, 0, H);
      g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,.92)");
      cx.fillStyle = g; cx.fillRect(0, 0, W, H);
      cx.restore();
    });
  }

  const WORDS = { en: "Happy New Year", it: "Buon Anno" };
  let stage = null;

  function show(el) {
    if (stage) hide(el);
    el.innerHTML = `<div class="mn"><canvas class="mn-sky"></canvas><canvas class="mn-fire"></canvas><canvas class="mn-hills"></canvas><canvas class="mn-lit"></canvas>
      <div class="mn-text"><p class="mn-wish"></p><p class="mn-year" role="img" aria-label="2027"><span>2</span><span>0</span><span>2</span><span class="mn-roll"><i>6</i><i>7</i></span></p><p class="mn-place">Val di Fassa · 01 · 01 · 2027</p></div>
      <div class="mn-flash"></div></div>`;
    const q = c => el.querySelector(c), root = q(".mn"), fire = q(".mn-fire"), cx = fire.getContext("2d");
    const lit = q(".mn-lit"), flash = q(".mn-flash"), wish = q(".mn-wish"), year = q(".mn-year"), place = q(".mn-place"), [six, seven] = el.querySelectorAll(".mn-roll i");
    const shells = score(), photo = new Image();
    let mine = [], raf = 0, box, base = 0, seed = 9000, light = 0, prev = 0, ready = null;

    const words = () => { wish.textContent = WORDS[I18N.lang] || WORDS.en; };
    const layout = () => { box = fit(fire); sky(q(".mn-sky")); mountains(q(".mn-hills"), lit, ready); };
    // Smooth clock, brought back into line with NIGHT.now() when it drifts (phone asleep)
    const clock = () => {
      const real = (NIGHT.now() - NIGHT.T) / 1000, p = performance.now() / 1000;
      if (Math.abs(base + p - real) > .08) base = real - p;
      return base + p;
    };

    function frame() {
      raf = 0;
      if (document.hidden) return;
      const t = clock();
      mine = mine.filter(s => t < s.end);
      const live = shells.filter(s => t >= s.t - s.lift && t < s.end).concat(mine);
      paint(fire, cx, live, t, box);

      // Snow and rock catch the light of each burst; rises and falls softly
      const want = Math.min(1, live.reduce((m, s) => m + (s.glow && t > s.t ? s.r * 3.4 * Math.exp(-(t - s.t) * 1.1) : 0), 0));
      const dt = Math.min(.1, Math.max(0, t - prev)); prev = t;
      light += (want - light) * (1 - Math.exp(-dt * (want > light ? 9 : 3)));
      lit.style.opacity = (light * (CALM ? .85 : 1)).toFixed(3);

      flash.style.opacity = t < 0 || t > 1.6 ? 0 : ((CALM ? .55 : .95) * clamp(t / .05) * Math.exp(-t * 3.6)).toFixed(3);
      // 2026 rolls over to 2027
      const roll = smooth(.75, 1.75, t);
      six.style.transform = `translateY(${-roll * 100}%)`; six.style.opacity = 1 - smooth(.2, .8, roll);
      seven.style.transform = `translateY(${(1 - roll) * 100}%)`; seven.style.opacity = smooth(.2, .8, roll);
      year.style.opacity = smooth(.05, .5, t);
      const w = smooth(1.9, 3.6, t), p = smooth(3, 4.6, t);
      wish.style.opacity = w; wish.style.transform = `translateY(${(1 - w) * 18}px)`; place.style.opacity = p;
      // The last seconds: everything goes quiet and dark
      root.style.opacity = 1 - smooth(72.2, 74.8, t);
      raf = requestAnimationFrame(frame);
    }
    const wake = () => { if (!raf && !document.hidden) raf = requestAnimationFrame(frame); };

    const tap = e => {
      if (e.target.closest("button, a") || mine.length > 7) return;
      const b = root.getBoundingClientRect(), t = clock(), kinds = ["peony", "chrys", "palm", "crackle", "willow"], tints = ["gold", "white", "champagne", "ice", "rose"];
      if (t > 71.5) return;
      const y = Math.min(.6, (e.clientY - b.top) / b.height), at = t + .7;
      const s = makeShell({ t: at, type: kinds[seed % 5], x: (e.clientX - b.left) / b.width, y, r: .2, color: tints[seed * 3 % 5], lift: .7, seed: seed++ });
      // Its flash gives way to the show's, so the limit holds
      s.glow = shells.concat(mine).some(o => o.glow && Math.abs(o.t - at) < GAP) ? 0 : 1;
      mine.push(s);
    };

    const ro = new ResizeObserver(layout);
    layout(); ro.observe(root); words();
    photo.onload = () => { ready = photo; if (stage) layout(); };
    photo.src = PHOTO;
    document.addEventListener("langchange", words); document.addEventListener("visibilitychange", wake); root.addEventListener("pointerdown", tap);
    stage = () => {
      cancelAnimationFrame(raf); ro.disconnect();
      document.removeEventListener("langchange", words); document.removeEventListener("visibilitychange", wake);
    };
    frame();
  }

  function hide(el) {
    if (stage) stage();
    stage = null; el.replaceChildren();
  }

  if (NIGHT.register) NIGHT.register("midnight", { show, hide });
})();

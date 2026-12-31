/* NYE · Val di Fassa: floor plan with the beds and who sleeps where */

// Address of the reservation script (a Google Sheet of Lorenzo's, "Deploy > Web app", ends in /exec).
// Empty = the plan only shows the places, nobody can reserve.
const RESERVE_URL = "https://chan-messaging-sensitivity-occurring.trycloudflare.com/exec";

// Guests who can reserve. The same list is in the reservation server (server.py), which has the last word.
const INVITED = ["Damiano", "Davide", "Dennis", "Eleonora", "Jasmine", "Martina", "Nicole"];

// One entry per sleeping place. Guests' names come from the sheet, not from here.
// names: fixed guests. free: places for guests, as [min, max] ([0, 0] = none). The max must match PLACES in the script.
// kind: "bed" = ready, "todo" = drawn dotted (mattress missing or spare), "couch".
// Public repo: first names only.
const BEDS = [
  { id: "bed1", kind: "bed", names: ["Lorenzo", "Sara"], free: [0, 0],
    en: ["Bed 1", "Bedroom 1 · middle floor"], it: ["Letto 1", "Camera 1 · piano di mezzo"] },
  { id: "bed2", kind: "todo", names: [], free: [1, 2],
    en: ["Bed 2", "Bedroom 2 · middle floor", "Mattress needed"], it: ["Letto 2", "Camera 2 · piano di mezzo", "Serve un materasso"] },
  { id: "bed3", kind: "bed", names: [], free: [2, 2],
    en: ["Bed 3", "Bedroom 3 · top floor"], it: ["Letto 3", "Camera 3 · ultimo piano"] },
  { id: "couch", kind: "couch", names: [], free: [3, 4],
    en: ["Couch", "Living room · middle floor"], it: ["Divano", "Soggiorno · piano di mezzo"] },
  { id: "loft", kind: "todo", names: [], free: [1, 1],
    en: ["Loft", "Top floor", "Spare mattress"], it: ["Soppalco", "Ultimo piano", "Materasso di riserva"] },
];

// Geometry: traced from the building drawing, 78.74 units = 1 metre, turned upright by TILT.
// stairs: [a, b, c, d, steps], a-b = first step, d-c = last step. tag: where the name tag sits.
const FLOORS = [
  { key: "f1", en: "Lower floor",
    walls: [[258,38],[655,142],[716,156],[704,226],[714,228],[640,625],[631,624],[625,661],[538,675],[540,790],[550,905],[330,870],[30,828],[50,629],[155,642]],
    lines: [], steps: [[[168,648],[538,697]]],
    items: [[[460,238],[552,254],[511,491],[417,473]], [[653,227],[701,234],[638,575],[590,566]], [[240,366],[313,375],[276,592],[206,580]], [[462,600],[545,590],[552,650],[520,664],[466,668]]],
    stairs: [[[280,50],[345,68],[318,232],[248,240],9], [[84,652],[77,737],[222,757],[235,671],7], [[305,778],[296,844],[195,831],[214,765],6]],
    door: [[48,655],[40,735]],
    labels: [["kitchen", "Kitchen", 500, 180], ["table", "Table", 259, 482, 1], ["stove", "Stove", 508, 636, 1]] },
  { key: "f2", en: "Middle floor",
    walls: [[207,24],[467,77],[437,259],[555,222],[572,110],[1000,240],[955,498],[965,502],[932,709],[918,707],[915,727],[828,713],[808,815],[635,783],[607,947],[617,949],[602,1033],[588,1033],[577,1101],[668,1117],[675,1260],[30,1163]],
    rooms: [[[437,259],[555,222],[572,110],[745,163],[705,370],[425,322]], [[745,163],[1000,240],[955,498],[687,455]]],
    baths: [[[768,485],[955,498],[932,645],[750,613]], [[750,613],[932,645],[915,727],[828,713],[808,815],[710,797],[725,735]]],
    void: [[403,398],[768,485],[725,735],[355,675]],
    lines: [[[437,259],[425,322],[610,352]], [[745,163],[705,385]], [[690,458],[890,489]], [[768,485],[725,735]], [[750,613],[932,645]]],
    steps: [[[60,985],[588,1052]]], items: [],
    stairs: [[[457,510],[387,518],[358,675],[430,685],9], [[376,222],[437,213],[423,325],[360,317],6], [[333,1120],[300,1183],[204,1166],[216,1100],7]],
    door: [[235,30],[440,72]],
    labels: [["living", "Living room", 236, 610], ["bath", "Bath", 850, 570, 1], ["bath", "Bath", 776, 722, 1], ["void", "Open to the kitchen", 590, 600, 1]],
    beds: { bed1: { shape: [[743,253],[893,288],[862,423],[712,390]], tag: [803,338] },
            bed2: { shape: [[735,190],[581,160],[557,284],[711,314]], tag: [655,196], up: true },
            couch: { tag: [462,868] } } },
  { key: "f3", en: "Top floor",
    walls: [[83,24],[358,48],[340,177],[877,340],[838,555],[397,458],[414,357],[302,341],[287,430],[35,375]],
    rooms: [[[83,24],[358,48],[340,177],[316,255],[253,245],[240,332],[48,290]]],
    baths: [[[48,290],[240,335],[302,341],[287,430],[35,375]]],
    void: [[605,258],[877,340],[838,555],[553,492]],
    lines: [[[48,290],[170,319]], [[240,334],[302,341]], [[605,258],[553,492]]], steps: [], items: [],
    stairs: [[[303,340],[240,332],[253,245],[316,255],5]],
    labels: [["bath", "Bath", 150, 365, 1], ["loft", "Loft", 420, 268], ["void2", "Open below", 712, 410, 1]],
    beds: { bed3: { shape: [[83,100],[232,118],[213,253],[64,232]], tag: [148,176] },
            loft: { shape: [[572,290],[511,276],[478,422],[539,436]], tag: [508,430], down: true, single: true } } },
];
// Couch modules, then their backrests
const COUCH = [[[133,80],[308,113],[275,288],[98,255]], [[318,50],[495,83],[462,262],[288,230]], [[495,83],[622,106],[588,285],[462,262]], [[98,255],[275,288],[244,462],[65,430]], [[128,441],[398,491],[366,668],[95,618]], [[-5,417],[128,441],[95,618],[-40,594]]]
  .map(q => q.map(([x, y]) => [267.1 + .45935 * x, 719.4 + .45935 * y]));

(function beds() {
  const root = $("beds"), plan = $("bedPlan"), list = $("bedList"), total = $("bedFree");
  if (!plan) return;
  const TILT = -8.8 * Math.PI / 180, C = Math.cos(TILT), S = Math.sin(TILT);
  const turn = ([x, y]) => [x * C - y * S, x * S + y * C];
  const pts = p => p.map(turn).map(q => q.map(n => n.toFixed(1)).join(",")).join(" ");
  const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  const poly = (p, cls) => `<polygon class="${cls}" points="${pts(p)}"/>`;
  const line = (p, cls) => `<polyline class="${cls}" pathLength="1" points="${pts(p)}"/>`;

  // [1, 2] → "1–2"
  const span = ([a, b]) => a === b ? String(a) : a + "–" + b;
  // What the sheet says: { bed2: ["Anna"], ... }. Until it answers, only the fixed names are known
  let taken = {}, online = false;
  const guests = b => b.names.concat(taken[b.id] || []);
  const left = b => {
    const n = (taken[b.id] || []).length, max = Math.max(0, b.free[1] - n);
    return [max && Math.max(1, b.free[0] - n), max];
  };
  const freeText = b => span(left(b)) + " " + (left(b)[1] === 1 ? I18N.t("beds.free1", "free") : I18N.t("beds.free", "free"));
  const words = b => I18N.lang === "it" ? b.it : b.en;

  function stairs([a, b, c, d, n]) {
    let s = poly([a, b, c, d], "p-stair");
    for (let i = 1; i < n; i++) s += `<polyline class="p-stair" points="${pts([mix(a, d, i / n), mix(b, c, i / n)])}"/>`;
    return s;
  }
  function bedShape(id, g) {
    const b = BEDS.find(x => x.id === id);
    let s = "";
    if (id === "couch") s = COUCH.map(q => poly(q, "p-bed")).join("");
    else {
      const [h1, f1, f2, h2] = g.shape;
      s = poly(g.shape, "p-bed");
      // Pillows at the head end
      for (const [k0, k1] of g.single ? [[.14, .86]] : [[.08, .46], [.54, .92]]) {
        const at = (k, m) => mix(mix(h1, h2, k), mix(f1, f2, k), m);
        s += g.single
          ? poly([mix(mix(h1, f1, k0), mix(h2, f2, k0), .05), mix(mix(h1, f1, k1), mix(h2, f2, k1), .05), mix(mix(h1, f1, k1), mix(h2, f2, k1), .2), mix(mix(h1, f1, k0), mix(h2, f2, k0), .2)], "p-pillow")
          : poly([at(k0, .06), at(k0, .27), at(k1, .27), at(k1, .06)], "p-pillow");
      }
    }
    return `<g class="p-place ${b.kind}" data-bed="${id}">${s}</g>`;
  }

  let order = 0;
  function floor(f) {
    const all = f.walls.map(turn), xs = all.map(p => p[0]), ys = all.map(p => p[1]);
    const x0 = Math.min(...xs) - 12, x1 = Math.max(...xs) + 12, y0 = Math.min(...ys) - 12, y1 = Math.max(...ys) + 12;
    const W = x1 - x0, H = y1 - y0;
    const el = document.createElement("div");
    el.className = "floor"; el.style.flexGrow = Math.round(W);
    el.innerHTML = `<h3></h3><div class="floor-plan"><svg viewBox="${[x0, y0, W, H].map(n => n.toFixed(1)).join(" ")}" aria-hidden="true">
      <defs><pattern id="hatch-${f.key}" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line y2="16" stroke="#2a2c31" stroke-width="2"/></pattern></defs>
      ${poly(f.walls, "p-floor")}${(f.rooms || []).map(r => poly(r, "p-room")).join("")}${(f.baths || []).map(r => poly(r, "p-bath")).join("")}
      ${f.void ? `<polygon class="p-void" fill="url(#hatch-${f.key})" points="${pts(f.void)}"/>` : ""}
      ${f.items.map(i => poly(i, "p-item")).join("")}${f.stairs.map(stairs).join("")}
      ${f.steps.map(l => `<polyline class="p-step" points="${pts(l)}"/>`).join("")}
      ${f.lines.map(l => line(l, "p-line")).join("")}<polygon class="p-wall" pathLength="1" points="${pts(f.walls)}"/>
      ${f.door ? line(f.door, "p-door") : ""}
      ${Object.entries(f.beds || {}).map(([id, g]) => bedShape(id, g)).join("")}
      ${f.labels.map(([k, en, x, y, small]) => { const [a, b] = turn([x, y]); return `<text class="${small ? "small" : ""}" x="${a.toFixed(1)}" y="${b.toFixed(1)}" data-k="${k}" data-en="${en}"></text>`; }).join("")}
    </svg></div>`;
    const box = el.querySelector(".floor-plan");
    for (const [id, g] of Object.entries(f.beds || {})) {
      const [x, y] = turn(g.tag), tag = document.createElement("button");
      tag.type = "button"; tag.dataset.bed = id;
      tag.className = "bed-tag" + (g.up ? " up" : g.down ? " down" : "");
      tag.style.left = (x - x0) / W * 100 + "%"; tag.style.top = (y - y0) / H * 100 + "%";
      tag.style.setProperty("--i", order++);
      box.append(tag);
    }
    return el;
  }

  const span2 = (cls, text) => { const s = document.createElement("span"); s.className = cls; s.textContent = text; return s; };

  // All wording, in the current language. Shapes stay, so a language switch does not replay the entrance
  function render() {
    const and = I18N.t("beds.and", " & ");
    plan.querySelectorAll(".floor").forEach((el, i) => { el.querySelector("h3").textContent = I18N.t("beds." + FLOORS[i].key, FLOORS[i].en); });
    plan.querySelectorAll("text").forEach(t => { t.textContent = I18N.t("plan." + t.dataset.k, t.dataset.en); });
    for (const b of BEDS) {
      const [name, where, note] = words(b), tag = plan.querySelector(`.bed-tag[data-bed="${b.id}"]`);
      const parts = guests(b).map(n => span2("name", n));
      if (left(b)[1]) parts.push(span2("open", freeText(b)));
      if (note || b.kind === "couch") parts.push(span2("note", note || name));
      tag.replaceChildren(...parts);
      tag.classList.toggle("is-free", !!left(b)[1]);
      tag.setAttribute("aria-label", [name, where, guests(b).join(and), left(b)[1] ? freeText(b) : "", note].filter(Boolean).join(", "));
    }
    list.replaceChildren(...BEDS.map(b => {
      const [name, where, note] = words(b), li = document.createElement("li");
      li.dataset.bed = b.id;
      const free = left(b)[1] ? freeText(b) : "";
      li.append(span2("who", name), span2("what", [where, note].filter(Boolean).join(" · ")),
        span2("guests" + (guests(b).length ? "" : " open"), [guests(b).join(and), free].filter(Boolean).join(" · ")));
      return li;
    }));
    const sum = [0, 1].map(k => BEDS.reduce((t, b) => t + left(b)[k], 0));
    total.hidden = !sum[1];
    total.querySelector(".num").textContent = span(sum);
    $("bedsTell").hidden = online; $("bedsHow").hidden = !online;
    root.classList.toggle("online", online);
  }

  // ---------- Reservations ----------
  const dlg = $("bedDialog"), form = $("bedForm"), namesBox = $("bedNames"), msg = $("bedMsg"), go = $("bedGo"), mineBox = $("bedMine");
  let place = null, busy = false, chosen = null;
  // Keys of the reservations made on this device, so the same person can cancel them
  let mine = [];
  try { mine = JSON.parse(localStorage.getItem("beds")) || []; } catch (e) {}
  const saveMine = () => { try { localStorage.setItem("beds", JSON.stringify(mine)); } catch (e) {} };

  async function ask(body) {
    // Plain text keeps it a simple request: Google's script does not answer the browser's extra CORS check
    const r = await fetch(RESERVE_URL, body && { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify(body) });
    const a = await r.json();
    if (a.taken) { taken = a.taken; online = true; }
    return a;
  }
  async function refresh() {
    if (busy || document.hidden) return;
    try { await ask(); render(); if (dlg.open) fill(); } catch (e) {}
  }
  const ERR = {
    full: ["beds.e.full", "Someone was faster: this place is now taken."],
    twice: ["beds.e.twice", "This name already has a place."],
    name: ["beds.e.name", "Choose your name first."],
    net: ["beds.e.net", "That did not go through. Please try again."],
  };
  const say = (k, good) => { msg.textContent = good || (k ? I18N.t(...(ERR[k] || ERR.net)) : ""); msg.classList.toggle("bad", !!k); };

  function fill() {
    const [name, where, note] = words(place), free = left(place)[1];
    $("bedDlgName").textContent = name;
    $("bedDlgWhere").textContent = [where, note].filter(Boolean).join(" · ");
    $("bedDlgWho").textContent = [guests(place).join(I18N.t("beds.and", " & ")), free ? freeText(place) : I18N.t("beds.full", "Full")].filter(Boolean).join(" · ");
    // Names that already have a place cannot be picked again
    const placed = Object.values(taken).flat(), open = INVITED.filter(n => !placed.includes(n));
    if (!open.includes(chosen)) chosen = null;
    form.hidden = !free || !open.length;
    namesBox.replaceChildren(...open.map(n => {
      const b = document.createElement("button");
      b.type = "button"; b.textContent = n; b.setAttribute("aria-pressed", n === chosen);
      b.addEventListener("click", () => {
        chosen = n; say("");
        namesBox.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b));
      });
      return b;
    }));
    const here = mine.filter(m => m.place === place.id && (taken[m.place] || []).includes(m.name));
    mineBox.replaceChildren(...here.map(m => {
      const p = document.createElement("p"), b = document.createElement("button");
      b.type = "button"; b.textContent = I18N.t("beds.cancel", "Cancel");
      b.setAttribute("aria-label", b.textContent + ": " + m.name);
      b.addEventListener("click", () => send({ action: "cancel", key: m.key }, () => {
        mine = mine.filter(x => x.key !== m.key); saveMine();
        say("", I18N.t("beds.gone", "Cancelled."));
      }));
      p.append(span2("name", m.name), b); return p;
    }));
  }
  async function send(body, done) {
    if (busy) return;
    busy = true; go.disabled = true; dlg.classList.add("busy"); say("");
    try {
      const a = await ask(body);
      if (a.ok) done(a); else say(a.error);
    } catch (e) { say("net"); }
    busy = false; go.disabled = false; dlg.classList.remove("busy");
    render(); fill();
  }
  function openDialog(b) { place = b; say(""); chosen = null; fill(); dlg.showModal(); }
  form.addEventListener("submit", e => {
    e.preventDefault();
    const name = chosen, at = place.id;
    if (!name) return say("name");
    send({ action: "reserve", place: at, name }, a => {
      mine.push({ place: at, name, key: a.key }); saveMine();
      say("", I18N.t("beds.done", "Reserved. Good night, {n}.").replace("{n}", name));
    });
  });
  $("bedClose").addEventListener("click", () => dlg.close());
  dlg.addEventListener("click", e => { if (e.target === dlg) dlg.close(); });

  // Point at (or tap) a tag, a bed or a row: that place lights up everywhere, the rest dims
  let pinned = null;
  function light(id) {
    root.classList.toggle("picking", !!id);
    root.querySelectorAll("[data-bed]").forEach(e => e.classList.toggle("on", e.dataset.bed === id));
  }
  const idOf = e => e.target.closest?.("[data-bed]")?.dataset.bed || null;
  root.addEventListener("pointerover", e => { if (e.pointerType === "mouse") light(idOf(e) || pinned); });
  root.addEventListener("pointerleave", () => light(pinned));
  root.addEventListener("click", e => {
    if (dlg.contains(e.target)) return;
    const id = idOf(e), b = BEDS.find(x => x.id === id);
    if (online && b && b.free[1]) { pinned = null; light(null); return openDialog(b); }
    pinned = id === pinned ? null : id; light(pinned);
  });

  plan.append(...FLOORS.map(floor));
  render();
  document.addEventListener("langchange", render);
  if (RESERVE_URL) { refresh(); setInterval(refresh, 20000); document.addEventListener("visibilitychange", refresh); }

  // Each floor draws itself when it scrolls into view, then its tags pop up one by one
  const seen = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add("in"); seen.unobserve(e.target); }
  }), { threshold: 0.25 });
  plan.querySelectorAll(".floor").forEach(f => seen.observe(f));
})();

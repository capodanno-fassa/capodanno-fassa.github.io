/* NYE · Val di Fassa: the page after midnight. Happy New Year screen, then a thank-you by name.
   Names come from js/contribute.js and js/beds.js, so a correction there shows here too. */
(function thanks() {
  if (!window.NIGHT) return;
  const HOSTS = ["Lorenzo", "Sara"];
  const TEXT = {
    date:  { en: "Val di Fassa · 01 · 01 · 2027", it: "Val di Fassa · 01 · 01 · 2027" },
    happy: { en: "Happy New Year", it: "Buon Anno" },
    down:  { en: "Scroll down", it: "Scorri in basso" },
    eyebrow: { en: "From Lorenzo and Sara", it: "Da Lorenzo e Sara" },
    title: { en: "Thank you", it: "Grazie" },
    words: { en: "There is a part of each of you in this night. We wish you a wonderful new year.",
             it: "In questa notte c'è una parte di ognuno di voi. Vi auguriamo un anno meraviglioso." },
    bed:   { en: "Still need a bed? Tap a free place.", it: "Vi serve ancora un letto? Toccate un posto libero." },
    bedAsk: { en: "Still need a bed? Ask Lorenzo.", it: "Vi serve ancora un letto? Chiedete a Lorenzo." },
  };
  const t = k => TEXT[k][I18N.lang === "it" ? "it" : "en"];
  let root = null, watchers = [], show = null, bedNotes = [];

  // Every guest once, in alphabetical order (never by amount), with what they brought, if listed
  function guests() {
    const bought = typeof CONTRIBUTIONS === "undefined" ? [] : CONTRIBUTIONS;
    const names = [
      ...(typeof INVITED === "undefined" ? [] : INVITED),
      ...(typeof BEDS === "undefined" ? [] : BEDS.flatMap(b => b.names)),
      ...bought.map(c => c.name),
    ];
    return [...new Set(names)].filter(n => !HOSTS.includes(n)).sort((a, b) => a.localeCompare(b))
      .map(name => ({ name, items: bought.filter(c => c.name === name).map(c => I18N.lang === "it" ? c.it : c.en) }));
  }

  function render() {
    if (!root) return;
    root.querySelectorAll("[data-nt]").forEach(e => { e.textContent = t(e.dataset.nt); });
    root.querySelector(".nt-cue").setAttribute("aria-label", t("down"));
    root.querySelector(".nt-names").replaceChildren(...guests().map((g, i) => {
      const li = document.createElement("li"), n = document.createElement("span");
      li.style.setProperty("--i", i);
      n.className = "nt-name"; n.textContent = g.name; li.append(n);
      if (g.items.length) {
        const w = document.createElement("span");
        w.className = "nt-item"; w.textContent = g.items.join(" · "); li.append(w);
      }
      return li;
    }));
    bedNotes.forEach(p => { p.textContent = t(p.dataset.key); });
  }

  function stopSky() { if (show) { show.stop(); show = null; } }
  function watch(el, options, fn) {
    const o = new IntersectionObserver(es => es.forEach(fn), options);
    o.observe(el); watchers.push(o);
    return o;
  }

  NIGHT.register("after", {
    show(el) {
      if (root) return;
      root = el;
      el.innerHTML = `
        <div class="nt-hero">
          <div class="nt-view" aria-hidden="true"></div>
          <canvas class="nt-sky" aria-hidden="true"></canvas>
          <div class="nt-shade"></div>
          <h1 class="nt-wish"><em data-nt="happy"></em> <span class="nt-year">2027</span></h1>
          <p class="nt-date" data-nt="date"></p>
          <a class="scroll-cue nt-cue" href="#ntThanks"><span></span></a>
        </div>
        <div class="nt-thanks" id="ntThanks">
          <p class="eyebrow" data-nt="eyebrow"></p>
          <h2 data-nt="title"></h2>
          <p class="nt-words" data-nt="words"></p>
          <ul class="nt-names"></ul>
        </div>`;
      // After midnight the beds section asks a different question
      const how = document.getElementById("bedsHow");
      if (how) {
        bedNotes = ["bed", "bedAsk"].map(key => {
          const p = document.createElement("p");
          p.className = "lede nt-" + key; p.dataset.key = key;
          return p;
        });
        how.after(...bedNotes);
      }
      render();
      document.addEventListener("langchange", render);

      const sky = el.querySelector(".nt-sky");
      watch(sky, { threshold: .05 }, e => {
        stopSky();
        if (e.isIntersecting && NIGHT.fireworks) show = NIGHT.fireworks(sky, { intensity: .2 });
      });
      watch(el.querySelector(".nt-thanks"), { threshold: .15 }, e => { if (e.isIntersecting) e.target.classList.add("in"); });
    },
    hide(el) {
      watchers.forEach(o => o.disconnect()); watchers = [];
      stopSky();
      document.removeEventListener("langchange", render);
      bedNotes.forEach(p => p.remove()); bedNotes = [];
      el.replaceChildren();
      root = null;
    },
  });
})();

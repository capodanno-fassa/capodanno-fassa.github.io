/* NYE · Val di Fassa: who has paid for what, and the PayPal amount slider */

// One line per person. The page sorts them, highest amount first.
// eur: null = not bought yet, shown last without a figure.
// Public repo: first names only.
// SAMPLE DATA, invented people and amounts, only to judge the look.
// Remove or replace with the real entries before shipping to the public page.
const CONTRIBUTIONS = [
  { name: "Cometa", en: "Meat, cheese and everything for the main course", it: "Carne, formaggi e tutto per il piatto principale", eur: 180 },
  { name: "Fiocco", en: "Wine and bubbles", it: "Vino e bollicine", eur: 95 },
  { name: "Lanterna", en: "Plates, glasses, candles, table decorations and the lights for the terrace", it: "Piatti, bicchieri, candele, decorazioni per la tavola e luci per la terrazza", eur: 50 },
  { name: "Abete", en: "Dessert", it: "Dolce", eur: 24 },
  { name: "Brina", en: "Ice and lemons", it: "Ghiaccio e limoni", eur: 8 },
  { name: "Scintilla", en: "Fireworks", it: "Fuochi d'artificio", eur: null },
];

const PAYPAL = "https://paypal.me/lorenzotomaselli";
// Slider stops: fine steps for small amounts, wide steps towards 500 (roughly exponential)
const STOPS = [0, 1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 35, 40, 45, 50, 60, 70, 80, 90, 100,
  120, 140, 160, 180, 200, 250, 300, 350, 400, 450, 500];

(function contribute() {
  const list = $("contribList"), range = $("payRange"), amount = $("payAmount"), btn = $("payBtn");

  function renderList() {
    const rows = [...CONTRIBUTIONS].sort((a, b) => (b.eur ?? -1) - (a.eur ?? -1));
    list.hidden = !rows.length;
    list.replaceChildren(...rows.map(c => {
      const li = document.createElement("li");
      const cell = (cls, text) => {
        const s = document.createElement("span");
        s.className = cls; s.textContent = text; li.append(s);
      };
      cell("who", c.name);
      cell("what", I18N.lang === "it" ? c.it : c.en);
      cell("eur", c.eur == null ? I18N.t("pay.soon", "To come") : "€ " + c.eur);
      if (c.eur == null) li.classList.add("soon");
      return li;
    }));
  }

  function renderAmount() {
    const eur = STOPS[range.value];
    amount.textContent = "€ " + eur;
    range.setAttribute("aria-valuetext", eur + " euro");
    range.style.setProperty("--fill", (range.value / range.max) * 100 + "%");
    // No amount chosen: the button is not a link yet
    if (eur) { btn.href = PAYPAL + "/" + eur + "EUR"; btn.removeAttribute("aria-disabled"); }
    else { btn.removeAttribute("href"); btn.setAttribute("aria-disabled", "true"); }
  }

  range.max = STOPS.length - 1;
  range.addEventListener("input", renderAmount);
  document.addEventListener("langchange", renderList);
  renderList();
  renderAmount();
})();

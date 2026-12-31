/* NYE · Val di Fassa: who has paid for what, and the PayPal amount slider */

// One line per person. The page sorts them, highest amount first.
// eur: null = not bought yet, shown last without a figure.
// Public repo: first names only.
const CONTRIBUTIONS = [
  { name: "Sara", en: "Decorations", it: "Decorazioni", eur: 50 },
  { name: "Damiano", en: "Fireworks", it: "Fuochi d'artificio", eur: 60 },
  { name: "Lorenzo", en: "Food and drinks", it: "Cibo e bevande", eur: 220 },
  { name: "Jasmine", en: "Plates and kitchenware", it: "Piatti e utensili da cucina", eur: 20 },
  { name: "Nicole", en: "Groceries", it: "Spesa", eur: 20 },
];

const PAYPAL = "https://paypal.me/lorenzotomaselli";
// Slider stops: fine steps for small amounts, wide steps towards 500 (roughly exponential)
const STOPS = [0, 1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 35, 40, 45, 50, 60, 70, 80, 90, 100,
  120, 140, 160, 180, 200, 250, 300, 350, 400, 450, 500];

(function contribute() {
  const list = $("contribList"), total = $("contribTotal"), range = $("payRange"), amount = $("payAmount"), btn = $("payBtn");

  // Whole euros stay short (60); cents get two digits, with a comma in Italian
  const money = eur => {
    const s = Number.isInteger(eur) ? String(eur) : eur.toFixed(2);
    return "€ " + (I18N.lang === "it" ? s.replace(".", ",") : s);
  };

  function renderList() {
    const rows = [...CONTRIBUTIONS].sort((a, b) => (b.eur ?? -1) - (a.eur ?? -1));
    list.hidden = !rows.length;
    // Sum in cents, so amounts like 48.86 add up exactly
    const sum = rows.reduce((t, c) => t + Math.round((c.eur ?? 0) * 100), 0) / 100;
    total.hidden = !sum;
    total.querySelector(".eur").textContent = money(sum);
    list.replaceChildren(...rows.map(c => {
      const li = document.createElement("li");
      const cell = (cls, text) => {
        const s = document.createElement("span");
        s.className = cls; s.textContent = text; li.append(s);
      };
      cell("who", c.name);
      cell("what", I18N.lang === "it" ? c.it : c.en);
      cell("eur", c.eur == null ? I18N.t("pay.soon", "To come") : money(c.eur));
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

/* NYE · Val di Fassa: forecast for the party days, shown as icons.
   Source: Open-Meteo (free, no key, credit in the footer). Loaded fresh on every visit. */
(function weather() {
  const section = $("weather");
  if (!section) return;
  const days = [...section.querySelectorAll("[data-day]")];
  const url = "https://api.open-meteo.com/v1/forecast?latitude=46.446&longitude=11.690&elevation=1500" +
    "&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=Europe%2FRome" +
    "&start_date=" + days[0].dataset.day + "&end_date=" + days[days.length - 1].dataset.day;

  const CLOUD = '<path d="M18 40a9 9 0 0 1 1-18 13 13 0 0 1 25-2 10 10 0 0 1 2 20z"/>';
  const FLAKE = (x, y) => `<path d="M${x} ${y - 4}v8M${x - 3.5} ${y - 2}l7 4M${x + 3.5} ${y - 2}l-7 4"/>`;
  const ICONS = {
    clear: '<circle cx="32" cy="32" r="11"/><path d="M32 8v6M32 50v6M8 32h6M50 32h6M15 15l4.3 4.3M44.7 44.7l4.3 4.3M49 15l-4.3 4.3M19.3 44.7L15 49"/>',
    partly: '<path d="M37 17a9 9 0 0 1 14 11M44 5v4M57 18h-4M53.5 8.5l-3 3M34.5 8.5l3 3"/><g transform="translate(-4 10)">' + CLOUD + '</g>',
    cloudy: '<g transform="translate(0 4)">' + CLOUD + '</g>',
    fog: CLOUD + '<path d="M14 48h36M20 55h24"/>',
    rain: CLOUD + '<path d="M22 47l-3 8M33 47l-3 8M44 47l-3 8"/>',
    snow: CLOUD + FLAKE(20, 51) + FLAKE(32, 56) + FLAKE(44, 51),
    storm: CLOUD + '<path d="M34 44l-6 8h8l-6 8"/>'
  };
  // WMO weather codes → icon and the word read out by screen readers
  function kind(c) {
    if (c <= 1) return ["clear", "Clear sky"];
    if (c === 2) return ["partly", "Partly cloudy"];
    if (c === 3) return ["cloudy", "Cloudy"];
    if (c <= 48) return ["fog", "Fog"];
    if (c >= 95) return ["storm", "Thunderstorm"];
    if ((c >= 71 && c <= 77) || c === 85 || c === 86) return ["snow", "Snow"];
    return ["rain", "Rain"];
  }
  const deg = n => String(Math.round(n) || 0).replace("-", "−") + "°"; // "|| 0" avoids "-0"

  let data = null;
  function render() {
    if (!data) return;
    let shown = 0;
    days.forEach(el => {
      const i = data.time.indexOf(el.dataset.day);
      const code = data.weather_code[i], max = data.temperature_2m_max[i], min = data.temperature_2m_min[i];
      el.hidden = code == null || max == null || min == null;
      if (el.hidden) return;
      shown++;
      const [icon, word] = kind(code);
      el.querySelector(".wx-icon").innerHTML =
        `<svg viewBox="0 0 64 64" role="img" aria-label="${I18N.t("wx." + icon, word)}">${ICONS[icon]}</svg>`;
      el.querySelector(".wx-max").textContent = deg(max);
      el.querySelector(".wx-min").textContent = deg(min);
    });
    section.hidden = !shown;
  }

  fetch(url)
    .then(r => { if (!r.ok) throw 0; return r.json(); })
    .then(j => { data = j.daily; render(); })
    .catch(() => { section.hidden = true; }); // no forecast: no empty section
  document.addEventListener("langchange", render);
})();

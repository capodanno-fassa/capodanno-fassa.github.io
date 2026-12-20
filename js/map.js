/* NYE · Val di Fassa: 3D terrain maps (MapLibre GL, free data, no API key)
   - Hero: a slow cinematic orbit over the valley (not interactive)
   - Location: interactive 3D map with the house pin and the main peaks */

(function () {
  if (typeof maplibregl === "undefined") return; // library failed to load: hero stays a dark gradient

  const HOUSE = [11.6904771, 46.4458299]; // [lng, lat]
  const GMAPS = "https://www.google.com/maps/dir/?api=1&destination=46.4458299,11.6904771";
  const PEAKS = [
    { name: "Sassolungo",  m: "3,181 m", at: [11.7323, 46.5226] },
    { name: "Sella · Piz Boè", m: "3,152 m", at: [11.8297, 46.5094] },
    { name: "Marmolada",   m: "3,343 m", at: [11.8509, 46.4343] },
    { name: "Catinaccio",  m: "2,981 m", at: [11.6339, 46.4569] }
  ];
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Satellite (Sentinel-2 cloudless, EOX) draped over terrain (AWS Terrarium elevation tiles),
  // desaturated and darkened for a winter-night look.
  const dem = {
    type: "raster-dem",
    tiles: ["https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"],
    encoding: "terrarium", tileSize: 256, maxzoom: 14,
    attribution: "Terrain: Mapzen / AWS Open Data"
  };
  const style = {
    version: 8,
    sources: {
      sat: {
        type: "raster",
        tiles: ["https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2024_3857/default/g/{z}/{y}/{x}.jpg"],
        tileSize: 256, maxzoom: 15,
        attribution: '<a href="https://s2maps.eu" target="_blank" rel="noopener">Sentinel-2 cloudless 2024 by EOX</a>'
      },
      dem,
      hill: { ...dem }
    },
    layers: [
      { id: "bg", type: "background", paint: { "background-color": "#05070d" } },
      { id: "sat", type: "raster", source: "sat",
        paint: { "raster-saturation": -0.7, "raster-brightness-max": 0.78, "raster-contrast": 0.2, "raster-fade-duration": 400 } },
      { id: "hillshade", type: "hillshade", source: "hill",
        paint: { "hillshade-exaggeration": 0.45, "hillshade-shadow-color": "#000000",
                 "hillshade-highlight-color": "rgba(220,230,255,0.35)", "hillshade-illumination-direction": 315 } }
    ],
    terrain: { source: "dem", exaggeration: 1.25 },
    sky: {
      "sky-color": "#070b18", "horizon-color": "#1a2238", "fog-color": "#0a0e1a",
      "sky-horizon-blend": 0.7, "horizon-fog-blend": 0.5, "fog-ground-blend": 0.35, "atmosphere-blend": 0
    }
  };

  // ---------- Hero: cinematic orbit ----------
  const heroEl = document.getElementById("heroMap");
  if (heroEl) new IntersectionObserver((entries, obs) => {
    if (!entries[0].isIntersecting) return; obs.disconnect();
    const hero = new maplibregl.Map({
      container: heroEl, style,
      center: HOUSE, zoom: 12.2, pitch: 74, bearing: 20, maxPitch: 85,
      interactive: false, attributionControl: false, fadeDuration: 0
    });
    // Fade in only once every tile is loaded (no half-drawn strips), then start the orbit
    let started = false;
    const start = () => {
      if (started) return; started = true;
      heroEl.classList.add("ready");
      if (reduceMotion) return;
      let bearing = 20, visible = true, last = performance.now();
      new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(heroEl);
      (function spin(now) {
        const dt = Math.min(now - last, 50); last = now;
        if (visible && !document.hidden) { bearing = (bearing + dt * 0.0022) % 360; hero.setBearing(bearing); }
        requestAnimationFrame(spin);
      })(last);
    };
    hero.once("idle", start);
    setTimeout(start, 12000); // slow connection: show whatever has loaded
  }, { rootMargin: "400px" }).observe(heroEl);

  // ---------- Location: interactive map (created when scrolled near, to save phones the work) ----------
  const locEl = document.getElementById("locMap");
  if (!locEl) return;
  // Wide screens: house in the lower left, peaks behind it. Phones: house in the middle.
  const narrow = locEl.offsetWidth < 600;
  const VIEW = narrow
    ? { center: [11.715, 46.47], zoom: 10.5, pitch: 55, bearing: 8 }
    : { center: [11.745, 46.462], zoom: 10.95, pitch: 58, bearing: 8 };

  const lazy = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    lazy.disconnect();

    const map = new maplibregl.Map({
      container: locEl, style, ...VIEW, maxPitch: 80,
      cooperativeGestures: true,            // page scrolls normally; ctrl/two fingers move the map
      attributionControl: { compact: true }
    });
    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "top-left");

    // The house: pulsing gold pin, tap = directions in Google Maps
    const pin = document.createElement("a");
    pin.className = "pin";
    pin.href = GMAPS; pin.target = "_blank"; pin.rel = "noopener";
    pin.setAttribute("aria-label", "Directions in Google Maps");
    pin.innerHTML = '<span class="pin-label"></span>';
    const pinLabel = () => { pin.firstChild.textContent = I18N.t("loc.pin", "The Residence"); };
    pinLabel();
    document.addEventListener("langchange", pinLabel);
    new maplibregl.Marker({ element: pin, anchor: "center", opacityWhenCovered: "1" }).setLngLat(HOUSE).addTo(map);

    // Peak labels
    PEAKS.forEach(p => {
      const el = document.createElement("div");
      el.className = "peak";
      el.innerHTML = `<b>${p.name}</b><span>${p.m}</span>`;
      new maplibregl.Marker({ element: el, anchor: "bottom", opacityWhenCovered: "1" }).setLngLat(p.at).addTo(map);
    });

    // Gentle fly-in the first time it is shown
    map.once("load", () => {
      if (reduceMotion) return;
      map.jumpTo({ ...VIEW, zoom: 10.4, pitch: 40, bearing: -40 });
      map.easeTo({ ...VIEW, duration: 3500 });
    });

    document.getElementById("mapReset").addEventListener("click", () =>
      map.flyTo({ ...VIEW, duration: reduceMotion ? 0 : 2200 }));
  }, { rootMargin: "300px 0px" });
  lazy.observe(locEl);
})();

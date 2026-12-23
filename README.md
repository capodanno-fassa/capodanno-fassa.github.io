# NYE Party 2026 → 2027 · Val di Fassa

Static site, no build step. Hosted free on GitHub Pages: https://capodanno-fassa.github.io/

## Files
- `index.html`: all content (sections: hero countdown, residence, gallery, evening timeline, dinner, cellar, location map, info)
- `css/style.css`: design (black/white, champagne accent `--gold`, Inter + Cormorant Garamond)
- `js/i18n.js`: English/Italian switch. English text is in `index.html` (`data-i18n` keys), Italian in this file. `?lang=it` in the link opens Italian
- `js/main.js`: countdown, nav, scroll reveals, snow, photo/video slots
- `js/map.js`: 3D terrain maps (MapLibre GL; Sentinel-2 imagery by EOX + AWS Terrarium elevation, no API key)
- `media/`: optimised photos/videos used by the site

## Photos and videos
Raw files go in `~/Desktop/NYE Party media/`. They get resized/compressed into `media/` with the slot names
used in `index.html` (`house-hero.jpg`, `gallery-1..6.jpg`, `cellar.jpg`, `dinner.mp4`).
A missing file shows an elegant placeholder instead.

## Preview and publish
- Preview: `python3 -m http.server 8790 --bind 127.0.0.1` in this folder, open http://127.0.0.1:8790
- Publish: `git commit -am "update" && git push` (live in about a minute)

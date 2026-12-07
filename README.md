# Dunzo — The City Engine

A standalone Round 2 interactive Bengaluru fulfilment-network experience. This repository is the independent publication copy; the Round 1 repository and its live site remain separate and unchanged.

## Run locally

```sh
npm ci
npm run dev
```

## Build and publish

```sh
VITE_BASE_PATH=/Dunzo-City-Engine/ \
VITE_ROUND_ONE_URL=https://goyal-0174.github.io/Dunzo-Case-study/ npm run build
cp dist/city-engine/index.html dist/index.html
```

GitHub Pages for this repository serves the `main` branch root. The independent Actions workflow in `.github/workflows/deploy-city-engine.yml` builds the JavaScript project, verifies the generated City Engine entry and its production bundles, and updates the root publishing files with the compiled output. The build also copies MapLibre's separately packaged module worker into `dist/assets/`; vector and GeoJSON layers cannot finish loading without it. It does not publish the source `src/` entry as the website. The `/city-engine/` route is also retained.

The City Engine's “Round 1 Case” link points to the preserved original site: <https://goyal-0174.github.io/Dunzo-Case-study/>.

Live site: <https://goyal-0174.github.io/Dunzo-City-Engine/>

The map uses OSM-derived geography and CARTO tiles; proposed facility pins, catchments, flows and financial inputs/results are simulation assumptions. See `src/city-engine/SOURCES.md` for geographic data notes.

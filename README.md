# Dunzo — The City Engine

A standalone Round 2 interactive Bengaluru fulfilment-network experience. This repository is the independent publication copy; the Round 1 repository and its live site remain separate and unchanged.

## Run locally

```sh
npm ci
VITE_BASE_PATH=/ npm run dev
# Open http://localhost:5173/city-engine-entry.html
```

## Build and publish

```sh
VITE_BASE_PATH=/Dunzo-City-Engine/ \
VITE_ROUND_ONE_URL=https://goyal-0174.github.io/Dunzo-Case-study/ npm run build
cp dist/city-engine-entry.html dist/index.html
mkdir -p dist/city-engine
cp dist/city-engine-entry.html dist/city-engine/index.html
```

GitHub Pages for this repository serves the `main` branch root. Vite builds from the preserved `city-engine-entry.html` source template, which is not overwritten by the publishing workflow. The workflow in `.github/workflows/deploy-city-engine.yml` verifies the generated entry and its production bundles, then promotes the compiled output to both `dist/index.html` and `dist/city-engine/index.html`. The build also copies MapLibre's separately packaged module worker into `dist/assets/`; vector and GeoJSON layers cannot finish loading without it. Only compiled HTML, bundles and required assets are published, not the source `src/` entry.

The City Engine's “Round 1 Case” link points to the preserved original site: <https://goyal-0174.github.io/Dunzo-Case-study/>.

Live site: <https://goyal-0174.github.io/Dunzo-City-Engine/>

The map uses OSM-derived geography and CARTO tiles; proposed facility pins, catchments, flows and financial inputs/results are simulation assumptions. See `src/city-engine/SOURCES.md` for geographic data notes.

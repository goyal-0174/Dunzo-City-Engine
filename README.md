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

GitHub Pages is published by GitHub Actions, not directly from the `main` branch root. On pushes to `main` (or a manual workflow dispatch), `.github/workflows/deploy-city-engine.yml` installs dependencies, builds from the preserved `city-engine-entry.html` source template, promotes the compiled entry to both `dist/index.html` and `dist/city-engine/index.html`, and verifies the production JS/CSS assets and MapLibre module worker. It then uploads `dist/` with `actions/upload-pages-artifact` and deploys it to the `github-pages` environment with `actions/deploy-pages`. Only the compiled site and required assets are in the Pages artifact, not the source `src/` entry.

The City Engine's “Round 1 Case” link points to the preserved original site: <https://goyal-0174.github.io/Dunzo-Case-study/>.

Live site: <https://goyal-0174.github.io/Dunzo-City-Engine/>

The map uses OSM-derived geography and CARTO tiles; proposed facility pins, catchments, flows and financial inputs/results are simulation assumptions. See `src/city-engine/SOURCES.md` for geographic data notes.

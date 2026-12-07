# Dunzo — The City Engine

A standalone Round 2 interactive Bengaluru fulfilment-network experience. The City Engine is the default page in this repository; the original Round 1 GitHub repository and its deployment remain independent.

## Run locally

```sh
npm ci
npm run dev
```

## Build for GitHub Pages

```sh
VITE_BASE_PATH=/Dunzo-City-Engine/ npm run build
cp dist/city-engine/index.html dist/index.html
```

The independent workflow in `.github/workflows/deploy-city-engine.yml` builds the project, places the City Engine page at the deployment root and publishes the complete `dist` directory. The additional `/city-engine/` route is retained. The public site is served at:

<https://goyal-0174.github.io/Dunzo-City-Engine/>

The map uses OSM-derived geography and CARTO tiles; proposed facility pins, catchments, flows and all financial inputs/results are clearly presented as simulation assumptions. See `src/city-engine/SOURCES.md` for geographic data notes.

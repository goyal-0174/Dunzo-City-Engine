import { copyFile, mkdir } from 'node:fs/promises';

const source = new URL('../node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs', import.meta.url);
const outputDirectory = new URL('../dist/assets/', import.meta.url);
const output = new URL('maplibre-gl-worker.mjs', outputDirectory);

await mkdir(outputDirectory, { recursive: true });
await copyFile(source, output);
console.log('Copied MapLibre vector/GeoJSON worker to dist/assets/maplibre-gl-worker.mjs');

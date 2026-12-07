import { useEffect, useRef, useState } from 'react';
import {
  CLUSTERS,
  HUB,
  MODEL_DEFAULTS,
  PALETTE,
  ROUTE_DEFINITIONS,
  SUPPLIER_ORIGINS,
  makeCircle,
} from './data.js';

const STYLE_URL = 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json';
const ROUTE_SOURCE = 'city-engine-road-routes';
const CATCHMENT_SOURCE = 'city-engine-catchments';

const routeCollection = {
  type: 'FeatureCollection',
  features: ROUTE_DEFINITIONS.map((route) => ({
    type: 'Feature',
    geometry: { type: 'LineString', coordinates: route.coordinates },
    properties: {
      id: route.id,
      kind: route.kind,
      cluster: route.cluster ?? 'network',
      distanceM: route.distanceM,
      label: route.label,
    },
  })),
};

const catchmentCollection = {
  type: 'FeatureCollection',
  features: CLUSTERS.map((cluster) => ({
    ...makeCircle(cluster.store, MODEL_DEFAULTS.catchmentRadiusKm),
    properties: { cluster: cluster.id, name: cluster.name, radiusKm: MODEL_DEFAULTS.catchmentRadiusKm },
  })),
};

function addVectorLayer(map, layer, beforeId) {
  if (!map.getLayer(layer.id)) map.addLayer(layer, beforeId);
}

function addOperationalLayers(map) {
  map.addSource(CATCHMENT_SOURCE, { type: 'geojson', data: catchmentCollection });
  map.addSource(ROUTE_SOURCE, { type: 'geojson', data: routeCollection, lineMetrics: true });

  const buildingBefore = map.getLayer('building') ? 'building' : undefined;
  addVectorLayer(map, {
    id: 'city-engine-catchment-fill',
    type: 'fill',
    source: CATCHMENT_SOURCE,
    paint: {
      'fill-color': [
        'match', ['get', 'cluster'],
        'a', PALETTE.a, 'b', PALETTE.b, 'c', PALETTE.c,
        '#ffffff',
      ],
      'fill-opacity': 0.075,
    },
  }, buildingBefore);
  addVectorLayer(map, {
    id: 'city-engine-catchment-outline',
    type: 'line',
    source: CATCHMENT_SOURCE,
    paint: {
      'line-color': [
        'match', ['get', 'cluster'],
        'a', PALETTE.a, 'b', PALETTE.b, 'c', PALETTE.c,
        '#ffffff',
      ],
      'line-width': ['interpolate', ['linear'], ['zoom'], 10, 1, 14, 2],
      'line-opacity': 0.76,
      'line-dasharray': [1.4, 1.1],
    },
  }, buildingBefore);

  // The Carto Protomaps vector style exposes OSM-derived building footprints in the
  // `buildings` source-layer. Explicit heights are used where present; untagged
  // buildings receive a restrained 9 m visual estimate, not a claim about their height.
  if (map.getSource('protomaps')) {
    addVectorLayer(map, {
      id: 'city-engine-buildings-3d',
      type: 'fill-extrusion',
      source: 'protomaps',
      'source-layer': 'buildings',
      minzoom: 12.5,
      paint: {
        'fill-extrusion-color': [
          'interpolate', ['linear'], ['zoom'],
          12.5, '#1c2626',
          15, '#31403d',
        ],
        'fill-extrusion-height': [
          'interpolate', ['linear'], ['zoom'],
          12.5, 0,
          13.4, [
            'max', 9,
            ['coalesce',
              ['to-number', ['get', 'height'], 9],
              ['to-number', ['get', 'render_height'], 9],
              9,
            ],
          ],
        ],
        'fill-extrusion-base': [
          'coalesce',
          ['to-number', ['get', 'min_height'], 0],
          ['to-number', ['get', 'render_min_height'], 0],
          0,
        ],
        'fill-extrusion-opacity': 0.79,
        'fill-extrusion-vertical-gradient': true,
      },
    }, buildingBefore);
  }

  const beforeLabel = map.getStyle().layers.find((layer) => layer.type === 'symbol')?.id;
  addVectorLayer(map, {
    id: 'city-engine-procurement-lines',
    type: 'line',
    source: ROUTE_SOURCE,
    filter: ['==', ['get', 'kind'], 'procurement'],
    paint: {
      'line-color': '#d9caa7',
      'line-width': ['interpolate', ['linear'], ['zoom'], 9, 1.4, 14, 2.6],
      'line-opacity': 0.78,
      'line-dasharray': [1.4, 1.3],
    },
    layout: { visibility: 'none', 'line-cap': 'round', 'line-join': 'round' },
  }, beforeLabel);
  addVectorLayer(map, {
    id: 'city-engine-distribution-lines',
    type: 'line',
    source: ROUTE_SOURCE,
    filter: ['==', ['get', 'kind'], 'distribution'],
    paint: {
      'line-color': '#d6e1d9',
      'line-width': ['interpolate', ['linear'], ['zoom'], 9, 1.7, 14, 3.4],
      'line-opacity': 0.78,
      'line-dasharray': [1, 0.65],
    },
    layout: { visibility: 'none', 'line-cap': 'round', 'line-join': 'round' },
  }, beforeLabel);
  addVectorLayer(map, {
    id: 'city-engine-lastmile-lines',
    type: 'line',
    source: ROUTE_SOURCE,
    filter: ['==', ['get', 'kind'], 'lastmile'],
    paint: {
      'line-color': [
        'match', ['get', 'cluster'],
        'a', PALETTE.a, 'b', PALETTE.b, 'c', PALETTE.c,
        '#ffffff',
      ],
      'line-width': ['interpolate', ['linear'], ['zoom'], 9, 1.3, 14, 2.7],
      'line-opacity': 0.9,
      'line-dasharray': [1, 0.7],
    },
    layout: { visibility: 'none', 'line-cap': 'round', 'line-join': 'round' },
  }, beforeLabel);
}

function storeMarkup(cluster) {
  return `<span class="store-marker-pin" style="--cluster-color:${cluster.color}"><span>${cluster.label}</span></span><span class="store-marker-copy"><strong>${cluster.name}</strong><small>PROPOSED STORE · ${cluster.orders} / DAY SIM</small></span>`;
}

function truckMarkup() {
  return '<svg viewBox="0 0 28 20" aria-hidden="true"><path d="M2.5 5.5h13v10h-13zM15.5 8h5l4 4v3.5h-9z"/><circle cx="8" cy="16.5" r="2"/><circle cx="20.5" cy="16.5" r="2"/></svg>';
}

function bikeMarkup() {
  return '<svg viewBox="0 0 24 22" aria-hidden="true"><circle cx="5" cy="16" r="3.2"/><circle cx="19" cy="16" r="3.2"/><path d="m5 16 4-7h4l3 7H5Zm4-7-2-2m6 2h3l3 7m-8-7 3 7"/></svg>';
}

function pointAtDistance(coordinates, distance) {
  if (coordinates.length < 2) return coordinates[0] ?? [0, 0];
  let remaining = distance;
  for (let index = 1; index < coordinates.length; index += 1) {
    const from = coordinates[index - 1];
    const to = coordinates[index];
    const radians = Math.PI / 180;
    const latitudeDifference = (to[1] - from[1]) * radians;
    const longitudeDifference = (to[0] - from[0]) * radians;
    const haversine = Math.sin(latitudeDifference / 2) ** 2
      + Math.cos(from[1] * radians) * Math.cos(to[1] * radians) * Math.sin(longitudeDifference / 2) ** 2;
    const segmentLength = 2 * 6371008.8 * Math.asin(Math.sqrt(haversine));
    if (remaining <= segmentLength || index === coordinates.length - 1) {
      const portion = segmentLength > 0 ? Math.min(1, remaining / segmentLength) : 0;
      const latitudeScale = Math.cos((from[1] * Math.PI) / 180);
      const dx = (to[0] - from[0]) * latitudeScale;
      const dy = to[1] - from[1];
      const rotation = (Math.atan2(dx, dy) * 180) / Math.PI;
      return {
        coordinates: [from[0] + (to[0] - from[0]) * portion, from[1] + (to[1] - from[1]) * portion],
        rotation,
      };
    }
    remaining -= segmentLength;
  }
  return { coordinates: coordinates.at(-1), rotation: 0 };
}

function markerButton(className, label, markup) {
  const element = document.createElement('button');
  element.type = 'button';
  element.className = className;
  element.setAttribute('aria-label', label);
  element.innerHTML = markup;
  return element;
}

export default function CityMap({ stage, selectedClusterId, reducedMotion, onUserAction, onSelectCluster, onGoToNetwork, onVehicleSelect }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markerTypeRef = useRef(null);
  const markerRegistryRef = useRef({ stores: [], hub: null, suppliers: [], vehicles: [] });
  const callbacksRef = useRef({});
  const [ready, setReady] = useState(false);
  const [mapError, setMapError] = useState(false);

  useEffect(() => {
    callbacksRef.current = { onUserAction, onSelectCluster, onGoToNetwork, onVehicleSelect };
  }, [onUserAction, onSelectCluster, onGoToNetwork, onVehicleSelect]);

  useEffect(() => {
    if (!containerRef.current) return undefined;
    let cancelled = false;
    let styleReady = false;
    let map = null;
    let timeout = 0;

    const initializeMap = async () => {
      try {
        const { Map: MapLibreMap, Marker, NavigationControl } = await import('maplibre-gl');
        if (cancelled) return;
        markerTypeRef.current = Marker;
        map = new MapLibreMap({
          container: containerRef.current,
          style: STYLE_URL,
          center: [77.635, 12.943],
          zoom: 10.6,
          pitch: 48,
          bearing: -17,
          maxPitch: 72,
          minZoom: 9.5,
          maxZoom: 17.5,
          antialias: true,
          attributionControl: { compact: true },
          cooperativeGestures: true,
        });
        mapRef.current = map;
        map.addControl(new NavigationControl({ showCompass: true, visualizePitch: true }), 'top-right');

        timeout = window.setTimeout(() => {
          if (!styleReady) setMapError(true);
        }, 18000);

        const onLoad = () => {
          styleReady = true;
          window.clearTimeout(timeout);
          try {
            addOperationalLayers(map);
            map.on('click', 'city-engine-catchment-fill', (event) => {
              const cluster = event.features?.[0]?.properties?.cluster;
              if (!cluster) return;
              callbacksRef.current.onUserAction?.();
              callbacksRef.current.onSelectCluster?.(cluster);
            });
            map.on('mouseenter', 'city-engine-catchment-fill', () => { map.getCanvas().style.cursor = 'pointer'; });
            map.on('mouseleave', 'city-engine-catchment-fill', () => { map.getCanvas().style.cursor = ''; });
            const pauseForManualCameraGesture = (event) => {
              // Guided flyTo camera transitions also emit these events; only user gestures carry originalEvent.
              if (event.originalEvent) callbacksRef.current.onUserAction?.();
            };
            map.on('dragstart', pauseForManualCameraGesture);
            map.on('rotatestart', pauseForManualCameraGesture);
            map.on('pitchstart', pauseForManualCameraGesture);
            map.getCanvas().addEventListener('wheel', callbacksRef.current.onUserAction, { passive: true });
            map.getCanvas().addEventListener('touchstart', callbacksRef.current.onUserAction, { passive: true });
            containerRef.current?.addEventListener('pointerdown', (event) => {
              if (event.target.closest('.maplibregl-ctrl')) callbacksRef.current.onUserAction?.();
            }, true);
            setReady(true);
          } catch (error) {
            console.error('City map layer setup failed', error);
            setMapError(true);
          }
        };

        const onMapError = (event) => {
          if (!styleReady && event?.error) setMapError(true);
        };

        map.on('load', onLoad);
        map.on('error', onMapError);
      } catch (error) {
        console.error('City map could not initialize', error);
        if (!cancelled) setMapError(true);
      }
    };

    void initializeMap();

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
      map?.getCanvas()?.removeEventListener('wheel', callbacksRef.current.onUserAction);
      map?.getCanvas()?.removeEventListener('touchstart', callbacksRef.current.onUserAction);
      map?.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const MarkerClass = markerTypeRef.current;
    if (!ready || !mapRef.current || !MarkerClass) return undefined;
    const map = mapRef.current;
    const registry = { stores: [], hub: null, suppliers: [], vehicles: [] };

    CLUSTERS.forEach((cluster) => {
      const element = markerButton(
        `city-map-store-marker city-map-store-marker--${cluster.id}`,
        `Cluster ${cluster.label}, ${cluster.name}: proposed simulated dark store, ${cluster.orders} simulated orders per day`,
        storeMarkup(cluster),
      );
      element.style.setProperty('--cluster-color', cluster.color);
      element.addEventListener('click', (event) => {
        event.stopPropagation();
        callbacksRef.current.onUserAction?.();
        callbacksRef.current.onSelectCluster?.(cluster.id);
      });
      const marker = new MarkerClass({ element, anchor: 'bottom', offset: [0, -5] })
        .setLngLat(cluster.store)
        .addTo(map);
      registry.stores.push({ cluster, marker, element });
    });

    const hubElement = markerButton(
      'city-map-hub-marker',
      'Proposed simulated central distribution hub in Ejipura',
      '<span class="hub-marker-glyph">H</span><span class="hub-marker-copy"><strong>EJIPURA</strong><small>PROPOSED HUB · SIMULATED</small></span>',
    );
    hubElement.addEventListener('click', (event) => {
      event.stopPropagation();
      callbacksRef.current.onUserAction?.();
      callbacksRef.current.onGoToNetwork?.();
    });
    const hubMarker = new MarkerClass({ element: hubElement, anchor: 'bottom', offset: [0, -5] })
      .setLngLat(HUB.coordinates)
      .addTo(map);
    registry.hub = { marker: hubMarker, element: hubElement };

    SUPPLIER_ORIGINS.forEach((origin) => {
      const element = markerButton(
        'city-map-supplier-marker',
        `${origin.name}: illustrative supplier-area origin, not a verified Reliance facility`,
        `<span class="supplier-marker-dot"></span><span class="supplier-marker-copy"><strong>${origin.name.toUpperCase()}</strong><small>ILLUSTRATIVE ORIGIN</small></span>`,
      );
      element.addEventListener('click', (event) => {
        event.stopPropagation();
        callbacksRef.current.onUserAction?.();
        callbacksRef.current.onVehicleSelect?.({ kind: 'procurement', label: `${origin.name} → central hub`, distanceM: ROUTE_DEFINITIONS.find((route) => route.id === `procurement-${origin.id}`)?.distanceM });
      });
      const marker = new MarkerClass({ element, anchor: 'bottom', offset: [0, -4] })
        .setLngLat(origin.coordinates)
        .addTo(map);
      registry.suppliers.push({ marker, element });
    });

    ROUTE_DEFINITIONS.forEach((route, index) => {
      const isBike = route.kind === 'lastmile';
      const element = markerButton(
        `city-map-vehicle-marker ${isBike ? 'is-bike' : 'is-truck'} cluster-${route.cluster ?? 'network'}`,
        `${route.kind === 'procurement' ? 'Illustrative procurement truck' : route.kind === 'distribution' ? 'Simulated hub distribution vehicle' : 'Simulated last-mile delivery bike'}: ${route.label}`,
        isBike ? bikeMarkup() : truckMarkup(),
      );
      element.addEventListener('click', (event) => {
        event.stopPropagation();
        callbacksRef.current.onUserAction?.();
        callbacksRef.current.onVehicleSelect?.({ kind: route.kind, label: route.label, distanceM: route.distanceM });
      });
      const marker = new MarkerClass({ element, anchor: 'center', rotationAlignment: 'map' })
        .setLngLat(route.coordinates[0])
        .addTo(map);
      registry.vehicles.push({ route, marker, element, startOffset: (index * 0.07) % 0.34 });
    });

    markerRegistryRef.current = registry;
    return () => {
      registry.stores.forEach(({ marker }) => marker.remove());
      registry.hub?.marker.remove();
      registry.suppliers.forEach(({ marker }) => marker.remove());
      registry.vehicles.forEach(({ marker }) => marker.remove());
      markerRegistryRef.current = { stores: [], hub: null, suppliers: [], vehicles: [] };
    };
  }, [ready]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    const selected = CLUSTERS.find((cluster) => cluster.id === selectedClusterId) ?? CLUSTERS[0];
    const wideView = stage === 1 || stage === 5 || stage === 6;
    const cameras = {
      1: { center: [77.635, 12.943], zoom: 10.65, pitch: 43, bearing: -15 },
      2: { center: [77.632, 12.944], zoom: 12.05, pitch: 53, bearing: -13 },
      3: { center: selected.store, zoom: 14.15, pitch: 64, bearing: -17 },
      4: { center: [77.632, 12.943], zoom: 11.95, pitch: 52, bearing: -10 },
      5: { center: [77.635, 12.944], zoom: 10.85, pitch: 52, bearing: -14 },
      6: { center: [77.635, 12.944], zoom: 10.85, pitch: 48, bearing: -14 },
    };
    const camera = cameras[stage] ?? cameras[1];
    const current = map.getCenter();
    const selectedClusterCamera = stage === 3 ? selected.store : camera.center;
    const center = stage === 3 ? selectedClusterCamera : camera.center;
    const changedCluster = stage === 3 && Math.abs(current.lng - center[0]) + Math.abs(current.lat - center[1]) > 0.002;
    if (stage === 3 && !changedCluster && map.getZoom() > 13.4) {
      map.easeTo({ ...camera, center, duration: reducedMotion ? 0 : 850, essential: false });
    } else {
      map.flyTo({ ...camera, center, duration: reducedMotion ? 0 : (wideView ? 1550 : 1250), essential: false, curve: 1.35 });
    }

    if (map.getLayer('city-engine-catchment-fill')) {
      map.setLayoutProperty('city-engine-catchment-fill', 'visibility', stage >= 2 ? 'visible' : 'none');
      map.setLayoutProperty('city-engine-catchment-outline', 'visibility', stage >= 2 ? 'visible' : 'none');
      map.setPaintProperty('city-engine-catchment-fill', 'fill-opacity', [
        'case', ['==', ['get', 'cluster'], selectedClusterId], 0.18, 0.065,
      ]);
      const showNetwork = stage >= 5;
      const showCluster = stage >= 3;
      map.setLayoutProperty('city-engine-procurement-lines', 'visibility', showNetwork ? 'visible' : 'none');
      map.setLayoutProperty('city-engine-distribution-lines', 'visibility', (showNetwork || showCluster) ? 'visible' : 'none');
      map.setLayoutProperty('city-engine-lastmile-lines', 'visibility', (showNetwork || showCluster) ? 'visible' : 'none');
      map.setFilter('city-engine-distribution-lines', showNetwork ? ['==', ['get', 'kind'], 'distribution'] : ['==', ['get', 'cluster'], selectedClusterId]);
      map.setFilter('city-engine-lastmile-lines', showNetwork ? ['==', ['get', 'kind'], 'lastmile'] : ['==', ['get', 'cluster'], selectedClusterId]);
    }

    const registry = markerRegistryRef.current;
    registry.stores.forEach(({ cluster, element }) => {
      element.classList.toggle('is-selected', cluster.id === selectedClusterId);
    });
    if (registry.hub) registry.hub.element.classList.toggle('is-visible', stage >= 5);
    registry.suppliers.forEach(({ element }) => element.classList.toggle('is-visible', stage >= 5));
    registry.vehicles.forEach(({ route, element }) => {
      const visible = stage >= 5 || (stage >= 3 && route.kind === 'lastmile' && route.cluster === selectedClusterId);
      element.classList.toggle('is-visible', visible);
    });
  }, [ready, stage, selectedClusterId, reducedMotion]);

  useEffect(() => {
    const activeMarkers = markerRegistryRef.current.vehicles.filter(({ route }) => (
      stage >= 5 || (stage >= 3 && route.kind === 'lastmile' && route.cluster === selectedClusterId)
    ));
    if (!ready || reducedMotion || activeMarkers.length === 0) return undefined;
    let frame = 0;
    const start = performance.now();

    const tick = (now) => {
      const elapsedSeconds = (now - start) / 1000;
      activeMarkers.forEach(({ route, marker, startOffset }) => {
        const pathLength = route.distanceM;
        const speedMetresPerSecond = route.kind === 'procurement' ? 15 : route.kind === 'distribution' ? 10 : 8;
        const travelled = ((startOffset * pathLength) + elapsedSeconds * speedMetresPerSecond) % pathLength;
        const location = pointAtDistance(route.coordinates, travelled);
        marker.setLngLat(location.coordinates);
        marker.setRotation(location.rotation);
      });
      frame = window.requestAnimationFrame(tick);
    };

    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [ready, stage, selectedClusterId, reducedMotion]);

  return (
    <div className="city-map-shell" aria-label="Interactive 3D Bengaluru map">
      <div className="city-map-root" ref={containerRef} />
      {!ready && !mapError && (
        <div className="map-loading" role="status">
          <span className="loading-orbit" aria-hidden="true" />
          <span>Loading Bengaluru street geometry</span>
        </div>
      )}
      {mapError && !ready && (
        <div className="map-fallback" role="alert">
          <span className="map-fallback-index">GEOGRAPHIC VIEW UNAVAILABLE</span>
          <strong>The live 3D map could not load.</strong>
          <p>The stage controls and economic model remain available. Open the real Bengaluru map directly, or try again with an internet connection.</p>
          <a href="https://www.openstreetmap.org/#map=12/12.943/77.635" target="_blank" rel="noreferrer noopener">Open Bengaluru on OpenStreetMap ↗</a>
        </div>
      )}
      <div className="map-data-stamp" aria-hidden="true">
        <span>OSM · CARTO</span>
        <span>3D BUILDINGS · ROAD ROUTES</span>
      </div>
    </div>
  );
}

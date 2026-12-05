/* Native QGIS GeoJSON + paper-unit lane vectors, displayed with Leaflet 1.9.4. */
(() => {
  'use strict';
  const meta = window.MAP_CONFIG;
  const cfg = meta.config;
  const features = [...window.TRAM_ROUTES.features].sort((a, b) => a.properties.number - b.properties.number);
  const byId = id => document.getElementById(id);
  const bboxToBounds = b => L.latLngBounds([b[1], b[0]], [b[3], b[2]]);
  const initialBounds = bboxToBounds(meta.view_bbox);
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const map = L.map('map', {zoomControl: false, minZoom: 9, maxZoom: cfg.map_max_zoom,
    zoomSnap: 0.25, zoomDelta: 1, preferCanvas: false, zoomAnimation: !reduceMotion});
  map.createPane('historical');
  map.getPane('historical').style.zIndex = 300;
  map.getPane('historical').style.pointerEvents = 'none';
  map.createPane('tramways');
  map.getPane('tramways').style.zIndex = 450;
  map.createPane('tramCasings');
  map.getPane('tramCasings').style.zIndex = 440;
  map.getPane('tramCasings').style.pointerEvents = 'none';
  map.createPane('tramHits');
  map.getPane('tramHits').style.zIndex = 460;
  map.createPane('tramBadges');
  map.getPane('tramBadges').style.zIndex = 620;

  const osm = L.tileLayer(cfg.osm_url, {className: 'osm-tiles', maxZoom: cfg.map_max_zoom,
    maxNativeZoom: 19, noWrap: true,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}).addTo(map);
  const historical = L.tileLayer('tiles/historical_1925/{z}/{x}/{y}.png', {
    pane: 'historical', bounds: initialBounds, minNativeZoom: cfg.tile_min_zoom,
    maxNativeZoom: cfg.tile_max_zoom, maxZoom: cfg.map_max_zoom, noWrap: true,
    tileSize: cfg.tile_size, opacity: cfg.historical_opacity, keepBuffer: 1,
    attribution: meta.historical_attribution
  }).addTo(map);
  L.control.zoom({position: 'topright'}).addTo(map);
  L.control.scale({imperial: false, position: 'bottomleft', maxWidth: 110}).addTo(map);

  const routeStore = new Map();
  const enabled = new Set(features.map(f => f.properties.number));
  const badges = L.layerGroup().addTo(map);
  let showRoutes = true;
  let selected = null;
  let queued = false;

  function routePopup(number, location) {
    const route = routeStore.get(number);
    selected = number;
    applyEmphasis();
    L.popup({maxWidth: 230, closeButton: true})
      .setLatLng(location)
      .setContent(`<div class="popup-line"><span class="popup-number" style="--route-color:${route.color}">${number}</span><span><strong>Ligne ${number}</strong><small>Tramway historique de Lausanne</small></span></div>`)
      .openOn(map);
  }

  function applyEmphasis() {
    for (const route of routeStore.values()) {
      const strong = selected === null || selected === route.number;
      route.stroke.setStyle({opacity: strong ? 1 : 0.38,
        weight: selected === route.number ? cfg.route_width_px + 1.25 : cfg.route_width_px});
      route.casing.setStyle({opacity: strong ? 1 : 0.55,
        weight: selected === route.number ? cfg.route_casing_px + 1.25 : cfg.route_casing_px});
    }
  }

  for (const feature of features) {
    const number = feature.properties.number;
    const color = feature.properties.color;
    const casing = L.polyline([], {pane: 'tramCasings', color: '#fffcf3',
      weight: cfg.route_casing_px, opacity: 1, lineCap: 'round', lineJoin: 'round',
      smoothFactor: 0.15, interactive: false, className: 'tram-casing'});
    const geojson = L.geoJSON(feature, {pane: 'tramways',
      style: {pane: 'tramways', color, weight: cfg.route_width_px, opacity: 1,
        lineCap: 'round', lineJoin: 'round', smoothFactor: 0.15,
        interactive: false, className: `tram-route route-${number}`}});
    const stroke = geojson.getLayers()[0];
    const hit = L.polyline([], {pane: 'tramHits', color, opacity: 0,
      weight: Math.max(12, cfg.route_width_px + 8), smoothFactor: 0.15,
      interactive: true, className: `tram-hit hit-${number}`});
    hit.on('click', event => routePopup(number, event.latlng));
    const group = L.featureGroup([casing, geojson, hit]).addTo(map);
    routeStore.set(number, {number, color, feature, casing, stroke, hit, group, points: []});
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'route-button';
    button.dataset.route = number;
    button.style.setProperty('--route-color', color);
    button.setAttribute('aria-label', `Afficher la ligne ${number}`);
    button.setAttribute('aria-pressed', 'true');
    button.title = `Ligne ${number}`;
    button.innerHTML = `<span>${number}</span>`;
    button.addEventListener('click', () => {
      if (enabled.has(number)) enabled.delete(number);
      else enabled.add(number);
      showRoutes = true;
      byId('routes-toggle').checked = true;
      updateVisibility();
    });
    byId('route-buttons').appendChild(button);
  }

  function updateVisibility() {
    for (const route of routeStore.values()) {
      const visible = showRoutes && enabled.has(route.number);
      if (visible && !map.hasLayer(route.group)) route.group.addTo(map);
      if (!visible && map.hasLayer(route.group)) map.removeLayer(route.group);
      const button = document.querySelector(`[data-route="${route.number}"]`);
      button.setAttribute('aria-pressed', String(enabled.has(route.number)));
    }
    const count = showRoutes ? enabled.size : 0;
    byId('route-count').textContent = `${count} ligne${count === 1 ? '' : 's'}`;
    if (selected !== null && (!showRoutes || !enabled.has(selected))) map.closePopup();
    refreshGeometry();
  }

  function displacedPoints(route, zoom) {
    const coordinates = route.feature.geometry.coordinates;
    const offsets = route.feature.properties.lane_offsets_px;
    return coordinates.map((coordinate, i) => {
      const p = map.project([coordinate[1], coordinate[0]], zoom);
      p.x += offsets[i][0];
      p.y += offsets[i][1];
      return map.unproject(p, zoom);
    });
  }

  function badgeCandidates(route) {
    const size = map.getSize();
    const points = route.points.map(point => map.latLngToContainerPoint(point));
    const box = byId('map-panel').getBoundingClientRect();
    const candidates = [];
    let total = 0;
    let next = 0;
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1];
      const b = points[i];
      const length = a.distanceTo(b);
      if (length < 0.001) continue;
      while (next <= total + length) {
        const t = Math.max(0, (next - total) / length);
        const point = L.point(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
        const inMap = point.x > 22 && point.y > 22 && point.x < size.x - 22 && point.y < size.y - 28;
        const inPanel = point.x >= box.left - 15 && point.x <= box.right + 15 && point.y >= box.top - 15 && point.y <= box.bottom + 15;
        if (inMap && !inPanel) candidates.push({point, distance: next});
        next += 20;
      }
      total += length;
    }
    return candidates;
  }

  function refreshBadges() {
    badges.clearLayers();
    if (!showRoutes) return;
    const occupied = [];
    const routes = [...routeStore.values()].filter(r => enabled.has(r.number))
      .map(route => ({route, candidates: badgeCandidates(route), placed: []}))
      .filter(record => record.candidates.length)
      .sort((a, b) => a.candidates.length - b.candidates.length);
    function place(record, candidate) {
      if (occupied.some(point => point.distanceTo(candidate.point) < cfg.badge_diameter_px + 8)) return false;
      const route = record.route;
      const icon = L.divIcon({className: 'route-marker', iconSize: [cfg.badge_diameter_px, cfg.badge_diameter_px],
        iconAnchor: [cfg.badge_diameter_px / 2, cfg.badge_diameter_px / 2],
        html: `<button type="button" class="route-badge" style="--route-color:${route.color}" aria-label="Ligne ${route.number}">${route.number}</button>`});
      const position = map.containerPointToLatLng(candidate.point);
      L.marker(position, {icon, pane: 'tramBadges', keyboard: false, riseOnHover: true})
        .on('click', () => routePopup(route.number, position)).addTo(badges);
      occupied.push(candidate.point);
      record.placed.push(candidate.distance);
      return true;
    }
    // Give short routes a label before adding repeat badges to longer routes.
    for (const record of routes) {
      const midpoint = record.candidates[Math.floor(record.candidates.length / 2)].distance;
      const prioritized = [...record.candidates].sort((a, b) => Math.abs(a.distance - midpoint) - Math.abs(b.distance - midpoint));
      for (const candidate of prioritized) if (place(record, candidate)) break;
    }
    for (const record of routes) {
      for (const candidate of record.candidates) {
        if (record.placed.every(distance => Math.abs(distance - candidate.distance) >= cfg.badge_repeat_px)) place(record, candidate);
      }
    }
  }

  function refreshGeometry() {
    const zoom = map.getZoom();
    for (const route of routeStore.values()) {
      route.points = displacedPoints(route, zoom);
      route.casing.setLatLngs(route.points);
      route.stroke.setLatLngs(route.points);
      route.hit.setLatLngs(route.points);
    }
    refreshBadges();
  }

  function queueRefresh() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {queued = false; refreshGeometry();});
  }

  function resetView() {
    map.fitBounds(initialBounds, {padding: [0, 0], animate: false});
  }

  byId('osm-toggle').addEventListener('change', event => {
    if (event.target.checked) osm.addTo(map); else map.removeLayer(osm);
  });
  byId('history-toggle').addEventListener('change', event => {
    if (event.target.checked) historical.addTo(map); else map.removeLayer(historical);
    byId('history-opacity').disabled = !event.target.checked;
  });
  byId('history-opacity').value = String(Math.round(cfg.historical_opacity * 100));
  byId('opacity-value').value = `${Math.round(cfg.historical_opacity * 100)} %`;
  byId('history-opacity').addEventListener('input', event => {
    const value = Number(event.target.value);
    historical.setOpacity(value / 100);
    byId('opacity-value').value = `${value} %`;
  });
  byId('routes-toggle').addEventListener('change', event => {showRoutes = event.target.checked; updateVisibility();});
  byId('all-routes').addEventListener('click', () => {
    for (const feature of features) enabled.add(feature.properties.number);
    showRoutes = true;
    byId('routes-toggle').checked = true;
    updateVisibility();
  });
  byId('no-routes').addEventListener('click', () => {enabled.clear(); updateVisibility();});
  byId('reset-view').addEventListener('click', resetView);
  byId('panel-toggle').addEventListener('click', () => {
    const content = byId('panel-content');
    content.hidden = !content.hidden;
    byId('panel-toggle').textContent = content.hidden ? '+' : '−';
    byId('panel-toggle').setAttribute('aria-expanded', String(!content.hidden));
    byId('panel-toggle').setAttribute('aria-label', content.hidden ? 'Développer les contrôles' : 'Réduire les contrôles');
    queueRefresh();
  });
  if (window.innerWidth <= 700) {
    byId('panel-content').hidden = true;
    byId('panel-toggle').textContent = '+';
    byId('panel-toggle').setAttribute('aria-expanded', 'false');
    byId('panel-toggle').setAttribute('aria-label', 'Développer les contrôles');
  }
  map.on('zoomend moveend resize', queueRefresh);
  map.on('popupclose', () => {selected = null; applyEmphasis();});
  resetView();
  refreshGeometry();
  // Read-only handles support repeatable interaction and export verification.
  window.__tramMap = {map, historical, osm, routes: routeStore, badges, enabled, meta, resetView};
  window.dispatchEvent(new Event('tram-map-ready'));
})();

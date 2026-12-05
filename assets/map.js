/* Native QGIS GeoJSON + paper-unit lane vectors, displayed with Leaflet 1.9.4. */
(() => {
  'use strict';
  const meta = window.MAP_CONFIG;
  const cfg = meta.config;
  const history = window.TRAM_HISTORY;
  const features = [...window.TRAM_ROUTES.features].sort((a, b) => a.properties.number - b.properties.number);
  const byId = id => document.getElementById(id);
  const bboxToBounds = b => L.latLngBounds([b[1], b[0]], [b[3], b[2]]);
  const initialBounds = bboxToBounds(meta.view_bbox);
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const map = L.map('map', {zoomControl: false, minZoom: 9, maxZoom: cfg.map_max_zoom,
    zoomSnap: 0.25, zoomDelta: 1, preferCanvas: false, zoomAnimation: !reduceMotion});
  map.attributionControl.setPrefix(false);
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

  const basemap = L.tileLayer(cfg.basemap_url, {maxZoom: cfg.map_max_zoom,
    maxNativeZoom: cfg.basemap_max_native_zoom, noWrap: true,
    attribution: cfg.basemap_attribution}).addTo(map);
  const historical = L.bilinearTileLayer('tiles/historical_1925/{z}/{x}/{y}.png', {
    pane: 'historical', bounds: initialBounds, minNativeZoom: cfg.tile_min_zoom,
    sourceMaxZoom: cfg.tile_max_zoom, maxZoom: cfg.map_max_zoom, noWrap: true,
    tileSize: cfg.tile_size, opacity: cfg.historical_opacity, keepBuffer: 1,
    attribution: meta.historical_attribution
  }).addTo(map);
  L.control.zoom({position: 'topright'}).addTo(map);
  L.control.scale({imperial: false, position: 'bottomleft', maxWidth: 110}).addTo(map);

  const routeStore = new Map();
  const enabled = new Set(features.map(f => f.properties.number));
  const badges = L.layerGroup().addTo(map);
  let selected = null;
  let queued = false;
  let currentDay = TramTimeline.dayNumber(history.timeline.initial);

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]));
  }

  function sourceLinks(ids) {
    return [...new Set(ids)].map(id => {
      const source = history.sources[id];
      return `<a href="${escapeHtml(source.url)}" target="_blank" rel="noopener">${escapeHtml(source.short_title || source.title)}</a>`;
    }).join(' · ');
  }

  function routePopup(number, location) {
    const route = routeStore.get(number);
    if (window.innerWidth <= 700) setPanelExpanded(false);
    selected = number;
    applyEmphasis();
    const active = route.timeState.periods;
    const service = active.length ? [...new Set(active.map(period => period.service))].join(' · ') : 'Hors service à cette date';
    const dates = route.history.events.map(event => `<li><b>${escapeHtml(event.date_label)}</b> — ${escapeHtml(event.description)}<br><span class="history-note">${sourceLinks(event.sources)}</span></li>`).join('');
    const restriction = active.map(period => period.service_note).filter(Boolean).join(' ');
    const uncertainty = route.timeState.uncertain ? 'Limites temporelles ou spatiales incertaines : voir les notes.' : '';
    const panelBox = byId('map-panel').getBoundingClientRect();
    const timelineBox = byId('timeline').getBoundingClientRect();
    L.popup({maxWidth: Math.min(320, window.innerWidth - 80), closeButton: true,
      autoPanPaddingTopLeft: window.innerWidth <= 700 ? [12, panelBox.bottom + 12] : [panelBox.right + 20, 24],
      autoPanPaddingBottomRight: [20, window.innerHeight - timelineBox.top + 20]})
      .setLatLng(location)
      .setContent(`<div class="route-history-popup"><h3>${escapeHtml(route.history.name)}</h3><p class="current-service">${escapeHtml(service)}${restriction ? `<br>${escapeHtml(restriction)}` : ''}</p><p>${escapeHtml(route.history.numbering.text)}<br><span class="history-note">${sourceLinks(route.history.numbering.sources)}</span></p>${uncertainty ? `<p class="history-note">${uncertainty}</p>` : ''}<ul>${dates}</ul><p class="history-note">${escapeHtml(route.history.geometry_note)}</p></div>`)
      .openOn(map);
  }

  function applyEmphasis() {
    for (const route of routeStore.values()) {
      const strong = selected === null || selected === route.number;
      const uncertain = route.timeState.uncertain || route.timeState.restricted;
      route.stroke.setStyle({opacity: strong ? 1 : 0.38,
        weight: selected === route.number ? cfg.route_width_px + 1.25 : cfg.route_width_px,
        dashArray: uncertain ? '5 4' : null});
      route.casing.setStyle({opacity: strong ? 1 : 0.55,
        weight: selected === route.number ? cfg.route_casing_px + 1.25 : cfg.route_casing_px,
        dashArray: uncertain ? '5 4' : null});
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
    const routeHistory = history.routes[String(number)];
    const timeState = TramTimeline.routeState(routeHistory, currentDay);
    routeStore.set(number, {number, color, feature, history: routeHistory, timeState,
      casing, stroke, hit, group, points: [], paths: []});
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'route-button';
    button.dataset.route = number;
    button.style.setProperty('--route-color', color);
    button.setAttribute('aria-label', `Ligne ${number}`);
    button.setAttribute('aria-pressed', 'true');
    button.title = `Ligne ${number}`;
    button.innerHTML = `<span>${number}</span>`;
    button.addEventListener('click', () => {
      if (!routeStore.get(number).timeState.active) {
        routePopup(number, map.getCenter());
        return;
      }
      if (enabled.has(number)) enabled.delete(number);
      else enabled.add(number);
      updateVisibility();
    });
    byId('route-buttons').appendChild(button);
  }

  function updateVisibility() {
    for (const route of routeStore.values()) {
      const visible = enabled.has(route.number) && route.timeState.active;
      if (visible && !map.hasLayer(route.group)) route.group.addTo(map);
      if (!visible && map.hasLayer(route.group)) map.removeLayer(route.group);
      const button = document.querySelector(`[data-route="${route.number}"]`);
      if (route.timeState.active) {
        button.setAttribute('aria-pressed', String(enabled.has(route.number)));
        button.removeAttribute('aria-haspopup');
        button.setAttribute('aria-label', `Afficher ${route.history.name}`);
      } else {
        button.removeAttribute('aria-pressed');
        button.setAttribute('aria-haspopup', 'dialog');
        button.setAttribute('aria-label', `Historique de ${route.history.name}, hors service à cette date`);
      }
      button.dataset.available = String(route.timeState.active);
      button.title = `${route.history.name}${route.timeState.active ? '' : ' — hors service à cette date'}`;
    }
    const visible = [...routeStore.values()].filter(route => enabled.has(route.number) && route.timeState.active);
    const count = visible.length;
    byId('route-count').textContent = `${count} tracé${count === 1 ? '' : 's'}`;
    byId('timeline-status').textContent = visible.some(route => route.timeState.uncertain || route.timeState.restricted) ? 'Pointillés : limites incertaines' : 'Tronçons cartographiés';
    if (selected !== null && (!enabled.has(selected) || !routeStore.get(selected).timeState.active)) map.closePopup();
    applyEmphasis();
    refreshGeometry();
  }

  function displacedPoints(route, zoom, start, end) {
    const coordinates = route.feature.geometry.coordinates;
    const offsets = route.feature.properties.lane_offsets_px;
    return coordinates.slice(start, end + 1).map((coordinate, j) => {
      const i = start + j;
      const p = map.project([coordinate[1], coordinate[0]], zoom);
      p.x += offsets[i][0];
      p.y += offsets[i][1];
      return map.unproject(p, zoom);
    });
  }

  function badgeCandidates(route) {
    const size = map.getSize();
    const box = byId('map-panel').getBoundingClientRect();
    const timelineBox = byId('timeline').getBoundingClientRect();
    const candidates = [];
    let total = 0;
    let next = 0;
    for (const path of route.paths) {
      const points = path.map(point => map.latLngToContainerPoint(point));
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
        const inTimeline = point.x >= timelineBox.left - 15 && point.x <= timelineBox.right + 15 && point.y >= timelineBox.top - 15;
        if (inMap && !inPanel && !inTimeline) candidates.push({point, distance: next});
        next += 20;
      }
      total += length;
      }
    }
    return candidates;
  }

  function refreshBadges() {
    badges.clearLayers();
    const occupied = [];
    const routes = [...routeStore.values()].filter(r => enabled.has(r.number) && r.timeState.active)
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
      const ranges = route.timeState.periods.flatMap(period => period.ranges);
      route.paths = ranges.map(([start, end]) => displacedPoints(route, zoom, start, end));
      route.points = route.paths.flat();
      const geometry = route.paths.length === 1 ? route.paths[0] : route.paths;
      route.casing.setLatLngs(geometry);
      route.stroke.setLatLngs(geometry);
      route.hit.setLatLngs(geometry);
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

  byId('history-opacity').value = String(Math.round(cfg.historical_opacity * 100));
  byId('opacity-value').value = `${Math.round(cfg.historical_opacity * 100)} %`;
  byId('history-opacity').addEventListener('input', event => {
    const value = Number(event.target.value);
    historical.setOpacity(value / 100);
    byId('opacity-value').value = `${value} %`;
  });
  byId('all-routes').addEventListener('click', () => {
    for (const feature of features) enabled.add(feature.properties.number);
    updateVisibility();
  });
  byId('no-routes').addEventListener('click', () => {enabled.clear(); updateVisibility();});
  function setPanelExpanded(expanded) {
    const content = byId('panel-content');
    content.hidden = !expanded;
    byId('panel-toggle').textContent = content.hidden ? '+' : '−';
    byId('panel-toggle').setAttribute('aria-expanded', String(!content.hidden));
    byId('panel-toggle').setAttribute('aria-label', content.hidden ? 'Développer les contrôles' : 'Réduire les contrôles');
    queueRefresh();
  }
  byId('panel-toggle').addEventListener('click', () => setPanelExpanded(byId('panel-content').hidden));
  if (window.innerWidth <= 700) {
    setPanelExpanded(false);
  }
  map.on('zoomend moveend resize', queueRefresh);
  map.on('popupclose', () => {selected = null; applyEmphasis();});
  const timeline = TramTimeline.createTimeline(history, day => {
    currentDay = day;
    let changed = false;
    for (const route of routeStore.values()) {
      const state = TramTimeline.routeState(route.history, day);
      if (state.key !== route.timeState.key) changed = true;
      route.timeState = state;
    }
    if (changed) {map.closePopup(); updateVisibility();}
  });
  for (const id of history.featured_sources) {
    const item = document.createElement('li');
    item.innerHTML = sourceLinks([id]);
    byId('history-source-links').appendChild(item);
  }
  resetView();
  updateVisibility();
  // Read-only handles support repeatable interaction and export verification.
  window.__tramMap = {map, historical, basemap, routes: routeStore, badges, enabled, meta, history, timeline, resetView};
  window.dispatchEvent(new Event('tram-map-ready'));
})();

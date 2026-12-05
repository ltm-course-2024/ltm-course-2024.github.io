/* Source route geometry and shared screen-space lanes, displayed with Leaflet 1.9.4. */
(() => {
  'use strict';
  const meta = window.MAP_CONFIG;
  const cfg = {...meta.config, ...window.ROUTE_LAYOUT.settings};
  const surfaceColor = getComputedStyle(document.documentElement).getPropertyValue('--surface').trim();
  const history = window.TRAM_HISTORY;
  const datasets = window.TRAM_ROUTES.features.map(feature => ({feature, geometries: {base: feature}}));
  const railGroups = new Map();
  for (const feature of window.RAIL_ROUTES.features) {
    const number = feature.properties.number;
    if (!railGroups.has(number)) railGroups.set(number, {feature, geometries: {}});
    railGroups.get(number).geometries[feature.properties.variant_id] = feature;
  }
  datasets.push(...railGroups.values());
  datasets.sort((a, b) => a.feature.properties.number - b.feature.properties.number);
  const features = datasets.map(dataset => dataset.feature);
  const laneEngine = TramLaneLayout.create(window.ROUTE_LAYOUT, datasets.flatMap(dataset => Object.values(dataset.geometries)));
  const routeColors = new Map(features.map(feature => [feature.properties.number, feature.properties.color]));
  const byId = id => document.getElementById(id);
  const bboxToBounds = b => L.latLngBounds([b[1], b[0]], [b[3], b[2]]);
  const historicalBounds = bboxToBounds(meta.view_bbox);
  const initialBounds = bboxToBounds(history.viewer_bbox || meta.view_bbox);
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const map = L.map('map', {zoomControl: false, minZoom: 9, maxZoom: cfg.map_max_zoom,
    zoomSnap: 0.25, zoomDelta: 1, preferCanvas: false, zoomAnimation: !reduceMotion});
  map.attributionControl.setPrefix(false);
  map.attributionControl.addAttribution('Données : Rémi Petitpierre / EPFL');
  map.createPane('historical');
  map.getPane('historical').style.zIndex = 300;
  map.getPane('historical').style.pointerEvents = 'none';
  map.createPane('tramways');
  map.getPane('tramways').style.zIndex = 450;
  map.createPane('tramBadgeLeaders');
  map.getPane('tramBadgeLeaders').style.zIndex = 430;
  map.getPane('tramBadgeLeaders').style.pointerEvents = 'none';
  map.createPane('tramBadges');
  map.getPane('tramBadges').style.zIndex = 620;

  const basemap = L.tileLayer(cfg.basemap_url, {maxZoom: cfg.map_max_zoom,
    maxNativeZoom: cfg.basemap_max_native_zoom, noWrap: true,
    attribution: cfg.basemap_attribution}).addTo(map);
  const historical = L.bilinearTileLayer('tiles/historical_1925/{z}/{x}/{y}.png', {
    pane: 'historical', bounds: historicalBounds, minNativeZoom: cfg.tile_min_zoom,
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
  let historicalTimeVisible = null;
  let laneResult = null, routeIndex = null;
  document.documentElement.style.setProperty('--badge-size', `${cfg.badge_diameter_px}px`);

  function updateHistoricalVisibility() {
    const period = history.historical_map_period;
    const visible = currentDay >= TramTimeline.dayNumber(period.start) && currentDay < TramTimeline.dayNumber(period.end);
    if (visible === historicalTimeVisible) return;
    historicalTimeVisible = visible;
    if (visible) historical.addTo(map);
    else map.removeLayer(historical);
    byId('history-opacity').disabled = !visible;
    byId('opacity-value').hidden = !visible;
  }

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
    selected = route.timeState.active && enabled.has(number) ? number : null;
    applyEmphasis();
    const active = route.timeState.periods;
    const service = active.length ? [...new Set(active.map(period => period.service))].join(' · ') : 'Hors service à cette date';
    const dates = route.history.events.map(event => `<li><b>${escapeHtml(event.date_label)}</b> — ${escapeHtml(event.interface_description || event.description)}<br><span class="history-note">${sourceLinks(event.sources)}</span></li>`).join('');
    const restriction = active.map(period => period.interface_note).filter(Boolean).join(' ');
    const planned = route.timeState.planned ? 'Ouverture prévue le 13 décembre 2026.' : '';
    const panelBox = byId('map-panel').getBoundingClientRect();
    const timelineBox = byId('timeline').getBoundingClientRect();
    const popup = L.popup({maxWidth: Math.min(320, window.innerWidth - 80), closeButton: true,
      autoPanPaddingTopLeft: window.innerWidth <= 700 ? [12, panelBox.bottom + 12] : [panelBox.right + 20, 24],
      autoPanPaddingBottomRight: [20, window.innerHeight - timelineBox.top + 20]})
      .setLatLng(location)
      .setContent(`<div class="route-history-popup"><h3>${escapeHtml(route.history.name)}</h3><p class="current-service">${escapeHtml(service)}${restriction ? `<br>${escapeHtml(restriction)}` : ''}${planned ? `<br>${planned}` : ''}</p>${active.length ? `<button type="button" class="route-fit">Cadrer le parcours</button>` : ''}<p>${escapeHtml(route.history.numbering.text)}<br><span class="history-note">${sourceLinks(route.history.numbering.sources)}</span></p><ul>${dates}</ul></div>`);
    popup.on('add', () => {
      const button = popup.getElement().querySelector('.route-fit');
      if (button) button.addEventListener('click', () => fitRoute(number));
    });
    popup.openOn(map);
  }

  function applyEmphasis() {
    for (const route of routeStore.values()) {
      const strong = selected === null || selected === route.number;
      const uncertain = route.timeState.uncertain || route.timeState.restricted || route.timeState.planned;
      route.stroke.setStyle({opacity: strong ? 1 : 0.38,
        weight: selected === route.number ? cfg.route_width_px + 1.25 : cfg.route_width_px,
        dashArray: uncertain ? '5 4' : null});
      route.casing.setStyle({opacity: strong ? 1 : 0.55,
        weight: selected === route.number ? cfg.route_casing_px + 1.25 : cfg.route_casing_px,
        dashArray: uncertain ? '5 4' : null});
    }
    if (selected !== null) {
      const route = routeStore.get(selected);
      route.casing.bringToFront(); route.stroke.bringToFront();
    }
  }

  for (const dataset of datasets) {
    const feature = dataset.feature;
    const number = feature.properties.number;
    const color = routeColors.get(history.route_color_pairs[String(number)] || number);
    const casing = L.polyline([], {pane: 'tramways', color: surfaceColor,
      weight: cfg.route_casing_px, opacity: 1, lineCap: 'round', lineJoin: 'round',
      smoothFactor: 0.15, interactive: false, className: 'tram-casing'});
    const stroke = L.polyline([], {pane: 'tramways', color, weight: cfg.route_width_px, opacity: 1,
        lineCap: 'round', lineJoin: 'round', smoothFactor: 0.15,
        interactive: false, className: `tram-route route-${number}`});
    const group = L.featureGroup([casing, stroke]).addTo(map);
    const routeHistory = history.routes[String(number)];
    const timeState = TramTimeline.routeState(routeHistory, currentDay);
    const label = feature.properties.label || String(number);
    routeStore.set(number, {number, label, color, feature, geometries: dataset.geometries, history: routeHistory, timeState,
      casing, stroke, group, points: [], paths: [], pathSources: [], rendered: []});
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `route-button${label.length > 2 ? ' long-label' : ''}`;
    button.dataset.route = number;
    button.style.setProperty('--route-color', color);
    button.setAttribute('aria-label', `Ligne ${number}`);
    button.setAttribute('aria-pressed', 'true');
    button.title = routeHistory.name;
    button.innerHTML = `<span>${escapeHtml(label)}</span>`;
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
      const button = byId('route-buttons').querySelector(`button[data-route="${route.number}"]`);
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
    byId('timeline-status').textContent = visible.some(route => route.timeState.planned) ? 'Tram 5 : ouverture prévue' : '';
    if (selected !== null && (!enabled.has(selected) || !routeStore.get(selected).timeState.active)) map.closePopup();
    applyEmphasis();
    refreshGeometry();
  }

  function activePathSources(route) {
    const variants = new Map();
    for (const period of route.timeState.periods) {
      const variant = period.variant || 'base';
      if (!variants.has(variant)) variants.set(variant, []);
      variants.get(variant).push(...period.ranges.map(range => range.slice()));
    }
    const parts = [];
    for (const [variant, ranges] of variants) {
      ranges.sort((a, b) => a[0] - b[0]);
      const merged = [];
      for (const range of ranges) {
        if (merged.length && range[0] <= merged.at(-1)[1]) merged.at(-1)[1] = Math.max(merged.at(-1)[1], range[1]);
        else merged.push(range);
      }
      for (const range of merged) parts.push({number: route.number, variant, range,
        key: variant === 'base' ? `tram:${route.number}` : `rail:${variant}`, feature: route.geometries[variant]});
    }
    return parts;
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
        if (inMap && !inPanel && !inTimeline) {
          const nearby = routeIndex.nearest([point.x, point.y], 50, route.number);
          candidates.push({point, distance: next, normal: L.point(-(b.y - a.y) / length, (b.x - a.x) / length),
            clearance: nearby ? nearby.distance : 50});
        }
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
    const radius = cfg.badge_diameter_px / 2;
    const controls = ['#map-panel', '#timeline', '.leaflet-control-zoom', '.leaflet-control-scale', '.leaflet-control-attribution']
      .map(selector => document.querySelector(selector)?.getBoundingClientRect()).filter(Boolean);
    function place(record, candidate, offset = 0) {
      const point = candidate.point.add(candidate.normal.multiplyBy(offset));
      if (point.x < radius + 8 || point.y < radius + 8 || point.x > map.getSize().x - radius - 8 || point.y > map.getSize().y - radius - 8) return false;
      if (controls.some(box => point.x > box.left - radius - 5 && point.x < box.right + radius + 5 &&
        point.y > box.top - radius - 5 && point.y < box.bottom + radius + 5)) return false;
      if (occupied.some(other => other.distanceTo(point) < cfg.badge_diameter_px + 8)) return false;
      const route = record.route;
      if (routeIndex.nearest([point.x, point.y], radius + cfg.route_casing_px / 2 + cfg.badge_line_clearance_px, route.number)) return false;
      if (offset && occupied.some(other => TramLaneLayout.pointSegment([other.x, other.y],
        [candidate.point.x, candidate.point.y], [point.x, point.y]).distance < radius + 4)) return false;
      const icon = L.divIcon({className: 'route-marker', iconSize: [cfg.badge_diameter_px, cfg.badge_diameter_px],
        iconAnchor: [cfg.badge_diameter_px / 2, cfg.badge_diameter_px / 2],
        html: `<button type="button" class="route-badge${route.label.length > 2 ? ' long-label' : ''}" data-route-label="${route.number}" style="--route-color:${route.color}" aria-label="${escapeHtml(route.history.name)}">${escapeHtml(route.label)}</button>`});
      const position = map.containerPointToLatLng(point);
      if (offset) {
        const length = Math.abs(offset), end = point.add(candidate.point.subtract(point).multiplyBy((radius + 1) / length));
        L.polyline([map.containerPointToLatLng(candidate.point), map.containerPointToLatLng(end)],
          {pane: 'tramBadgeLeaders', color: route.color, weight: 1.1, opacity: .75, interactive: false,
            className: 'route-label-leader'}).addTo(badges);
      }
      L.marker(position, {icon, pane: 'tramBadges', keyboard: false, riseOnHover: true})
        .on('click', () => routePopup(route.number, position)).addTo(badges);
      occupied.push(point);
      record.placed.push(candidate.distance);
      return true;
    }
    // Give short routes a label before adding repeat badges to longer routes.
    for (const record of routes) {
      const midpoint = record.candidates[Math.floor(record.candidates.length / 2)].distance;
      const score = candidate => Math.min(40, candidate.clearance) * 2 - Math.abs(candidate.distance - midpoint) * .015;
      const prioritized = [...record.candidates].sort((a, b) => score(b) - score(a));
      for (const candidate of prioritized) if (place(record, candidate)) break;
      if (!record.placed.length) {
        for (const offset of cfg.badge_offset_steps_px.slice(1)) {
          if (prioritized.some(candidate => place(record, candidate, offset))) break;
        }
      }
    }
    for (const record of routes) {
      for (const candidate of record.candidates) {
        if (record.placed.every(distance => Math.abs(distance - candidate.distance) >= cfg.badge_repeat_px)) place(record, candidate);
      }
    }
  }

  function refreshGeometry() {
    const zoom = map.getZoom();
    const parts = [...routeStore.values()].filter(route => enabled.has(route.number) && route.timeState.active).flatMap(activePathSources);
    laneResult = laneEngine.layout(parts, zoom);
    for (const route of routeStore.values()) {
      route.rendered = laneResult.paths.filter(path => path.number === route.number);
      route.pathSources = route.rendered;
      route.paths = route.rendered.map(path => path.points.map(point => map.unproject(L.point(point), zoom)));
      route.points = route.paths.flat();
      const geometry = route.paths.length === 1 ? route.paths[0] : route.paths;
      route.casing.setLatLngs(geometry);
      route.stroke.setLatLngs(geometry);
      route.casing.bringToFront(); route.stroke.bringToFront();
    }
    applyEmphasis();
    const origin = map.project(map.containerPointToLatLng([0, 0]), zoom), size = map.getSize();
    routeIndex = TramLaneLayout.createIndex(laneResult.paths, [origin.x, origin.y], [size.x, size.y], cfg.spatial_cell_px);
    refreshBadges();
  }

  function nearestRoute(location) {
    if (!routeIndex) return null;
    const point = map.latLngToContainerPoint(location);
    return routeIndex.nearest([point.x, point.y], cfg.hit_radius_px);
  }

  map.on('click', event => {
    const closest = nearestRoute(event.latlng);
    if (closest) routePopup(closest.number, event.latlng);
  });
  map.on('mousemove', event => {map.getContainer().style.cursor = nearestRoute(event.latlng) ? 'pointer' : '';});

  function queueRefresh() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {queued = false; refreshGeometry();});
  }

  function resetView() {
    map.fitBounds(initialBounds, {padding: [0, 0], animate: false});
  }

  function fitRoute(number) {
    const route = routeStore.get(number);
    if (!route.points.length) return;
    map.closePopup();
    const panelBox = byId('map-panel').getBoundingClientRect();
    const timelineBox = byId('timeline').getBoundingClientRect();
    map.fitBounds(L.latLngBounds(route.points), {animate: false, maxZoom: 17,
      paddingTopLeft: window.innerWidth <= 700 ? [20, panelBox.bottom + 15] : [panelBox.right + 20, 20],
      paddingBottomRight: [20, window.innerHeight - timelineBox.top + 20]});
  }

  byId('history-opacity').value = String(Math.round(cfg.historical_opacity * 100));
  byId('history-opacity').style.setProperty('--range-progress', `${Math.round(cfg.historical_opacity * 100)}%`);
  byId('opacity-value').value = `${Math.round(cfg.historical_opacity * 100)} %`;
  byId('history-opacity').addEventListener('input', event => {
    event.target.style.setProperty('--range-progress', `${event.target.value}%`);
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
    byId('map-panel').classList.toggle('is-collapsed', !expanded);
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
    updateHistoricalVisibility();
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
  window.__tramMap = {map, historical, basemap, routes: routeStore, badges, enabled, meta, history, timeline, resetView, fitRoute,
    openRoute: number => routePopup(number, map.getCenter()), nearestRoute, refreshGeometry,
    get layout() {return laneResult;}, get routeIndex() {return routeIndex;}, display: cfg};
  window.dispatchEvent(new Event('tram-map-ready'));
})();

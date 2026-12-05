/* Shared spines are simplified once before parallel lanes are derived; source data stay unchanged. */
(() => {
  'use strict';
  const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

  function project(coordinate) {
    const latitude = coordinate[1] * Math.PI / 180;
    return [(coordinate[0] + 180) / 360 * 256, (1 - Math.asinh(Math.tan(latitude)) / Math.PI) / 2 * 256];
  }

  function pointAt(points, position) {
    const first = Math.min(Math.floor(position), points.length - 2), fraction = position - first;
    return [points[first][0] + (points[first + 1][0] - points[first][0]) * fraction,
      points[first][1] + (points[first + 1][1] - points[first][1]) * fraction];
  }

  function lowerBound(values, value) {
    let low = 0, high = values.length;
    while (low < high) {const middle = (low + high) >>> 1; if (values[middle] < value) low = middle + 1; else high = middle;}
    return low;
  }

  function smoothSlots(points, slots, length) {
    if (slots.length < 2) return slots;
    const forward = [slots[0]], backward = new Array(slots.length);
    backward[slots.length - 1] = slots.at(-1);
    for (let index = 1; index < points.length; index++) {
      const amount = 1 - Math.exp(-distance(points[index], points[index - 1]) / length);
      forward[index] = forward[index - 1] * (1 - amount) + slots[index] * amount;
    }
    for (let index = points.length - 2; index >= 0; index--) {
      const amount = 1 - Math.exp(-distance(points[index], points[index + 1]) / length);
      backward[index] = backward[index + 1] * (1 - amount) + slots[index] * amount;
    }
    return forward.map((value, index) => (value + backward[index]) / 2);
  }

  function simplifyIndices(points, tolerance, memberships = [], protectedIndices = []) {
    if (tolerance <= 0 || points.length < 3) return points.map((_, index) => index);
    const keep = new Uint8Array(points.length), anchors = [0];
    keep[0] = keep[points.length - 1] = 1;
    for (const index of protectedIndices) if (!keep[index]) {keep[index] = 1; anchors.push(index);}
    for (let index = 1; index < points.length; index++) {
      if (memberships[index] !== memberships[index - 1]) {
        for (const anchor of [index - 1, index]) if (!keep[anchor]) {keep[anchor] = 1; anchors.push(anchor);}
      }
    }
    anchors.push(points.length - 1);
    anchors.sort((first, second) => first - second);
    const pending = anchors.slice(1).map((last, index) => [anchors[index], last]);
    while (pending.length) {
      const [first, last] = pending.pop();
      let maximum = tolerance, selected = -1;
      for (let index = first + 1; index < last; index++) {
        const deviation = pointSegment(points[index], points[first], points[last]).distance;
        if (deviation > maximum) {maximum = deviation; selected = index;}
      }
      if (selected >= 0) {keep[selected] = 1; pending.push([first, selected], [selected, last]);}
    }
    return points.map((_, index) => index).filter(index => keep[index]);
  }

  function joinedNormals(points) {
    const edges = points.slice(1).map((point, index) => {
      const length = distance(point, points[index]) || 1;
      return [-(point[1] - points[index][1]) / length, (point[0] - points[index][0]) / length];
    });
    return points.map((_, index) => {
      const before = edges[Math.max(0, index - 1)], after = edges[Math.min(edges.length - 1, index)];
      const sum = [before[0] + after[0], before[1] + after[1]], square = sum[0] ** 2 + sum[1] ** 2;
      return square > .25 ? sum.map(value => value * 2 / square) : after;
    });
  }

  function interpolate(values, positions, position) {
    const right = Math.min(positions.length - 1, lowerBound(positions, position)), left = Math.max(0, right - 1);
    const fraction = positions[right] > positions[left] ? (position - positions[left]) / (positions[right] - positions[left]) : 0;
    return values[left] + (values[right] - values[left]) * Math.max(0, Math.min(1, fraction));
  }

  function refineSpine(points, positions, anchors, transition) {
    const measures = [0];
    for (let index = 1; index < points.length; index++) measures.push(measures.at(-1) + distance(points[index - 1], points[index]));
    const stops = new Set(measures);
    for (const anchor of anchors) {
      const measure = interpolate(measures, positions, anchor);
      for (const amount of [-3, -2, -1, -.5, .5, 1, 2, 3]) stops.add(Math.max(0, Math.min(measures.at(-1), measure + amount * transition)));
    }
    const refined = [...stops].sort((a, b) => a - b).map(measure => {
      const right = Math.max(1, Math.min(points.length - 1, lowerBound(measures, measure))), left = right - 1;
      const fraction = (measure - measures[left]) / (measures[right] - measures[left] || 1);
      return {point: points[left].map((value, axis) => value + (points[right][axis] - value) * fraction),
        position: positions[left] + (positions[right] - positions[left]) * fraction};
    });
    return {points: refined.map(row => row.point), positions: refined.map(row => row.position)};
  }

  function create(model, inputFeatures) {
    const originals = new Map(inputFeatures.map(feature => [feature.properties.variant_id ? `rail:${feature.id}` : `tram:${feature.id}`,
      feature.geometry.coordinates.map(project)]));
    const prepared = model.features.map(record => ({...record, original: originals.get(record.key)}));
    const lookup = new Map(prepared.map((record, index) => [record.key, index]));
    const order = new Map(model.route_order.map((number, index) => [number, index]));
    let previousKey = null, previous = null;

    function layout(parts, zoom) {
      const tolerance = model.settings.route_simplification_px || 0;
      const key = `${zoom}:${tolerance}:` + parts.map(part => `${part.key}:${part.range.join('-')}`).join('|');
      if (key === previousKey) return previous;
      const started = performance.now(), scale = 2 ** zoom, live = new Map();
      for (const part of parts) {
        const index = lookup.get(part.key);
        if (!live.has(index)) live.set(index, []);
        live.get(index).push(part.range);
      }
      const rank = index => order.get(prepared[index].number) * prepared.length + index;
      const projectPosition = (index, position) => pointAt(prepared[index].original, position).map(value => value * scale);
      const inService = (index, position) => live.get(index)?.some(range => position >= range[0] - 1e-6 && position <= range[1] + 1e-6);

      function reference(index, position) {
        const source = prepared[index], point = projectPosition(index, position);
        const right = Math.min(source.positions.length - 1, lowerBound(source.positions, position)), left = Math.max(0, right - 1);
        const vertex = Math.abs(source.positions[left] - position) < Math.abs(source.positions[right] - position) ? left : right;
        let best = {owner: index, position}, bestRank = rank(index);
        for (const [targetIndex, targetPosition] of source.links[vertex]) {
          if (rank(targetIndex) >= rank(index) || !inService(targetIndex, targetPosition)) continue;
          const target = prepared[targetIndex].original;
          let nearest = {distance: Infinity};
          for (let segment = Math.max(0, Math.floor(targetPosition) - 8); segment <= Math.min(target.length - 2, Math.floor(targetPosition) + 8); segment++) {
            const result = pointSegment(point, target[segment].map(value => value * scale), target[segment + 1].map(value => value * scale));
            if (result.distance < nearest.distance) nearest = {...result, position: segment + result.fraction};
          }
          if (nearest.distance > model.settings.capture_px || !inService(targetIndex, nearest.position)) continue;
          // References always decrease in rank, so transitive bundles have one
          // canonical owner and cannot form cycles.
          const resolved = reference(targetIndex, nearest.position);
          if (rank(resolved.owner) >= bestRank) continue;
          if (distance(point, projectPosition(resolved.owner, resolved.position)) > model.settings.capture_px) continue;
          best = resolved; bestRank = rank(resolved.owner);
        }
        return best;
      }

      const masters = new Map(), routes = parts.map(part => {
        const index = lookup.get(part.key), source = prepared[index];
        const first = lowerBound(source.positions, part.range[0] - 1e-7), last = lowerBound(source.positions, part.range[1] + 1e-7);
        const positions = source.positions.slice(first, last), references = positions.map(position => reference(index, position));
        const spans = [];
        for (let first = 0; first < positions.length;) {
          let last = first;
          while (last + 1 < positions.length && references[last + 1].owner === references[first].owner) last++;
          const selected = references.slice(first, last + 1), sourcePositions = positions.slice(first, last + 1);
          const direction = selected.at(-1).position >= selected[0].position ? 1 : -1;
          const masterPositions = selected.map(row => row.position);
          for (let vertex = 1; vertex < masterPositions.length; vertex++) {
            masterPositions[vertex] = direction > 0 ? Math.max(masterPositions[vertex], masterPositions[vertex - 1]) : Math.min(masterPositions[vertex], masterPositions[vertex - 1]);
          }
          const span = {owner: selected[0].owner, number: part.number, sourcePositions, masterPositions, direction,
            lower: Math.min(...masterPositions), upper: Math.max(...masterPositions)};
          spans.push(span);
          if (!masters.has(span.owner)) masters.set(span.owner, {spans: []});
          masters.get(span.owner).spans.push(span);
          first = last + 1;
        }
        return {...part, sourceIndex: index, inputVertexCount: positions.length, spans};
      });

      let linkedVertices = 0, maximumBundle = 1;
      for (const [owner, master] of masters) {
        // All joins are anchors on the common spine. Individual lanes never
        // simplify or smooth their centerline independently after this step.
        const anchors = [...new Set(master.spans.flatMap(span => [span.lower, span.upper]))].sort((a, b) => a - b);
        const lower = anchors[0], upper = anchors.at(-1);
        if (lower === upper) {master.positions = [lower]; master.points = [projectPosition(owner, lower)]; master.normals = [[0, 0]];}
        else {
          const positions = [...new Set([...anchors, ...Array.from({length: Math.max(0, Math.ceil(upper) - Math.floor(lower) - 1)}, (_, index) => Math.floor(lower) + index + 1)])].sort((a, b) => a - b);
          const points = positions.map(position => projectPosition(owner, position));
          const indices = simplifyIndices(points, tolerance, [], anchors.map(anchor => lowerBound(positions, anchor)));
          Object.assign(master, refineSpine(indices.map(index => points[index]), indices.map(index => positions[index]), anchors, model.settings.transition_px));
          master.normals = joinedNormals(master.points);
        }
        master.members = master.positions.map(position => [...new Set(master.spans.filter(span => position >= span.lower - 1e-7 && position <= span.upper + 1e-7).map(span => span.number))].sort((a, b) => order.get(a) - order.get(b)));
        master.lanes = new Map();
        for (const number of new Set(master.spans.map(span => span.number))) {
          const slots = master.members.map(members => {
            const all = members.includes(number) ? members : [...members, number].sort((a, b) => order.get(a) - order.get(b));
            return (all.indexOf(number) - (all.length - 1) / 2) * model.settings.lane_spacing_px * model.direction_signs[prepared[owner].number];
          });
          const offsets = smoothSlots(master.points, slots, model.settings.transition_px);
          master.lanes.set(number, master.points.map((point, index) => point.map((value, axis) => value + master.normals[index][axis] * offsets[index])));
        }
        linkedVertices += master.members.filter(members => members.length > 1).length;
        maximumBundle = Math.max(maximumBundle, ...master.members.map(members => members.length));
      }

      const paths = routes.map(route => {
        const points = [], positions = [], memberships = [], corridorSpans = [];
        for (const span of route.spans) {
          const master = masters.get(span.owner), lane = master.lanes.get(route.number);
          let indices = master.positions.map((_, index) => index).filter(index => master.positions[index] >= span.lower - 1e-7 && master.positions[index] <= span.upper + 1e-7);
          if (span.direction < 0) indices.reverse();
          const mapping = span.direction > 0 ? span.masterPositions : span.masterPositions.slice().reverse();
          const sources = span.direction > 0 ? span.sourcePositions : span.sourcePositions.slice().reverse();
          const first = points.length;
          for (const index of indices) {
            points.push(lane[index]); positions.push(interpolate(sources, mapping, master.positions[index]));
            memberships.push(master.members[index].length);
          }
          // A one-point interval still carries its exact source endpoint.
          if (points.length > first) {positions[first] = span.sourcePositions[0]; positions[positions.length - 1] = span.sourcePositions.at(-1);}
          corridorSpans.push({owner: prepared[span.owner].key, first, last: points.length - 1, lower: span.lower, upper: span.upper});
        }
        positions[0] = route.range[0]; positions[positions.length - 1] = route.range[1];
        const base = positions.map(position => projectPosition(route.sourceIndex, position));
        return {...route, spans: corridorSpans, simplificationPx: tolerance, positions, base, memberships, points,
          offsets: points.map((point, index) => point.map((value, axis) => value - base[index][axis]))};
      });
      previousKey = key;
      previous = {paths, linkedVertices, maximumBundle, sharedSpines: [...masters].map(([owner, master]) => ({key: prepared[owner].key,
        points: master.points, positions: master.positions, members: master.members, normals: master.normals,
        lanes: [...master.lanes].map(([number, points]) => ({number, points}))})), durationMs: performance.now() - started};
      return previous;
    }
    return {layout, settings: model.settings, sourceHashes: model.source_sha256};
  }

  function pointSegment(point, first, second) {
    const x = second[0] - first[0], y = second[1] - first[1], square = x * x + y * y;
    const fraction = square ? Math.max(0, Math.min(1, ((point[0] - first[0]) * x + (point[1] - first[1]) * y) / square)) : 0;
    const nearest = [first[0] + fraction * x, first[1] + fraction * y];
    return {distance: distance(point, nearest), point: nearest, fraction};
  }

  function createIndex(paths, origin, size, cellSize) {
    const grid = new Map(), segments = [], padding = 90;
    const cellKey = (x, y) => `${x}:${y}`;
    for (const path of paths) {
      const points = path.points.map(point => [point[0] - origin[0], point[1] - origin[1]]);
      let previous = points[0];
      for (let index = 1; index < points.length; index++) {
        const point = points[index];
        if (index < points.length - 1 && distance(previous, point) < 1.5) continue;
        const lowX = Math.max(-padding, Math.min(previous[0], point[0])), highX = Math.min(size[0] + padding, Math.max(previous[0], point[0]));
        const lowY = Math.max(-padding, Math.min(previous[1], point[1])), highY = Math.min(size[1] + padding, Math.max(previous[1], point[1]));
        if (lowX <= highX && lowY <= highY) {
          const id = segments.length;
          segments.push({number: path.number, first: previous, second: point});
          for (let x = Math.floor(lowX / cellSize); x <= Math.floor(highX / cellSize); x++)
            for (let y = Math.floor(lowY / cellSize); y <= Math.floor(highY / cellSize); y++) {
              const key = cellKey(x, y); if (!grid.has(key)) grid.set(key, []); grid.get(key).push(id);
            }
        }
        previous = point;
      }
    }

    function nearest(point, radius, excludeNumber = null) {
      const seen = new Set(); let closest = null;
      for (let x = Math.floor((point[0] - radius) / cellSize); x <= Math.floor((point[0] + radius) / cellSize); x++)
        for (let y = Math.floor((point[1] - radius) / cellSize); y <= Math.floor((point[1] + radius) / cellSize); y++) {
          for (const id of grid.get(cellKey(x, y)) || []) {
            if (seen.has(id)) continue; seen.add(id);
            const segment = segments[id]; if (segment.number === excludeNumber) continue;
            const projection = pointSegment(point, segment.first, segment.second);
            if (projection.distance <= radius && (!closest || projection.distance < closest.distance)) closest = {...segment, ...projection};
          }
        }
      return closest;
    }
    return {nearest, segments};
  }

  window.TramLaneLayout = {create, createIndex, pointSegment, simplifyIndices};
})();

/* Display-only lane packing; source coordinates and operating-date ranges stay unchanged. */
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

  function smoothOffsets(points, offsets, length) {
    if (offsets.length < 2) return offsets;
    const forward = [offsets[0].slice()], backward = new Array(offsets.length);
    backward[offsets.length - 1] = offsets.at(-1).slice();
    for (let index = 1; index < points.length; index++) {
      const amount = 1 - Math.exp(-distance(points[index], points[index - 1]) / length);
      forward[index] = [0, 1].map(axis => forward[index - 1][axis] * (1 - amount) + offsets[index][axis] * amount);
    }
    for (let index = points.length - 2; index >= 0; index--) {
      const amount = 1 - Math.exp(-distance(points[index], points[index + 1]) / length);
      backward[index] = [0, 1].map(axis => backward[index + 1][axis] * (1 - amount) + offsets[index][axis] * amount);
    }
    return forward.map((point, index) => [(point[0] + backward[index][0]) / 2, (point[1] + backward[index][1]) / 2]);
  }

  function simplifyIndices(points, tolerance, memberships) {
    if (tolerance <= 0 || points.length < 3) return points.map((_, index) => index);
    const keep = new Uint8Array(points.length), anchors = [0];
    keep[0] = keep[points.length - 1] = 1;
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

  function create(model, inputFeatures) {
    const originals = new Map(inputFeatures.map(feature => [feature.properties.variant_id ? `rail:${feature.id}` : `tram:${feature.id}`,
      feature.geometry.coordinates.map(project)]));
    const prepared = model.features.map(record => ({...record, original: originals.get(record.key),
      base: record.positions.map(position => pointAt(originals.get(record.key), position))}));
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
      let linkedVertices = 0, maximumBundle = 1;
      const paths = parts.map(part => {
        const source = prepared[lookup.get(part.key)];
        const first = lowerBound(source.positions, part.range[0] - 1e-7);
        const last = lowerBound(source.positions, part.range[1] + 1e-7);
        const positions = source.positions.slice(first, last);
        const base = source.base.slice(first, last).map(point => [point[0] * scale, point[1] * scale]);
        const memberships = [];
        const offsets = base.map((point, local) => {
          const index = first + local, ownRank = order.get(source.number);
          let centerX = point[0], centerY = point[1], total = 1, slot = 0, count = 1;
          let reference = source.number, referenceRank = ownRank, referenceDirection = 1;
          for (const [targetIndex, targetPosition, alignment] of source.links[index]) {
            const ranges = live.get(targetIndex);
            if (!ranges || !ranges.some(range => targetPosition >= range[0] - 1e-6 && targetPosition <= range[1] + 1e-6)) continue;
            const target = prepared[targetIndex], original = pointAt(target.original, targetPosition);
            const other = [original[0] * scale, original[1] * scale], separation = distance(point, other);
            let weight = Math.max(0, Math.min(1, (model.settings.capture_px - separation) /
              (model.settings.capture_px - model.settings.release_start_px)));
            weight = weight * weight * (3 - 2 * weight);
            if (!weight) continue;
            const rank = order.get(target.number);
            centerX += other[0] * weight; centerY += other[1] * weight; total += weight;
            slot += (rank < ownRank ? 1 : -1) * weight / 2;
            if (rank < referenceRank && weight > .1) {reference = target.number; referenceRank = rank; referenceDirection = alignment;}
            if (weight > .9) count++;
          }
          if (count > 1) linkedVertices++;
          maximumBundle = Math.max(maximumBundle, count);
          memberships.push(count);
          const direction = model.direction_signs[reference] * referenceDirection;
          const displacement = slot * model.settings.lane_spacing_px * direction;
          return [centerX / total - point[0] + source.normals[index][0] * displacement,
            centerY / total - point[1] + source.normals[index][1] * displacement];
        });
        const smoothed = smoothOffsets(base, offsets, model.settings.transition_px);
        const packed = base.map((point, index) => [point[0] + smoothed[index][0], point[1] + smoothed[index][1]]);
        const indices = simplifyIndices(packed, tolerance, memberships);
        return {...part, inputVertexCount: packed.length, simplificationPx: tolerance,
          positions: indices.map(index => positions[index]), base: indices.map(index => base[index]),
          offsets: indices.map(index => smoothed[index]), memberships: indices.map(index => memberships[index]),
          points: indices.map(index => packed[index])};
      });
      previousKey = key;
      previous = {paths, linkedVertices, maximumBundle, durationMs: performance.now() - started};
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

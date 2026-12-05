/* Explicit, alpha-aware bilinear sampling for the georeferenced historical tiles. */
(() => {
  'use strict';

  function resampleBilinear(source, crop, outputSize) {
    const output = new ImageData(outputSize, outputSize);
    const input = source.data;
    const stride = source.width * 4;
    const step = crop.size / outputSize;
    for (let y = 0; y < outputSize; y++) {
      const sy = crop.y + (y + 0.5) * step - 0.5;
      const y0 = Math.floor(sy);
      const fy = sy - y0;
      for (let x = 0; x < outputSize; x++) {
        const sx = crop.x + (x + 0.5) * step - 0.5;
        const x0 = Math.floor(sx);
        const fx = sx - x0;
        const offsets = [y0 * stride + x0 * 4, y0 * stride + (x0 + 1) * 4,
          (y0 + 1) * stride + x0 * 4, (y0 + 1) * stride + (x0 + 1) * 4];
        const weights = [(1 - fx) * (1 - fy), fx * (1 - fy), (1 - fx) * fy, fx * fy];
        const target = (y * outputSize + x) * 4;
        // Interpolate premultiplied color to avoid dark fringes at transparent scan edges.
        let alpha = 0;
        let red = 0;
        let green = 0;
        let blue = 0;
        for (let i = 0; i < 4; i++) {
          const weight = weights[i] * input[offsets[i] + 3];
          alpha += weight;
          red += weight * input[offsets[i]];
          green += weight * input[offsets[i] + 1];
          blue += weight * input[offsets[i] + 2];
        }
        if (alpha > 0) {
          output.data[target] = red / alpha;
          output.data[target + 1] = green / alpha;
          output.data[target + 2] = blue / alpha;
          output.data[target + 3] = alpha;
        }
      }
    }
    return output;
  }

  const BilinearTileLayer = L.GridLayer.extend({
    initialize(url, options) {
      L.setOptions(this, options);
      this._url = url;
      this._sources = new Map();
      this._padded = new Map();
      this._ranges = new Map();
    },

    _sourceRange(zoom) {
      if (!this._ranges.has(zoom)) {
        const bounds = L.latLngBounds(this.options.bounds);
        const size = this.getTileSize().x;
        this._ranges.set(zoom, {
          min: L.CRS.EPSG3857.latLngToPoint(bounds.getNorthWest(), zoom).divideBy(size).floor(),
          max: L.CRS.EPSG3857.latLngToPoint(bounds.getSouthEast(), zoom).divideBy(size).floor()
        });
      }
      return this._ranges.get(zoom);
    },

    _loadSourceTile(z, x, y) {
      const range = this._sourceRange(z);
      if (x < range.min.x || x > range.max.x || y < range.min.y || y > range.max.y) {
        return Promise.resolve(null);
      }
      const key = `${z}/${x}/${y}`;
      if (!this._sources.has(key)) {
        const promise = new Promise((resolve, reject) => {
          const image = new Image();
          image.onload = () => resolve(image);
          image.onerror = () => {
            this._sources.delete(key);
            reject(new Error(`Historical tile could not load: ${key}`));
          };
          image.src = L.Util.template(this._url, {z, x, y});
        });
        this._sources.set(key, promise);
        if (this._sources.size > 96) this._sources.delete(this._sources.keys().next().value);
      }
      return this._sources.get(key);
    },

    _loadPaddedTile(z, x, y) {
      const key = `${z}/${x}/${y}`;
      if (!this._padded.has(key)) {
        const neighbors = [];
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            neighbors.push(this._loadSourceTile(z, x + dx, y + dy).then(image => ({image, dx, dy})));
          }
        }
        const promise = Promise.all(neighbors).then(tiles => {
          const size = this.getTileSize().x;
          const canvas = document.createElement('canvas');
          canvas.width = canvas.height = size + 2;
          const context = canvas.getContext('2d', {willReadFrequently: true});
          for (const {image, dx, dy} of tiles) {
            if (image) context.drawImage(image, 1 + dx * size, 1 + dy * size);
          }
          // Local file images may taint a canvas; drawing still supports smooth scaling.
          if (window.location.protocol === 'file:') return canvas;
          return context.getImageData(0, 0, size + 2, size + 2);
        }).catch(error => {
          this._padded.delete(key);
          throw error;
        });
        this._padded.set(key, promise);
        if (this._padded.size > 48) this._padded.delete(this._padded.keys().next().value);
      }
      return this._padded.get(key);
    },

    createTile(coords, done) {
      const tile = document.createElement('canvas');
      const size = this.getTileSize().x;
      const density = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
      tile.width = tile.height = Math.round(size * density);
      const z = Math.min(coords.z, this.options.sourceMaxZoom);
      const scale = 2 ** (coords.z - z);
      const x = Math.floor(coords.x / scale);
      const y = Math.floor(coords.y / scale);
      const crop = {x: 1 + (coords.x / scale - x) * size,
        y: 1 + (coords.y / scale - y) * size, size: size / scale};
      tile.dataset.resampling = 'bilinear';
      tile.dataset.source = `${z}/${x}/${y}`;
      this._loadPaddedTile(z, x, y).then(source => {
        const context = tile.getContext('2d');
        if (source instanceof HTMLCanvasElement) {
          context.imageSmoothingEnabled = true;
          context.imageSmoothingQuality = 'low';
          context.drawImage(source, crop.x, crop.y, crop.size, crop.size, 0, 0, tile.width, tile.height);
        } else {
          context.putImageData(resampleBilinear(source, crop, tile.width), 0, 0);
        }
        done(null, tile);
      }).catch(error => done(error, tile));
      return tile;
    }
  });

  L.bilinearResample = resampleBilinear;
  L.bilinearTileLayer = (url, options) => new BilinearTileLayer(url, options);
})();

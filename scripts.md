# Map interface

## assets/map.js

- `routePopup` displays the selected line number and emphasizes its route.
- `applyEmphasis` updates route width and opacity to distinguish the selected line.
- `updateVisibility` shows the enabled routes, updates the route count and closes a hidden route's popup.
- `displacedPoints` applies constant screen-pixel lane offsets at the current zoom.
- `badgeCandidates` finds badge positions inside the viewport and clear of the control panel.
- `refreshBadges` places route numbers without overlapping nearby badges.
- `refreshGeometry` redraws route geometry and badges for the current view.
- `queueRefresh` batches map redraws into an animation frame.
- `resetView` fits the initial extent when the map starts.

## assets/bilinear-tiles.js

- `resampleBilinear` interpolates four neighboring pixels with premultiplied alpha to preserve colors at transparent edges.
- `initialize` stores the tile URL and creates bounded source-image and padded-pixel caches.
- `_sourceRange` computes the exported XYZ coverage at a source zoom.
- `_loadSourceTile` loads and caches one source image while avoiding requests outside the exported coverage.
- `_loadPaddedTile` adds a one-pixel gutter from neighboring tiles so interpolation stays continuous across tile edges.
- `createTile` samples the relevant source-tile crop into a canvas at the current map zoom and screen density.
- `L.bilinearTileLayer` creates the historical-raster grid layer.

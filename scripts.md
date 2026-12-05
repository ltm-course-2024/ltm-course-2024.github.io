# Map interface

## assets/map.js

- `escapeHtml` escapes data inserted in the history popups.
- `sourceLinks` builds source links from the chronology's provenance registry.
- `routePopup` shows the selected corridor's dated changes, renumberings and evidence while keeping its popup clear of map controls.
- `applyEmphasis` updates route width and opacity to distinguish the selected line.
- `updateVisibility` combines manual selection with dated operating periods, marks uncertainty and updates the visible fragment count.
- `displacedPoints` slices an existing corridor by vertex range and applies its original constant-pixel lane offsets.
- `badgeCandidates` finds badge positions inside the viewport and clear of the control panel.
- `refreshBadges` places route numbers without overlapping nearby badges.
- `refreshGeometry` redraws only the historical portions active on the selected date and then refreshes their badges.
- `stationAttachment` locates a dated station on its active geometry variant and applies the same screen offsets as the line.
- `stationPopup` displays station names, source dates and geographic uncertainty.
- `drawStationGroup` draws white station circles and connects confirmed interchanges between their actual rendered track positions.
- `refreshStations` groups dated station attachments and limits low-zoom symbols to terminals and interchanges.
- `fitRoute` frames the entire active route while keeping it clear of the controls and timeline.
- `queueRefresh` batches map redraws into an animation frame.
- `resetView` fits the initial extent when the map starts.
- `setPanelExpanded` updates the panel's visible state and accessible label.

## assets/timeline.js

- `dayNumber` converts an ISO calendar date to a UTC day index.
- `isoDate` converts a UTC day index to an ISO calendar date.
- `periodState` evaluates possible operation, open-ended phases, uncertain boundaries, restricted service and planned status for one dated period.
- `routeState` combines a mapped corridor's active periods without treating its reference number as an immutable service identity.
- `createTimeline` initializes the graduated date slider, accessible date label and playback controls.
- `setDate` clamps the selected day and updates the map when the date changes.
- `pause` cancels playback and restores the play button state.
- `advance` moves the animation clock at a fixed rate and stops at the end of the timeline.
- `play` starts playback from the current date or restarts at the beginning after the timeline ends.

## assets/bilinear-tiles.js

- `resampleBilinear` interpolates four neighboring pixels with premultiplied alpha to preserve colors at transparent edges.
- `initialize` stores the tile URL and creates bounded source-image and padded-pixel caches.
- `_sourceRange` computes the exported XYZ coverage at a source zoom.
- `_loadSourceTile` loads and caches one source image while avoiding requests outside the exported coverage.
- `_loadPaddedTile` adds a one-pixel gutter from neighboring tiles so interpolation stays continuous across tile edges.
- `createTile` samples the relevant source-tile crop into a canvas at the current map zoom and screen density.
- `L.bilinearTileLayer` creates the historical-raster grid layer.

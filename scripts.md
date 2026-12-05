# Map interface

## assets/map.js

- `escapeHtml` escapes data inserted in the history popups.
- `sourceLinks` builds source links from the chronology's provenance registry.
- `routePopup` shows the selected corridor's dated changes, renumberings and evidence while keeping its popup clear of map controls.
- `applyEmphasis` updates width and opacity and raises the selected line with its casing.
- `updateVisibility` combines manual selection with dated operating periods, marks uncertainty and updates the visible fragment count.
- `activePathSources` combines overlapping source ranges without changing the operating periods or connecting disjoint sections.
- `badgeCandidates` finds badge positions inside the viewport and clear of the control panel.
- `refreshBadges` places route numbers clear of neighboring lines, other badges and controls, with short leaders where needed.
- `place` tests a badge position and adds its optional leader without obscuring another route.
- `refreshGeometry` packs active source corridors into smooth parallel lanes and rebuilds the label and interaction index.
- `nearestRoute` finds the closest visible rendered line for unambiguous click selection.
- `updateHistoricalVisibility` shows the historical raster between the openings of routes 8 and 4, disables its opacity control outside that interval and preserves the chosen opacity.
- `fitRoute` frames the entire active route while keeping it clear of the controls and timeline.
- `queueRefresh` batches map redraws into an animation frame.
- `resetView` fits the initial extent when the map starts.
- `setPanelExpanded` updates the panel's visible state, glass header treatment and accessible label.

## assets/route-layout.js

- `project` converts an original geographic coordinate into a normalized Web Mercator display point.
- `pointAt` interpolates a display point at an original source-index position.
- `lowerBound` finds the first display-mesh vertex within an operating range.
- `smoothOffsets` smooths lane transitions in screen distance while retaining the source path.
- `simplifyIndices` removes subpixel wiggles with a bounded Douglas–Peucker tolerance while retaining endpoints and lane-join anchors.
- `create` prepares the shared-corridor model and caches source-coordinate projections.
- `layout` packs active routes into ordered lanes, generalizes them by the configured pixel tolerance and caches the current zoom and ranges.
- `pointSegment` returns the nearest point and distance on one displayed segment.
- `createIndex` indexes visible rendered segments for route hits and label clearance.
- `nearest` returns the closest indexed segment within a screen-space search radius.

## assets/timeline.js

- `dayNumber` converts an ISO calendar date to a UTC day index.
- `isoDate` converts a UTC day index to an ISO calendar date.
- `periodState` evaluates possible operation, open-ended phases, uncertain boundaries, restricted service and planned status for one dated period.
- `routeState` combines a mapped corridor's active periods without treating its reference number as an immutable service identity.
- `createTimeline` initializes the graduated date slider, accessible date label and playback controls.
- `setDate` clamps the selected day, displays its year, fills the glass slider rail and updates the map at the precise operating-date boundaries.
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

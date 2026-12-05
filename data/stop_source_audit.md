# Historical Lausanne tram stop sources

## Is an exhaustive stop inventory available?

### Takeaway
An extensive secondary candidate roster exists, but no original, year-specific exhaustive urban stop plan was verified. It combines two timetable years, has explicitly doubtful entries, and supplies no coordinates.

### Cited Findings
- The starting Wikipedia article cites Gabor Sandi’s 1938 network diagram and Wohnlich’s 1907 engineering article, but its own route descriptions enumerate principal destinations rather than all stops. — [Wikipedia](https://fr.wikipedia.org/wiki/Ancien_tramway_de_Lausanne)
- Sandi’s 1938 map and route table show principal waypoints; the inspected schematic has no comprehensive stop symbols or platform positions. The table is useful for route comparison, not an exhaustive stop inventory. — [Sandi 1938 page](http://www.tundria.com/trams/CHE/Lausanne-1938.shtml), [map](http://www.tundria.com/trams/CHE/Lausanne-1938.gif)
- The station-list compilation explicitly describes its Lausanne basis as 1938(c) and 1959(d) timetables. Its urban lists span paired routes 1/11,2/12,3/13,4/14,6/16,7/17,8/18,9/19, plus regional 20–23. It distinguishes certain 1938-only entries/variants, yet unmarked entries have no independently verified temporal validity. — [Compilation pp 3–5](https://railwaystationlists.co.uk/pdfs/pdfeurope/switzerlandclosedrlysandtramways.pdf#page=3)
- Its source uncertainties include Avenue du 16 Mai“tram?”, Les Losiardes“tram stop?”, and Le Publoz: an unnamed tram stop observed in 1960 and labelled using the 1969 bus-stop name. This disqualifies treating the whole compilation as a clean historical snapshot. — [Compilation pp 3–5](https://railwaystationlists.co.uk/pdfs/pdfeurope/switzerlandclosedrlysandtramways.pdf#page=3)
- The original 1949 national timetable lists the operating tram/trolleybus routes but explicitly directs readers to the general TL timetable poster for complete schedules, and separately refers local Tunnel–Bellevaux traffic to the TL timetable. Thus its own stop lists are selective. — [1949 timetable p 7](https://www.sjk.se/wp-content/uploads/bibl/at/CH_1949/INL.pdf#page=7)

### Inferences
- A 1900 s/1938/1959 mix of recognizable stop names cannot establish complete stop coverage for each year of a 1896–1964 animation.
- A projection onto current vector geometry would guarantee visual incidence but would not establish the historic location of a stop.

### Gaps
- No original 1938 or 1959 TL general timetable poster, comprehensive stop-location plan or georeferenced platform inventory was located in the focused check.
- Wohnlich’s article is a primary engineering source cited by Wikipedia; the direct journal view was reachable, but PDF download returned a bot-verification page and the attempted linked IIIF article manifest returned 404. No exhaustive stop table from its full text was verified.
- The secondary inventory’s original timetables and author were not identified in the inspected PDF; completeness and direction-specific details remain unverified.

## Can the stops be placed geographically without invention?

### Takeaway
No inspected candidate supplies precise historical urban stop coordinates. Preserve candidate names as research data, with null coordinates, until positions can be checked against dated originals.

### Cited Findings
- The detailed compilation provides ordered names and occasional regional chainages, but no latitude/longitude, map grid or urban-stop chainages. — [Compilation pp 3–5](https://railwaystationlists.co.uk/pdfs/pdfeurope/switzerlandclosedrlysandtramways.pdf#page=3)
- Sandi’s map is explicitly a network schematic with a generalized street geometry and a small set of named places. — [Map](http://www.tundria.com/trams/CHE/Lausanne-1938.gif)
- The 1938 Sandi route 3/13 description runs Gare–Georgette–Saint-François–Chauderon–Prilly, whereas the compilation places a long Place-de-l’Ours/Tunnel/Riponne sequence under its 3/13 heading. This unresolved discrepancy is another reason to avoid automated route expansion from that source. — [Sandi route table](http://www.tundria.com/trams/CHE/Lausanne-1938.shtml); [Compilation p 4](https://railwaystationlists.co.uk/pdfs/pdfeurope/switzerlandclosedrlysandtramways.pdf#page=4)

### Inferences
- Modern bus-stop coordinates may be useful research clues but cannot be silently substituted for historical tram platforms.
- If a later verified stop dataset is added, the visual interchange symbol should span the actual displaced route positions; a single circle at an undisplaced centerline would not necessarily touch parallel routes.

### Gaps
- Stop locations, movement dates, direction-specific platform pairs and uncertainty radii remain unverified.
- `stop_sources.json` records source labels and qualifiers only. All candidate coordinates and validity dates are null, deliberately.

## Is the map date 1925 consistent with the line-number chronology?

### Takeaway
There is an unresolved dating conflict. The catalogue-derived metadata says 1925; the visible scan’s route numbers match a numbering scheme the historical chronology dates to 1930.

### Cited Findings
- The Commons reproduction of the exact 5074 × 4991 scan identifies *Lausanne-Ouchy Plage*, Société des transports de Lausanne,1925, BnF Cartes et plans GE D-9918, linked to Gallica btv 1 b 8460221 k. — [Commons catalogue metadata and scan](https://commons.wikimedia.org/wiki/File:Lausanne-Ouchy_Plage_-_btv1b8460221k.jpg)
- The same scan visibly shows Pontaise 1 and Ouchy 11, paired 4/14 and 8/18, and regional 20,21,22,23; these labels can be inspected directly in the image. — [Scan](https://upload.wikimedia.org/wikipedia/commons/f/fd/Lausanne-Ouchy_Plage_-_btv1b8460221k.jpg)
- The starting historical article dates double direction-numbering to June 1930 and says the Port-de-Pully route changed from 10 to 8/18. — [Wikipedia, Lignes](https://fr.wikipedia.org/wiki/Ancien_tramway_de_Lausanne#Lignes)

### Inferences
-1925 should be described as the catalogue attribution, not treated as a verified network operating-date snapshot. A later map printing within older material, an approximate catalogue date, or an erroneous chronology are possibilities, not established resolutions.

### Gaps
- No printed edition year was found on the inspected map sheet; its exact edition date remains unresolved. Do not change the cited source identity or assert a new exact date without further archival evidence.

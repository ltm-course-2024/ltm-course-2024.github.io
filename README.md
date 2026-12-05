# Lausanne — Tramways historiques

Explorez les tramways historiques de Lausanne avec le plan de 1925 et le fond OpenStreetMap actuel.

**Carte en ligne : <https://ltm-course-2024.github.io/>**

La carte permet de comparer les deux fonds, de régler l'opacité du plan historique, de choisir parmi 16 lignes de tramway et de consulter leurs numéros sur la carte. Les contrôles s'adaptent aux écrans mobiles.

## Publication

Ce site statique est publié avec GitHub Pages depuis la racine de la branche `main`. Le fichier `.nojekyll` permet de servir directement les fichiers HTML, CSS, JavaScript, GeoJSON et PNG.

La version de l'interface provient de `lausanne_tram_leaflet_v2`, ouverte localement avec `Open map.command`. Aucun serveur Python n'est nécessaire en ligne. Pour un aperçu local, servir la racine du dépôt avec un serveur HTTP statique.

## Données de la carte

- `tiles/historical_1925/{z}/{x}/{y}.png` : 1 333 tuiles PNG transparentes au format XYZ, EPSG:3857, de 256 × 256 pixels, aux niveaux de zoom 12 à 17.
- `data/tram_routes.geojson` : 16 lignes, avec des décalages cartographiques constants en pixels pour distinguer les itinéraires partagés.
- `data/tram_routes_original.geojson` : géométries géographiques sans déplacement visuel, téléchargeables depuis l'interface.
- `data/map_config.json` : vue initiale, emprise et paramètres de la carte.
- `assets/leaflet` : Leaflet 1.9.4 et sa licence, distribués localement.

Les données déjà présentes dans le dépôt restent accessibles à leurs chemins existants.

## Sources et précision

Plan de Lausanne de 1925 et tracés fournis dans le projet QGIS du cours. La précision du géoréférencement et des tracés n'est pas documentée. La tolérance de 5 m utilisée pour identifier les tronçons communs est un paramètre cartographique, pas une estimation de précision. Les tuiles historiques couvrent la vue exportée ; au-delà du zoom 17, les tuiles disponibles sont agrandies.

Fond actuel : © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Le chargement de ce fond nécessite une connexion Internet.

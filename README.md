# Lausanne — Tramways historiques

Les 16 lignes de tramway de Lausanne sur le plan de 1925.

**Carte en ligne : <https://ltm-course-2024.github.io/>**

Réglez l'opacité du plan et choisissez les lignes à afficher. Le fond Esri Light Gray Canvas donne des repères sans surcharger la carte.

Le curseur gradué **1896–1964** affiche les tronçons disponibles à la date choisie. Le bouton de lecture anime leur évolution ; déplacer le curseur met la lecture en pause. Cliquez sur un tracé ou son numéro pour consulter les ouvertures, changements, fermetures et sources.

Les numéros servent de repères stables pour les géométries fournies. Les fiches distinguent ces repères des numéros de service, qui ont changé. Les pointillés signalent une incertitude de date, de correspondance géographique ou de calendrier de circulation.

## Publication

Ce site statique est publié avec GitHub Pages depuis la racine de la branche `main`. Le fichier `.nojekyll` permet de servir directement les fichiers HTML, CSS, JavaScript, GeoJSON et PNG.

La version de l'interface provient de `lausanne_tram_leaflet_v2`, ouverte localement avec `Open map.command`. Aucun serveur Python n'est nécessaire en ligne. Pour un aperçu local, servir la racine du dépôt avec un serveur HTTP statique.

## Données de la carte

- `tiles/historical_1925/{z}/{x}/{y}.png` : 1 333 tuiles PNG transparentes au format XYZ, EPSG:3857, de 256 × 256 pixels, aux niveaux de zoom 12 à 17.
- `data/tram_routes.geojson` : 16 lignes, avec des décalages cartographiques constants en pixels pour distinguer les itinéraires partagés.
- `data/tram_routes_original.geojson` : géométries géographiques sans déplacement visuel, téléchargeables depuis l'interface.
- `data/map_config.json` : vue initiale, emprise et paramètres de la carte.
- `data/tram_history.json` : périodes d'exploitation, découpes des tracés, conflits de dates et sources.
- `data/stop_inventory_candidates.json` : inventaire de recherche des arrêts, sans coordonnées ni dates de validité inventées ; ces candidats ne sont pas dessinés.
- `assets/leaflet` : Leaflet 1.9.4 et sa licence, distribués localement.

Les données déjà présentes dans le dépôt restent accessibles à leurs chemins existants.

## Sources et précision

Carte : Société des transports de Lausanne, *Lausanne-Ouchy Plage*, 1925. Éditeur indiqué : « S. de Transports, Ste des Hôteliers... » (Lausanne). Lithographie « Simplon », Lausanne. Bibliothèque nationale de France, département Cartes et plans, **GE D-9918**. [Consulter le document sur Gallica](https://gallica.bnf.fr/ark:/12148/btv1b8460221k). [Notice de la reproduction sur Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Lausanne-Ouchy_Plage_-_btv1b8460221k.jpg).

Tracés du projet QGIS du cours. La précision du géoréférencement et des tracés n'est pas documentée. La tolérance de 5 m utilisée pour identifier les tronçons communs est un paramètre cartographique, pas une estimation de précision.

Les tuiles historiques couvrent la vue exportée. Elles sont reprojetées avec une interpolation bilinéaire. Le rendu applique aussi une interpolation bilinéaire lors de l'agrandissement au-delà du zoom 17, avec un pixel de bord partagé entre les tuiles et une interpolation tenant compte de la transparence. L'agrandissement ne fournit aucun détail supplémentaire sur le document d'origine.

Fond [Esri Light Gray Canvas](https://services.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer) : Esri, HERE, Garmin, © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), GIS user community. Le service fournit le détail jusqu'au zoom 16 en Europe ; le fond est agrandi au-delà. Une connexion Internet est nécessaire.

## Chronologie et couverture

L'enquête suit [Wikipédia](https://fr.wikipedia.org/wiki/Ancien_tramway_de_Lausanne), ses références, les plans historiques de Gabor Sandi et leur bibliographie. Le tableau de Thierry Comte, *Un siècle de transports urbains à Lausanne*, *Endstation Ostring* 17 (1996), p. 9, fournit les principales dates de tronçons. Les divergences sont conservées, dont la fermeture du Jorat en mars 1963 plutôt qu'une suppression globale en 1962. [Lire l'enquête détaillée](RESEARCH.md).

La carte filtre les **géométries déjà vectorisées**. Les ouvertures régionales successives et plusieurs suppressions partielles sont représentées par des découpes de ces tracés. Les limites anciennes interprétées sur le plan et les repères actuels du Mont et de Cugy restent approximatifs ; aucune de ces découpes ne constitue une mesure de position d'arrêt. Les résidus de l'ajustement des points de contrôle sont stockés comme diagnostic, sans les présenter comme une précision historique.

Les extensions au Parc des Sports, à Bois-de-Vaux et à Vennes sont documentées dans les fiches mais leur alignement manquant n'est pas inventé. La ligne 22 au-delà du Chalet-à-Gobet n'est pas fournie. Le fond historique reste fixe pendant l'animation.

**Date du document :** le catalogue donne 1925, alors que les numéros visibles correspondent à l'organisation située en 1930 par la chronologie. La référence bibliographique est conservée avec cette incertitude ; le plan n'est pas présenté comme une preuve de l'état exact du réseau en 1925.

**Arrêts :** aucun relevé exhaustif, daté et géographiquement vérifié n'a été établi. L'horaire primaire de 1949 renvoie à une affiche TL complète non retrouvée ; les listes secondaires mêlent plusieurs années et des entrées douteuses. Les arrêts intermédiaires n'ont donc pas été ajoutés. [Audit des sources d'arrêts](data/stop_source_audit.md).

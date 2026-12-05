# Trams et métros lausannois

Les anciens tramways, les funiculaires Lausanne–Ouchy et Vallon–Signal, le M1, le M2, le LEB et le tram 5 / T1, sur un plan historique de Lausanne.

**Carte en ligne : <https://ltm-course-2024.github.io/>**

Réglez l'opacité du plan et choisissez les lignes à afficher. Le fond Esri Light Gray Canvas donne des repères sans surcharger la carte.

Les lignes qui suivent le même corridor partagent un axe commun, puis se déploient en voies parallèles, espacées selon les services visibles. Leurs angles sont synchronisés et les décalages s’adaptent aux raccordements. Les numéros se placent à l’écart des autres lignes, avec un petit trait de rappel si nécessaire. Cliquer près d’un faisceau sélectionne la ligne la plus proche.

Chaque axe commun est généralisé **une seule fois, avec une tolérance de 1 pixel à chaque niveau de zoom**, avant le calcul des voies parallèles. Les petites ondulations disparaissent et les lignes conservent les mêmes coudes. Les extrémités et raccordements restent ancrés dans les parcours datés.

Le curseur gradué **1873–2026** affiche les tronçons de l’année choisie. La lecture avance de **quinze ans par seconde** ; déplacer le curseur la met en pause. Cliquez sur un tracé ou son numéro pour consulter les ouvertures, changements, fermetures et sources. La fiche permet aussi de cadrer un parcours entier, notamment le LEB jusqu’à Bercher.

La carte s’ouvre au **1er janvier 1925**. Le plan historique apparaît automatiquement du **31 janvier 1912**, ouverture de la ligne 8, au **31 mai 1930**, veille de l’ouverture de la ligne 4. En dehors de cette période, le plan est masqué et son curseur d’opacité est désactivé. Le réglage choisi est conservé lorsqu’on revient dans cette période.

Les lignes **6/16, 9/19 et 4/14** partagent chacune une couleur, comme **1/11 et 2/12**. Les arrêts et correspondances ne sont pas affichés.

Le **13 décembre 2026** reste la date annoncée pour l’ouverture commerciale du **tram 5** (projet T1). Cette ligne apparaît alors en pointillés avec le statut « prévu ». L’inauguration et les parcours de découverte sont annoncés pour le 5 décembre. [Communiqué officiel canton / tl](https://www.vd.ch/fileadmin/user_upload/accueil/Communique_presse/com-261113-Mise_en_exploitation_tram.pdf).

Les numéros des anciens trams servent de repères stables pour les géométries fournies. Les fiches distinguent ces repères des numéros de service, qui ont changé. Les pointillés signalent une incertitude de date, de correspondance géographique, de calendrier de circulation ou un service annoncé.

## Publication

Ce site statique est publié avec GitHub Pages depuis la racine de la branche `main`. Le fichier `.nojekyll` permet de servir directement les fichiers HTML, CSS, JavaScript, GeoJSON et PNG.

La version de l'interface provient de `lausanne_tram_leaflet_v2`, ouverte localement avec `Open map.command`. Aucun serveur Python n'est nécessaire en ligne. Pour un aperçu local, servir la racine du dépôt avec un serveur HTTP statique.

## Données de la carte

- `tiles/historical_1925/{z}/{x}/{y}.png` : 1 333 tuiles PNG transparentes au format XYZ, EPSG:3857, de 256 × 256 pixels, aux niveaux de zoom 12 à 17.
- `data/tram_routes.geojson` : géométries des 16 anciens tracés, avec leurs décalages d’export conservés.
- `data/tram_routes_original.geojson` : géométries géographiques sans déplacement visuel, téléchargeables depuis l'interface.
- `data/map_config.json` : vue initiale, emprise et paramètres de la carte.
- `data/tram_history.json` : périodes d'exploitation, découpes des tracés, conflits de dates et sources.
- `data/rail_routes.geojson` : 14 géométries pour les six ajouts ferroviaires, dont neuf états successifs du LEB ; les coordonnées et identifiants de voie sources sont conservés.
- `data/rail_stops.json` : 75 positions d’arrêts dans des inventaires datés, conservées pour la recherche ; elles ne sont pas affichées sur la carte.
- `data/route_layout.json` : correspondances entre les corridors, références aux sommets sources et paramètres de mise en page ; le navigateur calcule les voies parallèles pour la date, le zoom et la sélection courants.
- `data/stop_inventory_candidates.json` : inventaire de recherche des arrêts, sans coordonnées ni dates de validité inventées ; ces candidats ne sont pas dessinés.
- `assets/leaflet` : Leaflet 1.9.4 et sa licence, distribués localement.

Les données déjà présentes dans le dépôt restent accessibles à leurs chemins existants.

Le modèle de mise en page conserve les coordonnées sources et les limites temporelles. Ses déplacements sont calculés à l’écran ; les fichiers géographiques d’origine restent inchangés.

## Sources et précision

Carte : Société des transports de Lausanne, *Lausanne-Ouchy Plage*, 1925. Éditeur indiqué : « S. de Transports, Ste des Hôteliers... » (Lausanne). Lithographie « Simplon », Lausanne. Bibliothèque nationale de France, département Cartes et plans, **GE D-9918**. [Consulter le document sur Gallica](https://gallica.bnf.fr/ark:/12148/btv1b8460221k). [Notice de la reproduction sur Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Lausanne-Ouchy_Plage_-_btv1b8460221k.jpg).

Données : **Rémi Petitpierre / EPFL**.

Les tuiles historiques couvrent la vue exportée. Elles sont reprojetées avec une interpolation bilinéaire. Le rendu applique aussi une interpolation bilinéaire lors de l'agrandissement au-delà du zoom 17, avec un pixel de bord partagé entre les tuiles et une interpolation tenant compte de la transparence. L'agrandissement ne fournit aucun détail supplémentaire sur le document d'origine.

Fond [Esri Light Gray Canvas](https://services.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer) : Esri, HERE, Garmin, © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), GIS user community. Le service fournit le détail jusqu'au zoom 16 en Europe ; le fond est agrandi au-delà. Une connexion Internet est nécessaire.

## Chronologie et couverture

L'enquête suit [Wikipédia](https://fr.wikipedia.org/wiki/Ancien_tramway_de_Lausanne), ses références, les plans historiques de Gabor Sandi et leur bibliographie. Le tableau de Thierry Comte, *Un siècle de transports urbains à Lausanne*, *Endstation Ostring* 17 (1996), p. 9, fournit les principales dates de tronçons. Les divergences sont conservées, dont la fermeture du Jorat en mars 1963 plutôt qu'une suppression globale en 1962. [Lire l'enquête détaillée](RESEARCH.md).

La carte filtre les **géométries déjà vectorisées**. Les ouvertures régionales successives et plusieurs suppressions partielles sont représentées par des découpes de ces tracés. Les limites anciennes interprétées sur le plan et les repères actuels du Mont et de Cugy restent approximatifs ; aucune de ces découpes ne constitue une mesure de position d'arrêt. Les résidus de l'ajustement des points de contrôle sont stockés comme diagnostic, sans les présenter comme une précision historique.

Les extensions au Parc des Sports, à Bois-de-Vaux et à Vennes sont documentées dans les fiches. La ligne 22 au-delà du Chalet-à-Gobet n’est pas fournie. Le plan historique apparaît seulement entre les ouvertures des lignes 8 et 4.

**Date du document :** le catalogue donne 1925, alors que les numéros visibles correspondent à l'organisation située en 1930 par la chronologie. La référence bibliographique est conservée avec cette incertitude ; le plan n'est pas présenté comme une preuve de l'état exact du réseau en 1925.

**Arrêts des anciens trams :** aucun relevé exhaustif, daté et géographiquement vérifié n’a été établi. L’horaire primaire de 1949 renvoie à une affiche TL complète non retrouvée ; les listes secondaires mêlent plusieurs années et des entrées douteuses. Ces arrêts restent absents. [Audit des sources d’arrêts](data/stop_source_audit.md).

## Les six ajouts ferroviaires

Les dates commerciales et inaugurales sont séparées. Le LO fonctionne comme funiculaire du 16 mars 1877 au 13 avril 1958, puis comme crémaillère du 5 mai 1958 au 22 janvier 2006, journée d’adieu après la fin du service commercial le 21. Le Vallon–Signal va du 18 octobre 1899 au 31 octobre 1948. Le M1 entre en service le 2 juin 1991, le M2 le 27 octobre 2008. Le LEB commence le 5 novembre 1873 avec Chauderon–Cheseaux. Les périodes ouvertes n’ont pas de fin inventée : `end: null`. [Enquête et sources détaillées](RAIL_RESEARCH.md).

Les neuf tracés du LEB distinguent ses extensions à Échallens et Bercher, les changements d’Assens en 1908, de Chauderon en 1995, du Flon en 2000, de Cheseaux en 2001, la suspension ferroviaire au sud de Prilly-Chasseur en 2021–2022 et le tunnel ouvert le 15 mai 2022. Les divergences d’un jour sur certaines ouvertures sont conservées dans les données et les fiches.

Les lignes modernes suivent les voies OSM réelles, avec leurs courbes et tunnels. Les alignements anciens du LEB combinent les versions de voies OSM de 2021 et les cartes historiques swisstopo ; leurs sections communes ne prétendent pas restituer tous les petits déplacements depuis le XIXe siècle. Les modifications anciennes ont une tolérance de lecture indicative de 20 m. Le tracé depuis 2022 utilise les voies de 2026, dont les remaniements locaux de 2024–2026 ne sont pas datés artificiellement. © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL ; [swisstopo, cartes historiques](https://api3.geo.admin.ch/rest/services/api/MapServer/ch.swisstopo.zeitreihen?lang=fr).

Le LO et le LS sont numérisés indépendamment sur les plans anciens. Ils ne reprennent pas le tracé du M2 ni une droite entre terminus. Leur incertitude horizontale indicative est d’environ 30 m, celle de leurs stations d’environ 40 m ; ces valeurs ne sont pas des intervalles de confiance statistiques. Le corridor généralisé du LO représente aussi sa phase à crémaillère, sans prétendre résoudre les remaniements de voies et de quais. Le Lausanne–Gare parallèle est documenté, sans tracé séparé fabriqué.

Les inventaires complets ajoutés comptent **15 arrêts M1, 14 M2 et 19 LEB en 2026**, **20 arrêts LEB au 24 septembre 2021**, **cinq arrêts LO pendant la validité de l’horaire de 1949** et **deux terminus LS pendant son exploitation**. Les positions de 2026 ne sont pas projetées automatiquement dans les années antérieures ; le quai provisoire d’Étagnières n’apparaît donc pas en 1873. Pour le tram 5, les dix noms sont établis, mais seules six positions sur voie ont été vérifiées : l’inventaire géographique incomplet n’est pas affiché.

Les inventaires d’arrêts restent disponibles dans les données de recherche. La vue cartographique affiche uniquement les lignes et leurs numéros.

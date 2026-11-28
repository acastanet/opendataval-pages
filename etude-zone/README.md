# Étude de la ressource herbagère près du col de Perjuret

## Synthèse de la situation

Le rectangle de **3,67 ha**, centré à Fraissinet-de-Fourques (44,205422° N, 3,514175° E), recoupe **2,09 ha de prairies déclarées au RPG 2025**. Le masque LiDAR retient 245 mailles Sentinel-2 sur le rectangle, dont 147 ont leur centre dans le RPG. [Contour fourni](zone-etude.geojson) · [Croisement RPG](resultats/croisement-rpg-2025.csv) · [Localisation du centre](https://geo.api.gouv.fr/communes?lat=44.205421845&lon=3.514174965&fields=nom,code)

De mars à octobre 2026, l’indice de végétation passe sous la médiane 2018–2025 à la mi-juin et y reste pendant les **12 périodes comparables suivantes**. La station de Gatuzières mesure un été plus chaud et plus sec que sa référence. La météo peut contribuer à expliquer cette baisse. La part respective de la chaleur, du manque d’eau et des pratiques pastorales reste indéterminée. [Courbes météo et végétation](resultats/meteo-vegetation-gatuzieres-2026.png)

La série décrit le couvert du rectangle, qui mêle prairies déclarées et surfaces hors RPG. L’évaluation du stock d’herbe disponible dépend de la confirmation du périmètre pâturé et de mesures de biomasse sur le terrain.

## Emprise et couvert au sol

Le croisement en Lambert-93 situe **56,9 %** du rectangle dans le RPG. La parcelle **5618471** représente à elle seule 2,085 ha à l’intérieur du rectangle. Les quatre intersections RPG sont classées **SPH**, prairies à herbe prédominante avec ressources fourragères ligneuses. Le secteur hors RPG couvre 1,58 ha. L’orthophoto montre notamment des voies et du bâti dans le rectangle. [Millésime 2025 du RPG](https://agriculture.gouv.fr/le-millesime-2025-du-registre-parcellaire-graphique-rpg-est-disponible) · [Définition du code SPH](https://info.agriculture.gouv.fr/boagri/instruction-2025-447/telechargement)

| Secteur selon le centre des mailles | Mailles de 10 m | Retenues | Végétation haute | Appui au sol insuffisant |
| --- | ---: | ---: | ---: | ---: |
| RPG | 205 | 147 | 57 | 1 |
| Hors RPG | 166 | 98 | 59 | 9 |
| Total | **371** | **245** | **116** | **10** |

Les 245 mailles retenues représentent **2,45 ha de grille**. Le calcul sélectionne les mailles dont le centre tombe dans le rectangle et écarte celles où le signal LiDAR de végétation de plus de 50 cm occupe plus de 15 % de la maille, ou celles dont l’appui au sol est insuffisant. Ce filtre peut conserver des surfaces minérales et des ligneux bas, ou écarter de l’herbe haute et des ressources ligneuses consommables. Les dalles IGN 0740 et 0741 ont été acquises en juillet 2021 selon leurs métadonnées. Le millésime de l’orthophoto de contrôle reste à confirmer. [Carte sur orthophoto](resultats/carte-masque.png) · [Masque GeoTIFF](resultats/masque-lidar.tif) · [Mailles par secteur](resultats/mailles-par-secteur.csv) · [LiDAR HD IGN](https://cartes.gouv.fr/rechercher-une-donnee/dataset/IGNF_NUAGES-DE-POINTS-LIDAR-HD)

## Évolution du couvert en 2026

Sur les 21 périodes comparables à la référence 2018–2025, le MSAVI2 de 2026 est **au-dessus de la médiane dans les 9 périodes comparables du 11 mars au 10 juin**, puis **en dessous dans les 12 périodes comparables suivantes**. L’écart positif maximal atteint **+0,108** du 21 au 30 avril. Du 21 juin au 20 septembre, toutes les périodes passent sous le premier quartile historique. L’écart minimal atteint **−0,144** du 1er au 10 septembre. Il se réduit à **−0,006** du 21 au 31 octobre. [Courbe et quartiles](resultats/reference-msavi2.png) · [Tableau des écarts](resultats/reference-msavi2-2018-2025.csv)

La référence couvre 22 des 24 périodes. En 2026, **45 des 71 dates** du catalogue passent le seuil de couverture et se répartissent sur 22 périodes. La plus longue lacune dure **19 jours**, du 26 septembre au 14 octobre inclus. La fin septembre dispose de deux observations en 2026, avec seulement trois années historiques disponibles. La première période d’octobre ne compte aucune date valide en 2026. En 2025, 30 dates sur 68 passent le seuil. [Couverture annuelle](resultats/couverture-2018-2026.csv) · [Série 2026 par date](resultats/msavi2-2026-03-01-2026-10-31.csv)

## Pluie et température à Gatuzières

La station Météo-France de Gatuzières (48069001, 965 m) se situe à 1,65 km du centre du rectangle. Dans les 30 jours jusqu’au 20 juin, au début de la baisse de l’indice sous sa référence, elle mesure **17,7 mm** de pluie contre une médiane historique de **57,1 mm**, avec une température moyenne de **18,34 °C** contre **15,12 °C**. Les mois de juillet et d’août restent plus chauds et plus secs que leur médiane. [Courbes météo et végétation](resultats/meteo-vegetation-gatuzieres-2026.png) · [Fenêtres glissantes](resultats/meteo-gatuzieres-2026-30-jours.csv) · [Données quotidiennes Météo-France](https://www.data.gouv.fr/datasets/donnees-climatologiques-de-base-quotidiennes/)

| Mois | Pluie 2026 | Médiane 2018–2025 | Température 2026 | Médiane 2018–2025 |
| --- | ---: | ---: | ---: | ---: |
| Juillet | 2,4 mm | 40,35 mm | 22,77 °C | 19,43 °C |
| Août | 21,3 mm | 67,7 mm | 21,43 °C | 19,28 °C |
| Octobre | 167,2 mm | 101,3 mm | 10,86 °C | 11,05 °C |

Le manque de pluie et la chaleur coïncident avec la baisse estivale. Les observations disponibles laissent ouvertes les contributions de la sénescence, de la fauche et du pâturage. À la fin d’octobre, l’indice revient près de la médiane sur une seule acquisition valide pour cette période. [Tableau météo mensuel](resultats/meteo-gatuzieres-2026-mois.csv)

## Méthode et limites d’interprétation

La série MSAVI2 utilise les bandes rouge et proche infrarouge de Sentinel-2 L2A à 10 m. La classification SCL limite le calcul aux pixels classés végétation ou sol nu. Une date entre dans la comparaison si au moins la moitié des 245 mailles retenues fournit une valeur. Chaque période des 1er–10, 11–20 et 21–fin de mois a une médiane par année. La référence 2018–2025 donne le même poids à chaque année et demande quatre années disponibles. [Catalogue Sentinel-2 L2A](https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a) · [Méthode du pilote](../README.md)

Le MSAVI2 renseigne sur la végétation verte. Une estimation de la matière sèche ou des jours de pâturage sur cette emprise demanderait le contour réellement pâturé, des mesures de terrain et le calendrier de fauche ou de pâturage. Le 21 novembre 2026, le catalogue source de l’indice PPI renvoyait un produit de 2022 sur ce rectangle et zéro produit de mars à octobre pour 2025 comme pour 2026. La comparaison saisonnière repose sur Sentinel-2. [Catalogue source PPI](https://stac.openeo.vito.be/collections/copernicus_r_utm-wgs84_10_m_hrvpp-st_p_2017-now_v01)

## Reproduction

Depuis `poc/ressource-herbagere`, utiliser le Python du pilote et placer les deux dalles IGN dans `.cache/`.

```powershell
$base = 'https://data.geopf.fr/telechargement/download/LiDARHD-NUALID/NUALHD_1-0__LAZ_LAMB93_MO_2024-12-13'
New-Item -ItemType Directory -Force .cache | Out-Null
foreach ($dalle in '0740', '0741') {
    curl.exe --fail --location -A 'OpenDataVdA-POC/1.0' "$base/LHD_FXX_${dalle}_6346_PTS_LAMB93_IGN69.copc.laz" -o ".cache/LHD_FXX_${dalle}_6346.copc.laz"
    if ($LASTEXITCODE -ne 0) { throw "Téléchargement LiDAR interrompu pour la dalle $dalle." }
}
python src/etudier_rectangle.py
```

Le script reprend les séries déjà présentes dans `etude-zone/resultats/`. Utiliser `--recalculer` après modification du masque ou du contour. La reproduction sur une autre emprise demande d’identifier les dalles LiDAR correspondantes.

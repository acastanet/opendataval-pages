# Étude de la ressource herbagère — Prairie 5681459

Rapport complet autonome (images intégrées en base64) : [rapport.html](rapport.html)

## Synthèse de la situation

La **Prairie 5681459** couvre **23,58 ha** en projection Lambert-93 (`surf_parc = 23,59 ha` au RPG 2025), centrée à `44,201598° N, 3,518134° E` près du col de Perjuret. Le croisement avec le RPG 2025 confirme que **100,0 %** du périmètre correspond à la parcelle déclarée `5681459`, classée **SPH** (*surface pastorale à herbe prédominante et ressources fourragères ligneuses présentes*). Le masque LiDAR HD IGN retient **1 936 mailles Sentinel-2 de 10 m sur 2 360** (**82,0 %**, soit **19,36 ha** de grille herbacée ouverte). [Contour étudié](zone-etude.geojson) · [Croisement RPG](resultats/croisement-rpg-2025.csv) · [Rapport HTML autonome](rapport.html)

De mars à octobre 2026, l’indice optique **MSAVI2** dépasse la médiane historique 2018–2025 sur les **6 périodes comparables du printemps** (du 11 mars au 31 mai, jusqu’à **+0,081** début mai), puis passe **sous la médiane sur les 14 périodes comparables suivantes** (du 1er juin au 31 octobre), dont **13 périodes consécutives sous le premier quartile historique (`p25`)** du 1er juin au 20 octobre. L’écart le plus marqué atteint **−0,148** fin septembre (`09-21`, `0,14372` contre `0,29219`), avant une nette reprise fin octobre (`−0,026`) après les pluies d’automne. [Infographie bilan 2026](resultats/infographie-bilan-2026.png) · [Courbe et quartiles](resultats/reference-msavi2.png) · [Courbes météo et végétation](resultats/meteo-vegetation-gatuzieres-2026.png)

Ces observations décrivent la vigueur chlorophyllienne du couvert herbacé ouvert et son contexte hydro-thermique à Gatuzières (à 1,68 km). En revanche, l’estimation du stock d’herbe consommable en matière sèche et la part respective du déficit hydrique, de la chaleur, de la sénescence et des pratiques pastorales (pâturage ou fauche) restent des hypothèses à confronter aux relevés de terrain.

## Emprise et couvert au sol

Le croisement WFS `RPG.LATEST` (millésime 2025) identifie la parcelle `5681459` (`SPH`, `235 795,58 m²`), avec deux micro-contacts de bordure négligeables (`0,74 m²` sur `5681460` `PPH` et `0,05 m²` sur `5681461` `SPH`) et `4,20 m²` d’écart géométrique d’arrondi WFS. Toutes les mailles de 10 m dont le centre appartient au polygone ont leur centre dans le RPG. [Croisement RPG](resultats/croisement-rpg-2025.csv) · [Mailles par secteur](resultats/mailles-par-secteur.csv)

| Secteur selon le centre des mailles | Mailles de 10 m | Retenues | Végétation haute | Appui au sol insuffisant |
| --- | ---: | ---: | ---: | ---: |
| RPG | 2 360 | 1 936 | 419 | 5 |
| Hors RPG | 0 | 0 | 0 | 0 |
| Total | **2 360** | **1 936** | **419** | **5** |

L’extraction LiDAR HD IGN mobilise **22 144 551 points** issus des dalles `0741-6345` et `0741-6346` (mission `21LHD4MO`, acquisition du 1er au 11 juillet 2021, édition du 13 décembre 2024). Le filtre écarte 419 mailles (**17,8 %**) présentant plus de 15 % de sous-cellules de 1 m avec végétation à plus de 50 cm du sol (lisières et bouquets ligneux visibles au nord et au centre sur l’orthophoto, cohérents avec le code `SPH`) et 5 mailles (**0,2 %**) d’appui au sol insuffisant. [Carte sur orthophoto](resultats/carte-masque.png) · [Masque GeoTIFF](resultats/masque-lidar.tif) · [Métadonnées LiDAR](resultats/lidar-metadata.json)

## Évolution du couvert en 2026

La référence 2018–2025 couvre **22 des 24 périodes** décadaires (seules `03-01` avec 2 années et `04-21` avec 3 années n’atteignent pas le seuil de 4 années). En 2026, **43 des 71 dates** du catalogue couvrent au moins 50 % des 1 936 mailles retenues, réparties sur **21 périodes** (aucune date valide sur `03-01`, `05-11` et `10-01`). La plus longue séquence sans acquisition valide atteint **19 jours** (du 26 septembre au 14 octobre inclus). [Couverture annuelle](resultats/couverture-2018-2026.csv) · [Série quotidienne 2026](resultats/msavi2-2026-03-01-2026-10-31.csv) · [Tableau des écarts](resultats/reference-msavi2-2018-2025.csv)

- **Printemps (11 mars – 31 mai, 6 périodes comparables)** : MSAVI2 systématiquement au-dessus de la médiane 2018–2025, avec un pic d’écart à **+0,081** du 1er au 10 mai (`0,45589` contre `0,37536`).
- **Bascule de juin (`06-01` et `06-11`)** : passage léger sous la médiane début juin (`−0,023`), puis décrochage net sous `p25` dès la mi-juin (`−0,117` sur `06-11`, `−0,135` sur `06-21`).
- **Étiage estival et début d’automne (juillet – septembre)** : maintien continu sous `p25`, jusqu’à un plancher d’indice autour de `0,140–0,144` en septembre (**−0,147** sur `09-01`, **−0,128** sur `09-11`, **−0,148** sur `09-21`).
- **Reprise d’octobre (`10-11` et `10-21`)** : remontée de l’indice à `0,22791` mi-octobre (`−0,064`) puis `0,27712` le 28 octobre (`−0,026` par rapport à la médiane `0,30336`, de retour dans l’intervalle interquartile historique).

## Pluie et température à Gatuzières

La station Météo-France de Gatuzières (`48069001`, 965 m) est située à **1,68 km** à l’ouest-sud-ouest du centre de la prairie. Dès avril et mai 2026, les cumuls mensuels sont inférieurs aux médianes 2018–2025 (`52,1 mm` contre `79,35 mm` en avril ; `44,8 mm` contre `89,85 mm` en mai) avec des températures plus douces (`+3,81 °C` en avril). L’été accentue fortement ce déficit hydrique et cet excédent thermique avant des pluies abondantes en octobre. [Tableau météo mensuel](resultats/meteo-gatuzieres-2026-mois.csv) · [Fenêtres glissantes 30 jours](resultats/meteo-gatuzieres-2026-30-jours.csv)

| Mois 2026 | Pluie 2026 | Médiane 2018–2025 | Température 2026 | Médiane 2018–2025 |
| --- | ---: | ---: | ---: | ---: |
| Avril | 52,1 mm | 79,35 mm | 11,64 °C | 7,83 °C |
| Mai | 44,8 mm | 89,85 mm | 13,05 °C | 11,43 °C |
| Juin | 48,1 mm | 54,40 mm | 19,66 °C | 16,64 °C |
| Juillet | 2,4 mm | 40,35 mm | 22,77 °C | 19,43 °C |
| Août | 21,3 mm | 67,70 mm | 21,43 °C | 19,28 °C |
| Septembre | 49,8 mm | 57,95 mm | 18,32 °C | 14,70 °C |
| Octobre | 167,2 mm | 101,30 mm | 10,86 °C | 11,05 °C |

## Méthode et limites d’interprétation

- **Observations** : réflectances Sentinel-2 L2A à 10 m (`msavi2-earthsearch-boa-v2`, filtrées sur les classes `SCL` 4 végétation et 5 sol nu, seuil de 50 % des mailles retenues par date) et relevés quotidiens validés (`QRR = 1`, `QTM = 1`) à Gatuzières.
- **Estimations** : délimitation de l’ouverture herbacée par LiDAR HD 2021 (seuil de 50 cm sur plus de 15 % des sous-cellules de 1 m) et agrégation décadaire équipondérée sur 2018–2025 (minimum 4 années). Ce filtre peut conserver des affleurements minéraux ou ligneux bas (≤ 50 cm) et exclure des ressources ligneuses consommables présentes dans une parcelle `SPH`.
- **Hypothèses** : le dessèchement estival observé coïncide étroitement avec la sécheresse météorologique de juillet-août, mais l’effet propre du chargement pastoral ou d’une éventuelle fauche ne peut être isolé sans calendrier d’exploitation ni mesures de biomasse au sol.

## Démixage SWIR (Vert / Eau foliaire / Paillasson sec) et ModVege-Karst v2 × SIM2

- **Observations multi-bandes SWIR (2018–2026)** : l’extraction Sentinel-2 (`src/swir_biophysique.py`) complète `MSAVI2` par `NDRE` (Red-Edge `B8A`/`B05`), `NDMI` (eau foliaire `B8A`/`B11`) et `SATVI` (biomasse totale verte + paillasson sec `B04`/`B11`/`B12`), avec références décadaires 2018–2025 (`22/24` décades). En août–septembre 2026, `NDMI` chute autour de `−0,19` tandis que `SATVI` se maintient autour de `0,22` (paillasson sec sur pied). [Figure SWIR](resultats/swir-vert-eau-paillasson-2026.png) · [Référence NDMI](resultats/reference-ndmi-2018-2025.csv) · [Référence SATVI](resultats/reference-satvi-2018-2025.csv)
- **Modélisation `ModVege-Karst v2 × SIM2` et assimilation EnKF ($N = 50$)** : le modèle journalier à 2 compartiments (`GV` vert + `DV` sec sur pied, `src/modvege_karst.py`) forcé par `SIM2` (maille `6920-19130`) intègre un regain automnal explicite (`SWI > 0,4` après dormance). En aveugle sur 2026, le gain RMSE atteint **+69,2 %** (`0,0297` vs `0,0964`, `r = 0,961`) avec reprise fin octobre restituée (`0,262` prédit vs `0,277` observé). Avec assimilation EnKF évaluée *one-step-ahead*, le modèle bat la médiane historique en moyenne LOYO 2018–2025 (`0,0501` vs `0,0553`, **+9,3 %**) et sur 2026 (`0,0287`, **+70,2 %**). [Figure ModVege-Karst](resultats/modvege-karst-sim2-2026.png) · [Résumé JSON](resultats/modvege-karst-summary.json) · [Validation LOYO](resultats/modvege-karst-loyo-2018-2025.csv)

## Reproduction

Depuis `poc/ressource-herbagere` :

```powershell
python src/etudier_rectangle.py --zone etude-prairie-5681459/zone-etude.geojson --dossier etude-prairie-5681459
python src/swir_biophysique.py --dossier etude-prairie-5681459
python src/modvege_karst.py --dossier etude-prairie-5681459
```

Ajouter `--recalculer` pour régénérer intégralement les séries Sentinel-2 2018–2026.

# Akinésie / Bradykinésie — mouvements index–pouce

Module descriptif d'une tâche répétée index–pouce, sans score diagnostique automatique. Le délai d'initiation n'est pas mesuré : un signal de départ horodaté serait nécessaire. Le côté est déclaré par l'opérateur. En présence de plusieurs suivis, l'opérateur choisit explicitement la main.

## Acquisition

Même MediaPipe Hand Landmarker et mêmes 21 repères image/3D que Main. Le mode de suivi seul évite la recherche de gommette et le calcul spectral de tremblement. Vidéo lisible de 2 secondes au minimum ; suivi des 30 premières secondes maximum. Le passage de mesure est ensuite choisi parmi ces observations, sans nouvelle inférence.

## Signaux

Écartement : distance entre les extrémités du pouce (4) et de l'index (8). Si au moins 80 % des observations disposent des coordonnées 3D et d'une largeur de paume exploitable, cette distance utilise les coordonnées 3D du modèle. Sinon, l'ensemble de l'essai utilise la distance projetée en pixels. Les deux bases ne sont pas mélangées image par image. La référence est la médiane fixe des distances entre les bases index et auriculaire (5–17), sur le passage sélectionné. Les résultats sont relatifs à la largeur de paume, sans conversion en cm.

X/Y du bout de l'index sont exprimés en pixels par rapport au poignet (8–0). Z est la différence de profondeur estimée 8–0, normalisée par la référence 3D ; elle reste indisponible en mode projeté. Les 21 coordonnées brutes restent exportables. Les courbes sont interrompues aux lacunes de plus de 150 ms et aux données absentes. Le curseur rouge suit l'image vidéo affichée.

## Fermetures et cycles

Une médiane locale de trois observations est utilisée uniquement pour proposer les extrema. Le seuil de retournement est le maximum de 0,04 largeur de paume et quatre fois le percentile 75 des résidus au filtre. Les minima sont replacés sur les observations brutes voisines pour limiter la quantification temporelle introduite par le filtre. Les amplitudes et vitesses sont calculées sur les données brutes.

Les lacunes de plus de 150 ms séparent les portions et ne deviennent pas des pauses motrices. Une cadence médiane traitée inférieure à 12 images/s ne permet pas de proposition automatique. Si la médiane des intervalles candidats est inférieure à 160 ms, la version refuse la détection au lieu de sauter un mouvement sur deux et de produire un ralentissement artificiel. Ces critères sont heuristiques et n'excluent pas tous les artefacts d'aliasing.

Les minima sont des propositions de fermeture géométrique : la vidéo ne démontre pas à elle seule un contact physique entre les doigts. La détection et le calcul des résultats sont automatiques, sans édition ni validation manuelle des fermetures. La main suivie ayant le plus d'observations est sélectionnée par défaut ; le suivi et le passage peuvent être modifiés, puis recalculés.

Un cycle exploitable relie deux fermetures successives et contient une ouverture intermédiaire. Il requiert au moins quatre observations, au moins 160 ms, sans lacune prolongée et une excursion minimale de 0,01 largeur de paume. Les cycles partiels aux extrémités ne sont pas comptés. Le nombre de fermetures diffère donc du nombre d'intervalles complets.

## Mesures

- Cadence : nombre de cycles exploitables divisé par la somme de leurs durées, en Hz ; les intervalles prolongés conservés affectent cette moyenne.
- Amplitude : percentile 95 de l'écartement du cycle moins la moyenne des écartements aux deux fermetures, en pourcentage de largeur de paume.
- Vitesses moyennes : variation d'écartement entre fermeture et ouverture maximale, divisée par la durée de la phase correspondante ; % de largeur de paume/s.
- Variabilité : coefficient de variation des durées et amplitudes, à partir de trois cycles.
- Évolution fin/début : variation des médianes du dernier et du premier tiers, à partir de six cycles. Une valeur négative d'amplitude traduit une diminution descriptive, sans cotation clinique.
- Intervalles prolongés : cycles dépassant le maximum de 1,5 s et 2,5 fois la durée médiane des cycles. Ce sont des observations, pas un diagnostic de blocage ou d'akinésie.

## Vérification et limites

Tests numériques : cadences 1/2/4 Hz, amplitude décroissante, bruit, main immobile, pauses, lacunes, horodatages irréguliers, échelle, coordonnées 3D absentes, cadence trop rapide et sous-échantillonnage. Test navigateur avec le tutoriel Main existant : import/décodage, vraie inférence, quatre courbes, spectrogramme, 3D et CSV. Ce support n'est pas une vidéo de référence de tapotement ; aucune exactitude clinique de comptage n'est revendiquée sur cette base.

Validation ultérieure : vidéos réelles de tâche index–pouce, annotation indépendante des cycles et des pauses, référence d'amplitude/vitesse, répétabilité selon téléphone, angle, occlusion et cadence. Les contacts peuvent masquer les extrémités ; le modèle peut estimer des points erronés malgré une géométrie plausible. Profondeur et amplitudes restent dépendantes du modèle et de la perspective. Safari sur iPhone réel n'a pas été validé dans cet environnement.

## Spectrogramme

Distance pouce–index normalisée, grille temporelle régulière par interpolation linéaire contrôlée. Les valeurs absentes et les lacunes dépassant le minimum de 150 ms et 2,6 intervalles médians séparent les portions. Cadence retenue : inverse du percentile 90 des intervalles, plafonnée à 120 Hz. Fenêtres de Hann de 4 s avec retrait de tendance linéaire, recouvrement 50 %. Bande de 0,5 Hz au minimum de 6 Hz et 40 % de la cadence traitée. Résolution effective 0,25 Hz ; le remplissage de zéros ne l'améliore pas.

Pic retenu : rapport au fond médian ≥8, concentration à ±0,5 Hz ≥35 %, puissance du pic multipliée par la résolution >0,00001 largeur de paume² ; fréquence globale concordante à ±0,5 Hz sur au moins la moitié des fenêtres. Critères heuristiques, sans confiance statistique calibrée. Les harmoniques et les variations de cadence peuvent différer du comptage des cycles. Spectrogramme en dB relatifs au maximum de l'essai, échelle fixe −40 à 0 dB ; les zones sans fenêtre restent vierges. Export de la puissance linéaire par temps et fréquence.

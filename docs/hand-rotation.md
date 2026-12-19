# Orientation et reconstruction 3D de la main

Les 21 repères image et les 21 repères 3D estimés sont récupérés lors de la même inférence MediaPipe Hand Landmarker. Aucun nouveau modèle ni serveur n'est ajouté. La profondeur provient d'une estimation monoculaire : ce n'est pas une mesure de caméra de profondeur, ni une reconstruction métrique validée.

## Repères et vue 3D

Les 21 repères du squelette sont conservés et exportables. X transversal et Y longitudinal sont complétés par la normale Z. C, moyenne du poignet et des quatre bases des doigts, et M, moyenne des quatre bases, sont deux points calculés ; ils ne sont pas de nouvelles observations indépendantes. La vue 3D est centrée sur le poignet et normalisée. Elle permet une lecture temporelle, un déplacement de caméra et l'affichage des trajectoires des doigts. Aucune distance en cm ne doit être déduite de cette vue.

## Orientation rigide multi-repères

Le calcul utilise les cinq points de paume 0, 5, 9, 13 et 17. Les doigts articulés restent visibles mais ne servent pas à ajuster une paume rigide : leur flexion ne doit pas créer une rotation globale. La référence est une forme de paume représentative des distances inter-repères normalisées sur la séquence ; en cas d'égalité, l'observation temporelle centrale est privilégiée.

La rotation optimale entre référence et observation est ajustée par quaternion, avec retrait de la translation et d'une variation uniforme d'échelle. Le résidu quadratique relatif porte sur les repères ajustés. Un résidu <= 0,035 accepte les cinq points. Sinon les cinq ajustements laissant chacun un point de côté sont évalués ; le meilleur peut être retenu avec quatre points et un résidu <= 0,06. Variation d'échelle admissible : 0,65 à 1,55. Ces seuils sont des contrôles géométriques heuristiques, pas des probabilités de confiance clinique.

L'axe longitudinal est dirigé du poignet vers M. L'axe transversal provient des quatre bases, par contraste spatial centré, puis est orthogonalisé ; Z est leur produit vectoriel. Le logarithme de la rotation relative, projeté sur ces trois axes de référence, donne les composantes angulaires. Elles ne sont pas trois angles articulaires indépendants ni des angles d'Euler. Pour de grands mouvements simultanés, les composantes sont couplées. Sans repères d'avant-bras, la pronation–supination anatomique ne peut pas être isolée.

Les paumes dégénérées, projections presque sur la tranche, petits repères et ajustements incohérents sont exclus. Un changement inter-images supérieur à 60 degrés sur 150 ms ou moins est exclu. Les rotations relatives atteignant 170 degrés sont exclues de l'analyse angulaire pour éviter la discontinuité du logarithme près d'un demi-tour. Elles restent visibles dans la reconstruction brute. Aucun lissage temporel supplémentaire n'atténue le tremblement.

## Analyse fréquentielle et export

Les trois composantes 3D et les deux orientations projetées 2D réutilisent Welch et la gestion des lacunes existants : portions continues >= 4 secondes, total >= 6 secondes, bande limitée à 40 % de la cadence traitée. Au moins 75 % d'images exploitables et les critères spectraux existants sont requis. Une ou deux composantes simultanées sont possibles ; les axes partagent des repères et ne sont pas des validations indépendantes.

Amplitude angulaire équivalente à une sinusoïde : 2√2 fois la racine de l'intégrale de DSP dans ±max(0,5 Hz, résolution de Welch) autour du pic, en degrés crête à crête. Les amplitudes linéaires en cm restent séparées et nécessitent la calibration existante.

Le CSV angulaire conserve les séries, les fréquences, amplitudes, résidus d'ajustement, identifiants des quatre ou cinq points utilisés et temps de référence. La colonne historique angle_unwrapped_deg contient une orientation déroulée pour X/Y image, ou une projection du vecteur de rotation relative pour les trois composantes 3D ; angle_definition distingue ces cas. Les coordonnées 3D du modèle des 21 repères restent dans l'export temporel standard.

## Vérification

Tests numériques : rotations connues autour des trois axes, retrait d'un repère aberrant, déformation incohérente, translation, variation d'échelle, flexion des doigts, fréquences 3/5/8/12 Hz, deux composantes, bruit et lacunes. Tutoriel vidéo réel : extraction, vue interactive, graphiques et CSV, préservation de la fréquence et de l'amplitude linéaire. Sans référence instrumentale ni essai sur iPhone réel, ces tests ne valident pas la précision clinique des angles.

Source : https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker

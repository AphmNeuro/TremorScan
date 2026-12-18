# Orientation de la main

La détection existante fournit simultanément les 21 repères image et les 21 repères 3D estimés par MediaPipe. Aucune inférence supplémentaire n'est effectuée. Les coordonnées 3D sont celles du modèle, pas des mesures obtenues par une caméra de profondeur.

Axes rouges projetés : X, base auriculaire vers base index (17 → 5) ; Y, poignet vers base majeur (0 → 9). Les angles image tiennent compte de la largeur et de la hauteur réelles de la vidéo. Ils ne sont pas nécessairement orthogonaux en projection.

Rotation longitudinale : Y normalisé dans les coordonnées 3D du modèle ; X est la composante de 17 → 5 orthogonale à Y. Référence transversale : produit vectoriel de Y et de l'axe optique Z. L'angle signé est atan2 du produit de X avec les deux directions de cette base. Ce repère suit l'orientation de la paume relativement à la caméra. Sans repères de l'avant-bras, il ne permet pas d'isoler un angle articulaire de pronation–supination ni de séparer tous les couplages hors plan.

Géométries dégénérées, paume quasi sur la tranche, axe longitudinal quasi aligné sur l'objectif et normales des deux triangles de paume discordantes sont exclus. Les angles sont déroulés ; les sauts de plus de 60° entre observations séparées d'au plus 150 ms sont exclus. La géométrie à elle seule ne garantit pas la fiabilité des repères 3D.

Chaque signal angulaire réutilise la reconstruction temporelle et Welch existants : portions continues d'au moins quatre secondes, durée cumulée de six secondes, aucune interpolation de longue lacune, bande sélectionnée limitée à 40 % de la cadence traitée. Un pic angulaire exige les critères de périodicité existants, au moins 75 % d'images exploitables et l'absence de pic concurrent important. Les axes partagent des repères et ne constituent pas des observations anatomiques indépendantes. La détection reste exploratoire, sans probabilité de confiance calibrée.

Amplitude angulaire équivalente à une sinusoïde : 2√2 × racine de l'intégrale de la DSP dans ±max(0,5 Hz, résolution de Welch) autour du pic. Unité : degré crête à crête. Cette amplitude diffère de l'étendue totale brute du mouvement.

Tests : rotations rigides synthétiques à 3, 5, 8 et 12 Hz, amplitude connue, translation seule, orientation dans le plan, déroulement des angles et lacunes. Tutoriel vidéo réel : extraction des coordonnées 3D, affichage et CSV ; sans référence instrumentale d'angle, ce test ne valide pas la précision clinique. Comparaison synchronisée avec capteur inertiel ou suivi optique et vérification sur de vrais iPhone restent nécessaires.

Source : https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker

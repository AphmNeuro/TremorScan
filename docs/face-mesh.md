# Maillage facial complet

Le suivi conserve les 478 repères renvoyés par le modèle existant : 468 repères de surface et 10 d'iris. Aucun point n'est interpolé ou inventé. La même inférence et le même modèle local sont utilisés. L'ordre des repères anatomiques historiques, notamment les quatre ancres de stabilisation, est préservé ; tous les autres identifiants sont ensuite ajoutés une fois.

Les connexions proviennent des constantes officielles de MediaPipe Tasks Vision 0.10.21 : tessellation et contours des iris. Les arêtes communes aux triangles sont dessinées une seule fois. L'épaisseur des traits et la taille des marqueurs sont adaptées au maillage dense.

Les 478 coordonnées sont disponibles dans l'export temporel standard, y compris Z normalisé (profondeur relative estimée, sans unité métrique). La carte de mobilité et son CSV calculent les déplacements des 478 repères après la stabilisation existante. Les repères d'iris peuvent refléter des mouvements oculaires ; ils ne sont pas assimilés à des contractions faciales.

Les groupes anatomiques servant à l'estimation des fréquences et les repères de comptage des clignements restent identiques. Les points supplémentaires ne deviennent pas des votes indépendants. Sur la carte fréquentielle, un point hors de ces groupes reste gris : sa mobilité n'est pas une preuve de périodicité. Un maillage plus dense ne garantit pas une précision clinique supérieure.

Vérifications : unicité et étendue des 478 identifiants, préservation des ancres et groupes, absence de fabrication en cas de repère manquant ; tutoriel réel avec 478 points, cartes de mobilité et de fréquence, clignements, exports et affichage mobile. Safari sur iPhone réel et précision clinique non validés. Le transport des coordonnées, les exports et la carte de mobilité demandent davantage de mémoire et de calcul, malgré l'absence de nouvelle inférence.

Source : https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker

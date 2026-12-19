# Relecture 3D du visage

La vue utilise les 478 repères déjà acquis. X et Y sont convertis en pixels avec la largeur et la hauteur vidéo respectivement. Z est une profondeur relative du modèle, à l'échelle de la largeur vidéo ; ce ne sont ni des mètres ni des centimètres.

La moyenne des quatre ancres 33, 263, 168 et 6 est soustraite pour centrer chaque image. La translation globale du visage n'est donc pas représentée. Les rotations et déformations de la géométrie acquise restent visibles. Le cadrage utilise une échelle fixe, déterminée sur la séquence, sans normaliser séparément chaque mouvement local.

Les connexions et les 478 points sont affichés par projection orthographique avec caméra virtuelle manipulable. Cette manipulation n'ajoute pas d'information anatomique ni de points à l'arrière de la tête. Une profondeur absente reste manquante ; aucune interpolation de coordonnées n'est ajoutée.

La lecture utilise les horodatages acquis, avec vitesses 1×, 0,5× et 0,25×, pause, sélection et pas image par image. Lors d'un intervalle sans nouvelle observation, la dernière image acquise est conservée à l'écran. Son horodatage reste affiché. Les callbacks de lecture sont arrêtés lors d'une nouvelle analyse ou lorsque la page est masquée.

L'option de couleur reprend la mobilité 2D résumée sur l'ensemble de la séquence. Elle n'est ni instantanée ni une amplitude 3D. Aucune nouvelle inférence, transmission ou conservation entre sessions n'est ajoutée.

Tests : mise à l'échelle de Z, retrait de la translation, données manquantes, horodatages irréguliers ; tutoriel réel avec rotation de la vue, lecture, ralenti, sélection, pas par image et couleurs. Les tests navigateur sont réalisés sur ordinateur avec affichage mobile simulé. La précision clinique de la géométrie 3D et Safari sur iPhone réel restent à valider.

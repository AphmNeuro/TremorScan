# Clignements et carte fréquentielle

Comptage exploratoire, sans annotation de référence ni validation clinique. Acquisition frontale, caméra fixe, yeux dégagés.

Chaque œil utilise les coins 33/133 et 263/362 et deux distances verticales des paupières, corrigées du rapport largeur/hauteur vidéo. Écart entre coins inférieur à 8 pixels : donnée manquante. Référence d'ouverture propre à chaque œil : percentile 80 des ouvertures observées. Hystérésis : fermeture sous 55 % de cette référence, réouverture au-dessus de 80 %. Une ouverture observée doit précéder chaque événement. Fermeture complète de 60 à 800 ms suivie de réouverture ; les événements incomplets ne sont pas comptés. Toute lacune supérieure à 120 ms réinitialise la détection. Des yeux constamment peu ouverts et les occlusions restent une limite de cette calibration sans supervision.

Clignement bilatéral : fermeture valide de chaque œil avec chevauchement temporel, appariement un à un. Les fermetures unilatérales sont rapportées séparément. Le taux bilatéral par minute utilise exclusivement l'intersection des intervalles suivis des deux yeux ; un minimum de six secondes est requis. Ce taux est un comptage temporel, distinct de la fréquence spectrale en Hz et n'exige pas de clignements périodiques.

Carte fréquentielle : réutilisation des fréquences acceptées par le moteur existant et de leurs repères contributeurs. Le mouvement global de tête est exclu. Une zone requiert au moins deux repères contributeurs de cette zone ; ces repères ne constituent pas deux validations indépendantes. La médiane des fréquences retenues est affichée uniquement si elles concordent toutes à 0,4 Hz près. Deux composantes contradictoires donnent une zone grise, sans moyenne artificielle. Les points communs à des zones contradictoires sont gris. Les résultats restent distincts de la carte de mobilité.

CSV : compte, taux, durée valide, référence d'ouverture, seuils et bornes temporelles des événements par œil, fréquence par zone et indicateur tutoriel. À valider ensuite avec annotation vidéo image par image, sensibilité, précision, erreur de comptage et répétabilité selon cadence, téléphone, position de tête et occlusions.


Les annotations des paupières affichent les pics spectraux acceptés par l’analyse régionale, y compris deux composantes sans les moyenner. Une fréquence attribuée directement à une région de paupière reste affichable même si la liste des points contributeurs est absente ; un signal partagé exige des contributeurs locaux. Le taux moyen de fermeture est aussi exprimé en Hz par conversion du nombre par minute / 60, avec le libellé « taux moyen ». Il ne démontre pas une périodicité. Dans le CSV, mean_event_rate_hz est séparé de frequency_hz (pic spectral).

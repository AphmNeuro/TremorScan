# TremorScan

Application : https://aphmneuro.github.io/TremorScan/

Dépôt : https://github.com/AphmNeuro/TremorScan

Prototype expérimental de mesure de périodicité vidéo, 100 % navigateur. Aucun diagnostic, serveur applicatif, compte ou télémétrie. Projet indépendant des sites PSP / Huntington voisins.

## Lancer — Node.js 20 ou plus

Depuis ce dossier :

```sh
node scripts/setup.mjs
node scripts/serve.mjs
```

Ouvrir **http://127.0.0.1:4180/**. Aucune dépendance npm obligatoire. `setup` télécharge une seule fois MediaPipe 0.10.21, son WASM et le modèle float16 v1 depuis jsDelivr et Google dans `vendor/`. Ensuite toutes les ressources sont servies localement. Le navigateur ne transmet aucun fichier vidéo. `npm run setup`, `npm run dev`, `npm test` et `npm run build` sont des alias facultatifs.

## Tests et construction

```sh
node --test tests/*.test.mjs
node scripts/build.mjs
```

Le dossier **dist/** contient le site statique complet, chemins relatifs compatibles avec un sous-dossier GitHub Pages. Pas de Vite ni de compilation TypeScript.

Résultats réellement obtenus et essais non exécutés : [docs/resultats-tests.md](docs/resultats-tests.md).

### Résultats simples (v0.3)

Une ou deux fréquences, un spectre, et les principaux indicateurs de suivi.
Deux composantes exigent un consensus anatomique et une présence simultanée ;
une harmonique possible est signalée. La vue approfondie a été retirée.
La vitesse s’adapte au matériel ; plus de 2 % de pertes observées déclenche une
reprise à 0,25×. Le gain dépend du navigateur, du téléphone et de la cadence vidéo.
Le recalcul réutilise les coordonnées. Méthode et limites : `docs/methodologie.html`.

Après génération de la vidéo de référence par le test E2E,
`node tests/spectral-ui.mjs` vérifie l’écran simplifié et les recalculs
(Playwright/Edge). `node tests/dual-pacing.test.mjs` teste les deux fréquences et
la régulation de vitesse. Le nom historique spectral-ui est conservé.

### Test vidéo navigateur (facultatif)

```sh
node scripts/setup.mjs --reference
```

Puis ouvrir **http://127.0.0.1:4180/tests/browser.html**. L’image publique de référence MediaPipe est animée et encodée dans le navigateur pour tester la chaîne vidéo. Les tests ne quittent pas le poste. Le parcours automatisé peut être exécuté avec Playwright :

```sh
npm install --no-save playwright
npx playwright install chromium
node tests/e2e.mjs
```

Garder le serveur local actif dans un autre terminal. Sur Windows, `BROWSER_CHANNEL=msedge` (variable d’environnement) permet d’utiliser Edge installé. `PLAYWRIGHT_MODULE_PATH` peut désigner un `index.mjs` Playwright existant. Captures et résultats sont écrits dans `tests/artifacts/` (ignoré par Git). Ne pas confondre ces tests avec une validation clinique ou Safari iPhone.

## Déploiement GitHub Pages

1. Créer un **nouveau dépôt** (par exemple `TremorScan`) ; placer **le contenu de ce dossier** à sa racine, y compris `.github/workflows/pages.yml`. Ne pas envoyer le dossier parent contenant les autres sites.
2. Envoyer sur la branche `main`.
3. Dans **Settings → Pages → Build and deployment → Source**, choisir **GitHub Actions**.
4. Lancer **Actions → Publish TremorScan → Run workflow**, ou pousser un commit. Le workflow télécharge les ressources, exécute les tests, construit et publie `dist/`.
5. Ouvrir l’URL de déploiement indiquée par GitHub. Le dépôt AphmNeuro/TremorScan utilise ce workflow pour sa publication.

Alternative sans Actions : publier le contenu de `dist/` à la racine d’une branche puis choisir cette branche et `/ (root)` dans Pages. Ne pas publier `tests/` ni de vidéos de patients.

## Structure

- `src/app.js`, `charts.js`, `export.js` : interface, graphiques et CSV.
- `src/video.js` : import, lecture, horodatages, limites et annulation.
- `src/worker-bootstrap.js`, `worker.js` : worker classique / MediaPipe / analyse.
- `src/tracking.js` : association des mains, extraction XY absolue et relative.
- `src/spectrum.js`, `analysis.js` : FFT, Welch, interpolation et consensus.
- `docs/methodologie.html`, `docs/validation.md` : méthode et limites.
- `tests/` : tests numériques, suivi, exports et intégration navigateur.

## Limites

30 premières secondes, 600 Mo au maximum ; lecture ralentie à 0,25×. Cadence effective réduite sur matériel lent. MP4/MOV/HEVC selon le décodeur du navigateur ; aucun transcodage embarqué. `requestVideoFrameCallback`, Worker, WebAssembly et `createImageBitmap` requis. Vidéos au ralenti/éditées déconseillées : fréquence exprimée dans leur temps de présentation. Caméra non compensée, aliasing possible, mouvements hors plan / petites amplitudes non validés. Le modèle anatomique n’a pas été conçu comme instrument de métrologie. Une estimation incertaine reste un résultat attendu. Voir la méthode pour les seuils exacts, non calibrés cliniquement.

## Ressources tierces

MediaPipe Tasks Vision : Apache-2.0 (Google), https://www.npmjs.com/package/@mediapipe/tasks-vision . Modèle officiel : https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker . Image optionnelle issue du notebook d’exemple Google : https://github.com/google-ai-edge/mediapipe-samples/blob/main/examples/hand_landmarker/python/hand_landmarker.ipynb . L’image de test n’est pas intégrée au build de production. Les ressources versionnées téléchargées restent inchangées ; consulter leurs conditions avant redistribution dans un autre contexte.


## Posture (prototype)

`posture.html` : photo ou image de video arretee, squelette MediaPipe Pose Full
(33 reperes), points de mesure deplacables, validation anatomique et export CSV.
Le modele ne localise ni C7 ni L5 ni le sommet thoracique : les propositions
hanches/epaules sont seulement une aide au placement. Le sommet thoracique doit
etre replace avant calcul. Pisa demande une verticale reelle dans l'image.
Angle haute : angle externe L5-sommet-C7 ; basse : malleole-L5-C7 (angle total) ;
Pisa : L5-C7 contre verticale marquee. Seuils 45/30/10 degres, sans diagnostic.
References : https://pubmed.ncbi.nlm.nih.gov/29907329/ et
https://pmc.ncbi.nlm.nih.gov/articles/PMC7293065/ .
Tests : 70 tests numeriques passent ; tests UI locaux Edge 390/1280 px,
import photo, reperes, angles synthetiques et detection sur photo publique.
Reference : Vlad Kozh, A man doing Isometric walking, CC0 1.0,
https://commons.wikimedia.org/wiki/File:A_man_doing_Isometric_walking.jpg .
Photo conservee uniquement dans tests/artifacts, non publiee dans dist.
Detection sur cette photo non clinique ne valide pas la precision anatomique.
Video reelle et Safari iPhone non testes pour ce module. Aucun envoi de media.
Le workflow ajoute les liens Main/Visage/Posture sur les deux versions.


## GaitScan V1

Page `gait.html`, calculs independants dans `src/gait-math.js`, traitement
video dans `src/gait-session.js` (reutilise import et nettoyage VideoSession),
inference Pose Full dans un worker local, UI et exports CSV separes.
Navigation ajoutee par le workflow existant ; aucun media de test dans dist.
Methode et limites : `docs/gait-method.html`.
Tests numeriques : `node --test tests/gait.test.mjs`.
Tests navigateur Edge : `tests/gait-ui.mjs` et `tests/gait-negative-ui.mjs`.
Reference : animation de marche Muybridge (domaine public) reencodee en WebM
pour verifier le pipeline, pas pour valider des parametres physiologiques.
Tests obtenus localement : extraction de pose sur video, correction des
contacts, recalcul de cadence, 8 m / 4 s = 2 m/s, export ON/OFF, affichage
390/1280 px, annulation et fichier invalide / video sans personne.
Pas de validation Safari iPhone reel ni de validation clinique des mesures.
Le CSV indique les parametres, la vue, les intervalles pose/vitesse et la
calibration ; les longueurs metriques restent vides sans plan du sol calibre.


### GaitScan V1.1 — revue synchronisee et tutoriel

Le lecteur et la frise sont regroupes dans une fenetre de verification.
Les passages A/B se marquent en touchant la video au ralenti. La calibration
au sol est retiree de l'interface : seule une longueur moyenne globale est
estimee par distance / nombre de contacts dans ]A,B], avec biais de bord
signale. Pas de longueur individuelle droite/gauche ni de largeur de pas.
Le tutoriel actuel utilise assets/gait-tutorial-profile.mp4 : vidéo réelle de profil d’Omar Zahid (Pexels 6764581), sous licence Pexels. Extrait 4–11 s, recadrage fixe, sans son, vitesse conservée ; bras et jambes visibles, marche vers la gauche. Distance inconnue, laissée vide. La personne n’est pas présentée comme patient. Le CSV identifie le mode tutoriel. Source et licence : docs/gait-method.html.

### GaitScan : parcours guidé en cinq étapes

Choisir la vidéo → choisir le passage → analyser et vérifier les événements → distance facultative et passages A/B → résultats / CSV. Le tutoriel utilise le même parcours et ne démarre plus automatiquement l’inférence. Son début et sa fin sont modifiables avant analyse. Les retours conservent les corrections ; une modification du segment ou de la vue nécessite une nouvelle inférence, tandis que distance et événements se recalculent sur les coordonnées existantes. Test navigateur : `node tests/gait-flow-ui.mjs` (depuis le dossier parent dans cet environnement).

### Recadrage de marche avec Pose Full

Recadrage automatique autour du corps, récupération par fenêtres chevauchantes et audit périodique de l’image entière. Les coordonnées sont restaurées dans la vidéo originale. Squelette : affichage des 33 repères disponibles, sans modification des repères de calcul de marche. Parcours usuel : 5 m mesurés, caméra fixe de profil. Tests : `tests/gait-crop.test.mjs` (transformations et provenance), `tests/gait-crop-ui.mjs` (vidéo réelle, récupération du suivi initial et export). Le recadrage n’est pas une calibration métrique et les membres masqués restent une limite.

### Moyennes globales et lecture des résultats

La cadence et la longueur moyenne estimée ne requièrent plus une alternance droite/gauche parfaite. Elles utilisent les contacts repérés, ou les décollements si moins de deux contacts sont disponibles, avec regroupement des événements quasi simultanés (120 ms). Aucun pas manquant n’est ajouté. Le nombre et le type des événements sont indiqués à l’écran et dans le CSV ; les mesures de phase gardent leurs critères. Les résultats incluent des définitions accessibles. Tests ciblés : `tests/gait.test.mjs` et `tests/gait-counts-ui.mjs`.


### Posture dynamique

`dynamic.html` : condition → vidéo frontale fixe → passage → vérification du squelette → résultats et CSV. Un seul essai, sans comparaison ni historique. Réutilise Pose Full, le recadrage et le décodage de GaitScan. Déplacements bassin/épaules/tête et membres, angles projetés 2D, étendue P95−P5 et RMS, fréquence seulement si périodique. Pixels et pourcentage de largeur médiane d’épaules, sans mesure en cm. Méthode et limites : `docs/dynamic-method.html`.

Depuis ce dossier : `npm test`, `npm run build`, `npm run dev`. Test navigateur spécifique dans cet environnement : `node tests/dynamic-ui.mjs` avec le serveur sur 4186, ou `DYNAMIC_URL` pour une autre URL. Tests numériques sur signaux connus ; vidéo réelle de profil utilisée uniquement pour le parcours technique, pas pour valider la précision posturale frontale. Safari iPhone réel et validation instrumentale restent à effectuer. Le workflow Pages existant publie le module et la navigation des cinq modules après un push sur main.


### Parcours et restitution — décembre 2026

Main : étalon facultatif → vidéo → analyse → résultat. Diamètre de gommette configurable, amplitude exportée en cm crête à crête. Les fenêtres de Welch de portions continues distinctes sont regroupées sans interpolation des longues lacunes ; les deux groupes fortement concordants donnent seulement une estimation explicitement à confirmer. Posture : choix → photo → repères nommés et schéma → confirmation → résultat. Pose Heavy récupère les détections manquées avec les fenêtres de GaitScan ; les repères invisibles restent manquants. C7/L5 et sommet thoracique restent à vérifier cliniquement. Visage : un masque par fréquence et contributeurs propres à chaque fréquence, appliqués au montage de la version dédiée par `add-mode-nav.mjs`. GaitScan : comptage, cadence et longueur moyenne disponibles à l’écran pendant la vérification des événements.

Tests numériques : `node --test tests/*.test.mjs`. Tests des parcours Main/Posture/Visage : `node tests/audit-ui.mjs` depuis ce dossier, serveur sur 4186, version assemblée dans `dist/` (ou variable `AUDIT_URL`). Les fixtures locales réutilisent des photos et vidéos de référence animées et ne constituent pas une validation clinique. Le test visage requiert la version parallèle assemblée comme dans le workflow Pages. Pas de nouvelle validation sur appareil iPhone réel.


### Tutoriels par module

Main, Visage, Posture et Posture dynamique disposent de consignes de tutoriel. Le chargement d’un exemple réutilise le parcours du module et identifie les exports comme données de tutoriel. Le tutoriel Main utilise `assets/tutorial-main.mp4`, vidéo fournie par l’équipe, avec diamètre de gommette confirmé à 1 cm. Le tutoriel Visage utilise `assets/tutorial-visage.mp4`, fourni par l’équipe. Les entrées Posture et Posture dynamique de `assets/tutorials.json` restent désactivées (`path: null`) jusqu’à réception et vérification des supports. Pour activer un exemple, déposer le fichier dans `assets/` et renseigner son nom simple dans `path`, son type MIME, sa provenance et, pour Main, le diamètre de gommette si connu. Aucun téléchargement vidéo n’est effectué avant clic. GaitScan conserve son tutoriel existant.


Tutoriel Main : source MOV de 8,83 s transcodée en MP4 H.264 SDR (HLG/BT.2020 vers BT.709), orientation conservée, 30 images/s et vitesse d’origine conservées, largeur 720 pixels. Son et métadonnées source retirés. L’exemple n’est pas une référence instrumentale. Vérification navigateur : `node tests/tutorial-main-ui.mjs` (variable `MAIN_TUTORIAL_URL` pour le site publié).


### Carte de mobilité du visage

La carte complète les masques de fréquence et reste calculable sur un mouvement non périodique. Elle réutilise la stabilisation faciale existante. Intensité par repère : RMS 2D pondérée par les horodatages, dérive linéaire robuste retirée (Theil–Sen, 64 observations distribuées au maximum), résidus plafonnés au percentile 95. Unité : pixels et pourcentage de distance entre les coins externes des yeux. L’échelle de couleurs est propre à l’enregistrement ; ce n’est ni une mesure en cm, ni un score de sévérité. Export CSV spécifique incluant couverture, durée, paramètres et mode tutoriel. Méthode : `docs/face-motion.html`.

Le tutoriel Visage conserve les images et la cadence de la vidéo de 11 s fournie, sans piste audio ni métadonnées source. Tests : `tests/face-motion.test.mjs` et `node tests/face-heatmap-ui.mjs` (variable `FACE_TUTORIAL_URL` pour le site publié). Les repères les plus mobiles se situent dans le bas du visage sur cette séquence, sans présélection de région. Cette concordance visuelle n’est pas une validation instrumentale ou diagnostique.


### Orientation de la main et clignements

Le module Main réutilise les repères 3D de la détection pour estimer les oscillations angulaires : axes rouges X/Y, rotation longitudinale relative à la caméra, une ou deux composantes lorsqu’étayées, amplitude angulaire équivalente et CSV dédié. L’amplitude linéaire et ses exigences de calibration restent distinctes. Méthode et limites : `docs/hand-rotation.md`.

Le module Visage ajoute un comptage temporel des fermetures de chaque œil et des clignements bilatéraux par minute, avec dénominateur de suivi commun ; les coins internes des yeux 133/362 sont conservés. Une seconde carte affiche les fréquences régionales concordantes sans les confondre avec l’intensité du mouvement. CSV spécifique. Méthode : `docs/face-blinks.md`. Tests numériques : `tests/hand-rotation.test.mjs`, `tests/face-blinks.test.mjs` ; intégration sur tutoriels réels : `tests/hand-rotation-ui.mjs`, `tests/face-clinical-ui.mjs`. Ces essais ne constituent pas une validation instrumentale, clinique ou sur iPhone réel.


### Vue 3D de la main

Les mêmes 21 repères sont exploités, sans ajouter de faux points anatomiques. La vue interactive affiche X/Y/Z et deux centres dérivés C/M, avec lecture temporelle et trajectoires. L’orientation rigide est ajustée aux cinq repères de paume par quaternion, avec rejet possible d’un point aberrant. Les trois composantes angulaires restent des estimations relatives au modèle monoculaire, pas des angles articulaires validés. Tests spécifiques : `tests/hand-pose3d.test.mjs` et tutoriel réel `tests/hand-rotation-ui.mjs`.


### Visage : 478 repères

Le maillage complet du modèle est conservé et affiché : 468 points de surface et 10 d’iris, sans nouvelle inférence. Les 478 points sont exportés et inclus dans la carte de mobilité. Les ancres, le comptage des clignements et les groupes anatomiques d’analyse fréquentielle sont préservés. Méthode et limites : `docs/face-mesh.md`.


### Relecture 3D du visage et présentation scientifique

La vue des 478 repères permet rotation du maillage, lecture/pause, ralentissement 0,25×/0,5×, sélection et pas image par image. Les coordonnées existantes sont réutilisées sans nouvelle inférence. Les couleurs de mobilité sont celles du bilan 2D. Les yeux affichent séparément les pics spectraux retenus et le taux moyen de fermeture en Hz. Le thème sombre est partagé par les cinq modules, avec figures sur fond clair pour préserver leurs annotations ; les paragraphes redondants sont réduits. Tests : tests/face-view3d.test.mjs, tests/face-view3d-ui.mjs et tests/theme-ui.mjs.


### Akinésie / Bradykinésie — index–pouce

Nouveau module `tapping.html` : acquisition → suivi des 21 repères → résultats automatiques, sans validation des fermetures. Réutilise VideoSession en suivi seul, sans calcul de tremblement ni recherche de gommette. Courbes d’écartement, X/Y du bout de l’index par rapport au poignet et profondeur relative estimée ; curseur vidéo et relecture 3D. Cadence, amplitude relative, vitesses moyennes, variabilité et évolution fin/début ; aucun score clinique ni délai d’initiation sans signal de départ. Spectrogramme de la distance pouce–index et pic spectral, distinct de la cadence des cycles ; axes Y décimaux. Exports des résultats/cycles, signaux, spectrogramme et 21 points. Méthode : `docs/tapping.md`. Tests : `tests/tapping.test.mjs` et `tests/tapping-ui.mjs`. La vidéo réelle existante vérifie le pipeline de suivi ; elle ne valide pas les cycles d’une vraie tâche de tapotement.

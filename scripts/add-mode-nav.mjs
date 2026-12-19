import {readFile,writeFile,readdir} from 'node:fs/promises';
import {denseFaceSource} from './face-mesh.mjs';
export async function addNav(path){
 let html=clinicalCopy(await readFile(path,'utf8'));
 const face=path.replaceAll('\\','/').includes('/visage/'),base=face?'../':'./';
 if(face){
   html=html.replace('</head>','<link rel="stylesheet" href="../viewer3d.css?v=1"></head>');
   html=html.replace('</section>','</section>'+'<section class="panel" id="face-tutorial" aria-labelledby="face-tutorial-title"><h2 id="face-tutorial-title">Tutoriel sur une vidéo du visage</h2><p>Vidéo de démonstration de 11 secondes. Le tutoriel permet de vérifier le suivi, d’examiner la carte de mobilité du visage et de lire les fréquences éventuellement retenues. Les mouvements de tête doivent aussi être pris en compte.</p><button id="face-tutorial-start" class="primary" hidden>Démarrer le tutoriel</button><details><summary>Que faire dans le tutoriel ?</summary><ol><li>Filmer un seul visage entier de face, avec un éclairage uniforme et une caméra fixe.</li><li>Utiliser un enregistrement de 10 à 20 secondes. Un mouvement régulier est nécessaire pour estimer une fréquence ; un mouvement isolé ou irrégulier peut ne donner aucune fréquence.</li><li>Importer la vidéo puis lancer l’analyse. Vérifier les repères superposés au visage.</li><li>Examiner la carte de mobilité : bleu faible, jaune intermédiaire, rouge élevé. Lire ensuite chaque fréquence avec son masque de points contributeurs.</li><li>Distinguer le mouvement global, les signaux locaux et les signaux partagés entre plusieurs régions. Exporter le CSV.</li></ol><p>Les clignements volontaires peuvent servir à apprendre le parcours ; une fréquence calculée ne caractérise pas à elle seule une maladie.</p></details></section>');
   // Remove the controls, rather than relying on CSS or a second initializer.
   html=html.replace(/<div class="mode-choice"[^>]*>[\s\S]*?<\/div>/,'');
   html=html.replace(/<script[^>]*src="[^\"]*face-route.js[^\"]*"[^>]*><\/script>/,'');
   const source=path.replace(/index\.html$/,'src/app.js');
   let app=await readFile(source,'utf8');
   const start=app.indexOf("for(const mode of ['hand','face'])");
   const end=app.indexOf('function resetResults',start);
   if(start<0||end<0)throw Error('Face initialization changed: review dedicated face build.');
   const init=`session.setMode('face');
 $('low').min='0.5';$('low').value='0.5';$('high').value='15';
 $('start-title').textContent='Commençons par un visage.';
 $('capture-hint').textContent='Filmez un seul visage de face pendant 10 à 20 secondes, sans parler.';
 $('lighting-title').textContent='Éclairez le visage';
 $('lighting-hint').textContent='Un seul visage de face, sans zone masquée.';
 $('tracking-hint').textContent='478 repères du visage sont suivis : maillage complet, paupières, lèvres et iris. Analyse régionale entre 0,5 et 15 Hz.';
 `;
   app=app.slice(0,start)+init+app.slice(end);
   app=app.replace(/"mode-hand",\s*"mode-face",/,'');
   // Improve the existing dedicated face release at assembly, without copying its engine.
   const maskStart=app.indexOf("    if(session.mode==='face'){",app.indexOf('hero.append(title'));
   const maskEnd=app.indexOf('    if (frequencies.length === 2)',maskStart);
   if(maskStart<0||maskEnd<0)throw Error('Face result layout changed: review masks.');
   app="import {appendFrequencyMasks} from '../../src/face-frequency-mask.js?v=eyehz1';\n"+app.slice(0,maskStart)+"    if(session.mode==='face')appendFrequencyMasks(card,data.tracks.find(t=>t.id===r.id),r,data.meta.width,data.meta.height,faceMask,!container.querySelector('.frequency-mask-group'));\n"+app.slice(maskEnd);
   const analysisPath=path.replace(/index\.html$/,'src/analysis.js');
   let analysis=await readFile(analysisPath,'utf8');
   const marker='        contributingPointIds:[...new Set(supporting.flatMap(c=>c.pointIds))],';
   if(!analysis.includes(marker))throw Error('Face contributors changed: review per-frequency localization.');
   analysis=analysis.replace(marker,marker+`\n        frequencyContributors:frequencies.map(f=>({frequency:f,pointIds:[...new Set(selected.filter(c=>c.result&&(c.result.pair?c.result.pair.some(p=>Math.abs(p.frequency-f)<.5):c.result.periodic&&Math.abs(c.result.peak.frequency-f)<.5)).flatMap(c=>c.pointIds))]})),`);
   const sharedMarker="representative:{...best.representative,measurement:";
   analysis=analysis.replace(sharedMarker,`frequencyContributors:frequencies.map(f=>({frequency:f,pointIds:[...new Set(members.flatMap(r=>(r.frequencyContributors||[]).filter(c=>Math.abs(c.frequency-f)<.3).flatMap(c=>c.pointIds)))]})),\n        `+sharedMarker);
   await writeFile(analysisPath,analysis);
   const src=path.replace(/index\.html$/,'src/');
   const faceSource=await readFile(src+'face.js','utf8');
   const {FaceLandmarker}=await import('../vendor/vision_bundle.mjs');
   await writeFile(src+'face.js',denseFaceSource(faceSource,[...FaceLandmarker.FACE_LANDMARKS_TESSELATION,...FaceLandmarker.FACE_LANDMARKS_LEFT_IRIS,...FaceLandmarker.FACE_LANDMARKS_RIGHT_IRIS]));
   const faceCharts=await readFile(src+'charts.js','utf8');
   await writeFile(src+'charts.js',faceCharts.replace('c.lineWidth = Math.max(2, canvas.width / 320);',"c.lineWidth = mode==='face'?Math.max(.45,canvas.width/1100):Math.max(2,canvas.width/320);\n    c.globalAlpha=mode==='face'?.45:1;").replace('    for (const q of p) {',"    c.globalAlpha=1;\n    for (const q of p) {").replace('canvas.width / 160,',"mode==='face'?Math.max(.7,canvas.width/650):canvas.width/160,"));
   const faceVideo=(await readFile(src+'video.js','utf8')).replaceAll('./worker-bootstrap.js','./face-bootstrap.js?v=face3deye1');
   const faceBootstrap=(await readFile(src+'worker-bootstrap.js','utf8')).replace('./worker.js','./face-worker.js?v=face3deye1');
   const faceWorker=(await readFile(src+'worker.js','utf8')).replace('./analysis.js','./analysis.js?v=face3deye1');
   await writeFile(src+'face-video.js',faceVideo);await writeFile(src+'face-bootstrap.js',faceBootstrap);await writeFile(src+'face-worker.js',faceWorker);
   app=app.replace('./video.js','./face-video.js?v=face3deye1').replace('./charts.js','./charts.js?v=face3deye1');
   app="import {appendFace3DViews} from '../../src/face-view3d.js?v=1';\nimport {appendFaceHeatmaps} from '../../src/face-heatmap.js?v=face3deye1';\nimport {appendFaceClinical} from '../../src/face-clinical.js?v=face3deye1';\nimport {FACE_IDS,FACE_CONNECTIONS,stabilizedFrames,REGIONS} from './face.js';\n"+app;
   app=app.replace('card.append(hero, node("p", r.reason, "fine"));','card.append(hero);if(!frequencies.length)card.append(node("p",r.reason,"fine"));').replace('"Fréquences présentes dans le mouvement"','"Spectre de puissance · "+(r.label||"Mouvement")').replace('"Touchez le graphique pour lire une valeur."','""').replace('"Voir le mouvement au cours du temps"','"Signal temporel · "+(r.representative?.measurement||r.label||"Déplacement")').replace('(r.representative.measurement || "Déplacement du point représentatif")+", en pixels."','""');
   const heatmapInsertion='  const dt = data.meta.times.slice(1)';
   if(!app.includes(heatmapInsertion))throw Error('Face render changed: review mobility-map integration.');
   app=app.replace(heatmapInsertion,"  if(session.mode==='face'){const motionMaps=appendFaceHeatmaps(container,data,{FACE_IDS,FACE_CONNECTIONS,stabilizedFrames});appendFaceClinical(container,data,{FACE_IDS,FACE_CONNECTIONS,REGIONS});disposers.push(appendFace3DViews(container,data,{FACE_IDS,FACE_CONNECTIONS},motionMaps));}\n"+heatmapInsertion);

   app="import {bindTutorial} from '../../src/tutorials.js?v=1';\nlet faceTutorial=false;\n"+app;
   app=app.replace('async function load(file) {','async function load(file,{tutorial=false}={}) {\n faceTutorial=tutorial;');
   app=app.replace('data = await session.analyze([low, high]);',"data = await session.analyze([low, high]);data.meta.tutorial=faceTutorial;");
   app+="\nconst faceTutorialCard=$('face-tutorial'),faceWorkspace=$('workspace');const updateTutorialVisibility=()=>faceTutorialCard.hidden=!faceWorkspace.hidden;new MutationObserver(updateTutorialVisibility).observe(faceWorkspace,{attributes:true,attributeFilter:['hidden']});updateTutorialVisibility();\n";
   app+="\nbindTutorial({key:'face',button:$('face-tutorial-start'),onError:text=>message(text,true),onLoad:file=>load(file,{tutorial:true})});\n";
   let faceExport=await readFile(src+'export.js','utf8');
   faceExport=faceExport.replace('return csv([','return tutorialCSV(data,[').replaceAll('return csv(rows);','return tutorialCSV(data,rows);');
   faceExport+="\nfunction tutorialCSV(data,rows){return csv(rows.map((row,i)=>[...row,i?String(data.meta?.tutorial??false):'tutorial']));}\n";
   await writeFile(src+'face-export.js',faceExport);app=app.replace('./export.js','./face-export.js?v=1');


   await writeFile(path.replace(/index\.html$/,'src/face-app.js'),clinicalCopy(app));
   for(const name of await readdir(src)){if(!name.endsWith('.js'))continue;const content=await readFile(src+name,'utf8');await writeFile(src+name,content.replace(/(\.\/(?:face|face-mask|face-export|charts)\.js)(?:\?[^"'\s]*)?/g,'$1?v=face3deye1'));}
   html=html.replace(/src="\.\/src\/app\.js[^\"]*"/,'src="./src/face-app.js?v=face3deye1"');
 }
 if(html.includes('aria-label="Type de mesure"')){
  html=html.replace(/(<nav[^>]*aria-label="Type de mesure"[^>]*>)([\s\S]*?)(<\/nav>)/,(_,open,links,close)=>open+links+(links.includes('gait.html')?'':`<a href="${base}gait.html">GaitScan</a>`)+(links.includes('dynamic.html')?'':`<a href="${base}dynamic.html">Posture dynamique</a>`)+close);
  await writeFile(path,html);return;
 }
 const nav=`<nav aria-label="Type de mesure" style="display:flex;gap:24px;flex-wrap:wrap;margin:20px 0"><a href="${base}"${face?'':' aria-current="page"'}>Main</a><a href="${base}visage/"${face?' aria-current="page"':''}>Visage</a><a href="${base}posture.html">Posture</a><a href="${base}gait.html">GaitScan</a><a href="${base}dynamic.html">Posture dynamique</a></nav>`;
 // External stylesheet required by the existing CSP; no inline styles.
 html=html.replace(/(<main[^>]*>)/,'$1'+nav.replace(' style="display:flex;gap:24px;flex-wrap:wrap;margin:20px 0"',' class="mode-navigation"'));
 html=html.replace('</head>','<link rel="stylesheet" href="'+base+'navigation.css?v=1"></head>');
 await writeFile(path,html);
}
for(const path of process.argv.slice(2))await addNav(path);

function clinicalCopy(text){text=text.replaceAll("Privilégiez 60 i/s","Durée de l’enregistrement").replaceAll("Vidéo standard, sans ralenti ni montage.","Enregistrement de 10 à 20 secondes, sans ralenti ni montage.");for(const [before,after]of [["OBSERVER LE MOUVEMENT", "ANALYSE DU TREMBLEMENT"], ["OBSERVER LA POSTURE", "MESURES POSTURALES"], ["OBSERVER LA MARCHE", "ANALYSE DE LA MARCHE"], ["OBSERVER LE MAINTIEN POSTURAL", "ANALYSE DU MAINTIEN POSTURAL"], ["Commençons par une main.", "Acquisition vidéo de la main"], ["Commençons par un visage.", "Acquisition vidéo du visage"], ["01 / VOTRE VIDÉO", "01 / ACQUISITION VIDÉO"], ["Votre enregistrement", "Enregistrement vidéo"], ["Votre résultat", "Résultats de l’analyse"], ["Votre vidéo reste sur cet appareil.", "Traitement vidéo sur cet appareil."], ["Avez-vous une gommette étalon ?", "Calibration de l’amplitude"], ["Local, explicite, expérimental.", "Traitement des données et limites"], ["Une vidéo, des pas vérifiables, des mesures descriptives.", "Mesures spatio-temporelles et cinématiques de la marche à partir d’une vidéo."], ["Un passage droit, un téléphone fixe.", "Conditions d’acquisition"], ["Tutoriel : essayer avec une vidéo fournie", "Tutoriel sur une vidéo de marche"], ["Entraînez-vous sur une vraie vidéo de marche de profil, corps entier et caméra fixe.", "Le tutoriel utilise une vidéo de marche de profil, avec cadrage du corps entier et caméra fixe."], ["Cliquez « Replacer à l’image affichée » ; observez le recalcul.", "Utilisez « Replacer à l’image affichée » pour corriger l’événement. Les mesures sont recalculées."], ["Une vidéo de face pour décrire les mouvements pendant le maintien d’une position.", "Mesure des déplacements et des angles corporels pendant le maintien debout, à partir d’une vidéo frontale."], ["Prenez une photo : le squelette se place automatiquement. Ajustez les repères si nécessaire, puis lancez l’analyse.", "Le suivi automatique propose un squelette et des repères sur la photo. Vérifiez leur position anatomique, corrigez-les si nécessaire, puis confirmez la mesure."], ["Seuils de référence demandés :", "Seuils angulaires de référence :"], ["vos repères manuels", "les repères manuels"], ["Vos repères manuels", "Les repères manuels"], ["votre appareil", "l’appareil"], ["votre résultat", "le résultat"], ["Analyse terminée. Consultez les limites avec le résultat.", "Analyse terminée. Les résultats et les indicateurs de qualité sont disponibles."], ["Essayez une vidéo de 10 à 20 secondes, téléphone fixe et main bien éclairée.", "Acquisition recommandée : 10 à 20 secondes, caméra fixe, main entière visible et éclairage uniforme."], ["Étendue entre les positions habituelles les plus à gauche et à droite (P95 − P5).", "Étendue latérale du déplacement : percentile 95 − percentile 5."], ["Les points faiblement détectés ne sont pas dessinés. Le squelette est une estimation, pas une localisation anatomique validée au millimètre. Il n’y a pas de correction manuelle des points dans cette première version.", "Les repères de confiance insuffisante ne sont pas affichés. Leur localisation est estimée par le modèle ; la précision anatomique en millimètres n’est pas validée. La correction manuelle des repères n’est pas disponible dans ce module."], ["Prototype", "Version de recherche"]])text=text.replaceAll(before,after);return text;}

import {readFile,writeFile} from 'node:fs/promises';
export async function addNav(path){
 let html=await readFile(path,'utf8');
 const face=path.replaceAll('\\','/').includes('/visage/'),base=face?'../':'./';
 if(face){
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
 $('tracking-hint').textContent='Les régions du visage sont suivies automatiquement, entre 0,5 et 15 Hz.';
 `;
   app=app.slice(0,start)+init+app.slice(end);
   app=app.replace(/"mode-hand",\s*"mode-face",/,'');
   // Improve the existing dedicated face release at assembly, without copying its engine.
   const maskStart=app.indexOf("    if(session.mode==='face'){",app.indexOf('hero.append(title'));
   const maskEnd=app.indexOf('    if (frequencies.length === 2)',maskStart);
   if(maskStart<0||maskEnd<0)throw Error('Face result layout changed: review masks.');
   app="import {appendFrequencyMasks} from '../../src/face-frequency-mask.js?v=1';\n"+app.slice(0,maskStart)+"    if(session.mode==='face')appendFrequencyMasks(card,data.tracks.find(t=>t.id===r.id),r,data.meta.width,data.meta.height,faceMask);\n"+app.slice(maskEnd);
   const analysisPath=path.replace(/index\.html$/,'src/analysis.js');
   let analysis=await readFile(analysisPath,'utf8');
   const marker='        contributingPointIds:[...new Set(supporting.flatMap(c=>c.pointIds))],';
   if(!analysis.includes(marker))throw Error('Face contributors changed: review per-frequency localization.');
   analysis=analysis.replace(marker,marker+`\n        frequencyContributors:frequencies.map(f=>({frequency:f,pointIds:[...new Set(selected.filter(c=>c.result&&(c.result.pair?c.result.pair.some(p=>Math.abs(p.frequency-f)<.5):c.result.periodic&&Math.abs(c.result.peak.frequency-f)<.5)).flatMap(c=>c.pointIds))]})),`);
   const sharedMarker="representative:{...best.representative,measurement:";
   analysis=analysis.replace(sharedMarker,`frequencyContributors:frequencies.map(f=>({frequency:f,pointIds:[...new Set(members.flatMap(r=>(r.frequencyContributors||[]).filter(c=>Math.abs(c.frequency-f)<.3).flatMap(c=>c.pointIds)))]})),\n        `+sharedMarker);
   await writeFile(analysisPath,analysis);
   const src=path.replace(/index\.html$/,'src/');
   const faceVideo=(await readFile(src+'video.js','utf8')).replaceAll('./worker-bootstrap.js','./face-bootstrap.js?v=3');
   const faceBootstrap=(await readFile(src+'worker-bootstrap.js','utf8')).replace('./worker.js','./face-worker.js?v=3');
   const faceWorker=(await readFile(src+'worker.js','utf8')).replace('./analysis.js','./analysis.js?v=3');
   await writeFile(src+'face-video.js',faceVideo);await writeFile(src+'face-bootstrap.js',faceBootstrap);await writeFile(src+'face-worker.js',faceWorker);
   app=app.replace('./video.js','./face-video.js?v=3');

   await writeFile(path.replace(/index\.html$/,'src/face-app.js'),app);
   html=html.replace(/src="\.\/src\/app\.js[^\"]*"/,'src="./src/face-app.js?v=3"');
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

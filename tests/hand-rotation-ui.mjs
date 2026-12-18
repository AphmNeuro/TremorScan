import {chromium} from 'file:///C:/Users/la_se/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import assert from 'node:assert/strict';import {readFile,mkdir} from 'node:fs/promises';
await mkdir('tests/artifacts',{recursive:true});
const browser=await chromium.launch({channel:'msedge',headless:true});try{
 const p=await browser.newPage({viewport:{width:390,height:844},acceptDownloads:true}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{const Native=window.Worker;window.Worker=class extends Native{constructor(...a){super(...a);this.addEventListener('message',({data})=>{if(data.type==='results')window.rotationTestResults=data.results;if(data.type==='frame'&&data.worldHands?.length)window.rotationTestWorld=data.worldHands;});}};});
 await p.goto(process.env.MAIN_TUTORIAL_URL||'http://127.0.0.1:4186/dist/');await p.locator('#hand-tutorial-start').click();await p.locator('#workspace').waitFor({state:'visible'});await p.locator('#analyze').click();await p.locator('.rotation-result').first().waitFor({state:'visible',timeout:180000});
 const data=await p.evaluate(()=>({results:window.rotationTestResults,world:window.rotationTestWorld}));
 assert.equal(data.world[0].length,21);assert.ok(data.results[0].rotation.every(a=>a.samples.length>32));assert.ok(data.results[0].rotation.find(a=>a.axis==='roll').coverage>.5);assert.ok(data.results[0].frequencies.length,'Existing displacement result remains');assert.ok(data.results[0].amplitudes?.length,'Existing marker amplitude remains');
 const panel=p.locator('.rotation-result').first();assert.ok((await panel.textContent()).includes('pronation–supination'));
 const chooser=p.waitForEvent('download');await panel.getByRole('button',{name:'Exporter les angles (CSV)',exact:true}).click();await(await chooser).saveAs('tests/artifacts/hand-rotation.csv');const csv=await readFile('tests/artifacts/hand-rotation.csv','utf8');assert.ok(csv.includes('mediapipe_world_camera_relative_not_forearm_joint'));assert.ok(csv.includes('"roll"'));assert.ok(!csv.includes('NaN'));assert.deepEqual(errors,[]);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await p.screenshot({path:'tests/artifacts/hand-rotation-mobile.png',fullPage:true});
 console.log('PASS real Main tutorial: 21 model 3D points, angular series/results/CSV, preserved displacement frequency/amplitude and mobile layout. Not a clinical rotation reference.');
}finally{await browser.close();}

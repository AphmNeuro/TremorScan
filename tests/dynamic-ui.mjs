import {chromium} from 'file:///C:/Users/la_se/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
await mkdir('tests/artifacts',{recursive:true});
const browser=await chromium.launch({channel:'msedge',headless:true});
try{
 const p=await browser.newPage({viewport:{width:390,height:844},acceptDownloads:true});const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(process.env.DYNAMIC_URL||'http://127.0.0.1:4186/dynamic.html');
 const step=async n=>assert.ok((await p.locator('#dp-step-status').textContent()).includes(`Étape ${n} sur 5`));
 await step(1);await p.locator('#dp-condition').selectOption('Tandem');assert.ok(await p.locator('#dp-front-foot').isVisible());await p.locator('#dp-front-foot').selectOption('Droit');
 await p.locator('#dp-condition-next').click();await step(2);
 const chooser=p.waitForEvent('filechooser');await p.locator('#dp-capture').click();await(await chooser).setFiles([]);
 await p.locator('#dp-file').setInputFiles('assets/gait-tutorial-profile.mp4');await p.locator('#dp-analyze').waitFor({state:'visible'});await step(3);
 await p.locator('#dp-end').fill('1');await p.locator('#dp-analyze').click();await p.waitForFunction(()=>document.querySelector('#dp-message').classList.contains('error'));await step(3);
 await p.locator('#dp-end').fill('6.5');await p.locator('#dp-analyze').click();await p.locator('#gait-review[open]').waitFor({timeout:180000});await step(4);
 assert.ok((await p.locator('#dp-review-quality').textContent()).includes('images traitées'));await p.locator('#dp-forward-frame').click();await p.screenshot({path:'tests/artifacts/dynamic-review-mobile.png'});
 await p.locator('#dp-review-next').click();await step(5);assert.equal(await p.locator('#dp-primary article').count(),4);assert.ok((await p.locator('#dp-quality').textContent()).includes('images traitées'));
 await p.locator('#dp-chart-spectrum').click();await p.locator('#dp-curve').selectOption('trunk');
 const download=p.waitForEvent('download');await p.locator('#dp-export').click();await(await download).saveAs('tests/artifacts/dynamic-ui.csv');const csv=await readFile('tests/artifacts/dynamic-ui.csv','utf8');assert.ok(csv.includes('Tandem'));assert.ok(csv.includes('Droit'));assert.ok(csv.includes('raw_landmarks'));assert.ok(csv.includes('amplitude'));assert.ok(!csv.includes('""shoulderWidthPixels"":null'),'Real video produces landmarks');
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Mobile overflow');await p.screenshot({path:'tests/artifacts/dynamic-results-mobile.png',fullPage:true});
 await p.locator('#dp-add-condition').click();await step(1);assert.equal(await p.locator('#dp-video').getAttribute('src'),null);assert.equal(await p.locator('#dp-results').isVisible(),false);assert.equal(await p.locator('#dp-comparison').count(),0);
 await p.locator('#dp-condition-next').click();await p.locator('#dp-file').setInputFiles('tests/artifacts/gait-blank.webm');await p.locator('#dp-analyze').waitFor({state:'visible'});await p.locator('#dp-end').fill('3.5');await p.locator('#dp-analyze').click();await p.locator('#gait-review[open]').waitFor({timeout:180000});await p.locator('#dp-review-next').click();assert.ok((await p.locator('#dp-primary').textContent()).includes('Indisponible'));
 await p.setViewportSize({width:1280,height:900});assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);
 console.log('PASS dynamic: five steps, capture chooser, invalid segment, real video MediaPipe pipeline, review, results, graphs, CSV, reset and mobile/desktop. Profile walking fixture tests software only, not frontal standing accuracy.');
}finally{await browser.close();}

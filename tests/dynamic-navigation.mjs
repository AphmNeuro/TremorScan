import {chromium} from 'file:///C:/Users/la_se/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import assert from 'node:assert/strict';
const b=await chromium.launch({channel:'msedge',headless:true});try{
 const p=await b.newPage({viewport:{width:390,height:844}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 for(const [path,name,button]of [['','Main','#capture'],['tapping.html','Akinésie / Bradykinésie','#tap-capture'],['visage/','Visage','#capture'],['posture.html','Posture','#take-photo'],['gait.html','GaitScan','#import-gait'],['dynamic.html','Posture dynamique','#dp-condition-next']]){
 await p.goto((process.env.NAV_URL||'https://aphmneuro.github.io/TremorScan/')+path+'?nav=tapping1');const nav=p.getByRole('navigation',{name:'Type de mesure'});
 assert.deepEqual(await nav.locator('a').allTextContents(),['Main','Akinésie / Bradykinésie','Visage','Posture','GaitScan','Posture dynamique']);assert.equal(await nav.locator('[aria-current="page"]').innerText(),name);assert.ok(await p.locator(button).isEnabled());assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),name);
 if(name==='Visage')assert.equal(await p.locator('#mode-hand').count(),0);
 }assert.deepEqual(errors,[]);console.log('PASS six modules, routing, mobile layout and no JavaScript errors');
}finally{await b.close();}

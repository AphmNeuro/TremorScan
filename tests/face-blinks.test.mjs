import{test}from'node:test';import assert from'node:assert/strict';import{detectClosures,regionalFrequency}from'../src/face-blinks.js';
test('Blinks require closure and reopening; gaps do not count',()=>{const samples=Array.from({length:601},(_,i)=>({t:i/60,v:i>=120&&i<132?.05:.3}));assert.equal(detectClosures(samples).events.length,1);for(let i=118;i<135;i++)samples[i].v=null;assert.equal(detectClosures(samples).events.length,0);});
test('No forced blink on open eye or long closure',()=>{assert.equal(detectClosures(Array.from({length:601},(_,i)=>({t:i/60,v:i>120&&i<240?.05:.3}))).events.length,0);});
test('Region frequency never averages contradictory components',()=>{const r=f=>({frequencies:[f],frequencyContributors:[{frequency:f,pointIds:[1,2]}]});assert.equal(regionalFrequency([r(3),r(8)],[1,2]),null);assert.equal(regionalFrequency([r(3),r(3.1)],[1,2]),3.1);});

import{faceBlinks,clinicalCSV}from'../src/face-blinks.js';
const ids=[33,173,159,145,161,163,263,398,386,374,388,390];
function fixture(unilateral=false,gap=false){return {id:1,frames:Array.from({length:601},(_,i)=>{const t=i/60,closed=t>=2&&t<2.2,a=closed?.01:.12,positions=[[0,0],[1,0],[.5,-a],[.5,a],[.3,-a],[.3,a],[2,0],[3,0],[2.5,-(unilateral?.12:a)],[2.5,unilateral?.12:a],[2.3,-(unilateral?.12:a)],[2.3,unilateral?.12:a]];const angle=.4;return{time:t,landmarks:positions.map(([x,y],j)=>gap&&t>1.8&&t<2.3&&j<6?{x:NaN,y:NaN}:{x:.1*(x*Math.cos(angle)-y*Math.sin(angle)),y:.1*(x*Math.sin(angle)+y*Math.cos(angle))})};})};}
test('Bilateral and unilateral closures remain distinct after in-plane rotation',()=>{const b=faceBlinks(fixture(),ids,100,100);assert.equal(b.bilateral,1);assert.ok(Math.abs(b.rate-6)<.01);const u=faceBlinks(fixture(true),ids,100,100);assert.equal(u.bilateral,0);assert.equal(u.eyes[0].events.length,1);assert.equal(u.eyes[1].events.length,0);});
test('Bilateral denominator excludes simultaneous tracking gaps',()=>{const b=faceBlinks(fixture(false,true),ids,100,100);assert.equal(b.bilateral,0);assert.ok(b.duration<9.6&&b.duration>9);const csv=clinicalCSV([{id:1,blinks:b,regions:[{key:'mouth',frequency:null}]}],true);assert.ok(csv.includes('max_gap_s'));assert.ok(csv.includes('"true"'));assert.ok(!csv.includes('NaN'));});
test('Constant closed eye never gets an invented baseline or blink',()=>{assert.equal(detectClosures(Array.from({length:601},(_,i)=>({t:i/60,v:.02}))).rate,null);});

test('Global head motion and withdrawn frequencies never paint a local zone',()=>{const c={frequencyContributors:[{frequency:3,pointIds:[1,2]}]};assert.equal(regionalFrequency([{...c,region:'head',frequencies:[3]}],[1,2]),null);assert.equal(regionalFrequency([{...c,region:'mouth',frequencies:[]}],[1,2]),null);});

test('Standard inner eye corners preserve blink counts and tiny faces are unavailable',()=>{const f=fixture();f.frames.forEach(frame=>frame.landmarks.push(frame.landmarks[1],frame.landmarks[7]));assert.equal(faceBlinks(f,[...ids,133,362],100,100).bilateral,1);const small=faceBlinks(f,[...ids,133,362],10,10);assert.equal(small.rate,null);assert.equal(small.duration,0);});

import{pointFrequencies}from'../src/face-blinks.js';test('Unsupported overlapping zone never erases supported frequency',()=>{const p=pointFrequencies([{ids:[1,2],frequency:3},{ids:[2,3],frequency:null}]);assert.equal(p.get(2),3);assert.equal(p.has(3),false);const conflict=pointFrequencies([{ids:[1,2],frequency:3},{ids:[2,3],frequency:8}]);assert.equal(conflict.get(2),null);});
import{eyelidFrequencies,meanEventHz}from'../src/face-blinks.js';
test('Eye labels retain accepted regional peaks and never replace them with blink counts',()=>{
 const results=[{region:'right-eye',frequencies:[1.5,3],frequencyContributors:[]}];assert.deepEqual(eyelidFrequencies(results,[159,145],'right-eye'),[1.5,3]);assert.deepEqual(eyelidFrequencies(results,[386,374],'left-eye'),[]);assert.equal(meanEventHz(30),.5);assert.equal(meanEventHz(null),null);assert.equal(meanEventHz(0),0);
});
test('Shared eye frequencies require local contributors and accepted peaks; global head excluded',()=>{
 const shared={region:'shared-face-1',frequencies:[1.5],frequencyContributors:[{frequency:1.5,pointIds:[159,145]}]};assert.deepEqual(eyelidFrequencies([shared],[159,145],'right-eye'),[1.5]);assert.deepEqual(eyelidFrequencies([{...shared,region:'head'}],[159,145],'right-eye'),[]);assert.deepEqual(eyelidFrequencies([{...shared,frequencies:[]}],[159,145],'right-eye'),[]);
});

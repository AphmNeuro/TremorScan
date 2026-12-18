import {test} from 'node:test';import assert from 'node:assert/strict';
import {palmAxes,palmOrientation,rotationSamples,analyzeRotation} from '../src/hand-rotation.js';
import {analyzeSignal} from '../src/analysis.js';
import {HandTracker} from '../src/tracking.js';
function frame(t,roll=0,tilt=0,translation=0){
 const base=Array.from({length:21},()=>({x:0,y:.06,z:0}));Object.assign(base,{0:{x:0,y:0,z:0},5:{x:-.04,y:.07,z:0},9:{x:0,y:.09,z:0},13:{x:.02,y:.08,z:0},17:{x:.04,y:.065,z:0}});
 const a=roll*Math.PI/180,b=tilt*Math.PI/180;
 const worldLandmarks=base.map(p=>{const x=p.x*Math.cos(a),z=-p.x*Math.sin(a);return{x:x*Math.cos(b)-p.y*Math.sin(b)+translation,y:x*Math.sin(b)+p.y*Math.cos(b),z};});
 const landmarks=worldLandmarks.map(p=>({x:.5+p.x*3,y:.7-p.y*3,z:p.z*3}));return {time:t,landmarks,worldLandmarks};
}
const frames=(fn,n=720,fs=60)=>Array.from({length:n},(_,i)=>fn(i/fs,i));
const analyze=f=>analyzeRotation(f,720,720,[2,15],720,analyzeSignal);
for(const hz of [3,5,8,12])test(`Rigid longitudinal rotation ${hz} Hz: frequency and 20 degree amplitude`,()=>{
 const result=analyze(frames(t=>frame(t,10*Math.sin(2*Math.PI*hz*t)))).find(a=>a.axis==='roll');assert.ok(result.frequencies.length);assert.ok(Math.abs(result.frequencies[0]-hz)<=.2);assert.ok(Math.abs(result.amplitudePeakToPeakDeg-20)<1);
});
test('Translation does not create rotation; pure image rotation does not create longitudinal oscillation',()=>{
 const translated=analyze(frames(t=>frame(t,0,0,.03*Math.sin(2*Math.PI*5*t))));assert.ok(translated.every(a=>!a.frequencies.length));
 const tilted=analyze(frames(t=>frame(t,0,8*Math.sin(2*Math.PI*5*t))));assert.ok(Math.abs(tilted.find(a=>a.axis==='y').frequencies[0]-5)<.2);assert.equal(tilted.find(a=>a.axis==='roll').frequencies.length,0);
});
test('Two simultaneous angular components remain explicit, with their own amplitudes',()=>{
 const result=analyze(frames(t=>frame(t,6*Math.sin(2*Math.PI*5*t)+6*Math.sin(2*Math.PI*8*t)))).find(a=>a.axis==='roll');assert.equal(result.frequencies.length,2);assert.ok(Math.abs(result.frequencies[0]-5)<.2);assert.ok(Math.abs(result.frequencies[1]-8)<.2);assert.ok(result.amplitudes.every(p=>Math.abs(p.peakToPeakDeg-12)<1));
});
test('Nonperiodic angular noise does not force a frequency',()=>{
 let seed=381;const random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/2**32;};const result=analyze(frames(t=>frame(t,6*(random()-.5))));assert.ok(result.every(a=>a.frequencies.length===0));
});
test('No fallback from 2D into model rotation; degeneracy and edge-on frames are missing',()=>{
 const f=frame(0,90);assert.equal(palmOrientation(f,720,720).roll,null);
 delete f.worldLandmarks;assert.equal(palmOrientation(f,720,720).roll,null);
 f.landmarks=[];assert.equal(palmAxes(f.landmarks,720,720),null);
 const lacking=analyze(frames(t=>{const f=frame(t);delete f.worldLandmarks;return f;}));assert.equal(lacking.find(a=>a.axis==='roll').frequencies.length,0);
});
test('Angular wrap has no 360 degree jumps; controlled missing samples retain frequency',()=>{
 const f=frames((t,i)=>{const f=frame(t,10*Math.sin(2*Math.PI*5*t));if(i%31===0)f.worldLandmarks=null;return f;});
 const s=rotationSamples(f,720,720).roll;for(let i=1;i<s.length;i++)if(s[i].v!==null&&s[i-1].v!==null)assert.ok(Math.abs(s[i].v-s[i-1].v)<60);
 assert.ok(Math.abs(analyze(f).find(a=>a.axis==='roll').frequencies[0]-5)<.2);
});
test('Long discontinuities cannot create periodicity and poor coverage is not accepted',()=>{
 const f=frames((t,i)=>{const f=frame(t,10*Math.sin(2*Math.PI*5*t));if(i%120<60)f.worldLandmarks=null;return f;});assert.equal(analyze(f).find(a=>a.axis==='roll').frequencies.length,0);
});
test('Tracker keeps matching image and model points across reordered hands',()=>{
 const tracker=new HandTracker(),a=frame(0),b=frame(0,10,0,.3);tracker.add(0,[a.landmarks,b.landmarks],[],[a.worldLandmarks,b.worldLandmarks]);tracker.add(.03,[b.landmarks,a.landmarks],[],[b.worldLandmarks,a.worldLandmarks]);assert.deepEqual(tracker.tracks[0].frames[1].worldLandmarks,a.worldLandmarks);
});

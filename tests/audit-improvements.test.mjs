import test from 'node:test';import assert from 'node:assert/strict';
import {analyzeSignal,aggregate,regularize} from '../src/analysis.js';
import {calibrateResults} from '../src/calibration.js';
import {resultCSV} from '../src/export.js';
import {pointIdsForFrequency} from '../src/face-frequency-mask.js';
import {proposals} from '../src/posture-pose.js';
const samples=fn=>Array.from({length:1200},(_,i)=>({t:i/60,v:fn(i/60)}));
test('Independent five-second portions are averaged without bridging missing seconds',()=>{
 const input=samples(t=>4*Math.sin(2*Math.PI*5*t)).filter(p=>p.t<5||p.t>=7&&p.t<12||p.t>=14&&p.t<19);
 assert.equal(regularize(input),null);const r=analyzeSignal(input);assert.ok(r.periodic);assert.ok(Math.abs(r.peak.frequency-5)<.2);assert.equal(r.grid.segmentCount,3);assert.ok(r.grid.usableDuration>14);assert.ok(r.spec.windows.every(w=>{const t=w.time+r.grid.start;return t<5||t>=7&&t<12||t>=14&&t<19;}));
});
test('Contradictory separated portions are not labelled as simultaneous dual frequency',()=>{
 const r=analyzeSignal(samples(t=>4*Math.sin(2*Math.PI*(t<10?5:8)*t)).filter(p=>p.t<8||p.t>=11));assert.equal(r.pair,null);
});
test('Two clear groups can give a labelled exploratory estimate, one group cannot',()=>{
 const result=analyzeSignal(samples(t=>4*Math.sin(2*Math.PI*5*t)));const cs=[0,1].map(group=>({group,point:group,axis:'x',family:'global',result}));
 assert.equal(aggregate(cs).reliability,'Estimation à confirmer');assert.ok(Math.abs(aggregate(cs).frequency-5)<.2);assert.equal(aggregate(cs.slice(0,1)).frequency,null);
});
test('Calibration scales once, preserves frequency and exports both amplitudes and diameter',()=>{
 const data={tracks:[],meta:{calibration:null},results:[{id:1,frequency:null,frequencies:[5,8],amplitudes:[{frequency:5,peakToPeak:.4},{frequency:8,peakToPeak:.2}]}]};
 const r=calibrateResults(data,{enabled:true,diameterCm:2});assert.deepEqual(r.results[0].frequencies,[5,8]);assert.equal(r.results[0].amplitudes[0].peakToPeak,.8);assert.equal(data.results[0].amplitudes[0].peakToPeak,.4);assert.equal(calibrateResults(data).results[0].amplitudes,null);assert.throws(()=>calibrateResults(data,{enabled:true,diameterCm:0}));const csv=resultCSV(r);assert.ok(csv.includes('amplitude_1_cm_peak_to_peak'));assert.ok(csv.includes('"0.8","0.4"'));
});
test('Facial masks keep distinct contributors for two frequencies and never invent missing localization',()=>{
 const r={frequencyContributors:[{frequency:1.5,pointIds:[159,145]},{frequency:5,pointIds:[13,14]}]};assert.deepEqual(pointIdsForFrequency(r,1.5),[159,145]);assert.deepEqual(pointIdsForFrequency(r,5),[13,14]);assert.deepEqual(pointIdsForFrequency(r,3),[]);
});
test('Profile proposal can use visible unilateral torso, without claiming anatomical C7 or L5',()=>{
 const p=Array.from({length:33},()=>({x:10,y:20,usable:false}));p[11]={x:100,y:100,usable:true};p[23]={x:120,y:220,usable:true};p[27]={x:120,y:400,usable:true,visibility:1};assert.equal(proposals(p,'lower').length,3);p[23].usable=false;assert.deepEqual(proposals(p,'upper'),[]);
});

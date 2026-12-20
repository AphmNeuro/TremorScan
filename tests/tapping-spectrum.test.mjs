import{test}from'node:test';import assert from'node:assert/strict';
import{tappingSpectrum}from'../src/tapping-spectrum.js';
import{decimalNumber}from'../src/charts.js';
const samples=(fn,seconds=12)=>Array.from({length:seconds*60+1},(_,i)=>({t:i/60,v:fn(i/60,i)}));
for(const hz of [1,2,4])test(`Aperture spectrogram ${hz} Hz`,()=>{const r=tappingSpectrum(samples(t=>.4+.3*Math.cos(2*Math.PI*hz*t)));assert.ok(Math.abs(r.frequency-hz)<.1);assert.ok(r.windows.length>=4);assert.ok(r.windows.every(w=>Math.abs(w.frequency-hz)<.1));assert.ok(r.freq.at(-1)<=6);});
test('No forced spectral peak for static hand, short clips or low cadence',()=>{assert.equal(tappingSpectrum(samples(()=>.4)).frequency,null);assert.equal(tappingSpectrum(samples(t=>Math.sin(t),2)).windows.length,0);assert.equal(tappingSpectrum(Array.from({length:50},(_,i)=>({t:i/5,v:Math.sin(i)}))).frequency,null);});
test('Spectrogram never crosses explicit missing observations or time gaps',()=>{const r=tappingSpectrum(samples(t=>t>4&&t<7?null:.4+.3*Math.cos(4*Math.PI*t)));assert.ok(r.windows.length>=2);assert.ok(r.windows.every(w=>w.time<=2.01||w.time>=8.99));assert.ok(Math.abs(r.frequency-2)<.1);});
test('Irregular timing and slow drift retain spectral frequency',()=>{const s=samples(t=>.4+.03*t+.3*Math.cos(4*Math.PI*t)).map((p,i)=>({...p,t:p.t+.001*Math.sin(i)})),r=tappingSpectrum(s);assert.ok(Math.abs(r.frequency-2)<.1);assert.ok(r.freq.at(-1)<r.fs/2);});
test('Decimal axes never use powers of ten',()=>{for(const n of [1234,.00001234,-456789,0])assert.ok(!/[eE]/.test(decimalNumber(n)));assert.equal(decimalNumber(.00001234),'0,00001234');});

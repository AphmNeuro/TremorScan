import{test}from'node:test';import assert from'node:assert/strict';
import{faceCoordinates3D}from'../src/face-view3d.js';import{frameAtTime}from'../src/landmark-player3d.js';
const ids=[33,263,168,6,13];const frame={landmarks:[{x:.3,y:.3,z:.01},{x:.7,y:.3,z:.01},{x:.5,y:.4,z:-.05},{x:.5,y:.5,z:-.08},{x:.5,y:.6,z:-.06}]};
test('Face depth uses image width, vertical coordinates use image height',()=>{
 const f=faceCoordinates3D(frame,ids,1000,500);assert.ok(Math.abs((f.points[4][1]-f.points[0][1])-150)<1e-8);assert.ok(Math.abs((f.points[4][2]-f.points[0][2])+70)<1e-8);
});
test('Centering removes translation without flattening depth or removing rotation',()=>{
 const shifted={landmarks:frame.landmarks.map(p=>({x:p.x+.1,y:p.y+.2,z:p.z+.3}))};const a=faceCoordinates3D(frame,ids,1000,500),b=faceCoordinates3D(shifted,ids,1000,500);a.points.forEach((p,i)=>p.forEach((v,k)=>assert.ok(Math.abs(v-b.points[i][k])<1e-8)));assert.ok(a.radius>0);assert.ok(a.points.some(p=>Math.abs(p[2])>1));
});
test('Missing depth is not replaced by zero or interpolated',()=>{
 const missing=structuredClone(frame);delete missing.landmarks[0].z;assert.equal(faceCoordinates3D(missing,ids,1000,500),null);const partial=structuredClone(frame);delete partial.landmarks[4].z;assert.equal(faceCoordinates3D(partial,ids,1000,500).points[4],null);
});
test('Replay selects acquired frames at their actual irregular timestamps',()=>{
 const times=[.1,.15,.4,.42,1];assert.equal(frameAtTime(times,0),0);assert.equal(frameAtTime(times,.39),1);assert.equal(frameAtTime(times,.41),2);assert.equal(frameAtTime(times,1),4);assert.equal(frameAtTime(times,50),4);
});

import{test}from'node:test';import assert from'node:assert/strict';
import{palmGeometry,fitPalmPose,rotate,palmPoseSeries,PALM_IDS}from'../src/hand-pose3d.js';
const hand=()=>{const p=Array.from({length:21},(_,i)=>({x:.002*(i%4),y:.09+i*.001,z:0}));for(const[i,x,y]of [[0,0,0],[5,-.035,.07],[9,-.005,.09],[13,.018,.08],[17,.035,.065]])p[i]={x,y,z:0};return p;};
const quat=(axis,deg)=>[Math.cos(deg*Math.PI/360),...axis.map(v=>v*Math.sin(deg*Math.PI/360))];
const transform=(p,q,s=1)=>p.map(p=>{const v=rotate(q,[p.x,p.y,p.z]);return{x:v[0]*s+.2,y:v[1]*s-.1,z:v[2]*s+.05};});
for(const axis of [[1,0,0],[0,1,0],[0,0,1]])for(const angle of [15,80,170])test(`Rigid fit recovers ${angle} degrees about ${axis}`,()=>{
 const original=hand(),q=quat(axis,angle),reference=palmGeometry(original),current=palmGeometry(transform(original,q,1.1)),fit=fitPalmPose(reference,current);assert.ok(fit);assert.ok(fit.error<1e-8);const actual=rotate(fit.quaternion,[.2,.3,.4]),expected=rotate(q,[.2,.3,.4]);assert.ok(Math.hypot(...actual.map((v,i)=>v-expected[i]))<1e-8);
});
test('One corrupted palm point is excluded without inventing independent markers',()=>{
 const a=hand(),q=quat([0,1,0],25),b=transform(a,q);b[13].z+=.07;const fit=fitPalmPose(palmGeometry(a),palmGeometry(b));assert.ok(fit);assert.equal(fit.inliers.length,4);assert.ok(!fit.inliers.map(i=>PALM_IDS[i]).includes(13));assert.ok(fit.error<1e-8);
});
test('Deformation, missing geometry and implausible scale are not forced into a pose',()=>{
 const a=hand(),b=hand();b[5].z=.06;b[17].y=-.04;assert.equal(fitPalmPose(palmGeometry(a),palmGeometry(b)),null);assert.equal(palmGeometry([]),null);assert.equal(fitPalmPose(palmGeometry(a),palmGeometry(transform(a,[1,0,0,0],3))),null);
});
test('Finger flexion alone does not rotate rigid palm and no temporal smoothing suppresses tremor',()=>{
 const frames=Array.from({length:120},(_,i)=>{const world=hand();for(const id of [6,7,8,10,11,12,14,15,16,18,19,20])world[id].z=.04*Math.sin(i);return{time:i/60,worldLandmarks:world,landmarks:world.map(p=>({x:.5+p.x*4,y:.3+p.y*4,z:p.z*4}))};});const result=palmPoseSeries(frames,600,600);assert.ok(result.poses.every(p=>p.valid&&Math.abs(p.roll)<1e-7&&Math.abs(p.pitch)<1e-7&&Math.abs(p.yaw)<1e-7));
});

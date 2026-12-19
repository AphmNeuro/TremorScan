import{test}from'node:test';import assert from'node:assert/strict';
import{denseFaceSource,uniqueFaceEdges}from'../scripts/face-mesh.mjs';
const source=`const ANCHORS=[33,263,168,6];
const REGIONS=[{groups:[[13,14,159,145,133,362]]}];
export const FACE_IDS = [...new Set([...ANCHORS,...REGIONS.flatMap(r=>r.groups.flat())])];
export const FACE_CONNECTIONS = [];
export const compactFace=landmarks=>FACE_IDS.map(id=>landmarks[id]);`;
test('Dense face retains all 478 IDs, iris and original anchor/group ordering',async()=>{
 const expanded=denseFaceSource(source,[{start:33,end:133},{start:133,end:33},{start:469,end:470}]);
 const module=await import('data:text/javascript,'+encodeURIComponent(expanded));assert.equal(module.FACE_IDS.length,478);assert.equal(new Set(module.FACE_IDS).size,478);assert.deepEqual(module.FACE_IDS.slice(0,10),[33,263,168,6,13,14,159,145,133,362]);assert.ok(module.FACE_IDS.includes(477));
 assert.deepEqual(module.FACE_CONNECTIONS.map(([a,b])=>[module.FACE_IDS[a],module.FACE_IDS[b]]),[[33,133],[469,470]]);
 const landmarks=Array.from({length:478},(_,id)=>({x:id,y:id,z:id}));assert.equal(module.compactFace(landmarks).length,478);assert.equal(module.compactFace(landmarks)[module.FACE_IDS.indexOf(477)],landmarks[477]);assert.equal(module.compactFace(landmarks.slice(0,468))[module.FACE_IDS.indexOf(477)],undefined,'Missing iris points are never interpolated');
});
test('Mesh connections reject fabricated IDs and remove duplicate triangle edges',()=>{
 assert.equal(uniqueFaceEdges([{start:0,end:1},{start:1,end:0}]).length,1);assert.throws(()=>uniqueFaceEdges([{start:478,end:1}]),/Invalid/);assert.throws(()=>denseFaceSource('changed geometry',[]),/review/);
});

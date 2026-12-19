// Dense mesh uses the existing model's output; no synthetic landmarks are added.
export function uniqueFaceEdges(connections){
 const edges=new Map();for(const {start,end}of connections){
  if(!Number.isInteger(start)||!Number.isInteger(end)||start<0||end<0||start>=478||end>=478||start===end)throw Error('Invalid MediaPipe face edge');
  const pair=[Math.min(start,end),Math.max(start,end)];edges.set(pair.join(':'),pair);
 }return [...edges.values()].sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
}
export function denseFaceSource(source,connections){
 if(!source.includes('export const FACE_IDS =')||!source.includes('export const FACE_CONNECTIONS ='))throw Error('Face geometry changed: review dense mesh assembly');
 return source.replace(/^export const FACE_IDS = .*;$/m,'export const FACE_IDS = [...new Set([...ANCHORS,...REGIONS.flatMap(r=>r.groups.flat()),...Array.from({length:478},(_,i)=>i)])];')
 .replace(/^export const FACE_CONNECTIONS = .*;$/m,`// Topology: MediaPipe Tasks Vision 0.10.21, Apache-2.0; see vendor/APACHE-LICENSE.txt.\nconst FACE_INDEX=new Map(FACE_IDS.map((id,i)=>[id,i]));\nexport const FACE_CONNECTIONS = ${JSON.stringify(uniqueFaceEdges(connections))}.map(([a,b])=>[FACE_INDEX.get(a),FACE_INDEX.get(b)]);`);
}

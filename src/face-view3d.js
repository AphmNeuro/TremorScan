import {createLandmarkPlayer} from './landmark-player3d.js?v=1';
import {heatColor} from './face-motion.js?v=1';
export function faceCoordinates3D(frame,ids,width,height){
 if(!(width>0&&height>0))return null;const indices=[33,263,168,6].map(id=>ids.indexOf(id)),landmarks=frame?.landmarks;
 if(indices.some(i=>i<0||!landmarks?.[i]||![landmarks[i].x,landmarks[i].y,landmarks[i].z].every(Number.isFinite)))return null;
 const center=[0,0,0];for(const i of indices){center[0]+=landmarks[i].x*width/4;center[1]+=landmarks[i].y*height/4;center[2]+=landmarks[i].z*width/4;}
 const points=landmarks.map(p=>p&&[p.x,p.y,p.z].every(Number.isFinite)?[p.x*width-center[0],p.y*height-center[1],p.z*width-center[2]]:null);
 const radius=Math.max(1,...points.filter(Boolean).map(p=>Math.hypot(...p)));return{points,radius};
}
export function appendFace3DViews(container,data,{FACE_IDS,FACE_CONNECTIONS},motionMaps=[]){
 const panel=document.createElement('section');panel.className='result-card face-view3d-panel';const heading=document.createElement('h2');heading.textContent='Relecture du visage en 3D';panel.append(heading);container.append(panel);const cleanup=[];
 for(const track of data.tracks){
  const motion=motionMaps.find(m=>m.id===track.id)?.motion,byId=new Map((motion?.points||[]).map(p=>[p.id,p.rmsPercent]));
  // Fixed scale over the sequence; do not make a local movement disappear by
  // rescaling the mesh for each frame. Centering removes global translation.
  const radii=track.frames.map(f=>faceCoordinates3D(f,FACE_IDS,data.meta.width,data.meta.height)?.radius).filter(Number.isFinite).sort((a,b)=>a-b),radius=radii[Math.floor(radii.length*.95)]||1;
  cleanup.push(createLandmarkPlayer(panel,{frames:track.frames,title:`Visage ${track.id} · ${FACE_IDS.length} repères`,description:'',drawFrame:(ctx,{frame,width,height,project,color})=>{
   const face=faceCoordinates3D(frame,FACE_IDS,data.meta.width,data.meta.height);if(!face){ctx.fillStyle='#60747d';ctx.font='14px system-ui';ctx.fillText('Profondeur indisponible sur cette image',12,28);return;}
   const factor=.43*Math.min(width,height)/radius,points=face.points.map(p=>{if(!p)return null;const q=project(p.map(v=>v*factor));return[width/2+q[0],height/2+q[1],q[2]];});
   ctx.lineWidth=Math.max(.4,width/950);ctx.strokeStyle='#198e8266';ctx.beginPath();for(const[a,b]of FACE_CONNECTIONS){const p=points[a],q=points[b];if(!p||!q)continue;ctx.moveTo(p[0],p[1]);ctx.lineTo(q[0],q[1]);}ctx.stroke();
   const ordered=points.map((p,i)=>({p,i})).filter(({p})=>p).sort((a,b)=>b.p[2]-a.p[2]);for(const{p,i}of ordered){ctx.fillStyle=color?heatColor(byId.get(FACE_IDS[i]),motion?.colorMaximum||1):'#087f8c';ctx.beginPath();ctx.arc(p[0],p[1],Math.max(.9,Math.min(width,height)/230),0,Math.PI*2);ctx.fill();}
   ctx.strokeStyle=ctx.fillStyle='#c92236';ctx.lineWidth=1.5;ctx.font='bold 12px system-ui';for(const[name,v]of [['X',[25,0,0]],['Y',[0,25,0]],['Z',[0,0,25]]]){const q=project(v);ctx.beginPath();ctx.moveTo(36,height-38);ctx.lineTo(36+q[0],height-38+q[1]);ctx.stroke();ctx.fillText(name,39+q[0],height-41+q[1]);}
  }}));
 }
 const note=document.createElement('p');note.className='fine';note.textContent='Glisser pour tourner le maillage. Relecture aux horodatages acquis, sans interpolation. Profondeur estimée, sans unité en cm ; vue centrée sur le visage. Les couleurs résument la mobilité 2D de la séquence.';panel.append(note);
 return()=>{cleanup.forEach(fn=>fn());panel.remove();};
}

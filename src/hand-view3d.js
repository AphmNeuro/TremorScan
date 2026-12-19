import {CONNECTIONS} from './tracking.js';
import {palmGeometry} from './hand-pose3d.js?v=1';
const node=(tag,text)=>{const n=document.createElement(tag);if(text)n.textContent=text;return n;};
export function appendHand3D(parent,track){
 const section=node('section');section.className='hand-view3d';section.append(node('h3','Reconstruction 3D de la main'),node('p','21 repères du modèle. C : centre de paume calculé ; M : centre calculé des bases des doigts. Glissez sur la vue pour changer l’angle.'));
 const canvas=node('canvas');canvas.className='hand-3d-canvas';canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Reconstruction des 21 repères de la main et axes X Y Z');canvas.tabIndex=0;
 // Fixed CSS dimensions prevent intrinsic canvas growth on high-DPI screens,
 // including during a deployment when an older stylesheet is still cached.
 canvas.style.width='100%';canvas.style.height='310px';canvas.style.display='block';canvas.style.touchAction='none';
 const controls=node('div');controls.className='hand-3d-controls';const play=node('button','Lire'),reset=node('button','Vue initiale'),range=node('input'),label=node('output'),trails=node('input'),trailLabel=node('label','Trajectoires des doigts');
 play.type=reset.type='button';range.type='range';range.min='0';range.max=String(Math.max(0,track.frames.length-1));range.step='1';range.value='0';range.setAttribute('aria-label','Image de la reconstruction 3D');trails.type='checkbox';trailLabel.prepend(trails);controls.append(play,reset,label,range,trailLabel);section.append(canvas,controls,node('p','Profondeur estimée par MediaPipe, sans caméra de profondeur. Vue centrée sur le poignet, unités normalisées : elle ne représente pas une mesure de distance en cm.'));parent.append(section);
 let azimuth=-.45,elevation=-.3,index=0,playing=false,raf=0,start=0,firstTime=0,pointer=null;
 const project=p=>{const x=p[0]*Math.cos(azimuth)+p[2]*Math.sin(azimuth),z=-p[0]*Math.sin(azimuth)+p[2]*Math.cos(azimuth);return [x,p[1]*Math.cos(elevation)-z*Math.sin(elevation),p[1]*Math.sin(elevation)+z*Math.cos(elevation)];};
 function draw(){
  const frame=track.frames[index],width=Math.max(260,canvas.clientWidth||600),height=310,dpr=Math.min(2,devicePixelRatio||1);canvas.width=width*dpr;canvas.height=height*dpr;const c=canvas.getContext('2d');c.scale(dpr,dpr);c.fillStyle='#f0f7f7';c.fillRect(0,0,width,height);label.textContent=`${frame?.time.toFixed(2)??'—'} s · image ${index+1}/${track.frames.length}`;
  const world=frame?.worldLandmarks,g=palmGeometry(world);if(!g){c.fillStyle='#60747d';c.font='15px system-ui';c.fillText('Repères 3D indisponibles pour cette image',14,35);return;}
  const wrist=world[0],factor=Math.min(width*.3,95)/g.span,origin=[width/2,height*.76];
  const projectPoint=(p,anchor=wrist)=>{const q=project([(p.x-anchor.x)*factor,(p.y-anchor.y)*factor,(p.z-anchor.z)*factor]);return [origin[0]+q[0],origin[1]+q[1],q[2]];};
  const points=world.map(p=>p&&[p.x,p.y,p.z].every(Number.isFinite)?projectPoint(p):null);
  if(trails.checked){c.strokeStyle='#6b9b9b55';c.lineWidth=1;for(let id=0;id<21;id++){c.beginPath();let started=false;for(let j=Math.max(0,index-30);j<=index;j++){const f=track.frames[j],p=f.worldLandmarks?.[id],w=f.worldLandmarks?.[0];if(!p||!w||![p.x,p.y,p.z,w.x,w.y,w.z].every(Number.isFinite)){started=false;continue;}const q=projectPoint(p,w);if(started)c.lineTo(q[0],q[1]);else c.moveTo(q[0],q[1]);started=true;}c.stroke();}}
  c.strokeStyle='#198e82';c.lineWidth=2;for(const[a,b]of CONNECTIONS){if(!points[a]||!points[b])continue;c.beginPath();c.moveTo(...points[a].slice(0,2));c.lineTo(...points[b].slice(0,2));c.stroke();}
  c.font='10px system-ui';points.map((p,id)=>({p,id})).filter(({p})=>p).sort((a,b)=>a.p[2]-b.p[2]).forEach(({p,id})=>{c.beginPath();c.arc(p[0],p[1],id===0||[5,9,13,17].includes(id)?4:3,0,Math.PI*2);c.fillStyle='#087f8c';c.fill();c.fillStyle='#173a46';c.fillText(String(id),p[0]+5,p[1]-4);});
  for(const[name,point]of [['C',g.center],['M',g.baseCenter]]){const p=projectPoint({x:point[0],y:point[1],z:point[2]});c.strokeStyle='#77529d';c.strokeRect(p[0]-4,p[1]-4,8,8);c.fillStyle='#77529d';c.fillText(name,p[0]+6,p[1]+10);}
  const center=projectPoint({x:g.center[0],y:g.center[1],z:g.center[2]});c.strokeStyle='#c92236';c.fillStyle='#c92236';c.lineWidth=2;c.font='bold 14px system-ui';
  for(const name of ['x','y','z']){const v=project(g[name].map(x=>x*factor*g.span*.7)),end=[center[0]+v[0],center[1]+v[1]];c.beginPath();c.moveTo(center[0],center[1]);c.lineTo(...end);c.stroke();c.fillText(name.toUpperCase(),end[0]+4,end[1]-4);}
 }
 function stop(){playing=false;cancelAnimationFrame(raf);play.textContent='Lire';}
 function tick(now){if(!playing)return;const time=firstTime+(now-start)/1000;while(index<track.frames.length-1&&track.frames[index+1].time<=time)index++;range.value=String(index);draw();if(index===track.frames.length-1){stop();return;}raf=requestAnimationFrame(tick);}
 play.onclick=()=>{if(playing){stop();return;}if(index===track.frames.length-1)index=0;playing=true;start=performance.now();firstTime=track.frames[index].time;play.textContent='Pause';raf=requestAnimationFrame(tick);};range.oninput=()=>{stop();index=Number(range.value);draw();};reset.onclick=()=>{azimuth=-.45;elevation=-.3;draw();};trails.onchange=draw;
 canvas.onpointerdown=e=>{pointer=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);};canvas.onpointermove=e=>{if(!pointer)return;azimuth+=(e.clientX-pointer[0])*.009;elevation=Math.max(-1.4,Math.min(1.4,elevation+(e.clientY-pointer[1])*.009));pointer=[e.clientX,e.clientY];draw();};canvas.onpointerup=canvas.onpointercancel=()=>{pointer=null;};canvas.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();azimuth+=e.key==='ArrowLeft'?-.1:e.key==='ArrowRight'?.1:0;elevation+=e.key==='ArrowUp'?-.1:e.key==='ArrowDown'?.1:0;draw();};
 const resize=new ResizeObserver(draw);resize.observe(canvas);draw();return()=>{stop();resize.disconnect();section.remove();};
}

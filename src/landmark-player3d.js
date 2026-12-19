const node=(tag,text)=>{const n=document.createElement(tag);if(text)n.textContent=text;return n;};
export function frameAtTime(times,time){
 let lo=0,hi=times.length;while(lo<hi){const mid=(lo+hi)>>1;if(times[mid]<=time)lo=mid+1;else hi=mid;}return Math.max(0,lo-1);
}
// Orbit, frame selection and timestamp-based replay follow the hand viewer.
export function createLandmarkPlayer(parent,{frames,title,description,drawFrame}){
 const section=node('section');section.className='landmark-view3d';section.append(node('h3',title));if(description)section.append(node('p',description));
 if(!frames.length){section.append(node('p','Aucune image exploitable.'));parent.append(section);return()=>section.remove();}
 const canvas=node('canvas');canvas.className='landmark-3d-canvas';canvas.tabIndex=0;canvas.setAttribute('role','img');canvas.setAttribute('aria-label',title);Object.assign(canvas.style,{width:'100%',height:'340px',display:'block',touchAction:'none'});
 const controls=node('div');controls.className='landmark-3d-controls';const play=node('button','Lire'),reset=node('button','Vue initiale'),previous=node('button','−1 image'),next=node('button','+1 image'),range=node('input'),label=node('output'),speed=node('select'),color=node('input'),colorLabel=node('label','Couleurs de mobilité');
 for(const b of [play,reset,previous,next])b.type='button';previous.setAttribute('aria-label','Image précédente');next.setAttribute('aria-label','Image suivante');
 range.type='range';range.min='0';range.max=String(frames.length-1);range.step='1';range.value='0';range.setAttribute('aria-label','Image de la reconstruction 3D');speed.setAttribute('aria-label','Vitesse de relecture');for(const value of [.25,.5,1]){const option=node('option',value+'×');option.value=String(value);speed.append(option);}speed.value='1';color.type='checkbox';colorLabel.prepend(color);
 controls.append(play,previous,next,reset,speed,label,range,colorLabel);section.append(canvas,controls);parent.append(section);
 const times=frames.map(f=>f.time);let index=0,azimuth=0,elevation=0,playing=false,raf=0,start=0,firstTime=0,pointer=null,disposed=false;
 function draw(){
  if(disposed)return;const width=Math.max(200,canvas.clientWidth||600),height=340,dpr=Math.min(2,devicePixelRatio||1);canvas.width=Math.round(width*dpr);canvas.height=height*dpr;const ctx=canvas.getContext('2d');ctx.scale(dpr,dpr);ctx.fillStyle='#f0f7f7';ctx.fillRect(0,0,width,height);
  const project=p=>{const x=p[0]*Math.cos(azimuth)+p[2]*Math.sin(azimuth),z=-p[0]*Math.sin(azimuth)+p[2]*Math.cos(azimuth);return[x,p[1]*Math.cos(elevation)-z*Math.sin(elevation),p[1]*Math.sin(elevation)+z*Math.cos(elevation)];};
  drawFrame(ctx,{frame:frames[index],index,width,height,project,color:color.checked});range.value=String(index);label.textContent=`${times[index].toFixed(2)} s · image ${index+1}/${frames.length}`;previous.disabled=index===0;next.disabled=index===frames.length-1;
 }
 function stop(){playing=false;cancelAnimationFrame(raf);play.textContent='Lire';}
 function tick(now){if(!playing||disposed)return;index=frameAtTime(times,firstTime+(now-start)/1000*Number(speed.value));draw();if(index>=frames.length-1){stop();return;}raf=requestAnimationFrame(tick);}
 play.onclick=()=>{if(playing){stop();return;}if(index===frames.length-1)index=0;playing=true;firstTime=times[index];start=performance.now();play.textContent='Pause';raf=requestAnimationFrame(tick);};
 const seek=i=>{stop();index=Math.max(0,Math.min(frames.length-1,i));draw();};range.oninput=()=>seek(Number(range.value));previous.onclick=()=>seek(index-1);next.onclick=()=>seek(index+1);speed.onchange=stop;reset.onclick=()=>{azimuth=elevation=0;draw();};color.onchange=draw;
 canvas.onpointerdown=e=>{pointer=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);};canvas.onpointermove=e=>{if(!pointer)return;azimuth+=(e.clientX-pointer[0])*.009;elevation=Math.max(-1.4,Math.min(1.4,elevation+(e.clientY-pointer[1])*.009));pointer=[e.clientX,e.clientY];draw();};canvas.onpointerup=canvas.onpointercancel=()=>{pointer=null;};
 canvas.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();azimuth+=e.key==='ArrowLeft'?-.1:e.key==='ArrowRight'?.1:0;elevation=Math.max(-1.4,Math.min(1.4,elevation+(e.key==='ArrowUp'?-.1:e.key==='ArrowDown'?.1:0)));draw();};
 const visibility=()=>{if(document.hidden)stop();};document.addEventListener('visibilitychange',visibility);const resize=new ResizeObserver(draw);resize.observe(canvas);draw();
 return()=>{disposed=true;stop();resize.disconnect();document.removeEventListener('visibilitychange',visibility);section.remove();};
}

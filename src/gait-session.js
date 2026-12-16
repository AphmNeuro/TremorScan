import {VideoSession} from './video.js?v=8';
// Reuse existing import, object-URL lifecycle and cancellation. The gait worker
// is independent of the tremor worker and retains only landmark coordinates.
export class GaitSession extends VideoSession{
 async analyzeSegment(start,end){
  const v=this.video;if(!v.requestVideoFrameCallback||!window.Worker||!window.createImageBitmap)throw Error('Ce navigateur ne permet pas cette analyse locale. Essayez Safari à jour ou Edge/Chrome sur ordinateur.');
  if(!(end>start&&end-start>=3&&end-start<=60&&start>=0&&end<=v.duration+.01))throw Error('Choisissez un segment de 3 à 60 secondes dans la vidéo.');
  this.cancelled=false;this.frames=[];v.pause();this.worker?.terminate();this.worker=new Worker(new URL('./gait-bootstrap.js?v=5',import.meta.url));
  await new Promise((resolve,reject)=>{const timeout=setTimeout(()=>fail(Error('Chargement du modèle trop long. Vérifiez la connexion puis réessayez.')),90000);const fail=e=>{clearTimeout(timeout);this.abort=null;this.worker?.terminate();this.worker=null;reject(e);};this.abort=()=>fail(Error('Analyse annulée.'));this.worker.onerror=()=>fail(Error('Impossible de démarrer le modèle local.'));this.worker.onmessage=({data})=>{if(data.type==='ready'){clearTimeout(timeout);this.abort=null;resolve();}else if(data.type==='error')fail(Error(data.message));};this.worker.postMessage({type:'init'});});
  if(this.cancelled)throw Error('Analyse annulée.');
  try{if(Math.abs(v.currentTime-start)>.001)await new Promise((resolve,reject)=>{let settled=false;const finish=error=>{if(settled)return;settled=true;clearTimeout(timeout);v.removeEventListener('seeked',done);this.abort=null;error?reject(error):resolve();},done=()=>finish();const timeout=setTimeout(()=>finish(Error('Impossible de rejoindre le début du segment.')),10000);this.abort=()=>finish(Error('Analyse annulée.'));v.addEventListener('seeked',done,{once:true});v.currentTime=start;});}catch(error){this.worker?.terminate();this.worker=null;throw error;}
  if(this.cancelled){this.worker?.terminate();this.worker=null;throw Error('Analyse annulée.');}
  const scale=Math.min(1,1536/Math.max(v.videoWidth,v.videoHeight)),canvas=document.createElement('canvas');canvas.width=Math.round(v.videoWidth*scale);canvas.height=Math.round(v.videoHeight*scale);const ctx=canvas.getContext('2d',{alpha:false});
  const previousControls=v.controls;v.controls=false;v.playbackRate=.25;
  return new Promise((resolve,reject)=>{let callback,finished=false,busy=false,last=-1,skipped=0,stall;
   const cleanup=()=>{clearTimeout(stall);if(callback)v.cancelVideoFrameCallback(callback);v.removeEventListener('ended',finish);document.removeEventListener('visibilitychange',visibility);v.pause();v.playbackRate=1;v.controls=previousControls;this.abort=null;this.worker?.terminate();this.worker=null;};
   const fail=e=>{if(finished)return;finished=true;cleanup();reject(e);};
   const finish=()=>{if(finished)return;if(busy){setTimeout(finish,15);return;}finished=true;cleanup();resolve({frames:this.frames,meta:{width:v.videoWidth,height:v.videoHeight,start,end,skipped,count:this.frames.length,model:'MediaPipe Pose Full float16 v1',cropStrategy:'adaptive body crop v1; full-frame audit every 1 s; tiled recovery every >=0.6 s; landmarks restored to original image',inputMaxSide:1536,modelInputMaxSide:768,inferenceTargetHz:30,timestampToleranceSeconds:.002}});};
   const kick=()=>{clearTimeout(stall);stall=setTimeout(()=>fail(Error('Lecture interrompue : gardez cette page au premier plan.')),30000);};
   const visibility=()=>{if(document.hidden)fail(Error('Analyse interrompue en arrière-plan. Relancez en gardant la page ouverte.'));};
   const play=()=>v.play().catch(()=>fail(Error('Lecture impossible : relancez l’analyse ou importez un MP4 H.264.')));
   this.abort=()=>fail(Error('Analyse annulée.'));this.worker.onerror=()=>fail(Error('Le traitement vidéo local a échoué.'));this.worker.onmessage=({data})=>{if(finished)return;if(data.type==='error'){fail(Error(data.message));return;}if(data.type!=='frame')return;busy=false;this.frames.push({t:data.t,p:data.p,people:data.people,crop:data.crop,trackingSource:data.trackingSource});this.onProgress({progress:(data.t-start)/(end-start),time:data.t,count:this.frames.length,p:data.p});kick();if(data.t>=end-.03)finish();else play();};
   const frame=async(_,metadata)=>{if(finished)return;callback=v.requestVideoFrameCallback(frame);const t=metadata.mediaTime;if(t>end+.01){finish();return;}if(t<start-.001||t<=last||t-last<1/30-.002)return;if(busy){skipped++;return;}last=t;busy=true;v.pause();kick();try{ctx.drawImage(v,0,0,canvas.width,canvas.height);const bitmap=await createImageBitmap(canvas);if(finished||this.cancelled){bitmap.close();return;}this.worker.postMessage({type:'frame',bitmap,time:t},[bitmap]);}catch(e){fail(Error('Décodage des images impossible : '+e.message));}};
   v.addEventListener('ended',finish,{once:true});document.addEventListener('visibilitychange',visibility);callback=v.requestVideoFrameCallback(frame);kick();play();
  });
 }
}

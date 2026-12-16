import {PoseLandmarker,FilesetResolver} from '../vendor/vision_bundle.mjs';
import {fullWindow,usableBody,restoreLandmarks,bodyWindow,discoveryWindows,sameBody} from './gait-crop.js';
let model,roi=null,clock=-1,lastAudit=-Infinity,lastDiscovery=-Infinity;
const inputCanvas=new OffscreenCanvas(1,1),inputContext=inputCanvas.getContext('2d',{alpha:false});
function infer(bitmap,window,time){
 const scale=Math.min(1,768/Math.max(window.width,window.height));
 inputCanvas.width=Math.max(1,Math.round(window.width*scale));inputCanvas.height=Math.max(1,Math.round(window.height*scale));
 inputContext.drawImage(bitmap,window.x,window.y,window.width,window.height,0,0,inputCanvas.width,inputCanvas.height);
 // Recovery passes need distinct MediaPipe timestamps; exported time stays the real media time.
 clock=Math.max(time*1000,clock+1);
 const result=model.detectForVideo(inputCanvas,clock);
 return result.landmarks.map(points=>restoreLandmarks(points,window,bitmap.width,bitmap.height));
}
function track(bitmap,time){
 const width=bitmap.width,height=bitmap.height,full=fullWindow(width,height);
 let poses=[],window=roi||full,source=roi?'crop':'full';
 // A periodic full-frame check retains rejection of multiple visible people.
 if(!roi||time-lastAudit>=1){
  poses=infer(bitmap,full,time);lastAudit=time;
  if(poses.length>1){roi=null;return {p:[],people:poses.length,crop:full,trackingSource:'multiple'};}
  if(poses.length===1&&usableBody(poses[0]))roi=bodyWindow(poses[0],width,height);
 }
 if(roi){window=roi;poses=infer(bitmap,window,time);source='crop';}
 if(poses.length!==1||!usableBody(poses[0])){
  if(source==='crop'){poses=infer(bitmap,full,time);lastAudit=time;window=full;source='full';}
  if(poses.length>1){roi=null;return {p:[],people:poses.length,crop:full,trackingSource:'multiple'};}
  if((poses.length!==1||!usableBody(poses[0]))&&time-lastDiscovery>=.6){
   lastDiscovery=time;const candidates=[];
   for(const tile of discoveryWindows(width,height)){
    const found=infer(bitmap,tile,time);
    if(found.length>1){roi=null;return {p:[],people:found.length,crop:tile,trackingSource:'multiple'};}
    if(found.length===1&&usableBody(found[0])&&!candidates.some(p=>sameBody(p.points,found[0],width,height)))candidates.push({points:found[0],window:tile});
   }
   if(candidates.length>1){roi=null;return {p:[],people:candidates.length,crop:full,trackingSource:'multiple'};}
   if(candidates.length===1){poses=[candidates[0].points];source='tiles';window=candidates[0].window;}
  }
 }
 const points=poses.length===1?poses[0]:[];
 roi=usableBody(points)?bodyWindow(points,width,height):null;
 return {p:points,people:poses.length,crop:window,trackingSource:source};
}
self.onmessage=async({data})=>{try{
 if(data.type==='init'){
  if(typeof OffscreenCanvas==='undefined')throw Error('OffscreenCanvas indisponible : mettez Safari à jour.');
  const canvas=new OffscreenCanvas(1,1);if(!canvas.getContext('webgl2'))throw Error('WebGL2 indisponible pour le traitement local.');
  const files=await FilesetResolver.forVisionTasks(new URL('../vendor/wasm/',import.meta.url).href);
  model=await PoseLandmarker.createFromOptions(files,{canvas,baseOptions:{modelAssetPath:new URL('../vendor/pose_landmarker_full.task',import.meta.url).href,delegate:'CPU'},runningMode:'VIDEO',numPoses:2,minPoseDetectionConfidence:.5,minPosePresenceConfidence:.5,minTrackingConfidence:.5,outputSegmentationMasks:false});
  self.postMessage({type:'ready'});
 }else if(data.type==='frame'){
  try{const tracked=track(data.bitmap,data.time),w=tracked.crop;tracked.crop={x:w.x/data.bitmap.width,y:w.y/data.bitmap.height,width:w.width/data.bitmap.width,height:w.height/data.bitmap.height};self.postMessage({type:'frame',t:data.time,...tracked});}finally{data.bitmap.close();}
 }
}catch(e){self.postMessage({type:'error',message:e.message||String(e)});}};

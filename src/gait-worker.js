import {PoseLandmarker,FilesetResolver} from '../vendor/vision_bundle.mjs';
let model;
self.onmessage=async({data})=>{try{
 if(data.type==='init'){
  if(typeof OffscreenCanvas==='undefined')throw Error('OffscreenCanvas indisponible : mettez Safari à jour.');
  const canvas=new OffscreenCanvas(1,1);if(!canvas.getContext('webgl2'))throw Error('WebGL2 indisponible pour le traitement local.');
  const files=await FilesetResolver.forVisionTasks(new URL('../vendor/wasm/',import.meta.url).href);
  model=await PoseLandmarker.createFromOptions(files,{canvas,baseOptions:{modelAssetPath:new URL('../vendor/pose_landmarker_full.task',import.meta.url).href,delegate:'CPU'},runningMode:'VIDEO',numPoses:2,minPoseDetectionConfidence:.5,minPosePresenceConfidence:.5,minTrackingConfidence:.5,outputSegmentationMasks:false});
  self.postMessage({type:'ready'});
 }else if(data.type==='frame'){
  try{const r=model.detectForVideo(data.bitmap,data.time*1000);self.postMessage({type:'frame',t:data.time,p:r.landmarks.length===1?r.landmarks[0]:[],people:r.landmarks.length});}finally{data.bitmap.close();}
 }
}catch(e){self.postMessage({type:'error',message:e.message||String(e)});}};

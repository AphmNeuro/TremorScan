// Camera-relative orientation, not a validated anatomical forearm joint angle.
import {palmPoseSeries} from './hand-pose3d.js?v=1';
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>Math.hypot(...a);
const unit=a=>norm(a)>1e-8?a.map(v=>v/norm(a)):null;
const xyz=p=>p&&[p.x,p.y,p.z].every(Number.isFinite)?[p.x,p.y,p.z]:null;
const degrees=r=>r*180/Math.PI;
const median=a=>a.slice().sort((a,b)=>a-b)[Math.floor(a.length/2)];
export function palmAxes(landmarks,width,height){
 const p=landmarks;if(![0,5,9,13,17].every(i=>p?.[i]&&Number.isFinite(p[i].x)&&Number.isFinite(p[i].y)))return null;
 const center=[0,5,9,13,17].reduce((a,i)=>[a[0]+p[i].x*width/5,a[1]+p[i].y*height/5],[0,0]);
 const x=[(p[5].x-p[17].x)*width,(p[5].y-p[17].y)*height],y=[(p[9].x-p[0].x)*width,(p[9].y-p[0].y)*height];
 if(Math.hypot(...x)<4||Math.hypot(...y)<8)return null;
 return {center,x,y};
}
export function palmOrientation(frame,width,height){
 const axes=palmAxes(frame.landmarks,width,height);
 const result={x:null,y:null,roll:null};
 if(axes){result.x=degrees(Math.atan2(axes.x[1],axes.x[0]));result.y=degrees(Math.atan2(axes.y[1],axes.y[0]));}
 const points=[0,5,9,13,17].map(i=>xyz(frame.worldLandmarks?.[i]));
 if(!axes||points.some(p=>!p))return result;
 const [w,i,m,r,l]=points,y=unit(sub(m,w)),widthVector=sub(i,l);
 if(!y)return result;
 const x=unit(sub(widthVector,y.map(v=>v*dot(widthVector,y))));
 const ref=unit(cross(y,[0,0,1]));
 // Reject collapsed palm geometry and a longitudinal axis pointing at camera.
 if(!x||!ref||norm(cross(y,[0,0,1]))<.3||norm(widthVector)/norm(sub(m,w))<.2)return result;
 const n1=unit(cross(sub(i,w),sub(m,w))),n2=unit(cross(sub(m,w),sub(l,w)));
 if(!n1||!n2||dot(n1,n2)<.8)return result;
 // Edge-on projections are insufficiently constrained by monocular tracking.
 const area=Math.abs(axes.x[0]*axes.y[1]-axes.x[1]*axes.y[0]);
 if(area/(Math.hypot(...axes.x)*Math.hypot(...axes.y))<.12)return result;
 result.roll=degrees(Math.atan2(dot(x,cross(y,ref)),dot(x,ref)));
 return result;
}
export function rotationSamples(frames,width,height){
 const keys=['x','y','roll'],out=Object.fromEntries(keys.map(k=>[k,[]])),state={};
 for(const f of frames){const angles=palmOrientation(f,width,height);for(const key of keys){
  const raw=angles[key],previous=state[key];let value=null;
  if(Number.isFinite(raw)&&Number.isFinite(f.time)){
   if(previous&&f.time>previous.t&&f.time-previous.t<=.15){let delta=(raw-previous.raw+540)%360-180;
    if(Math.abs(delta)<=60)value=previous.value+delta;
   }else value=raw;
  }
  out[key].push({t:f.time,v:value});
  if(value!==null)state[key]={t:f.time,raw,value};
 }}const pose=palmPoseSeries(frames,width,height);for(const key of ['roll','pitch','yaw'])out[key]=pose.poses.map(p=>({t:p.time,v:p.valid?p[key]:null,fitError:p.error??null,palmPoints:p.points||[],referenceTime:pose.reference?.time??null}));
 return out;
}
export function analyzeRotation(frames,width,height,band,count,analyzeSignal){
 const samples=rotationSamples(frames,width,height);
 return Object.entries(samples).map(([axis,series])=>{
  const coverage=series.filter(p=>Number.isFinite(p.v)).length/Math.max(1,count),analysis=analyzeSignal(series,band);
  // Angular signals share landmarks: no claim of independent anatomical votes.
  const accepted=coverage>=.75&&(analysis?.pair?.length===2||(analysis?.periodic&&!analysis.competing));
  const frequencies=accepted?(analysis.pair?analysis.pair.map(p=>p.frequency):[analysis.peak.frequency]):[];
  const amplitudes=frequencies.map(frequency=>({frequency,peakToPeakDeg:2*Math.SQRT2*Math.sqrt(analysis.spec.power.reduce((s,p,i)=>s+(Math.abs(analysis.spec.freq[i]-frequency)<=Math.max(.5,analysis.spec.resolution)?p*analysis.spec.binWidth:0),0))}));
  const baseline=median(series.filter(p=>Number.isFinite(p.v)).map(p=>p.v));
  return {axis,coverage,frequencies,amplitudes,amplitudePeakToPeakDeg:amplitudes[0]?.peakToPeakDeg??null,baseline:Number.isFinite(baseline)?baseline:null,samples:series,analysis,
   status:accepted?'Périodicité angulaire estimée':coverage<.75?'Orientation insuffisamment suivie':'Aucune périodicité angulaire suffisamment étayée'};
 });
}

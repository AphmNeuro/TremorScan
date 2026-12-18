// Descriptive 2-D motion after the existing face similarity stabilization.
// It is independent of spectral acceptance and is not a severity score.
const finite=Number.isFinite;
const quantile=(a,q)=>{if(!a.length)return null;const b=a.slice().sort((x,y)=>x-y),i=(b.length-1)*q,j=Math.floor(i);return b[j]+(b[Math.min(j+1,b.length-1)]-b[j])*(i-j);};
export const FACE_MOTION_PARAMETERS=Object.freeze({version:'face-motion-1',minimumSeconds:3,minimumSamples:32,minimumCoverage:.7,maxGapSeconds:.15,robustCapQuantile:.95,trendMethod:'Theil-Sen',maximumTrendSamples:64,minimumColorRangePercent:1});
export function faceMotion(stabilized,ids,{processedCount=0}={}){
 const frames=stabilized.filter(f=>finite(f.time)).slice().sort((a,b)=>a.time-b.time).filter((f,i,a)=>!i||f.time>a[i-1].time);
 const left=ids.indexOf(33),right=ids.indexOf(263),distances=frames.flatMap(f=>{const a=f.landmarks?.[left],b=f.landmarks?.[right];return a&&b?[Math.hypot(a.x-b.x,a.y-b.y)]:[];}).filter(d=>finite(d)&&d>=20);
 const referencePixels=quantile(distances,.5),duration=frames.length>1?frames.at(-1).time-frames[0].time:0;
 if(!referencePixels||duration<FACE_MOTION_PARAMETERS.minimumSeconds)return {points:[],reason:'Au moins 3 secondes de suivi et des repères oculaires suffisamment espacés sont nécessaires.'};
 const points=ids.map((id,index)=>{
  const rows=frames.flatMap(f=>{const p=f.landmarks?.[index];return p&&finite(p.x)&&finite(p.y)?[{t:f.time,x:p.x,y:p.y}]:[];}),coverage=rows.length/Math.max(1,frames.length,processedCount);let usableSeconds=0;
  const weights=rows.map((r,i)=>{const a=i?r.t-rows[i-1].t:0,b=i+1<rows.length?rows[i+1].t-r.t:0;if(a>0&&a<=.15)usableSeconds+=a;return ((a<=.15?a:0)+(b<=.15?b:0))/2;});
  if(rows.length<32||coverage<.7||usableSeconds<3)return {id,coverage,usableSeconds,rmsPixels:null,rmsPercent:null};
  const total=weights.reduce((a,b)=>a+b,0),t0=rows[0].t;
  // Robust linear trend: median pairwise slope on at most 64 distributed samples.
  // A single tracking error must not shift the trend for the entire recording.
  const sample=Array.from({length:Math.min(64,rows.length)},(_,i)=>rows[Math.round(i*(rows.length-1)/(Math.min(64,rows.length)-1))]);
  const residual=axis=>{const slopes=[];for(let i=0;i<sample.length;i++)for(let j=i+1;j<sample.length;j++)if(sample[j].t>sample[i].t)slopes.push((sample[j][axis]-sample[i][axis])/(sample[j].t-sample[i].t));const slope=quantile(slopes,.5)||0,center=quantile(rows.map(r=>r[axis]-slope*(r.t-t0)),.5);return rows.map(r=>r[axis]-center-slope*(r.t-t0));};
  const x=residual('x'),y=residual('y'),squared=x.map((v,i)=>v*v+y[i]*y[i]),cap=quantile(squared,.95),rmsPixels=Math.sqrt(squared.reduce((s,v,i)=>s+weights[i]*Math.min(v,cap),0)/total);
  return {id,coverage,usableSeconds,rmsPixels,rmsPercent:100*rmsPixels/referencePixels};
 });
 const values=points.map(p=>p.rmsPercent).filter(finite),colorMaximum=Math.max(1,quantile(values,.95)||0);
 return {points,referencePixels,duration,colorMaximum,parameters:FACE_MOTION_PARAMETERS,reason:values.length?'':'Suivi insuffisant pour quantifier la mobilité locale.'};
}
export function heatColor(value,maximum){
 if(!finite(value))return '#a6b0b7';const t=Math.max(0,Math.min(1,value/Math.max(1,maximum)));
 const stops=[[40,96,164],[38,164,159],[242,203,65],[204,47,45]],index=Math.min(2,Math.floor(t*3)),f=t*3-index;
 return '#'+stops[index].map((c,i)=>Math.round(c+(stops[index+1][i]-c)*f).toString(16).padStart(2,'0')).join('');
}
export function motionCSV(maps,tutorial=false){
 const rows=[['face_id','landmark_id','motion_rms_px','motion_rms_percent_eye_distance','tracking_fraction','usable_seconds','reference_eye_distance_px','color_maximum_percent','tutorial','method']];
 for(const {id,motion}of maps)for(const p of motion.points)rows.push([id,p.id,p.rmsPixels,p.rmsPercent,p.coverage,p.usableSeconds,motion.referencePixels,motion.colorMaximum,tutorial,JSON.stringify(motion.parameters)]);
 return '\ufeff'+rows.map(r=>r.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\r\n');
}

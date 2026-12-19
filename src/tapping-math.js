export const TAPPING_PARAMETERS=Object.freeze({version:'index-thumb-1',maximumGapSeconds:.15,minimumProminence:.04,minimumPeriodSeconds:.16,minimum3DFraction:.8});
const finite=Number.isFinite;
const quantile=(a,q)=>{if(!a.length)return null;const b=a.slice().sort((x,y)=>x-y),i=(b.length-1)*q,j=Math.floor(i);return b[j]+(b[Math.min(j+1,b.length-1)]-b[j])*(i-j);};
const mean=a=>a.length?a.reduce((s,v)=>s+v,0)/a.length:null;
const distance=(a,b)=>a&&b&&[a.x,a.y,a.z,b.x,b.y,b.z].every(finite)?Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z):null;
const pixel=(p,width,height)=>p&&finite(p.x)&&finite(p.y)?{x:p.x*width,y:p.y*height,z:0}:null;
export function tappingSignals(frames,width,height,{start=0,end=Infinity,processedCount=null}={}){
 const selected=frames.filter(f=>finite(f.time)&&f.time>=start&&f.time<=end);
 if(selected.some((f,i)=>i&&f.time<=selected[i-1].time))throw Error('Horodatages non croissants.');
 const model=selected.map(f=>({width:distance(f.worldLandmarks?.[5],f.worldLandmarks?.[17]),gap:distance(f.worldLandmarks?.[4],f.worldLandmarks?.[8])}));
 const worldCount=model.filter(p=>p.width>.005&&finite(p.gap)).length,use3D=worldCount/Math.max(1,selected.length)>=.8;
 const widths=selected.map((f,i)=>use3D?model[i].width:distance(pixel(f.landmarks?.[5],width,height),pixel(f.landmarks?.[17],width,height))).filter(x=>finite(x)&&x>(use3D?.005:5));
 const reference=quantile(widths,.5);
 const samples=selected.map((f,i)=>{
  const p=f.landmarks?.[8],w=f.landmarks?.[0],world=f.worldLandmarks,gap=use3D?model[i].gap:distance(pixel(f.landmarks?.[4],width,height),pixel(p,width,height));
  return {t:f.time,v:reference&&finite(gap)&&(!use3D||model[i].width>.005)?gap/reference:null,x:p&&w&&finite(p.x)&&finite(w.x)?((p.x-w.x)*width):null,y:p&&w&&finite(p.y)&&finite(w.y)?((p.y-w.y)*height):null,z:use3D&&world?.[8]&&world?.[0]&&finite(world[8].z)&&finite(world[0].z)&&reference?(world[8].z-world[0].z)/reference:null};
 });
 const valid=samples.filter(p=>finite(p.v)),coverage=valid.length/Math.max(1,processedCount??samples.length);let usableSeconds=0;
 for(let i=1;i<samples.length;i++)if(finite(samples[i].v)&&finite(samples[i-1].v)&&samples[i].t-samples[i-1].t<=.15)usableSeconds+=samples[i].t-samples[i-1].t;
 return {samples,reference,basis:use3D?'model3d':'projected2d',coverage:Math.min(1,coverage),usableSeconds};
}
export function detectTappingClosures(samples){
 if(samples.some((p,i)=>!finite(p.t)||(i&&p.t<=samples[i-1].t)))return {closures:[],prominence:.04,reason:'Horodatages invalides.'};
 const dt=quantile(samples.slice(1).map((p,i)=>p.t-samples[i].t),.5);if(!dt||1/dt<12)return {closures:[],prominence:.04,reason:'Cadence vidéo insuffisante pour proposer des cycles.'};
 const runs=[[]];for(const p of samples){if(!finite(p.v)){if(runs.at(-1).length)runs.push([]);continue;}const run=runs.at(-1);if(run.length&&p.t-run.at(-1).t>.15)runs.push([]);runs.at(-1).push(p);}
 const closures=[];let prominence=.04;
 for(const run of runs){if(run.length<8)continue;
  const smoothed=run.map((p,i)=>({...p,v:i>0&&i<run.length-1?quantile([run[i-1].v,p.v,run[i+1].v],.5):p.v}));
  const noise=quantile(run.map((p,i)=>Math.abs(p.v-smoothed[i].v)),.75)||0,threshold=Math.max(.04,4*noise);prominence=Math.max(prominence,threshold);
  if(quantile(run.map(p=>p.v),.95)-quantile(run.map(p=>p.v),.05)<Math.max(.05,threshold*1.5))continue;
  let low=smoothed[0],high=low,direction=0;
  for(const p of smoothed){
   if(direction<=0){if(p.v<low.v)low=p;if(p.v-low.v>=threshold){const i=run.findIndex(q=>q.t===low.t),refined=run.slice(Math.max(0,i-1),i+2).reduce((a,b)=>b.v<a.v?b:a);if(!closures.length||refined.t-closures.at(-1).t>.04)closures.push({t:refined.t,source:'automatic'});direction=1;high=p;}}
   else{if(p.v>high.v)high=p;if(high.v-p.v>=threshold){direction=-1;low=p;}}
  }
 }const periods=closures.slice(1).map((e,i)=>e.t-closures[i].t);if(periods.length&&quantile(periods,.5)<.16)return {closures:[],prominence,reason:'Cycles trop rapides pour les critères de cette version ; aucun ralentissement artificiel calculé.'};
 return {closures,prominence,reason:''};
}
export function tappingMetrics(signal,closures){
 const events=closures.filter(e=>finite(e.t)).slice().sort((a,b)=>a.t-b.t).filter((e,i,a)=>!i||e.t-a[i-1].t>=.08),cycles=[];
 for(let i=1;i<events.length;i++){
  const start=events[i-1].t,end=events[i].t,rows=signal.samples.filter(p=>p.t>=start-1e-6&&p.t<=end+1e-6);
  if(end-start<.16||rows.length<4||rows.some(p=>!finite(p.v))||rows.some((p,j)=>j&&p.t-rows[j-1].t>.15))continue;
  const interior=rows.slice(1,-1);if(!interior.length)continue;const peak=interior.reduce((a,b)=>b.v>a.v?b:a),amplitude=Math.max(0,quantile(rows.map(p=>p.v),.95)-(rows[0].v+rows.at(-1).v)/2);
  if(amplitude<.01||peak.v-Math.max(rows[0].v,rows.at(-1).v)<.01)continue;
  cycles.push({start,peak:peak.t,end,duration:end-start,amplitude,openingSpeed:(peak.v-rows[0].v)/(peak.t-start),closingSpeed:(peak.v-rows.at(-1).v)/(end-peak.t),source:events[i-1].source==='automatic'&&events[i].source==='automatic'?'automatic':'corrected'});
 }
 const periods=cycles.map(c=>c.duration),amps=cycles.map(c=>c.amplitude),average=mean(periods),cv=a=>a.length>=3&&mean(a)>0?100*Math.sqrt(a.reduce((s,v)=>s+(v-mean(a))**2,0)/(a.length-1))/mean(a):null;
 const n=Math.floor(cycles.length/3),first=cycles.slice(0,n),last=cycles.slice(-n),change=key=>n>=2?100*(quantile(last.map(c=>c[key]),.5)-quantile(first.map(c=>c[key]),.5))/quantile(first.map(c=>c[key]),.5):null;
 const prolonged=cycles.filter(c=>c.duration>Math.max(1.5,2.5*(quantile(periods,.5)||0)));
 return {closures:events,cycles,cadenceHz:average>0?1/average:null,meanAmplitude:mean(amps),meanOpeningSpeed:mean(cycles.map(c=>c.openingSpeed)),meanClosingSpeed:mean(cycles.map(c=>c.closingSpeed)),periodCV:cv(periods),amplitudeCV:cv(amps),amplitudeChangePercent:change('amplitude'),durationChangePercent:change('duration'),prolongedIntervals:prolonged};
}

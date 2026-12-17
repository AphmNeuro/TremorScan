import {prepare,quantile,mean} from './gait-math.js?v=dynamic1';
import {welch,peaks} from './spectrum.js';
export const DYNAMIC_PARAMETERS={version:'dynamic-1.0',visibility:.6,presence:.6,maxGap:.12,coverage:.7,frequencyBand:[.2,5],minimumContinuousSeconds:6,minimumCycles:3};
const ids=Array.from({length:33},(_,i)=>i),finite=Number.isFinite;
const mid=(a,b)=>a&&b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2}:null;
const angle=(a,b,c)=>{if(!a||!b||!c)return null;const u=[a.x-b.x,a.y-b.y],v=[c.x-b.x,c.y-b.y],n=Math.hypot(...u)*Math.hypot(...v);return n>1?Math.acos(Math.max(-1,Math.min(1,(u[0]*v[0]+u[1]*v[1])/n)))*180/Math.PI:null;};
export function oscillationFrequency(series,hz){
 const runs=[[]];for(const p of series){if(!finite(p.v)){if(runs.at(-1).length)runs.push([]);}else runs.at(-1).push(p);}
 const run=runs.sort((a,b)=>b.length-a.length)[0]||[],duration=run.length>1?run.at(-1).t-run[0].t:0;
 const unavailable=reason=>({value:null,reason,spectrum:null,duration});
 if(!hz||hz<8||duration<6)return unavailable('Au moins 6 s continues et 8 images/s sont nécessaires.');
 const values=run.map(p=>p.v),center=mean(values),rms=Math.sqrt(mean(values.map(v=>(v-center)**2)));
 if(rms<.05)return unavailable('Oscillation insuffisamment distincte du bruit de suivi.');
 const seconds=Math.min(10,duration),spec=welch(values,hz,seconds),low=Math.max(.2,3/seconds),high=Math.min(5,.4*hz);
 if(!spec||high<=low)return unavailable('Bande fréquentielle insuffisante.');
 const found=peaks(spec,low,high),p=found[0],bandPower=spec.power.reduce((s,v,i)=>s+(spec.freq[i]>=low&&spec.freq[i]<=high?v:0),0);
 const concentration=p&&bandPower?spec.power.reduce((s,v,i)=>s+(Math.abs(spec.freq[i]-p.frequency)<=Math.max(spec.resolution,.15)?v:0),0)/bandPower:0;
 const stable=p?spec.windows.filter(w=>{const q=peaks({...spec,power:w.power},low,high)[0];return q&&q.snr>=6&&Math.abs(q.frequency-p.frequency)<=Math.max(.15,spec.resolution);}).length/spec.windows.length:0;
 const competing=found.some((q,i)=>i>0&&q.power>=(p?.power||0)*.75);
 const periodic=p&&p.snr>=8&&concentration>=.45&&stable>=.65&&!competing&&p.frequency*duration>=3;
 return {value:periodic?p.frequency:null,reason:periodic?'Pic périodique repéré, sans confiance statistique calibrée.':'Pas de fréquence dominante suffisamment nette et stable.',spectrum:spec,duration,band:[low,high],resolution:spec.resolution,stability:stable};
}
export function analyzeDynamic(raw,meta){
 const clean=raw.map(f=>({...f,p:f.people===1?f.p:[]})),grid=prepare(clean,meta.width,meta.height,ids,0),rows=grid.frames;
 const widths=rows.map(f=>f.p[11]&&f.p[12]?Math.hypot(f.p[11].x-f.p[12].x,f.p[11].y-f.p[12].y):null).filter(v=>finite(v)&&v>1);
 const shoulderWidth=widths.length>0&&widths.length>=rows.length*.7?quantile(widths,.5):null;
 const series={},definitions={},quality=[],metrics=[];
 const addSeries=(key,label,unit,definition,values)=>{series[key]=values;definitions[key]={label,unit,definition};};
 const markers={pelvis:['Bassin',[23,24]],shoulders:['Épaules',[11,12]],head:['Tête (nez)',[0]],wrist_G:['Poignet gauche',[15]],wrist_D:['Poignet droit',[16]],knee_G:['Genou gauche',[25]],knee_D:['Genou droit',[26]],ankle_G:['Cheville gauche',[27]],ankle_D:['Cheville droite',[28]]};
 const positions={};
 for(const [key,[label,points]]of Object.entries(markers)){
  const xy=rows.map(f=>points.length===2?mid(f.p[points[0]],f.p[points[1]]):f.p[points[0]]||null);positions[key]=xy;
  const coverage=xy.filter(Boolean).length/Math.max(1,rows.length);quality.push({key,label,coverage});
  for(const [axis,direction]of [['x','latéral'],['y','vertical']]){
   const base=xy.filter(Boolean).map(p=>p[axis]),center=base.length?quantile(base,.5):0;
   for(const normalized of [false,true]){const unit=normalized?'% largeur épaules':'pixels',name=`${key}_${axis}${normalized?'_relative':''}`;
    addSeries(name,`${label} · déplacement ${direction}${normalized?' relatif':''}`,unit,axis==='x'?'Mouvement droite–gauche par rapport à la position médiane dans la vidéo.':'Mouvement haut–bas dans l’image ; ce n’est pas le mouvement avant–arrière.',xy.map((p,i)=>({t:rows[i].t,v:p&&(!normalized||shoulderWidth)?(p[axis]-center)*(axis==='y'?-1:1)*(normalized?100/shoulderWidth:1):null})));
   }
  }
 }
 const trunk=rows.map((f,i)=>{const a=positions.shoulders[i],b=positions.pelvis[i];return {t:f.t,v:a&&b&&Math.hypot(a.x-b.x,a.y-b.y)>1?Math.atan2(a.x-b.x,b.y-a.y)*180/Math.PI:null};});
 addSeries('trunk','Inclinaison latérale du tronc','°','Angle de l’axe bassin–épaules par rapport à la verticale de l’image ; une caméra inclinée peut le biaiser.',trunk);
 for(const [key,label,a,b]of [['shoulder_tilt','Inclinaison des épaules',11,12],['pelvis_tilt','Inclinaison du bassin',23,24]])addSeries(key,label,'°','Différence de hauteur entre le côté droit et le côté gauche, vue de face ; positif si le repère anatomique droit est plus bas.',rows.map(f=>({t:f.t,v:f.p[a]&&f.p[b]&&Math.abs(f.p[b].x-f.p[a].x)>1?Math.atan2(f.p[b].y-f.p[a].y,Math.abs(f.p[b].x-f.p[a].x))*180/Math.PI:null})));
 for(const [side,h,k,a,s,e,w]of [['G',23,25,27,11,13,15],['D',24,26,28,12,14,16]])for(const [key,label,points]of [[`knee_angle_${side}`,`Angle 2D genou ${side}`,[h,k,a]],[`elbow_angle_${side}`,`Angle 2D coude ${side}`,[s,e,w]]])addSeries(key,label,'°','Angle apparent entre les segments dans l’image de face ; il ne mesure pas une flexion hors du plan de la caméra.',rows.map(f=>({t:f.t,v:angle(...points.map(id=>f.p[id]))})));
 for(const [key,values]of Object.entries(series)){
  const d=definitions[key],valid=values.filter(p=>finite(p.v)),coverage=valid.length/Math.max(1,values.length),enough=coverage>=.7&&valid.length>=8;
  const vs=valid.map(p=>p.v),center=vs.length?mean(vs):0;
  let usableSeconds=0;for(let i=1;i<values.length;i++)if(finite(values[i-1].v)&&finite(values[i].v))usableSeconds+=values[i].t-values[i-1].t;
  let frequency=enough?(key.endsWith('_relative')?metrics.find(m=>m.key===key.replace('_relative','')).frequency:oscillationFrequency(values,grid.hz)):{value:null,reason:'Suivi insuffisant.',spectrum:null};
  if(key.endsWith('_relative')&&frequency.spectrum&&shoulderWidth){const factor=(100/shoulderWidth)**2;frequency={...frequency,spectrum:{...frequency.spectrum,power:frequency.spectrum.power.map(p=>p*factor),windows:frequency.spectrum.windows.map(w=>({...w,power:w.power.map(p=>p*factor)}))}};}
  const value=enough?{mean:center,amplitude:quantile(vs,.95)-quantile(vs,.05),rms:Math.sqrt(mean(vs.map(v=>(v-center)**2)))}:{mean:null,amplitude:null,rms:null};
  metrics.push({key,...d,...value,coverage,usableSeconds,frequency,reason:enough?'':'Au moins 70 % du passage et 8 observations exploitables sont nécessaires.'});
 }
 return {metrics,series,definitions,quality,meta:{...meta,observedHz:grid.hz,shoulderWidthPixels:shoulderWidth,parameters:DYNAMIC_PARAMETERS},frames:raw};
}
export function dynamicCSV(result,trial){
 const cell=v=>'"'+String(v??'').replaceAll('"','""')+'"',rows=[['type','trial_id','condition','front_foot','label','key','time_s','value','unit','coverage','details']];
 const row=(type,key='',time='',value='',unit='',coverage='',details='')=>[type,trial.id,trial.condition,trial.frontFoot,trial.label,key,time,value,unit,coverage,details];
 rows.push(row('parameters','','','','','',JSON.stringify({...result.meta,trial:{state:trial.state,eyes:trial.eyes,tutorial:trial.tutorial??false}})));
 for(const m of result.metrics){for(const measure of ['mean','amplitude','rms'])rows.push(row('metric',m.key+'_'+measure,'',m[measure],m.unit,m.coverage,m.definition+' '+m.reason));rows.push(row('frequency',m.key,'',m.frequency.value,'Hz',m.coverage,JSON.stringify({reason:m.frequency.reason,band:m.frequency.band,resolution:m.frequency.resolution,continuousSeconds:m.frequency.duration,stability:m.frequency.stability})));rows.push(row('metric',m.key+'_usable_seconds','',m.usableSeconds,'s',m.coverage));}
 for(const [key,values]of Object.entries(result.series))for(const p of values)rows.push(row('series',key,p.t,p.v,result.definitions[key].unit));
 for(const f of result.frames)rows.push(row('raw_landmarks','',f.t,'','normalized image','',JSON.stringify({people:f.people,p:f.p,crop:f.crop,trackingSource:f.trackingSource})));
 
 return '\ufeff'+rows.map(r=>r.map(cell).join(',')).join('\r\n');
}

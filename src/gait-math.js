// GaitScan V1: descriptive 2-D kinematics. No diagnostic classifier.
export const PARAMS=Object.freeze({version:'gait-1.1-counts',globalEventMergeSeconds:.12,visibility:.6,presence:.6,maxGap:.12,smoothingSeconds:.10,minAutoHz:12,minCyclesCV:5,minStepsCV:10,minArmCycles:3});
export const IDS=[11,12,13,14,15,16,23,24,25,26,27,28,29,30,31,32];
export const SIDES={G:{shoulder:11,elbow:13,wrist:15,hip:23,knee:25,ankle:27,heel:29,toe:31},D:{shoulder:12,elbow:14,wrist:16,hip:24,knee:26,ankle:28,heel:30,toe:32}};
export const finite=Number.isFinite;
export const mean=a=>a.length?a.reduce((s,v)=>s+v,0)/a.length:null;
export function quantile(a,q){if(!a.length)return null;const b=[...a].sort((x,y)=>x-y),i=(b.length-1)*q,j=Math.floor(i);return b[j]+(b[Math.min(j+1,b.length-1)]-b[j])*(i-j);}
export function stats(a,minCV=PARAMS.minCyclesCV){a=a.filter(finite);const n=a.length,m=mean(a),sd=n>1?Math.sqrt(a.reduce((s,x)=>s+(x-m)**2,0)/(n-1)):null;return {n,mean:m,sd,cv:n>=minCV&&m>1e-8?100*sd/m:null};}
export function asymmetry(d,g){return finite(d)&&finite(g)&&d>=0&&g>=0&&(d+g)/2>1e-6?100*Math.abs(d-g)/((d+g)/2):null;}
export function validPoint(p){return Boolean(p&&finite(p.x)&&finite(p.y)&&p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1&&(p.visibility??0)>=PARAMS.visibility&&(p.presence??1)>=PARAMS.presence);}
export function prepare(frames,width,height,ids=IDS,smoothingSeconds=PARAMS.smoothingSeconds){
 const sorted=frames.filter(f=>finite(f.t)).slice().sort((a,b)=>a.t-b.t).filter((f,i,a)=>!i||f.t>a[i-1].t);
 if(sorted.length<3)return {frames:[],hz:null,raw:sorted};
 const steps=sorted.slice(1).map((f,i)=>f.t-sorted[i].t),dt=Math.max(1/60,quantile(steps,.5)),out=[];let j=0;
 for(let t=sorted[0].t;t<=sorted.at(-1).t+1e-6;t+=dt){while(j+1<sorted.length-1&&sorted[j+1].t<t)j++;const a=sorted[j],b=sorted[j+1],fraction=(t-a.t)/(b.t-a.t),p=[];
  for(const id of ids){const x=a.p?.[id],y=b.p?.[id];if(!validPoint(x)||!validPoint(y)||b.t-a.t>PARAMS.maxGap){p[id]=null;continue;}p[id]={x:(x.x+(y.x-x.x)*fraction)*width,y:(x.y+(y.y-x.y)*fraction)*height};}
  out.push({t,p});
 }
 // Centered 100-ms moving mean, confined to each continuous valid run.
 const radius=Math.floor(smoothingSeconds/(2*dt));
 const smoothed=out.map((f,i)=>{const p=[];for(const id of ids){if(!f.p[id]){p[id]=null;continue;}const neighbors=[f.p[id]];for(const direction of [-1,1])for(let n=1;n<=radius;n++){const q=out[i+direction*n]?.p[id];if(!q)break;neighbors.push(q);}p[id]={x:mean(neighbors.map(q=>q.x)),y:mean(neighbors.map(q=>q.y))};}return {t:f.t,p};});
 return {frames:smoothed,hz:1/dt,raw:sorted,medianStep:dt};
}
const midpoint=(a,b)=>a&&b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2}:null;
const angle=(a,b,c)=>{if(!a||!b||!c)return null;const u={x:a.x-b.x,y:a.y-b.y},v={x:c.x-b.x,y:c.y-b.y},n=Math.hypot(u.x,u.y)*Math.hypot(v.x,v.y);return n>1?Math.acos(Math.max(-1,Math.min(1,(u.x*v.x+u.y*v.y)/n)))*180/Math.PI:null;};
const signed=(a,b)=>a&&b&&Math.hypot(a.x,a.y)>1&&Math.hypot(b.x,b.y)>1?Math.atan2(a.x*b.y-a.y*b.x,a.x*b.x+a.y*b.y)*180/Math.PI:null;
export function trajectories(prepared){
 const series={trunk:[]};for(const side of ['G','D'])for(const name of ['arm','wrist','hip','knee','ankle','speed'])series[`${name}_${side}`]=[];
 for(const f of prepared.frames){const p=f.p,hips=midpoint(p[23],p[24]),shoulders=midpoint(p[11],p[12]);series.trunk.push({t:f.t,v:hips&&shoulders?Math.atan2(shoulders.x-hips.x,hips.y-shoulders.y)*180/Math.PI:null});
  for(const [side,k]of Object.entries(SIDES)){const sh=p[k.shoulder],el=p[k.elbow],hi=p[k.hip],wr=p[k.wrist];const arm=sh&&el&&hi?signed({x:el.x-sh.x,y:el.y-sh.y},{x:hi.x-sh.x,y:hi.y-sh.y}):null;
   const hip=angle(sh,hi,p[k.knee]),knee=angle(hi,p[k.knee],p[k.ankle]);
   for(const [name,v]of Object.entries({arm,wrist:wr&&sh?wr.x-sh.x:null,hip:hip===null?null:180-hip,knee:knee===null?null:180-knee,ankle:angle(p[k.knee],p[k.ankle],p[k.toe])}))series[`${name}_${side}`].push({t:f.t,v});
  }
 }
 for(const [side,k]of Object.entries(SIDES)){const rows=prepared.frames;for(const name of ['shoulder','elbow','wrist','hip','knee','ankle','heel','toe']){const values=rows.map((f,i)=>{const a=rows[i-1],b=rows[i+1];return {t:f.t,v:a?.p[k[name]]&&f.p[k[name]]&&b?.p[k[name]]?Math.hypot(b.p[k[name]].x-a.p[k[name]].x,b.p[k[name]].y-a.p[k[name]].y)/(b.t-a.t):null};});series[`speed_${name}_${side}`]=values;if(name==='wrist')series[`speed_${side}`]=values;}}
 return series;
}
export function extrema(samples,kind='max',prominence=0,minSeparation=.35){
 const found=[];for(let i=1;i<samples.length-1;i++){const a=samples[i-1],b=samples[i],c=samples[i+1];if(![a.v,b.v,c.v].every(finite))continue;const peak=kind==='max'?b.v>=a.v&&b.v>c.v:b.v<=a.v&&b.v<c.v;if(!peak)continue;
  const left=[],right=[];for(let j=i-1;j>=0&&b.t-samples[j].t<=.4;j--){if(!finite(samples[j].v))break;left.push(samples[j].v);}for(let j=i+1;j<samples.length&&samples[j].t-b.t<=.4;j++){if(!finite(samples[j].v))break;right.push(samples[j].v);}if(!left.length||!right.length)continue;
  const height=kind==='max'?Math.min(b.v-Math.min(...left),b.v-Math.min(...right)):Math.min(Math.max(...left)-b.v,Math.max(...right)-b.v);if(height<prominence)continue;
  if(found.length&&b.t-found.at(-1).t<minSeparation){if(kind==='max'?b.v>found.at(-1).v:b.v<found.at(-1).v)found[found.length-1]=b;}else found.push(b);
 }return found;
}
export function autoEvents(prepared,view,direction=1){
 if(view!=='profile'||prepared.hz<PARAMS.minAutoHz)return [];
 const events=[];
 for(const [side,k]of Object.entries(SIDES)){
  const usable=prepared.frames.map(f=>({t:f.t,hip:midpoint(f.p[23],f.p[24]),heel:f.p[k.heel],toe:f.p[k.toe]}));
  const lengths=prepared.frames.map(f=>f.p[k.hip]&&f.p[k.ankle]?Math.hypot(f.p[k.hip].x-f.p[k.ankle].x,f.p[k.hip].y-f.p[k.ankle].y):null).filter(finite),scale=quantile(lengths,.5);if(!scale)continue;
  for(const [type,point,kind]of [['contact','heel','max'],['off','toe','min']]){const samples=usable.map(f=>({t:f.t,v:f.hip&&f[point]?direction*(f[point].x-f.hip.x)/scale:null}));
   // Sign changes of relative velocity (= extrema) with minimum excursion.
   for(const peak of extrema(samples,kind,.055,.35))events.push({id:`auto-${side}-${type}-${peak.t.toFixed(5)}`,side,type,t:peak.t,source:'auto'});
  }
 }return events.sort((a,b)=>a.t-b.t);
}
export function cleanEvents(events,start,end){return events.filter(e=>['D','G'].includes(e.side)&&['contact','off'].includes(e.type)&&finite(e.t)&&e.t>=start&&e.t<=end).slice().sort((a,b)=>a.t-b.t);}
export function cyclesFrom(events,side){const contacts=events.filter(e=>e.side===side&&e.type==='contact'),out=[];for(let i=0;i<contacts.length-1;i++){const a=contacts[i].t,b=contacts[i+1].t,inside=events.filter(e=>e.side===side&&e.type==='off'&&e.t>a&&e.t<b);if(b-a>=.3&&b-a<=5&&inside.length===1)out.push({start:a,off:inside[0].t,end:b,stance:inside[0].t-a,swing:b-inside[0].t,cycle:b-a});}return out;}
function supportIn(cycle,left,right){const knots=[cycle.start,cycle.end,...left.flatMap(c=>[c.start,c.off,c.end]),...right.flatMap(c=>[c.start,c.off,c.end])].filter(t=>t>=cycle.start&&t<=cycle.end).sort((a,b)=>a-b);let single=0,double=0,covered=0;for(let i=1;i<knots.length;i++){const t=(knots[i-1]+knots[i])/2,dt=knots[i]-knots[i-1],l=left.find(c=>t>=c.start&&t<c.end),r=right.find(c=>t>=c.start&&t<c.end);if(!l||!r)continue;covered+=dt;const n=Number(t<l.off)+Number(t<r.off);if(n===1)single+=dt;if(n===2)double+=dt;}return covered>=cycle.cycle-1e-6?{single,double}:null;}
export function speedFromDistance(distance,first,last){return finite(distance)&&distance>0&&finite(first)&&finite(last)&&last>first?distance/(last-first):null;}
// Global means do not require correct left/right labels or complete stance cycles.
// Merge only virtually simultaneous detections; never invent missing steps.
export function countingEvents(events,start,end,minCount=2){
 const unique=type=>{const out=[];for(const e of events.filter(e=>e.type===type&&finite(e.t)&&e.t>=start&&e.t<=end).slice().sort((a,b)=>a.t-b.t))if(!out.length||e.t-out.at(-1).t>=PARAMS.globalEventMergeSeconds)out.push(e);return out;};
 const contacts=unique('contact'),offs=unique('off');
 return contacts.length>=minCount?{events:contacts,type:'contact'}:offs.length>=minCount?{events:offs,type:'off'}:{events:contacts,type:'contact'};
}
export function homography(points,length,width){
 if(points.length!==4||!points.every(p=>finite(p.x)&&finite(p.y))||!(length>0&&width>0))throw Error('Quatre points et deux dimensions positives sont requis.');
 const crosses=points.map((a,i)=>{const b=points[(i+1)%4],c=points[(i+2)%4];return (b.x-a.x)*(c.y-b.y)-(b.y-a.y)*(c.x-b.x);});if(crosses.some(x=>Math.abs(x)<1e-6)||!crosses.every(x=>Math.sign(x)===Math.sign(crosses[0])))throw Error('Repères au sol croisés, trop alignés ou trop proches. Reprenez un rectangle bien visible.');
 const world=[[0,0],[length,0],[length,width],[0,width]],matrix=[];
 const area=Math.abs(points.reduce((sum,p,i)=>sum+p.x*points[(i+1)%4].y-p.y*points[(i+1)%4].x,0))/2;
 if(area<.001||points.some((p,i)=>Math.hypot(p.x-points[(i+1)%4].x,p.y-points[(i+1)%4].y)<.01))throw Error('Rectangle trop petit ou aplati dans l’image : reprenez la calibration.');
 points.forEach((p,i)=>{const [u,v]=world[i];matrix.push([p.x,p.y,1,0,0,0,-u*p.x,-u*p.y,u],[0,0,0,p.x,p.y,1,-v*p.x,-v*p.y,v]);});
 for(let i=0;i<8;i++){let pivot=i;for(let j=i+1;j<8;j++)if(Math.abs(matrix[j][i])>Math.abs(matrix[pivot][i]))pivot=j;[matrix[i],matrix[pivot]]=[matrix[pivot],matrix[i]];const divisor=matrix[i][i];if(Math.abs(divisor)<1e-9)throw Error('Calibration instable : changez les repères au sol.');for(let k=i;k<9;k++)matrix[i][k]/=divisor;for(let j=0;j<8;j++)if(j!==i){const ratio=matrix[j][i];for(let k=i;k<9;k++)matrix[j][k]-=ratio*matrix[i][k];}}
 return [...matrix.map(row=>row[8]),1];
}
export function project(h,p){const d=h[6]*p.x+h[7]*p.y+h[8];return Math.abs(d)>1e-8?{x:(h[0]*p.x+h[1]*p.y+h[2])/d,y:(h[3]*p.x+h[4]*p.y+h[5])/d}:null;}
export function analyzeGait(frames,meta,events,options={}){
 const start=options.start??frames[0]?.t??0,end=options.end??frames.at(-1)?.t??0,prepared=prepare(frames.filter(f=>f.t>=start&&f.t<=end),meta.width,meta.height),series=trajectories(prepared),ordered=cleanEvents(events,start,end),contacts=ordered.filter(e=>e.type==='contact'),cycles={G:cyclesFrom(ordered,'G'),D:cyclesFrom(ordered,'D')},metrics=[];
 if(options.view&&options.view!=='profile')for(const [key,rows]of Object.entries(series))if(/^(arm_|wrist_|hip_|knee_|ankle_)/.test(key))for(const row of rows)row.v=null;
 const add=(key,label,value,unit='',n=null,reason='',side='')=>{metrics.push({key,label,value:finite(value)?value:null,unit,n,reason:finite(value)?'':reason,side});};
 const stat=(key,label,values,unit,reason,side='',minCV=PARAMS.minCyclesCV)=>{const s=stats(values,minCV);add(key,label,s.mean,unit,s.n,reason,side);add(key+'_sd',label+' · dispersion (écart-type)',s.sd,unit,s.n,'Au moins deux observations requises.',side);add(key+'_cv',label+' · variabilité (CV)',s.cv,'%',s.n,`Au moins ${minCV} observations et une moyenne positive sont requises.`,side);return s;};
 const counted=countingEvents(ordered,start,end),countLabel=counted.type==='contact'?'contacts':'décollements';
 add('duration','Durée du segment',end-start,'s');add('steps','Pas repérés',counted.events.length,'pas');
 Object.assign(metrics.at(-1),{method:counted.type,note:`Comptage des ${countLabel}, sans imposer l’alternance droite/gauche. Les détections espacées de moins de 0,12 s sont regroupées ; aucun pas manquant n’est ajouté.`});
 const stepIntervals={G:[],D:[]};for(let i=1;i<contacts.length;i++){const a=contacts[i-1],b=contacts[i],d=b.t-a.t;if(a.side!==b.side&&d>=.15&&d<=3)stepIntervals[b.side].push(d);}
 const countedSpan=counted.events.at(-1)?.t-counted.events[0]?.t;
 add('cadence','Cadence moyenne estimée',counted.events.length>=2&&countedSpan>0?60*(counted.events.length-1)/countedSpan:null,'pas/min',counted.events.length,'Au moins deux contacts ou deux décollements distincts sont requis.');
 Object.assign(metrics.at(-1),{method:counted.type,note:`60 × (N − 1) / durée du premier au dernier événement : ${counted.events.length} ${countLabel}. Des pas non repérés peuvent sous-estimer cette cadence ; vérifiez la frise.`});
 const averages={};for(const side of ['G','D']){averages[side]={};averages[side].step=stat('step_'+side,'Durée du pas',stepIntervals[side],'s','Deux contacts alternés requis.',side,PARAMS.minStepsCV).mean;
  const c=cycles[side];for(const [key,label]of [['cycle','Durée du cycle'],['stance','Temps d’appui'],['swing','Temps d’oscillation']]){averages[side][key]=stat(key+'_'+side,label,c.map(x=>x[key]),'s','Deux contacts du même côté et un seul décollement intermédiaire requis.',side).mean;if(key!=='cycle')stat(key+'_pct_'+side,label+' (% du cycle)',c.map(x=>100*x[key]/x.cycle),'%','Cycle complet contact–décollement–contact requis.',side);}
  for(const [key,label]of [['single','Simple appui'],['double','Double appui']]){const supports=c.map(x=>({cycle:x,...(supportIn(x,cycles.G,cycles.D)||{})})).filter(x=>finite(x[key]));stat(key+'_'+side,label,supports.map(x=>x[key]),'s','Événements cohérents des deux côtés sur tout le cycle requis.',side);stat(key+'_pct_'+side,label+' (% du cycle)',supports.map(x=>100*x[key]/x.cycle.cycle),'%','Cycle bilatéral complet requis.',side);}
 }
 add('mean_speed','Vitesse moyenne sur distance mesurée',speedFromDistance(options.distance,options.firstPass,options.lastPass),'m/s',1,'Distance réelle et deux instants de passage distincts requis.');
 const a=options.firstPass,b=options.lastPass;
 const passCovered=finite(a)&&finite(b)&&a>=start&&b<=end&&b>a;
 const passCount=countingEvents(ordered.filter(e=>e.t>a),a,b,2),n=passCount.events.length;
 const estimate=passCovered&&n>=1&&finite(options.distance)&&options.distance>0?options.distance/n:null;
 add('mean_step_estimated','Longueur moyenne du pas estimée (A–B)',estimate,'m/pas',n,'Distance positive, passages A/B dans le segment et au moins un contact ou deux décollements requis.');
 Object.assign(metrics.at(-1),{method:passCount.type,note:`Distance A–B / ${n} ${passCount.type==='contact'?'contacts':'décollements'} dans ]A, B], sans exigence d’alternance droite/gauche. Approximation sensible aux pas partiels et aux événements manquants ; ne fournit pas les longueurs individuelles droite/gauche.`});
 let h=null;try{if(options.calibration?.points?.length===4)h=homography(options.calibration.points,options.calibration.length,options.calibration.width);}catch(e){add('calibration','Calibration au sol',null,'',0,e.message);}
 const contactAt=e=>{let best=null;for(const f of frames)if(!best||Math.abs(f.t-e.t)<Math.abs(best.t-e.t))best=f;const p=best?.p?.[SIDES[e.side].heel];return best&&Math.abs(best.t-e.t)<=PARAMS.maxGap&&validPoint(p)&&h?project(h,p):null;};
 const distanceSets={G:{step:[],stride:[],width:[]},D:{step:[],stride:[],width:[]}};
 contacts.forEach((e,i)=>{const p=contactAt(e),previous=contacts[i-1],last=contacts.slice(0,i).reverse().find(x=>x.side===e.side);if(!p)return;if(previous&&previous.side!==e.side){const q=contactAt(previous);if(q){distanceSets[e.side].step.push(Math.abs(p.x-q.x));distanceSets[e.side].width.push(Math.abs(p.y-q.y));}}if(last){const q=contactAt(last);if(q)distanceSets[e.side].stride.push(Math.abs(p.x-q.x));}});
 for(const side of ['G','D'])for(const [key,label]of [['step','Longueur du pas'],['stride','Longueur de l’enjambée'],['width','Largeur du pas']])averages[side]['distance_'+key]=stat('distance_'+key+'_'+side,label,distanceSets[side][key],'m',h?'Talons visibles au contact requis ; vérifiez les événements.':'Calibration du sol par quatre points requise.',side,key==='step'?PARAMS.minStepsCV:PARAMS.minCyclesCV).mean;
 const isProfile=options.view==='profile';for(const side of ['G','D']){
  for(const [name,label,unit]of [['arm','Balancement du bras','°'],['wrist','Déplacement horizontal poignet–épaule','pixels'],['hip','Flexion projetée de hanche','°'],['knee','Flexion projetée de genou','°'],['ankle','Angle interne projeté de cheville','°']]){const values=series[name+'_'+side].map(x=>x.v).filter(finite),permitted=isProfile;const amplitude=values.length>=12&&permitted?quantile(values,.95)-quantile(values,.05):null;add(name+'_amplitude_'+side,label+' · amplitude P95–P5',amplitude,unit,values.length,permitted?'Repères masqués ou trop peu d’images exploitables.':'Mesure sagittale : utilisez une vue de profil.',side);if(name==='arm')averages[side].arm=amplitude;}
  const arm=series['arm_'+side],values=arm.map(x=>x.v).filter(finite),range=values.length?quantile(values,.95)-quantile(values,.05):0,peaks=extrema(arm,'max',Math.max(1,range*.2),.4),periods=peaks.slice(1).map((x,i)=>x.t-peaks[i].t),s=stats(periods),sufficient=isProfile&&range>=3&&periods.length>=PARAMS.minArmCycles&&s.mean>0&&s.sd/s.mean<.3&&values.length/Math.max(1,arm.length)>=.8;
  add('arm_frequency_'+side,'Fréquence de balancement du bras',sufficient?1/s.mean:null,'Hz',periods.length,'Profil, amplitude ≥ 3°, trois cycles réguliers et suivi ≥ 80 % requis.',side);
  const angular=arm.slice(1).map((x,i)=>finite(x.v)&&finite(arm[i].v)?Math.abs(x.v-arm[i].v)/(x.t-arm[i].t):null).filter(finite);add('arm_angular_speed_'+side,'Vitesse angulaire moyenne absolue du bras',sufficient?mean(angular):null,'°/s',angular.length,'Cycles de balancement suffisants requis.',side);
  const speeds=series['speed_'+side].map(x=>x.v).filter(finite);add('wrist_speed_'+side,'Vitesse projetée moyenne du poignet',speeds.length>=12?mean(speeds):null,'pixels/s',speeds.length,'Poignet masqué ou suivi trop bref.',side);
  for(const [name,label]of Object.entries({shoulder:'épaule',elbow:'coude',hip:'hanche',knee:'genou',ankle:'cheville',heel:'talon',toe:'avant-pied'})){const values=series[`speed_${name}_${side}`].map(x=>x.v).filter(finite);add(`speed_${name}_${side}`,`Vitesse projetée moyenne · ${label}`,values.length>=12?mean(values):null,'pixels/s',values.length,`${label} masqué ou suivi trop bref.`,side);}
 }
 const trunk=series.trunk.map(x=>x.v).filter(finite);add('trunk_mean','Inclinaison projetée moyenne du tronc',mean(trunk),'°',trunk.length,'Épaules et hanches visibles requises.');add('trunk_amplitude','Inclinaison du tronc · amplitude P95–P5',trunk.length>=12?quantile(trunk,.95)-quantile(trunk,.05):null,'°',trunk.length,'Suivi du tronc trop bref.');
 for(const [key,label]of [['arm','Balancement des bras'],['step','Durée des pas'],['cycle','Durée des cycles'],['stance','Temps d’appui'],['swing','Temps d’oscillation'],['distance_step','Longueur des pas'],['distance_stride','Longueur des enjambées']])add('asymmetry_'+key,'Asymétrie · '+label,asymmetry(averages.D[key],averages.G[key]),'%',null,'Deux valeurs positives exploitables, avec moyenne non quasi nulle, requises.');
 const quality=IDS.map(id=>({id,coverage:frames.filter(f=>validPoint(f.p?.[id])).length/Math.max(1,frames.length)}));
 const visibleMetrics=options.spatialEnabled===false?metrics.filter(m=>!m.key.startsWith('distance_')&&!m.key.startsWith('asymmetry_distance')&&m.key!=='calibration'):metrics;
 return {metrics:visibleMetrics,series,events:ordered,prepared,quality,cycles,options:{...options,start,end},params:PARAMS};
}

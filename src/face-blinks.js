const median=a=>a.slice().sort((x,y)=>x-y)[Math.floor(a.length/2)];
export function detectClosures(samples){
 const valid=samples.filter(p=>Number.isFinite(p.v)&&Number.isFinite(p.t));if(valid.some((p,i)=>i&&p.t<=valid[i-1].t)||valid.length<20)return {events:[],usableSeconds:0,rate:null};
 const sorted=valid.map(p=>p.v).sort((a,b)=>a-b),baseline=sorted[Math.floor(sorted.length*.8)];
 if(baseline<.08)return {events:[],usableSeconds:0,rate:null};
 let start=null,last=null,usableSeconds=0,armed=false;const events=[],intervals=[];
 for(const p of samples){if(!Number.isFinite(p.v)||!Number.isFinite(p.t)||last===null||p.t-last>.12||p.t<=last){start=null;armed=false;}else {usableSeconds+=p.t-last;intervals.push([last,p.t]);}
 if(Number.isFinite(p.v)&&Number.isFinite(p.t)){if(p.v>baseline*.8){if(start!==null){const duration=p.t-start;if(duration>=.06&&duration<=.8)events.push({start,end:p.t,duration});}start=null;armed=true;}else if(p.v<baseline*.55&&armed&&start===null)start=p.t;last=p.t;}else last=null;}
 return {events,intervals,usableSeconds,rate:usableSeconds>=6?events.length*60/usableSeconds:null,baseline};
}
export function faceBlinks(track,ids,width,height){
 const at=new Map(ids.map((id,i)=>[id,i]));const eyes=[[33,at.has(133)?133:173,159,145,161,163],[263,at.has(362)?362:398,386,374,388,390]].map(([a,b,c,d,e,f])=>detectClosures(track.frames.map(frame=>{const p=id=>frame.landmarks[at.get(id)],dist=(x,y)=>x&&y?Math.hypot((x.x-y.x)*width,(x.y-y.y)*height):NaN;const span=dist(p(a),p(b));return {t:frame.time,v:span>=8?(dist(p(c),p(d))+dist(p(e),p(f)))/(2*span):null};})));
 const pairs=[],used=new Set();for(const r of eyes[0].events){const i=eyes[1].events.findIndex((l,i)=>!used.has(i)&&Math.max(l.start,r.start)<=Math.min(l.end,r.end));if(i>=0){used.add(i);pairs.push(r);}}
 let duration=0,i=0,j=0;const left=eyes[0].intervals||[],right=eyes[1].intervals||[];while(i<left.length&&j<right.length){const [a,b]=left[i],[c,d]=right[j];duration+=Math.max(0,Math.min(b,d)-Math.max(a,c));if(b<=d)i++;else j++;}return {eyes,bilateral:pairs.length,rate:duration>=6?pairs.length*60/duration:null,duration};
}
export function regionalFrequency(results,ids){const set=new Set(ids),votes=[];for(const r of results)for(const c of r.frequencyContributors||[])if(r.region!=='head'&&r.frequencies?.some(f=>Math.abs(f-c.frequency)<.05)&&c.pointIds.filter(id=>set.has(id)).length>=2)votes.push(c.frequency);if(!votes.length)return null;const m=median(votes);return votes.every(v=>Math.abs(v-m)<=.4)?m:null;}
// Textual eye labels may display two accepted components without averaging them
// into a fabricated frequency or assigning a shared head signal to an eyelid.
export function eyelidFrequencies(results,ids,region){
 const set=new Set(ids),votes=[];
 for(const r of results){if(r.region==='head')continue;for(const f of r.frequencies||[]){
  if(!Number.isFinite(f))continue;
  const local=(r.frequencyContributors||[]).some(c=>Math.abs(c.frequency-f)<.05&&c.pointIds.filter(id=>set.has(id)).length>=2);
  if(r.region===region||local)votes.push(f);
 }}
 const groups=[];for(const f of votes.sort((a,b)=>a-b)){const group=groups.at(-1);if(group&&f-group[0]<=.4)group.push(f);else groups.push([f]);}
 return groups.length<=2?groups.map(median):[];
}
export const meanEventHz=ratePerMinute=>Number.isFinite(ratePerMinute)?ratePerMinute/60:null;

export function clinicalCSV(maps,tutorial=false){const rows=[['face_id','measure','region','count','rate_per_min','usable_seconds','frequency_hz','baseline_ear','close_ratio','reopen_ratio','min_closure_s','max_closure_s','max_gap_s','tutorial','event_start_s','event_end_s','mean_event_rate_hz']];for(const m of maps){const b=m.blinks;rows.push([m.id,'bilateral_blinks','both',b.bilateral,b.rate,b.duration,'','',.55,.8,.06,.8,.12,tutorial,'','',meanEventHz(b.rate)]);b.eyes.forEach((e,i)=>rows.push([m.id,'eye_closures',i?'left':'right',e.events.length,e.rate,e.usableSeconds,'',e.baseline,.55,.8,.06,.8,.12,tutorial,'','',meanEventHz(e.rate)]));b.eyes.forEach((e,i)=>e.events.forEach(event=>rows.push([m.id,'closure_event',i?'left':'right','','','','','','','','','','',tutorial,event.start,event.end])));for(const r of m.regions)for(const f of r.frequencies?.length?r.frequencies:[r.frequency])rows.push([m.id,'regional_oscillation',r.key,'','','',f,'','','','','','',tutorial]);}return '\uFEFF'+rows.map(row=>[...row,...Array(Math.max(0,rows[0].length-row.length)).fill('')].map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\r\n');}

export function pointFrequencies(regions){const votes=new Map();for(const region of regions){if(!Number.isFinite(region.frequency))continue;for(const id of new Set(region.ids)){if(!votes.has(id))votes.set(id,[]);votes.get(id).push(region.frequency);}}return new Map([...votes].map(([id,fs])=>{const f=median(fs);return[id,fs.every(v=>Math.abs(v-f)<=.4)?f:null];}));}

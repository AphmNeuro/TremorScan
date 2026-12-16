import {PARAMS} from './gait-math.js?v=6';
const cell=v=>'"'+String(v??'').replaceAll('"','""')+'"';
export function gaitCSV(result,raw,meta){
 const head=['record_type','trial_id','trial_label','state','view','direction','file_name','pose_start_s','pose_end_s','distance_m','pass_a_s','pass_b_s','key','side','time_s','value','unit','n','sd','cv_percent','reason','source','data'];
 const base=[meta.id,meta.label,meta.state,result.options.view,result.options.direction,meta.fileName,result.options.start,result.options.end,result.options.distance,result.options.firstPass,result.options.lastPass];
 const row=(type,key='',side='',time='',value='',unit='',n='',sd='',cv='',reason='',source='',data='')=>[type,...base,key,side,time,value,unit,n,sd,cv,reason,source,data];
 const rows=[head,row('parameters','','','','','','','','','','',JSON.stringify({algorithm:PARAMS,tutorial:Boolean(meta.tutorial),video:meta.video,calibration:result.options.calibration,manualReviewRequired:true,angleConvention:'2D projected; hip/knee flexion=180-internal; ankle=internal; arm=upper-arm vs torso; trunk=vs image vertical'}))];
 for(const m of result.metrics)rows.push(row('metric',m.key,m.side,'',m.value,m.unit,m.n,'','',m.note||m.reason,m.method||''));
 for(const e of result.events)rows.push(row('event',e.type,e.side,e.t,'','s','','','','',e.source));
 for(const [key,series]of Object.entries(result.series))for(const p of series)rows.push(row('series',key,'',p.t,p.v,key.startsWith('speed')?'pixels/s':key.startsWith('wrist')?'pixels':'deg'));
 for(const f of raw){rows.push(row('raw_landmarks','','',f.t,'','','','','',f.people===1?'':'No unique person','',JSON.stringify(f.p)));if(f.crop)rows.push(row('crop_window','','',f.t,'','normalized image','','','','',f.trackingSource,JSON.stringify(f.crop)));}
 return '\ufeff'+rows.map(r=>r.map(cell).join(',')).join('\r\n');
}

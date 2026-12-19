import {plot} from './charts.js?v=pose3d1';
import {csv,download} from './export.js?v=tutorial1';
import {appendHand3D} from './hand-view3d.js?v=1';
const labels={roll:'Rotation autour de l’axe longitudinal Y — estimation 3D',pitch:'Bascule autour de l’axe transversal X — estimation 3D',yaw:'Rotation autour de la normale Z — estimation 3D',y:'Orientation Y — plan de l’image',x:'Orientation X — plan de l’image'};
const node=(tag,text)=>{const n=document.createElement(tag);if(text)n.textContent=text;return n;};
export function rotationCSV(data){
 const rows=[['record_type','hand_id','axis','time_s','angle_unwrapped_deg','frequency_hz','amplitude_deg_peak_to_peak_band_limited','coverage','band_low_hz','band_high_hz','status','tutorial','reference','palm_fit_relative_rms','palm_landmark_ids','reference_time_s','angle_definition']];
 for(const r of data.results)for(const a of r.rotation||[]){
  const reference=['roll','pitch','yaw'].includes(a.axis)?'mediapipe_world_camera_relative_not_forearm_joint':'image_pixels_aspect_corrected';
  for(const component of a.amplitudes?.length?a.amplitudes:[{}])rows.push(['summary',r.id,a.axis,'','',component.frequency,component.peakToPeakDeg,a.coverage,...(a.analysis?.band||data.meta.band||['','']),a.status,data.meta.tutorial??false,reference]);
  for(const p of a.samples)rows.push(['sample',r.id,a.axis,p.t,p.v,'','',a.coverage,'','',Number.isFinite(p.v)?'valid':'missing',data.meta.tutorial??false,reference,p.fitError,p.palmPoints?.join(';'),p.referenceTime,['roll','pitch','yaw'].includes(a.axis)?'relative_rotation_vector_projection':'unwrapped_image_orientation']);
 }return csv(rows.map(row=>[...row,...Array(Math.max(0,rows[0].length-row.length)).fill('')]));
}
export function appendRotation(card,result,data){
 const section=node('section');section.className='rotation-result';
 section.append(node('h3','Rotation de la main'),node('p','Axes rouges : X transversal, Y longitudinal, Z normal à la paume. Orientation estimée sur cinq repères de paume, avec exclusion d’un repère incohérent si nécessaire. Les angles sont relatifs à une pose de référence ; ils ne mesurent pas isolément la pronation–supination de l’avant-bras.'));const cleanup=[];
 const track=data.tracks.find(t=>t.id===result.id);if(track)cleanup.push(appendHand3D(section,track));
 for(const key of ['roll','pitch','yaw','y','x']){
  const a=result.rotation?.find(a=>a.axis===key);if(!a)continue;
  const group=node('div');group.className='rotation-axis';group.append(node('h4',labels[key]));
  const text=a.frequencies.length?a.amplitudes.map(p=>`${p.frequency.toFixed(1)} Hz · ${p.peakToPeakDeg.toFixed(1)}° crête à crête`).join(' ; '):'Fréquence non déterminée';
  group.append(node('strong',text),node('p',`${a.status}. Orientation disponible sur ${Math.round(a.coverage*100)} % des images traitées.`));
  if(a.frequencies.length===2)group.append(node('p','Deux composantes angulaires présentes ; une relation harmonique reste possible.'));
  if(a.analysis){const details=node('details'),box=node('div'),c=node('canvas'),s=node('canvas');box.className='chart';details.append(node('summary','Voir l’angle et son spectre'));c.setAttribute('aria-label',labels[key]+' au cours du temps');c.setAttribute('role','img');s.setAttribute('aria-label','Spectre angulaire '+key);s.setAttribute('role','img');
   const g=a.analysis.grid;box.append(c,node('p','Variation angulaire autour de la médiane de la portion continue affichée. Les lacunes prolongées sont exclues.'),s,node('p','Spectre de l’orientation ; les fréquences sont recherchées dans la bande sélectionnée.'));details.append(box);group.append(details);
   const center=g.values.slice().sort((x,y)=>x-y)[Math.floor(g.values.length/2)];cleanup.push(plot(c,g.times,g.values.map(v=>v-center),{ylabel:'Angle (°)'}));
   const ids=a.analysis.spec.freq.map((f,i)=>f>=a.analysis.band[0]&&f<=a.analysis.band[1]?i:-1).filter(i=>i>=0);cleanup.push(plot(s,ids.map(i=>a.analysis.spec.freq[i]),ids.map(i=>a.analysis.spec.power[i]),{xlabel:'Fréquence (Hz)',ylabel:'Puissance (°²/Hz)',markers:a.frequencies}));
  }section.append(group);
 }
 section.append(node('p','Amplitude issue de la puissance autour du pic, équivalente à une sinusoïde. Les rotations hors plan sont estimées par le modèle 3D ; occultations, main sur la tranche et mouvement de caméra peuvent fausser le résultat.'));const button=node('button','Exporter les angles (CSV)');button.type='button';button.onclick=()=>download(rotationCSV({...data,results:[result]}),`tremorscan-rotation-main-${result.id}.csv`);section.append(button);card.append(section);return cleanup;
}

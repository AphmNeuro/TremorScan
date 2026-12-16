// Existing amplitude fits use a 1 cm reference. Scale once, without re-running inference.
export function calibrateResults(data,{enabled=false,diameterCm=null}={}){
 if(enabled&&!(Number.isFinite(diameterCm)&&diameterCm>=.1&&diameterCm<=10))throw Error('Diamètre invalide.');
 return {...data,meta:{...data.meta,calibration:{enabled,diameterCm:enabled?diameterCm:null}},results:data.results.map(r=>({...r,amplitudes:enabled?r.amplitudes?.map(a=>({...a,peakToPeak:a.peakToPeak*diameterCm})):null}))};
}

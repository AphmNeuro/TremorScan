import{welch,peaks,quantile}from'./spectrum.js';

// Four-second Hann windows, 50% overlap. Never bridge missing runs or long gaps.
export function tappingSpectrum(samples){
 const empty=reason=>({frequency:null,freq:[],windows:[],band:null,reason});
 if(samples.some((p,i)=>!Number.isFinite(p.t)||(i&&p.t<=samples[i-1].t)))return empty('Horodatages invalides.');
 const dt=samples.slice(1).map((p,i)=>p.t-samples[i].t),median=quantile(dt,.5),fs=Math.min(120,1/quantile(dt,.9));
 if(!median||!Number.isFinite(fs)||fs<8)return empty('Échantillonnage insuffisant pour le spectrogramme.');
 const limit=Math.min(.15,2.6*median),runs=[[]];
 for(const p of samples){if(!Number.isFinite(p.v)){if(runs.at(-1).length)runs.push([]);continue;}if(runs.at(-1).length&&p.t-runs.at(-1).at(-1).t>limit)runs.push([]);runs.at(-1).push(p);}
 const windows=[];let template=null;
 for(const run of runs){
  if(run.length<2||run.at(-1).t-run[0].t<4)continue;
  const values=[];let j=0;
  for(let t=run[0].t;t<=run.at(-1).t+1e-8;t+=1/fs){while(j+1<run.length-1&&run[j+1].t<t)j++;const a=run[j],b=run[j+1];values.push(a.v+(b.v-a.v)*(t-a.t)/(b.t-a.t));}
  const s=welch(values,fs,4);if(!s)continue;template=s;
  windows.push(...s.windows.map(w=>({...w,time:run[0].t+w.time})));
 }
 if(!template||!windows.length)return empty('Au moins 4 s de suivi continu sont nécessaires au spectrogramme.');
 const low=.5,high=Math.min(6,.4*fs),inBand=template.freq.map((f,i)=>f>=low&&f<=high?i:-1).filter(i=>i>=0);
 const periodic=s=>{const p=peaks(s,low,high)[0];return p&&p.snr>=8&&p.concentration>=.35&&p.power*s.resolution>1e-5?p:null;};
 const power=template.power.map((_,i)=>windows.reduce((sum,w)=>sum+w.power[i],0)/windows.length),overall=periodic({...template,power});
 for(const w of windows)w.frequency=periodic({...template,power:w.power})?.frequency??null;
 const agreement=overall?windows.filter(w=>w.frequency!==null&&Math.abs(w.frequency-overall.frequency)<=.5).length/windows.length:0;
 return{frequency:overall&&agreement>=.5?overall.frequency:null,band:[low,high],resolution:template.resolution,fs,
  freq:inBand.map(i=>template.freq[i]),windows:windows.map(w=>({...w,power:inBand.map(i=>w.power[i])})),reason:''};
}

export function drawTappingSpectrogram(canvas,result,start,end){
 const draw=()=>{
  const width=canvas.clientWidth||600,height=260,dpr=Math.min(devicePixelRatio||1,2);
  canvas.width=width*dpr;canvas.height=height*dpr;const c=canvas.getContext('2d');c.scale(dpr,dpr);
  const l=48,t=20,w=width-64,h=190;
  c.fillStyle='#192e38';c.fillRect(l,t,w,h);c.fillStyle='#a5bcc7';c.font='11px system-ui';
  if(!result.windows.length){c.fillText('Spectrogramme indisponible',l+8,t+28);return;}
  const [lo,hi]=result.band,X=x=>l+(x-start)/(end-start)*w,Y=f=>t+h-(f-lo)/(hi-lo)*h;
  const max=Math.max(...result.windows.flatMap(win=>win.power),1e-30),df=result.freq[1]-result.freq[0];
  for(const win of result.windows){
   const left=Math.max(start,win.time-1),right=Math.min(end,win.time+1);
   for(let i=0;i<result.freq.length;i++){
    const level=Math.max(0,Math.min(1,(10*Math.log10(Math.max(win.power[i],1e-30)/max)+40)/40));
    c.fillStyle=`hsl(${240-240*level} 80% ${12+45*level}%)`;
    const top=Y(Math.min(hi,result.freq[i]+df/2)),bottom=Y(Math.max(lo,result.freq[i]-df/2));
    c.fillRect(X(left),top,Math.max(1,X(right)-X(left)),Math.max(1,bottom-top));
   }
   if(win.frequency!==null){c.strokeStyle='#ffed72';c.lineWidth=2;c.beginPath();c.moveTo(X(left),Y(win.frequency));c.lineTo(X(right),Y(win.frequency));c.stroke();}
  }
  c.fillStyle='#a5bcc7';for(let i=0;i<=4;i++){const f=lo+(hi-lo)*i/4;c.fillText(f.toFixed(1),5,Y(f)+3);const time=start+(end-start)*i/4;c.fillText(time.toFixed(1),X(time)-8,232);}
  c.fillText('Fréquence (Hz)',l,12);c.fillText('Temps (s)',width/2-25,254);
 };
 draw();const resize=new ResizeObserver(draw);resize.observe(canvas);return()=>resize.disconnect();
}

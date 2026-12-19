// Five palm landmarks determine rigid orientation; articulated fingers are not rigid anchors.
export const PALM_IDS=[0,5,9,13,17];
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const norm=a=>Math.hypot(...a);
const scale=(a,s)=>a.map(v=>v*s);
const unit=a=>norm(a)>1e-10?scale(a,1/norm(a)):null;
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const mean=ps=>[0,1,2].map(k=>ps.reduce((s,p)=>s+p[k],0)/ps.length);
const point=p=>p&&[p.x,p.y,p.z].every(Number.isFinite)?[p.x,p.y,p.z]:null;
export function palmGeometry(landmarks){
 const points=PALM_IDS.map(i=>point(landmarks?.[i]));if(points.some(p=>!p))return null;
 const center=mean(points),baseCenter=mean(points.slice(1)),y=unit(sub(baseCenter,points[0]));if(!y)return null;
 const width=[0,1,2].map(k=>points.slice(1).reduce((s,p,i)=>s+p[k]*(1.5-i),0));
 const x=unit(sub(width,scale(y,dot(width,y))));if(!x)return null;
 const z=unit(cross(x,y)),span=norm(sub(baseCenter,points[0]));
 if(!z||span<.005||span>.3||norm(sub(points[1],points[4]))/span<.2)return null;
 return {points,center,baseCenter,x,y,z,span};
}
function largestEigenvector(matrix){
 const a=matrix.map(r=>r.slice()),v=Array.from({length:4},(_,i)=>Array.from({length:4},(_,j)=>+(i===j)));
 for(let iter=0;iter<60;iter++){
  let p=0,q=1;for(let i=0;i<4;i++)for(let j=i+1;j<4;j++)if(Math.abs(a[i][j])>Math.abs(a[p][q])){p=i;q=j;}
  if(Math.abs(a[p][q])<1e-14)break;
  const angle=.5*Math.atan2(2*a[p][q],a[q][q]-a[p][p]),c=Math.cos(angle),s=Math.sin(angle),pp=a[p][p],qq=a[q][q],pq=a[p][q];
  for(let k=0;k<4;k++)if(k!==p&&k!==q){const kp=a[k][p],kq=a[k][q];a[k][p]=a[p][k]=c*kp-s*kq;a[k][q]=a[q][k]=s*kp+c*kq;}
  a[p][p]=c*c*pp-2*s*c*pq+s*s*qq;a[q][q]=s*s*pp+2*s*c*pq+c*c*qq;a[p][q]=a[q][p]=0;
  for(let k=0;k<4;k++){const kp=v[k][p],kq=v[k][q];v[k][p]=c*kp-s*kq;v[k][q]=s*kp+c*kq;}
 }
 let index=0;for(let i=1;i<4;i++)if(a[i][i]>a[index][index])index=i;
 const q=unit(v.map(row=>row[index]));return q[0]<0?scale(q,-1):q;
}
export function rotate(q,p){
 const [w,x,y,z]=q,t=scale(cross([x,y,z],p),2);return p.map((v,i)=>v+w*t[i]+cross([x,y,z],t)[i]);
}
function fit(reference,current,indices){
 const aCenter=mean(indices.map(i=>reference[i])),bCenter=mean(indices.map(i=>current[i]));
 const a=reference.map(p=>sub(p,aCenter)),b=current.map(p=>sub(p,bCenter));
 const energy=indices.reduce((s,i)=>s+dot(a[i],a[i]),0),target=indices.reduce((s,i)=>s+dot(b[i],b[i]),0);
 if(energy<1e-10||target<1e-10)return null;
 const factor=Math.sqrt(target/energy),m=Array.from({length:3},(_,j)=>Array.from({length:3},(_,k)=>indices.reduce((s,i)=>s+a[i][j]*b[i][k],0)));
 const [[xx,xy,xz],[yx,yy,yz],[zx,zy,zz]]=m;
 const quaternion=largestEigenvector([[xx+yy+zz,yz-zy,zx-xz,xy-yx],[yz-zy,xx-yy-zz,xy+yx,zx+xz],[zx-xz,xy+yx,-xx+yy-zz,yz+zy],[xy-yx,zx+xz,yz+zy,-xx-yy+zz]]);
 const residuals=a.map((p,i)=>norm(sub(scale(rotate(quaternion,p),factor),b[i]))/Math.sqrt(target/indices.length));
 return {quaternion,scale:factor,residuals,error:Math.sqrt(indices.reduce((s,i)=>s+residuals[i]**2,0)/indices.length),inliers:indices};
}
export function fitPalmPose(reference,current){
 if(!reference||!current)return null;
 const all=[0,1,2,3,4],full=fit(reference.points,current.points,all);if(!full)return null;
 if(full.scale<.65||full.scale>1.55)return null;
 if(full.error<=.035)return full;
 const alternatives=all.map(skip=>fit(reference.points,current.points,all.filter(i=>i!==skip))).filter(Boolean).sort((a,b)=>a.error-b.error||a.inliers.join('').localeCompare(b.inliers.join('')));
 const best=alternatives[0];return best&&best.error<=.06&&best.scale>=.65&&best.scale<=1.55?best:null;
}
export function palmPoseSeries(frames,width,height){
 let previous=null;const poses=[];
 const candidates=frames.map(frame=>palmGeometry(frame.worldLandmarks));
 const shape=g=>{const distances=[];for(let i=0;i<5;i++)for(let j=i+1;j<5;j++)distances.push(norm(sub(g.points[i],g.points[j]))/g.span);return distances;};
 const valid=candidates.filter(Boolean),shapes=valid.map(shape),median=a=>a.sort((a,b)=>a-b)[Math.floor(a.length/2)];
 const target=valid.length?Array.from({length:10},(_,i)=>median(shapes.map(s=>s[i]))):[];
 let reference=null,best=Infinity,referenceIndex=-1;for(let i=0;i<valid.length;i++){const score=shapes[i].reduce((sum,v,j)=>sum+Math.abs(v-target[j]),0);if(score<best-1e-8||(Math.abs(score-best)<=1e-8&&Math.abs(i-valid.length/2)<Math.abs(referenceIndex-valid.length/2))){best=score;reference=valid[i];referenceIndex=i;}}
 for(const [index,frame] of frames.entries()){
  const current=candidates[index],p=frame.landmarks;
  const x=p?.[5]&&p?.[17]?[(p[5].x-p[17].x)*width,(p[5].y-p[17].y)*height]:null;
  const y=p?.[9]&&p?.[0]?[(p[9].x-p[0].x)*width,(p[9].y-p[0].y)*height]:null;
  const projection=x&&y&&Math.hypot(...x)>=4&&Math.hypot(...y)>=8&&Math.abs(x[0]*y[1]-x[1]*y[0])/(Math.hypot(...x)*Math.hypot(...y))>=.12;
  let pose=null;
  if(current&&projection){
   reference||=current;const fit=fitPalmPose(reference,current);
   if(fit){
    const [w,...v]=fit.quaternion,length=norm(v),angle=2*Math.atan2(length,w),vector=length>1e-10?scale(v,angle/length):[0,0,0];
    const step=previous&&frame.time>previous.time&&frame.time-previous.time<=.15?2*Math.acos(Math.min(1,Math.abs(dot(previous.quaternion,fit.quaternion))))*180/Math.PI:0;
    if(step<=60&&angle<170*Math.PI/180){pose={time:frame.time,quaternion:fit.quaternion,error:fit.error,points:fit.inliers.map(i=>PALM_IDS[i]),pitch:dot(vector,reference.x)*180/Math.PI,roll:dot(vector,reference.y)*180/Math.PI,yaw:dot(vector,reference.z)*180/Math.PI};previous=pose;}
   }
  }
  poses.push(pose?{...pose,valid:true}:{time:frame.time,valid:false});
 }return {poses,reference:reference?{x:reference.x,y:reference.y,z:reference.z,time:frames[candidates.indexOf(reference)]?.time}:null};
}

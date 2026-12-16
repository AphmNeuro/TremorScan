// Pixel-space windows; every returned landmark is restored to the original frame.
export const fullWindow=(width,height)=>({x:0,y:0,width,height});
const usable=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1&&(p.visibility??0)>=.55&&(p.presence??1)>=.5;
export function usableBody(points=[]){
 return [11,12,23,24,25,26,27,28].filter(id=>usable(points[id])).length>=6&&
  [11,12].some(id=>usable(points[id]))&&[27,28].some(id=>usable(points[id]));
}
export function restoreLandmarks(points,window,width,height){
 return points.map(p=>({...p,x:(window.x+p.x*window.width)/width,y:(window.y+p.y*window.height)/height,z:(p.z??0)*window.width/width,...(p.x<0||p.x>1||p.y<0||p.y>1?{visibility:0,presence:0}:{})}));
}
export function bodyWindow(points,width,height){
 const valid=points.filter(usable);if(!usableBody(points)||valid.length<6)return null;
 const xs=valid.map(p=>p.x*width),ys=valid.map(p=>p.y*height);
 const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys);
 // Margin includes the head, feet and arm swing, not just the torso.
 const side=Math.min(Math.min(width,height),Math.max((right-left)*1.7,(bottom-top)*1.5,Math.min(width,height)*.25));
 const x=Math.max(0,Math.min(width-side,(left+right-side)/2)),y=Math.max(0,Math.min(height-side,(top+bottom-side)/2));
 return {x,y,width:side,height:side};
}
export function discoveryWindows(width,height){
 const side=Math.min(width,height),span=Math.max(width,height)-side;
 if(span<side*.2)return [];
 const count=Math.ceil(span/(side*.7))+1;
 return Array.from({length:count},(_,i)=>width>=height?{x:span*i/(count-1),y:0,width:side,height:side}:{x:0,y:span*i/(count-1),width:side,height:side});
}
export function sameBody(a,b,width,height){
 const center=p=>({x:(p[23].x+p[24].x)*width/2,y:(p[23].y+p[24].y)*height/2});
 if(!a[23]||!a[24]||!b[23]||!b[24])return false;
 const x=center(a),y=center(b);return Math.hypot(x.x-y.x,x.y-y.y)<Math.min(width,height)*.2;
}

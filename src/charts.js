export const decimalNumber=value=>Number.isFinite(value)?value.toLocaleString('fr-FR',{useGrouping:false,maximumSignificantDigits:4}):'non disponible';
import { CONNECTIONS } from "./tracking.js";
import {palmAxes} from './hand-rotation.js?v=pose3d1';
import {palmGeometry} from './hand-pose3d.js?v=1';
export function overlay(canvas, video, hands = []) {
  const scale = Math.min(1, 960 / Math.max(video.videoWidth || 640, video.videoHeight || 480));
  const width = Math.round((video.videoWidth || 640) * scale);
  const height = Math.round((video.videoHeight || 480) * scale);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  const c = canvas.getContext("2d");
  c.clearRect(0, 0, canvas.width, canvas.height);
  hands.forEach((h, j) => {
    const p = h.landmarks;
    c.strokeStyle = j ? "#e79a44" : "#38debd";
    c.fillStyle = c.strokeStyle;
    c.lineWidth = Math.max(2, canvas.width / 320);
    for (const [a, b] of CONNECTIONS) {
      c.beginPath();
      c.moveTo(p[a].x * canvas.width, p[a].y * canvas.height);
      c.lineTo(p[b].x * canvas.width, p[b].y * canvas.height);
      c.stroke();
    }
    for (const q of p) {
      c.beginPath();
      c.arc(
        q.x * canvas.width,
        q.y * canvas.height,
        canvas.width / 160,
        0,
        Math.PI * 2,
      );
      c.fill();
    }
    const axes=palmAxes(p,width,height);
    if(axes){
      c.save();c.strokeStyle='#c92236';c.fillStyle='#c92236';c.lineWidth=Math.max(2,width/240);c.font=`bold ${Math.max(14,width/40)}px system-ui`;
      for(const [name,v] of [['X',axes.x],['Y',axes.y]]){
        const [cx,cy]=axes.center,length=Math.hypot(...v),size=Math.max(Math.hypot(...axes.y)*.65,width*.035),dx=v[0]/length*size,dy=v[1]/length*size;
        c.beginPath();c.moveTo(cx-dx*.45,cy-dy*.45);c.lineTo(cx+dx,cy+dy);c.stroke();
        c.beginPath();c.moveTo(cx+dx-dx*.18+dy*.1,cy+dy-dy*.18-dx*.1);c.lineTo(cx+dx,cy+dy);c.lineTo(cx+dx-dx*.18-dy*.1,cy+dy-dy*.18+dx*.1);c.stroke();c.fillText(name,cx+dx+4,cy+dy-4);
      }
      const geometry=palmGeometry(h.worldLandmarks);
      if(geometry){const [cx,cy]=axes.center,size=Math.hypot(...axes.y)*.65,z=geometry.z;c.beginPath();c.moveTo(cx,cy);c.lineTo(cx+z[0]*size,cy+z[1]*size);c.stroke();c.fillText('Z',cx+z[0]*size+4,cy+z[1]*size-4);}
      c.strokeStyle='#77529d';c.fillStyle='#77529d';
      const base=[5,9,13,17].reduce((a,i)=>[a[0]+p[i].x*width/4,a[1]+p[i].y*height/4],[0,0]);
      for(const[label,q]of [['C',axes.center],['M',base]]){c.strokeRect(q[0]-3,q[1]-3,6,6);c.fillText(label,q[0]+6,q[1]+12);}
      c.restore();
    }
    // Show only the marker actually associated with this hand for calibration.
    if (h.marker) {
      c.save();
      c.strokeStyle = '#000';
      c.lineWidth = Math.max(2, canvas.width / 320);
      c.beginPath();
      c.arc(h.marker.x * width, h.marker.y * height,
        h.marker.diameter * width / 2 + c.lineWidth, 0, Math.PI * 2);
      c.stroke();
      c.restore();
    }
  });
}
export function plot(
  canvas,
  x,
  y,
  { xlabel = "Temps (s)", ylabel = "", peak = null, markers = peak === null ? [] : [peak], markerUnit = "Hz", decimalY = false } = {},
) {
  const draw = () => {
    const w = canvas.clientWidth || 600,
      h = 230,
      dpr = devicePixelRatio || 1;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    const c = canvas.getContext("2d");
    c.scale(dpr, dpr);
    const box = { l: 58, t: 22, w: w - 78, h: 163 };
    let xmin = Math.min(...x),
      xmax = Math.max(...x),
      ymin = Math.min(0, ...y.filter(Number.isFinite)),
      ymax = Math.max(0, ...y.filter(Number.isFinite));
    if (ymax === ymin) ymax = ymin + 1;
    if (xmax === xmin) xmax = xmin + 1;
    const X = (v) => box.l + ((v - xmin) / (xmax - xmin)) * box.w,
      Y = (v) => box.t + box.h - ((v - ymin) / (ymax - ymin)) * box.h;
    c.font = "11px system-ui";
    c.fillStyle = "#60737c";
    c.strokeStyle = "#dfe8eb";
    for (let i = 0; i <= 4; i++) {
      const yy = box.t + (i * box.h) / 4;
      c.beginPath();
      c.moveTo(box.l, yy);
      c.lineTo(w - 20, yy);
      c.stroke();
      c.fillText((decimalY?decimalNumber(ymax - (i * (ymax - ymin)) / 4):(ymax - (i * (ymax - ymin)) / 4).toPrecision(2)), 2, yy + 4);
      const xx = xmin + (i * (xmax - xmin)) / 4;
      c.fillText(xx.toFixed(1), X(xx) - 8, h - 27);
    }
    c.fillText(ylabel, box.l, 12);
    c.fillText(xlabel, w / 2 - 25, h - 5);
    c.strokeStyle = "#087f8c";
    c.lineWidth = 2;
    c.beginPath();
    let drawing=false;
    x.forEach((v,i)=>{if(!Number.isFinite(v)||!Number.isFinite(y[i])){drawing=false;return;}if(drawing)c.lineTo(X(v),Y(y[i]));else c.moveTo(X(v),Y(y[i]));drawing=true;});
    c.stroke();
    for (const peak of markers.filter(p => p >= xmin && p <= xmax)) {
      c.setLineDash([4, 4]);
      c.strokeStyle = "#c77b22";
      c.beginPath();
      c.moveTo(X(peak), box.t);
      c.lineTo(X(peak), box.t + box.h);
      c.stroke();
      c.setLineDash([]);
      c.fillStyle = "#915718";
      c.fillText(
        peak.toFixed(1) + " " + markerUnit,
        Math.min(X(peak) + 5, w - 70),
        box.t + 12,
      );
    }
    return { box, xmin, xmax };
  };
  let state = draw();
  const resize = new ResizeObserver(() => (state = draw()));
  resize.observe(canvas);
  canvas.onpointermove = (e) => {
    const rect = canvas.getBoundingClientRect(),
      v =
        state.xmin +
        ((e.clientX - rect.left - state.box.l) / state.box.w) *
          (state.xmax - state.xmin);
    let i = 0;
    for (let j = 1; j < x.length; j++)
      if (Math.abs(x[j] - v) < Math.abs(x[i] - v)) i = j;
    const formattedY=Number.isFinite(y[i])?(decimalY?decimalNumber(y[i]):y[i].toPrecision(4)):"non disponible";
    canvas.title = `${x[i]?.toFixed(2)} · ${formattedY}`;
    canvas.nextElementSibling.textContent = `${xlabel} : ${x[i]?.toFixed(2)} — ${ylabel} : ${formattedY}`;
  };
  return () => {
    resize.disconnect();
    canvas.onpointermove = null;
  };
}

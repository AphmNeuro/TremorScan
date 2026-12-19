import {bindTutorial} from './tutorials.js?v=1';
import {appendRotation} from './hand-rotation-ui.js?v=pose3d1';
import {calibrateResults} from './calibration.js?v=1';
import { VideoSession } from "./video.js?v=pose3d1";
import { overlay, plot } from "./charts.js?v=pose3d1";
import { download, resultCSV, timeCSV } from "./export.js?v=rotation1";
import { quantile, detrend } from "./spectrum.js";
const $ = (id) => document.getElementById(id);
let data = null,
  loading = false,
  disposers = [];
const video = $("video");
let trialTutorial=false,tutorialAbort=null;
let lastPaint = 0, handStep=1, calibration={enabled:false,diameterCm:null}, baseData=null;
function handShow(step){handStep=step;$('hand-tutorial').hidden=step!==1;$('hand-tutorial-note').hidden=!trialTutorial||step<3;$('hand-calibration').hidden=step!==1;$('hand-import').hidden=step!==2;$('hand-instructions').hidden=step!==2;$('workspace').hidden=step!==3;$('results').hidden=step!==4;$('hand-back').hidden=step===1;$('hand-step-status').textContent=`Étape ${step} sur 4 · ${['Étalon','Vidéo','Analyse','Résultats'][step-1]}`;$('hand-step-status').scrollIntoView({block:'start'});}
$('marker-choice').onchange=()=>{$('marker-size-label').hidden=$('marker-choice').value!=='blue';};
$('calibration-next').onclick=()=>{const enabled=$('marker-choice').value==='blue',diameter=Number($('marker-size').value);if(enabled&&!(diameter>=.1&&diameter<=10)){ $('marker-error').textContent='Renseignez un diamètre entre 0,1 et 10 cm.';return;}$('marker-error').textContent='';calibration={enabled,diameterCm:enabled?diameter:null};$('hand-calibration-summary').textContent=enabled?`Gommette bleue : diamètre ${diameter} cm. Amplitude projetée, crête à crête.`:'Sans étalon : fréquence seulement, amplitude en cm non mesurée.';handShow(baseData?3:2);};
$('hand-back').onclick=()=>{if(!loading)handShow(handStep===4?3:handStep===3?2:1);};
$('hand-revise').onclick=()=>handShow(3);
$('hand-new').onclick=()=>{trialTutorial=false;session.dispose();baseData=null;resetResults();handShow(1);};
function message(text, error = false) {
  $("message").textContent = text;
  $("message").className = text ? (error ? "error" : "success") : "";
}
function locked(on) {
  loading = on;
  for (const id of [
    "hand-tutorial-start", "calibration-next", "marker-choice", "marker-size", "hand-back", "hand-new", "hand-revise",
    "capture",
    "import",
    "analyze",
    "low",
    "high",
    "clear",
    "video-file",
    "camera-file",
  ])
    $(id).disabled = on;
  $("cancel").hidden = !on;
  $("progress-box").hidden = !on;
}
const session = new VideoSession(video, $("overlay"), (p) => {
  // Rendering is throttled, never landmark extraction or signal sampling.
  const now = performance.now();
  if (p.phase === "tracking" && p.progress < 1 && now - lastPaint < 100) return;
  lastPaint = now;
  $("progress").value = p.progress;
  message(p.phase === "retry" ? "Vérification : nouvelle lecture plus lente pour récupérer davantage d'images…" : p.phase === "spectrum"
    ? (p.reused ? "Recalcul du spectre à partir des mêmes coordonnées…" : "Calcul de la fréquence en cours…")
    : `Analyse en cours : ${p.count} images traitées. Gardez cette page ouverte.`);
  $("progress-label").textContent =
    p.phase === "retry" ? "Reprise automatique avec une lecture prudente…" : p.phase === "spectrum"
      ? "Calcul des spectres et recherche d'un consensus…"
      : `${Math.round(p.progress * 100)} % · ${p.count} images analysées · ${(p.time || 0).toFixed(1)} s de vidéo`;
  if (p.hands) overlay($("overlay"), video, p.hands);
});
function resetResults() {
  data = null;
  $("results").hidden = true;
  $("result-cards").replaceChildren();
  disposers.forEach((f) => f());
  disposers = [];
}
async function load(file,{tutorial=false}={}) {
  if (!file || loading) return;
  resetResults();baseData=null;trialTutorial=tutorial;
  message("Ouverture de la vidéo…");
  locked(true);
  try {
    const m = await session.load(file);
    baseData=null;handShow(3);
    $("file-info").textContent =
      `${file.name || "Vidéo"} · ${m.width} × ${m.height} · ${m.duration.toFixed(1)} s`;
    $("progress").value = 0;
    overlay($("overlay"), video);
    message(
      m.duration > 30
        ? "Seules les 30 premières secondes seront analysées."
        : "Vidéo prête. Appuyez sur « Analyser la vidéo » : le bouton lecture sert uniquement à revoir l'enregistrement.",
    );
    $("workspace").scrollIntoView({ block: "start" });
  } catch (e) {
    session.dispose();
    $("workspace").hidden = true;
    message(e.message, true);
  } finally {
    locked(false);
  }
}
$("capture").onclick = () => $("camera-file").click();
$("import").onclick = () => $("video-file").click();
for (const id of ["video-file", "camera-file"])
  $(id).onchange = (e) => {
    const f = e.target.files[0];
    e.target.value = "";
    load(f);
  };
$("clear").onclick = () => {
  session.dispose();
  resetResults();
  $("workspace").hidden = true;
  baseData=null;trialTutorial=false;handShow(2);message("Vidéo et données de la session effacées.");
};
$("cancel").onclick = () => {tutorialAbort?.abort();session.cancel();};
$("analyze").onclick = async () => {
  const low = Number($("low").value),
    high = Number($("high").value);
  if (!(low >= 2 && high <= 15 && high - low >= 1)) {
    message(
      "Choisissez une bande comprise entre 2 et 15 Hz, large d'au moins 1 Hz.",
      true,
    );
    return;
  }
  resetResults();
  locked(true);
  message("Chargement local du modèle de détection…");
  $("progress-label").textContent = "Préparation de MediaPipe…";
  $("progress").value = 0;
  try {
    baseData = await session.analyze([low, high]);
    baseData={...baseData,meta:{...baseData.meta,tutorial:trialTutorial,tutorialSource:trialTutorial?'team-tutorial':null}};
    data=calibrateResults(baseData,calibration);
    render();handShow(4);
    $("results").scrollIntoView({ block: "start" });
    message(
      data.results.some((r) => r.frequencies?.length||r.rotation?.some(a=>a.frequencies.length))
        ? "Analyse terminée. Les résultats et les indicateurs de qualité sont disponibles."
        : "Analyse terminée sans estimation suffisamment fiable. Consultez les détails.",
      false,
    );
  } catch (e) {
    message(e.message, true);
    $("message").scrollIntoView({ block: "start" });
  } finally {
    locked(false);
  }
};
function node(tag, text, cls) {
  const n = document.createElement(tag);
  if (text !== undefined) n.textContent = text;
  if (cls) n.className = cls;
  return n;
}
function render() {
  $("results").hidden = false;
  const container = $("result-cards");
  if (!data.results.length) {
    container.append(
      node(
        "p",
        data.tracks.length
          ? "Suivi trop bref ou discontinu. Filmez au moins 10 secondes avec les doigts et le poignet visibles."
          : "Aucune main détectée. Vérifiez le cadrage, la lumière et la netteté.",
        "notice",
      ),
    );
  }
  for (const r of data.results) {
    const card = node("article", undefined, "result-card"),
      hero = node("div", undefined, "result-hero"),
      title = node("div");
    title.append(node("p", `MAIN SUIVIE ${r.id}`, "eyebrow"));
    const frequencies = r.frequencies || (r.frequency === null ? [] : [r.frequency]);
    const values = node("div", undefined, "frequency-values");
    if (!frequencies.length) values.append(node("div", "Non déterminée", "frequency"));
    frequencies.forEach((hz, i) => {
      if (i) values.append(node("span", "+", "frequency-plus"));
      const f = node("div", hz.toFixed(1), "frequency");
      f.append(node("small", " Hz")); values.append(f);
    });
    title.append(node('p','Fréquence du déplacement','fine'),values);
    const amplitudeBox = node('section', undefined, 'amplitude-result');
    amplitudeBox.append(node('p', 'AMPLITUDE DU MOUVEMENT', 'eyebrow'));
    if(!calibration.enabled){amplitudeBox.append(node('strong','Non mesurée'),node('p','L’amplitude linéaire nécessite un étalon. Les angles n’en nécessitent pas.','fine'));}else if(r.amplitudes?.length){
      for(const a of r.amplitudes){
        const v=node('div',a.peakToPeak.toFixed(2),'frequency');v.append(node('small',' cm'));
        amplitudeBox.append(v,node('p',`Crête à crête · ${a.frequency.toFixed(1)} Hz`,'fine'));
      }
    }else{
      amplitudeBox.append(node('strong','Non mesurable sur cette vidéo'),node('p',frequencies.length?'Gommette non reconnue de façon suffisamment stable. Gardez-la visible, face à l’objectif.':'Une fréquence suffisamment étayée est nécessaire pour estimer son amplitude.','fine'));
    }
    if(calibration.enabled)amplitudeBox.append(node('p',`Échelle : gommette de ${calibration.diameterCm} cm. Estimation projetée du signal représentatif ; téléphone fixe et main dans le même plan que la gommette.`,'fine'));
    title.append(amplitudeBox);
    hero.append(title, node("span", data.meta.samplingWarning ? "Acquisition à vérifier" : r.reliability, "reliability"));
    card.append(hero, node("p", r.reason, "fine"));
    if (frequencies.length === 2) card.append(node("p", "Deux pics ne prouvent pas l'existence de deux tremblements distincts.", "fine"));
    const a = r.representative?.result;
    if (a) {
      const metrics = node("dl", undefined, "metrics");
      for (const [label, value] of [
        ["Vidéo exploitable", `${(a.grid.usableDuration??a.grid.duration).toFixed(1)} s · ${a.grid.segmentCount??1} portion(s)`],
        ["Suivi de la main", `${Math.round(r.tracking * 100)} %`],
        ["Points utilisés", `${r.points} / 21`],
        ["Bande analysée", `${a.band[0].toFixed(1)}–${a.band[1].toFixed(1)} Hz`],
      ]) { const item = node("div"); item.append(node("dt", label), node("dd", value)); metrics.append(item); }
      card.append(metrics);
      const box = node("div", undefined, "chart"), c = node("canvas");
      c.setAttribute("role", "img"); c.setAttribute("aria-label", "Spectre du mouvement");
      box.append(node("h3", "Fréquences présentes dans le mouvement"), c, node("p", "Touchez le graphique pour lire une valeur."));
      card.append(box);
      const motion = node("details"), mc = node("canvas");
      motion.append(node("summary", "Voir le mouvement au cours du temps"));
      const motionBox = node("div", undefined, "chart");
      mc.setAttribute("role", "img"); mc.setAttribute("aria-label", "Déplacement au cours du temps");
      motionBox.append(mc, node("p", "Déplacement du point représentatif sur la portion continue affichée, en pixels. Le spectre peut regrouper plusieurs portions séparées."));
      motion.append(motionBox); card.append(motion);
      container.append(card);
      const ids = a.spec.freq.map((f,i) => f >= a.band[0] && f <= a.band[1] ? i : -1).filter(i=>i>=0);
      disposers.push(plot(c, ids.map(i=>a.spec.freq[i]), ids.map(i=>a.spec.power[i]), {xlabel:"Fréquence (Hz)", ylabel:"Puissance (pixels² / Hz)", markers:frequencies}));
      disposers.push(plot(mc, a.grid.times, detrend(a.grid.values), {ylabel:"Déplacement (pixels)"}));
    } else {
      card.append(node("p", "Acquisition recommandée : 10 à 20 secondes, caméra fixe, main entière visible et éclairage uniforme.", "fine"));
      container.append(card);
    }
  }
  for(const [i,card] of [...container.querySelectorAll('.result-card')].entries())if(data.results[i]?.rotation)disposers.push(...appendRotation(card,data.results[i],data));
  const dt = data.meta.times.slice(1).map((t, i) => t - data.meta.times[i]);
  $("sampling").textContent =
    `${data.meta.count} images traitées · cadence médiane observée ${dt.length ? (1 / quantile(dt, 0.5)).toFixed(1) : "—"} images/s · ${data.meta.skipped} callbacks non traités pendant un calcul. La cadence originale du fichier n'est pas déduite de celle du traitement. ${data.meta.ambiguous} image(s) exclue(s) pour proximité ambiguë des mains.`;
  $("analysis-time").textContent = `Résultat obtenu en ${data.meta.elapsedSeconds?.toFixed(1) || "—"} s${data.meta.retried ? " · vérification à vitesse réduite effectuée" : ""}.`;
  if (data.meta.samplingWarning) $("analysis-time").textContent += " Certaines images manquent encore : interprétez la mesure avec prudence.";
  $("sampling").textContent += ` Calcul effectué en ${data.meta.elapsedSeconds?.toFixed(1) || "—"} s${data.meta.reusedTracking ? " · coordonnées réutilisées sans nouvelle détection" : ""}.`;
}
$("export-results").onclick = () =>
  data && download(resultCSV(data), "tremorscan-resultats.csv");
$("export-data").onclick = () =>
  data && download(timeCSV(data), "tremorscan-points.csv");
let replayId;
function replay() {
  if (!loading) {
    let nearest = null;
    for (const f of data?.frames || [])
      if (
        !nearest ||
        Math.abs(f.time - video.currentTime) <
          Math.abs(nearest.time - video.currentTime)
      )
        nearest = f;
    overlay(
      $("overlay"),
      video,
      nearest && Math.abs(nearest.time - video.currentTime) <= 0.1
        ? nearest.hands
        : [],
    );
  }
  if (!video.paused) replayId = requestAnimationFrame(replay);
}
video.addEventListener("play", () => {
  cancelAnimationFrame(replayId);
  replay();
});
video.addEventListener("seeked", () => {
  if (video.paused) replay();
});
window.addEventListener("pagehide", () => {
  baseData=null;tutorialAbort?.abort();
  session.dispose();
  resetResults();
  $("workspace").hidden = true;
  cancelAnimationFrame(replayId);
});

handShow(1);

bindTutorial({key:'hand',button:$('hand-tutorial-start'),onBusy:locked,onError:text=>message(text,true),onLoad:async(file,config)=>{const d=config.markerDiameterCm;calibration={enabled:Number.isFinite(d)&&d>0,diameterCm:Number.isFinite(d)&&d>0?d:null};$('marker-choice').value=calibration.enabled?'blue':'none';if(calibration.enabled)$('marker-size').value=String(d);$('marker-choice').onchange();$('hand-calibration-summary').textContent=calibration.enabled?`Tutoriel : gommette de ${d} cm.`:'Tutoriel sans étalon : fréquence seulement.';await load(file,{tutorial:true});}});

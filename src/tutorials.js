// Examples are activated only after their media have been supplied and checked.
const manifestURL=new URL('../assets/tutorials.json',import.meta.url);
export function tutorialURL(config,base=manifestURL){
 if(!config?.path)return null;
 if(!/^[a-zA-Z0-9][a-zA-Z0-9_.-]*\.(mp4|mov|webm|jpg|jpeg|png)$/i.test(config.path))throw Error('Chemin du tutoriel invalide.');
 return new URL(config.path,base);
}
export async function bindTutorial({key,button,onLoad,onError=()=>{},onBusy=()=>{}}){
 const controller=new AbortController();let busy=false;addEventListener('pagehide',()=>controller.abort(),{once:true});
 try{const response=await fetch(manifestURL,{signal:controller.signal,cache:'no-store'});if(!response.ok)return;const config=(await response.json())[key],url=tutorialURL(config);if(!url)return;button.hidden=false;
 button.onclick=async()=>{if(busy)return;busy=true;button.disabled=true;onBusy(true);try{const response=await fetch(url,{signal:controller.signal});if(!response.ok)throw Error('Le fichier du tutoriel est indisponible.');const file=new File([await response.blob()],config.name||config.path,{type:config.mime||'video/mp4'});onBusy(false);await onLoad(file,config);}catch(e){if(e.name!=='AbortError')onError(e.message);}finally{busy=false;button.disabled=false;onBusy(false);}};
 }catch(e){if(e.name!=='AbortError')onError('Chargement du tutoriel indisponible.');}
}

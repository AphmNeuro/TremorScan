export function pointIdsForFrequency(result,frequency){
 return result.frequencyContributors?.find(c=>Math.abs(c.frequency-frequency)<.05)?.pointIds||[];
}
export function appendFrequencyMasks(card,track,result,width,height,faceMask){
 const group=document.createElement('div');group.className='frequency-mask-group';
 for(const frequency of result.frequencies||[]){const pointIds=pointIdsForFrequency(result,frequency);const mask=faceMask(track,{...result,frequencies:[frequency],contributingPointIds:pointIds},width,height);if(!mask)continue;const figure=document.createElement('figure');figure.className='face-mask-figure';const heading=document.createElement('h3');heading.textContent=frequency.toFixed(1)+' Hz';const caption=document.createElement('figcaption');caption.className='fine';caption.textContent=pointIds.length?'Rouge : repères contribuant à cette fréquence. Vert : autres repères suivis. La localisation reste indicative.':'Localisation non disponible pour cette fréquence.';figure.append(heading,mask,caption);group.append(figure);}
 card.append(group);const note=document.createElement('p');note.className='fine';note.textContent=result.sourceRegions?.length?'Signal partagé entre plusieurs régions : ces points ne prouvent pas plusieurs mouvements indépendants.':result.region==='head'?'Mouvement global du visage : peut inclure le mouvement de caméra.':'Signal local après correction des mouvements de tête dans le plan de l’image ; l’origine anatomique n’est pas confirmée.';card.append(note);
}

export function pointIdsForFrequency(result,frequency){
 return result.frequencyContributors?.find(c=>Math.abs(c.frequency-frequency)<.05)?.pointIds||[];
}
export function appendFrequencyMasks(card,track,result,width,height,faceMask,showExplanation=true){
 const group=document.createElement('div');group.className='frequency-mask-group';
 for(const frequency of result.frequencies||[]){const pointIds=pointIdsForFrequency(result,frequency);const mask=faceMask(track,{...result,frequencies:[frequency],contributingPointIds:pointIds},width,height);if(!mask)continue;const figure=document.createElement('figure');figure.className='face-mask-figure';const heading=document.createElement('h3');heading.textContent=(result.label||'Mouvement facial')+' · '+frequency.toFixed(1)+' Hz';figure.append(heading,mask);group.append(figure);}
 card.append(group);if(showExplanation){const note=document.createElement('p');note.className='fine';note.textContent='Masques : rouge, repères contributeurs ; vert, autres repères suivis. La correction des mouvements de tête porte sur le plan de l’image. Une fréquence partagée ne prouve pas plusieurs origines indépendantes ; une composante globale peut inclure le mouvement de caméra.';card.append(note);}
}

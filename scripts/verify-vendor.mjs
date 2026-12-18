import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve,join} from 'node:path';
const hashes=JSON.parse(await readFile(new URL('./vendor-integrity.json',import.meta.url),'utf8'));
const directory=resolve(process.argv[2]||'vendor');
const mode=process.argv[3]||'stable';
const names=Object.keys(hashes).filter(f=>mode==='preview'?!f.startsWith('pose_'):f!=='face_landmarker.task');
for(const name of names){const bytes=await readFile(join(directory,name));if(createHash('sha256').update(bytes).digest('hex')!==hashes[name])throw Error('Empreinte MediaPipe incorrecte : '+name);}
console.log('Intégrité MediaPipe vérifiée : '+names.length+' fichiers.');

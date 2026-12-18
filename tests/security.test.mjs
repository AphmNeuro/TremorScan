import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {secureSite,policy} from '../scripts/secure-site.mjs';
test('All HTML receives one early restrictive CSP; operation is idempotent',async()=>{
 const root=await mkdtemp(join(tmpdir(),'tremorscan-security-'));try{
  const file=join(root,'index.html');await writeFile(file,'<html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="unsafe"><title>Test</title></head><body></body></html>');
  await secureSite(root);const first=await readFile(file,'utf8');await secureSite(root);assert.equal(await readFile(file,'utf8'),first);assert.equal(first.match(/http-equiv="Content-Security-Policy"/g).length,1);assert.ok(first.includes(policy));assert.ok(first.indexOf(policy)<first.indexOf('<title>'));assert.ok(first.includes('no-referrer'));
 }finally{await rm(root,{recursive:true,force:true});}
});
test('Private files and source maps abort publication',async()=>{
 for(const name of ['.env','bundle.js.map','private.key','patient.mov']){
  const root=await mkdtemp(join(tmpdir(),'tremorscan-security-'));try{await writeFile(join(root,name),'secret');await assert.rejects(secureSite(root),/Publication interdite/);}finally{await rm(root,{recursive:true,force:true});}
 }
});

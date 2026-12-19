import {readdir,readFile,writeFile,lstat} from 'node:fs/promises';
import {resolve,relative,extname,join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
export const policy="default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self' blob:; connect-src 'self'; img-src 'self' blob: data:; media-src 'self' blob:; style-src 'self'; font-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'";
export async function secureSite(directory){
 const root=resolve(directory);let pages=0;
 async function visit(dir){for(const item of await readdir(dir,{withFileTypes:true})){
  const file=join(dir,item.name),name=relative(root,file).replaceAll('\\','/');
  if((item.name.startsWith('.')&&item.name!=='.nojekyll')||/^(tests|scripts|node_modules|\.github)(\/|$)/.test(name)||/\.(map|pem|key|p12|pfx|env|mov)$/i.test(name))throw Error('Publication interdite : '+name);
  if((await lstat(file)).isSymbolicLink())throw Error('Lien symbolique interdit : '+name);
  if(item.isDirectory()){await visit(file);continue;}
  if(extname(file)!=='.html')continue;
  let html=await readFile(file,'utf8');
  html=html.replace(/<meta\b(?=[^>]*http-equiv\s*=\s*["']Content-Security-Policy["'])[^>]*>\s*/gi,'').replace(/<meta\b(?=[^>]*name\s*=\s*["']referrer["'])[^>]*>\s*/gi,'');
  if(!/<head\b[^>]*>/i.test(html))html=html.replace(/(<html\b[^>]*>)/i,'$1<head></head>');
  if(!/<head\b[^>]*>/i.test(html))throw Error('En-tête HTML absent : '+name);
  html=html.replace(/(<head\b[^>]*>)\s*/i,(_,m)=>m+'\n<meta http-equiv="Content-Security-Policy" content="'+policy+'">\n<meta name="referrer" content="no-referrer">\n');
  const themePath=(relative(dirname(file),root).replaceAll('\\','/')||'.')+'/dark-theme.css?v=1';
  html=html.replace(/<link\b(?=[^>]*data-tremorscan-theme)[^>]*>\s*/gi,'');
  html=html.replace(/<\/head>/i,'<link rel="stylesheet" data-tremorscan-theme href="'+themePath+'">\n</head>');
  await writeFile(file,html);pages++;
 }}
 await visit(root);return pages;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))console.log('Pages protégées : '+await secureSite(process.argv[2]||'dist'));

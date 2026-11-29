import {build} from 'vite';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
import {readFile,writeFile,readdir,copyFile,mkdir} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {build as bundle} from 'esbuild';
await build({configFile:'gas/vite.config.ts'});
await mkdir('gas/web/app-icons',{recursive:true});
await bundle({entryPoints:['node_modules/@ffmpeg/ffmpeg/dist/esm/worker.js'],bundle:true,format:'esm',platform:'browser',outfile:'gas/web/app-icons/media-worker.js'});
for(const name of await readdir('public/app-icons'))await copyFile('public/app-icons/'+name,'gas/web/app-icons/'+name);

 // Capture the public frontend of the existing study app for a faithful GAS port.
 const studyFiles=['index.html','study.html','editor.js','create.js','library.js','study.js','storage.js','share.js','updates.js','style.css','sw.js','manifest.webmanifest','offline-assets.json','icon-192.png','icon-512.png'];
 await mkdir('gas/web/anki-source',{recursive:true});
 for(const name of studyFiles){
   const response=await fetch('https://xeroxapp045.vercel.app/'+name,{redirect:'error',signal:AbortSignal.timeout(20000)});
   if(!response.ok)throw new Error('Study source '+name+': '+response.status);
   const data=Buffer.from(await response.arrayBuffer());
   if(!data.length)throw new Error('Empty study source: '+name);
   if(!name.endsWith('.html')&&/text\/html/i.test(response.headers.get('content-type')||''))throw new Error('Unexpected HTML: '+name);
   await writeFile('gas/web/anki-source/'+name,data);
 }

const files=await readdir('gas/web');
const entry=files.find(n=>/^app-.*\.js$/.test(n)),css=files.find(n=>n.endsWith('.css'));
if(!entry||!css)throw new Error('GAS build files missing');
// Catch accidental reintroduction of the browser's origin-discovery transport.
const js=await readFile('gas/web/'+entry,'utf8');
if(js.includes('/api/transport-config')||js.includes('/api/account/cloudflare-session'))throw new Error('Direct API transport leaked into GAS bundle');
const source=await readFile('gas/server/Runtime.gs','utf8'),html=await readFile('gas/Index.html','utf8');
new vm.Script(source);
const server=JSON.stringify({version:1,source,html});
if(Buffer.byteLength(server,'utf8')>75000)throw new Error('GAS runtime exceeds loader cache limit');
await writeFile('gas/web/server-runtime.json',server);
const serverHash=createHash('sha256').update(server).digest('hex');
await writeFile('gas/web/release.json',JSON.stringify({version:1,entry,css,server:'server-runtime.json',serverHash,builtAt:Date.now(),source:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim()},null,2)+'\n');
console.info('GAS assets ready:',entry,css);

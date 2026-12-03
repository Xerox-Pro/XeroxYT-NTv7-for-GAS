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


const files=await readdir('gas/web');
const entry=files.find(n=>/^app-.*\.js$/.test(n)),css=files.find(n=>n.endsWith('.css'));
if(!entry||!css)throw new Error('GAS build files missing');
// Catch accidental reintroduction of the browser's origin-discovery transport.
const js=await readFile('gas/web/'+entry,'utf8');
if(js.includes('/api/transport-config')||js.includes('/api/account/cloudflare-session'))throw new Error('Direct API transport leaked into GAS bundle');
const source=await readFile('gas/server/Runtime.gs','utf8'),html=await readFile('gas/server/App.html','utf8');
new vm.Script(source);
const server=JSON.stringify({version:1,source,html});
if(Buffer.byteLength(server,'utf8')>75000)throw new Error('GAS runtime exceeds loader cache limit');
await writeFile('gas/web/server-runtime.json',server);
const serverHash=createHash('sha256').update(server).digest('hex');
await writeFile('gas/web/release.json',JSON.stringify({version:1,entry,css,appHtml:'server/App.html',server:'server-runtime.json',serverHash,builtAt:Date.now(),source:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim()},null,2)+'\n');
console.info('GAS assets ready:',entry,css);

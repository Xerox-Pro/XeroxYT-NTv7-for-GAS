import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {JSDOM} from 'jsdom';
import {buildAnkiDocument} from '../src/anki/document.mjs';
import {services,serviceForPath} from '../src/social/services.mjs';
const read=name=>readFile(new URL('../src/anki/original/'+name+'.txt',import.meta.url),'utf8');
const [homeHtml,studyHtml,css,editor,storage,create,library,share,study]=await Promise.all(['index.html','study.html','style.css','editor.js','storage.js','create.js','library.js','share.js','study.js'].map(read));
const original={homeHtml,studyHtml,css,editor,storage,create,library,share,study};
test('Anki is an internal GAS app with preserved original UI and no external document redirect',async()=>{
 assert.equal(serviceForPath('/anki/study'),'anki');
 const main=await readFile(new URL('../src/MainApp.tsx',import.meta.url),'utf8');
 assert.equal(services.find(service=>service.id==='anki')?.home,'/anki');
 assert.doesNotMatch(main,/cinema-study|暗記ペンを開く/);
 assert.doesNotMatch(main,/href="https:\/\/xeroxapp045\.vercel\.app/);
 const html=buildAnkiDocument({...original,id:null,libraryView:true});
 const doc=new JSDOM(html).window.document;
 assert.ok(doc.getElementById('upload'));assert.ok(doc.getElementById('qr-send'));assert.ok(doc.getElementById('localStatus'));
 assert.equal(doc.querySelectorAll('script[src],link[rel=manifest]').length,0);
 assert.match(html,/window\.__ankiNavigate\('study',doc\.id\)/);
 assert.match(html,/parent\.fetch\('\/api\/anki\/'/);
 assert.doesNotMatch(html,/serviceWorker\.register/);
 for(const script of doc.scripts)new Function(script.textContent);
});
test('study uses the selected material ID, same browser database and GAS navigation',()=>{
 const html=buildAnkiDocument({...original,id:'example</script>',libraryView:false});
 const doc=new JSDOM(html).window.document;
 assert.ok(doc.getElementById('loading'));
 assert.match(html,/indexedDB\.open\('digital-anki-pen'/);
 assert.match(html,/window\.__ankiNavigate\('library'\)/);
 assert.equal(doc.scripts.length,4);
 for(const script of doc.scripts)new Function(script.textContent);
});

test('Anki zoom supports 25% through 600%, pinch and reset to fit width',()=>{
 const html=buildAnkiDocument({...original,id:'zoom-test',libraryView:false});
 const script=[...new JSDOM(html).window.document.scripts].find(s=>s.textContent.includes('function setZoom')).textContent;
 const start=script.indexOf('    function setZoom('),end=script.indexOf('    function center()',start);
 assert.ok(start>=0&&end>start);
 const controls={fit:{},smaller:{},larger:{}},style={setProperty(name,value){this[name]=value}};
 const createZoom=new Function('c','stack','stage','el','render',
 'let zoom=1,sheetScrollX=0,sheetScrollY=0;'+script.slice(start,end)+';return (value)=>{setZoom(value,{x:50,y:50});return zoom;};');
 const zoom=createZoom({getBoundingClientRect:()=>({left:0,top:0,width:100,height:100})},{style},{scrollLeft:0,scrollTop:0},id=>controls[id],()=>{});
 assert.equal(zoom(.7),.7);assert.equal(controls.fit.textContent,'70%');
 assert.equal(zoom(.1),.25);assert.equal(controls.smaller.disabled,true);
 assert.equal(zoom(1),1);assert.equal(controls.smaller.disabled,false);
 assert.equal(zoom(7),6);assert.equal(controls.larger.disabled,true);
 assert.equal(style['--zoom'],6);
 assert.match(script,/setZoom\(zoom\*next\.distance\/pinch\.distance/);
 assert.match(script,/el\('fit'\)\.onclick=\(\)=>setZoom\(1,center\(\)\)/);
});

import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const source=readFileSync(new URL('../gas/Code.gs',import.meta.url),'utf8');
const hash=text=>createHash('sha256').update(text).digest('hex');
function harness(){
 let time=100000,broken=false;const cache=new Map(),calls=[],props={};
 let bundle,release;
 const s={Date:class extends Date{static now(){return time;}},Utilities:{DigestAlgorithm:{SHA_256:'sha256'},Charset:{UTF_8:'utf8'},computeDigest:(_,text)=>[...createHash('sha256').update(text).digest()]},PropertiesService:{getScriptProperties:()=>({getProperty:key=>props[key]})},CacheService:{getScriptCache:()=>({get(key){const row=cache.get(key);return row&&row.expires>time?row.value:null;},put(key,value,ttl){cache.set(key,{value,expires:time+ttl*1000});}})},UrlFetchApp:{fetch(url){calls.push(url);if(broken)throw new Error('private backend data');const text=url.includes('release.json')?JSON.stringify(release):url.endsWith('/gas/server/Runtime.gs')?JSON.parse(bundle).source:url.endsWith('/gas/server/App.html')?JSON.parse(bundle).html:bundle;return {getResponseCode:()=>200,getContentText:()=>text};}},HtmlService:{createHtmlOutput:html=>({html,setTitle(){return this;}})}};
 vm.createContext(s);vm.runInContext(source,s);
 function publish(version,extra=''){
  bundle=JSON.stringify({version:1,html:'remote template '+version,source:`function doGet(){return {version:${version},html:GAS_INDEX_HTML_,revision:GAS_RELEASE_.release.revision};} function gasRequest(request){${extra}return {status:200,version:${version},path:request.path};}`});
  release={version:1,revision:String(version).repeat(40),entry:'app-hash.js',css:'style-hash.css',server:'server-runtime.json',serverHash:hash(bundle)};
 }
 publish(1);
 return {s,calls,props,cache,publish,raw(commit){release.source=commit;release.appHtml='server/App.html';const {source,html}=JSON.parse(bundle);bundle=JSON.stringify({version:1,source,html});release.serverHash=hash(bundle);},changeHtml(){const data=JSON.parse(bundle);data.html+=' changed';bundle=JSON.stringify(data);},actual(){bundle=JSON.stringify({version:1,source:readFileSync(new URL('../gas/server/Runtime.gs',import.meta.url),'utf8'),html:readFileSync(new URL('../gas/server/App.html',import.meta.url),'utf8')});release.serverHash=hash(bundle);},advance(ms=61000){time+=ms;},offline(){broken=true;},corrupt(){bundle+=' ';},badSource(){bundle=JSON.stringify({version:1,html:'',source:'function {'});release.serverHash=hash(bundle);}};
}
test('fixed loader updates remote server functions and HTML, pins one revision and caches downloads',()=>{
 const h=harness();const a=h.s.doGet({});assert.equal(a.version,1);assert.equal(a.html,'remote template 1');assert.equal(h.calls.length,2);
 assert.equal(h.s.gasRequest({path:'/api/search'}).version,1);assert.equal(h.calls.length,2);
 assert.ok(h.calls[1].includes('/'+'1'.repeat(40)+'/gas/web/server-runtime.json'));
 h.publish(2);h.advance();assert.equal(h.s.doGet({}).version,2);
});
test('network, hash and syntax failures use cached code without exposing errors',()=>{
 for(const mode of ['offline','corrupt','badSource']){
  const h=harness();h.s.doGet({});h.advance();h.publish(2);h[mode]();assert.equal(h.s.doGet({}).version,1,mode);
 }
 const empty=harness();empty.offline();const r=empty.s.gasRequest({});assert.equal(r.status,503);assert.ok(!r.body.includes('private backend'));
});
test('frequent DM polling cannot keep an old release manifest alive indefinitely',()=>{
 const h=harness();assert.equal(h.s.doGet({}).version,1);h.publish(2);
 for(let i=0;i<5;i++){h.advance(10000);assert.equal(h.s.gasRequest({path:'/api/account/dm'}).version,1);}
 h.advance(10000);assert.equal(h.s.gasRequest({path:'/api/account/dm'}).version,2);
});
test('never retries a runtime request after execution has begun and only accepts configured GitHub paths',()=>{
 const h=harness();h.s.executions=0;h.publish(1,'executions++;throw new Error("secret");');
 const r=h.s.gasRequest({path:'/api/account/register'});assert.equal(r.status,503);assert.equal(h.s.executions,1);assert.ok(!r.body.includes('secret'));
 h.props.ASSET_REPO='https://evil.example';const count=h.calls.length;assert.equal(h.s.gasRequest({}).status,503);assert.equal(h.calls.length,count);
});

test('published real runtime executes with GAS services and the bundled HTML template',()=>{
 const h=harness();h.actual();h.raw('a'.repeat(40));let template;
 const localIndex=readFileSync(new URL('../gas/Index.html',import.meta.url),'utf8');
 h.s.HtmlService.createTemplateFromFile=name=>{assert.equal(name,'Index');return {getRawContent:()=>localIndex.replace('<body>','<body data-local-index>')};};
 h.s.HtmlService.createHtmlOutput=html=>{template={html,setTitle(){return this;},setFaviconUrl(){throw new Error('Unsupported icon');},addMetaTag(){return this;}};return template;};
 h.s.ScriptApp={getService:()=>({getUrl:()=> 'https://script.google.com/macros/s/fixed/exec'})};
 const result=h.s.doGet({parameter:{route:'/shorts/test'}});
 assert.equal(result,template);assert.match(template.html,/<body data-local-index>/);assert.ok(!template.html.includes('<?!= assetConfig ?>'));
 const config=JSON.parse(template.html.split('window.__XEROX_GAS_ASSETS__=')[1].split(';\n')[0]);assert.equal(config.route,'/shorts/test');assert.ok(config.base.includes('@'+'1'.repeat(40)));
 assert.equal(h.s.gasRequest({session:'bad',path:'/api/search'}).status,400);
});


test('Raw loader fetches GS and HTML from the same published source commit and checks the pair',()=>{
 const h=harness();
 const commit='a'.repeat(40);
 h.raw(commit);
 assert.equal(h.s.doGet({}).html,'remote template 1');
 const base='https://raw.githubusercontent.com/Xerox-Pro/XeroxYT-NTv7-for-GAS/'+commit+'/gas/';
 assert.deepEqual(h.calls.slice(1),[base+'server/Runtime.gs',base+'server/App.html']);
 assert.equal(h.s.gasRequest({path:'/api/search'}).version,1);
 assert.equal(h.calls.length,3);
 h.publish(2);h.raw('b'.repeat(40));h.advance();h.changeHtml();
 assert.equal(h.s.doGet({}).html,'remote template 1');
 const invalid=harness();invalid.raw('../main');assert.equal(invalid.s.gasRequest({}).status,503);
 assert.equal(invalid.calls.length,1);
});

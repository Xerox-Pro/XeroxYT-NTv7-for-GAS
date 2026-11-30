// The original frontend is embedded as a document, not loaded from its Vercel URL.
function script(source){return '<script>'+source.replace(/<\/script/gi,'<\\/script')+'</script>';}
function mustReplace(source,from,to){
 if(!source.includes(from))throw new Error('Anki source changed: '+from.slice(0,80));
 return source.replace(from,to);
}
export function buildAnkiDocument({homeHtml,studyHtml,css,editor,storage,create,library,share,study,id,libraryView}){
 const isStudy=id!==null;
 let html=isStudy?studyHtml:homeHtml;
 html=html.replace(/<script\b[^>]*\bsrc="[^"]+"[^>]*><\/script>/gi,'')
 .replace(/<link\b[^>]*(?:rel="(?:manifest|apple-touch-icon|stylesheet)")[^>]*>/gi,'');
 editor=mustReplace(editor,"(navigator.serviceWorker?.controller ? location.origin+'/vendor' : 'https://cdn.jsdelivr.net')","'https://cdn.jsdelivr.net'");
 // GAS edition allows zooming out below fit width as well as zooming in.
 editor=mustReplace(editor,"zoom=Math.max(1,Math.min(6,value));","zoom=Math.max(.25,Math.min(6,value));");
 editor=mustReplace(editor,"el('fit').textContent=Math.round(zoom*100)+'%';","el('fit').textContent=Math.round(zoom*100)+'%';el('smaller').disabled=zoom<=.25;el('larger').disabled=zoom>=6;");
 editor=mustReplace(editor,"location.replace('/#library')","window.__ankiNavigate('library')");
 editor=mustReplace(editor,"location.assign('/study.html?id='+encodeURIComponent(doc.id))","window.__ankiNavigate('study',doc.id)");
 create=mustReplace(create,"navigator.serviceWorker?.controller ? location.origin+'/vendor' : 'https://cdn.jsdelivr.net'","'https://cdn.jsdelivr.net'");
 create=mustReplace(create,"!navigator.serviceWorker?.controller","true");
 share=mustReplace(share,"(navigator.serviceWorker?.controller?'/vendor':'https://cdn.jsdelivr.net')","'https://cdn.jsdelivr.net'");
 study=mustReplace(study,"new URLSearchParams(location.search).get('id')","window.__ankiId");
 const offlineStart=library.indexOf('async function setupOffline(){');
 const offlineEnd=library.indexOf("if(location.hash==='#library')view(true);",offlineStart);
 if(offlineStart<0||offlineEnd<0)throw new Error('Anki offline integration mismatch');
 library=library.slice(0,offlineStart)+
  "async function setupOffline(){ $('localStatus').textContent='教材はこの端末に保存されます'; offline.textContent='GAS版ではサイト全体のオフラインインストールに対応していません。教材と書き込みは端末に保存されます。'; pack.hidden=true; }\nsetupOffline();\nif(window.__ankiLibrary)view(true);\n"+
  library.slice(offlineEnd+"if(location.hash==='#library')view(true);".length);
 const boot=
  'window.__ankiId='+JSON.stringify(id).replace(/</g,'\\u003c')+';window.__ankiLibrary='+JSON.stringify(libraryView)+';'+
  "window.__ankiNavigate=(page,id)=>parent.postMessage({type:'xerox-anki-navigation',page,id},'*');"+
  "const ankiNativeFetch=window.fetch.bind(window);window.fetch=(input,options)=>{const path=typeof input==='string'?input:'';if(path==='/api/gemma'||path==='/api/publish')return parent.fetch('/api/anki/'+path.split('/').pop(),options);return ankiNativeFetch(input,options);};"+
  "document.addEventListener('click',e=>{const a=e.target.closest?.('a');if(a?.getAttribute('href')==='/#library'){e.preventDefault();window.__ankiNavigate('library');}});";
 const parts=isStudy?[boot,storage,editor,study]:[boot,storage,editor,create,library,share];
 html=html.replace('</head>',()=>'<style>'+css.replace(/<\/style/gi,'<\\/style')+'</style></head>');
 return html.replace('</body>',()=>parts.map(script).join('\n')+'</body>');
}

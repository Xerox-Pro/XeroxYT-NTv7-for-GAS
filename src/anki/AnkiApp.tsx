import {useEffect,useMemo,useRef} from 'react';
import {Link,useLocation,useNavigate} from 'react-router-dom';
import AppSwitcher from '../components/AppSwitcher';
import homeHtml from './original/index.html.txt?raw';
import studyHtml from './original/study.html.txt?raw';
import css from './original/style.css.txt?raw';
import editor from './original/editor.js.txt?raw';
import storage from './original/storage.js.txt?raw';
import create from './original/create.js.txt?raw';
import library from './original/library.js.txt?raw';
import share from './original/share.js.txt?raw';
import study from './original/study.js.txt?raw';
import {buildAnkiDocument} from './document.mjs';
export default function AnkiApp(){
 const location=useLocation(),navigate=useNavigate(),frame=useRef<HTMLIFrameElement>(null);
 const id=location.pathname==='/anki/study'?new URLSearchParams(location.search).get('id'):null;
 const libraryView=location.pathname==='/anki/library';
 const page=useMemo(()=>buildAnkiDocument({homeHtml,studyHtml,css,editor,storage,create,library,share,study,id,libraryView}),[id,libraryView]);
 useEffect(()=>{
  const receive=(event:MessageEvent)=>{
   if(event.source!==frame.current?.contentWindow||event.data?.type!=='xerox-anki-navigation')return;
   const target=event.data.page;
   if(target==='library')navigate('/anki/library');
   else if(target==='home')navigate('/anki');
   else if(target==='study'&&typeof event.data.id==='string'&&event.data.id.length<=256)navigate('/anki/study?id='+encodeURIComponent(event.data.id));
  };
  window.addEventListener('message',receive);
  return()=>window.removeEventListener('message',receive);
 },[navigate]);
 return <section className="w-full flex flex-col" style={{height:'var(--gas-viewport-height, 100dvh)',minHeight:360,background:'#fff9ed'}}>
  <header className="shrink-0 flex items-center justify-between gap-3 px-3 border-b border-gray-200 bg-white text-gray-900" style={{minHeight:56}}>
   <AppSwitcher compact/><Link className="text-xs whitespace-nowrap underline" to="/">YouTubeに戻る</Link>
  </header>
  <iframe ref={frame} key={location.pathname+location.search} title="デジタル暗記ペン" srcDoc={page} sandbox="allow-scripts allow-same-origin allow-downloads allow-modals allow-popups allow-popups-to-escape-sandbox" allow="camera; ambient-light-sensor; clipboard-read; clipboard-write; web-share" className="block w-full flex-1 min-h-0 border-0" />
 </section>;
}

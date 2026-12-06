import { GlassControl } from './GlassControl';
import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {useLocation,useNavigate} from 'react-router-dom';
import {ChevronDown,Check,X} from 'lucide-react';
import {services,serviceForPath} from '../social/services.mjs';
const logos={youtube:'/app-icons/youtube.png',instagram:'/app-icons/instagram.png',tiktok:'/app-icons/tiktok.png',anki:'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="15" fill="#fff2dc"/><rect x="15" y="10" width="35" height="44" rx="5" fill="white" stroke="#b98b8c" stroke-width="2"/><path d="M22 22h20M22 31h20M22 40h20" stroke="#bbb" stroke-width="3" stroke-linecap="round"/><path d="M22 22h12" stroke="#ec6686" stroke-width="7"/><path d="M31 31h11" stroke="#56bb86" stroke-width="7"/><path d="M12 48 35 13l7 5-23 35-9 5Z" fill="#db4768"/></svg>')};
function ServiceIcon({service}:{service:string}){return service==='youtube'?<><img className="app-icon-light" src={logos.youtube} alt=""/><img className="app-icon-dark" src={'/app-icons/youtube-dark.png'} alt=""/></>:<img src={logos[service as keyof typeof logos]} alt=""/>;}
const DOUBLE_TAP_MS=500;
export default function AppSwitcher({compact=false}:{compact?:boolean}){
 const location=useLocation(),navigate=useNavigate(),active=serviceForPath(location.pathname);
 const [open,setOpen]=useState(false),trigger=useRef<HTMLButtonElement>(null),dialog=useRef<HTMLDialogElement>(null),pending=useRef<ReturnType<typeof setTimeout>|null>(null),lastTouch=useRef(0);
 const clearPending=()=>{if(pending.current!==null){clearTimeout(pending.current);pending.current=null;}};
 const home=()=>{clearPending();navigate(services.find(service=>service.id===active)?.home||'/');};
 const showPicker=()=>{clearPending();setOpen(true);};
 const tap=()=>{if(pending.current!==null){showPicker();return;}pending.current=setTimeout(home,DOUBLE_TAP_MS);};
 useEffect(()=>{setOpen(false);clearPending();},[location.pathname]);
 useEffect(()=>()=>clearPending(),[]);
 useEffect(()=>{if(!open)return;const node=dialog.current;if(!node)return;node.showModal();return()=>{node.close();trigger.current?.focus();};},[open]);
 return <div className={`app-switcher ${compact?'compact':''}`}><GlassControl ref={trigger} data-app-logo type="button" aria-label="ホームに戻る（ダブルタップでアプリを切り替え）" title="1回でホーム、ダブルタップでアプリ切り替え。キーボードは↓で選択。" aria-haspopup="dialog" aria-expanded={open}
 onPointerUp={event=>{if(event.pointerType==='touch'){lastTouch.current=Date.now();tap();}}}
 onClick={event=>{if(Date.now()-lastTouch.current<600)return;tap();}}
 onDoubleClick={showPicker} onKeyDown={event=>{if(event.key==='ArrowDown'){event.preventDefault();showPicker();}}}>
 <ServiceIcon service={active}/><span>{active==='youtube'?'XeroxYT-NT2 for GAS':services.find(service=>service.id===active)?.name}</span></GlassControl><GlassControl type="button" className="app-picker-trigger" aria-label="アプリ一覧を開く" onClick={showPicker}><ChevronDown size={16}/></GlassControl>
 {open&&createPortal(<dialog ref={dialog} className="app-picker" aria-labelledby="app-picker-title" onCancel={()=>setOpen(false)} onClick={event=>{if(event.target===event.currentTarget)setOpen(false);}}><div className="app-picker-content"><header><div><small>Xerox apps</small><h2 id="app-picker-title">アプリを選択</h2></div><GlassControl aria-label="閉じる" onClick={()=>setOpen(false)}><X size={22}/></GlassControl></header><div className="app-picker-grid">{services.map(service=><GlassControl key={service.id} aria-current={active===service.id?'page':undefined} onClick={()=>{setOpen(false);if(service.id!==active){window.dispatchEvent(new CustomEvent('xerox-service-switch',{detail:service.id}));navigate(service.home);}}}><ServiceIcon service={service.id}/><span>{service.name}</span>{active===service.id&&<Check size={17}/>}</GlassControl>)}</div><p>動画・SNS・学習ツールを切り替えられます。</p></div></dialog>,document.body)}
 </div>;
}

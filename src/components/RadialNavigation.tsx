import {useEffect,useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {GlassMenu,GlassMenuTrigger,GlassMenuContent,GlassMenuItem} from './liquid-glass/glass-menu';
import {Bell, Folder, History, Home, MessageCircle, PlaySquare, Settings, ShieldCheck, Wrench, Menu, Zap} from 'lucide-react';
import './radial-navigation.css';

export const navigationDialogId = 'xerox-page-navigation';

const primary = [
  {path: '/', label: 'ホーム', view: 'home', Icon: Home},
  {path: '/feed/subscriptions', label: '登録チャンネル', view: 'subscriptions', Icon: PlaySquare},
  {path: '/shorts', label: 'ショート', view: 'shorts', Icon: Zap},
  {path: '/feed/library', label: 'ライブラリ', view: 'library', Icon: Folder},
  {path: '/messages', label: 'DM', view: 'messages', Icon: MessageCircle},
  {path: '/feed/history', label: '履歴', view: 'history', Icon: History},
];

const secondary = [
  {path: '/announcements', label: 'お知らせ', view: 'announcements', Icon: Bell},
  {path: '/settings', label: '設定', view: 'settings', Icon: Settings},
  {path: '/debug/api', label: 'APIデバッグ', view: 'debug', Icon: Wrench},
];
const system = {path: '/system/settings', label: 'システム設定', view: 'system', Icon: ShieldCheck};

export default function PageMenu({onHome,currentView,showSystemSettings}:{onHome:()=>void;currentView:string;showSystemSettings:boolean}) {
  const navigate=useNavigate();
  const [unread,setUnread]=useState(0);
  useEffect(()=>{
    const changed=(event:Event)=>setUnread(Number((event as CustomEvent).detail)||0);
    window.addEventListener('xerox-dm-unread',changed);
    return ()=>window.removeEventListener('xerox-dm-unread',changed);
  },[]);
  const links=[...primary,...secondary,...(showSystemSettings?[system]:[])];
  return <GlassMenu><GlassMenuTrigger className="radial-menu-trigger" aria-label="ページメニューを開く"><Menu size={22}/></GlassMenuTrigger>
    <GlassMenuContent align="end" className="max-h-[75dvh] overflow-y-auto" aria-label="移動先">
      {links.map(({path,label,view,Icon})=><GlassMenuItem key={path} aria-current={view===currentView?'page':undefined}
        onSelect={()=>path==='/'?onHome():navigate(path)}><Icon size={18}/>{label}{view==='messages' && unread>0 && <span>{unread}</span>}</GlassMenuItem>)}
    </GlassMenuContent></GlassMenu>;
}

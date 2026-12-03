import {useEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent, type Ref} from 'react';
import {Link, useLocation} from 'react-router-dom';
import {Bell, ChevronLeft, ChevronRight, Folder, History, Home, MessageCircle, PlaySquare, Settings, ShieldCheck, Wrench, X, Zap} from 'lucide-react';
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

const visibleCount = 4;
const pageLinks = [...primary, ...secondary];

export default function RadialNavigation({dialogRef, onClose, onHome, currentView, showSystemSettings}: {
  dialogRef: Ref<HTMLDialogElement>;
  onClose: () => void;
  onHome: () => void;
  currentView: string;
  showSystemSettings: boolean;
}) {
  const [unread, setUnread] = useState(0);
  const [rotation, setRotation] = useState(0);
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{id: number; x: number; y: number; rotation: number; active: boolean} | null>(null);
  const links = showSystemSettings ? [...pageLinks, system] : pageLinks;
  const count = links.length;
  const wrap = (index: number) => (index % count + count) % count;
  const rotate = (direction: number) => setRotation(value => (value + direction + count) % count);
  const location = useLocation();
  useEffect(() => {
    const changed = (event: Event) => setUnread(Number((event as CustomEvent).detail) || 0);
    window.addEventListener('xerox-dm-unread', changed);
    return () => window.removeEventListener('xerox-dm-unread', changed);
  }, []);
  useEffect(() => { onClose(); setRotation(0); }, [location.key, onClose]);

  function select(event: MouseEvent<HTMLAnchorElement>, view: string) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    onClose();
    if (view === 'home') {
      event.preventDefault();
      onHome();
    }
  }

  function renderLink({path, label, view, Icon}: typeof system, index: number) {
    const slot = wrap(index - rotation + 1) - 1;
    const opacity = Math.max(0, Math.min(1, 1 + slot, visibleCount - slot));
    const visible = opacity >= .5;
    const angle = Math.min(slot, visibleCount) * 30;
    return <div key={path} className="radial-navigation-position"
      aria-hidden={!visible || undefined} style={{'--angle': `${angle}deg`, '--menu-opacity': opacity} as CSSProperties}>
      <Link to={path} className="radial-navigation-tile" aria-current={currentView === view ? 'page' : undefined}
        tabIndex={visible ? undefined : -1} onClick={event => select(event, view)}>
        <Icon size={20} aria-hidden="true" />
        <span>{label}</span>
        {view === 'messages' && unread > 0 && <span className="radial-navigation-unread" aria-label={`未読 ${unread} 件`}>{unread > 99 ? '99+' : unread}</span>}
      </Link>
    </div>;
  }

  function finishDrag(event: PointerEvent<HTMLElement>) {
    const current = drag.current;
    if (current?.id !== event.pointerId) return;
    drag.current = null;
    setDragging(false);
  }

  return <dialog id={navigationDialogId} ref={dialogRef} className="radial-navigation" aria-label="ページメニュー"
    onClick={event => { if (event.target === event.currentTarget) onClose(); }}
    onCancel={event => { if (event.target === event.currentTarget) { event.preventDefault(); onClose(); } }}>
    <nav className="radial-navigation-orbit" aria-label="移動先" data-dragging={dragging || undefined}
      onKeyDown={event => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        event.preventDefault();
        const direction = event.key === 'ArrowLeft' ? -1 : 1;
        event.currentTarget.querySelector<HTMLButtonElement>(direction < 0 ? '[data-previous]' : '[data-next]')?.focus();
        rotate(direction);
      }}
      onPointerDown={event => {
        if (!event.isPrimary || event.button !== 0 || (event.target as Element).closest('button')) return;
        drag.current = {id:event.pointerId, x:event.clientX, y:event.clientY, rotation, active:false};
      }}
      onPointerMove={event => {
        const current = drag.current;
        if (!current || current.id !== event.pointerId) return;
        const dx = event.clientX - current.x;
        const dy = event.clientY - current.y;
        if (!current.active) {
          if (Math.hypot(dx, dy) < 8) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          current.active = true;
          setDragging(true);
        }
        const radius = event.currentTarget.getBoundingClientRect().width * .75;
        setRotation(wrap(current.rotation - (dy + dx) / (radius * .6)));
      }}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
      onLostPointerCapture={finishDrag}
      onPointerLeave={event => { if (!drag.current?.active) finishDrag(event); }}>
      <button autoFocus type="button" className="radial-navigation-close" onClick={onClose} aria-label="ページメニューを閉じる">
        <X size={23} aria-hidden="true" />
      </button>
      {links.map(renderLink)}
      <div className="radial-navigation-controls">
        <button type="button" data-previous aria-label="前のメニュー項目" onClick={() => rotate(-1)}><ChevronLeft size={22}/></button>
        <button type="button" data-next aria-label="次のメニュー項目" onClick={() => rotate(1)}><ChevronRight size={22}/></button>
      </div>
    </nav>
  </dialog>;
}

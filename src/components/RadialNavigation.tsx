import {useEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent, type Ref} from 'react';
import {Link, useLocation} from 'react-router-dom';
import {Bell, Folder, History, Home, MessageCircle, PlaySquare, Settings, ShieldCheck, Wrench, X, Zap} from 'lucide-react';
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
const radiansPerItem = Math.PI / 6;
type Drag = {
  id: number;
  centerX: number;
  centerY: number;
  angle: number;
  rotation: number;
  active: boolean;
};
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
  const drag = useRef<Drag | null>(null);
  const frame = useRef(0);
  const closeButton = useRef<HTMLButtonElement>(null);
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
  useEffect(() => {
    onClose();
    setRotation(0);
    return () => {
      cancelAnimationFrame(frame.current);
      frame.current = 0;
      drag.current = null;
    };
  }, [location.key, onClose]);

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
      <Link to={path} draggable={false} className="radial-navigation-tile" aria-current={currentView === view ? 'page' : undefined}
        tabIndex={visible ? undefined : -1} onClick={event => select(event, view)}>
        <Icon size={20} aria-hidden="true" />
        <span>{label}</span>
        {view === 'messages' && unread > 0 && <span className="radial-navigation-unread" aria-label={`未読 ${unread} 件`}>{unread > 99 ? '99+' : unread}</span>}
      </Link>
    </div>;
  }

  function moveDrag(event: PointerEvent<HTMLElement>) {
    const current = drag.current;
    if (!current || current.id !== event.pointerId) return;

    const x = event.clientX - current.centerX;
    const y = event.clientY - current.centerY;
    // Close to the pivot, small pointer movements would cause large angle jumps.
    if (Math.hypot(x, y) < 24) return;
    const angle = Math.atan2(y, -x);
    const delta = angle - current.angle;
    const swept = Math.atan2(Math.sin(delta), Math.cos(delta));
    if (!current.active) {
      if (Math.abs(swept) < .025) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      current.active = true;
      setDragging(true);
    }
    current.angle = angle;
    current.rotation -= swept / radiansPerItem;
    if (!frame.current) {
      frame.current = requestAnimationFrame(() => {
        frame.current = 0;
        setRotation(current.rotation);
      });
    }
  }

  function finishDrag(event: PointerEvent<HTMLElement>) {
    const current = drag.current;
    if (current?.id !== event.pointerId) return;
    drag.current = null;
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    if (current.active) setRotation(current.rotation);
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
        closeButton.current?.focus();
        rotate(direction);
      }}
      onPointerDown={event => {
        if (!event.isPrimary || event.button !== 0 || (event.target as Element).closest('button')) return;
        const pivot = closeButton.current?.getBoundingClientRect();
        if (!pivot) return;
        const centerX = pivot.left + pivot.width / 2;
        const centerY = pivot.top + pivot.height / 2;
        drag.current = {
          id:event.pointerId, centerX, centerY,
          angle:Math.atan2(event.clientY - centerY, centerX - event.clientX),
          rotation, active:false,
        };
      }}
      onPointerMove={moveDrag}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
      onLostPointerCapture={finishDrag}
      onPointerLeave={event => { if (!drag.current?.active) finishDrag(event); }}>
      <button ref={closeButton} autoFocus type="button" className="radial-navigation-close" onClick={onClose} aria-label="ページメニューを閉じる">
        <X size={23} aria-hidden="true" />
      </button>
      {links.map(renderLink)}
    </nav>
  </dialog>;
}

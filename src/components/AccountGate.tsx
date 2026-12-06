import { GlassActionButton } from './liquid-glass/glass-action-button';
import { useCallback, useEffect, useRef, useState, createContext, useContext, type ReactNode, type FormEvent } from 'react';
import VisualModes from './VisualModes';
import DirectMessages from './DirectMessages';
import MessageNotifications from './MessageNotifications';
import TermsGate,{RegistrationTerms} from './TermsAgreement';
import '../terms.css';

type Item = { videoId: string; timestamp?: number; [key: string]: unknown };
type User = { id: string; username: string; admin?: boolean; termsAccepted?: boolean };
type Cache = { history: Item[]; version: number; dirty: boolean };
type BanRecord = { userId?: string; username?: string; detectedAt: number };
export const AccountContext = createContext<{ username: string; isMaster?: boolean; logout: () => Promise<void> } | null>(null);
export const useSiteAccount = () => useContext(AccountContext);
const LEGACY_KEY = 'xerox_watch_history';
const SESSION_HINT_KEY = 'xerox_site_session_hint';
const BAN_LOCK_KEY = 'xerox_device_ban_v2';
const accountKey = (id: string) => `xerox_account_history_${id}`;
const historyWindowMs = 12 * 60 * 60 * 1000;
const japanOffsetMs = 9 * 60 * 60 * 1000;
const historyWindow = (now = Date.now()) => Math.floor((now + japanOffsetMs) / historyWindowMs);
// These values are device-local; keep them separate when accounts share a browser.
const deviceKeys = ['xerox_youtube_linked', 'xerox_short_history', 'xerox_youtube_credentials', 'xerox_user_info', 'xerox_subscriptions', 'xerox_user_playlists', 'xerox_ai_interests', 'xerox_video_cache'];
function switchDeviceAccount(id: string) {
  const previous = localStorage.getItem('xerox_last_account_id');
  if (previous === id) return;
  for (const key of deviceKeys) {
    const old = localStorage.getItem(key);
    if (old !== null) localStorage.setItem(`xerox_device_${previous || 'legacy'}_${key}`, old);
    const next = localStorage.getItem(`xerox_device_${id}_${key}`);
    if (next === null) localStorage.removeItem(key); else localStorage.setItem(key, next);
  }
}

const read = <T,>(key: string, fallback: T): T => { try { return JSON.parse(localStorage.getItem(key) || '') as T; } catch { return fallback; } };
const merge = (...lists: Item[][]): Item[] => {
  const seen = new Map<string, Item>();
  lists.flat().forEach(item => {
    if (!item || typeof item.videoId !== 'string') return;
    const previous = seen.get(`${item.type || 'video'}:${item.videoId}`);
    if (!previous || Number(item.timestamp || 0) > Number(previous.timestamp || 0)) seen.set(`${item.type || 'video'}:${item.videoId}`, item);
  });
  const sorted = [...seen.values()].sort((a, b) => Number(b.timestamp || 0) - Number(a.timestamp || 0));
  return [...sorted.filter(item => item.type !== 'short').slice(0, 50), ...sorted.filter(item => item.type === 'short').slice(0, 50)];
};
async function api(path: string, method = 'GET', body?: unknown) {
  const response = await fetch(`/api/account${path}`, { method, credentials: 'same-origin', cache: 'no-store', ...(body === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }) });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error=Object.assign(new Error(data.error || '通信に失敗しました。'), { status: response.status, code:data.code });
    if(data.code==='ACCOUNT_BANNED')window.dispatchEvent(new CustomEvent('xerox-account-banned'));
    throw error;
  }
  return data;
}

export default function AccountGate({ children }: { children: ReactNode }) {
  const [timeoutUntil,setTimeoutUntil]=useState(0);
  useEffect(()=>{
    const listener=(event:Event)=>setTimeoutUntil(Number((event as CustomEvent).detail?.suspendedUntil)||Date.now()+600000);
    window.addEventListener('xerox-account-timeout',listener);
    return()=>window.removeEventListener('xerox-account-timeout',listener);
  },[]);
  useEffect(()=>{
    if(!timeoutUntil)return;
    const timer=setTimeout(()=>setTimeoutUntil(0),Math.max(0,timeoutUntil-Date.now()));
    return()=>clearTimeout(timer);
  },[timeoutUntil]);
  const [initialBan] = useState<BanRecord | null>(()=>read<BanRecord|null>(BAN_LOCK_KEY,null));
  const [cachedUser] = useState<User | null>(() => { const handoff=(window as any).__XEROX_ACCOUNT_HANDOFF__;if(handoff&&Date.now()-handoff.savedAt<30000&&handoff.user?.id&&handoff.user?.username)return handoff.user;const hint = read<User | null>(SESSION_HINT_KEY, null); return hint && typeof hint.id === 'string' && typeof hint.username === 'string' && localStorage.getItem('xerox_last_account_id') === hint.id ? hint : null; });
  const [user, setUser] = useState<User | null>(cachedUser);
  const [phase, setPhase] = useState<'checking' | 'login' | 'loading' | 'ready' | 'error' | 'banned'>(initialBan?'banned':cachedUser ? 'ready' : 'login');
  const [banRecord,setBanRecord]=useState<BanRecord|null>(initialBan);
  const banRef=useRef(banRecord);banRef.current=banRecord;
  const [register, setRegister] = useState(false);
  const [agreedVersion,setAgreedVersion]=useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [migrate, setMigrate] = useState(false);
  const [message, setMessage] = useState('');
  const cache = useRef<Cache>(cachedUser ? read<Cache>(accountKey(cachedUser.id), { history: [], version: 0, dirty: false }) : { history: [], version: 0, dirty: false });
  const active = useRef<User | null>(cachedUser);
  const serverAuthenticated=useRef(false);
  const authEpoch = useRef(0);
  const sync = useRef<() => Promise<void>>(async () => {});
  useEffect(()=>{const prepare=async()=>{const current=active.current;if(current)(window as any).__XEROX_ACCOUNT_HANDOFF__={user:current,savedAt:Date.now()};return true;};(window as any).__XEROX_GAS_BEFORE_UPDATE__=prepare;return()=>{if((window as any).__XEROX_GAS_BEFORE_UPDATE__===prepare)delete (window as any).__XEROX_GAS_BEFORE_UPDATE__;};},[]);
  const lockBanned=useCallback(()=>{
    authEpoch.current++;
    const current=active.current||cachedUser;
    const record={...(current?.id?{userId:current.id}:{}),...(current?.username?{username:current.username}:{}),detectedAt:Date.now()};
    localStorage.setItem(BAN_LOCK_KEY,JSON.stringify(record));setBanRecord(record);setPhase('banned');serverAuthenticated.current=false;
  },[cachedUser]);

  useEffect(()=>{const banned=()=>lockBanned();window.addEventListener('xerox-account-banned',banned);return()=>window.removeEventListener('xerox-account-banned',banned);},[lockBanned]);
  const persist = (u: User) => localStorage.setItem(accountKey(u.id), JSON.stringify({...cache.current,savedAt:new Date().toISOString()}));
  const publishHistory = (history: Item[]) => {
    localStorage.setItem(LEGACY_KEY, JSON.stringify(history.filter(item => item.type !== 'short')));
    localStorage.setItem('xerox_short_history', JSON.stringify(history.filter(item => item.type === 'short')));
    window.dispatchEvent(new CustomEvent('xerox-history-remote', { detail: history }));
  };
  const activate = useCallback((u: User, importLegacy = false) => {
    const legacy = read<Item[]>(LEGACY_KEY, []);
    if (!localStorage.getItem('xerox_last_account_id') && !localStorage.getItem('xerox_legacy_history_backup')) {
      localStorage.setItem('xerox_legacy_history_backup', JSON.stringify(legacy));
    }
    if (active.current?.id !== u.id) {
      cache.current = read<Cache>(accountKey(u.id), {history:[],version:0,dirty:false});
      switchDeviceAccount(u.id);
      publishHistory(cache.current.history);
    }
    if (importLegacy) {
      cache.current = {...cache.current, history:merge(cache.current.history, legacy), dirty:true};
      persist(u);
      publishHistory(cache.current.history);
    }
    localStorage.setItem('xerox_last_account_id', u.id);
    localStorage.setItem(SESSION_HINT_KEY, JSON.stringify(u));
    active.current=u;serverAuthenticated.current=true;setUser(u);setPhase('ready');setMessage('');
  }, []);

  sync.current = async () => {
    const u=active.current;
    if(!u||u.termsAccepted!==true||!serverAuthenticated.current||document.hidden||!navigator.onLine)return;
    const epoch=authEpoch.current;
    const current=()=>epoch===authEpoch.current&&active.current?.id===u.id&&serverAuthenticated.current;
    const key=accountKey(u.id)+':sync-window';
    const run=async()=>{
      if(!current()||document.hidden||!navigator.onLine)return;
      const slot=historyWindow();
      const previous=Number(localStorage.getItem(key));
      if(previous>=slot)return;
      // Claim this half-day before contacting the server, including across reloads.
      localStorage.setItem(key,String(slot));
      try {
        const remote=await api('/history');
        if(!current())return;
        if(!Array.isArray(remote.history)||!Number.isSafeInteger(remote.version))throw Error('履歴の応答が不正です。');
        const local=read<Cache>(accountKey(u.id),cache.current);
        const history=local.dirty
          ? (local.version===remote.version?local.history:merge(local.history,remote.history))
          : remote.history;
        cache.current={history,version:remote.version,dirty:local.dirty};
        persist(u);
        publishHistory(history);
        if(!local.dirty)return;
        const result=await api('/history','PUT',{history,version:remote.version});
        if(!current())return;
        if(!Number.isSafeInteger(result.version))throw Error('履歴の応答が不正です。');
        const latest=read<Cache>(accountKey(u.id),cache.current);
        cache.current={...latest,version:result.version,dirty:JSON.stringify(latest.history)!==JSON.stringify(history)};
        persist(u);
        setMessage('');
      }catch(err:any){
        if(!current())return;
        if(err.status===401)serverAuthenticated.current=false;
        if(err.code==='TERMS_REQUIRED'){
          const pending={...u,termsAccepted:false};
          active.current=pending;setUser(pending);
          localStorage.setItem(SESSION_HINT_KEY,JSON.stringify(pending));
        }else{
          setMessage('履歴は端末に保持しています。次の同期枠で再試行します。');
        }
      }
    };
    if(navigator.locks){
      let started=false;
      try{await navigator.locks.request(key,()=>{started=true;return run();});}
      catch(error){if(started)throw error;await run();}
    }else await run();
  };

  useEffect(() => {
    let cancelled=false;
    const epoch=authEpoch.current;
    void api('/session').then(({user:existing})=>{
      if(cancelled||authEpoch.current!==epoch)return;
      if(!existing?.id)throw Error('Invalid session response');
      if(banRef.current){localStorage.removeItem(BAN_LOCK_KEY);setBanRecord(null);}
      activate(existing);
    }).catch((err:any)=>{
      if(cancelled||authEpoch.current!==epoch)return;
      serverAuthenticated.current=false;
      if(err.code==='ACCOUNT_BANNED'){lockBanned();return;}
      if(err.status===401&&banRef.current){setMessage('解除状況の確認には、同じアカウントで本人確認してください。');setPhase('login');return;}
      if(active.current)setMessage('接続・認証を確認できません。端末内のデータを保持して表示しています。');
      else if(err.status===401)setPhase('login');
      else{setMessage('ログイン状態を確認できません。通信環境を確認してください。');setPhase('error');}
    });
    return()=>{cancelled=true;};
  },[activate,lockBanned]);

  useEffect(()=>{
    if(phase!=='ready'||user?.termsAccepted!==true)return;
    let timer:ReturnType<typeof setTimeout>;
    const resume=()=>{
      clearTimeout(timer);
      void sync.current().catch(()=>setMessage('履歴の同期を開始できませんでした。'));
      timer=setTimeout(resume,(historyWindow()+1)*historyWindowMs-japanOffsetMs-Date.now());
    };
    resume();
    window.addEventListener('online',resume);
    document.addEventListener('visibilitychange',resume);
    return()=>{clearTimeout(timer);window.removeEventListener('online',resume);document.removeEventListener('visibilitychange',resume);};
  },[phase,user]);

  useEffect(() => {
    const changed = (event: Event) => {
      const u = active.current;
      if (!u) return;
      const history = (event as CustomEvent<Item[]>).detail;
      if (!Array.isArray(history)) return;
      if (JSON.stringify(history) === JSON.stringify(cache.current.history)) return;
      cache.current = { ...cache.current, history, dirty: true }; persist(u);
    };
    window.addEventListener('xerox-history-change', changed);
    return () => window.removeEventListener('xerox-history-change', changed);
  }, []);

  if(timeoutUntil>Date.now()&&phase!=='banned')return <main className="min-h-screen bg-gray-950 text-white flex items-center justify-center p-5"><section role="alert" className="max-w-md rounded-3xl border border-amber-700 bg-gray-900 p-8 text-center"><h1 className="text-2xl font-bold">警告：一時的に利用を停止しています</h1><p className="mt-4 text-sm">過剰なリクエストを検出しました。{new Date(timeoutUntil).toLocaleTimeString('ja-JP')}までお待ちください。解除後に再発するとBANされます。</p></section></main>;
  const loginForm = useRef<HTMLFormElement>(null);
  async function submit() {
    if (!loginForm.current?.reportValidity()) throw new Error('入力内容を確認してください');
    setMessage('');
    if (register && password !== confirm) { setMessage('パスワードが一致しません。'); throw new Error('入力内容を確認してください'); }
    if(register&&!agreedVersion){setMessage('利用規約を確認し、同意してください。');throw new Error('規約への同意が必要です');}
    try {
      authEpoch.current++;
      setPhase('loading');
      sessionStorage.removeItem('xerox_guest');
      const result = await api(register ? '/register' : '/login', 'POST', { username, password, ...(register?{termsAccepted:true,termsVersion:agreedVersion}:{}) });
      setPassword('');setConfirm('');activate(result.user,migrate);
    } catch (err:any) { if(err?.code==='ACCOUNT_BANNED'){lockBanned();return;}setMessage(err instanceof Error ? err.message : 'ログインに失敗しました。'); setPhase('login'); throw err; }
  }
  async function logout() {
    try { authEpoch.current++; await api('/logout', 'POST', {});serverAuthenticated.current=false; active.current = null; localStorage.removeItem(SESSION_HINT_KEY); setUser(null); setPhase('login'); setMessage(''); }
    catch { setMessage('ログアウトできませんでした。'); }
  }
  if (phase === 'ready' && user) return <AccountContext.Provider value={{ username: user.username, ...(user.admin?{isMaster:true}:{}), logout }}><TermsGate key={user.id} alreadyAccepted={user.termsAccepted===true} onAccepted={()=>{if(active.current)activate({...active.current,termsAccepted:true});}} onLogout={()=>void logout()}><VisualModes/><MessageNotifications/>{children}{message && <div role="status" className="fixed top-16 right-4 z-[200] bg-gray-900 text-white text-xs p-3 rounded-xl max-w-xs shadow-lg">{message}{!serverAuthenticated.current&&<button type="button" className="block mt-2 underline" onClick={()=>{setPassword('');setConfirm('');setPhase('login');setMessage('端末内のデータを保持したまま再接続します。');}}>再ログインして同期を再開</button>}</div>}</TermsGate></AccountContext.Provider>;

  if(phase==='banned')return <><DirectMessages appealOnly/><main className="min-h-screen bg-gray-950 text-white flex items-center justify-center p-5"><section className="w-full max-w-md rounded-3xl border border-red-900 bg-gray-900 p-8 text-center shadow-2xl" role="alert"><div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-950 text-3xl" aria-hidden="true">!</div><h1 className="mt-5 text-2xl font-bold">このアカウントはBANされています</h1><p className="mt-3 text-sm leading-6 text-gray-300">この端末では、新しいアカウントの作成、ログアウト、アカウント切り替えなどの操作はできません。</p>{banRecord?.username&&<p className="mt-4 text-xs text-gray-500">対象アカウント: @{banRecord.username}</p>}<p className="mt-5 text-xs text-gray-500">BANが解除された場合は、この画面を再読み込みしてください。</p></section></main></>;

  return <main className="cinema-entry min-h-screen bg-gray-50 flex items-center justify-center p-5"><section className="w-full max-w-md bg-white rounded-3xl shadow-lg border border-gray-100 p-7 sm:p-9"><h1 className="text-2xl font-bold text-gray-900">XeroxYT-NT2 for GAS</h1><p className="text-sm text-gray-500 mt-2">アカウントにログインして、視聴履歴を端末とクラウドに保存します。</p>{phase === 'error' ? <><p className="mt-6 text-red-700" role="alert">{message}</p><button className="mt-4 rounded-xl bg-gray-900 text-white px-4 py-2" onClick={() => window.location.reload()}>再試行</button></> : <form ref={loginForm} onSubmit={event=>event.preventDefault()} className="mt-7 space-y-4"><h2 className="text-lg font-semibold">{register ? '新規アカウント作成' : 'ログイン'}</h2><label className="block text-sm">ユーザー名<input autoComplete="username" value={username} onChange={e => setUsername(e.target.value)} required minLength={3} maxLength={32} pattern="[A-Za-z0-9_]+" className="mt-1 w-full rounded-xl border border-gray-300 px-3 py-2.5" placeholder="英数字と _" /></label><label className="block text-sm">パスワード<input type="password" autoComplete={register ? 'new-password' : 'current-password'} value={password} onChange={e => setPassword(e.target.value)} required minLength={12} maxLength={128} className="mt-1 w-full rounded-xl border border-gray-300 px-3 py-2.5" placeholder="12文字以上" /></label>{register && <label className="block text-sm">パスワード（確認）<input type="password" autoComplete="new-password" value={confirm} onChange={e => setConfirm(e.target.value)} required className="mt-1 w-full rounded-xl border border-gray-300 px-3 py-2.5" /></label>}{!localStorage.getItem('xerox_last_account_id') && <label className="flex items-start gap-2 text-sm text-gray-600"><input type="checkbox" checked={migrate} onChange={e => setMigrate(e.target.checked)} className="mt-1" />この端末にある以前の視聴履歴を取り込む</label>}{register&&<RegistrationTerms onChange={setAgreedVersion}/>} {message && <p className="text-sm text-red-700" role="alert">{message}</p>}<GlassActionButton type="submit" material="tinted" onAction={submit} pendingLabel="処理中…" resetKey={register} disabled={phase === 'loading'||(register&&!agreedVersion)} className="w-full bg-gray-900 disabled:opacity-60 text-white rounded-xl py-3 font-semibold">{phase === 'loading' ? '処理中…' : register ? 'アカウントを作成' : 'ログイン'}</GlassActionButton><button type="button" onClick={() => { setRegister(!register);setAgreedVersion('');setMessage(''); }} className="w-full text-sm text-blue-700 py-2">{register ? 'すでにアカウントを持っている' : '新規アカウントを作成'}</button>{register && <p className="text-xs text-gray-500">パスワード再設定機能はまだありません。忘れないよう安全に保管してください。</p>}</form>}</section></main>;
}

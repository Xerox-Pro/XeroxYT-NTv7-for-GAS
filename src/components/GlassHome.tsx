import {useMemo, useState} from 'react';
import {Link} from 'react-router-dom';
import {History, Library, Play, Settings2, TvMinimalPlay} from 'lucide-react';
import {findResumeItems} from '../lib/playbackPosition.mjs';
import type {Video, WatchHistoryItem} from '../types';
import {formatDuration} from '../utils';
import ThumbnailPreview from './ThumbnailPreview';
import VideoThumbnail from './VideoThumbnail';
import rimMap from '../assets/lens-rim.png?inline';

const shortcuts = [
  {to: '/feed/library', label: 'ライブラリ', Icon: Library},
  {to: '/feed/history', label: '視聴履歴', Icon: History},
  {to: '/feed/subscriptions', label: '登録チャンネル', Icon: TvMinimalPlay},
  {to: '/settings', label: '表示・再生設定', Icon: Settings2},
];

interface Props {
  history: WatchHistoryItem[];
  videos: Video[];
  onPlay: (id: string, video?: Video) => void;
}

type Pick = {id: string; title: string; author: string; image?: string; time?: number; video?: Video};

// The red and green channels move only the curved rim of the lens.
// Technique: https://kube.io/blog/liquid-glass-css-svg/
export function GlassLens() {
  return <svg className="cinema-filter" width="0" height="0" aria-hidden="true" focusable="false">
    <defs><filter id="cinema-rim" x="0" y="0" width="100%" height="100%" primitiveUnits="objectBoundingBox" colorInterpolationFilters="sRGB">
      <feImage href={rimMap} x="0" y="0" width="1" height="1" preserveAspectRatio="none" result="rim"/>
      <feDisplacementMap in="SourceGraphic" in2="rim" scale=".23" xChannelSelector="R" yChannelSelector="G"/>
    </filter></defs>
  </svg>;
}

export default function GlassHome({history, videos, onPlay}: Props) {
  const picks = useMemo(() => {
    const items: Pick[] = findResumeItems(history).map(({video, time}) => ({
      id: video.videoId, title: video.title, author: video.author, image: video.thumbnailUrl, time
    }));
    for (const video of videos) {
      if (items.length === 5) break;
      if (!video.videoId || video.isShort || video.isUpcoming || video.playlistId || (video.type && video.type !== 'video') || items.some(item => item.id === video.videoId)) continue;
      items.push({id: video.videoId, title: video.title, author: video.author, image: video.videoThumbnails?.[0]?.url, video});
    }
    return items;
  }, [history, videos]);
  const [selection, setSelection] = useState('');
  const pick = picks.find(item => item.id === selection) ?? picks[0];
  return <section className="cinema-home" aria-label="ホーム">
    <header className="cinema-heading">
      <h1>ホーム</h1>
      <nav className="cinema-shortcuts" aria-label="ホームのショートカット">
        {shortcuts.map(({to, label, Icon}) => <Link key={to} to={to} aria-label={label} title={label}><Icon size={18}/><span>{label}</span></Link>)}
      </nav>
    </header>
    {pick && <div className="cinema-program">
      <article className="cinema-poster" aria-live="polite">
        <div className="cinema-art" key={pick.id}><VideoThumbnail videoId={pick.id} fallback={pick.image} sizes="(max-width: 700px) 100vw, 65vw"/>{!pick.video?.isLive && !pick.video?.isLiveContent && <ThumbnailPreview id={pick.id}/>}</div>
        <div className="cinema-caption">
          <div className="cinema-credit"><p>{pick.author}</p><h2>{pick.title}</h2></div>
          <button className="cinema-play" onClick={() => onPlay(pick.id, pick.video)}>
            <Play size={16} fill="currentColor" aria-hidden="true"/>
            <span>{pick.time ? '続きから再生' : '動画を再生'}{pick.time && <small>{formatDuration(pick.time)} から</small>}</span>
          </button>
        </div>
      </article>
      {picks.length > 1 && <nav className="cinema-strip" aria-label="ホームの動画を選ぶ">
        {picks.map(item => <button key={item.id} type="button" aria-pressed={pick.id === item.id} onClick={() => setSelection(item.id)}>
          <span className="cinema-still"><VideoThumbnail videoId={item.id} fallback={item.image} sizes="100px"/></span>
          <span className="cinema-track"><strong>{item.title}</strong><small>{item.author}</small></span>
        </button>)}
      </nav>}
    </div>}
  </section>;
}

import type {SVGProps} from 'react';

type IconProps = SVGProps<SVGSVGElement> & {size?: number | string};

// A 24-unit grid with clipped corners and a solid facet that survives at 16px.
function glyph(name: string, outline: string, facet?: string) {
  function Icon({size = 24, strokeWidth = 1.65, ...props}: IconProps) {
    return <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24"
      aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth={strokeWidth}
      strokeLinecap="round" strokeLinejoin="round" data-icon={name} {...props}>
      <path d={outline}/>
      {facet && <path d={facet} fill="currentColor" stroke="none"/>}
    </svg>;
  }
  Icon.displayName = name;
  return Icon;
}

export const Home = glyph('Home', 'M2.5 10.5 11 3.2q1-.8 2 0l8.5 7.3M5 9v10l1.5 1.5h11L19 19V9', 'M9.3 20v-5.5l2.7-2 2.7 2V20z');
export const Zap = glyph('Zap', 'm13.3 2.5-9 10.2 6.9.7-1 8.1 9.5-12-7-.4z', 'm13 4-2.1 7.2-4.1 1z');
export const Search = glyph('Search', 'M17.1 10.1a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM15.3 15.3l5.6 5.6', 'm17 16 1.6-.7 3.6 4.2-1.6 1.6z');
export const Play = glyph('Play', 'M6.5 4.4q0-1.1 1-.6l12.8 7.4q1.2.8 0 1.6L7.5 20.2q-1 .6-1-.6z', 'm7 4 4 3.9L7 19.8z');
export const PlayCircle = glyph('PlayCircle', 'M21 12a9 9 0 1 1-9-9q3 0 5.2 1.6M19.6 7.1l.7 1.3', 'm9 7.4 7.6 4.6L9 16.6z');
export const PlaySquare = glyph('PlaySquare', 'M3.2 7.5 6.5 4H19l1.8 1.8v11l-3.2 3.1H5L3.2 18z', 'm9.6 7.9 6.7 4-6.7 4.2z');
export const Pause = glyph('Pause', 'M5.6 5.2h4.1v13.6H5.6z', 'm14.3 5.2 4.3-1v14.6l-4.3 1z');
export const Folder = glyph('Folder', 'M3 8V5.6L4.7 4h5l2.7 3H19l2 2v9.4l-2.2 2H5L3 18.5zM3.4 10.5h10.8', 'm15 10 5.2-2.1v2.6L15 12z');
export const FolderPlus = glyph('FolderPlus', 'M3 9V5.5L4.5 4H10l2.6 3H19l2 2v9.5l-2 2H5l-2-2zM12 11v6m-3-3h6', 'M3.5 8.8h6L7 11H3.5z');
export const Library = glyph('Library', 'M3 5.4 6.7 4v15.7L3 21zM9.4 4h3.8v16H9.4zM15.8 5.7 19 4.4l3.1 14.8-3.2 1.1z', 'M10 6h2.6v3.1H10z');
export const History = glyph('History', 'M3.7 10.3A8.8 8.8 0 1 1 5.4 18M12 6.8V12l4 2.3', 'M2.4 5.9 8 11.2H2.4z');
export const Clock = glyph('Clock', 'M20.8 12a8.8 8.8 0 1 1-8.8-8.8c5 0 8.8 4 8.8 8.8ZM12 7v5l4.1 2.4', 'M10.6 2.8h2.8L12 5.5z');
export const Menu = glyph('Menu', 'M4 6.3h16M4 12h10.5M4 17.7h16', 'm17 10.3 4 1.7-4 1.7z');
export const SlidersHorizontal = glyph('SlidersHorizontal', 'M3 7h5m5 0h8M3 17h11m5 0h2M8 4.5h5v5H8zM14 14.5h5v5h-5z', 'M8 4.5h5L8 9z');
export const Sliders = glyph('Sliders', 'M7 3v8m0 4v6m10-18v3m0 5v10M4.5 11h5v4h-5zm10-5h5v5h-5z', 'M14.5 6h5l-5 4z');
export const Settings2 = glyph('Settings2', 'M3 7.3h10m5 0h3M3 16.7h3m5 0h10M13 7.3l2.5-2.8L18 7.3l-2.5 2.8z', 'm5.2 16.7 3.5-3.4 3.5 3.4-3.5 3.4z');
export const Settings = glyph('Settings', 'm9.4 3.3 5.2-.1 1.1 2.5 2.4.5 2.6 4.5-1.5 2 .4 2.5-3.1 4-2.6-.2-2.2 1.6-4.8-1.9-.6-2.5-2.3-1.4.1-5.1 2.3-1.3.7-2.6zM15.1 12a3.1 3.1 0 1 1-6.2 0 3.1 3.1 0 0 1 6.2 0Z', 'm10.2 3.4 3.3-.1-1.6 2.4z');
export const Bell = glyph('Bell', 'M4.1 16.8c2.1-2.2 2.3-4 2.3-7.2a5.6 5.6 0 0 1 11.2 0c0 3.1.2 5.1 2.3 7.2zM9.8 20a3.8 3.8 0 0 0 4.4 0', 'm10 4 2-2.5L14 4z');
export const BellRing = glyph('BellRing', 'M5.5 16.8c1.9-2.5 1.8-4.6 2-7.2a4.5 4.5 0 0 1 9 0c.2 2.6.1 4.7 2 7.2zM10 20q2 1.3 4 0M2 9q0-3.5 3-5m14 0q3 1.5 3 5', 'm10 5 2-2 2 2z');
export const Bookmark = glyph('Bookmark', 'M6 5.5 8.5 3H18v18l-6-3.9L6 21z', 'M6.5 5.4 9 3.5h6.4L6.5 8z');
export const Heart = glyph('Heart', 'M12 20.4 4.5 13Q.6 8.8 4.3 5.2q3.6-3.1 7.7.9 3.5-3.9 7.2-1.3 4.6 3.2.5 8z', 'm4.4 7.4 2-1.4 1.5.3-3.7 3z');
export const User = glyph('User', 'M15.8 7.2a3.8 3.8 0 1 1-7.6 0 3.8 3.8 0 0 1 7.6 0ZM3.5 20.5v-1.9c0-3.1 4-5.5 8.5-5.5s8.5 2.4 8.5 5.5v1.9z', 'm4 17.8 3.2-2-2.1 4H4z');
export const UserRound = glyph('UserRound', 'M20.8 12a8.8 8.8 0 1 1-17.6 0 8.8 8.8 0 0 1 17.6 0ZM6 18q1.3-4.2 6-4.2t6 4.2', 'M15 9a3 3 0 1 1-6 0 3 3 0 0 1 6 0z');
export const Users = glyph('Users', 'M13 7.8a3.6 3.6 0 1 1-7.2 0 3.6 3.6 0 0 1 7.2 0ZM2 20v-2.1q.6-4.1 7.4-4.1t7 4.1V20zM16.2 4.8a3.2 3.2 0 0 1 .1 6.1m2 3.1q4 1 3.7 5.4', 'm2.7 17.2 3-1.8L4.3 19H2.7z');
export const Check = glyph('Check', 'm3.8 12.2 5.1 5.1L20 6.6', 'm8.9 17.3 1.2-4.5 9.9-6.2z');
export const X = glyph('X', 'm5.8 5.8 12.4 12.4m-12.4 0L18.2 5.8', 'm15.6 7 3.5-2.2-1.9 3.7z');
export const CheckCircle2 = glyph('CheckCircle2', 'M20.4 10.3a8.6 8.6 0 1 1-4.7-6.1M7.7 11.9l3.2 3.3 9-9', 'm10.9 15.2.9-3.4 5.8-4z');
export const Plus = glyph('Plus', 'M12 4.4v15.2M4.4 12h15.2', 'm12 9.1 2.9 2.9-2.9 2.9-2.9-2.9z');
export const ChevronLeft = glyph('ChevronLeft', 'm14.8 4.7-7.2 7.3 7.2 7.3', 'm7.6 12 7.2-7.3-4.1 7.3z');
export const ChevronRight = glyph('ChevronRight', 'm9.2 4.7 7.2 7.3-7.2 7.3', 'm16.4 12-7.2-7.3 4.1 7.3z');
export const ChevronDown = glyph('ChevronDown', 'm4.7 9.2 7.3 7.2 7.3-7.2', 'm12 16.4 7.3-7.2-7.3 4.1z');
export const ChevronUp = glyph('ChevronUp', 'm4.7 14.8 7.3-7.2 7.3 7.2', 'M12 7.6l7.3 7.2-7.3-4.1z');
export const ChevronsDown = glyph('ChevronsDown', 'm5.5 5.6 6.5 6.2 6.5-6.2m-13 7 6.5 6.2 6.5-6.2', 'm12 18.8 6.5-6.2-6.5 3.4z');
export const ArrowRight = glyph('ArrowRight', 'M3 12h17m-6.6-6.4L20 12l-6.6 6.4', 'm20 12-6.6-6.4 3.2 6.4z');
export const ArrowLeft = glyph('ArrowLeft', 'M21 12H4m6.6-6.4L4 12l6.6 6.4', 'M4 12l6.6-6.4L7.4 12z');
export const ArrowUp = glyph('ArrowUp', 'M12 21V4m-6.4 6.6L12 4l6.4 6.6', 'M12 4l6.4 6.6L12 7.4z');
export const ArrowDown = glyph('ArrowDown', 'M12 3v17m-6.4-6.6L12 20l6.4-6.6', 'm12 20 6.4-6.6-6.4 3.2z');
export const MoveUp = glyph('MoveUp', 'M4.5 3.5h15M12 21V8m-5.2 5.3L12 8l5.2 5.3', 'm12 8 5.2 5.3-5.2-2.5z');
export const MoveDown = glyph('MoveDown', 'M4.5 20.5h15M12 3v13m-5.2-5.3L12 16l5.2-5.3', 'm12 16 5.2-5.3-5.2 2.5z');
export const AlignLeft = glyph('AlignLeft', 'M4 5.5h16M4 10h10M4 14.5h16M4 19h8', 'M16 9l4 1-4 1z');
export const MoreVertical = glyph('MoreVertical', 'M12 12h.01', 'm12 2 2.2 2.2L12 6.4l-2.2-2.2zm0 7.8 2.2 2.2-2.2 2.2L9.8 12zm0 7.8 2.2 2.2L12 22l-2.2-2.2z');
export const ExternalLink = glyph('ExternalLink', 'M10 4.7H5.5l-2 2v12l2 2h11.8l2-2V14M11 13 20 4m-6.6 0H20v6.5', 'M20 4v4.4L15.6 4z');
export const Link2 = glyph('Link2', 'm9.4 14.6 5.2-5.2M8 12.2l-2.2 2.2a3.2 3.2 0 0 0 4.5 4.5l3.4-3.4M10.4 8.5l3.4-3.4a3.2 3.2 0 1 1 4.5 4.5L16 12', 'm8.8 14.5 5.5-6.1.9 1.2z');
export const Share2 = glyph('Share2', 'm7.4 10.7 8.3-4.4m-8.3 7 8.3 4.4M7.9 12a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0ZM20.8 5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z', 'm18.3 15.6 3 3.1-3 3.1-3-3.1z');
export const Send = glyph('Send', 'm3 10 18-7-5.3 17.8-4.4-6.1-4.5 3 .6-5zM7.4 12.7 21 3', 'm11.3 14.7 9.2-11.2-6.8 13.7z');
export const MessageCircle = glyph('MessageCircle', 'M20.8 10.8c0 4.7-3.6 8-8.8 8-1.4 0-2.5-.2-3.4-.5l-5.3 2 1.4-5c-1-1.5-1.5-3-1.5-4.5 0-4.6 3.7-8 8.8-8s8.8 3.4 8.8 8z', 'M7.8 9.7H16l-2.8 2.1H7.8z');
export const MessageSquare = glyph('MessageSquare', 'M3 6.2 6.2 3H19l2 2v10l-2.3 2.3h-8.3l-5.9 4v-4H3z', 'M7 8.2h10l-2.5 2.2H7z');
export const ThumbsUp = glyph('ThumbsUp', 'M3 10h3.8v10H3zm6 9.3V10l3.5-4.3.8-3q3-.2 2.7 3.5l-.6 3.4h3.8q2.2 0 1.8 2.4l-1.4 6.3q-.4 1.8-2.2 1.8h-5z', 'M3 10h3.8L3 14z');
export const ThumbsDown = glyph('ThumbsDown', 'M3 4h3.8v10H3zm6 .7V14l3.5 4.3.8 3q3 .2 2.7-3.5l-.6-3.4h3.8q2.2 0 1.8-2.4l-1.4-6.3q-.4-1.8-2.2-1.8h-5z', 'M3 4h3.8L3 8z');
export const Volume2 = glyph('Volume2', 'M3 9h4l5-4.3v14.6L7 15H3zM15.4 8.6q3 3.4 0 6.8M18 5.6q5.5 6.4 0 12.8', 'M8 9l3.8-3.4v4.6z');
export const VolumeX = glyph('VolumeX', 'M3 9h4l5-4.3v14.6L7 15H3zm12.6.3 5.4 5.4m0-5.4-5.4 5.4', 'M8 9l3.8-3.4v4.6z');
export const Captions = glyph('Captions', 'M2.8 7 5 4.8h14l2.2 2.1v10.2L19 19.3H5l-2.2-2.2zM10 9.4H7.4L6.3 11v2.4l1.1 1.2H10m7.4-5.2h-2.7L13.5 11v2.4l1.2 1.2h2.7', 'M3.2 6.8 5 5h3L3.2 9z');
export const Video = glyph('Video', 'M2.5 7.3 5 5h8.4l1.8 1.9v10.2L13.4 19H5l-2.5-2.2zm12.7 2.6 6-3v10l-6-3z', 'M3 7.5 5.2 5.5h4L3 10z');
export const Tv = glyph('Tv', 'M2.6 7.2 5 5h14l2.4 2.2v9.4L19 19H5l-2.4-2.4zM8 21h8', 'M3 7.5 5.3 5.4h4L3 10z');
export const TvMinimalPlay = glyph('TvMinimalPlay', 'M2.6 7.3 5 5h14l2.4 2.3v9.1L19 18.8H5l-2.4-2.4zM8 21h8', 'm9.6 8.1 6.2 3.8-6.2 3.7z');
export const PictureInPicture2 = glyph('PictureInPicture2', 'M21 9V6.8L19.2 5H5L3 7v10l2 2h4', 'M12 12.8 13.8 11H21v8.5h-9z');
export const Maximize2 = glyph('Maximize2', 'M3.6 10.2V3.6h6.6m10.2 10.2v6.6h-6.6M4.2 4.2l6.2 6.2m3.2 3.2 6.2 6.2', 'M3.8 3.8h4.5L3.8 8.3z');
export const Minimize2 = glyph('Minimize2', 'm3.6 3.6 6.1 6.1m0-5.7v5.7H4m16.4 10.7-6.1-6.1m0 5.7v-5.7H20', 'M9.5 9.5H6l3.5-3.5z');
export const FastForward = glyph('FastForward', 'm3 5 9 7-9 7zm9 0 9 7-9 7z', 'm3.2 5.4 3.4 5.1-3.4 8z');
export const SkipForward = glyph('SkipForward', 'M4.4 4.9 15.8 12 4.4 19.1zM19.2 5v14', 'm4.6 5.2 3.1 3.5-3.1 10z');
export const SkipBack = glyph('SkipBack', 'M19.6 4.9 8.2 12l11.4 7.1zM4.8 5v14', 'm19.4 5.2-3.1 3.5 3.1 10z');
export const Repeat = glyph('Repeat', 'M3 11V8.8l2.6-2.6H19m2 6.8v2.2l-2.6 2.6H5', 'm16.2 2.7 4.1 3.5-4.1 3.5zM7.8 14.3l-4.1 3.5 4.1 3.5z');
export const Repeat1 = glyph('Repeat1', 'M3 11V8.8l2.6-2.6h12.8M21 13v2.2l-2.6 2.6H5.5M10.5 10.8l2-1.4V15', 'm16.5 3 3.8 3.2-3.8 3.2zM7.5 14.6l-3.8 3.2L7.5 21z');
export const Shuffle = glyph('Shuffle', 'M3 6.3h2.7c4.4 0 7.6 11.4 12.1 11.4H20M3 17.7h2.5c2.6 0 4-3.3 5.1-5.3M13.5 9c1.3-2 2.5-2.7 4.3-2.7H20', 'm17 3 4 3.3-4 3.3zm0 11.4 4 3.3-4 3.3z');
export const RotateCw = glyph('RotateCw', 'M20 10A8.3 8.3 0 1 0 19.5 16', 'M21 4v6.7h-6.2z');
export const RotateCcw = glyph('RotateCcw', 'M4 10A8.3 8.3 0 1 1 4.5 16', 'M3 4v6.7h6.2z');
export const RefreshCw = glyph('RefreshCw', 'M3.8 10A8.4 8.4 0 0 1 19 7.2m1.2 6.8A8.4 8.4 0 0 1 5 16.8', 'M20.4 3.5v5.6h-5.6zM3.6 20.5v-5.6h5.6z');
export const Loader2 = glyph('Loader2', 'M20.4 12a8.4 8.4 0 1 1-8.4-8.4', 'm14.6 2.8 5.1 2.8-2.6 2.1z');
export const LogIn = glyph('LogIn', 'M12.7 3h5.7L21 5.6v12.8L18.4 21h-5.7M2 12h13m-5-4.7 5 4.7-5 4.7', 'm15 12-5-4.7 2 4.7z');
export const LogOut = glyph('LogOut', 'M10 3H5.6L3 5.6v12.8L5.6 21H10M9 12h12m-5-4.7 5 4.7-5 4.7', 'm21 12-5-4.7 2 4.7z');
export const ShieldCheck = glyph('ShieldCheck', 'm12 2.8 8.4 3.4v6.1q-.4 5.5-8.4 9-8-3.5-8.4-9V6.2zM8.2 11.7l2.7 2.7 4.7-5.2', 'M4.1 6.5 12 3.2 7.2 7z');
export const Wrench = glyph('Wrench', 'm14.5 4.1-1.2 4.6 2.4 2.3 4.5-1.3a5.6 5.6 0 0 1-7.4 5.7l-5.7 5.2-2.4-.2-1.3-2.2 6.1-6.6a5.6 5.6 0 0 1 5-7.5z', 'm5 18.6 2.3-2.1-.7 2.8z');
export const Info = glyph('Info', 'M20.8 12a8.8 8.8 0 1 1-17.6 0 8.8 8.8 0 1 1 17.6 0ZM12 10.8v5.6', 'm12 6.3 1.5 1.5-1.5 1.5-1.5-1.5z');
export const AlertCircle = glyph('AlertCircle', 'M20.8 12a8.8 8.8 0 1 1-17.6 0 8.8 8.8 0 1 1 17.6 0ZM12 6.6v5.9', 'm12 14.4 1.7 1.7-1.7 1.7-1.7-1.7z');
export const AlertTriangle = glyph('AlertTriangle', 'm11 4-8.6 15q-.5 1.1 1 1.1h17.2q1.5 0 1-1.1L13 4q-1-1.7-2 0ZM12 8.6v4.5', 'm12 15 1.4 1.4-1.4 1.4-1.4-1.4z');
export const CalendarDays = glyph('CalendarDays', 'M3 7.3 5.3 5H19l2 2v11.5l-2 2H5l-2-2zM3.6 9.5h16.8M7.6 3v4m8.8-4v4M7.7 13.1h2.5m3.5 0h2.5m-8.5 3.4h2.5', 'm15.1 14.9 1.8 1.7-1.8 1.7-1.8-1.7z');
export const Eye = glyph('Eye', 'M2 12q4.3-7.2 10-7.2T22 12q-4.3 7.2-10 7.2T2 12Z', 'M15.2 12a3.2 3.2 0 1 1-6.4 0 3.2 3.2 0 1 1 6.4 0z');
export const Keyboard = glyph('Keyboard', 'M2 7.8 4.5 5.3h15l2.5 2.5v8.8l-2.2 2.1H4.2L2 16.6zM6 9.6h1m3 0h1m3 0h1m3 0h.2M6 13h1m3 0h1m3 0h3.6M8 16h8', 'M2.5 7.7 5 5.6h3.2L2.5 10z');
export const Timer = glyph('Timer', 'M20 13.4a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM9 2.5h6m-3 0v2.8m6.2 1.6 1.6-1.6', 'm11.1 12.6 5.2-3.3-3.3 5.2z');
export const Gauge = glyph('Gauge', 'M3 17a9.3 9.3 0 1 1 18 0l-2 2H5zM5.5 13.5h1.7m1.1-5.2 1.1 1.4m2.6-3.6v1.7m6.8 5.7h-1.7', 'm10.6 14.6 6.7-6.3-4.1 8.3z');
export const Compass = glyph('Compass', 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM16.7 7.3l-2.8 6.6-6.6 2.8 2.8-6.6z', 'm16.7 7.3-2.8 6.6-3.8-3.8z');
export const Layers = glyph('Layers', 'M2.7 8.2 12 3.3l9.3 4.9-9.3 5zM3 12.2l9 5 9-5m-18 4.1 9 4.9 9-4.9', 'm12 3.5 8.8 4.6L12 7z');
export const Copy = glyph('Copy', 'M7.8 9.7 10 7.5h9l2 2v10L19 21h-9l-2.2-1.8zM4.8 16H3V5.1L5 3h10v1.8', 'm8.3 9.8 2.1-1.9h3.7L8.3 12z');
export const FilePlus = glyph('FilePlus', 'M5 5.4 7.4 3h7.3L20 8.3v10.8L18.1 21H6.8L5 19.2zM12 10.8v6.4m-3.2-3.2h6.4', 'M14 3v6h6z');
export const ScrollText = glyph('ScrollText', 'M5 5.5 7.5 3H19l1.4 1.4V8H17v10.2q-.3 2.8-3 2.8H5.6Q3 21 3 18v-2h2zm0 10.5h7v2q0 3 2.3 3M8.2 7.6h5.4m-5.4 4h5.4', 'M5.4 5.6 7.6 3.4h3.2L5.4 7z');
export const Pencil = glyph('Pencil', 'm4 15.3 11-11 4.7 4.7-11 11-5.9 1.2zM13 6.4l4.5 4.5', 'm3.9 15.8 4.3 4.3-5.1.9z');
export const Edit3 = glyph('Edit3', 'm4 14.4 11-11 4 4-11 11-5.3 1.5zM11.8 20.5H21', 'm14 4.5 1.1-1.1 4 4L18 8.5z');
export const SquarePen = glyph('SquarePen', 'M12 4H5.8L3 6.8v11.5l2.3 2.2h12.2l2.5-2.2v-6.1M8 12.4l9.5-9.5 3 3-9.5 9.5-4.2 1.2z', 'm7.8 12.9 2.8 2.7-3.5.7z');
export const Trash2 = glyph('Trash2', 'M3 6.4h18M8.4 6.2V3.5h7.2v2.7M5.4 7l.9 11.6L8.4 21h7.2l2.1-2.4.9-11.6M10 10.1v6.6m4-6.6v6.6', 'M6 7h5L6.2 9.3z');
export const Download = glyph('Download', 'M12 3v11.3m-5.1-4.5 5.1 5.1 5.1-5.1M3.5 15.3v3.5l2 1.8h13l2-1.8v-3.5', 'M12 14.9l5.1-5.1-5.1 2.3z');
export const Music = glyph('Music', 'M8.5 17V6.5l11-3v11.2M8.5 9.3l11-3', 'M8.6 17.4c0 3.8-6.7 5.2-6.7 1.3 0-2.7 4.9-4.5 6.7-3.2zm11-2.4c0 3.8-6.7 5.2-6.7 1.3 0-2.7 4.9-4.5 6.7-3.2z');
export const Music2 = glyph('Music2', 'M11.6 16.2V3.4c2 2.8 4.8 4.2 7.8 4.2v3.6c-3.3 0-5.9-1.3-7.8-2.8', 'M11.7 16.1c0 4.8-7.8 6.7-7.8 2.2 0-3.3 5-5.2 7.8-4.1z');
export const ListMusic = glyph('ListMusic', 'M3 5h13M3 9.6h9M3 14.2h6m6.8 2.9V9.5L21 8v3.7l-5.2 1.4', 'M15.9 17c0 3.9-6.3 5-6.3 1.4 0-2.4 3.9-4.1 6.3-2.9z');
export const ListVideo = glyph('ListVideo', 'M3 5.5h16M3 10.5h9m-9 5h6', 'm13 10.2 8.2 5.1-8.2 5z');
export const Clapperboard = glyph('Clapperboard', 'M3.2 10.1 2.6 6l16.8-3 1 4.4zM3.3 10.5h17.3v8l-2 2H5.3l-2-2zM7.1 5.5l2.5 3.1m3.2-4.1 2.5 3.1', 'm10.2 12.2 5.4 2.9-5.4 3.1z');
export const Radio = glyph('Radio', 'M7.4 7.4a6.4 6.4 0 0 0 0 9.2m9.2-9.2a6.4 6.4 0 0 1 0 9.2M4.5 4.5a10.1 10.1 0 0 0 0 15m15-15a10.1 10.1 0 0 1 0 15', 'm12 8.8 3.2 3.2-3.2 3.2L8.8 12z');
export const Mic = glyph('Mic', 'M8.3 6.5a3.7 3.7 0 0 1 7.4 0v4.8a3.7 3.7 0 1 1-7.4 0zM4.7 10.3v1.4a7.3 7.3 0 0 0 14.6 0v-1.4M12 19v2.2m-3.5 0h7', 'M8.9 6h3.5L8.9 9z');
export const Disc = glyph('Disc', 'M20.8 12a8.8 8.8 0 1 1-17.6 0 8.8 8.8 0 0 1 17.6 0ZM14.1 12a2.1 2.1 0 1 1-4.2 0 2.1 2.1 0 0 1 4.2 0ZM6.6 12a5.4 5.4 0 0 1 3-4.9', 'm15 5.9 3.1 1.8-2.6 1.1z');
export const Sparkles = glyph('Sparkles', 'm10.1 5.5 2.4 5.3 5.4 2.4-5.4 2.3-2.4 5.4-2.3-5.4-5.4-2.3 5.4-2.4z', 'm18.5 2 1.3 3.3L23 6.6l-3.2 1.3-1.3 3.3-1.3-3.3L14 6.6l3.2-1.3z');
export const Cpu = glyph('Cpu', 'M6 8.3 8.3 6H17l1 1v9.7L16.7 18H7l-1-1zM8.7 3v2.8m6.6-2.8v2.8M3 8.7h2.8M3 15.3h2.8m12.4-6.6H21m-2.8 6.6H21m-12.3 2.9V21m6.6-2.8V21', 'M9.3 10.8l1.5-1.5h3.9v5.4H9.3z');
export const BrainCircuit = glyph('BrainCircuit', 'M11.8 5q-3.2-4-5.5.3-3.4.3-2.9 4.5-2.5 3.1.7 5.6-.2 4.1 3.7 3.7 2.6 3.1 4 .1zM12 7h3.4l2.4-2.4M12 12h7.8M12 17h3.4l2.4 2.4M7 8.5l1.7 1.8-1.7 2', 'm18 2.9 2 2-2 2-2-2zm2 7.1 2 2-2 2-2-2zm-2 7.1 2 2-2 2-2-2z');
export const DollarSign = glyph('DollarSign', 'M12 2.5v19M17.8 6.8q-2.4-2.4-6.5-1.5-4.9 1-4.3 4.2.4 2.4 5.8 3.1 4.5.7 4.3 3.2-.2 3.4-5.8 3.4-3.7 0-5.5-2.1', 'm16.6 5.4 2.3 1.1-2.4 1.2z');
export const Smile = glyph('Smile', 'M20.8 12a8.8 8.8 0 1 1-17.6 0 8.8 8.8 0 0 1 17.6 0ZM7.8 14.5q4.2 4.6 8.4 0', 'm8.6 8 1.5 1.5L8.6 11 7.1 9.5zm6.8 0 1.5 1.5-1.5 1.5-1.5-1.5z');

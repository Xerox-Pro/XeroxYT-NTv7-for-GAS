import {useEffect,useRef,useState} from 'react';
const variants=[['mqdefault',320],['hqdefault',480],['sddefault',640],['maxresdefault',1280]] as const;
const measuredParents = new Map<Element, Set<(width: string) => void>>();
let resizeObserver: ResizeObserver | undefined;

function observeThumbnailWidth(parent: Element, update: (width: string) => void) {
 resizeObserver ??= new ResizeObserver(entries => {
  for (const {target, contentRect} of entries) {
   if (contentRect.width <= 0) continue;
   const width = Math.ceil(contentRect.width) + 'px';
   measuredParents.get(target)?.forEach(listener => listener(width));
  }
 });
 let listeners = measuredParents.get(parent);
 if (!listeners) {
  listeners = new Set();
  measuredParents.set(parent, listeners);
  resizeObserver.observe(parent);
 }
 listeners.add(update);
 return () => {
  listeners.delete(update);
  if (!listeners.size) {
   measuredParents.delete(parent);
   resizeObserver?.unobserve(parent);
  }
 };
}
export default function VideoThumbnail({videoId,fallback,alt='',className='',preferMaxResolution=false,sizes='(max-width: 639px) 100vw, (max-width: 1279px) 50vw, 33vw'}:{videoId?:string;fallback?:string;alt?:string;className?:string;sizes?:string;preferMaxResolution?:boolean}){
 const ref=useRef<HTMLImageElement>(null),[limit,setLimit]=useState(3),[measured,setMeasured]=useState(''),[useFallback,setUseFallback]=useState(false);
 const valid=typeof videoId==='string'&&/^[\w-]{11}$/.test(videoId);
 useEffect(()=>{setLimit(3);setUseFallback(false);},[videoId,fallback,preferMaxResolution]);
 useEffect(() => {
  const parent = ref.current?.parentElement;
  if (!parent || !valid || useFallback || preferMaxResolution || typeof ResizeObserver === 'undefined') return;
  return observeThumbnailWidth(parent, setMeasured);
 }, [valid, useFallback, preferMaxResolution]);
 const base=valid?`https://i.ytimg.com/vi/${videoId}/`:'';
 const downgrade=()=>{if(limit>0)setLimit(n=>n-1);else if(fallback&&!useFallback)setUseFallback(true);};
 return <img ref={ref} src={valid&&!useFallback?base+variants[preferMaxResolution?limit:Math.min(limit,1)][0]+'.jpg':fallback} srcSet={valid&&!useFallback&&!preferMaxResolution?variants.slice(0,limit+1).map(([name,width])=>`${base}${name}.jpg ${width}w`).join(', '):undefined} sizes={measured||sizes} alt={alt} loading="lazy" decoding="async" referrerPolicy="no-referrer" className={`absolute inset-0 w-full h-full object-cover ${className}`} onError={downgrade} onLoad={e=>{if(valid&&!useFallback&&e.currentTarget.naturalWidth<=120&&limit>0)downgrade();}}/>;
}

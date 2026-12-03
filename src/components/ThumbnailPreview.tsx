import {useEffect, useRef, useState} from 'react';
import {useDisplayPreferences} from '../lib/displayPreferences';
import {observePreview, thumbnailFrames} from '../lib/thumbnailPreview';

export default function ThumbnailPreview({id, poster = false}: {id:string; poster?:boolean}) {
  const {reduceMotion, previewThumbnails} = useDisplayPreferences();
  const [active, setActive] = useState(false);
  const [image, setImage] = useState<{id:string; urls:string[]}>();
  const element = useRef<HTMLSpanElement>(null);
  const enabled = previewThumbnails && !reduceMotion;
  useEffect(() => {
    if (!enabled || !element.current) { setActive(false); return; }
    return observePreview(element.current, setActive);
  }, [enabled]);
  useEffect(() => {
    if (!active || !enabled) return;
    const controller = new AbortController();
    let urls: string[] = [];
    void thumbnailFrames(id, controller.signal, poster).then(frames => {
      if (!frames || controller.signal.aborted) return;
      urls = frames.map(frame => URL.createObjectURL(frame));
      setImage({id, urls});
    });
    return () => { controller.abort(); urls.forEach(url => URL.revokeObjectURL(url)); setImage(undefined); };
  }, [active, enabled, id, poster]);
  return <span ref={element} className="thumbnail-preview" aria-hidden="true">
    {enabled && active && image?.id === id && image.urls.map((url, index) => <img key={url} src={url} alt="" className={image.urls.length > 1 ? 'preview-scene' : undefined} style={image.urls.length > 1 ? {animationDelay:(index * .75) + 's'} : undefined}/>)}
  </span>;
}

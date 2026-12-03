import {useEffect, useRef, useState} from 'react';
import {useDisplayPreferences} from '../lib/displayPreferences';
import {observePreview, thumbnailGif} from '../lib/thumbnailPreview';

export default function ThumbnailPreview({id, poster = false}: {id:string; poster?:boolean}) {
  const {reduceMotion, previewThumbnails} = useDisplayPreferences();
  const [active, setActive] = useState(false);
  const [image, setImage] = useState<{id:string; url:string}>();
  const element = useRef<HTMLSpanElement>(null);
  const enabled = previewThumbnails && !reduceMotion;
  useEffect(() => {
    if (!enabled || !element.current) { setActive(false); return; }
    return observePreview(element.current, setActive);
  }, [enabled]);
  useEffect(() => {
    if (!active || !enabled) return;
    const controller = new AbortController();
    let url: string | undefined;
    void thumbnailGif(id, controller.signal, poster).then(blob => {
      if (!blob || controller.signal.aborted) return;
      url = URL.createObjectURL(blob);
      setImage({id, url});
    });
    return () => { controller.abort(); if (url) URL.revokeObjectURL(url); setImage(undefined); };
  }, [active, enabled, id, poster]);
  return <span ref={element} className="thumbnail-preview" aria-hidden="true">
    {enabled && active && image?.id === id && <img src={image.url} alt=""/>}
  </span>;
}

import {useEffect, useRef} from 'react';

// WebKit can distort an image layer even when it cannot filter a live backdrop.
export default function SearchRim({nativeRefraction}: {nativeRefraction:boolean}) {
  const layer = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const pane = layer.current;
    if (nativeRefraction || !pane) return;
    const copy = pane.querySelector('img')!;
    const contrast = matchMedia('(prefers-reduced-transparency: reduce), (prefers-contrast: more)');
    let frame = 0;
    function align() {
      frame = 0;
      if (!pane) return;
      const rect = pane.getBoundingClientRect();
      if (!rect.width || contrast.matches) { copy.hidden = true; return; }
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      let image: HTMLImageElement | null = null;
      for (const hit of document.elementsFromPoint(x, y)) {
        const art = hit.closest('.thumbnail-frame,.cinema-poster,.channel-banner,.shorts-cover-art');
        if (!art || art.closest('.app-header-wrap')) continue;
        image = art.querySelector('.thumbnail-preview img') ?? art.querySelector('img');
        if (image?.naturalWidth) break;
      }
      if (!image?.naturalWidth) { copy.hidden = true; return; }
      const imageRect = image.getBoundingClientRect();
      const style = getComputedStyle(image);
      if (copy.src !== image.currentSrc) copy.src = image.currentSrc;
      Object.assign(copy.style, {
        width:imageRect.width + 'px', height:imageRect.height + 'px',
        left:(imageRect.left - rect.left) + 'px', top:(imageRect.top - rect.top) + 'px',
        objectFit:style.objectFit, objectPosition:style.objectPosition,
      });
      copy.hidden = false;
    }
    function schedule() { if (!frame) frame = requestAnimationFrame(align); }
    const sizes = new ResizeObserver(schedule);
    sizes.observe(pane);
    window.addEventListener('scroll', schedule, {passive:true, capture:true});
    window.addEventListener('resize', schedule);
    document.addEventListener('load', schedule, true);
    contrast.addEventListener('change', schedule);
    schedule();
    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      window.removeEventListener('scroll', schedule, true);
      window.removeEventListener('resize', schedule);
      document.removeEventListener('load', schedule, true);
      contrast.removeEventListener('change', schedule);
    };
  }, [nativeRefraction]);
  return <span className="search-rim" ref={layer} aria-hidden="true">
    {!nativeRefraction && <span><img alt="" hidden/></span>}
  </span>;
}

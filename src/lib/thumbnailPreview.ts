import {GIFEncoder, applyPalette, quantize} from 'gifenc';

const previews = new Map<string, Blob>();
const failures = new Map<string, number>();
const frameWidths = {sd:640, hq:480, mq:240} as const;

async function loadFrame(id: string, frame: number, quality: keyof typeof frameWidths, signal: AbortSignal) {
  const response = await fetch(`https://i.ytimg.com/vi/${id}/${quality}${frame}.jpg`, {signal, credentials:'omit', referrerPolicy:'no-referrer'});
  if (!response.ok) throw new Error('Frame unavailable');
  const url = URL.createObjectURL(await response.blob());
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    if (image.naturalWidth < frameWidths[quality]) throw new Error('Placeholder frame');
    return image;
  } finally { URL.revokeObjectURL(url); }
}

async function loadScenes(id: string, signal: AbortSignal, poster: boolean) {
  if (poster) {
    // Probe one frame before requesting its siblings if a higher resolution is missing.
    for (const quality of ['sd', 'hq'] as const) {
      try {
        const first = await loadFrame(id, 1, quality, signal);
        const rest = await Promise.all([2, 3].map(n => loadFrame(id, n, quality, signal)));
        return [first, ...rest];
      } catch (error) {
        if (signal.aborted) throw error;
      }
    }
  }
  return Promise.all([1, 2, 3].map(n => loadFrame(id, n, 'mq', signal)));
}

// Build a real animated GIF from the public scene thumbnails without starting a player.
export async function thumbnailGif(id: string, signal: AbortSignal, poster = false): Promise<Blob | undefined> {
  const key = (poster ? 'poster:' : 'card:') + id;
  if (!/^[\w-]{11}$/.test(id) || (failures.get(key) ?? 0) > Date.now()) return;
  const saved = previews.get(key);
  if (saved) return saved;
  try {
    const frames = await loadScenes(id, signal, poster);
    if (signal.aborted) return;
    const width = poster ? Math.min(640, ...frames.map(frame => frame.naturalWidth)) : 256;
    const height = Math.round(width * 9 / 16);
    const canvas = document.createElement('canvas');
    canvas.width = width; canvas.height = height;
    const ctx = canvas.getContext('2d', {willReadFrequently:true});
    if (!ctx) return;
    const gif = GIFEncoder();
    for (const frame of frames) {
      // Yield between frames so a tap or scroll can cancel remaining work.
      await new Promise(resolve => setTimeout(resolve, 0));
      if (signal.aborted) return;
      const sourceHeight = Math.min(frame.naturalHeight, frame.naturalWidth * 9 / 16);
      const sourceWidth = sourceHeight * 16 / 9;
      ctx.drawImage(frame, (frame.naturalWidth - sourceWidth) / 2, (frame.naturalHeight - sourceHeight) / 2,
        sourceWidth, sourceHeight, 0, 0, width, height);
      const pixels = ctx.getImageData(0, 0, width, height).data;
      const palette = quantize(pixels, poster ? 256 : 128);
      gif.writeFrame(applyPalette(pixels, palette), width, height, {palette, delay:750, repeat:0});
    }
    gif.finish();
    const blob = new Blob([gif.bytes()], {type:'image/gif'});
    if (previews.size >= 20) previews.delete(previews.keys().next().value!);
    previews.set(key, blob);
    return blob;
  } catch {
    if (!signal.aborted) {
      if (failures.size >= 100) failures.delete(failures.keys().next().value!);
      failures.set(key, Date.now() + 120000);
    }
  }
}

// All cards share one observer and one active preview, including the home poster.
type Candidate = {activate: (active: boolean) => void; visible: boolean};
const candidates = new Map<Element, Candidate>();
let observer: IntersectionObserver | undefined;
let current: Element | undefined;
let delay: ReturnType<typeof setTimeout>;
let raf = 0;
let motion: MediaQueryList | undefined;

function nearest() {
  if (document.hidden || motion?.matches || (navigator as Navigator & {connection?: {saveData?: boolean}}).connection?.saveData) return;
  let distance = Infinity;
  let target: Element | undefined;
  for (const [element, candidate] of candidates) {
    if (!candidate.visible) continue;
    const rect = element.getBoundingClientRect();
    const score = Math.abs(rect.top + rect.height/2 - innerHeight/2) + .25*Math.abs(rect.left + rect.width/2 - innerWidth/2);
    if (score < distance) { distance = score; target = element; }
  }
  return target;
}
function schedule() {
  clearTimeout(delay);
  if (current && (!candidates.get(current)?.visible || document.hidden || motion?.matches)) {
    candidates.get(current)?.activate(false);
    current = undefined;
  }
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(() => {
    delay = setTimeout(() => {
      const next = nearest();
      if (current === next) return;
      if (current) candidates.get(current)?.activate(false);
      current = next;
      if (next) candidates.get(next)?.activate(true);
    }, 450);
  });
}
export function observePreview(element: Element, activate: Candidate['activate']) {
  if (typeof IntersectionObserver === 'undefined') return;
  if (!observer) {
    observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const candidate = candidates.get(entry.target);
        if (candidate) candidate.visible = entry.isIntersecting && entry.intersectionRatio >= .45;
      }
      schedule();
    }, {threshold:[0,.45,1]});
    motion = matchMedia('(prefers-reduced-motion: reduce)');
    motion.addEventListener('change', schedule);
    window.addEventListener('scroll', schedule, {passive:true, capture:true});
    document.addEventListener('visibilitychange', schedule);
  }
  candidates.set(element, {activate, visible:false});
  observer.observe(element);
  return () => {
    observer?.unobserve(element);
    candidates.delete(element);
    if (current === element) current = undefined;
    if (candidates.size) { schedule(); return; }
    observer?.disconnect(); observer = undefined;
    clearTimeout(delay); cancelAnimationFrame(raf);
    window.removeEventListener('scroll', schedule, true);
    document.removeEventListener('visibilitychange', schedule);
    motion?.removeEventListener('change', schedule);
  };
}

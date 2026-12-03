import GifWorker from './thumbnailGif.worker?worker&inline';

const previews = new Map<string, Blob[]>();
const failures = new Map<string, number>();
const frameWidths = {sd:640, hq:480, mq:240} as const;

async function loadFrame(id: string, frame: number, quality: keyof typeof frameWidths, signal: AbortSignal) {
  const response = await fetch(`https://i.ytimg.com/vi/${id}/${quality}${frame}.jpg`, {signal, credentials:'omit', referrerPolicy:'no-referrer'});
  if (!response.ok) throw new Error('Frame unavailable');
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    if (image.naturalWidth < frameWidths[quality]) throw new Error('Placeholder frame');
    return {blob, width:image.naturalWidth};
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

// Some GAS/browser configurations disallow blob workers. Keep the decoded scene
// images in that case; CSS can cycle them without encoding on the main thread.
function encodePreview(frames: Blob[], width:number, colors:number, signal:AbortSignal): Promise<Blob[]> {
  if (signal.aborted || typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') return Promise.resolve(frames);
  return new Promise(resolve => {
    let worker: Worker | undefined;
    function finish(result:Blob[]) {
      signal.removeEventListener('abort', abort);
      worker?.terminate();
      resolve(result);
    }
    function abort() { finish([]); }
    try {
      worker = new GifWorker();
      signal.addEventListener('abort', abort, {once:true});
      worker.onmessage = ({data}) => finish(data instanceof Blob ? [data] : frames);
      worker.onerror = event => { event.preventDefault(); finish(frames); };
      worker.postMessage({frames, width, colors});
    } catch { finish(frames); }
  });
}

export async function thumbnailFrames(id: string, signal: AbortSignal, poster = false): Promise<Blob[] | undefined> {
  const key = (poster ? 'poster:' : 'card:') + id;
  if (!/^[\w-]{11}$/.test(id) || (failures.get(key) ?? 0) > Date.now()) return;
  const saved = previews.get(key);
  if (saved) return saved;
  try {
    const frames = await loadScenes(id, signal, poster);
    if (signal.aborted) return;
    const width = poster ? Math.min(640, ...frames.map(frame => frame.width)) : 256;
    const result = await encodePreview(frames.map(frame => frame.blob), width, poster ? 256 : 128, signal);
    if (signal.aborted || !result.length) return;
    if (previews.size >= 20) previews.delete(previews.keys().next().value!);
    previews.set(key, result);
    return result;
  } catch {
    if (!signal.aborted) {
      if (failures.size >= 100) failures.delete(failures.keys().next().value!);
      failures.set(key, Date.now() + 120000);
    }
  }
}

// All cards share one observer and one active preview, including the home poster.
type Candidate = {activate: (active: boolean) => void; visible: boolean; area: Element};
const candidates = new Map<Element, Candidate>();
let observer: IntersectionObserver | undefined;
let current: Element | undefined;
let delay: ReturnType<typeof setTimeout>;
let motion: MediaQueryList | undefined;
let mouse: {x: number; y: number} | undefined;

function canPreview() {
  return !document.hidden && !motion?.matches &&
    !(navigator as Navigator & {connection?: {saveData?: boolean}}).connection?.saveData;
}

function updatePointer(event: PointerEvent) {
  if (event.pointerType !== 'mouse' && !mouse) return;
  mouse = event.pointerType === 'mouse' ? {x:event.clientX, y:event.clientY} : undefined;
  schedule();
}


function nearest() {
  if (!canPreview()) return;
  const focused = document.activeElement?.matches(':focus-visible') ? document.activeElement : null;
  const pointed = mouse ? document.elementFromPoint(mouse.x, mouse.y) : null;
  let hovered: Element | undefined;
  let distance = Infinity;
  let target: Element | undefined;
  for (const [element, candidate] of candidates) {
    if (!candidate.visible) continue;
    if (focused && candidate.area.contains(focused)) return element;
    if (pointed && candidate.area.contains(pointed)) hovered = element;
    const rect = element.getBoundingClientRect();
    const score = Math.abs(rect.top + rect.height/2 - innerHeight/2) + .25*Math.abs(rect.left + rect.width/2 - innerWidth/2);
    if (score < distance) { distance = score; target = element; }
  }
  return hovered ?? target;
}
function schedule() {
  clearTimeout(delay);
  if (current && (!candidates.get(current)?.visible || !canPreview())) {
    candidates.get(current)?.activate(false);
    current = undefined;
  }
  delay = setTimeout(() => {
    const next = nearest();
    if (current === next) return;
    if (current) candidates.get(current)?.activate(false);
    current = next;
    if (next) candidates.get(next)?.activate(true);
  }, matchMedia('(hover: none)').matches ? 2000 : 450);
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
    document.addEventListener('pointermove', updatePointer, {passive:true});
    document.addEventListener('focusin', schedule);
    document.addEventListener('focusout', schedule);
  }
  candidates.set(element, {activate, visible:false, area:element.closest('article, a, button') ?? element.parentElement ?? element});
  observer.observe(element);
  return () => {
    observer?.unobserve(element);
    candidates.delete(element);
    if (current === element) current = undefined;
    if (candidates.size) { schedule(); return; }
    observer?.disconnect(); observer = undefined;
    clearTimeout(delay);
    window.removeEventListener('scroll', schedule, true);
    document.removeEventListener('visibilitychange', schedule);
    document.removeEventListener('pointermove', updatePointer);
    document.removeEventListener('focusin', schedule);
    document.removeEventListener('focusout', schedule);
    mouse = undefined;
    motion?.removeEventListener('change', schedule);
  };
}

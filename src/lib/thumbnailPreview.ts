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
  const qualities: (keyof typeof frameWidths)[] = poster ? ['sd', 'hq'] : ['hq'];
  // Probe one frame before requesting its siblings if a higher resolution is missing.
  for (const quality of qualities) {
    try {
      const first = await loadFrame(id, 1, quality, signal);
      const rest = await Promise.all([2, 3].map(n => loadFrame(id, n, quality, signal)));
      return [first, ...rest];
    } catch (error) {
      if (signal.aborted) throw error;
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

// A grid can enter view at once. Limit the number of image decoders and GIF workers.
const encodingLanes = [Promise.resolve(), Promise.resolve()];
let nextLane = 0;

export async function thumbnailFrames(id: string, signal: AbortSignal, poster = false): Promise<Blob[] | undefined> {
  if (!/^[\w-]{11}$/.test(id)) return;
  const key = (poster ? 'poster:' : 'card:') + id;
  if (signal.aborted || (failures.get(key) ?? 0) > Date.now()) return;
  const saved = previews.get(key);
  if (saved) return saved;

  const lane = nextLane++ % encodingLanes.length;
  const job = encodingLanes[lane].then(async () => {
    if (signal.aborted || (failures.get(key) ?? 0) > Date.now()) return;
    const cached = previews.get(key);
    if (cached) return cached;
    const workSignal = AbortSignal.any([signal, AbortSignal.timeout(14000)]);
    try {
      const frames = await loadScenes(id, workSignal, poster);
      if (workSignal.aborted) return;
      const width = Math.min(poster ? 640 : 480, ...frames.map(frame => frame.width));
      const result = await encodePreview(frames.map(frame => frame.blob), width, 256, workSignal);
      if (workSignal.aborted || !result.length) return;
      if (previews.size >= 20) previews.delete(previews.keys().next().value!);
      previews.set(key, result);
      return result;
    } catch {
      if (!signal.aborted) {
        if (failures.size >= 100) failures.delete(failures.keys().next().value!);
        failures.set(key, Date.now() + 120000);
      }
    }
  });
  encodingLanes[lane] = job.then(() => {}, () => {});
  return job;
}

// Every card has an independent two-second dwell, using one shared observer.
const dwellMs = 2000;
const visibleFraction = .45;
type Candidate = {
  activate: (active: boolean) => void;
  visible: boolean;
  active: boolean;
  timer?: ReturnType<typeof setTimeout>;
};
const candidates = new Map<Element, Candidate>();
let observer: IntersectionObserver | undefined;
let motion: MediaQueryList | undefined;

function previewsAllowed() {
  return !document.hidden && !motion?.matches
    && !(navigator as Navigator & {connection?: {saveData?: boolean}}).connection?.saveData;
}

function update(candidate: Candidate) {
  if (!candidate.visible || !previewsAllowed()) {
    clearTimeout(candidate.timer);
    candidate.timer = undefined;
    if (candidate.active) {
      candidate.active = false;
      candidate.activate(false);
    }
    return;
  }
  if (candidate.active || candidate.timer !== undefined) return;
  candidate.timer = setTimeout(() => {
    candidate.timer = undefined;
    if (!candidate.visible || !previewsAllowed()) return;
    candidate.active = true;
    candidate.activate(true);
  }, dwellMs);
}

function updateAll() {
  candidates.forEach(update);
}

export function observePreview(element: Element, activate: Candidate['activate']) {
  if (typeof IntersectionObserver === 'undefined') return;
  if (!observer) {
    observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const candidate = candidates.get(entry.target);
        if (!candidate) continue;
        candidate.visible = entry.isIntersecting && entry.intersectionRatio >= visibleFraction;
        update(candidate);
      }
    }, {threshold:visibleFraction});
    motion = matchMedia('(prefers-reduced-motion: reduce)');
    motion.addEventListener('change', updateAll);
    document.addEventListener('visibilitychange', updateAll);
  }
  const candidate: Candidate = {activate, visible:false, active:false};
  candidates.set(element, candidate);
  observer.observe(element);
  return () => {
    clearTimeout(candidate.timer);
    observer?.unobserve(element);
    candidates.delete(element);
    if (candidates.size) return;
    observer?.disconnect();
    observer = undefined;
    document.removeEventListener('visibilitychange', updateAll);
    motion?.removeEventListener('change', updateAll);
    motion = undefined;
  };
}

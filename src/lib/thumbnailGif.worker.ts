import {GIFEncoder, applyPalette, quantize} from 'gifenc';

self.onmessage = async ({data}: MessageEvent<{frames:Blob[]; width:number; colors:number}>) => {
  try {
    const {frames, width, colors} = data;
    const height = Math.round(width * 9 / 16);
    const canvas = new OffscreenCanvas(width, height);
    const ctx = canvas.getContext('2d', {willReadFrequently:true});
    if (!ctx) throw new Error('Canvas unavailable');
    const gif = GIFEncoder();
    for (const blob of frames) {
      const image = await createImageBitmap(blob);
      try {
        const sourceHeight = Math.min(image.height, image.width * 9 / 16);
        const sourceWidth = sourceHeight * 16 / 9;
        ctx.drawImage(image, (image.width-sourceWidth)/2, (image.height-sourceHeight)/2,
          sourceWidth, sourceHeight, 0, 0, width, height);
      } finally { image.close(); }
      const pixels = ctx.getImageData(0, 0, width, height).data;
      const palette = quantize(pixels, colors);
      gif.writeFrame(applyPalette(pixels, palette), width, height, {palette, delay:750, repeat:0});
    }
    gif.finish();
    self.postMessage(new Blob([gif.bytes()], {type:'image/gif'}));
  } catch { self.postMessage(null); }
};

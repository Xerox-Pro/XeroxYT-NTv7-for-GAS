import {GIFEncoder, applyPalette, quantize} from 'gifenc';

const fadeFrames = 5;
const fadeFrameMs = 70;
const holdMs = 400;

self.onmessage = async ({data}: MessageEvent<{frames:Blob[]; width:number; colors:number}>) => {
  const images: ImageBitmap[] = [];
  try {
    const {frames, width, colors} = data;
    const height = Math.round(width * 9 / 16);
    const canvas = new OffscreenCanvas(width, height);
    const ctx = canvas.getContext('2d', {willReadFrequently:true});
    if (!ctx) throw new Error('Canvas unavailable');
    const gif = GIFEncoder();
    for (const blob of frames) images.push(await createImageBitmap(blob));

    function draw(image: ImageBitmap) {
      const sourceHeight = Math.min(image.height, image.width * 9 / 16);
      const sourceWidth = sourceHeight * 16 / 9;
      ctx!.drawImage(image, (image.width-sourceWidth)/2, (image.height-sourceHeight)/2,
        sourceWidth, sourceHeight, 0, 0, width, height);
    }

    function encodeFrame(delay: number) {
      const pixels = ctx!.getImageData(0, 0, width, height).data;
      const palette = quantize(pixels, colors);
      gif.writeFrame(applyPalette(pixels, palette), width, height, {palette, delay, repeat:0});
    }

    for (let index = 0; index < images.length; index++) {
      const image = images[index];
      const next = images[(index + 1) % images.length];
      draw(image);
      encodeFrame(holdMs);
      for (let frame = 1; frame <= fadeFrames; frame++) {
        draw(image);
        ctx.globalAlpha = frame / (fadeFrames + 1);
        draw(next);
        ctx.globalAlpha = 1;
        encodeFrame(fadeFrameMs);
      }
    }
    gif.finish();
    self.postMessage(new Blob([gif.bytes()], {type:'image/gif'}));
  } catch {
    self.postMessage(null);
  } finally {
    images.forEach(image => image.close());
  }
};

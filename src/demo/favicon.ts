/**
 * Spins the torus in the browser tab by swapping the icon frame by frame.
 * Works in Chrome, Edge and Firefox; Safari keeps showing the still icon.
 */
import strip from './favicon-frames.png';

const FRAMES = 24; // see tests/favicon.mjs, which draws them
const FRAME_MS = 130;

const link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
let frames: Promise<string[]> | null = null;
let timer = 0;
let current = 0;

/** Cuts the strip into one small image per frame. */
async function loadFrames(): Promise<string[]> {
  const image = new Image();
  image.src = strip.src;
  await image.decode();
  const size = image.height;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return Array.from({ length: FRAMES }, (_, i) => {
    ctx.clearRect(0, 0, size, size);
    ctx.drawImage(image, -i * size, 0);
    return canvas.toDataURL();
  });
}

let wanted = false;

export async function spinFavicon(on: boolean) {
  wanted = on;
  clearInterval(timer);
  if (!on || !link) return;
  try {
    const images = await (frames ??= loadFrames());
    if (!wanted) return; // paused while loading
    clearInterval(timer);
    timer = window.setInterval(() => {
      current = (current + 1) % images.length;
      link.href = images[current];
    }, FRAME_MS);
  } catch { /* keep the still icon */ }
}

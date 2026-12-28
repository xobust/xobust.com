/**
 * Shows the running effect in the browser tab, by copying it into the page's icon.
 * Works in Chrome, Edge and Firefox; Safari keeps showing the still icon.
 */
const SIZE = 32; // a tab icon on a high-resolution screen
const INTERVAL_MS = 120;

export interface Square { centerX: number; centerY: number; side: number }

/** Returns a function to call right after drawing, while the WebGL canvas still holds the picture. */
export function createFavicon(source: HTMLCanvasElement) {
  const link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  let lastUpdate = -Infinity;

  return function update({ centerX, centerY, side }: Square, force = false) {
    const now = performance.now();
    if (!link || !ctx || (!force && now - lastUpdate < INTERVAL_MS)) return;
    lastUpdate = now;

    ctx.save();
    ctx.clearRect(0, 0, SIZE, SIZE);
    ctx.beginPath();
    ctx.roundRect(0, 0, SIZE, SIZE, SIZE * 0.22);
    ctx.clip();
    ctx.fillStyle = '#08090c';
    ctx.fillRect(0, 0, SIZE, SIZE);
    ctx.imageSmoothingQuality = 'high';
    ctx.filter = 'brightness(1.35)'; // tiny icons need more light
    ctx.drawImage(source, centerX - side / 2, centerY - side / 2, side, side, 0, 0, SIZE, SIZE);
    ctx.restore();
    link.href = canvas.toDataURL();
  };
}

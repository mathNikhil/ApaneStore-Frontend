// Squeezes a picture in the browser so it fits the same limit as the Step 2 banner:
// JPG/PNG/WebP in, JPEG out, at most `maxBytes` (default 500 KB). Any ratio is kept.
// Tries a big size first, then smaller sizes and lower quality until it fits.
export const PAGE_IMAGE_MAX_BYTES = 500 * 1024;
export const PAGE_IMAGE_ACCEPT = ['image/png', 'image/jpeg', 'image/webp'];

const loadImage = (file) => new Promise((resolve, reject) => {
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
  img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('unreadable')); };
  img.src = url;
});

const toBlob = (canvas, quality) => new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));

export async function compressForPage(file, maxBytes = PAGE_IMAGE_MAX_BYTES) {
  const img = await loadImage(file);
  const w = img.naturalWidth, h = img.naturalHeight;
  if (!w || !h) throw new Error('unreadable');
  const sides = [1600, 1400, 1200, 1000, 800];
  const qualities = [0.85, 0.75, 0.65, 0.55, 0.45];
  for (const side of sides) {
    const r = Math.min(1, side / Math.max(w, h));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(w * r));
    canvas.height = Math.max(1, Math.round(h * r));
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    for (const q of qualities) {
      const blob = await toBlob(canvas, q);
      if (blob && blob.size <= maxBytes) {
        const base = (file.name || 'picture').replace(/\.[^.]+$/, '');
        return new File([blob], base + '.jpg', { type: 'image/jpeg' });
      }
    }
  }
  throw new Error('too_big');
}

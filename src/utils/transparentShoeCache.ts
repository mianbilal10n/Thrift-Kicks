/**
 * Converts studio white-background sneaker photos into true alpha-transparent PNGs
 * using a border-connected flood-fill + anti-aliased edge feathering on an offscreen canvas.
 * Border-connected flood fill preserves white leather, midsoles, and laces inside the shoe
 * while completely removing the outer white/light-grey studio backdrop.
 */

const processedCache = new Map<string, string>();
const inflightCache = new Map<string, Promise<string>>();

export function getCachedTransparentUrl(src: string): string | undefined {
  return processedCache.get(src);
}

export function processTransparentShoe(src: string): Promise<string> {
  const existing = processedCache.get(src);
  if (existing) return Promise.resolve(existing);

  const pending = inflightCache.get(src);
  if (pending) return pending;

  const job = new Promise<string>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';

    img.onload = () => {
      try {
        const maxDim = 900;
        const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
        const w = Math.max(1, Math.round(img.naturalWidth * scale));
        const h = Math.max(1, Math.round(img.naturalHeight * scale));

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          resolve(src);
          return;
        }

        ctx.drawImage(img, 0, 0, w, h);
        const imageData = ctx.getImageData(0, 0, w, h);
        const data = imageData.data;
        const totalPixels = w * h;

        // Track background pixels reachable from the outer border
        const isBg = new Uint8Array(totalPixels);
        const visited = new Uint8Array(totalPixels);
        const queue = new Int32Array(totalPixels);
        let head = 0;
        let tail = 0;

        const isNeutralBackdrop = (idx: number): boolean => {
          const p = idx * 4;
          const a = data[p + 3];
          if (a < 16) return true;
          const r = data[p];
          const g = data[p + 1];
          const b = data[p + 2];
          const minC = r < g ? (r < b ? r : b) : g < b ? g : b;
          const maxC = r > g ? (r > b ? r : b) : g > b ? g : b;
          // Studio backdrop is bright neutral white / light grey
          return minC >= 228 && maxC - minC <= 18;
        };

        const enqueue = (x: number, y: number) => {
          if (x < 0 || x >= w || y < 0 || y >= h) return;
          const idx = y * w + x;
          if (visited[idx]) return;
          visited[idx] = 1;
          if (isNeutralBackdrop(idx)) {
            isBg[idx] = 1;
            queue[tail++] = idx;
          }
        };

        // Seed all 4 borders
        for (let x = 0; x < w; x++) {
          enqueue(x, 0);
          enqueue(x, h - 1);
        }
        for (let y = 1; y < h - 1; y++) {
          enqueue(0, y);
          enqueue(w - 1, y);
        }

        // 4-connected BFS flood fill
        while (head < tail) {
          const curr = queue[head++];
          const cx = curr % w;
          const cy = (curr - cx) / w;

          if (cx > 0) enqueue(cx - 1, cy);
          if (cx + 1 < w) enqueue(cx + 1, cy);
          if (cy > 0) enqueue(cx, cy - 1);
          if (cy + 1 < h) enqueue(cx, cy + 1);
        }

        // Clear confirmed background pixels
        for (let i = 0; i < totalPixels; i++) {
          if (isBg[i]) {
            data[i * 4 + 3] = 0;
          }
        }

        // Soft 2px edge feathering & white-fringe decontamination along shoe boundary
        const edgeFade = new Uint8Array(totalPixels);
        for (let y = 1; y < h - 1; y++) {
          for (let x = 1; x < w - 1; x++) {
            const idx = y * w + x;
            if (isBg[idx]) continue;
            const touchesBg =
              isBg[idx - 1] ||
              isBg[idx + 1] ||
              isBg[idx - w] ||
              isBg[idx + w];
            if (touchesBg) {
              edgeFade[idx] = 1;
            }
          }
        }

        for (let i = 0; i < totalPixels; i++) {
          if (!edgeFade[i]) continue;
          const p = i * 4;
          const r = data[p];
          const g = data[p + 1];
          const b = data[p + 2];
          const minC = r < g ? (r < b ? r : b) : g < b ? g : b;
          const maxC = r > g ? (r > b ? r : b) : g > b ? g : b;

          if (minC >= 200 && maxC - minC <= 22) {
            const factor = Math.max(0, Math.min(1, (238 - minC) / 42));
            data[p + 3] = Math.round(data[p + 3] * factor);
          } else {
            data[p + 3] = Math.round(data[p + 3] * 0.85);
          }
        }

        ctx.putImageData(imageData, 0, 0);

        canvas.toBlob(
          (blob) => {
            if (blob) {
              const objUrl = URL.createObjectURL(blob);
              processedCache.set(src, objUrl);
              resolve(objUrl);
            } else {
              const dataUrl = canvas.toDataURL('image/png');
              processedCache.set(src, dataUrl);
              resolve(dataUrl);
            }
          },
          'image/png'
        );
      } catch {
        resolve(src);
      }
    };

    img.onerror = () => resolve(src);
    img.src = src;
  }).finally(() => {
    inflightCache.delete(src);
  });

  inflightCache.set(src, job);
  return job;
}

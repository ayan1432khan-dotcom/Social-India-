const MAX_CANVAS_DIMENSION = 1440;

/**
 * Draws an HTMLImageElement onto an HTML5 Canvas (capping large mobile
 * photos cleanly at 1440px max dimension) and returns a JPEG data URL.
 */
export function drawImageElementToCanvasDataUrl(
  img: HTMLImageElement,
  quality = 0.92
): string {
  const srcW = img.naturalWidth || img.width || 1080;
  const srcH = img.naturalHeight || img.height || 1080;
  const scale = Math.min(1, MAX_CANVAS_DIMENSION / Math.max(srcW, srcH));
  const targetW = Math.max(1, Math.round(srcW * scale));
  const targetH = Math.max(1, Math.round(srcH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return img.src;
  }

  ctx.drawImage(img, 0, 0, targetW, targetH);
  return canvas.toDataURL('image/jpeg', quality);
}

/**
 * Reads a gallery File via FileReader, loads it into an Image, draws it
 * onto an HTML5 Canvas, and resolves with a clean JPEG data URL.
 */
export function readImageFileToCanvasDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const rawDataUrl = reader.result;
      if (typeof rawDataUrl !== 'string') {
        reject(new Error('Invalid image file data.'));
        return;
      }

      const img = new Image();
      img.onload = () => {
        try {
          resolve(drawImageElementToCanvasDataUrl(img, 0.92));
        } catch {
          resolve(rawDataUrl);
        }
      };
      img.onerror = () => resolve(rawDataUrl);
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Prepares a photo File for chat delivery based on the HD toggle:
 * - Standard quality (isHd = false): caps long side at 1280px JPEG (0.80)
 * - HD quality (isHd = true): preserves high resolution up to 2560px JPEG (0.94),
 *   or returns the original file untouched if it's already a clean image <= 2560px.
 */
export function prepareChatPhotoFile(file: File, isHd: boolean): Promise<File> {
  if (typeof document === 'undefined') return Promise.resolve(file);
  if (isHd && file.type === 'image/gif') return Promise.resolve(file);

  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const srcW = img.naturalWidth || img.width;
        const srcH = img.naturalHeight || img.height;
        const maxDim = isHd ? 2560 : 1280;
        const quality = isHd ? 0.94 : 0.8;

        if (isHd && Math.max(srcW, srcH) <= maxDim && file.size <= 4 * 1024 * 1024) {
          URL.revokeObjectURL(objectUrl);
          resolve(file);
          return;
        }

        const scale = Math.min(1, maxDim / Math.max(1, srcW, srcH));
        const targetW = Math.max(1, Math.round(srcW * scale));
        const targetH = Math.max(1, Math.round(srcH * scale));

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          resolve(file);
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        canvas.toBlob(
          (blob) => {
            URL.revokeObjectURL(objectUrl);
            if (!blob) {
              resolve(file);
              return;
            }
            const baseName = file.name.replace(/\.[^.]+$/, '') || 'photo';
            resolve(
              new File([blob], `${baseName}${isHd ? '-hd' : ''}.jpg`, {
                type: 'image/jpeg',
              })
            );
          },
          'image/jpeg',
          quality
        );
      } catch {
        URL.revokeObjectURL(objectUrl);
        resolve(file);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };
    img.src = objectUrl;
  });
}


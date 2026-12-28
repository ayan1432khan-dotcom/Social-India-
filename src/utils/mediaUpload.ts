export interface UploadedMediaResponse {
  url: string;
  filename: string;
  mimeType: string;
  size: number;
  mediaType: 'image' | 'video';
}

export type MediaUploadErrorCode =
  | 'UNSUPPORTED_FORMAT'
  | 'FILE_TOO_LARGE'
  | 'EMPTY_FILE'
  | 'NETWORK_ERROR'
  | 'ABORTED'
  | 'SERVER_ERROR';

export class MediaUploadError extends Error {
  code: MediaUploadErrorCode;

  constructor(code: MediaUploadErrorCode, message: string) {
    super(message);
    this.name = 'MediaUploadError';
    this.code = code;
  }
}

const MIME_EXTENSION_MAP: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/heic': '.heic',
  'image/heif': '.heif',
  'video/mp4': '.mp4',
  'video/quicktime': '.mov',
  'video/webm': '.webm',
  'video/x-matroska': '.mkv',
  'video/3gpp': '.3gp',
};

function inferUploadFilename(file: Blob | File, fallbackType: 'image' | 'video'): string {
  if (file instanceof File && file.name && /\.[a-z0-9]{2,5}$/i.test(file.name)) {
    return file.name;
  }
  const baseMime = (file.type || '').split(';')[0]?.trim().toLowerCase() ?? '';
  const ext = MIME_EXTENSION_MAP[baseMime] ?? (fallbackType === 'video' ? '.mp4' : '.jpg');
  return `${fallbackType}-${Date.now()}${ext}`;
}

export function uploadMediaToBackend(
  file: Blob | File,
  fallbackType: 'image' | 'video' = 'image',
  onProgress?: (percent: number) => void,
  signal?: AbortSignal
): Promise<UploadedMediaResponse> {
  return new Promise((resolve, reject) => {
    if (!file || file.size === 0) {
      reject(new MediaUploadError('EMPTY_FILE', 'Selected media file is empty.'));
      return;
    }

    const formData = new FormData();
    const filename = inferUploadFilename(file, fallbackType);
    formData.append('media', file, filename);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/upload', true);
    xhr.responseType = 'text';

    const onAbortSignal = () => {
      xhr.abort();
    };
    if (signal) {
      if (signal.aborted) {
        reject(new MediaUploadError('ABORTED', 'Upload cancelled.'));
        return;
      }
      signal.addEventListener('abort', onAbortSignal, { once: true });
    }

    const cleanup = () => {
      if (signal) {
        signal.removeEventListener('abort', onAbortSignal);
      }
    };

    xhr.upload.onprogress = (event: ProgressEvent<EventTarget>) => {
      if (event.lengthComputable && event.total > 0) {
        const pct = Math.min(99, Math.round((event.loaded / event.total) * 100));
        onProgress?.(pct);
      }
    };

    xhr.onload = () => {
      cleanup();
      let payload: Record<string, unknown> | null = null;
      try {
        payload = xhr.responseText ? (JSON.parse(xhr.responseText) as Record<string, unknown>) : null;
      } catch {
        payload = null;
      }

      if (xhr.status >= 200 && xhr.status < 300 && payload && typeof payload.url === 'string') {
        onProgress?.(100);
        resolve({
          url: payload.url,
          filename: String(payload.filename ?? filename),
          mimeType: String(payload.mimeType ?? file.type ?? ''),
          size: Number(payload.size ?? file.size),
          mediaType: payload.mediaType === 'video' ? 'video' : 'image',
        });
        return;
      }

      const codeRaw = typeof payload?.code === 'string' ? payload.code : '';
      const serverMsg =
        typeof payload?.error === 'string' && payload.error
          ? payload.error
          : `Upload failed (${xhr.status || 'network error'}).`;

      if (xhr.status === 415 || codeRaw === 'UNSUPPORTED_FORMAT') {
        reject(new MediaUploadError('UNSUPPORTED_FORMAT', serverMsg));
      } else if (xhr.status === 413 || codeRaw === 'FILE_TOO_LARGE') {
        reject(new MediaUploadError('FILE_TOO_LARGE', serverMsg));
      } else if (codeRaw === 'EMPTY_FILE') {
        reject(new MediaUploadError('EMPTY_FILE', serverMsg));
      } else {
        reject(new MediaUploadError('SERVER_ERROR', serverMsg));
      }
    };

    xhr.onerror = () => {
      cleanup();
      reject(new MediaUploadError('NETWORK_ERROR', 'Network error while uploading media.'));
    };

    xhr.timeout = 10000;
    xhr.ontimeout = () => {
      cleanup();
      reject(new MediaUploadError('NETWORK_ERROR', 'Upload timed out; using local storage.'));
    };

    xhr.onabort = () => {
      cleanup();
      reject(new MediaUploadError('ABORTED', 'Upload cancelled.'));
    };

    xhr.send(formData);
  });
}

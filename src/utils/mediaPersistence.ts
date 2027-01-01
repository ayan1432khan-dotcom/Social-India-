import { useEffect, useState } from 'react';
import { MediaUploadError } from './mediaUpload';

export const SOCIAL_INDIA_DB_NAME = 'SocialIndiaDB';
const IDB_VERSION = 1;
const MEDIA_STORE_NAME = 'media_assets';
const APP_STATE_STORE_NAME = 'app_state';

// Legacy DB fallback so previously stored media assets continue loading cleanly
const LEGACY_IDB_NAME = 'social_india_media_db';
const LEGACY_MEDIA_STORE = 'media_blobs';

const MAX_INLINE_IMAGE_DIMENSION = 1600;
const IMAGE_COMPRESSION_QUALITY = 0.84;
const MAX_VIDEO_DATAURL_BYTES = 60 * 1024 * 1024; // 60 MB safe Data URL threshold

export interface StoredMediaRecord {
  id: string;
  dataUrl?: string;
  blob?: Blob;
  mimeType: string;
  mediaType: 'image' | 'video' | 'file';
  posterDataUrl?: string;
  size: number;
  createdAt: number;
}

export interface StoredAppStateRecord {
  key: string;
  value: unknown;
  updatedAt: number;
}

export interface PersistedMediaResult {
  url: string;
  localMediaId: string;
  posterUrl?: string;
  mimeType: string;
  size: number;
  mediaType: 'image' | 'video';
}

// Session-scoped cache mapping IDB keys to their resolved persistent Data URLs (or fallback Blob URLs for huge legacy records)
const sessionUrlCache = new Map<string, { objectUrl: string; posterDataUrl?: string }>();
let dbPromise: Promise<IDBDatabase | null> | null = null;
let cachedWebpSupport: boolean | null = null;

function supportsWebpEncoding(): boolean {
  if (cachedWebpSupport !== null) return cachedWebpSupport;
  if (typeof document === 'undefined') {
    cachedWebpSupport = false;
    return false;
  }
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 2;
    canvas.height = 2;
    cachedWebpSupport = canvas.toDataURL('image/webp').startsWith('data:image/webp');
  } catch {
    cachedWebpSupport = false;
  }
  return cachedWebpSupport;
}

function openSocialIndiaDatabase(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve) => {
    try {
      const request = indexedDB.open(SOCIAL_INDIA_DB_NAME, IDB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(MEDIA_STORE_NAME)) {
          db.createObjectStore(MEDIA_STORE_NAME, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(APP_STATE_STORE_NAME)) {
          db.createObjectStore(APP_STATE_STORE_NAME, { keyPath: 'key' });
        }
      };
      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => {
          db.close();
          dbPromise = null;
        };
        resolve(db);
      };
      request.onerror = () => {
        dbPromise = null;
        resolve(null);
      };
      request.onblocked = () => {
        dbPromise = null;
        resolve(null);
      };
    } catch {
      dbPromise = null;
      resolve(null);
    }
  });

  return dbPromise;
}

function openLegacyMediaDatabase(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const request = indexedDB.open(LEGACY_IDB_NAME, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(LEGACY_MEDIA_STORE)) {
          db.createObjectStore(LEGACY_MEDIA_STORE, { keyPath: 'id' });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
      request.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function generateMediaId(mediaType: 'image' | 'video' | 'file'): string {
  const prefix =
    mediaType === 'video' ? 'vid' : mediaType === 'file' ? 'file' : 'img';
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now()}-${rand}`;
}

export function isExpiredBlobUrl(url?: string | null): boolean {
  return Boolean(url && url.startsWith('blob:'));
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    if (typeof FileReader === 'undefined') {
      reject(new Error('FileReader unavailable'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string' && reader.result.startsWith('data:')) {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to encode media as Data URL'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read media blob'));
    reader.readAsDataURL(blob);
  });
}

async function decodeImageElementFromDataUrl(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to decode image'));
    img.src = dataUrl;
  });
}

/**
 * Cleanly compresses an image Blob/File via HTML5 Canvas to WebP/JPEG Base64 Data URL.
 * Preserves GIFs, SVGs, and tiny images directly as Data URLs.
 */
export async function compressImageToDataUrl(
  blob: Blob,
  maxDimension = MAX_INLINE_IMAGE_DIMENSION,
  quality = IMAGE_COMPRESSION_QUALITY
): Promise<{ dataUrl: string; mimeType: string }> {
  const rawDataUrl = await blobToDataUrl(blob);
  const rawMime = blob.type || 'image/jpeg';

  if (
    typeof document === 'undefined' ||
    rawMime === 'image/gif' ||
    rawMime === 'image/svg+xml' ||
    blob.size <= 35 * 1024
  ) {
    return { dataUrl: rawDataUrl, mimeType: rawMime };
  }

  const targetMime = supportsWebpEncoding() ? 'image/webp' : 'image/jpeg';

  try {
    let srcW = 0;
    let srcH = 0;
    let drawSource: CanvasImageSource | null = null;
    let bitmapToClose: ImageBitmap | null = null;

    if (typeof createImageBitmap === 'function') {
      try {
        const bitmap = await createImageBitmap(blob);
        srcW = bitmap.width;
        srcH = bitmap.height;
        drawSource = bitmap;
        bitmapToClose = bitmap;
      } catch {
        drawSource = null;
      }
    }

    if (!drawSource) {
      const img = await decodeImageElementFromDataUrl(rawDataUrl);
      srcW = img.naturalWidth || img.width;
      srcH = img.naturalHeight || img.height;
      drawSource = img;
    }

    try {
      if (srcW <= 0 || srcH <= 0) {
        return { dataUrl: rawDataUrl, mimeType: rawMime };
      }

      const longest = Math.max(srcW, srcH);
      const scale = longest > maxDimension ? maxDimension / longest : 1;
      const targetW = Math.max(1, Math.round(srcW * scale));
      const targetH = Math.max(1, Math.round(srcH * scale));

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        return { dataUrl: rawDataUrl, mimeType: rawMime };
      }

      if (targetMime === 'image/jpeg') {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, targetW, targetH);
      }
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(drawSource, 0, 0, targetW, targetH);

      const compressedDataUrl = canvas.toDataURL(targetMime, quality);
      if (
        compressedDataUrl &&
        compressedDataUrl.startsWith('data:image/') &&
        (compressedDataUrl.length < rawDataUrl.length || scale < 1)
      ) {
        return { dataUrl: compressedDataUrl, mimeType: targetMime };
      }
      return { dataUrl: rawDataUrl, mimeType: rawMime };
    } finally {
      bitmapToClose?.close();
    }
  } catch {
    return { dataUrl: rawDataUrl, mimeType: rawMime };
  }
}

export async function captureVideoPoster(
  fileOrUrl: Blob | File | string
): Promise<string | undefined> {
  if (typeof document === 'undefined') return undefined;

  let mediaSrc: string;
  if (typeof fileOrUrl === 'string') {
    mediaSrc = fileOrUrl;
  } else {
    try {
      mediaSrc = await blobToDataUrl(fileOrUrl);
    } catch {
      return undefined;
    }
  }

  return new Promise((resolve) => {
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.preload = 'metadata';
    video.crossOrigin = 'anonymous';

    let settled = false;
    const cleanup = (result?: string) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      video.onloadeddata = null;
      video.onseeked = null;
      video.onerror = null;
      video.removeAttribute('src');
      video.load();
      resolve(result);
    };

    const timer = window.setTimeout(() => cleanup(undefined), 1800);

    const drawFrame = () => {
      try {
        const w = video.videoWidth || 480;
        const h = video.videoHeight || 270;
        if (w <= 0 || h <= 0) {
          cleanup(undefined);
          return;
        }
        const scale = Math.min(1, 640 / Math.max(w, h));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(w * scale));
        canvas.height = Math.max(1, Math.round(h * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          cleanup(undefined);
          return;
        }
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.74);
        cleanup(dataUrl && dataUrl.startsWith('data:image/') ? dataUrl : undefined);
      } catch {
        cleanup(undefined);
      }
    };

    video.onloadeddata = () => {
      try {
        const targetTime =
          Number.isFinite(video.duration) && video.duration > 0.25 ? 0.15 : 0;
        if (targetTime > 0 && Math.abs(video.currentTime - targetTime) > 0.05) {
          video.currentTime = targetTime;
        } else {
          drawFrame();
        }
      } catch {
        drawFrame();
      }
    };

    video.onseeked = () => {
      drawFrame();
    };

    video.onerror = () => cleanup(undefined);
    video.src = mediaSrc;
  });
}

async function putMediaRecordInStore(record: StoredMediaRecord): Promise<boolean> {
  const db = await openSocialIndiaDatabase();
  if (!db) return false;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(MEDIA_STORE_NAME, 'readwrite');
      const store = tx.objectStore(MEDIA_STORE_NAME);
      const req = store.put(record);
      req.onsuccess = () => resolve(true);
      req.onerror = () => resolve(false);
      tx.onabort = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

/**
 * Converts an already-encoded Data URL (e.g. from Canvas cropper) into a permanent
 * SocialIndiaDB media record and returns its ID (`idb://<id>`).
 */
export async function saveDataUrlToIndexedDB(
  dataUrl: string,
  mediaType: 'image' | 'video' | 'file' = 'image',
  posterDataUrl?: string
): Promise<string | null> {
  if (!dataUrl || !dataUrl.startsWith('data:')) return null;
  const mimeMatch = dataUrl.match(/^data:([^;]+);/);
  const mimeType =
    mimeMatch?.[1] ||
    (mediaType === 'video'
      ? 'video/mp4'
      : mediaType === 'image'
      ? 'image/jpeg'
      : 'application/octet-stream');

  const id = generateMediaId(mediaType);
  const record: StoredMediaRecord = {
    id,
    dataUrl,
    mimeType,
    mediaType,
    posterDataUrl,
    size: dataUrl.length,
    createdAt: Date.now(),
  };

  const saved = await putMediaRecordInStore(record);
  if (!saved) return null;

  sessionUrlCache.set(id, { objectUrl: dataUrl, posterDataUrl });
  return id;
}

/**
 * Compresses images via Canvas (WebP/JPEG) and encodes videos/audio/files to Base64 Data URLs,
 * storing them permanently inside SocialIndiaDB (`media_assets`).
 */
export async function saveMediaToIndexedDB(
  blob: Blob | File,
  mediaType: 'image' | 'video' | 'file',
  posterDataUrl?: string
): Promise<string | null> {
  const id = generateMediaId(mediaType);
  let dataUrl: string | undefined;
  let mimeType =
    blob.type ||
    (mediaType === 'video'
      ? 'video/mp4'
      : mediaType === 'image'
      ? 'image/jpeg'
      : 'application/octet-stream');

  try {
    if (mediaType === 'image') {
      const compressed = await compressImageToDataUrl(blob);
      dataUrl = compressed.dataUrl;
      mimeType = compressed.mimeType;
    } else if (blob.size <= MAX_VIDEO_DATAURL_BYTES) {
      dataUrl = await blobToDataUrl(blob);
    }
  } catch {
    dataUrl = undefined;
  }

  const record: StoredMediaRecord = {
    id,
    dataUrl,
    // Keep Blob fallback only when a large video exceeds the safe Data URL string threshold
    blob: dataUrl ? undefined : blob,
    mimeType,
    mediaType,
    posterDataUrl,
    size: blob.size,
    createdAt: Date.now(),
  };

  const saved = await putMediaRecordInStore(record);
  if (!saved) return null;

  const resolvedUrl = dataUrl || URL.createObjectURL(blob);
  sessionUrlCache.set(id, { objectUrl: resolvedUrl, posterDataUrl });
  return id;
}

async function readFromPrimaryMediaStore(id: string): Promise<StoredMediaRecord | null> {
  const db = await openSocialIndiaDatabase();
  if (!db) return null;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(MEDIA_STORE_NAME, 'readonly');
      const store = tx.objectStore(MEDIA_STORE_NAME);
      const req = store.get(id);
      req.onsuccess = () => resolve((req.result as StoredMediaRecord | undefined) ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function readAndMigrateFromLegacyStore(id: string): Promise<StoredMediaRecord | null> {
  const legacyDb = await openLegacyMediaDatabase();
  if (!legacyDb) return null;

  const legacyRecord = await new Promise<StoredMediaRecord | null>((resolve) => {
    try {
      const tx = legacyDb.transaction(LEGACY_MEDIA_STORE, 'readonly');
      const store = tx.objectStore(LEGACY_MEDIA_STORE);
      const req = store.get(id);
      req.onsuccess = () => resolve((req.result as StoredMediaRecord | undefined) ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });

  if (!legacyRecord) return null;

  if (legacyRecord.dataUrl && legacyRecord.dataUrl.startsWith('data:')) {
    void putMediaRecordInStore(legacyRecord);
    return legacyRecord;
  }

  if (legacyRecord.blob) {
    try {
      let dataUrl: string;
      let mimeType = legacyRecord.mimeType || legacyRecord.blob.type || 'application/octet-stream';
      if (legacyRecord.mediaType === 'image') {
        const compressed = await compressImageToDataUrl(legacyRecord.blob);
        dataUrl = compressed.dataUrl;
        mimeType = compressed.mimeType;
      } else {
        dataUrl = await blobToDataUrl(legacyRecord.blob);
      }
      const migrated: StoredMediaRecord = {
        id: legacyRecord.id,
        dataUrl,
        mimeType,
        mediaType: legacyRecord.mediaType,
        posterDataUrl: legacyRecord.posterDataUrl,
        size: legacyRecord.size || legacyRecord.blob.size,
        createdAt: legacyRecord.createdAt || Date.now(),
      };
      void putMediaRecordInStore(migrated);
      return migrated;
    } catch {
      return legacyRecord;
    }
  }

  return null;
}

export async function getMediaFromIndexedDB(
  id: string
): Promise<{ objectUrl: string; posterDataUrl?: string } | null> {
  if (!id) return null;
  const cached = sessionUrlCache.get(id);
  if (cached) {
    return cached;
  }

  let record = await readFromPrimaryMediaStore(id);
  if (!record) {
    record = await readAndMigrateFromLegacyStore(id);
  }
  if (!record) return null;

  let resolvedUrl: string | null = null;
  if (record.dataUrl && record.dataUrl.startsWith('data:')) {
    resolvedUrl = record.dataUrl;
  } else if (record.blob) {
    try {
      if (record.mediaType === 'image') {
        const compressed = await compressImageToDataUrl(record.blob);
        resolvedUrl = compressed.dataUrl;
      } else if (record.blob.size <= MAX_VIDEO_DATAURL_BYTES) {
        resolvedUrl = await blobToDataUrl(record.blob);
      } else {
        resolvedUrl = URL.createObjectURL(record.blob);
      }
      if (resolvedUrl.startsWith('data:')) {
        void putMediaRecordInStore({
          ...record,
          dataUrl: resolvedUrl,
          blob: undefined,
        });
      }
    } catch {
      resolvedUrl = URL.createObjectURL(record.blob);
    }
  }

  if (!resolvedUrl) return null;

  const entry = { objectUrl: resolvedUrl, posterDataUrl: record.posterDataUrl };
  sessionUrlCache.set(id, entry);
  return entry;
}

/**
 * Permanently converts images (via Canvas compression to WebP/JPEG) and videos (to Base64 Data URLs)
 * and persists them inside SocialIndiaDB. Never produces temporary expiring blob: URLs.
 */
export async function persistMediaAsset(
  file: Blob | File,
  mediaType: 'image' | 'video',
  onProgress?: (percent: number) => void,
  signal?: AbortSignal
): Promise<PersistedMediaResult> {
  if (signal?.aborted) {
    throw new MediaUploadError('ABORTED', 'Upload cancelled');
  }

  onProgress?.(20);
  const posterUrl =
    mediaType === 'video' ? await captureVideoPoster(file) : undefined;

  if (signal?.aborted) {
    throw new MediaUploadError('ABORTED', 'Upload cancelled');
  }

  onProgress?.(60);
  if (mediaType === 'video' && file.size > 80 * 1024 * 1024) {
    const fastUrl = URL.createObjectURL(file);
    const fastKey = `fast_vid_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    sessionUrlCache.set(fastKey, { objectUrl: fastUrl, posterDataUrl: posterUrl });
    onProgress?.(100);
    return {
      url: fastUrl,
      localMediaId: fastKey,
      posterUrl,
      mimeType: file.type || 'video/mp4',
      size: file.size,
      mediaType,
    };
  }
  const localId = await saveMediaToIndexedDB(file, mediaType, posterUrl);

  if (signal?.aborted) {
    throw new MediaUploadError('ABORTED', 'Upload cancelled');
  }

  if (localId) {
    if (file instanceof Blob && file.size > 0) {
      try {
        const aliveObjUrl = URL.createObjectURL(file);
        sessionUrlCache.set(localId, { objectUrl: aliveObjUrl, posterDataUrl: posterUrl });
      } catch {}
    }
    onProgress?.(100);
    return {
      url: `idb://${localId}`,
      localMediaId: localId,
      posterUrl,
      mimeType: file.type || (mediaType === 'video' ? 'video/mp4' : 'image/jpeg'),
      size: file.size,
      mediaType,
    };
  }

  // Fallback if IndexedDB is blocked in a restricted environment: return persistent Base64 Data URL directly
  if (mediaType === 'image') {
    const compressed = await compressImageToDataUrl(file);
    onProgress?.(100);
    return {
      url: compressed.dataUrl,
      localMediaId: '',
      posterUrl,
      mimeType: compressed.mimeType,
      size: file.size,
      mediaType,
    };
  }

  // For large videos (up to 1GB+), never convert to Base64 DataURL (which crashes mobile RAM); use instant Blob ObjectURL
  const instantBlobUrl = URL.createObjectURL(file);
  const memKey = `mem_vid_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  sessionUrlCache.set(memKey, { objectUrl: instantBlobUrl, posterDataUrl: posterUrl });
  onProgress?.(100);
  return {
    url: instantBlobUrl,
    localMediaId: memKey,
    posterUrl,
    mimeType: file.type || 'video/mp4',
    size: file.size,
    mediaType,
  };
}

export async function saveAppStateToIndexedDB(
  key: string,
  value: unknown
): Promise<boolean> {
  const db = await openSocialIndiaDatabase();
  if (!db) return false;

  const record: StoredAppStateRecord = {
    key,
    value,
    updatedAt: Date.now(),
  };

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(APP_STATE_STORE_NAME, 'readwrite');
      const store = tx.objectStore(APP_STATE_STORE_NAME);
      const req = store.put(record);
      req.onsuccess = () => resolve(true);
      req.onerror = () => resolve(false);
      tx.onabort = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export async function loadAppStateFromIndexedDB<T = unknown>(
  key: string
): Promise<T | null> {
  const db = await openSocialIndiaDatabase();
  if (!db) return null;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(APP_STATE_STORE_NAME, 'readonly');
      const store = tx.objectStore(APP_STATE_STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => {
        const res = req.result as StoredAppStateRecord | undefined;
        resolve(res ? (res.value as T) : null);
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function loadAllAppStateFromIndexedDB(): Promise<Record<string, unknown>> {
  const db = await openSocialIndiaDatabase();
  if (!db) return {};

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(APP_STATE_STORE_NAME, 'readonly');
      const store = tx.objectStore(APP_STATE_STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const rows = (req.result as StoredAppStateRecord[] | undefined) ?? [];
        const map: Record<string, unknown> = {};
        for (const row of rows) {
          if (row && typeof row.key === 'string') {
            map[row.key] = row.value;
          }
        }
        resolve(map);
      };
      req.onerror = () => resolve({});
    } catch {
      resolve({});
    }
  });
}

export async function removeAppStateFromIndexedDB(key: string): Promise<void> {
  const db = await openSocialIndiaDatabase();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(APP_STATE_STORE_NAME, 'readwrite');
      const store = tx.objectStore(APP_STATE_STORE_NAME);
      const req = store.delete(key);
      req.onsuccess = () => resolve();
      req.onerror = () => resolve();
      tx.onabort = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function clearAllAppStateFromIndexedDB(): Promise<void> {
  const db = await openSocialIndiaDatabase();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(APP_STATE_STORE_NAME, 'readwrite');
      const store = tx.objectStore(APP_STATE_STORE_NAME);
      const req = store.clear();
      req.onsuccess = () => resolve();
      req.onerror = () => resolve();
      tx.onabort = () => resolve();
    } catch {
      resolve();
    }
  });
}

export function extractIdbKey(
  src: string | null | undefined,
  localMediaId?: string
): string | null {
  if (src && src.startsWith('idb://')) {
    const extracted = src.slice(6).trim();
    if (extracted) return extracted;
  }
  if (localMediaId && localMediaId.trim()) {
    return localMediaId.trim();
  }
  return null;
}

export function usePersistentMedia(
  src: string | null | undefined,
  localMediaId?: string,
  initialPosterUrl?: string
): {
  resolvedSrc: string | null;
  posterSrc?: string;
  isResolving: boolean;
  hasIdbCopy: boolean;
} {
  const idbKey = extractIdbKey(src, localMediaId);
  const cached = idbKey ? sessionUrlCache.get(idbKey) : undefined;
  const directSrc =
    src && !src.startsWith('idb://') ? src : null;

  const [resolvedSrc, setResolvedSrc] = useState<string | null>(() => {
    if (cached) return cached.objectUrl;
    if (src?.startsWith('idb://')) return null;
    return directSrc;
  });
  const [posterSrc, setPosterSrc] = useState<string | undefined>(
    () => cached?.posterDataUrl ?? initialPosterUrl
  );
  const [isResolving, setIsResolving] = useState<boolean>(
    () => Boolean(idbKey && !cached)
  );
  const [hasIdbCopy, setHasIdbCopy] = useState<boolean>(() => Boolean(cached));

  useEffect(() => {
    let active = true;

    if (!idbKey) {
      setResolvedSrc(src ?? null);
      setPosterSrc(initialPosterUrl);
      setIsResolving(false);
      setHasIdbCopy(false);
      return () => {
        active = false;
      };
    }

    const hit = sessionUrlCache.get(idbKey);
    if (hit) {
      setResolvedSrc(hit.objectUrl);
      setPosterSrc(hit.posterDataUrl ?? initialPosterUrl);
      setIsResolving(false);
      setHasIdbCopy(true);
      return () => {
        active = false;
      };
    }

    setIsResolving(true);
    void getMediaFromIndexedDB(idbKey).then((entry) => {
      if (!active) return;
      if (entry) {
        setResolvedSrc(entry.objectUrl);
        setPosterSrc(entry.posterDataUrl ?? initialPosterUrl);
        setHasIdbCopy(true);
      } else {
        setResolvedSrc(src && !src.startsWith('idb://') ? src : null);
        setPosterSrc(initialPosterUrl);
        setHasIdbCopy(false);
      }
      setIsResolving(false);
    });

    return () => {
      active = false;
    };
  }, [idbKey, src, initialPosterUrl]);

  return { resolvedSrc, posterSrc, isResolving, hasIdbCopy };
}

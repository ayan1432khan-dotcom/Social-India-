import { getMediaFromIndexedDB } from './mediaPersistence';

export type ImageVariant = 'avatar' | 'thumb' | 'feed' | 'full';

interface CachedEntry {
  url: string;
  isObjectUrl: boolean;
  refCount: number;
  lastUsed: number;
}

const MAX_CACHE_ENTRIES = 240;
const CACHE_STORAGE_NAME = 'social-india-img-cache-v1';
const MAX_CONCURRENT_JOBS = 3;

const memoryCache = new Map<string, CachedEntry>();
const inflightMap = new Map<string, Promise<string>>();

type QueueTask = () => void;
const encodeQueue: QueueTask[] = [];
let activeJobs = 0;

function runNextJob() {
  if (activeJobs >= MAX_CONCURRENT_JOBS || encodeQueue.length === 0) return;
  const next = encodeQueue.shift();
  if (!next) return;
  activeJobs += 1;
  next();
}

function enqueueJob<T>(fn: () => Promise<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    encodeQueue.push(() => {
      fn()
        .then(resolve, reject)
        .finally(() => {
          activeJobs = Math.max(0, activeJobs - 1);
          runNextJob();
        });
    });
    runNextJob();
  });
}

function getVariantConfig(variant: ImageVariant): { maxWidth: number; quality: number } {
  switch (variant) {
    case 'avatar':
      return { maxWidth: 128, quality: 0.78 };
    case 'thumb':
      return { maxWidth: 420, quality: 0.78 };
    case 'feed':
      return { maxWidth: 760, quality: 0.82 };
    case 'full':
    default:
      return { maxWidth: 0, quality: 0.92 };
  }
}

function makeCacheKey(src: string, variant: ImageVariant, maxWidthOverride?: number): string {
  const cfg = getVariantConfig(variant);
  const w = maxWidthOverride ?? cfg.maxWidth;
  return `${variant}:${w}:${src}`;
}

function makeCacheStorageUrl(cacheKey: string): string {
  return `https://cache.local/img?k=${encodeURIComponent(cacheKey)}`;
}

function evictIfNeeded() {
  if (memoryCache.size <= MAX_CACHE_ENTRIES) return;

  const evictable = Array.from(memoryCache.entries())
    .filter(([, entry]) => entry.refCount <= 0)
    .sort((a, b) => a[1].lastUsed - b[1].lastUsed);

  for (const [key, entry] of evictable) {
    if (memoryCache.size <= MAX_CACHE_ENTRIES - 20) break;
    memoryCache.delete(key);
    if (entry.isObjectUrl && entry.url.startsWith('blob:')) {
      try {
        URL.revokeObjectURL(entry.url);
      } catch {
        // Ignore revoke errors
      }
    }
  }
}

export function touchCachedImage(cacheKey: string): CachedEntry | undefined {
  const entry = memoryCache.get(cacheKey);
  if (!entry) return undefined;
  entry.lastUsed = Date.now();
  memoryCache.delete(cacheKey);
  memoryCache.set(cacheKey, entry);
  return entry;
}

export function retainCachedImage(cacheKey: string): void {
  const entry = memoryCache.get(cacheKey);
  if (entry) {
    entry.refCount += 1;
    entry.lastUsed = Date.now();
  }
}

export function releaseCachedImage(cacheKey: string): void {
  const entry = memoryCache.get(cacheKey);
  if (entry) {
    entry.refCount = Math.max(0, entry.refCount - 1);
    entry.lastUsed = Date.now();
  }
}

/**
 * Optimizes supported remote CDN URLs with lightweight width/quality query params.
 */
export function optimizeRemoteImageUrl(src: string, maxWidth: number, quality: number): string {
  if (!src || maxWidth <= 0) return src;
  try {
    if (src.startsWith('http://') || src.startsWith('https://')) {
      const url = new URL(src);
      const qPct = Math.round(quality * 100);
      if (url.hostname.includes('unsplash.com')) {
        url.searchParams.set('w', String(maxWidth));
        url.searchParams.set('q', String(qPct));
        url.searchParams.set('auto', 'format');
        url.searchParams.set('fit', 'crop');
        return url.toString();
      }
      if (url.hostname.includes('pexels.com')) {
        url.searchParams.set('auto', 'compress');
        url.searchParams.set('cs', 'tinysrgb');
        url.searchParams.set('w', String(maxWidth));
        return url.toString();
      }
    }
  } catch {
    // Ignore malformed URLs
  }
  return src;
}

let supportsWebpCache: boolean | null = null;
function getPreferredMimeType(): 'image/webp' | 'image/jpeg' {
  if (supportsWebpCache !== null) {
    return supportsWebpCache ? 'image/webp' : 'image/jpeg';
  }
  if (typeof document === 'undefined') {
    supportsWebpCache = false;
    return 'image/jpeg';
  }
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 2;
    canvas.height = 2;
    supportsWebpCache = canvas.toDataURL('image/webp').startsWith('data:image/webp');
  } catch {
    supportsWebpCache = false;
  }
  return supportsWebpCache ? 'image/webp' : 'image/jpeg';
}

async function readFromCacheStorage(cacheKey: string): Promise<Blob | null> {
  if (typeof caches === 'undefined') return null;
  try {
    const cache = await caches.open(CACHE_STORAGE_NAME);
    const match = await cache.match(makeCacheStorageUrl(cacheKey));
    if (!match) return null;
    return await match.blob();
  } catch {
    return null;
  }
}

async function writeToCacheStorage(cacheKey: string, blob: Blob): Promise<void> {
  if (typeof caches === 'undefined') return;
  try {
    const cache = await caches.open(CACHE_STORAGE_NAME);
    await cache.put(
      makeCacheStorageUrl(cacheKey),
      new Response(blob, {
        headers: {
          'Content-Type': blob.type || 'image/jpeg',
          'Cache-Control': 'public, max-age=31536000, immutable',
        },
      })
    );
  } catch {
    // Ignore CacheStorage quota or security restrictions
  }
}

async function decodeToCompressedThumbnailBlob(
  sourceBlob: Blob,
  maxWidth: number,
  quality: number
): Promise<Blob | null> {
  if (typeof document === 'undefined') return null;
  // Skip tiny blobs (< 45 KB) or animated GIFs to avoid unnecessary work
  if (sourceBlob.type === 'image/gif' || sourceBlob.size <= 45 * 1024) {
    return sourceBlob;
  }

  const mimeType = getPreferredMimeType();

  // Prefer createImageBitmap for off-main-thread decoding when supported
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(sourceBlob);
      try {
        const srcW = bitmap.width;
        const srcH = bitmap.height;
        if (srcW <= 0 || srcH <= 0) return sourceBlob;
        if (srcW <= maxWidth && sourceBlob.size <= 140 * 1024) {
          return sourceBlob;
        }
        const scale = Math.min(1, maxWidth / srcW);
        const targetW = Math.max(1, Math.round(srcW * scale));
        const targetH = Math.max(1, Math.round(srcH * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) return sourceBlob;
        ctx.drawImage(bitmap, 0, 0, targetW, targetH);
        const outBlob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob((b) => resolve(b), mimeType, quality)
        );
        if (outBlob && outBlob.size < sourceBlob.size) {
          return outBlob;
        }
        return sourceBlob;
      } finally {
        bitmap.close();
      }
    } catch {
      // Fall back to HTMLImageElement decoding below
    }
  }

  const tempUrl = URL.createObjectURL(sourceBlob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Image decode failed'));
      el.src = tempUrl;
    });

    const srcW = img.naturalWidth || img.width;
    const srcH = img.naturalHeight || img.height;
    if (srcW <= 0 || srcH <= 0) return sourceBlob;
    if (srcW <= maxWidth && sourceBlob.size <= 140 * 1024) {
      return sourceBlob;
    }

    const scale = Math.min(1, maxWidth / srcW);
    const targetW = Math.max(1, Math.round(srcW * scale));
    const targetH = Math.max(1, Math.round(srcH * scale));
    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return sourceBlob;
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const outBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), mimeType, quality)
    );
    return outBlob && outBlob.size < sourceBlob.size ? outBlob : sourceBlob;
  } catch {
    return sourceBlob;
  } finally {
    URL.revokeObjectURL(tempUrl);
  }
}

async function resolveThumbnailEntry(
  src: string,
  variant: ImageVariant,
  maxWidthOverride?: number,
  localMediaId?: string
): Promise<CachedEntry> {
  const cfg = getVariantConfig(variant);
  const maxWidth = maxWidthOverride ?? cfg.maxWidth;
  const cacheKey = makeCacheKey(src, variant, maxWidthOverride);

  // 1. Check in-memory LRU cache
  const existing = touchCachedImage(cacheKey);
  if (existing) return existing;

  // 2. For full variant, optimize remote URL only if applicable
  if (variant === 'full' || maxWidth <= 0) {
    if (src.startsWith('idb://') || localMediaId) {
      const idbKey = src.startsWith('idb://') ? src.slice(6).trim() : (localMediaId ?? '');
      if (idbKey) {
        const record = await getMediaFromIndexedDB(idbKey);
        if (record?.objectUrl) {
          const entry: CachedEntry = {
            url: record.objectUrl,
            isObjectUrl: false,
            refCount: 0,
            lastUsed: Date.now(),
          };
          memoryCache.set(cacheKey, entry);
          evictIfNeeded();
          return entry;
        }
      }
    }
    const entry: CachedEntry = {
      url: src,
      isObjectUrl: false,
      refCount: 0,
      lastUsed: Date.now(),
    };
    memoryCache.set(cacheKey, entry);
    evictIfNeeded();
    return entry;
  }

  // 3. Check persistent CacheStorage
  const storedBlob = await readFromCacheStorage(cacheKey);
  if (storedBlob) {
    const objectUrl = URL.createObjectURL(storedBlob);
    const entry: CachedEntry = {
      url: objectUrl,
      isObjectUrl: true,
      refCount: 0,
      lastUsed: Date.now(),
    };
    memoryCache.set(cacheKey, entry);
    evictIfNeeded();
    return entry;
  }

  // 4. Resolve IndexedDB image if applicable (either idb:// URI or localMediaId fallback)
  const idbKey = src.startsWith('idb://')
    ? src.slice(6).trim()
    : (localMediaId ?? '').trim();
  if (idbKey) {
    const record = await getMediaFromIndexedDB(idbKey);
    if (record?.objectUrl) {
      try {
        const res = await fetch(record.objectUrl);
        const blob = await res.blob();
        const thumbBlob = await enqueueJob(() =>
          decodeToCompressedThumbnailBlob(blob, maxWidth, cfg.quality)
        );
        if (thumbBlob) {
          void writeToCacheStorage(cacheKey, thumbBlob);
          const url = URL.createObjectURL(thumbBlob);
          const entry: CachedEntry = {
            url,
            isObjectUrl: true,
            refCount: 0,
            lastUsed: Date.now(),
          };
          memoryCache.set(cacheKey, entry);
          evictIfNeeded();
          return entry;
        }
      } catch {
        const entry: CachedEntry = {
          url: record.objectUrl,
          isObjectUrl: false,
          refCount: 0,
          lastUsed: Date.now(),
        };
        memoryCache.set(cacheKey, entry);
        evictIfNeeded();
        return entry;
      }
    }
  }

  // 5. Same-origin, data:, or blob: assets -> fetch, downscale, compress & cache
  const isSameOriginOrLocal =
    src.startsWith('/') ||
    src.startsWith('data:image/') ||
    src.startsWith('blob:') ||
    (typeof window !== 'undefined' && src.startsWith(window.location.origin));

  if (isSameOriginOrLocal) {
    try {
      const response = await fetch(src, { cache: 'force-cache' });
      if (response.ok) {
        const blob = await response.blob();
        const thumbBlob = await enqueueJob(() =>
          decodeToCompressedThumbnailBlob(blob, maxWidth, cfg.quality)
        );
        if (thumbBlob) {
          void writeToCacheStorage(cacheKey, thumbBlob);
          const url = URL.createObjectURL(thumbBlob);
          const entry: CachedEntry = {
            url,
            isObjectUrl: true,
            refCount: 0,
            lastUsed: Date.now(),
          };
          memoryCache.set(cacheKey, entry);
          evictIfNeeded();
          return entry;
        }
      }
    } catch {
      // Fall back to direct URL below
    }
  }

  // 6. Remote URL optimization & memory cache
  const optimizedUrl = optimizeRemoteImageUrl(src, maxWidth, cfg.quality);
  const entry: CachedEntry = {
    url: optimizedUrl,
    isObjectUrl: false,
    refCount: 0,
    lastUsed: Date.now(),
  };
  memoryCache.set(cacheKey, entry);
  evictIfNeeded();
  return entry;
}

export async function getCachedOptimizedImage(
  src: string,
  variant: ImageVariant = 'feed',
  maxWidthOverride?: number,
  localMediaId?: string
): Promise<{ url: string; cacheKey: string }> {
  const cacheKey = makeCacheKey(src, variant, maxWidthOverride);
  const hit = touchCachedImage(cacheKey);
  if (hit) {
    return { url: hit.url, cacheKey };
  }

  const inflight = inflightMap.get(cacheKey);
  if (inflight) {
    const url = await inflight;
    return { url, cacheKey };
  }

  const promise = resolveThumbnailEntry(src, variant, maxWidthOverride, localMediaId)
    .then((entry) => entry.url)
    .finally(() => {
      inflightMap.delete(cacheKey);
    });

  inflightMap.set(cacheKey, promise);
  const url = await promise;
  return { url, cacheKey };
}

export function peekCachedOptimizedImage(
  src: string,
  variant: ImageVariant = 'feed',
  maxWidthOverride?: number
): { url: string; cacheKey: string } | null {
  if (!src) return null;
  const cacheKey = makeCacheKey(src, variant, maxWidthOverride);
  const hit = touchCachedImage(cacheKey);
  if (!hit) return null;
  return { url: hit.url, cacheKey };
}

export function prewarmImageCache(
  urls: (string | null | undefined)[],
  variant: ImageVariant = 'thumb'
): void {
  for (const url of urls) {
    if (!url || url.startsWith('blob:')) continue;
    void getCachedOptimizedImage(url, variant).catch(() => {});
  }
}

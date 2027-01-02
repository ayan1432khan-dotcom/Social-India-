import {
  ASPECT_PRESETS,
  BlurSegment,
  CANVAS_GRADIENTS,
  COLOR_FILTERS,
  DEFAULT_CROP,
  EditorState,
  EffectId,
  MediaClip,
  SAMPLE_IMAGES,
  SavedStudioProject,
  resolveActiveEffectId,
  syncEditorStateLayers,
} from '../types/editor';

const DB_NAME = 'SocialIndiaStudioDB';
const DB_VERSION = 2;
const STORE_NAME = 'projects';
const ACTIVE_SESSION_STORE = 'active_session';
const MEDIA_BLOBS_STORE = 'media_blobs';
const LS_KEY = 'socialindia_studio_projects_v1';
const ACTIVE_SESSION_LS_KEY = 'socialindia_active_editor_session_v1';
const ACTIVE_SESSION_ID = 'current';

export interface ActiveEditorSessionSnapshot {
  id: 'current';
  editorState: EditorState;
  currentTime: number;
  selectedClipId: string;
  activeProjectId: string | null;
  skipEditMode: boolean;
  updatedAt: number;
}

const rehydratedObjectUrlCache = new Map<string, string>();

function openProjectsDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(ACTIVE_SESSION_STORE)) {
          db.createObjectStore(ACTIVE_SESSION_STORE, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(MEDIA_BLOBS_STORE)) {
          db.createObjectStore(MEDIA_BLOBS_STORE, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveMediaBlobToDb(id: string, blob: Blob, name?: string): Promise<void> {
  if (!id || !blob) return;
  const db = await openProjectsDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(MEDIA_BLOBS_STORE, 'readwrite');
      tx.objectStore(MEDIA_BLOBS_STORE).put({
        id,
        blob,
        name: name || id,
        type: blob.type || '',
        size: blob.size,
        updatedAt: Date.now(),
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
  db.close();
}

export async function getMediaBlobFromDb(id: string): Promise<Blob | null> {
  if (!id) return null;
  const db = await openProjectsDb();
  if (!db) return null;
  const record = await new Promise<{ blob?: Blob } | null>((resolve) => {
    try {
      const tx = db.transaction(MEDIA_BLOBS_STORE, 'readonly');
      const req = tx.objectStore(MEDIA_BLOBS_STORE).get(id);
      req.onsuccess = () => resolve((req.result as { blob?: Blob }) || null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  db.close();
  return record?.blob instanceof Blob ? record.blob : null;
}

async function isBlobUrlAlive(url?: string | null): Promise<boolean> {
  if (!url || !url.startsWith('blob:')) return false;
  try {
    const res = await fetch(url);
    return res.ok;
  } catch {
    return false;
  }
}

async function resolveAliveOrRehydratedUrl(
  currentUrl: string | null | undefined,
  blobKey: string | undefined
): Promise<{ url: string; changed: boolean }> {
  if (!blobKey) {
    return { url: currentUrl || '', changed: false };
  }
  if (currentUrl && currentUrl.startsWith('blob:') && (await isBlobUrlAlive(currentUrl))) {
    rehydratedObjectUrlCache.set(blobKey, currentUrl);
    return { url: currentUrl, changed: false };
  }
  const cached = rehydratedObjectUrlCache.get(blobKey);
  if (cached && (await isBlobUrlAlive(cached))) {
    return { url: cached, changed: cached !== currentUrl };
  }
  const blob = await getMediaBlobFromDb(blobKey);
  if (blob) {
    const freshUrl = URL.createObjectURL(blob);
    rehydratedObjectUrlCache.set(blobKey, freshUrl);
    return { url: freshUrl, changed: freshUrl !== currentUrl };
  }
  return { url: currentUrl || '', changed: false };
}

export async function rehydrateEditorStateBlobs(
  state: EditorState
): Promise<{ state: EditorState; changed: boolean }> {
  let changed = false;

  const clips = await Promise.all(
    (state.clips || []).map(async (clip) => {
      if (!clip.blobKey) return clip;
      const res = await resolveAliveOrRehydratedUrl(clip.src, clip.blobKey);
      if (res.changed && res.url) {
        changed = true;
        return { ...clip, src: res.url };
      }
      return clip;
    })
  );

  const rawPips = Array.isArray(state.pips) ? state.pips : state.pip ? [state.pip] : [];
  const pips = await Promise.all(
    rawPips.map(async (pip) => {
      if (!pip.blobKey) return pip;
      const res = await resolveAliveOrRehydratedUrl(pip.src, pip.blobKey);
      if (res.changed && res.url) {
        changed = true;
        return { ...pip, src: res.url };
      }
      return pip;
    })
  );

  const stickers = await Promise.all(
    (state.stickers || []).map(async (stk) => {
      if (!stk.blobKey) return stk;
      const res = await resolveAliveOrRehydratedUrl(stk.imageUri, stk.blobKey);
      if (res.changed && res.url) {
        changed = true;
        return { ...stk, imageUri: res.url };
      }
      return stk;
    })
  );

  const rawAudioSegs = Array.isArray(state.audioSegments) ? state.audioSegments : [];
  const audioSegments = await Promise.all(
    rawAudioSegs.map(async (seg) => {
      const bKey = seg.track?.blobKey;
      if (!bKey) return seg;
      const currentAudioUri = seg.track.objectUrl || seg.track.audioUrl || seg.track.previewUrl;
      const res = await resolveAliveOrRehydratedUrl(currentAudioUri, bKey);
      if (res.changed && res.url) {
        changed = true;
        return {
          ...seg,
          track: {
            ...seg.track,
            objectUrl: res.url,
            audioUrl: res.url,
            previewUrl: res.url,
          },
        };
      }
      return seg;
    })
  );

  let audioTrack = state.audioTrack;
  if (audioTrack?.blobKey) {
    const matchedSeg = audioSegments.find((s) => s.track?.blobKey === audioTrack?.blobKey);
    if (matchedSeg) {
      audioTrack = matchedSeg.track;
    } else {
      const currentAudioUri = audioTrack.objectUrl || audioTrack.audioUrl || audioTrack.previewUrl;
      const res = await resolveAliveOrRehydratedUrl(currentAudioUri, audioTrack.blobKey);
      if (res.changed && res.url) {
        changed = true;
        audioTrack = {
          ...audioTrack,
          objectUrl: res.url,
          audioUrl: res.url,
          previewUrl: res.url,
        };
      }
    }
  }

  if (!changed) {
    return { state, changed: false };
  }

  return {
    state: syncEditorStateLayers({
      ...state,
      clips,
      pips,
      pip: pips[0] || null,
      stickers,
      audioSegments,
      audioTrack: audioSegments[0]?.track || audioTrack || null,
    }),
    changed: true,
  };
}

function compactStateForLocalStorage(state: EditorState): EditorState {
  return {
    ...state,
    clips: (state.clips || []).map((c) => ({
      ...c,
      src:
        c.src && c.src.startsWith('data:') && c.src.length > 100_000
          ? c.blobKey
            ? `idb://${c.blobKey}`
            : SAMPLE_IMAGES.lake
          : c.src,
    })),
    pips: (state.pips || []).map((p) => ({
      ...p,
      src:
        p.src && p.src.startsWith('data:') && p.src.length > 100_000
          ? p.blobKey
            ? `idb://${p.blobKey}`
            : SAMPLE_IMAGES.jaipur
          : p.src,
    })),
    pip: state.pip
      ? {
          ...state.pip,
          src:
            state.pip.src && state.pip.src.startsWith('data:') && state.pip.src.length > 100_000
              ? state.pip.blobKey
                ? `idb://${state.pip.blobKey}`
                : SAMPLE_IMAGES.jaipur
              : state.pip.src,
        }
      : null,
    stickers: (state.stickers || []).map((s) =>
      s.imageUri && s.imageUri.startsWith('data:') && s.imageUri.length > 100_000
        ? { ...s, imageUri: s.blobKey ? `idb://${s.blobKey}` : undefined }
        : s
    ),
  };
}

function normalizeLoadedSession(raw: unknown): ActiveEditorSessionSnapshot | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Partial<ActiveEditorSessionSnapshot>;
  if (!obj.editorState || !Array.isArray(obj.editorState.clips) || obj.editorState.clips.length === 0) {
    return null;
  }
  const synced = syncEditorStateLayers(obj.editorState);
  return {
    id: ACTIVE_SESSION_ID,
    editorState: synced,
    currentTime: Number.isFinite(Number(obj.currentTime)) ? Math.max(0, Number(obj.currentTime)) : 0,
    selectedClipId:
      typeof obj.selectedClipId === 'string' && synced.clips.some((c) => c.id === obj.selectedClipId)
        ? obj.selectedClipId
        : synced.clips[0].id,
    activeProjectId: typeof obj.activeProjectId === 'string' ? obj.activeProjectId : null,
    skipEditMode: Boolean(obj.skipEditMode),
    updatedAt: Number.isFinite(Number(obj.updatedAt)) ? Number(obj.updatedAt) : Date.now(),
  };
}

export function loadActiveSessionSync(): ActiveEditorSessionSnapshot | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(ACTIVE_SESSION_LS_KEY);
    if (!raw) return null;
    return normalizeLoadedSession(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function saveActiveSessionSync(snapshot: ActiveEditorSessionSnapshot): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(ACTIVE_SESSION_LS_KEY, JSON.stringify(snapshot));
  } catch {
    try {
      const compacted: ActiveEditorSessionSnapshot = {
        ...snapshot,
        editorState: compactStateForLocalStorage(snapshot.editorState),
      };
      window.localStorage.setItem(ACTIVE_SESSION_LS_KEY, JSON.stringify(compacted));
    } catch {
      // Ignore storage quota overflow in localStorage; IndexedDB still holds full snapshot
    }
  }
}

export async function saveActiveSessionAsync(snapshot: ActiveEditorSessionSnapshot): Promise<void> {
  saveActiveSessionSync(snapshot);
  const db = await openProjectsDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(ACTIVE_SESSION_STORE, 'readwrite');
      tx.objectStore(ACTIVE_SESSION_STORE).put({
        ...snapshot,
        id: ACTIVE_SESSION_ID,
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
  db.close();
}

export async function loadActiveSessionAsync(): Promise<ActiveEditorSessionSnapshot | null> {
  const lsSession = loadActiveSessionSync();
  const db = await openProjectsDb();
  if (!db) return lsSession;

  const dbRaw = await new Promise<unknown>((resolve) => {
    try {
      const tx = db.transaction(ACTIVE_SESSION_STORE, 'readonly');
      const req = tx.objectStore(ACTIVE_SESSION_STORE).get(ACTIVE_SESSION_ID);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  db.close();

  const dbSession = normalizeLoadedSession(dbRaw);
  if (!dbSession) return lsSession;
  if (!lsSession) return dbSession;
  return dbSession.updatedAt >= lsSession.updatedAt ? dbSession : lsSession;
}

export async function clearActiveEditorSession(): Promise<void> {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(ACTIVE_SESSION_LS_KEY);
    }
  } catch {
    // Ignore
  }
  const db = await openProjectsDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(ACTIVE_SESSION_STORE, 'readwrite');
      tx.objectStore(ACTIVE_SESSION_STORE).delete(ACTIVE_SESSION_ID);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
  db.close();
}

function readLocalStorageProjects(): SavedStudioProject[] {
  try {
    const raw = window.localStorage.getItem(LS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalStorageProjects(list: SavedStudioProject[]): void {
  try {
    window.localStorage.setItem(LS_KEY, JSON.stringify(list));
  } catch {
    // Fallback: store compact list without large inline base64 clips if localStorage quota is tight
    try {
      const compact = list.slice(0, 12).map((p) => ({
        ...p,
        editorState: {
          ...p.editorState,
          clips: p.editorState.clips.map((c) => ({
            ...c,
            src: c.src && c.src.startsWith('data:') && c.src.length > 250_000 ? SAMPLE_IMAGES.lake : c.src,
          })),
        },
      }));
      window.localStorage.setItem(LS_KEY, JSON.stringify(compact));
    } catch {
      // Ignore storage quota overflow
    }
  }
}

async function persistUriForDraft(
  uri?: string | null,
  maxBytes = 12 * 1024 * 1024,
  existingBlobKey?: string
): Promise<{ uri: string; blobKey?: string }> {
  if (!uri) return { uri: '', blobKey: existingBlobKey };
  if (!uri.startsWith('blob:')) return { uri, blobKey: existingBlobKey };
  try {
    const res = await fetch(uri);
    const blob = await res.blob();
    const resolvedKey =
      existingBlobKey || `mblob_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    await saveMediaBlobToDb(resolvedKey, blob);
    if (blob.size > maxBytes) {
      return { uri, blobKey: resolvedKey };
    }
    const dataUrl = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') resolve(reader.result);
        else resolve(uri);
      };
      reader.onerror = () => resolve(uri);
      reader.readAsDataURL(blob);
    });
    return { uri: dataUrl, blobKey: resolvedKey };
  } catch {
    return { uri, blobKey: existingBlobKey };
  }
}

export async function serializeEditorStateForStorage(state: EditorState): Promise<EditorState> {
  const cloned: EditorState = JSON.parse(JSON.stringify(state));

  cloned.clips = await Promise.all(
    cloned.clips.map(async (clip) => {
      const persisted = await persistUriForDraft(clip.src, 14 * 1024 * 1024, clip.blobKey);
      return {
        ...clip,
        src: persisted.uri,
        blobKey: persisted.blobKey,
      };
    })
  );

  if (Array.isArray(cloned.pips)) {
    cloned.pips = await Promise.all(
      cloned.pips.map(async (pip) => {
        const persisted = await persistUriForDraft(pip.src, 6 * 1024 * 1024, pip.blobKey);
        return {
          ...pip,
          src: persisted.uri,
          blobKey: persisted.blobKey,
        };
      })
    );
    cloned.pip = cloned.pips[0] || null;
  } else if (cloned.pip) {
    const persisted = await persistUriForDraft(cloned.pip.src, 6 * 1024 * 1024, cloned.pip.blobKey);
    cloned.pip = {
      ...cloned.pip,
      src: persisted.uri,
      blobKey: persisted.blobKey,
    };
  }

  cloned.stickers = await Promise.all(
    cloned.stickers.map(async (stk) => {
      if (!stk.imageUri) return stk;
      const persisted = await persistUriForDraft(stk.imageUri, 3 * 1024 * 1024, stk.blobKey);
      return {
        ...stk,
        imageUri: persisted.uri,
        blobKey: persisted.blobKey,
      };
    })
  );

  if (Array.isArray(cloned.audioSegments)) {
    cloned.audioSegments = await Promise.all(
      cloned.audioSegments.map(async (seg) => {
        const rawUri = seg.track.objectUrl || seg.track.audioUrl || seg.track.previewUrl;
        if (!rawUri || !rawUri.startsWith('blob:')) return seg;
        const persisted = await persistUriForDraft(rawUri, 12 * 1024 * 1024, seg.track.blobKey);
        return {
          ...seg,
          track: {
            ...seg.track,
            objectUrl: persisted.uri,
            audioUrl: persisted.uri,
            previewUrl: persisted.uri,
            blobKey: persisted.blobKey,
          },
        };
      })
    );
    if (cloned.audioSegments[0]) {
      cloned.audioTrack = cloned.audioSegments[0].track;
    }
  }

  return cloned;
}

export async function loadStudioProjects(): Promise<SavedStudioProject[]> {
  const lsList = readLocalStorageProjects();
  const db = await openProjectsDb();
  if (!db) {
    return [...lsList].sort((a, b) => (b.updatedAt || b.createdAt) - (a.updatedAt || a.createdAt));
  }
  const dbList = await new Promise<SavedStudioProject[]>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => resolve(Array.isArray(req.result) ? (req.result as SavedStudioProject[]) : []);
      req.onerror = () => resolve([]);
    } catch {
      resolve([]);
    }
  });
  db.close();

  const mergedMap = new Map<string, SavedStudioProject>();
  lsList.forEach((p) => {
    if (p?.id) mergedMap.set(p.id, p);
  });
  dbList.forEach((p) => {
    if (p?.id) mergedMap.set(p.id, p);
  });

  return Array.from(mergedMap.values()).sort(
    (a, b) => (b.updatedAt || b.createdAt) - (a.updatedAt || a.createdAt)
  );
}

export async function saveStudioProject(project: SavedStudioProject): Promise<SavedStudioProject[]> {
  const db = await openProjectsDb();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(project);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
    db.close();
  }

  const existingLs = readLocalStorageProjects().filter((p) => p.id !== project.id);
  const nextLs = [project, ...existingLs].sort(
    (a, b) => (b.updatedAt || b.createdAt) - (a.updatedAt || a.createdAt)
  );
  writeLocalStorageProjects(nextLs);
  return loadStudioProjects();
}

export async function deleteStudioProject(projectId: string): Promise<SavedStudioProject[]> {
  const db = await openProjectsDb();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(projectId);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
    db.close();
  }

  const nextLs = readLocalStorageProjects().filter((p) => p.id !== projectId);
  writeLocalStorageProjects(nextLs);
  return loadStudioProjects();
}

export function triggerBrowserFileDownload(url: string, filename: string): void {
  if (typeof document === 'undefined' || !url) return;
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = 'noopener';
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  window.setTimeout(() => {
    if (anchor.parentNode) anchor.parentNode.removeChild(anchor);
  }, 400);
}

interface AnimatedStickerFrame {
  canvas: HTMLCanvasElement;
  endMs: number;
}

interface AnimatedStickerTimeline {
  frames: AnimatedStickerFrame[];
  totalMs: number;
}

function sniffImageMime(bytes: Uint8Array, headerMime = ''): string {
  if (bytes.length >= 6 && bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38) {
    return 'image/gif';
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'image/webp';
  }
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    // Check for acTL chunk (APNG)
    for (let i = 8; i + 8 < Math.min(bytes.length, 4096); i += 1) {
      if (bytes[i] === 0x61 && bytes[i + 1] === 0x63 && bytes[i + 2] === 0x54 && bytes[i + 3] === 0x4c) {
        return 'image/apng';
      }
    }
    return 'image/png';
  }
  return headerMime.split(';')[0].trim().toLowerCase() || '';
}

function decodeGifFramesFallback(bytes: Uint8Array): AnimatedStickerTimeline | null {
  try {
    if (bytes.length < 14 || bytes[0] !== 0x47 || bytes[1] !== 0x49 || bytes[2] !== 0x46) {
      return null;
    }
    const lsdW = bytes[6] | (bytes[7] << 8);
    const lsdH = bytes[8] | (bytes[9] << 8);
    if (!lsdW || !lsdH || lsdW > 2048 || lsdH > 2048) return null;

    let pos = 13;
    const gctFlag = (bytes[10] & 0x80) !== 0;
    const gctSize = gctFlag ? 1 << ((bytes[10] & 0x07) + 1) : 0;
    let gctStart = -1;
    if (gctFlag) {
      gctStart = pos;
      pos += gctSize * 3;
    }
    if (pos >= bytes.length) return null;

    const readSubBlocks = (): Uint8Array => {
      const parts: number[] = [];
      while (pos < bytes.length) {
        const len = bytes[pos++];
        if (len === 0) break;
        const end = Math.min(bytes.length, pos + len);
        for (let i = pos; i < end; i += 1) parts.push(bytes[i]);
        pos = end;
      }
      return new Uint8Array(parts);
    };

    const decodeLzw = (minCodeSize: number, data: Uint8Array, pixelCount: number): Uint8Array => {
      const clearCode = 1 << minCodeSize;
      const eoiCode = clearCode + 1;
      const out = new Uint8Array(pixelCount);
      let outIdx = 0;

      let codeSize = minCodeSize + 1;
      let nextCode = eoiCode + 1;
      const prefix = new Int32Array(4096);
      const suffix = new Uint8Array(4096);
      const stack = new Uint8Array(4096);

      const resetTable = () => {
        codeSize = minCodeSize + 1;
        nextCode = eoiCode + 1;
        for (let i = 0; i < clearCode; i += 1) {
          prefix[i] = -1;
          suffix[i] = i;
        }
      };
      resetTable();

      let bitBuf = 0;
      let bitCount = 0;
      let bytePos = 0;
      let prevCode = -1;
      let firstChar = 0;

      const nextBits = (n: number): number => {
        while (bitCount < n && bytePos < data.length) {
          bitBuf |= data[bytePos++] << bitCount;
          bitCount += 8;
        }
        if (bitCount < n) return eoiCode;
        const val = bitBuf & ((1 << n) - 1);
        bitBuf >>= n;
        bitCount -= n;
        return val;
      };

      while (outIdx < pixelCount) {
        const code = nextBits(codeSize);
        if (code === eoiCode) break;
        if (code === clearCode) {
          resetTable();
          prevCode = -1;
          continue;
        }
        if (prevCode === -1) {
          if (code < clearCode) {
            out[outIdx++] = code;
            firstChar = code;
            prevCode = code;
          }
          continue;
        }
        let cur = code;
        let sp = 0;
        if (cur === nextCode) {
          stack[sp++] = firstChar;
          cur = prevCode;
        } else if (cur > nextCode) {
          break;
        }
        while (cur >= clearCode && sp < 4095) {
          stack[sp++] = suffix[cur];
          cur = prefix[cur];
        }
        firstChar = cur < clearCode ? cur : suffix[cur];
        stack[sp++] = firstChar;
        for (let k = sp - 1; k >= 0 && outIdx < pixelCount; k -= 1) {
          out[outIdx++] = stack[k];
        }
        if (nextCode < 4096) {
          prefix[nextCode] = prevCode;
          suffix[nextCode] = firstChar;
          nextCode += 1;
          if (nextCode === 1 << codeSize && codeSize < 12) {
            codeSize += 1;
          }
        }
        prevCode = code;
      }
      return out;
    };

    const maxTarget = 240;
    const scaleDown = Math.min(1, maxTarget / Math.max(lsdW, lsdH));
    const outW = Math.max(1, Math.round(lsdW * scaleDown));
    const outH = Math.max(1, Math.round(lsdH * scaleDown));

    const compCanvas = document.createElement('canvas');
    compCanvas.width = lsdW;
    compCanvas.height = lsdH;
    const compCtx = compCanvas.getContext('2d');
    if (!compCtx) return null;

    const patchCanvas = document.createElement('canvas');
    patchCanvas.width = lsdW;
    patchCanvas.height = lsdH;
    const patchCtx = patchCanvas.getContext('2d');
    if (!patchCtx) return null;

    let disposal = 0;
    let transFlag = false;
    let transIndex = 0;
    let delayMs = 90;
    let totalMs = 0;
    let prevBackup: ImageData | null = null;
    const frames: AnimatedStickerFrame[] = [];

    while (pos < bytes.length && frames.length < 160) {
      const b = bytes[pos++];
      if (b === 0x3b) break; // Trailer
      if (b === 0x21) {
        const label = bytes[pos++];
        if (label === 0xf9 && pos + 6 <= bytes.length) {
          const blkSize = bytes[pos++];
          if (blkSize === 4) {
            const packed = bytes[pos];
            disposal = (packed >> 2) & 0x07;
            transFlag = (packed & 0x01) !== 0;
            const d10 = bytes[pos + 1] | (bytes[pos + 2] << 8);
            delayMs = Math.max(20, (d10 <= 1 ? 8 : d10) * 10);
            transIndex = bytes[pos + 3];
          }
          pos += blkSize;
          if (bytes[pos] === 0) pos += 1;
        } else {
          readSubBlocks();
        }
        continue;
      }
      if (b !== 0x2c || pos + 9 >= bytes.length) continue;

      const fx = bytes[pos] | (bytes[pos + 1] << 8);
      const fy = bytes[pos + 2] | (bytes[pos + 3] << 8);
      const fw = bytes[pos + 4] | (bytes[pos + 5] << 8);
      const fh = bytes[pos + 6] | (bytes[pos + 7] << 8);
      const packed = bytes[pos + 8];
      pos += 9;

      const lctFlag = (packed & 0x80) !== 0;
      const interlaced = (packed & 0x40) !== 0;
      const lctSize = lctFlag ? 1 << ((packed & 0x07) + 1) : 0;
      let ctStart = gctStart;
      if (lctFlag) {
        ctStart = pos;
        pos += lctSize * 3;
      }
      const minCodeSize = bytes[pos++];
      const compressed = readSubBlocks();
      if (ctStart < 0 || fw <= 0 || fh <= 0 || minCodeSize < 2 || minCodeSize > 8) continue;

      if (disposal === 3) {
        prevBackup = compCtx.getImageData(0, 0, lsdW, lsdH);
      }

      const indices = decodeLzw(minCodeSize, compressed, fw * fh);
      const imgData = patchCtx.createImageData(fw, fh);
      const px = imgData.data;

      const writeRow = (srcRow: number, dstRow: number) => {
        for (let x = 0; x < fw; x += 1) {
          const ci = indices[srcRow * fw + x];
          if (transFlag && ci === transIndex) continue;
          const base = ctStart + ci * 3;
          if (base + 2 >= bytes.length) continue;
          const off = (dstRow * fw + x) * 4;
          px[off] = bytes[base];
          px[off + 1] = bytes[base + 1];
          px[off + 2] = bytes[base + 2];
          px[off + 3] = 255;
        }
      };

      if (!interlaced) {
        for (let y = 0; y < fh; y += 1) writeRow(y, y);
      } else {
        const passStarts = [0, 4, 2, 1];
        const passSteps = [8, 8, 4, 2];
        let srcY = 0;
        for (let p = 0; p < 4; p += 1) {
          for (let y = passStarts[p]; y < fh && srcY < fh; y += passSteps[p]) {
            writeRow(srcY++, y);
          }
        }
      }

      patchCtx.clearRect(0, 0, fw, fh);
      patchCtx.putImageData(imgData, 0, 0);
      compCtx.drawImage(patchCanvas, 0, 0, fw, fh, fx, fy, fw, fh);

      const frameCanvas = document.createElement('canvas');
      frameCanvas.width = outW;
      frameCanvas.height = outH;
      const fCtx = frameCanvas.getContext('2d');
      if (fCtx) {
        fCtx.drawImage(compCanvas, 0, 0, outW, outH);
        totalMs += delayMs;
        frames.push({ canvas: frameCanvas, endMs: totalMs });
      }

      if (disposal === 2) {
        compCtx.clearRect(fx, fy, fw, fh);
      } else if (disposal === 3 && prevBackup) {
        compCtx.putImageData(prevBackup, 0, 0);
      }
      disposal = 0;
      transFlag = false;
      delayMs = 90;
      prevBackup = null;
    }

    return frames.length > 1 && totalMs > 0 ? { frames, totalMs } : null;
  } catch {
    return null;
  }
}

async function decodeAnimatedImageBuffer(
  buf: ArrayBuffer,
  headerMime = ''
): Promise<AnimatedStickerTimeline | null> {
  const bytes = new Uint8Array(buf);
  const mime = sniffImageMime(bytes, headerMime);
  const supportsDecoder =
    typeof window !== 'undefined' &&
    'ImageDecoder' in window &&
    (mime === 'image/gif' || mime === 'image/webp' || mime === 'image/apng' || mime === 'image/png');

  if (supportsDecoder) {
    type ImageDecoderTrack = { frameCount: number; animated?: boolean };
    type ImageDecoderInstance = {
      tracks: { ready: Promise<void>; selectedTrack?: ImageDecoderTrack | null };
      decode: (opts: { frameIndex: number }) => Promise<{
        image: CanvasImageSource & {
          displayWidth?: number;
          displayHeight?: number;
          codedWidth?: number;
          codedHeight?: number;
          duration?: number | null;
          close?: () => void;
        };
      }>;
      close: () => void;
    };
    const ImageDecoderCtor = (
      window as unknown as {
        ImageDecoder?: new (init: { data: BufferSource; type: string }) => ImageDecoderInstance;
      }
    ).ImageDecoder;

    if (ImageDecoderCtor) {
      let decoder: ImageDecoderInstance | null = null;
      try {
        decoder = new ImageDecoderCtor({ data: bytes, type: mime });
        await decoder.tracks.ready;
        const track = decoder.tracks.selectedTrack;
        const count = Math.min(track?.frameCount || 0, 180);
        if (count > 1) {
          const frames: AnimatedStickerFrame[] = [];
          let totalMs = 0;
          for (let i = 0; i < count; i += 1) {
            const res = await decoder.decode({ frameIndex: i });
            const vf = res.image;
            const srcW = vf.displayWidth || vf.codedWidth || 200;
            const srcH = vf.displayHeight || vf.codedHeight || 200;
            const scale = Math.min(1, 240 / Math.max(srcW, srcH));
            const outW = Math.max(1, Math.round(srcW * scale));
            const outH = Math.max(1, Math.round(srcH * scale));
            const c = document.createElement('canvas');
            c.width = outW;
            c.height = outH;
            const fCtx = c.getContext('2d');
            if (fCtx) {
              fCtx.drawImage(vf, 0, 0, outW, outH);
            }
            const durUs = typeof vf.duration === 'number' && vf.duration > 0 ? vf.duration : 80_000;
            const durMs = Math.max(20, Math.round(durUs / 1000));
            totalMs += durMs;
            frames.push({ canvas: c, endMs: totalMs });
            if (typeof vf.close === 'function') vf.close();
          }
          if (frames.length > 1 && totalMs > 0) {
            return { frames, totalMs };
          }
        }
      } catch {
        // Fall through to pure-TS GIF fallback if ImageDecoder fails
      } finally {
        try {
          decoder?.close();
        } catch {
          // Ignore
        }
      }
    }
  }

  if (mime === 'image/gif') {
    return decodeGifFramesFallback(bytes);
  }
  return null;
}

function loadHtmlImageSafe(
  src: string,
  objectUrlsToRevoke?: string[]
): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);

  const loadEl = (targetSrc: string, setCors: boolean): Promise<HTMLImageElement | null> =>
    new Promise((resolve) => {
      const img = new Image();
      if (setCors) {
        img.crossOrigin = 'anonymous';
      }
      let settled = false;
      const done = (val: HTMLImageElement | null) => {
        if (settled) return;
        settled = true;
        resolve(val);
      };
      const timer = window.setTimeout(() => done(null), 5000);
      img.onload = () => {
        window.clearTimeout(timer);
        done(img);
      };
      img.onerror = () => {
        window.clearTimeout(timer);
        done(null);
      };
      img.src = targetSrc;
    });

  const isLocal = src.startsWith('data:') || src.startsWith('blob:') || src.startsWith('/');
  if (isLocal) {
    return loadEl(src, false);
  }

  return (async () => {
    const direct = await loadEl(src, true);
    if (direct) return direct;

    // External sticker/GIF URLs can be cached without CORS headers from DOM <img> previews;
    // bypass cache via fetch -> blob URL so canvas stays untainted.
    try {
      const resp = await fetch(src, { mode: 'cors', cache: 'reload' });
      if (resp.ok) {
        const blob = await resp.blob();
        const objUrl = URL.createObjectURL(blob);
        if (objectUrlsToRevoke) objectUrlsToRevoke.push(objUrl);
        const fromBlob = await loadEl(objUrl, false);
        if (fromBlob) return fromBlob;
      }
    } catch {
      // Try cache-busted anonymous Image load as final attempt
    }

    const sep = src.includes('?') ? '&' : '?';
    return loadEl(`${src}${sep}_cb=${Date.now()}`, true);
  })();
}

async function loadStickerAssetSafe(
  src: string,
  objectUrlsToRevoke?: string[]
): Promise<{ img: HTMLImageElement | null; animated: AnimatedStickerTimeline | null }> {
  if (!src) return { img: null, animated: null };
  const isLocal = src.startsWith('data:') || src.startsWith('blob:') || src.startsWith('/');
  try {
    let resp: Response | null = null;
    try {
      resp = await fetch(src, isLocal ? undefined : { mode: 'cors' });
      if (!resp.ok && !isLocal) {
        resp = await fetch(src, { mode: 'cors', cache: 'reload' });
      }
    } catch {
      if (!isLocal) {
        try {
          resp = await fetch(src, { mode: 'cors', cache: 'reload' });
        } catch {
          resp = null;
        }
      }
    }
    if (resp && resp.ok) {
      const contentType = resp.headers.get('content-type') || '';
      const arr = await resp.arrayBuffer();
      const sniffed = sniffImageMime(new Uint8Array(arr), contentType);
      const blobUrl = URL.createObjectURL(new Blob([arr], { type: sniffed || contentType || 'image/png' }));
      if (objectUrlsToRevoke) objectUrlsToRevoke.push(blobUrl);
      const [animated, img] = await Promise.all([
        decodeAnimatedImageBuffer(arr, contentType),
        loadHtmlImageSafe(blobUrl, objectUrlsToRevoke),
      ]);
      if (img || animated) {
        return { img, animated };
      }
    }
  } catch {
    // Fallback to standard untainted HTMLImageElement load
  }
  const img = await loadHtmlImageSafe(src, objectUrlsToRevoke);
  return { img, animated: null };
}

function loadHtmlVideoSafe(src: string, muted = true): Promise<HTMLVideoElement | null> {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const tryLoad = (useCors: boolean) => {
      const vid = document.createElement('video');
      vid.muted = muted;
      vid.playsInline = true;
      vid.preload = 'auto';
      if (useCors && !src.startsWith('data:') && !src.startsWith('blob:') && !src.startsWith('/')) {
        vid.crossOrigin = 'anonymous';
      }
      let settled = false;
      const done = (val: HTMLVideoElement | null) => {
        if (settled) return;
        settled = true;
        resolve(val);
      };
      const timer = window.setTimeout(() => done(null), 6500);
      vid.onloadeddata = () => {
        window.clearTimeout(timer);
        done(vid);
      };
      vid.onerror = () => {
        window.clearTimeout(timer);
        if (useCors) {
          tryLoad(false);
        } else {
          done(null);
        }
      };
      vid.src = src;
    };
    tryLoad(!src.startsWith('data:') && !src.startsWith('blob:') && !src.startsWith('/'));
  });
}

function formatClockMMSS(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const mins = Math.floor(safe / 60);
  const rem = safe % 60;
  return `${mins}:${String(rem).padStart(2, '0')}`;
}

/**
 * Chromium's MediaRecorder writes WebM streams without a Duration element in Segment -> Info,
 * often with an unknown-size VINT (01 FF FF FF FF FF FF FF), causing Android / mobile galleries
 * to show 0:03 or 0:00. This EBML binary patcher handles both known and unknown Info sizes,
 * ensures TimecodeScale + Duration are present, and updates SeekPosition offsets when needed.
 */
async function patchWebmDuration(webmBlob: Blob, durationMs: number): Promise<Blob> {
  try {
    if (!webmBlob.type.includes('webm') || durationMs <= 0 || webmBlob.size < 32) {
      return webmBlob;
    }
    const headSliceLen = Math.min(webmBlob.size, 65536);
    const headBuf = await webmBlob.slice(0, headSliceLen).arrayBuffer();
    const bytes = new Uint8Array(headBuf);

    const readVint = (offset: number): { value: number; length: number; isUnknown: boolean } | null => {
      if (offset >= bytes.length) return null;
      const first = bytes[offset];
      if (first === 0) return null;
      let length = 1;
      let mask = 0x80;
      while (length <= 8 && (first & mask) === 0) {
        mask >>= 1;
        length += 1;
      }
      if (length > 8 || offset + length > bytes.length) return null;
      let value = first & ~mask;
      let allOnes = value === mask - 1;
      for (let i = 1; i < length; i += 1) {
        const b = bytes[offset + i];
        if (b !== 0xff) allOnes = false;
        value = value * 256 + b;
      }
      return { value, length, isUnknown: allOnes };
    };

    const writeVint = (value: number, length: number): Uint8Array => {
      const out = new Uint8Array(length);
      let rem = Math.max(0, Math.floor(value));
      for (let i = length - 1; i >= 0; i -= 1) {
        out[i] = rem & 0xff;
        rem = Math.floor(rem / 256);
      }
      out[0] |= 1 << (8 - length);
      return out;
    };

    const pickVintWidth = (value: number, minWidth = 1): number => {
      for (let w = Math.max(1, minWidth); w <= 8; w += 1) {
        if (value <= Math.pow(2, 7 * w) - 2) return w;
      }
      return 8;
    };

    const findSeq = (seq: number[], start: number, end: number): number => {
      outer: for (let i = start; i <= end - seq.length; i += 1) {
        for (let j = 0; j < seq.length; j += 1) {
          if (bytes[i + j] !== seq[j]) continue outer;
        }
        return i;
      }
      return -1;
    };

    // Find Info element (ID: 0x15 0x49 0xA9 0x66)
    const infoIdx = findSeq([0x15, 0x49, 0xa9, 0x66], 0, bytes.length);
    if (infoIdx < 0) return webmBlob;
    const infoSizeVint = readVint(infoIdx + 4);
    if (!infoSizeVint) return webmBlob;

    const infoPayloadStart = infoIdx + 4 + infoSizeVint.length;
    let infoPayloadEnd = bytes.length;
    if (!infoSizeVint.isUnknown) {
      infoPayloadEnd = Math.min(bytes.length, infoPayloadStart + infoSizeVint.value);
    } else {
      // Locate the first Segment-level sibling following Info
      const segmentChildren = [
        [0x16, 0x54, 0xae, 0x6b], // Tracks
        [0x1c, 0x53, 0xbb, 0x6b], // Cues
        [0x12, 0x54, 0xc3, 0x67], // Tags
        [0x19, 0x41, 0xa4, 0x69], // Attachments
        [0x1f, 0x43, 0xb6, 0x75], // Cluster
      ];
      for (const childId of segmentChildren) {
        const cIdx = findSeq(childId, infoPayloadStart, bytes.length);
        if (cIdx >= infoPayloadStart && cIdx < infoPayloadEnd) {
          infoPayloadEnd = cIdx;
        }
      }
    }

    // Check TimecodeScale (0x2A 0xD7 0xB1) inside Info, default 1,000,000 ns (1ms)
    let timecodeScale = 1_000_000;
    const tsIdx = findSeq([0x2a, 0xd7, 0xb1], infoPayloadStart, infoPayloadEnd);
    const hasTimecodeScale = tsIdx >= 0;
    if (hasTimecodeScale) {
      const tsSize = readVint(tsIdx + 3);
      if (tsSize && tsSize.value > 0 && tsSize.value <= 8 && tsIdx + 3 + tsSize.length + tsSize.value <= infoPayloadEnd) {
        let val = 0;
        for (let i = 0; i < tsSize.value; i += 1) {
          val = val * 256 + bytes[tsIdx + 3 + tsSize.length + i];
        }
        if (val > 0) timecodeScale = val;
      }
    }

    const durationInTicks = (durationMs * 1_000_000) / timecodeScale;

    // Check if Duration element (0x44 0x89) already exists inside Info
    const durIdx = findSeq([0x44, 0x89], infoPayloadStart, infoPayloadEnd);
    if (durIdx >= 0) {
      const durSize = readVint(durIdx + 2);
      if (durSize && (durSize.value === 4 || durSize.value === 8)) {
        const valPos = durIdx + 2 + durSize.length;
        if (valPos + durSize.value <= bytes.length) {
          const patched = new Uint8Array(bytes);
          const view = new DataView(patched.buffer);
          if (durSize.value === 8) view.setFloat64(valPos, durationInTicks, false);
          else view.setFloat32(valPos, durationInTicks, false);
          return new Blob([patched, webmBlob.slice(headSliceLen)], { type: webmBlob.type });
        }
      }
    }

    // Build Duration element (0x44 0x89 | size 8 (0x88) | float64 BE)
    // and ensure TimecodeScale (0x2A 0xD7 0xB1 | size 3 (0x83) | 1,000,000) if missing
    const insertedLen = hasTimecodeScale ? 11 : 18;
    const inserted = new Uint8Array(insertedLen);
    inserted[0] = 0x44;
    inserted[1] = 0x89;
    inserted[2] = 0x88;
    new DataView(inserted.buffer).setFloat64(3, durationInTicks, false);
    if (!hasTimecodeScale) {
      inserted[11] = 0x2a;
      inserted[12] = 0xd7;
      inserted[13] = 0xb1;
      inserted[14] = 0x83;
      inserted[15] = 0x0f;
      inserted[16] = 0x42;
      inserted[17] = 0x40;
    }

    const actualInfoPayloadSize = infoSizeVint.isUnknown
      ? infoPayloadEnd - infoPayloadStart
      : infoSizeVint.value;
    const nextInfoSize = actualInfoPayloadSize + inserted.length;
    const nextSizeWidth = infoSizeVint.isUnknown
      ? infoSizeVint.length
      : pickVintWidth(nextInfoSize, infoSizeVint.length);
    const nextSizeVint = infoSizeVint.isUnknown
      ? bytes.slice(infoIdx + 4, infoPayloadStart)
      : writeVint(nextInfoSize, nextSizeWidth);

    const beforeInfoSize = bytes.slice(0, infoIdx + 4);
    const infoBody = bytes.slice(infoPayloadStart, headSliceLen);
    const deltaBytes = inserted.length + (nextSizeWidth - infoSizeVint.length);

    // Update Segment size if finite & update preceding SeekHead positions if present
    const segIdx = findSeq([0x18, 0x53, 0x80, 0x67], 0, infoIdx);
    if (segIdx >= 0) {
      const segSizeVint = readVint(segIdx + 4);
      if (segSizeVint) {
        const segPayloadStart = segIdx + 4 + segSizeVint.length;
        const infoRelPos = infoPayloadStart - segPayloadStart;
        // Shift SeekPosition (0x53 0xAC) inside SeekHead if before Info
        const seekHeadIdx = findSeq([0x11, 0x4d, 0x9b, 0x74], segPayloadStart, infoIdx);
        if (seekHeadIdx >= 0) {
          let spSearch = seekHeadIdx + 4;
          while (spSearch < infoIdx - 4) {
            const spIdx = findSeq([0x53, 0xac], spSearch, infoIdx);
            if (spIdx < 0) break;
            const spSize = readVint(spIdx + 2);
            if (spSize && spSize.value >= 1 && spSize.value <= 8 && spIdx + 2 + spSize.length + spSize.value <= infoIdx) {
              let origOffset = 0;
              for (let i = 0; i < spSize.value; i += 1) {
                origOffset = origOffset * 256 + beforeInfoSize[spIdx + 2 + spSize.length + i];
              }
              if (origOffset >= infoRelPos) {
                let shifted = origOffset + deltaBytes;
                const maxVal = Math.pow(2, 8 * spSize.value) - 1;
                if (shifted <= maxVal) {
                  for (let i = spSize.value - 1; i >= 0; i -= 1) {
                    beforeInfoSize[spIdx + 2 + spSize.length + i] = shifted & 0xff;
                    shifted = Math.floor(shifted / 256);
                  }
                }
              }
            }
            spSearch = spIdx + 2;
          }
        }
        if (!segSizeVint.isUnknown) {
          const segNext = segSizeVint.value + deltaBytes;
          const maxSeg = Math.pow(2, 7 * segSizeVint.length) - 2;
          if (segNext <= maxSeg) {
            const segVint = writeVint(segNext, segSizeVint.length);
            beforeInfoSize.set(segVint, segIdx + 4);
          }
        }
      }
    }

    const patchedHead = new ArrayBuffer(
      beforeInfoSize.byteLength + nextSizeVint.byteLength + inserted.byteLength + infoBody.byteLength
    );
    const outView = new Uint8Array(patchedHead);
    let cursor = 0;
    outView.set(beforeInfoSize, cursor);
    cursor += beforeInfoSize.byteLength;
    outView.set(nextSizeVint, cursor);
    cursor += nextSizeVint.byteLength;
    outView.set(inserted, cursor);
    cursor += inserted.byteLength;
    outView.set(infoBody, cursor);

    return new Blob([patchedHead, webmBlob.slice(headSliceLen)], {
      type: webmBlob.type,
    });
  } catch {
    return webmBlob;
  }
}

/**
 * Fragmented MP4 outputs from browser MediaRecorder write 0 (or single-chunk duration) in
 * moov -> mvhd / tkhd / mdhd / mvex->mehd. This ISOBMFF patcher writes the exact timeline
 * duration across mvhd, every trak's tkhd & mdhd, and mvex->mehd so Android Gallery displays
 * the true total video length.
 */
async function patchMp4Duration(mp4Blob: Blob, durationMs: number): Promise<Blob> {
  try {
    if (!mp4Blob.type.includes('mp4') || durationMs <= 0 || mp4Blob.size < 32) {
      return mp4Blob;
    }

    const readFourCC = (u8: Uint8Array, offset: number): string =>
      String.fromCharCode(u8[offset], u8[offset + 1], u8[offset + 2], u8[offset + 3]);

    const readU32 = (dv: DataView, offset: number): number => dv.getUint32(offset, false);
    const writeU64 = (dv: DataView, offset: number, val: number) => {
      const safe = Math.max(0, Math.round(val));
      const hi = Math.floor(safe / 4294967296);
      const lo = safe >>> 0;
      dv.setUint32(offset, hi, false);
      dv.setUint32(offset + 4, lo, false);
    };

    // Scan top-level ISOBMFF boxes for `moov`
    let pos = 0;
    let moovOffset = -1;
    let moovSize = 0;
    let firstMoofUsesBaseDataOffset = false;
    while (pos + 8 <= mp4Blob.size) {
      const hdrBuf = await mp4Blob.slice(pos, Math.min(mp4Blob.size, pos + 16)).arrayBuffer();
      const hdrDv = new DataView(hdrBuf);
      const hdrU8 = new Uint8Array(hdrBuf);
      const size32 = readU32(hdrDv, 0);
      const type = readFourCC(hdrU8, 4);
      let boxSize = size32;
      if (size32 === 1 && hdrBuf.byteLength >= 16) {
        boxSize = readU32(hdrDv, 8) * 4294967296 + readU32(hdrDv, 12);
      } else if (size32 === 0) {
        boxSize = mp4Blob.size - pos;
      }
      if (boxSize < 8 || pos + boxSize > mp4Blob.size + 4) break;
      if (type === 'moov') {
        moovOffset = pos;
        moovSize = boxSize;
        break;
      }
      if (type === 'moof') {
        // Quick scan of moof header just in case moov comes after moof
        firstMoofUsesBaseDataOffset = true;
      }
      pos += boxSize;
    }

    if (moovOffset < 0 || moovSize < 16 || moovSize > 4 * 1024 * 1024) {
      return mp4Blob;
    }

    const moovBuf = await mp4Blob.slice(moovOffset, moovOffset + moovSize).arrayBuffer();
    const moovBytes = new Uint8Array(moovBuf);
    const dv = new DataView(moovBytes.buffer);

    const parseChildren = (start: number, end: number): Array<{ type: string; offset: number; size: number; headerSize: number }> => {
      const list: Array<{ type: string; offset: number; size: number; headerSize: number }> = [];
      let p = start;
      while (p + 8 <= end) {
        const s32 = dv.getUint32(p, false);
        const tp = readFourCC(moovBytes, p + 4);
        let hSize = 8;
        let bSize = s32;
        if (s32 === 1 && p + 16 <= end) {
          bSize = dv.getUint32(p + 8, false) * 4294967296 + dv.getUint32(p + 12, false);
          hSize = 16;
        }
        if (bSize < hSize || p + bSize > end) break;
        list.push({ type: tp, offset: p, size: bSize, headerSize: hSize });
        p += bSize;
      }
      return list;
    };

    const moovHdr = dv.getUint32(0, false) === 1 ? 16 : 8;
    const topBoxes = parseChildren(moovHdr, moovBytes.length);

    let mvhdTimescale = 1000;
    const mvhdBox = topBoxes.find((b) => b.type === 'mvhd');
    if (mvhdBox) {
      const pay = mvhdBox.offset + mvhdBox.headerSize;
      const ver = moovBytes[pay];
      if (ver === 0 && pay + 20 <= mvhdBox.offset + mvhdBox.size) {
        const ts = dv.getUint32(pay + 12, false) || 1000;
        mvhdTimescale = ts;
        if (dv.getUint32(pay + 12, false) === 0) dv.setUint32(pay + 12, ts, false);
        const scaled = Math.min(0xffffffff, Math.round((durationMs * ts) / 1000));
        dv.setUint32(pay + 16, scaled, false);
      } else if (ver === 1 && pay + 32 <= mvhdBox.offset + mvhdBox.size) {
        const ts = dv.getUint32(pay + 20, false) || 1000;
        mvhdTimescale = ts;
        if (dv.getUint32(pay + 20, false) === 0) dv.setUint32(pay + 20, ts, false);
        writeU64(dv, pay + 24, Math.round((durationMs * ts) / 1000));
      }
    }

    let hasNonEmptyStco = false;
    topBoxes
      .filter((b) => b.type === 'trak')
      .forEach((trak) => {
        const trakEnd = trak.offset + trak.size;
        const trakChildren = parseChildren(trak.offset + trak.headerSize, trakEnd);

        const tkhd = trakChildren.find((c) => c.type === 'tkhd');
        if (tkhd) {
          const pay = tkhd.offset + tkhd.headerSize;
          const ver = moovBytes[pay];
          const durVal = Math.round((durationMs * mvhdTimescale) / 1000);
          if (ver === 0 && pay + 24 <= tkhd.offset + tkhd.size) {
            dv.setUint32(pay + 20, Math.min(0xffffffff, durVal), false);
          } else if (ver === 1 && pay + 36 <= tkhd.offset + tkhd.size) {
            writeU64(dv, pay + 28, durVal);
          }
        }

        const mdia = trakChildren.find((c) => c.type === 'mdia');
        if (mdia) {
          const mdiaChildren = parseChildren(mdia.offset + mdia.headerSize, mdia.offset + mdia.size);
          const mdhd = mdiaChildren.find((c) => c.type === 'mdhd');
          if (mdhd) {
            const pay = mdhd.offset + mdhd.headerSize;
            const ver = moovBytes[pay];
            if (ver === 0 && pay + 20 <= mdhd.offset + mdhd.size) {
              const ts = dv.getUint32(pay + 12, false) || 1000;
              const scaled = Math.min(0xffffffff, Math.round((durationMs * ts) / 1000));
              dv.setUint32(pay + 16, scaled, false);
            } else if (ver === 1 && pay + 32 <= mdhd.offset + mdhd.size) {
              const ts = dv.getUint32(pay + 20, false) || 1000;
              writeU64(dv, pay + 24, Math.round((durationMs * ts) / 1000));
            }
          }

          const minf = mdiaChildren.find((c) => c.type === 'minf');
          if (minf) {
            const minfChildren = parseChildren(minf.offset + minf.headerSize, minf.offset + minf.size);
            const stbl = minfChildren.find((c) => c.type === 'stbl');
            if (stbl) {
              const stblChildren = parseChildren(stbl.offset + stbl.headerSize, stbl.offset + stbl.size);
              const stco = stblChildren.find((c) => c.type === 'stco' || c.type === 'co64');
              if (stco) {
                const count = dv.getUint32(stco.offset + stco.headerSize + 4, false);
                if (count > 0) hasNonEmptyStco = true;
              }
            }
          }
        }
      });

    let finalMoovBytes: Uint8Array = moovBytes;
    const mvex = topBoxes.find((b) => b.type === 'mvex');
    if (mvex) {
      const mvexChildren = parseChildren(mvex.offset + mvex.headerSize, mvex.offset + mvex.size);
      const mehd = mvexChildren.find((c) => c.type === 'mehd');
      const fragDur = Math.round((durationMs * mvhdTimescale) / 1000);
      if (mehd) {
        const pay = mehd.offset + mehd.headerSize;
        const ver = moovBytes[pay];
        if (ver === 0 && pay + 8 <= mehd.offset + mehd.size) {
          dv.setUint32(pay + 4, Math.min(0xffffffff, fragDur), false);
        } else if (ver === 1 && pay + 12 <= mehd.offset + mehd.size) {
          writeU64(dv, pay + 4, fragDur);
        }
      } else if (!hasNonEmptyStco && !firstMoofUsesBaseDataOffset && moovHdr === 8 && mvex.headerSize === 8) {
        // Inject 16-byte mehd box at start of mvex (safe when fMP4 uses moof-relative offsets & empty stco)
        const insertAt = mvex.offset + mvex.headerSize;
        const mehdBox = new Uint8Array(16);
        const mdv = new DataView(mehdBox.buffer);
        mdv.setUint32(0, 16, false);
        mehdBox[4] = 0x6d; // 'm'
        mehdBox[5] = 0x65; // 'e'
        mehdBox[6] = 0x68; // 'h'
        mehdBox[7] = 0x64; // 'd'
        mdv.setUint32(8, 0, false); // version 0, flags 0
        mdv.setUint32(12, Math.min(0xffffffff, fragDur), false);

        const grown = new Uint8Array(moovBytes.length + 16);
        grown.set(moovBytes.subarray(0, insertAt), 0);
        grown.set(mehdBox, insertAt);
        grown.set(moovBytes.subarray(insertAt), insertAt + 16);
        const gdv = new DataView(grown.buffer);
        gdv.setUint32(0, moovBytes.length + 16, false);
        gdv.setUint32(mvex.offset, mvex.size + 16, false);
        finalMoovBytes = grown;
      }
    }

    const moovOutBuf = finalMoovBytes.slice().buffer;
    return new Blob(
      [mp4Blob.slice(0, moovOffset), moovOutBuf, mp4Blob.slice(moovOffset + moovSize)],
      { type: mp4Blob.type }
    );
  } catch {
    return mp4Blob;
  }
}

function getClipAtTimelineSec(
  clips: MediaClip[],
  sec: number
): { clip: MediaClip; relSec: number } {
  let acc = 0;
  for (let i = 0; i < clips.length; i += 1) {
    const clip = clips[i];
    const dur = Math.max(0.5, clip.trimEnd - clip.trimStart);
    if (sec <= acc + dur || i === clips.length - 1) {
      return {
        clip,
        relSec: Math.max(0, Math.min(dur, sec - acc)),
      };
    }
    acc += dur;
  }
  return { clip: clips[0], relSec: 0 };
}

function getSourceDimensions(source: CanvasImageSource): { sw: number; sh: number } {
  if (typeof HTMLVideoElement !== 'undefined' && source instanceof HTMLVideoElement) {
    return { sw: source.videoWidth || 720, sh: source.videoHeight || 1280 };
  }
  if (typeof HTMLImageElement !== 'undefined' && source instanceof HTMLImageElement) {
    return { sw: source.naturalWidth || 720, sh: source.naturalHeight || 1280 };
  }
  if (typeof HTMLCanvasElement !== 'undefined' && source instanceof HTMLCanvasElement) {
    return { sw: source.width || 240, sh: source.height || 240 };
  }
  return { sw: 720, sh: 720 };
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  source: CanvasImageSource,
  boxW: number,
  boxH: number
) {
  const { sw, sh } = getSourceDimensions(source);
  if (!sw || !sh) return;
  const scale = Math.max(boxW / sw, boxH / sh);
  const dw = sw * scale;
  const dh = sh * scale;
  ctx.drawImage(source, -dw / 2, -dh / 2, dw, dh);
}

function drawContainImage(
  ctx: CanvasRenderingContext2D,
  source: CanvasImageSource,
  boxW: number,
  boxH: number
) {
  const { sw, sh } = getSourceDimensions(source);
  if (!sw || !sh) return;
  const scale = Math.min(boxW / sw, boxH / sh);
  const dw = sw * scale;
  const dh = sh * scale;
  ctx.drawImage(source, -dw / 2, -dh / 2, dw, dh);
}

export function drawSocialIndiaWatermark(
  ctx: CanvasRenderingContext2D,
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number
) {
  ctx.save();
  const minDim = Math.min(boxW, boxH);
  const fontSize = Math.max(13, Math.round(minDim * 0.032));
  const padX = Math.round(fontSize * 0.65);
  const badgeH = Math.round(fontSize * 1.95);
  const emblemSize = Math.round(badgeH * 0.72);
  const gap = Math.round(fontSize * 0.45);
  const margin = Math.max(14, Math.round(minDim * 0.032));

  ctx.font = `700 ${fontSize}px "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif`;
  const label = 'Social India';
  const textW = Math.ceil(ctx.measureText(label).width);
  const badgeW = padX + emblemSize + gap + textW + padX;
  const bx = boxX + boxW - margin - badgeW;
  const by = boxY + boxH - margin - badgeH;
  const radius = Math.round(badgeH / 2);

  // Subtle dark frosted capsule behind watermark for readability over any scene
  ctx.shadowColor = 'rgba(0, 0, 0, 0.42)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 2;
  ctx.fillStyle = 'rgba(10, 13, 22, 0.48)';
  ctx.beginPath();
  ctx.roundRect(bx, by, badgeW, badgeH, radius);
  ctx.fill();

  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
  ctx.lineWidth = Math.max(1, fontSize * 0.075);
  ctx.beginPath();
  ctx.roundRect(bx, by, badgeW, badgeH, radius);
  ctx.stroke();

  // Royal Blue "S" brand emblem
  const ex = bx + padX;
  const ey = by + (badgeH - emblemSize) / 2;
  const eRad = Math.round(emblemSize * 0.34);
  const grad = ctx.createLinearGradient(ex, ey, ex + emblemSize, ey + emblemSize);
  grad.addColorStop(0, '#2563EB');
  grad.addColorStop(1, '#4F46E5');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(ex, ey, emblemSize, emblemSize, eRad);
  ctx.fill();

  // Top gloss sheen inside emblem
  ctx.fillStyle = 'rgba(255, 255, 255, 0.26)';
  ctx.beginPath();
  ctx.roundRect(ex + 1.5, ey + 1.5, emblemSize - 3, emblemSize * 0.44, eRad * 0.7);
  ctx.fill();

  // Crisp white "S" glyph inside emblem
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 ${Math.round(emblemSize * 0.64)}px "Plus Jakarta Sans", -apple-system, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('S', ex + emblemSize / 2, ey + emblemSize / 2 + 0.5);

  // "Social India" brand label with subtle drop shadow
  ctx.shadowColor = 'rgba(0, 0, 0, 0.72)';
  ctx.shadowBlur = 5;
  ctx.shadowOffsetY = 1;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
  ctx.font = `700 ${fontSize}px "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, ex + emblemSize + gap, by + badgeH / 2 + 0.5);

  ctx.restore();
}

function wrapCanvasTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const safeMax = Math.max(24, maxWidth);
  const paragraphs = text.split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    const words = para.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push('');
      continue;
    }
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= safeMax) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        // Break oversized single word across lines
        if (ctx.measureText(word).width > safeMax) {
          let chunk = '';
          for (const ch of word) {
            if (ctx.measureText(chunk + ch).width > safeMax && chunk) {
              lines.push(chunk);
              chunk = ch;
            } else {
              chunk += ch;
            }
          }
          current = chunk;
        } else {
          current = word;
        }
      }
    }
    if (current) lines.push(current);
  }
  return lines.length > 0 ? lines : [text];
}

function getSticker3dShadow(effect3d?: string, stageScale = 1): { color: string; blur: number; ox: number; oy: number } {
  switch (effect3d) {
    case 'neon':
      return { color: 'rgba(236, 72, 153, 0.8)', blur: 10 * stageScale, ox: 0, oy: 5 * stageScale };
    case 'gold':
      return { color: 'rgba(245, 158, 11, 0.8)', blur: 10 * stageScale, ox: 0, oy: 5 * stageScale };
    case 'holo':
      return { color: 'rgba(34, 211, 238, 0.8)', blur: 10 * stageScale, ox: 0, oy: 5 * stageScale };
    case 'pop':
      return { color: 'rgba(139, 92, 246, 0.72)', blur: 8 * stageScale, ox: 0, oy: 6 * stageScale };
    case 'retro':
      return { color: 'rgba(168, 85, 247, 0.78)', blur: 0, ox: 3 * stageScale, oy: 5 * stageScale };
    default:
      return { color: 'rgba(0, 0, 0, 0.55)', blur: 8 * stageScale, ox: 0, oy: 6 * stageScale };
  }
}

function resolveCanvasFlowerKind(
  frame: NonNullable<EditorState['frameSegments']>[number]['frame']
): 'rose' | 'marigold' | 'sakura' {
  const key = `${frame.id} ${frame.name} ${(frame.emojis || []).join('')}`.toLowerCase();
  if (key.includes('marigold') || key.includes('genda') || key.includes('sunburst') || key.includes('🌼') || key.includes('🌻')) {
    return 'marigold';
  }
  if (key.includes('sakura') || key.includes('cherry') || key.includes('lotus') || key.includes('🌸') || key.includes('🪷')) {
    return 'sakura';
  }
  return 'rose';
}

function drawCanvasBotanicalPetal(
  ctx: CanvasRenderingContext2D,
  kind: 'rose' | 'marigold' | 'sakura',
  primaryColor: string,
  secondaryColor: string,
  accentColor: string,
  radius: number,
  variant: number
) {
  const c1 = variant % 2 === 0 ? primaryColor : secondaryColor;
  const c2 = variant % 2 === 0 ? secondaryColor : accentColor;

  if (kind === 'marigold') {
    ctx.fillStyle = c1;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.92, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = c2;
    ctx.beginPath();
    const spikes = 10;
    for (let i = 0; i < spikes * 2; i += 1) {
      const a = (i / (spikes * 2)) * Math.PI * 2;
      const r = i % 2 === 0 ? radius * 1.05 : radius * 0.65;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(154, 52, 18, 0.78)';
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.36, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(254, 240, 138, 0.85)';
    ctx.beginPath();
    ctx.arc(-radius * 0.08, -radius * 0.08, radius * 0.16, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (kind === 'sakura') {
    ctx.fillStyle = variant % 2 === 0 ? '#F9A8D4' : primaryColor;
    ctx.beginPath();
    ctx.moveTo(0, radius * 0.95);
    ctx.bezierCurveTo(-radius * 0.7, radius * 0.45, -radius * 0.9, -radius * 0.3, -radius * 0.52, -radius * 0.78);
    ctx.quadraticCurveTo(-radius * 0.18, -radius * 0.95, 0, -radius * 0.56);
    ctx.quadraticCurveTo(radius * 0.18, -radius * 0.95, radius * 0.52, -radius * 0.78);
    ctx.bezierCurveTo(radius * 0.9, -radius * 0.3, radius * 0.7, radius * 0.45, 0, radius * 0.95);
    ctx.closePath();
    ctx.fill();
    return;
  }

  // Rose velvet petal
  ctx.fillStyle = c1;
  ctx.beginPath();
  ctx.moveTo(0, radius * 0.95);
  ctx.bezierCurveTo(-radius * 0.75, radius * 0.55, -radius * 0.95, -radius * 0.25, -radius * 0.55, -radius * 0.75);
  ctx.bezierCurveTo(-radius * 0.15, -radius * 1.08, radius * 0.55, -radius * 0.95, radius * 0.75, -radius * 0.38);
  ctx.bezierCurveTo(radius * 0.92, radius * 0.2, radius * 0.55, radius * 0.65, 0, radius * 0.95);
  ctx.closePath();
  ctx.fill();

  ctx.save();
  ctx.globalAlpha *= 0.36;
  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.ellipse(radius * 0.08, -radius * 0.08, radius * 0.32, radius * 0.52, 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCanvasLightningArc(
  ctx: CanvasRenderingContext2D,
  pts: Array<[number, number]>,
  glowColor: string,
  stageScale: number,
  alpha: number
) {
  if (pts.length < 2 || alpha <= 0.03) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Outer electric aura
  ctx.globalAlpha = Math.min(1, alpha * 0.62);
  ctx.strokeStyle = glowColor;
  ctx.shadowColor = glowColor;
  ctx.shadowBlur = 14 * stageScale;
  ctx.lineWidth = 5.5 * stageScale;
  ctx.beginPath();
  pts.forEach(([px, py], i) => {
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.stroke();

  // Inner bright core
  ctx.globalAlpha = Math.min(1, alpha);
  ctx.strokeStyle = '#FFFFFF';
  ctx.shadowBlur = 4 * stageScale;
  ctx.lineWidth = 2.0 * stageScale;
  ctx.beginPath();
  pts.forEach(([px, py], i) => {
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.stroke();
  ctx.restore();
}

function drawAnimatedFrameOnCanvas(
  ctx: CanvasRenderingContext2D,
  frame: NonNullable<EditorState['frameSegments']>[number]['frame'],
  tSec: number,
  vpX: number,
  vpY: number,
  vpW: number,
  vpH: number
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(vpX, vpY, vpW, vpH);
  ctx.clip();

  const stageScale = vpW / 310;
  const borderPx = Math.max(4, (frame.thickness + 1) * stageScale);
  const speedMult = frame.speed === 'fast' ? 1.55 : frame.speed === 'slow' ? 0.72 : 1.05;

  // 1. Smoke & Mystical Fog (drawn before outer trim so rim stays crisp)
  if (frame.styleType === 'smoke') {
    const plumes = [
      { bx: 0.26, by: 0.93, rx: 0.52, ry: 0.34, phase: 0.0, col1: frame.primaryColor, col2: frame.secondaryColor, a: 0.56 },
      { bx: 0.74, by: 0.95, rx: 0.5, ry: 0.32, phase: 1.4, col1: frame.accentColor, col2: frame.primaryColor, a: 0.52 },
      { bx: 0.48, by: 0.88, rx: 0.46, ry: 0.28, phase: 2.6, col1: frame.secondaryColor, col2: frame.primaryColor, a: 0.42 },
      { bx: 0.06, by: 0.45, rx: 0.24, ry: 0.34, phase: 0.7, col1: frame.primaryColor, col2: frame.secondaryColor, a: 0.38 },
      { bx: 0.94, by: 0.38, rx: 0.24, ry: 0.34, phase: 2.1, col1: frame.accentColor, col2: frame.primaryColor, a: 0.36 },
      { bx: 0.5, by: 0.04, rx: 0.55, ry: 0.16, phase: 1.1, col1: frame.primaryColor, col2: frame.secondaryColor, a: 0.28 },
    ];
    plumes.forEach((pl, i) => {
      const cycle = ((tSec * speedMult * 0.28 + pl.phase) % 1 + 1) % 1;
      const liftY = (i < 3 ? -cycle * 0.14 : Math.sin(tSec * speedMult * 1.4 + pl.phase) * 0.04) * vpH;
      const driftX = Math.sin(tSec * speedMult * 1.1 + pl.phase) * (vpW * 0.045);
      const cx = vpX + vpW * pl.bx + driftX;
      const cy = vpY + vpH * pl.by + liftY;
      const rad = Math.max(vpW * pl.rx, vpH * pl.ry);
      const fade = i < 3 ? Math.sin(cycle * Math.PI) * 0.65 + 0.35 : 0.75 + 0.25 * Math.sin(tSec * 1.6 + pl.phase);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1, (vpH * pl.ry) / Math.max(1, vpW * pl.rx));
      const grad = ctx.createRadialGradient(0, 0, rad * 0.04, 0, 0, vpW * pl.rx);
      grad.addColorStop(0, pl.col1);
      grad.addColorStop(0.45, pl.col2);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = Math.max(0.08, Math.min(0.75, pl.a * fade));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, vpW * pl.rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  // Festival gold shimmer glow
  if (frame.styleType === 'festival') {
    const shimmer = 0.7 + 0.3 * Math.sin(tSec * 3.2);
    ctx.shadowColor = `rgba(251, 191, 36, ${shimmer.toFixed(2)})`;
    ctx.shadowBlur = 14 * stageScale;
  } else {
    ctx.shadowColor = frame.primaryColor;
    ctx.shadowBlur = 10 * stageScale;
  }

  // Outer Border matching FrameOverlayLayer styles
  if (frame.borderStyle === 'gradient') {
    const grad = ctx.createLinearGradient(vpX, vpY, vpX + vpW, vpY + vpH);
    grad.addColorStop(0, frame.primaryColor);
    grad.addColorStop(0.5, frame.accentColor);
    grad.addColorStop(1, frame.secondaryColor);
    ctx.strokeStyle = grad;
    ctx.lineWidth = borderPx;
    ctx.strokeRect(vpX + borderPx / 2, vpY + borderPx / 2, vpW - borderPx, vpH - borderPx);
  } else if (frame.borderStyle === 'double') {
    ctx.strokeStyle = frame.primaryColor;
    ctx.lineWidth = Math.max(2, borderPx * 0.45);
    ctx.strokeRect(vpX + borderPx * 0.25, vpY + borderPx * 0.25, vpW - borderPx * 0.5, vpH - borderPx * 0.5);
    ctx.strokeRect(vpX + borderPx * 1.1, vpY + borderPx * 1.1, vpW - borderPx * 2.2, vpH - borderPx * 2.2);
  } else if (frame.borderStyle === 'dashed') {
    ctx.strokeStyle = frame.primaryColor;
    ctx.lineWidth = borderPx;
    ctx.setLineDash([14 * stageScale, 10 * stageScale]);
    ctx.strokeRect(vpX + borderPx / 2, vpY + borderPx / 2, vpW - borderPx, vpH - borderPx);
    ctx.setLineDash([]);
  } else if (frame.borderStyle === 'marquee') {
    ctx.strokeStyle = frame.primaryColor;
    ctx.lineWidth = Math.max(2, borderPx * 0.55);
    ctx.strokeRect(vpX + borderPx * 0.35, vpY + borderPx * 0.35, vpW - borderPx * 0.7, vpH - borderPx * 0.7);
    const perimeterBulbs = 28;
    const padB = Math.max(4, borderPx * 0.45);
    for (let bi = 0; bi < perimeterBulbs; bi += 1) {
      const side = Math.floor((bi / perimeterBulbs) * 4);
      const localF = ((bi / perimeterBulbs) * 4) % 1;
      const bx = side === 0 ? vpX + padB + localF * (vpW - padB * 2) : side === 1 ? vpX + vpW - padB : side === 2 ? vpX + vpW - padB - localF * (vpW - padB * 2) : vpX + padB;
      const by = side === 0 ? vpY + padB : side === 1 ? vpY + padB + localF * (vpH - padB * 2) : side === 2 ? vpY + vpH - padB : vpY + vpH - padB - localF * (vpH - padB * 2);
      const lit = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(tSec * 8.5 * speedMult - bi * 0.9));
      ctx.save();
      ctx.globalAlpha = lit;
      ctx.fillStyle = bi % 2 === 0 ? frame.accentColor : frame.secondaryColor;
      ctx.beginPath();
      ctx.arc(bx, by, (2.6 + lit * 1.2) * stageScale, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (frame.borderStyle === 'ornate') {
    ctx.strokeStyle = frame.primaryColor;
    ctx.lineWidth = borderPx;
    ctx.strokeRect(vpX + borderPx / 2, vpY + borderPx / 2, vpW - borderPx, vpH - borderPx);
    ctx.strokeStyle = frame.secondaryColor;
    ctx.lineWidth = Math.max(2, 3 * stageScale);
    ctx.strokeRect(vpX + borderPx + 2 * stageScale, vpY + borderPx + 2 * stageScale, vpW - (borderPx + 2 * stageScale) * 2, vpH - (borderPx + 2 * stageScale) * 2);
  } else {
    ctx.strokeStyle = frame.primaryColor;
    ctx.lineWidth = borderPx;
    ctx.strokeRect(vpX + borderPx / 2, vpY + borderPx / 2, vpW - borderPx, vpH - borderPx);
  }

  // Inner Hairline Ring
  ctx.shadowBlur = 0;
  ctx.globalAlpha = 0.55;
  ctx.strokeStyle = frame.accentColor;
  ctx.lineWidth = Math.max(1.2, 1.4 * stageScale);
  const insetRing = 5 * stageScale;
  ctx.strokeRect(vpX + insetRing, vpY + insetRing, vpW - insetRing * 2, vpH - insetRing * 2);
  ctx.globalAlpha = 1;

  // 2. Lightning & Thunder
  if (frame.styleType === 'lightning') {
    const burstA = Math.pow(Math.max(0, Math.sin(tSec * 5.2 * speedMult)), 6);
    const burstB = Math.pow(Math.max(0, Math.sin(tSec * 5.2 * speedMult + 1.9)), 6);
    const burstC = Math.pow(Math.max(0, Math.sin(tSec * 4.4 * speedMult + 3.4)), 7);
    const rimAlpha = Math.max(0.18, Math.max(burstA, burstB, burstC) * 0.72);

    ctx.save();
    ctx.globalAlpha = rimAlpha;
    ctx.strokeStyle = frame.primaryColor;
    ctx.shadowColor = frame.secondaryColor;
    ctx.shadowBlur = 22 * stageScale;
    ctx.lineWidth = 6 * stageScale;
    ctx.strokeRect(vpX + 3 * stageScale, vpY + 3 * stageScale, vpW - 6 * stageScale, vpH - 6 * stageScale);
    ctx.restore();

    const s = (fx: number, fy: number): [number, number] => [vpX + vpW * fx, vpY + vpH * fy];
    drawCanvasLightningArc(
      ctx,
      [s(0.06, 0.01), s(0.13, 0.11), s(0.08, 0.14), s(0.17, 0.26), s(0.11, 0.29), s(0.19, 0.41)],
      frame.primaryColor,
      stageScale,
      0.22 + burstA * 0.78
    );
    drawCanvasLightningArc(
      ctx,
      [s(0.13, 0.11), s(0.21, 0.16), s(0.19, 0.21)],
      frame.accentColor,
      stageScale * 0.72,
      burstA * 0.9
    );
    drawCanvasLightningArc(
      ctx,
      [s(0.95, 0.09), s(0.85, 0.21), s(0.91, 0.25), s(0.81, 0.39), s(0.88, 0.42), s(0.79, 0.56)],
      frame.secondaryColor,
      stageScale,
      0.22 + burstB * 0.78
    );
    drawCanvasLightningArc(
      ctx,
      [s(0.08, 0.98), s(0.16, 0.87), s(0.11, 0.84), s(0.21, 0.73)],
      frame.primaryColor,
      stageScale,
      0.18 + burstC * 0.82
    );
    drawCanvasLightningArc(
      ctx,
      [s(0.93, 0.98), s(0.83, 0.85), s(0.89, 0.81), s(0.79, 0.69)],
      frame.secondaryColor,
      stageScale,
      0.18 + burstC * 0.82
    );
  }

  // Corner Ornaments with twinkle pulse (skipped for pure smoke frames)
  const ornamentSize = Math.round(16 * stageScale);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  if (frame.styleType !== 'smoke') {
    const corners = [
      [vpX + ornamentSize * 0.95, vpY + ornamentSize * 0.95],
      [vpX + vpW - ornamentSize * 0.95, vpY + ornamentSize * 0.95],
      [vpX + ornamentSize * 0.95, vpY + vpH - ornamentSize * 0.95],
      [vpX + vpW - ornamentSize * 0.95, vpY + vpH - ornamentSize * 0.95],
    ];
    corners.forEach(([cx, cy], idx) => {
      const pulse = 0.8 + 0.35 * (0.5 + 0.5 * Math.sin(tSec * 4.8 + idx * 0.9));
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(pulse, pulse);
      ctx.shadowColor = frame.primaryColor;
      ctx.shadowBlur = 8 * stageScale;
      ctx.font = `${ornamentSize}px sans-serif`;
      ctx.fillText(frame.emojis[idx % frame.emojis.length] || '✨', 0, 0);
      ctx.restore();
    });
  }

  // 3. Lights: Top Fairy Garland + Floating Fireflies + Cascading Falling Sparks
  if (frame.styleType === 'lights') {
    const lightSlots = [0.06, 0.18, 0.3, 0.44, 0.58, 0.72, 0.86, 0.94];
    lightSlots.forEach((frac, idx) => {
      const bx = vpX + vpW * (0.04 + frac * 0.92);
      const by = vpY + 10 * stageScale;
      const bulbPulse = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(tSec * 6.5 - idx * 0.85));
      const bulbR = (3.4 + bulbPulse * 1.4) * stageScale;
      ctx.save();
      ctx.globalAlpha = bulbPulse;
      ctx.shadowColor = frame.primaryColor;
      ctx.shadowBlur = 10 * stageScale;
      ctx.fillStyle = idx % 2 === 0 ? frame.primaryColor : frame.accentColor;
      ctx.beginPath();
      ctx.arc(bx, by, bulbR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Falling Spark
      const prog = ((tSec * speedMult * 0.36 + idx * 0.21) % 1 + 1) % 1;
      const fy = vpY + (prog * 1.12 - 0.06) * vpH;
      const fx = vpX + frac * vpW;
      const alpha = prog < 0.12 ? prog / 0.12 : prog > 0.88 ? (1 - prog) / 0.12 : 1;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.shadowColor = frame.primaryColor;
      ctx.shadowBlur = 8 * stageScale;
      ctx.font = `${Math.round(13 * stageScale)}px sans-serif`;
      ctx.fillText(frame.emojis[idx % frame.emojis.length] || '✨', fx, fy);
      ctx.restore();
    });

    // Floating Glowing Fireflies
    const fireflySpots = [
      { x: 0.14, y: 0.24, p: 0.0, r: 4.5 },
      { x: 0.84, y: 0.2, p: 0.7, r: 5.0 },
      { x: 0.12, y: 0.66, p: 1.3, r: 4.0 },
      { x: 0.86, y: 0.62, p: 0.4, r: 4.6 },
      { x: 0.24, y: 0.82, p: 1.7, r: 4.2 },
      { x: 0.76, y: 0.8, p: 1.0, r: 5.0 },
    ];
    fireflySpots.forEach((ff) => {
      const ffx = vpX + vpW * ff.x + Math.sin(tSec * 1.4 + ff.p) * 8 * stageScale;
      const ffy = vpY + vpH * ff.y + Math.cos(tSec * 1.7 + ff.p) * 9 * stageScale;
      const fAlpha = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(tSec * 3.1 + ff.p * 2.2));
      const haloR = ff.r * 3.1 * stageScale;
      ctx.save();
      ctx.globalAlpha = fAlpha;
      const halo = ctx.createRadialGradient(ffx, ffy, 0, ffx, ffy, haloR);
      halo.addColorStop(0, '#FFFFFF');
      halo.addColorStop(0.32, frame.accentColor);
      halo.addColorStop(0.68, frame.primaryColor);
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(ffx, ffy, haloR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  // 4. Realistic Flowers: Vector Rose / Marigold / Sakura Petals + Bottom Blossom Garland
  if (frame.styleType === 'flowers') {
    const flowerKind = resolveCanvasFlowerKind(frame);
    const flowerSlots = [0.05, 0.14, 0.26, 0.38, 0.52, 0.66, 0.79, 0.91];
    flowerSlots.forEach((frac, idx) => {
      const prog = ((tSec * speedMult * 0.28 + idx * 0.23) % 1 + 1) % 1;
      const sway = Math.sin(prog * Math.PI * 2 + idx) * 14 * stageScale;
      const fx = vpX + frac * vpW + sway;
      const fy = vpY + (prog * 1.12 - 0.06) * vpH;
      const rot = prog * Math.PI * 1.75 + idx * 0.4;
      const tumbleX = 0.45 + 0.55 * Math.abs(Math.cos(tSec * 2.3 + idx * 0.9));
      const alpha = prog < 0.12 ? prog / 0.12 : prog > 0.86 ? (1 - prog) / 0.14 : 0.96;
      const petalRadius = (idx % 3 === 0 ? 9.5 : 7.5) * stageScale;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.translate(fx, fy);
      ctx.rotate(rot);
      ctx.scale(tumbleX, 1);
      ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
      ctx.shadowBlur = 5 * stageScale;
      ctx.shadowOffsetY = 2 * stageScale;
      drawCanvasBotanicalPetal(
        ctx,
        flowerKind,
        frame.primaryColor,
        frame.secondaryColor,
        frame.accentColor,
        petalRadius,
        idx
      );
      ctx.restore();
    });
    for (let i = 0; i < 6; i += 1) {
      const bx = vpX + vpW * (0.14 + (i / 5) * 0.72);
      const by = vpY + vpH - 12 * stageScale;
      const pulse = 0.85 + 0.25 * (0.5 + 0.5 * Math.sin(tSec * 4.5 + i * 0.8));
      ctx.save();
      ctx.globalAlpha = 0.95;
      ctx.translate(bx, by);
      ctx.scale(pulse, pulse);
      ctx.shadowColor = 'rgba(0, 0, 0, 0.4)';
      ctx.shadowBlur = 4 * stageScale;
      drawCanvasBotanicalPetal(
        ctx,
        flowerKind,
        frame.primaryColor,
        frame.secondaryColor,
        frame.accentColor,
        7.8 * stageScale,
        i + 1
      );
      ctx.restore();
    }
  }

  // 5. Neon: Up-Down Side Party Rails + Top Marquee
  if (frame.styleType === 'neon') {
    const udOffsetLeft = Math.sin(tSec * 4.2) * (vpH * 0.035);
    const udOffsetRight = Math.sin(tSec * 4.2 + Math.PI) * (vpH * 0.035);
    for (let slot = 0; slot < 8; slot += 1) {
      const yBase = vpY + vpH * (0.08 + (slot / 7) * 0.84);
      const lPulse = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(tSec * 7 - slot * 0.8));
      const rPulse = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(tSec * 7 - slot * 0.8 + 1.5));
      const lCol = slot % 2 === 0 ? frame.primaryColor : frame.secondaryColor;
      const rCol = slot % 2 === 0 ? frame.secondaryColor : frame.accentColor;

      ctx.save();
      ctx.globalAlpha = lPulse;
      ctx.shadowColor = lCol;
      ctx.shadowBlur = 10 * stageScale;
      ctx.fillStyle = lCol;
      ctx.beginPath();
      ctx.arc(vpX + 9 * stageScale, yBase + udOffsetLeft, (3.2 + lPulse * 1.3) * stageScale, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.globalAlpha = rPulse;
      ctx.shadowColor = rCol;
      ctx.shadowBlur = 10 * stageScale;
      ctx.fillStyle = rCol;
      ctx.beginPath();
      ctx.arc(vpX + vpW - 9 * stageScale, yBase + udOffsetRight, (3.2 + rPulse * 1.3) * stageScale, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    for (let slot = 0; slot < 6; slot += 1) {
      const tx = vpX + vpW * (0.14 + (slot / 5) * 0.72);
      const ty = vpY + 9 * stageScale;
      const tPulse = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(tSec * 7 - slot * 1.0));
      const col = slot % 2 === 0 ? frame.accentColor : frame.primaryColor;
      ctx.save();
      ctx.globalAlpha = tPulse;
      ctx.shadowColor = col;
      ctx.shadowBlur = 8 * stageScale;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(tx, ty, (3.2 + tPulse * 1.2) * stageScale, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // 6. Festival: Dashed Inner Ring + Top/Bottom Twinkling Ornaments
  if (frame.styleType === 'festival') {
    const innerFest = 8 * stageScale;
    ctx.save();
    ctx.globalAlpha = 0.75;
    ctx.strokeStyle = frame.secondaryColor;
    ctx.lineWidth = Math.max(1.2, 1.5 * stageScale);
    ctx.setLineDash([7 * stageScale, 5 * stageScale]);
    ctx.strokeRect(vpX + innerFest, vpY + innerFest, vpW - innerFest * 2, vpH - innerFest * 2);
    ctx.restore();

    for (let idx = 0; idx < 5; idx += 1) {
      const fx = vpX + vpW * (0.18 + (idx / 4) * 0.64);
      const topPulse = 0.75 + 0.4 * (0.5 + 0.5 * Math.sin(tSec * 4.8 + idx * 0.7));
      const botPulse = 0.75 + 0.4 * (0.5 + 0.5 * Math.sin(tSec * 4.8 + idx * 0.7 + 1.1));
      ctx.save();
      ctx.translate(fx, vpY + 12 * stageScale);
      ctx.scale(topPulse, topPulse);
      ctx.font = `${Math.round(13 * stageScale)}px sans-serif`;
      ctx.fillText(frame.emojis[idx % frame.emojis.length] || '🪔', 0, 0);
      ctx.restore();

      ctx.save();
      ctx.translate(fx, vpY + vpH - 12 * stageScale);
      ctx.scale(botPulse, botPulse);
      ctx.font = `${Math.round(13 * stageScale)}px sans-serif`;
      ctx.fillText(frame.emojis[(idx + 1) % frame.emojis.length] || '✨', 0, 0);
      ctx.restore();
    }
  }

  ctx.restore();
}


let blurSnapshotCanvas: HTMLCanvasElement | null = null;
let blurWorkCanvas: HTMLCanvasElement | null = null;
let blurTinyCanvas: HTMLCanvasElement | null = null;

function applySelectiveBlurRegions(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  vpX: number,
  vpY: number,
  vpW: number,
  vpH: number,
  stageScale: number,
  blurs: BlurSegment[],
  supportsCtxFilter: boolean
) {
  if (blurs.length === 0 || typeof document === 'undefined') return;
  if (!blurSnapshotCanvas) blurSnapshotCanvas = document.createElement('canvas');
  if (!blurWorkCanvas) blurWorkCanvas = document.createElement('canvas');
  if (blurSnapshotCanvas.width !== width || blurSnapshotCanvas.height !== height) {
    blurSnapshotCanvas.width = width;
    blurSnapshotCanvas.height = height;
  }
  if (blurWorkCanvas.width !== width || blurWorkCanvas.height !== height) {
    blurWorkCanvas.width = width;
    blurWorkCanvas.height = height;
  }
  const snapCtx = blurSnapshotCanvas.getContext('2d');
  const workCtx = blurWorkCanvas.getContext('2d');
  if (!snapCtx || !workCtx) return;

  snapCtx.clearRect(0, 0, width, height);
  snapCtx.drawImage(ctx.canvas, 0, 0);

  for (const blur of blurs) {
    const intensity = Math.max(0, Math.min(100, blur.intensity ?? 65));
    if (intensity <= 0) continue;
    const blurPx = (intensity / 100) * 28 * stageScale;
    const bw = Math.max(24 * stageScale, (blur.boxWidth || 96) * stageScale * (blur.scale || 1));
    const bh = Math.max(24 * stageScale, 96 * stageScale * (blur.scale || 1));
    const cx = vpX + vpW / 2 + (blur.x || 0) * stageScale;
    const cy = vpY + vpH / 2 + (blur.y || 0) * stageScale;
    const rad = ((blur.rotation || 0) * Math.PI) / 180;

    const cos = Math.abs(Math.cos(rad));
    const sin = Math.abs(Math.sin(rad));
    const aabbW = bw * cos + bh * sin;
    const aabbH = bw * sin + bh * cos;
    const pad = Math.ceil(blurPx * 1.6) + 2;
    const rx = Math.max(0, Math.floor(cx - aabbW / 2 - pad));
    const ry = Math.max(0, Math.floor(cy - aabbH / 2 - pad));
    const rx2 = Math.min(width, Math.ceil(cx + aabbW / 2 + pad));
    const ry2 = Math.min(height, Math.ceil(cy + aabbH / 2 + pad));
    const rw = rx2 - rx;
    const rh = ry2 - ry;
    if (rw <= 0 || rh <= 0) continue;

    workCtx.save();
    workCtx.clearRect(rx, ry, rw, rh);
    workCtx.beginPath();
    workCtx.rect(rx, ry, rw, rh);
    workCtx.clip();
    if (supportsCtxFilter && blurPx >= 0.4) {
      workCtx.filter = `blur(${blurPx.toFixed(1)}px)`;
      workCtx.drawImage(blurSnapshotCanvas, 0, 0);
      workCtx.filter = 'none';
    } else if (blurPx >= 0.4) {
      const factor = Math.max(2, Math.round(blurPx * 0.65));
      const tw = Math.max(1, Math.round(rw / factor));
      const th = Math.max(1, Math.round(rh / factor));
      if (!blurTinyCanvas) blurTinyCanvas = document.createElement('canvas');
      blurTinyCanvas.width = tw;
      blurTinyCanvas.height = th;
      const tCtx = blurTinyCanvas.getContext('2d');
      if (tCtx) {
        tCtx.imageSmoothingEnabled = true;
        tCtx.imageSmoothingQuality = 'high';
        tCtx.clearRect(0, 0, tw, th);
        tCtx.drawImage(blurSnapshotCanvas, rx, ry, rw, rh, 0, 0, tw, th);
        workCtx.imageSmoothingEnabled = true;
        workCtx.imageSmoothingQuality = 'high';
        workCtx.drawImage(blurTinyCanvas, 0, 0, tw, th, rx, ry, rw, rh);
      } else {
        workCtx.drawImage(blurSnapshotCanvas, rx, ry, rw, rh, rx, ry, rw, rh);
      }
    } else {
      workCtx.drawImage(blurSnapshotCanvas, rx, ry, rw, rh, rx, ry, rw, rh);
    }
    workCtx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.rect(vpX, vpY, vpW, vpH);
    ctx.clip();

    ctx.beginPath();
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rad);
    if (blur.shape === 'round') {
      ctx.ellipse(0, 0, Math.max(1, bw / 2), Math.max(1, bh / 2), 0, 0, Math.PI * 2);
    } else {
      ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 6 * stageScale);
    }
    ctx.restore();
    ctx.clip();
    ctx.drawImage(blurWorkCanvas, rx, ry, rw, rh, rx, ry, rw, rh);
    ctx.restore();
  }
}

interface DrawFrameContext {
  state: EditorState;
  skipEditMode: boolean;
  totalDuration: number;
  imagesMap: Map<string, HTMLImageElement>;
  animatedStickersMap?: Map<string, AnimatedStickerTimeline>;
  videosByClipId: Map<string, HTMLVideoElement>;
  pipsById: Map<string, HTMLVideoElement>;
  includeWatermark?: boolean;
}

function drawCompositionFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  tSec: number,
  assets: DrawFrameContext
) {
  const { state, skipEditMode, totalDuration, imagesMap, animatedStickersMap, videosByClipId, pipsById, includeWatermark = true } = assets;
  const aspect = ASPECT_PRESETS.find((a) => a.id === state.aspectId) || ASPECT_PRESETS[4];
  const gradientMeta = CANVAS_GRADIENTS.find((g) => g.id === state.canvasGradient) || null;
  const filterMeta = COLOR_FILTERS.find((f) => f.id === state.filterId) || COLOR_FILTERS[0];
  const supportsCtxFilter = typeof ctx.filter === 'string';

  ctx.save();
  ctx.clearRect(0, 0, width, height);

  // 1. Canvas Background (Gradient or Solid)
  if (gradientMeta) {
    const grad = ctx.createLinearGradient(0, 0, width * 0.4, height);
    grad.addColorStop(0, gradientMeta.top);
    grad.addColorStop(1, gradientMeta.bottom);
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = state.canvasBg || '#09090B';
  }
  ctx.fillRect(0, 0, width, height);

  const { clip, relSec } = getClipAtTimelineSec(state.clips, tSec);
  const clipSource =
    clip.type === 'video'
      ? videosByClipId.get(clip.id) || imagesMap.get(clip.src)
      : imagesMap.get(clip.src);

  // Blurred backdrop matching MobileEditor.tsx (`scale-110 blur-xl opacity-45`)
  if (clipSource) {
    ctx.save();
    ctx.globalAlpha = 0.45;
    if (supportsCtxFilter) {
      ctx.filter = 'blur(24px) brightness(0.7)';
    }
    ctx.translate(width / 2, height / 2);
    drawCoverImage(ctx, clipSource, width * 1.12, height * 1.12);
    ctx.restore();
    if (!supportsCtxFilter) {
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }
  }

  // 2. Active Aspect Viewport
  const cropCfg = skipEditMode ? DEFAULT_CROP : clip.crop || DEFAULT_CROP;
  const cSafeW = Math.max(0.05, cropCfg.width || 1);
  const cSafeH = Math.max(0.05, cropCfg.height || 1);
  const effectiveRatio = (aspect.ratio * cSafeW) / cSafeH;

  let vpW = width;
  let vpH = Math.round(width / effectiveRatio);
  if (vpH > height) {
    vpH = height;
    vpW = Math.round(height * effectiveRatio);
  }
  const vpX = (width - vpW) / 2;
  const vpY = (height - vpH) / 2;

  const effectSegs = Array.isArray(state.effectSegments) ? state.effectSegments : [];
  const frameSegs = Array.isArray(state.frameSegments) ? state.frameSegments : [];
  const pips = Array.isArray(state.pips) ? state.pips : state.pip ? [state.pip] : [];

  const activeEffectSeg = !skipEditMode
    ? effectSegs
        .filter((ef) => ef.effectId && ef.effectId !== 'none' && tSec >= ef.startTime && tSec <= ef.endTime)
        .sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0))
        .pop() || null
    : null;
  const hasAnySpotFx = effectSegs.some((ef) => Boolean(ef.effectId && ef.effectId !== 'none'));
  const activeEffectId: EffectId = skipEditMode
    ? 'none'
    : activeEffectSeg?.effectId
    ? activeEffectSeg.effectId
    : hasAnySpotFx
    ? 'none'
    : resolveActiveEffectId(clip.effectId, state.effectId);

  const activeAnimSeg = !skipEditMode
    ? effectSegs
        .filter((ef) => ef.animationId && ef.animationId !== 'none' && tSec >= ef.startTime && tSec <= ef.endTime)
        .sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0))
        .pop() || null
    : null;
  const hasAnyAnimSeg = effectSegs.some((ef) => Boolean(ef.animationId && ef.animationId !== 'none'));
  const activeAnimId = skipEditMode
    ? 'none'
    : activeAnimSeg?.animationId
    ? activeAnimSeg.animationId
    : hasAnyAnimSeg
    ? 'none'
    : state.animationId;
  const activeAnimDur = Math.max(0.25, activeAnimSeg?.animationDuration ?? state.animationDuration ?? 0.8);
  const animT = activeAnimSeg ? Math.max(0, tSec - activeAnimSeg.startTime) : tSec;

  const activeFrames = !skipEditMode
    ? frameSegs
        .filter((fr) => tSec >= fr.startTime && tSec <= fr.endTime)
        .sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0))
        .map((fr) => fr.frame)
    : [];

  ctx.save();
  ctx.beginPath();
  ctx.rect(vpX, vpY, vpW, vpH);
  ctx.clip();

  // Compute combined motion transform for active Clip Animation + all 62+ Visual Effects
  let fxDx = 0;
  let fxDy = 0;
  let fxScaleX = 1;
  let fxScaleY = 1;
  let fxRotDeg = 0;
  let fxAlpha = 1;
  let fxExtraFilter = '';
  let irisRadiusPct: number | null = null;

  // Clip Animation transform (mirroring index.css anim-* classes)
  if (!skipEditMode && activeAnimId && activeAnimId !== 'none') {
    const cyclePos = (animT / activeAnimDur) % 2;
    const alt = cyclePos <= 1 ? cyclePos : 2 - cyclePos; // 0 -> 1 -> 0
    if (activeAnimId === 'fadeIn') {
      fxAlpha *= 0.15 + 0.85 * alt;
    } else if (activeAnimId === 'zoomIn') {
      const s = 0.84 + 0.16 * alt;
      fxScaleX *= s;
      fxScaleY *= s;
    } else if (activeAnimId === 'slideLeft') {
      fxDx += (1 - alt) * vpW * 0.28;
      fxAlpha *= 0.4 + 0.6 * alt;
    } else if (activeAnimId === 'bounce') {
      const bp = (animT % activeAnimDur) / activeAnimDur;
      const s =
        bp < 0.45
          ? 0.9 + (0.15 * bp) / 0.45
          : bp < 0.75
          ? 1.05 - (0.07 * (bp - 0.45)) / 0.3
          : 0.98 + (0.02 * (bp - 0.75)) / 0.25;
      fxScaleX *= s;
      fxScaleY *= s;
    } else if (activeAnimId === 'spin') {
      fxRotDeg += -18 * (1 - alt);
      const s = 0.92 + 0.08 * alt;
      fxScaleX *= s;
      fxScaleY *= s;
    }
  }

  // Visual Effect motion transform (covering every effect in VISUAL_EFFECTS)
  const fxT = activeEffectSeg ? Math.max(0, tSec - activeEffectSeg.startTime) : relSec;
  if (!skipEditMode && activeEffectId !== 'none') {
    const p13 = (fxT % 1.3) / 1.3;
    const p115 = (fxT % 1.15) / 1.15;
    switch (activeEffectId) {
      case 'slide_left': {
        const shift = p13 < 0.25 ? 1 - p13 / 0.25 : p13 > 0.8 ? -((p13 - 0.8) / 0.2) * 0.6 : 0;
        fxDx += shift * vpW * 0.3;
        fxAlpha *= p13 < 0.25 ? 0.55 + (0.45 * p13) / 0.25 : p13 > 0.8 ? 1 - ((p13 - 0.8) / 0.2) * 0.3 : 1;
        break;
      }
      case 'slide_right': {
        const shift = p13 < 0.25 ? -(1 - p13 / 0.25) : p13 > 0.8 ? ((p13 - 0.8) / 0.2) * 0.6 : 0;
        fxDx += shift * vpW * 0.3;
        fxAlpha *= p13 < 0.25 ? 0.55 + (0.45 * p13) / 0.25 : p13 > 0.8 ? 1 - ((p13 - 0.8) / 0.2) * 0.3 : 1;
        break;
      }
      case 'slide_up': {
        const shift = p13 < 0.25 ? 1 - p13 / 0.25 : p13 > 0.8 ? -((p13 - 0.8) / 0.2) * 0.57 : 0;
        fxDy += shift * vpH * 0.28;
        fxAlpha *= p13 < 0.25 ? 0.55 + (0.45 * p13) / 0.25 : 1;
        break;
      }
      case 'slide_down': {
        const shift = p13 < 0.25 ? -(1 - p13 / 0.25) : p13 > 0.8 ? ((p13 - 0.8) / 0.2) * 0.57 : 0;
        fxDy += shift * vpH * 0.28;
        fxAlpha *= p13 < 0.25 ? 0.55 + (0.45 * p13) / 0.25 : 1;
        break;
      }
      case 'push_left': {
        const k = p115 < 0.5 ? 1 - p115 / 0.5 : 0;
        fxDx += k * vpW * 0.26;
        fxScaleX *= 1 - 0.08 * k;
        break;
      }
      case 'push_right': {
        const k = p115 < 0.5 ? 1 - p115 / 0.5 : 0;
        fxDx -= k * vpW * 0.26;
        fxScaleX *= 1 - 0.08 * k;
        break;
      }
      case 'push_up': {
        const k = p115 < 0.5 ? 1 - p115 / 0.5 : 0;
        fxDy += k * vpH * 0.24;
        fxScaleY *= 1 - 0.08 * k;
        break;
      }
      case 'push_down': {
        const k = p115 < 0.5 ? 1 - p115 / 0.5 : 0;
        fxDy -= k * vpH * 0.24;
        fxScaleY *= 1 - 0.08 * k;
        break;
      }
      case 'diag_top_left': {
        const k = Math.max(0, 1 - ((fxT % 1.25) / 1.25) / 0.55);
        fxDx += k * vpW * 0.22;
        fxDy += k * vpH * 0.22;
        fxScaleX *= 1 + 0.06 * k;
        fxScaleY *= 1 + 0.06 * k;
        fxAlpha *= 1 - 0.4 * k;
        break;
      }
      case 'diag_bottom_right': {
        const k = Math.max(0, 1 - ((fxT % 1.25) / 1.25) / 0.55);
        fxDx -= k * vpW * 0.22;
        fxDy -= k * vpH * 0.22;
        fxScaleX *= 1 + 0.06 * k;
        fxScaleY *= 1 + 0.06 * k;
        fxAlpha *= 1 - 0.4 * k;
        break;
      }
      case 'whip_pan_left': {
        const k = Math.max(0, 1 - ((fxT % 0.95) / 0.95) / 0.45);
        fxDx += k * vpW * 0.36;
        fxScaleX *= 1 + 0.06 * k;
        fxScaleY *= 1 + 0.06 * k;
        if (k > 0.05) fxExtraFilter = `blur(${(k * 2.5).toFixed(1)}px)`;
        break;
      }
      case 'whip_pan_right': {
        const k = Math.max(0, 1 - ((fxT % 0.95) / 0.95) / 0.45);
        fxDx -= k * vpW * 0.36;
        fxScaleX *= 1 + 0.06 * k;
        fxScaleY *= 1 + 0.06 * k;
        if (k > 0.05) fxExtraFilter = `blur(${(k * 2.5).toFixed(1)}px)`;
        break;
      }
      case 'elastic_bounce': {
        const k = Math.sin(p115 * Math.PI * 2);
        const s = p115 < 0.4 ? 0.8 + (0.26 * p115) / 0.4 : p115 < 0.7 ? 1.06 - (0.09 * (p115 - 0.4)) / 0.3 : 1;
        fxScaleX *= s;
        fxScaleY *= s;
        fxDy += k * vpH * 0.04;
        break;
      }
      case 'smooth_fade_out':
        fxAlpha *= 0.14 + 0.86 * (0.5 + 0.5 * Math.cos(fxT * Math.PI * 1.1));
        break;
      case 'cross_dissolve': {
        const wave = 0.5 + 0.5 * Math.cos(fxT * Math.PI * 1.25);
        fxAlpha *= 0.35 + 0.65 * wave;
        const s = 1 + 0.05 * (1 - wave);
        fxScaleX *= s;
        fxScaleY *= s;
        break;
      }
      case 'soft_blur_vanish': {
        const wave = 0.5 - 0.5 * Math.cos(fxT * Math.PI * 1.1);
        fxAlpha *= 1 - 0.55 * wave;
        fxExtraFilter = `blur(${(wave * 6).toFixed(1)}px)`;
        break;
      }
      case 'dreamy_mist': {
        const wave = 0.5 - 0.5 * Math.cos(fxT * Math.PI * 0.9);
        const s = 1 + 0.04 * wave;
        fxScaleX *= s;
        fxScaleY *= s;
        fxExtraFilter = `brightness(${(1.04 + 0.14 * wave).toFixed(2)}) saturate(${(1 + 0.16 * wave).toFixed(2)}) blur(${(wave * 1.5).toFixed(1)}px)`;
        break;
      }
      case 'ghost_trail': {
        const gp = (fxT % 1.4) / 1.4;
        fxDx += Math.sin(gp * Math.PI * 2) * 7 * (vpW / 310);
        fxScaleX *= 1.03;
        fxScaleY *= 1.03;
        fxAlpha *= 0.72 + 0.28 * Math.cos(gp * Math.PI * 2);
        break;
      }
      case 'ripple_dissolve': {
        const rp = (fxT % 1.5) / 1.5;
        fxScaleX *= 1 + 0.04 * Math.sin(rp * Math.PI * 2);
        fxScaleY *= 1 - 0.03 * Math.sin(rp * Math.PI * 2);
        fxExtraFilter = 'saturate(1.18) contrast(1.06)';
        break;
      }
      case 'pixel_dissolve': {
        const wave = 0.5 - 0.5 * Math.cos(fxT * Math.PI * 1.4);
        fxAlpha *= 0.76 + 0.24 * (1 - wave);
        fxExtraFilter = `contrast(${(1 + 0.35 * wave).toFixed(2)}) saturate(${(1 + 0.4 * wave).toFixed(2)}) blur(${(wave * 1.2).toFixed(1)}px)`;
        break;
      }
      case 'iris_circle_close': {
        const wave = 0.5 + 0.5 * Math.cos((fxT % 2) * Math.PI);
        irisRadiusPct = 0.14 + 0.72 * wave;
        break;
      }
      case 'zoom': {
        const s = 1 + 0.055 * (0.5 - 0.5 * Math.cos(fxT * Math.PI * 2.35));
        fxScaleX *= s;
        fxScaleY *= s;
        break;
      }
      case 'ken_burns_in': {
        const alt = ((fxT / 3.4) % 2 <= 1 ? (fxT / 3.4) % 2 : 2 - ((fxT / 3.4) % 2));
        const s = 1 + 0.18 * alt;
        fxScaleX *= s;
        fxScaleY *= s;
        fxDx -= 0.03 * vpW * alt;
        fxDy -= 0.02 * vpH * alt;
        break;
      }
      case 'slow_zoom_out': {
        const alt = ((fxT / 3.4) % 2 <= 1 ? (fxT / 3.4) % 2 : 2 - ((fxT / 3.4) % 2));
        const s = 1.2 - 0.2 * alt;
        fxScaleX *= s;
        fxScaleY *= s;
        fxDx += 0.02 * vpW * (1 - alt);
        fxDy += 0.015 * vpH * (1 - alt);
        break;
      }
      case 'crash_zoom': {
        const cz = (fxT % 1.1) / 1.1;
        const s = cz < 0.2 ? 1 + (0.28 * cz) / 0.2 : cz < 0.45 ? 1.28 - (0.32 * (cz - 0.2)) / 0.25 : cz < 0.7 ? 0.96 + (0.04 * (cz - 0.45)) / 0.25 : 1;
        fxScaleX *= s;
        fxScaleY *= s;
        break;
      }
      case 'spin_cw': {
        const sp = (fxT % 2.2) / 2.2;
        fxRotDeg += sp * 360;
        const s = 1 - 0.12 * Math.sin(sp * Math.PI);
        fxScaleX *= s;
        fxScaleY *= s;
        break;
      }
      case 'spin_ccw': {
        const sp = (fxT % 2.2) / 2.2;
        fxRotDeg -= sp * 360;
        const s = 1 - 0.12 * Math.sin(sp * Math.PI);
        fxScaleX *= s;
        fxScaleY *= s;
        break;
      }
      case 'tilt_left': {
        const wave = 0.5 - 0.5 * Math.cos((fxT % 1.6) * Math.PI * 1.25);
        fxRotDeg -= 9 * wave;
        fxScaleX *= 1 + 0.08 * wave;
        fxScaleY *= 1 + 0.08 * wave;
        break;
      }
      case 'tilt_right': {
        const wave = 0.5 - 0.5 * Math.cos((fxT % 1.6) * Math.PI * 1.25);
        fxRotDeg += 9 * wave;
        fxScaleX *= 1 + 0.08 * wave;
        fxScaleY *= 1 + 0.08 * wave;
        break;
      }
      case 'camera_shake': {
        fxDx += Math.sin(fxT * 29) * 5 * (vpW / 310);
        fxDy += Math.cos(fxT * 24) * 4 * (vpW / 310);
        fxRotDeg += Math.sin(fxT * 22) * 1.3;
        fxScaleX *= 1.04;
        fxScaleY *= 1.04;
        break;
      }
      case 'earthquake': {
        fxDx += Math.sin(fxT * 36) * 8 * (vpW / 310);
        fxDy += Math.cos(fxT * 31) * 7 * (vpW / 310);
        fxRotDeg += Math.sin(fxT * 27) * 1.9;
        fxScaleX *= 1.07;
        fxScaleY *= 1.07;
        break;
      }
      case 'heartbeat_pulse': {
        const s = 1 + 0.11 * Math.abs(Math.sin(fxT * 4.5));
        fxScaleX *= s;
        fxScaleY *= s;
        break;
      }
      case 'swing_pendulum': {
        fxRotDeg += 7 * Math.cos(fxT * Math.PI * 1.1);
        fxScaleX *= 1.06;
        fxScaleY *= 1.06;
        break;
      }
      case 'flip_horizontal': {
        const angle = ((fxT % 2.2) / 2.2) * Math.PI * 2;
        const c = Math.cos(angle);
        fxScaleX *= Math.abs(c) < 0.06 ? (c >= 0 ? 0.06 : -0.06) : c;
        break;
      }
      case 'flip_vertical': {
        const angle = ((fxT % 2.2) / 2.2) * Math.PI * 2;
        const c = Math.cos(angle);
        fxScaleY *= Math.abs(c) < 0.06 ? (c >= 0 ? 0.06 : -0.06) : c;
        break;
      }
      case 'card_flip_3d': {
        const fp = (fxT % 2.1) / 2.1;
        const c = Math.cos(fp * Math.PI * 2);
        const s = 1 - 0.12 * Math.sin(fp * Math.PI);
        fxScaleX *= (Math.abs(c) < 0.06 ? (c >= 0 ? 0.06 : -0.06) : c) * s;
        fxScaleY *= s;
        break;
      }
      case 'glitch': {
        fxDx += Math.sin(fxT * 42) * 4 * (vpW / 310);
        fxDy += Math.cos(fxT * 34) * 2.5 * (vpW / 310);
        fxExtraFilter = `hue-rotate(${Math.round(Math.sin(fxT * 20) * 18)}deg) saturate(1.4)`;
        break;
      }
      case 'rgb_split': {
        fxDx += Math.sin(fxT * 30) * 3 * (vpW / 310);
        fxExtraFilter = `hue-rotate(${Math.round(Math.sin(fxT * 14) * 22)}deg) saturate(1.45)`;
        break;
      }
      case 'old_film_grain':
        fxDx += Math.sin(fxT * 19) * 1;
        fxExtraFilter = 'sepia(0.55) contrast(1.14) brightness(0.95)';
        break;
      case 'cinema_letterbox': {
        const s = 1 + 0.08 * (0.5 - 0.5 * Math.cos(fxT * 0.8));
        fxScaleX *= s;
        fxScaleY *= s;
        break;
      }
      case 'chromatic_blur': {
        const wave = 0.5 - 0.5 * Math.cos(fxT * Math.PI * 1.3);
        fxExtraFilter = `blur(${(wave * 2.5).toFixed(1)}px) saturate(${(1.15 + 0.5 * wave).toFixed(2)}) hue-rotate(${Math.round(wave * 18)}deg)`;
        break;
      }
      case 'tv_static':
        fxDx += Math.sin(fxT * 48) * 2 * (vpW / 310);
        fxDy += Math.cos(fxT * 40) * 1.5 * (vpW / 310);
        break;
      case 'kaleidoscope':
        fxRotDeg += Math.sin((fxT % 3) * Math.PI * 0.66) * 8;
        fxScaleX *= 1.07;
        fxScaleY *= 1.07;
        fxExtraFilter = `hue-rotate(${Math.round(((fxT % 3) / 3) * 360)}deg) saturate(1.4)`;
        break;
      case 'soft_glow':
        fxExtraFilter = 'brightness(1.1) saturate(1.18)';
        break;
      case 'curtain_open':
      case 'curtain_close':
      case 'dip_black':
      case 'dip_white':
      case 'flash_white':
      case 'vignette':
      case 'neon_edge_glow': {
        const s = 1 + 0.03 * Math.sin(fxT * 3.5);
        fxScaleX *= s;
        fxScaleY *= s;
        break;
      }
      default:
        break;
    }
  }

  // Optional Iris Circle Clip around viewport
  if (irisRadiusPct !== null) {
    ctx.beginPath();
    ctx.arc(vpX + vpW / 2, vpY + vpH / 2, Math.max(vpW, vpH) * irisRadiusPct * 0.62, 0, Math.PI * 2);
    ctx.clip();
  }

  const innerW = vpW / cSafeW;
  const innerH = vpH / cSafeH;
  const shiftX = (0.5 - ((cropCfg.x || 0) + cSafeW / 2)) * innerW;
  const shiftY = (0.5 - ((cropCfg.y || 0) + cSafeH / 2)) * innerH;
  const totalRotRad = (((clip.rotation || 0) + (cropCfg.fineAngle || 0) + fxRotDeg) * Math.PI) / 180;

  const cssFilterParts = [
    !skipEditMode ? filterMeta.cssFilter : '',
    !skipEditMode && state.brightness !== 0 ? `brightness(${(1 + state.brightness).toFixed(2)})` : '',
    !skipEditMode && state.contrast !== 0 ? `contrast(${(1 + state.contrast * 0.7).toFixed(2)})` : '',
    fxExtraFilter,
  ].filter(Boolean);
  const resolvedCssFilter = cssFilterParts.join(' ');

  // Draw Base Clip with filters, crop, rotation, flip & active motion effects
  if (clipSource) {
    // Ghost trail secondary echo behind main clip
    if (!skipEditMode && activeEffectId === 'ghost_trail') {
      ctx.save();
      ctx.globalAlpha = 0.35;
      ctx.translate(vpX + vpW / 2 + shiftX - fxDx * 1.4, vpY + vpH / 2 + shiftY);
      ctx.rotate(totalRotRad);
      ctx.scale(
        (clip.flipH ? -1 : 1) * (cropCfg.zoom || 1) * fxScaleX * 1.04,
        (clip.flipV ? -1 : 1) * (cropCfg.zoom || 1) * fxScaleY * 1.04
      );
      drawContainImage(ctx, clipSource, innerW, innerH);
      ctx.restore();
    }

    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, fxAlpha));
    if (resolvedCssFilter && supportsCtxFilter) {
      ctx.filter = resolvedCssFilter;
    }
    ctx.translate(vpX + vpW / 2 + shiftX + fxDx, vpY + vpH / 2 + shiftY + fxDy);
    ctx.rotate(totalRotRad);
    ctx.scale(
      (clip.flipH ? -1 : 1) * (cropCfg.zoom || 1) * fxScaleX,
      (clip.flipV ? -1 : 1) * (cropCfg.zoom || 1) * fxScaleY
    );
    drawContainImage(ctx, clipSource, innerW, innerH);
    ctx.restore();

    // Filter/Brightness fallback overlay for Safari/older WebViews lacking ctx.filter
    if (!skipEditMode && !supportsCtxFilter) {
      if (state.filterId === 'warm') {
        ctx.fillStyle = 'rgba(245, 158, 11, 0.14)';
        ctx.fillRect(vpX, vpY, vpW, vpH);
      } else if (state.filterId === 'vintage') {
        ctx.fillStyle = 'rgba(180, 120, 60, 0.2)';
        ctx.fillRect(vpX, vpY, vpW, vpH);
      } else if (state.filterId === 'cinematic') {
        ctx.fillStyle = 'rgba(14, 165, 233, 0.08)';
        ctx.fillRect(vpX, vpY, vpW, vpH);
      } else if (state.filterId === 'bw') {
        ctx.save();
        ctx.globalCompositeOperation = 'saturation';
        ctx.fillStyle = 'rgb(0,0,0)';
        ctx.fillRect(vpX, vpY, vpW, vpH);
        ctx.restore();
      }
      if (state.brightness > 0) {
        ctx.fillStyle = `rgba(255,255,255,${Math.min(0.45, state.brightness * 0.5).toFixed(2)})`;
        ctx.fillRect(vpX, vpY, vpW, vpH);
      } else if (state.brightness < 0) {
        ctx.fillStyle = `rgba(0,0,0,${Math.min(0.6, Math.abs(state.brightness) * 0.7).toFixed(2)})`;
        ctx.fillRect(vpX, vpY, vpW, vpH);
      }
    }
  }

  // 3. Visual Effect Overlays (matching EffectOverlayLayer.tsx)
  if (!skipEditMode && activeEffectId !== 'none') {
    ctx.save();
    const stageScale = vpW / 310;
    if (activeEffectId === 'vignette') {
      const vig = ctx.createRadialGradient(vpX + vpW / 2, vpY + vpH / 2, vpW * 0.25, vpX + vpW / 2, vpY + vpH / 2, vpH * 0.65);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(0,0,0,0.85)');
      ctx.fillStyle = vig;
      ctx.fillRect(vpX, vpY, vpW, vpH);
    } else if (activeEffectId === 'spotlight') {
      const sx = vpX + vpW * (0.35 + 0.3 * (0.5 + 0.5 * Math.sin(tSec * 2)));
      const sy = vpY + vpH * (0.35 + 0.25 * (0.5 + 0.5 * Math.cos(tSec * 1.6)));
      const spot = ctx.createRadialGradient(sx, sy, vpW * 0.14, sx, sy, vpH * 0.6);
      spot.addColorStop(0, 'rgba(0,0,0,0)');
      spot.addColorStop(1, 'rgba(0,0,0,0.78)');
      ctx.fillStyle = spot;
      ctx.fillRect(vpX, vpY, vpW, vpH);
    } else if (activeEffectId === 'cinema_letterbox') {
      ctx.fillStyle = '#000000';
      ctx.fillRect(vpX, vpY, vpW, vpH * 0.12);
      ctx.fillRect(vpX, vpY + vpH * 0.88, vpW, vpH * 0.12);
    } else if (activeEffectId === 'curtain_open' || activeEffectId === 'curtain_close') {
      const cp = (fxT % 1.8) / 1.8;
      const closeFrac =
        activeEffectId === 'curtain_open'
          ? cp < 0.15
            ? 1
            : cp < 0.65
            ? 1 - (cp - 0.15) / 0.5
            : 0
          : cp < 0.15
          ? 0
          : cp < 0.65
          ? (cp - 0.15) / 0.5
          : 1;
      const cw = (vpW / 2) * closeFrac;
      if (cw > 1) {
        ctx.fillStyle = 'rgba(9, 11, 16, 0.92)';
        ctx.fillRect(vpX, vpY, cw, vpH);
        ctx.fillRect(vpX + vpW - cw, vpY, cw, vpH);
        ctx.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(vpX + cw, vpY);
        ctx.lineTo(vpX + cw, vpY + vpH);
        ctx.moveTo(vpX + vpW - cw, vpY);
        ctx.lineTo(vpX + vpW - cw, vpY + vpH);
        ctx.stroke();
      }
    } else if (activeEffectId === 'dip_black' || activeEffectId === 'dip_white') {
      const dp = (fxT % 1.8) / 1.8;
      const op = dp >= 0.25 && dp <= 0.75 ? 0.92 * (1 - Math.abs(dp - 0.5) / 0.25) : 0;
      if (op > 0.01) {
        ctx.fillStyle = activeEffectId === 'dip_white' ? `rgba(255,255,255,${op.toFixed(2)})` : `rgba(0,0,0,${op.toFixed(2)})`;
        ctx.fillRect(vpX, vpY, vpW, vpH);
      }
    } else if (activeEffectId === 'flash_white') {
      const fp = (fxT % 1.2) / 1.2;
      const op = fp < 0.18 ? 0.9 : fp < 0.45 ? 0.65 * (1 - (fp - 0.18) / 0.27) : 0;
      if (op > 0.01) {
        ctx.fillStyle = `rgba(255,255,255,${op.toFixed(2)})`;
        ctx.fillRect(vpX, vpY, vpW, vpH);
      }
    } else if (activeEffectId === 'strobe_flash') {
      const sp = (fxT % 0.6) / 0.6;
      if ((sp > 0.15 && sp < 0.32) || (sp > 0.55 && sp < 0.72)) {
        ctx.fillStyle = 'rgba(255,255,255,0.58)';
        ctx.fillRect(vpX, vpY, vpW, vpH);
      }
    } else if (activeEffectId === 'dreamy_mist' || activeEffectId === 'soft_glow') {
      const glow = ctx.createRadialGradient(vpX + vpW / 2, vpY + vpH * 0.45, 10, vpX + vpW / 2, vpY + vpH * 0.45, vpW * 0.75);
      glow.addColorStop(0, 'rgba(255,240,220,0.28)');
      glow.addColorStop(1, 'rgba(236,72,153,0.16)');
      ctx.fillStyle = glow;
      ctx.fillRect(vpX, vpY, vpW, vpH);
    } else if (activeEffectId === 'sun_flare') {
      const sx = vpX + vpW * (0.2 + 0.15 * Math.sin(tSec * 2));
      const sy = vpY + vpH * (0.2 + 0.1 * Math.cos(tSec * 1.5));
      const sun = ctx.createRadialGradient(sx, sy, 4, sx, sy, vpW * 0.7);
      sun.addColorStop(0, 'rgba(255,246,196,0.72)');
      sun.addColorStop(0.35, 'rgba(251,191,36,0.28)');
      sun.addColorStop(1, 'rgba(251,191,36,0)');
      ctx.fillStyle = sun;
      ctx.fillRect(vpX, vpY, vpW, vpH);
    } else if (activeEffectId === 'prism_rainbow') {
      const prism = ctx.createLinearGradient(vpX, vpY, vpX + vpW, vpY + vpH);
      prism.addColorStop(0, 'rgba(236,72,153,0.28)');
      prism.addColorStop(0.25, 'rgba(251,191,36,0.24)');
      prism.addColorStop(0.5, 'rgba(52,211,153,0.22)');
      prism.addColorStop(0.75, 'rgba(56,189,248,0.28)');
      prism.addColorStop(1, 'rgba(168,85,247,0.28)');
      ctx.fillStyle = prism;
      ctx.fillRect(vpX, vpY, vpW, vpH);
    } else if (activeEffectId === 'sparkle') {
      const spots = [
        [0.14, 0.14, '✦', '#FDE047', 0],
        [0.84, 0.24, '✧', '#FFFFFF', 0.9],
        [0.18, 0.8, '✦', '#FDE68A', 1.8],
        [0.82, 0.74, '✦', '#FFFFFF', 2.7],
      ] as const;
      spots.forEach(([xf, yf, ch, col, ph]) => {
        const s = 0.8 + 0.35 * Math.sin(tSec * 4.2 + ph);
        ctx.save();
        ctx.globalAlpha = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(tSec * 4.2 + ph));
        ctx.translate(vpX + vpW * xf, vpY + vpH * yf);
        ctx.scale(s, s);
        ctx.fillStyle = col;
        ctx.font = `${Math.round(vpW * 0.075)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(ch, 0, 0);
        ctx.restore();
      });
    } else if (activeEffectId === 'floating_bokeh') {
      const orbs = [
        [0.18, 0.18, 22, 'rgba(244, 114, 182, 0.36)', 0],
        [0.78, 0.34, 28, 'rgba(253, 230, 138, 0.32)', 1.2],
        [0.32, 0.76, 18, 'rgba(196, 181, 253, 0.36)', 2.4],
        [0.76, 0.72, 16, 'rgba(255, 255, 255, 0.32)', 3.1],
      ] as const;
      orbs.forEach(([xf, yf, rad, col, ph]) => {
        const dy = Math.sin(tSec * 2.2 + ph) * 14 * stageScale;
        ctx.fillStyle = col;
        ctx.strokeStyle = 'rgba(255,255,255,0.26)';
        ctx.lineWidth = 1.5 * stageScale;
        ctx.beginPath();
        ctx.arc(vpX + vpW * xf, vpY + vpH * yf + dy, rad * stageScale, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
    } else if (activeEffectId === 'raindrops') {
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.48)';
      ctx.lineWidth = 1.6 * stageScale;
      for (let i = 0; i < 28; i += 1) {
        const rx = vpX + ((i * 37) % 100) * 0.01 * vpW;
        const ry = vpY + ((((tSec * 1.9 + i * 0.17) % 1) * 1.15 - 0.1) * vpH);
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 4 * stageScale, ry + 18 * stageScale);
        ctx.stroke();
      }
    } else if (activeEffectId === 'snowfall') {
      for (let i = 0; i < 26; i += 1) {
        const prog = (tSec * 0.42 + i * 0.19) % 1;
        const sx = vpX + (((i * 29) % 100) * 0.01) * vpW + Math.sin(tSec * 2 + i) * 8 * stageScale;
        const sy = vpY + prog * vpH;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.88)' : 'rgba(224,242,254,0.78)';
        ctx.beginPath();
        ctx.arc(sx, sy, (i % 3 === 0 ? 3.2 : 2.1) * stageScale, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (activeEffectId === 'fire_embers') {
      for (let i = 0; i < 24; i += 1) {
        const prog = (tSec * 0.58 + i * 0.21) % 1;
        const ex = vpX + (((i * 31) % 100) * 0.01) * vpW + Math.sin(tSec * 3.5 + i) * 6 * stageScale;
        const ey = vpY + (1 - prog) * vpH;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(251,146,60,0.9)' : 'rgba(250,204,21,0.85)';
        ctx.beginPath();
        ctx.arc(ex, ey, (i % 2 === 0 ? 3.0 : 2.0) * stageScale, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (activeEffectId === 'rgb_split' || activeEffectId === 'glitch') {
      ctx.fillStyle = 'rgba(244, 63, 94, 0.14)';
      ctx.fillRect(vpX + 3 * stageScale, vpY, vpW, vpH);
      ctx.fillStyle = 'rgba(34, 211, 238, 0.14)';
      ctx.fillRect(vpX - 3 * stageScale, vpY, vpW, vpH);
      if (activeEffectId === 'glitch') {
        const bandY = vpY + ((Math.floor(tSec * 14) * 73) % Math.max(20, Math.floor(vpH - 20)));
        ctx.fillStyle = 'rgba(236, 72, 153, 0.22)';
        ctx.fillRect(vpX, bandY, vpW, 12 * stageScale);
      }
    } else if (activeEffectId === 'vhs') {
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      for (let y = vpY + ((tSec * 40) % 6); y < vpY + vpH; y += 6 * stageScale) {
        ctx.fillRect(vpX, y, vpW, 1.5 * stageScale);
      }
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.45)';
      ctx.lineWidth = 3 * stageScale;
      ctx.strokeRect(vpX + 1.5 * stageScale, vpY + 1.5 * stageScale, vpW - 3 * stageScale, vpH - 3 * stageScale);
      ctx.fillStyle = '#FB7185';
      ctx.font = `700 ${Math.round(11 * stageScale)}px "JetBrains Mono", monospace`;
      ctx.fillText(`REC • ${formatClockMMSS(tSec)}`, vpX + 14 * stageScale, vpY + 22 * stageScale);
    } else if (activeEffectId === 'old_film_grain' || activeEffectId === 'tv_static') {
      ctx.fillStyle = activeEffectId === 'tv_static' ? 'rgba(255,255,255,0.16)' : 'rgba(255,244,214,0.15)';
      for (let i = 0; i < 45; i += 1) {
        const gx = vpX + ((Math.sin(tSec * 91 + i * 17) * 0.5 + 0.5) * vpW);
        const gy = vpY + ((Math.cos(tSec * 77 + i * 23) * 0.5 + 0.5) * vpH);
        ctx.fillRect(gx, gy, 2.5 * stageScale, 2.5 * stageScale);
      }
      if (activeEffectId === 'tv_static') {
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        for (let y = vpY; y < vpY + vpH; y += 5 * stageScale) {
          ctx.fillRect(vpX, y, vpW, 1.5 * stageScale);
        }
      }
    } else if (activeEffectId === 'ripple_dissolve') {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
      ctx.lineWidth = 2 * stageScale;
      for (let r = 1; r <= 4; r += 1) {
        const rad = ((r * 45 + tSec * 65) % 180) * stageScale;
        ctx.beginPath();
        ctx.arc(vpX + vpW / 2, vpY + vpH / 2, rad, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (activeEffectId === 'pixel_dissolve') {
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 1;
      const step = Math.round(14 * stageScale);
      for (let x = vpX; x < vpX + vpW; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, vpY);
        ctx.lineTo(x, vpY + vpH);
        ctx.stroke();
      }
      for (let y = vpY; y < vpY + vpH; y += step) {
        ctx.beginPath();
        ctx.moveTo(vpX, y);
        ctx.lineTo(vpX + vpW, y);
        ctx.stroke();
      }
    } else if (activeEffectId === 'neon_edge_glow') {
      const pulse = 0.5 + 0.5 * Math.sin(tSec * 4.5);
      ctx.strokeStyle = pulse > 0.5 ? 'rgba(56, 189, 248, 0.88)' : 'rgba(236, 72, 153, 0.88)';
      ctx.shadowColor = ctx.strokeStyle;
      ctx.shadowBlur = 18 * stageScale;
      ctx.lineWidth = 6 * stageScale;
      ctx.strokeRect(vpX + 3 * stageScale, vpY + 3 * stageScale, vpW - 6 * stageScale, vpH - 6 * stageScale);
    } else if (activeEffectId === 'mirror_split' && clipSource) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(vpX + vpW / 2, vpY, vpW / 2, vpH);
      ctx.clip();
      if (resolvedCssFilter && supportsCtxFilter) ctx.filter = resolvedCssFilter;
      ctx.translate(vpX + vpW / 2, vpY + vpH / 2);
      ctx.scale(-1, 1);
      drawCoverImage(ctx, clipSource, vpW, vpH);
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,255,255,0.38)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(vpX + vpW / 2, vpY);
      ctx.lineTo(vpX + vpW / 2, vpY + vpH);
      ctx.stroke();
    } else if (activeEffectId === 'kaleidoscope' && clipSource) {
      ctx.save();
      ctx.globalAlpha = 0.45;
      if (resolvedCssFilter && supportsCtxFilter) ctx.filter = resolvedCssFilter;
      const qw = vpW / 2;
      const qh = vpH / 2;
      const quadrants: Array<[number, number, number, number]> = [
        [vpX + qw / 2, vpY + qh / 2, 1, 1],
        [vpX + qw * 1.5, vpY + qh / 2, -1, 1],
        [vpX + qw / 2, vpY + qh * 1.5, 1, -1],
        [vpX + qw * 1.5, vpY + qh * 1.5, -1, -1],
      ];
      quadrants.forEach(([cx, cy, sx, sy]) => {
        ctx.save();
        ctx.beginPath();
        ctx.rect(cx - qw / 2, cy - qh / 2, qw, qh);
        ctx.clip();
        ctx.translate(cx, cy);
        ctx.scale(sx, sy);
        drawCoverImage(ctx, clipSource, qw, qh);
        ctx.restore();
      });
      ctx.restore();
    }
    ctx.restore();
  }

  // Scale factor from preview stage (~305px wide) to export canvas
  const rawPreviewW = Number((state as unknown as { _previewStageWidth?: number })._previewStageWidth) || 205;
  const stageScale = vpW / Math.max(100, rawPreviewW);

  // 4. PIP Overlays (with Opacity & Shadow/Ghost Blend Mode support)
  if (!skipEditMode) {
    const activePips = pips
      .filter((p) => tSec >= (p.startTime ?? 0) && tSec <= (p.endTime ?? totalDuration))
      .sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0));
    for (const pip of activePips) {
      let pipSource: CanvasImageSource | undefined =
        pip.type === 'video' ? pipsById.get(pip.id) : imagesMap.get(pip.src);
      if (pip.type !== 'video') {
        const animPip = animatedStickersMap?.get(pip.src);
        if (animPip && animPip.frames.length > 0 && animPip.totalMs > 0) {
          const elMs = Math.max(0, (tSec - (pip.startTime ?? 0)) * 1000) % animPip.totalMs;
          const m = animPip.frames.find((f) => elMs < f.endMs) || animPip.frames[animPip.frames.length - 1];
          pipSource = m.canvas;
        }
      }
      if (!pipSource) continue;
      const pw = 74 * stageScale;
      const ph = 98 * stageScale;
      const pipOpacity = typeof pip.opacity === 'number' ? Math.max(0, Math.min(1, pip.opacity)) : 1;
      const pipBlend: GlobalCompositeOperation =
        pip.blendMode === 'soft-light'
          ? 'soft-light'
          : pip.blendMode === 'screen'
          ? 'screen'
          : 'source-over';
      const showPipBorder = pipOpacity >= 0.99 && pipBlend === 'source-over';
      const r = pip.rounded ? 12 * stageScale : 4 * stageScale;

      ctx.save();
      ctx.beginPath();
      ctx.rect(vpX, vpY, vpW, vpH);
      ctx.clip();
      ctx.translate(vpX + vpW / 2 + pip.x * stageScale, vpY + vpH / 2 + pip.y * stageScale);
      ctx.rotate(((pip.rotation || 0) * Math.PI) / 180);
      ctx.scale(pip.scale || 1, pip.scale || 1);
      ctx.globalAlpha = pipOpacity;
      ctx.globalCompositeOperation = pipBlend;
      ctx.beginPath();
      ctx.roundRect(-pw / 2, -ph / 2, pw, ph, r);
      ctx.clip();
      drawCoverImage(ctx, pipSource, pw, ph);
      ctx.restore();

      if (showPipBorder) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(vpX, vpY, vpW, vpH);
        ctx.clip();
        ctx.translate(vpX + vpW / 2 + pip.x * stageScale, vpY + vpH / 2 + pip.y * stageScale);
        ctx.rotate(((pip.rotation || 0) * Math.PI) / 180);
        ctx.scale(pip.scale || 1, pip.scale || 1);
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = Math.max(2, 2 * stageScale);
        ctx.beginPath();
        ctx.roundRect(-pw / 2, -ph / 2, pw, ph, r);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 4b. Selective Blur Regions (Square / Round Gaussian blur over base clip, effects, and PIPs)
    const activeBlurs = (Array.isArray(state.blurSegments) ? state.blurSegments : [])
      .filter((b) => (b.intensity ?? 65) > 0 && tSec >= (b.startTime ?? 0) && tSec <= (b.endTime ?? totalDuration))
      .sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0));
    if (activeBlurs.length > 0) {
      applySelectiveBlurRegions(ctx, width, height, vpX, vpY, vpW, vpH, stageScale, activeBlurs, supportsCtxFilter);
    }

    // 5. Full Animated Frame Overlays (drawn crisp above blur regions)
    if (activeFrames.length > 0) {
      activeFrames.forEach((fr) => {
        drawAnimatedFrameOnCanvas(ctx, fr, tSec, vpX, vpY, vpW, vpH);
      });
    }

    // 6. Sticker, Animated GIF/WebP & 3D Emoji Overlays (frame-by-frame synced + object-contain)
    const activeStickers = state.stickers
      .filter((s) => tSec >= (s.startTime ?? 0) && tSec <= (s.endTime ?? totalDuration))
      .sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0));
    for (const stk of activeStickers) {
      ctx.save();
      ctx.translate(vpX + vpW / 2 + stk.x * stageScale, vpY + vpH / 2 + stk.y * stageScale);
      ctx.rotate(((stk.rotation || 0) * Math.PI) / 180);
      ctx.scale(stk.scale || 1, stk.scale || 1);
      const sh = getSticker3dShadow(stk.effect3d, stageScale);
      ctx.shadowColor = sh.color;
      ctx.shadowBlur = sh.blur;
      ctx.shadowOffsetX = sh.ox;
      ctx.shadowOffsetY = sh.oy;
      if (stk.imageUri) {
        const animTimeline = animatedStickersMap?.get(stk.imageUri);
        let drawSrc: CanvasImageSource | undefined = imagesMap.get(stk.imageUri);
        if (animTimeline && animTimeline.frames.length > 0 && animTimeline.totalMs > 0) {
          const elapsedMs = Math.max(0, (tSec - (stk.startTime ?? 0)) * 1000) % animTimeline.totalMs;
          const match = animTimeline.frames.find((f) => elapsedMs < f.endMs) || animTimeline.frames[animTimeline.frames.length - 1];
          drawSrc = match.canvas;
        }
        if (drawSrc) {
          const sz = 80 * stageScale;
          drawContainImage(ctx, drawSrc, sz, sz);
        } else if (stk.emoji) {
          ctx.font = `${Math.round(36 * stageScale)}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(stk.emoji, 0, 0);
        }
      } else if (stk.emoji) {
        ctx.font = `${Math.round(36 * stageScale)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(stk.emoji, 0, 0);
      }
      ctx.restore();
    }

    // 7. Multiline Animated Text Overlays (matching AnimatedWebText 1:1)
    const activeTexts = state.texts
      .filter((txt) => tSec >= (txt.startTime ?? 0) && tSec <= (txt.endTime ?? totalDuration))
      .sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0));
    for (const txt of activeTexts) {
      const rawContent = (txt.text || '').trim();
      if (!rawContent) continue;

      const anim = txt.textAnim || 'none';
      const txtElapsed = Math.max(0, tSec - (txt.startTime ?? 0));
      let shownStr = rawContent;
      let animDy = 0;
      let animScale = 1;
      let animAlpha = 1;
      let animGlowBlur = 0;

      if (anim === 'typewriter') {
        const cycleLen = rawContent.length + 6;
        const step = (Math.floor((txtElapsed * 1000) / 95) % cycleLen) + 1;
        shownStr = rawContent.slice(0, Math.min(rawContent.length, step));
        if (!shownStr) shownStr = rawContent.slice(0, 1);
      } else if (anim === 'fade') {
        animAlpha = 0.28 + 0.72 * (0.5 - 0.5 * Math.cos((txtElapsed / 1.5) * Math.PI * 2));
      } else if (anim === 'bounce') {
        const bp = (txtElapsed % 1.1) / 1.1;
        if (bp < 0.4) {
          const k = bp / 0.4;
          animDy = -5 * k * stageScale;
          animScale = 1 + 0.06 * k;
        } else if (bp < 0.7) {
          const k = (bp - 0.4) / 0.3;
          animDy = (-5 + 7 * k) * stageScale;
          animScale = 1.06 - 0.09 * k;
        } else {
          const k = (bp - 0.7) / 0.3;
          animDy = 2 * (1 - k) * stageScale;
          animScale = 0.97 + 0.03 * k;
        }
      } else if (anim === 'glow') {
        animGlowBlur = (3 + 9 * (0.5 - 0.5 * Math.cos((txtElapsed / 1.4) * Math.PI * 2))) * stageScale;
      }

      ctx.save();
      ctx.globalAlpha = animAlpha;
      ctx.translate(vpX + vpW / 2 + txt.x * stageScale, vpY + vpH / 2 + txt.y * stageScale + animDy);
      ctx.rotate(((txt.rotation || 0) * Math.PI) / 180);
      ctx.scale((txt.scale || 1) * animScale, (txt.scale || 1) * animScale);

      const fontSize = Math.round(16 * stageScale);
      const lineHeight = Math.round(fontSize * 1.35);
      const fontFamily =
        txt.fontStyle === 'classic' || txt.fontStyle === 'handwritten'
          ? 'Georgia, serif'
          : txt.fontStyle === 'mono'
          ? '"JetBrains Mono", monospace'
          : '"Plus Jakarta Sans", sans-serif';
      const weight =
        txt.fontStyle === 'poster'
          ? '900'
          : txt.fontStyle === 'bold'
          ? '800'
          : txt.fontStyle === 'classic'
          ? '500'
          : '600';
      const italic = txt.fontStyle === 'classic' || txt.fontStyle === 'handwritten' ? 'italic ' : '';
      ctx.font = `${italic}${weight} ${fontSize}px ${fontFamily}`;

      const displayStr = txt.fontStyle === 'poster' ? shownStr.toUpperCase() : shownStr;
      const boxW = Math.min(vpW * 0.92, (txt.boxWidth || 196) * stageScale);
      const padX = 8 * stageScale;
      const padY = 4 * stageScale;
      const lines = wrapCanvasTextLines(ctx, displayStr, Math.max(24, boxW - padX * 2));
      const bgH = lines.length * lineHeight + padY * 2;

      const isLabel =
        txt.bgStyle === 'label' ||
        txt.bgStyle === 'dark' ||
        txt.bgStyle === 'accent' ||
        txt.bgStyle === 'light';
      if (isLabel) {
        const resolvedBg =
          txt.bgStyle === 'label'
            ? txt.bgColor || 'rgba(9,9,11,0.84)'
            : txt.bgStyle === 'dark'
            ? 'rgba(9,9,11,0.82)'
            : txt.bgStyle === 'light'
            ? 'rgba(255,255,255,0.92)'
            : '#FF3B5C';
        ctx.fillStyle = resolvedBg;
        ctx.beginPath();
        ctx.roundRect(-boxW / 2, -bgH / 2, boxW, bgH, 6 * stageScale);
        ctx.fill();

        if (txt.borderColor && txt.borderColor !== 'transparent' && txt.borderColor !== '#09090B') {
          ctx.strokeStyle = txt.borderColor;
          ctx.lineWidth = Math.max(1.5, 1.5 * stageScale);
          ctx.beginPath();
          ctx.roundRect(-boxW / 2, -bgH / 2, boxW, bgH, 6 * stageScale);
          ctx.stroke();
        }
      }

      const align = txt.align || 'center';
      ctx.textAlign = align as CanvasTextAlign;
      ctx.textBaseline = 'middle';
      const lineX =
        align === 'left'
          ? -boxW / 2 + padX
          : align === 'right'
          ? boxW / 2 - padX
          : 0;

      lines.forEach((line, lIdx) => {
        const lineY = -bgH / 2 + padY + lineHeight * (lIdx + 0.5);
        if (txt.bgStyle === 'outline') {
          ctx.save();
          ctx.lineWidth = Math.max(2, 3 * stageScale);
          ctx.lineJoin = 'round';
          ctx.strokeStyle = txt.borderColor || '#09090B';
          ctx.strokeText(line, lineX, lineY);
          ctx.restore();
        }

        ctx.save();
        if (animGlowBlur > 0) {
          ctx.shadowColor = 'rgba(255,255,255,0.9)';
          ctx.shadowBlur = animGlowBlur;
        } else if (txt.bgStyle === 'shadow') {
          ctx.shadowColor = 'rgba(0,0,0,0.92)';
          ctx.shadowBlur = 7 * stageScale;
          ctx.shadowOffsetY = 2 * stageScale;
        }
        ctx.fillStyle = txt.color || '#FFFFFF';
        ctx.fillText(line, lineX, lineY);
        ctx.restore();
      });

      ctx.restore();
    }
  }

  // 8. Brand Watermark ("Social India" in bottom-right corner of exported frame)
  if (includeWatermark) {
    drawSocialIndiaWatermark(ctx, vpX, vpY, vpW, vpH);
  }

  ctx.restore();
  ctx.restore();
}

const SYNTH_CHORDS: Record<string, number[]> = {
  t1: [261.63, 329.63, 392.0, 493.88],
  t2: [293.66, 369.99, 440.0, 523.25],
  t3: [220.0, 261.63, 329.63, 392.0],
  t4: [349.23, 440.0, 523.25, 659.25],
  hindi: [261.63, 329.63, 392.0, 440.0],
  bhojpuri: [293.66, 349.23, 440.0, 523.25],
  punjabi: [220.0, 293.66, 329.63, 440.0],
  english: [261.63, 311.13, 392.0, 466.16],
  dialogue: [196.0, 233.08, 293.66, 349.23],
  naat: [246.94, 293.66, 369.99, 440.0],
  qawwali: [220.0, 277.18, 329.63, 415.3],
};

function resolveExportChord(trackId: string): number[] {
  if (SYNTH_CHORDS[trackId]) return SYNTH_CHORDS[trackId];
  if (trackId.startsWith('hindi') || trackId.startsWith('gana')) return SYNTH_CHORDS.hindi;
  if (trackId.startsWith('bhojpuri')) return SYNTH_CHORDS.bhojpuri;
  if (trackId.startsWith('punjabi')) return SYNTH_CHORDS.punjabi;
  if (trackId.startsWith('english')) return SYNTH_CHORDS.english;
  if (trackId.startsWith('dialogue')) return SYNTH_CHORDS.dialogue;
  if (trackId.startsWith('naat')) return SYNTH_CHORDS.naat;
  if (trackId.startsWith('qawwali')) return SYNTH_CHORDS.qawwali;
  return SYNTH_CHORDS.t1;
}

export interface RenderedExportResult {
  downloadUrl: string;
  filename: string;
  thumbnailDataUrl: string;
  fileExt: string;
  isVideo: boolean;
}

export async function renderAndDownloadStudioExport(options: {
  state: EditorState;
  skipEditMode: boolean;
  totalDuration: number;
  onProgress: (pct: number, stageLabel: string) => void;
  signal?: AbortSignal;
}): Promise<RenderedExportResult> {
  const { state, skipEditMode, totalDuration, onProgress, signal } = options;
  const throwIfAborted = () => {
    if (signal?.aborted) {
      throw new DOMException('Export cancelled', 'AbortError');
    }
  };
  throwIfAborted();
  const now = new Date();
  const stamp = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
    '_',
    String(now.getHours()).padStart(2, '0'),
    String(now.getMinutes()).padStart(2, '0'),
    String(now.getSeconds()).padStart(2, '0'),
  ].join('');

  onProgress(4, 'Preparing media & audio tracks...');

  // Calculate exact full timeline duration (never clamp to 3s or 4s)
  const clipDuration = state.clips.reduce(
    (sum, c) => sum + Math.max(0.5, (c.trimEnd ?? 5) - (c.trimStart ?? 0)),
    0
  );
  const exportDuration = Math.max(0.5, totalDuration || clipDuration);

  const imagesMap = new Map<string, HTMLImageElement>();
  const animatedStickersMap = new Map<string, AnimatedStickerTimeline>();
  const videosByClipId = new Map<string, HTMLVideoElement>();
  const pipsById = new Map<string, HTMLVideoElement>();
  const tempObjectUrls: string[] = [];
  const pips = Array.isArray(state.pips) ? state.pips : state.pip ? [state.pip] : [];

  await Promise.all([
    ...state.clips.map(async (c) => {
      if (c.type === 'video') {
        const v = await loadHtmlVideoSafe(c.src, Boolean(c.muted || state.originalMuted || (state.originalVolume ?? 1) <= 0));
        if (v) videosByClipId.set(c.id, v);
      } else {
        const img = await loadHtmlImageSafe(c.src, tempObjectUrls);
        if (img) imagesMap.set(c.src, img);
      }
    }),
    ...pips.map(async (p) => {
      if (p.type === 'video') {
        const v = await loadHtmlVideoSafe(p.src, true);
        if (v) pipsById.set(p.id, v);
      } else {
        const loaded = await loadStickerAssetSafe(p.src, tempObjectUrls);
        if (loaded.img) imagesMap.set(p.src, loaded.img);
        if (loaded.animated) animatedStickersMap.set(p.src, loaded.animated);
      }
    }),
    ...state.stickers
      .filter((s) => Boolean(s.imageUri))
      .map(async (s) => {
        if (!s.imageUri) return;
        const loaded = await loadStickerAssetSafe(s.imageUri, tempObjectUrls);
        if (loaded.img) imagesMap.set(s.imageUri, loaded.img);
        if (loaded.animated) animatedStickersMap.set(s.imageUri, loaded.animated);
      }),
  ]);

  onProgress(10, 'Compositing studio canvas...');

  const hasMusicTracks =
    !skipEditMode &&
    ((Array.isArray(state.audioSegments) && state.audioSegments.length > 0) || Boolean(state.audioTrack));
  const hasAnimatedSticker =
    !skipEditMode &&
    state.stickers.some((s) => s.imageUri && animatedStickersMap.has(s.imageUri));
  const pipsList = Array.isArray(state.pips) ? state.pips : state.pip ? [state.pip] : [];
  const isVideoProject =
    state.clips.some((c) => c.type === 'video') ||
    state.clips.length > 1 ||
    hasMusicTracks ||
    hasAnimatedSticker ||
    (!skipEditMode &&
      (pipsList.some((p) => p.type === 'video') ||
        (Array.isArray(state.effectSegments) && state.effectSegments.length > 0) ||
        (Array.isArray(state.frameSegments) && state.frameSegments.length > 0) ||
        state.effectId !== 'none' ||
        state.animationId !== 'none' ||
        state.texts.some((t) => t.textAnim && t.textAnim !== 'none')));

  const isFourFive = state.aspectId === '4:5';
  const canvasW = isVideoProject ? 720 : 1080;
  const canvasH = isFourFive ? (isVideoProject ? 900 : 1350) : (isVideoProject ? 1280 : 1920);
  const canvas = document.createElement('canvas');
  canvas.width = canvasW;
  canvas.height = canvasH;
  const ctx = canvas.getContext('2d');

  const assets: DrawFrameContext = {
    state,
    skipEditMode,
    totalDuration: exportDuration,
    imagesMap,
    animatedStickersMap,
    videosByClipId,
    pipsById,
    includeWatermark: true,
  };

  // Draw crisp cover frame (with watermark) for thumbnail preview
  if (ctx) {
    try {
      const firstClip = state.clips[0];
      const firstVid = firstClip ? videosByClipId.get(firstClip.id) : undefined;
      if (firstVid && firstVid.readyState >= 2) {
        firstVid.currentTime = Math.min(firstVid.duration || 0, firstClip.trimStart || 0);
      }
    } catch {
      // Ignore video seek error
    }
    drawCompositionFrame(ctx, canvasW, canvasH, 0, assets);
  }

  let thumbnailDataUrl = state.clips[0]?.src || SAMPLE_IMAGES.lake;
  try {
    const thumbCanvas = document.createElement('canvas');
    thumbCanvas.width = 270;
    thumbCanvas.height = 480;
    const tCtx = thumbCanvas.getContext('2d');
    if (tCtx) {
      tCtx.drawImage(canvas, 0, 0, 270, 480);
      thumbnailDataUrl = thumbCanvas.toDataURL('image/jpeg', 0.78);
    }
  } catch {
    // Keep fallback src if external image tainted canvas
  }

  // Case A: Full-Duration Video + Mixed Audio Export via MediaRecorder (MP4 preferred -> VP8/Opus WebM)
  if (
    isVideoProject &&
    ctx &&
    typeof MediaRecorder !== 'undefined' &&
    typeof canvas.captureStream === 'function'
  ) {
    const preferredTypes = [
      'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
      'video/mp4',
      'video/webm;codecs=vp8,opus',
      'video/webm;codecs=vp9,opus',
      'video/webm',
    ];
    const mimeType = preferredTypes.find((mt) => MediaRecorder.isTypeSupported(mt)) || '';

    if (mimeType) {
      const cleanupCallbacks: Array<() => void> = [];
      let audioCtx: AudioContext | null = null;

      try {
        // Attach offscreen video elements to DOM during export so mobile GPU decoder paints real frames (prevents black video screen)
        if (typeof document !== 'undefined' && document.body) {
          videosByClipId.forEach((vid) => {
            try {
              if (!vid.isConnected) {
                vid.style.position = 'fixed';
                vid.style.left = '0px';
                vid.style.top = '0px';
                vid.style.width = '2px';
                vid.style.height = '2px';
                vid.style.opacity = '0.001';
                vid.style.pointerEvents = 'none';
                vid.style.zIndex = '-1';
                document.body.appendChild(vid);
                cleanupCallbacks.push(() => {
                  try { vid.remove(); } catch {}
                });
              }
            } catch {}
          });
        }
        onProgress(12, `Exporting 0:00 / ${formatClockMMSS(exportDuration)}...`);

        // 1. Setup Web Audio API Mixer -> MediaStreamDestination
        const AudioCtxCtor =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        let audioDest: MediaStreamAudioDestinationNode | null = null;
        const clipGainById = new Map<string, GainNode>();
        const activeHtmlAudios: Array<{
          audio: HTMLAudioElement;
          startTime: number;
          endTime: number;
          sourceStart: number;
        }> = [];

        if (AudioCtxCtor) {
          try {
            audioCtx = new AudioCtxCtor();
            if (audioCtx.state === 'suspended') {
              await audioCtx.resume().catch(() => {});
            }
            audioDest = audioCtx.createMediaStreamDestination();

            // Continuous ultra-low noise keepalive so MediaRecorder audio track stays synced over silent gaps
            const keepOsc = audioCtx.createOscillator();
            const keepGain = audioCtx.createGain();
            keepOsc.frequency.value = 180;
            keepGain.gain.value = 0.00001;
            keepOsc.connect(keepGain);
            keepGain.connect(audioDest);
            keepOsc.start();
            cleanupCallbacks.push(() => {
              try {
                keepOsc.stop();
                keepOsc.disconnect();
              } catch {
                // Ignore
              }
            });

            // Route Original Video Clip Audio into mixer
            const origEnabled = !state.originalMuted && (state.originalVolume ?? 1) > 0.01;
            if (origEnabled) {
              videosByClipId.forEach((vid, clipId) => {
                try {
                  vid.muted = false;
                  vid.volume = 1;
                  const srcNode = audioCtx!.createMediaElementSource(vid);
                  const gainNode = audioCtx!.createGain();
                  gainNode.gain.value = 0;
                  srcNode.connect(gainNode);
                  gainNode.connect(audioDest!);
                  clipGainById.set(clipId, gainNode);
                } catch {
                  // Ignore if video lacks audio stream or CORS
                }
              });
            }

            // Route Music Store / Uploaded Audio Segments into mixer
            const musicVol = !skipEditMode ? Math.max(0, Math.min(1.5, state.musicVolume ?? 0.8)) : 0;
            const resolvedSegments = !skipEditMode
              ? Array.isArray(state.audioSegments) && state.audioSegments.length > 0
                ? state.audioSegments
                : state.audioTrack
                ? [
                    {
                      id: state.audioTrack.id || 'aud-export',
                      track: state.audioTrack,
                      startTime: state.audioTrimStart ?? 0,
                      endTime: Math.max(0.5, state.audioTrimEnd ?? exportDuration),
                      sourceStart: 0,
                    },
                  ]
                : []
              : [];

            if (musicVol > 0.01 && resolvedSegments.length > 0) {
              const musicGain = audioCtx.createGain();
              musicGain.gain.value = musicVol;
              musicGain.connect(audioDest);
              const ctxStartAt = audioCtx.currentTime + 0.04;

              await Promise.all(
                resolvedSegments.map(async (seg) => {
                  const segStart = Math.max(0, seg.startTime || 0);
                  const rawEnd = seg.endTime || exportDuration;
                  const isFullTrack = resolvedSegments.length === 1 || rawEnd >= exportDuration - 1.5;
                  const segEnd = isFullTrack
                    ? exportDuration + 15
                    : Math.min(exportDuration + 15, Math.max(segStart + 0.2, rawEnd));
                  if (segEnd <= segStart) return;

                  const url = seg.track.objectUrl || seg.track.audioUrl || seg.track.previewUrl;
                  let scheduledRealAudio = false;

                  if (url) {
                    try {
                      const resp = await fetch(url);
                      if (resp.ok) {
                        const arr = await resp.arrayBuffer();
                        const decoded = await audioCtx!.decodeAudioData(arr);
                        const bufSrc = audioCtx!.createBufferSource();
                        bufSrc.buffer = decoded;
                        bufSrc.loop = true;
                        const offset =
                          decoded.duration > 0 ? Math.max(0, (seg.sourceStart || 0) % decoded.duration) : 0;
                        bufSrc.connect(musicGain);
                        bufSrc.start(ctxStartAt + segStart, offset);
                        bufSrc.stop(ctxStartAt + segEnd + 15);
                        scheduledRealAudio = true;
                        cleanupCallbacks.push(() => {
                          try {
                            bufSrc.stop();
                            bufSrc.disconnect();
                          } catch {
                            // Ignore
                          }
                        });
                      }
                    } catch {
                      // Fall back to HTMLAudio or chord synth
                    }

                    if (!scheduledRealAudio) {
                      try {
                        const audioEl = new Audio();
                        audioEl.crossOrigin = 'anonymous';
                        audioEl.src = url;
                        audioEl.loop = true;
                        audioEl.preload = 'auto';
                        const elSrc = audioCtx!.createMediaElementSource(audioEl);
                        elSrc.connect(musicGain);
                        activeHtmlAudios.push({
                          audio: audioEl,
                          startTime: segStart,
                          endTime: segEnd,
                          sourceStart: seg.sourceStart || 0,
                        });
                        scheduledRealAudio = true;
                        cleanupCallbacks.push(() => {
                          try {
                            audioEl.pause();
                          } catch {
                            // Ignore
                          }
                        });
                      } catch {
                        // Fall through to Music Store synth audio
                      }
                    }
                  }

                  if (!scheduledRealAudio && audioCtx) {
                    const chord = resolveExportChord(seg.track.id || 't1');
                    const sr = audioCtx.sampleRate || 44100;
                    const noteDur = 0.48;
                    const loopDur = chord.length * noteDur;
                    const loopBuf = audioCtx.createBuffer(1, Math.floor(sr * loopDur), sr);
                    const chData = loopBuf.getChannelData(0);
                    for (let nIdx = 0; nIdx < chord.length; nIdx += 1) {
                      const freq = chord[nIdx];
                      const startSample = Math.floor(nIdx * noteDur * sr);
                      const lenSamples = Math.floor(0.44 * sr);
                      for (let j = 0; j < lenSamples && startSample + j < chData.length; j += 1) {
                        const t = j / sr;
                        const env = t < 0.05 ? t / 0.05 : Math.max(0, 1 - (t - 0.05) / 0.39);
                        const phase = (t * freq) % 1;
                        const tri = 4 * Math.abs(phase - 0.5) - 1;
                        chData[startSample + j] = tri * env * 0.22;
                      }
                    }
                    const synthSrc = audioCtx.createBufferSource();
                    synthSrc.buffer = loopBuf;
                    synthSrc.loop = true;
                    synthSrc.connect(musicGain);
                    synthSrc.start(ctxStartAt + segStart);
                    synthSrc.stop(ctxStartAt + segEnd + 15);
                    cleanupCallbacks.push(() => {
                      try {
                        synthSrc.stop();
                        synthSrc.disconnect();
                      } catch {
                        // Ignore
                      }
                    });
                  }
                })
              );
            }
          } catch {
            audioDest = null;
          }
        }

        // 2. Combine Canvas Video Track + Mixed Audio Track into MediaRecorder
        const canvasStream = canvas.captureStream(30);
        const videoTracks = canvasStream.getVideoTracks();
        const combinedTracks: MediaStreamTrack[] = [...videoTracks];
        if (audioDest) {
          audioDest.stream.getAudioTracks().forEach((tr) => combinedTracks.push(tr));
        }
        const combinedStream = new MediaStream(combinedTracks);

        const chunks: BlobPart[] = [];
        const recorder = new MediaRecorder(combinedStream, {
          mimeType,
          videoBitsPerSecond: 3_000_000,
          audioBitsPerSecond: 192_000,
        });
        recorder.ondataavailable = (evt) => {
          if (evt.data && evt.data.size > 0) chunks.push(evt.data);
        };

        const startedAt = performance.now();
        let lastActiveClipId: string | null = null;
        let lastReportedSec = -1;
        let lastDrawMs = -1000;

        const syncVideosForTime = (tSec: number) => {
          const { clip: activeClip, relSec } = getClipAtTimelineSec(state.clips, tSec);
          const targetMediaTime = (activeClip.trimStart || 0) + relSec;

          videosByClipId.forEach((vid, cid) => {
            const gainNode = clipGainById.get(cid);
            if (cid === activeClip.id) {
              if (gainNode && audioCtx) {
                const targetVol =
                  !activeClip.muted && !state.originalMuted
                    ? Math.min(1.5, state.originalVolume ?? 1)
                    : 0;
                gainNode.gain.setTargetAtTime(targetVol, audioCtx.currentTime, 0.02);
              }
              try {
                vid.playbackRate = 1;
                const drift = Math.abs((vid.currentTime || 0) - targetMediaTime);
                if (lastActiveClipId !== cid || drift > 0.35) {
                  vid.currentTime = Math.min(vid.duration || targetMediaTime, targetMediaTime);
                }
                if (vid.paused) {
                  vid.play().catch(() => {});
                }
              } catch {
                // Ignore
              }
            } else {
              if (gainNode && audioCtx) {
                gainNode.gain.setTargetAtTime(0, audioCtx.currentTime, 0.02);
              }
              try {
                if (!vid.paused) vid.pause();
              } catch {
                // Ignore
              }
            }
          });
          lastActiveClipId = activeClip.id;

          pips.forEach((pip) => {
            if (pip.type !== 'video') return;
            const pipVid = pipsById.get(pip.id);
            if (!pipVid) return;
            const isActivePip =
              !skipEditMode && tSec >= (pip.startTime ?? 0) && tSec <= (pip.endTime ?? exportDuration);
            try {
              if (isActivePip) {
                if (pipVid.paused) {
                  pipVid.currentTime = Math.max(0, tSec - (pip.startTime ?? 0)) % Math.max(0.5, pipVid.duration || 10);
                  pipVid.play().catch(() => {});
                }
              } else if (!pipVid.paused) {
                pipVid.pause();
              }
            } catch {
              // Ignore
            }
          });

          activeHtmlAudios.forEach((entry) => {
            const shouldPlay = tSec >= entry.startTime && tSec <= entry.endTime;
            try {
              if (shouldPlay && entry.audio.paused) {
                const dur = entry.audio.duration;
                if (Number.isFinite(dur) && dur > 0) {
                  entry.audio.currentTime = (entry.sourceStart + (tSec - entry.startTime)) % dur;
                }
                entry.audio.play().catch(() => {});
              } else if (!shouldPlay && !entry.audio.paused) {
                entry.audio.pause();
              }
            } catch {
              // Ignore
            }
          });
        };

        // Prime initial frame & video play state at t = 0
        syncVideosForTime(0);
        drawCompositionFrame(ctx, canvasW, canvasH, 0, assets);

        const rawBlob = await new Promise<Blob>((resolve, reject) => {
          let finished = false;
          let rafId: number | null = null;
          let backupTimer: number | null = null;

          const clearLoops = () => {
            if (rafId !== null) window.cancelAnimationFrame(rafId);
            if (backupTimer !== null) window.clearInterval(backupTimer);
            rafId = null;
            backupTimer = null;
          };

          const abortHandler = () => {
            if (finished) return;
            finished = true;
            clearLoops();
            try {
              if (recorder.state !== 'inactive') recorder.stop();
            } catch {
              // Ignore
            }
            reject(new DOMException('Export cancelled', 'AbortError'));
          };

          if (signal) {
            if (signal.aborted) {
              abortHandler();
              return;
            }
            signal.addEventListener('abort', abortHandler, { once: true });
          }

          recorder.onerror = () => {
            clearLoops();
            signal?.removeEventListener('abort', abortHandler);
            reject(new Error('MediaRecorder error'));
          };
          recorder.onstop = () => {
            clearLoops();
            signal?.removeEventListener('abort', abortHandler);
            resolve(new Blob(chunks, { type: mimeType }));
          };

          recorder.start(250);

          const stepFrame = () => {
            if (finished) return;
            if (signal?.aborted) {
              abortHandler();
              return;
            }
            const nowMs = performance.now();
            const elapsedSec = Math.min(exportDuration, (nowMs - startedAt) / 1000);

            if (nowMs - lastDrawMs >= 28 || elapsedSec >= exportDuration) {
              lastDrawMs = nowMs;
              syncVideosForTime(elapsedSec);
              drawCompositionFrame(ctx, canvasW, canvasH, elapsedSec, assets);
              const vt = videoTracks[0] as MediaStreamTrack & { requestFrame?: () => void };
              if (vt && typeof vt.requestFrame === 'function') {
                vt.requestFrame();
              }
            }

            const floorSec = Math.floor(elapsedSec);
            if (floorSec !== lastReportedSec || elapsedSec >= exportDuration) {
              lastReportedSec = floorSec;
              const pct = Math.min(97, Math.max(12, Math.round(12 + (elapsedSec / exportDuration) * 85)));
              onProgress(
                pct,
                `Exporting ${formatClockMMSS(elapsedSec)} / ${formatClockMMSS(exportDuration)}...`
              );
            }

            if (elapsedSec >= exportDuration) {
              finished = true;
              const tailPump = window.setInterval(() => {
                try {
                  drawCompositionFrame(ctx, canvasW, canvasH, exportDuration, assets);
                  const vtTail = videoTracks[0] as MediaStreamTrack & { requestFrame?: () => void };
                  if (vtTail && typeof vtTail.requestFrame === 'function') vtTail.requestFrame();
                } catch {}
              }, 60);
              window.setTimeout(() => {
                window.clearInterval(tailPump);
                clearLoops();
                try {
                  if (recorder.state === 'recording') {
                    recorder.requestData();
                  }
                  if (recorder.state !== 'inactive') {
                    recorder.stop();
                  }
                } catch {
                  reject(new Error('Recorder stop failed'));
                }
              }, 900);
            } else {
              rafId = window.requestAnimationFrame(stepFrame);
            }
          };

          rafId = window.requestAnimationFrame(stepFrame);
          // Background-tab watchdog guarantees progress even if rAF pauses
          backupTimer = window.setInterval(() => {
            if (!finished) stepFrame();
          }, 120);
        });

        cleanupCallbacks.forEach((fn) => fn());
        videosByClipId.forEach((v) => {
          try {
            v.pause();
          } catch {
            // Ignore
          }
        });
        pipsById.forEach((v) => {
          try {
            v.pause();
          } catch {
            // Ignore
          }
        });
        if (audioCtx) {
          audioCtx.close().catch(() => {});
        }

        throwIfAborted();

        if (rawBlob.size > 0) {
          const totalDurationMs = Math.max(500, Math.round(exportDuration * 1000));
          const finalBlob = mimeType.includes('webm')
            ? await patchWebmDuration(rawBlob, totalDurationMs)
            : mimeType.includes('mp4')
            ? await patchMp4Duration(rawBlob, totalDurationMs)
            : rawBlob;
          const fileExt = mimeType.includes('mp4') ? 'mp4' : 'webm';
          const filename = `SocialIndia_Studio_${stamp}.${fileExt}`;
          const fallbackClipSrc = state.clips?.[0]?.src || '';
          const downloadUrl =
            finalBlob && finalBlob.size > 1024
              ? URL.createObjectURL(finalBlob)
              : fallbackClipSrc || URL.createObjectURL(finalBlob);
          onProgress(99, 'Downloading to phone gallery...');
          // triggerBrowserFileDownload(downloadUrl, filename);
          onProgress(100, 'Saved to Gallery & My Projects!');
          tempObjectUrls.forEach((u) => URL.revokeObjectURL(u));
          return {
            downloadUrl,
            filename,
            thumbnailDataUrl,
            fileExt,
            isVideo: true,
          };
        }
      } catch (err) {
        cleanupCallbacks.forEach((fn) => fn());
        videosByClipId.forEach((v) => {
          try {
            v.pause();
          } catch {
            // Ignore
          }
        });
        pipsById.forEach((v) => {
          try {
            v.pause();
          } catch {
            // Ignore
          }
        });
        if (audioCtx) {
          audioCtx.close().catch(() => {});
        }
        if (err instanceof DOMException && err.name === 'AbortError') {
          tempObjectUrls.forEach((u) => URL.revokeObjectURL(u));
          throw err;
        }
        // Fall through to high-resolution PNG render if MediaRecorder fails
      }
    }
  }

  // Case B: High-res Photo Export (already stamped with Royal Blue "Social India" bottom-right watermark)
  onProgress(68, 'Rendering final image...');
  let imageUrl = '';
  try {
    const pngBlob = await new Promise<Blob | null>((resolve) => {
      try {
        canvas.toBlob((b) => resolve(b), 'image/png', 0.95);
      } catch {
        resolve(null);
      }
    });
    if (pngBlob) {
      imageUrl = URL.createObjectURL(pngBlob);
    }
  } catch {
    imageUrl = '';
  }

  if (!imageUrl) {
    const fallbackSrc = state.clips[0]?.src || SAMPLE_IMAGES.lake;
    try {
      const resp = await fetch(fallbackSrc);
      const b = await resp.blob();
      imageUrl = URL.createObjectURL(b);
    } catch {
      imageUrl = fallbackSrc;
    }
  }

  tempObjectUrls.forEach((u) => URL.revokeObjectURL(u));
  const filename = `SocialIndia_Studio_${stamp}.png`;
  onProgress(96, 'Downloading to phone gallery...');
  // triggerBrowserFileDownload(imageUrl, filename);
  onProgress(100, 'Saved to Gallery & My Projects!');

  return {
    downloadUrl: imageUrl,
    filename,
    thumbnailDataUrl,
    fileExt: 'png',
    isVideo: false,
  };
}

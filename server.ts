import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import multer, { type FileFilterCallback } from 'multer';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';
const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');
const DIST_DIR = path.resolve(process.cwd(), 'dist');

const MAX_IMAGE_BYTES = 25 * 1024 * 1024; // 25 MB
const MAX_VIDEO_BYTES = 1024 * 1024 * 1024; // 1 GB

fs.mkdirSync(UPLOADS_DIR, { recursive: true });

interface MediaFormatInfo {
  mediaType: 'image' | 'video';
  ext: string;
  mimeType: string;
}

const MIME_TO_FORMAT: Record<string, MediaFormatInfo> = {
  'image/jpeg': { mediaType: 'image', ext: '.jpg', mimeType: 'image/jpeg' },
  'image/jpg': { mediaType: 'image', ext: '.jpg', mimeType: 'image/jpeg' },
  'image/png': { mediaType: 'image', ext: '.png', mimeType: 'image/png' },
  'image/webp': { mediaType: 'image', ext: '.webp', mimeType: 'image/webp' },
  'image/gif': { mediaType: 'image', ext: '.gif', mimeType: 'image/gif' },
  'image/heic': { mediaType: 'image', ext: '.heic', mimeType: 'image/heic' },
  'image/heif': { mediaType: 'image', ext: '.heif', mimeType: 'image/heif' },
  'video/mp4': { mediaType: 'video', ext: '.mp4', mimeType: 'video/mp4' },
  'video/quicktime': { mediaType: 'video', ext: '.mov', mimeType: 'video/quicktime' },
  'video/webm': { mediaType: 'video', ext: '.webm', mimeType: 'video/webm' },
  'video/x-matroska': { mediaType: 'video', ext: '.mkv', mimeType: 'video/x-matroska' },
  'video/3gpp': { mediaType: 'video', ext: '.3gp', mimeType: 'video/3gpp' },
};

const EXT_TO_FORMAT: Record<string, MediaFormatInfo> = {
  '.jpg': { mediaType: 'image', ext: '.jpg', mimeType: 'image/jpeg' },
  '.jpeg': { mediaType: 'image', ext: '.jpg', mimeType: 'image/jpeg' },
  '.png': { mediaType: 'image', ext: '.png', mimeType: 'image/png' },
  '.webp': { mediaType: 'image', ext: '.webp', mimeType: 'image/webp' },
  '.gif': { mediaType: 'image', ext: '.gif', mimeType: 'image/gif' },
  '.heic': { mediaType: 'image', ext: '.heic', mimeType: 'image/heic' },
  '.heif': { mediaType: 'image', ext: '.heif', mimeType: 'image/heif' },
  '.mp4': { mediaType: 'video', ext: '.mp4', mimeType: 'video/mp4' },
  '.mov': { mediaType: 'video', ext: '.mov', mimeType: 'video/quicktime' },
  '.webm': { mediaType: 'video', ext: '.webm', mimeType: 'video/webm' },
  '.mkv': { mediaType: 'video', ext: '.mkv', mimeType: 'video/x-matroska' },
  '.3gp': { mediaType: 'video', ext: '.3gp', mimeType: 'video/3gpp' },
};

function resolveMediaFormat(mimetype: string, originalName: string): MediaFormatInfo | null {
  const baseMime = mimetype.split(';')[0]?.trim().toLowerCase() ?? '';
  if (baseMime && baseMime !== 'application/octet-stream' && MIME_TO_FORMAT[baseMime]) {
    return MIME_TO_FORMAT[baseMime];
  }
  const ext = path.extname(originalName || '').toLowerCase();
  if (ext && EXT_TO_FORMAT[ext]) {
    return EXT_TO_FORMAT[ext];
  }
  return null;
}

function safeUnlink(filePath: string | undefined): void {
  if (!filePath) return;
  const resolved = path.resolve(filePath);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep)) return;
  fs.promises.unlink(resolved).catch(() => {});
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (_req, file, cb) => {
    const format = resolveMediaFormat(file.mimetype, file.originalname);
    const prefix = format?.mediaType ?? 'media';
    const ext = format?.ext ?? '.bin';
    const uniqueName = `${prefix}-${Date.now()}-${crypto.randomUUID()}${ext}`;
    cb(null, uniqueName);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: MAX_VIDEO_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb: FileFilterCallback) => {
    const format = resolveMediaFormat(file.mimetype, file.originalname);
    if (!format) {
      const err = new Error('Unsupported media format. Supported: JPG, JPEG, PNG, WEBP, GIF, MP4, MOV, WEBM.');
      (err as Error & { code?: string }).code = 'UNSUPPORTED_FORMAT';
      cb(err);
      return;
    }
    cb(null, true);
  },
});

async function startServer() {
  const app = express();
  app.set('trust proxy', true);

  // Ensure camera & microphone are allowed in iframe/WebView contexts
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Permissions-Policy', 'camera=(self), microphone=(self)');
    next();
  });

  app.use(express.json({ limit: '256kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, service: 'social-india-media' });
  });

  const SYSTEM_STATE_PATH = path.resolve(UPLOADS_DIR, 'social-india-system-state.json');

  interface ServerSupportTicketMessage {
    id: string;
    senderRole: 'user' | 'admin';
    senderName: string;
    text: string;
    screenshotUrl?: string;
    createdAt: string;
  }

  interface ServerSupportTicket {
    id: string;
    userId: string;
    userName: string;
    userCity?: string;
    topic: string;
    message: string;
    screenshotUrl?: string;
    status: 'open' | 'replied' | 'resolved';
    createdAt: string;
    updatedAt: string;
    replies: ServerSupportTicketMessage[];
  }

  interface ServerAdminConfig {
    bannerEnabled: boolean;
    bannerText: string;
    bannerTone: 'update' | 'maintenance';
    callMode: 'hd' | 'fallback';
    updatedAt: string;
  }

  interface ServerSystemState {
    config: ServerAdminConfig;
    tickets: ServerSupportTicket[];
  }

  const DEFAULT_SYSTEM_STATE: ServerSystemState = {
    config: {
      bannerEnabled: false,
      bannerText: 'New Social India Update Available! Enjoy faster HD calls & 3D stickers.',
      bannerTone: 'update',
      callMode: 'hd',
      updatedAt: new Date().toISOString(),
    },
    tickets: [],
  };

  let systemStateCache: ServerSystemState | null = null;

  const readSystemState = async (): Promise<ServerSystemState> => {
    if (systemStateCache) return systemStateCache;
    try {
      const raw = await fs.promises.readFile(SYSTEM_STATE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as Partial<ServerSystemState>;
      systemStateCache = {
        config: {
          ...DEFAULT_SYSTEM_STATE.config,
          ...(parsed.config ?? {}),
          bannerEnabled: Boolean(parsed.config?.bannerEnabled),
          bannerTone: parsed.config?.bannerTone === 'maintenance' ? 'maintenance' : 'update',
          callMode: parsed.config?.callMode === 'fallback' ? 'fallback' : 'hd',
          bannerText:
            typeof parsed.config?.bannerText === 'string' && parsed.config.bannerText.trim()
              ? parsed.config.bannerText.trim()
              : DEFAULT_SYSTEM_STATE.config.bannerText,
        },
        tickets: Array.isArray(parsed.tickets) ? parsed.tickets : [],
      };
    } catch {
      systemStateCache = {
        config: { ...DEFAULT_SYSTEM_STATE.config },
        tickets: [],
      };
    }
    return systemStateCache;
  };

  const writeSystemState = async (next: ServerSystemState): Promise<void> => {
    systemStateCache = next;
    try {
      await fs.promises.writeFile(SYSTEM_STATE_PATH, JSON.stringify(next, null, 2), 'utf8');
    } catch {
      // Ignore non-fatal disk write error
    }
  };

  app.get('/api/system/config', async (_req: Request, res: Response) => {
    const state = await readSystemState();
    res.json({ config: state.config });
  });

  app.put('/api/admin/config', async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Partial<ServerAdminConfig>;
    const state = await readSystemState();
    const nextConfig: ServerAdminConfig = {
      bannerEnabled:
        typeof body.bannerEnabled === 'boolean' ? body.bannerEnabled : state.config.bannerEnabled,
      bannerText:
        typeof body.bannerText === 'string' && body.bannerText.trim()
          ? body.bannerText.trim().slice(0, 220)
          : state.config.bannerText,
      bannerTone: body.bannerTone === 'maintenance' ? 'maintenance' : body.bannerTone === 'update' ? 'update' : state.config.bannerTone,
      callMode: body.callMode === 'fallback' ? 'fallback' : body.callMode === 'hd' ? 'hd' : state.config.callMode,
      updatedAt: new Date().toISOString(),
    };
    await writeSystemState({ ...state, config: nextConfig });
    res.json({ config: nextConfig });
  });

  app.get('/api/support-tickets', async (req: Request, res: Response) => {
    const state = await readSystemState();
    const isAdminQuery = req.query.admin === 'true';
    const userId = typeof req.query.userId === 'string' ? req.query.userId.trim() : '';
    const userName = typeof req.query.userName === 'string' ? req.query.userName.trim().toLowerCase() : '';

    if (isAdminQuery) {
      res.json({ tickets: state.tickets });
      return;
    }

    const filtered = state.tickets.filter((t) => {
      if (userId && t.userId === userId) return true;
      if (userName && t.userName.trim().toLowerCase() === userName) return true;
      return false;
    });
    res.json({ tickets: filtered });
  });

  app.post('/api/support-tickets', async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Partial<ServerSupportTicket>;
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    const userName = typeof body.userName === 'string' ? body.userName.trim() : 'Social India User';
    const userId = typeof body.userId === 'string' && body.userId.trim() ? body.userId.trim() : `usr_${userName.toLowerCase().replace(/[^a-z0-9]+/g, '.')}`;
    if (!message) {
      res.status(400).json({ error: 'Support message is required.' });
      return;
    }

    const state = await readSystemState();
    const now = new Date().toISOString();
    const ticket: ServerSupportTicket = {
      id:
        typeof body.id === 'string' && body.id.trim()
          ? body.id.trim()
          : `tkt_${Date.now()}_${crypto.randomUUID().slice(0, 6)}`,
      userId,
      userName: userName.slice(0, 80),
      userCity: typeof body.userCity === 'string' ? body.userCity.trim().slice(0, 80) : '',
      topic:
        typeof body.topic === 'string' && body.topic.trim()
          ? body.topic.trim().slice(0, 100)
          : 'General Support',
      message: message.slice(0, 2000),
      screenshotUrl:
        typeof body.screenshotUrl === 'string' && body.screenshotUrl.trim()
          ? body.screenshotUrl.trim().slice(0, 500000)
          : undefined,
      status: 'open',
      createdAt: now,
      updatedAt: now,
      replies: [],
    };
    const nextTickets = [ticket, ...state.tickets].slice(0, 200);
    await writeSystemState({ ...state, tickets: nextTickets });
    res.status(201).json({ ticket });
  });

  app.post('/api/support-tickets/:id/reply', async (req: Request, res: Response) => {
    const ticketId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const body = (req.body ?? {}) as {
      text?: unknown;
      senderRole?: unknown;
      senderName?: unknown;
      screenshotUrl?: unknown;
    };
    const text = typeof body.text === 'string' ? body.text.trim() : '';
    if (!text) {
      res.status(400).json({ error: 'Reply text is required.' });
      return;
    }

    const state = await readSystemState();
    const idx = state.tickets.findIndex((t) => t.id === ticketId);
    if (idx === -1) {
      res.status(404).json({ error: 'Support ticket not found.' });
      return;
    }

    const senderRole = body.senderRole === 'user' ? 'user' : 'admin';
    const senderName =
      typeof body.senderName === 'string' && body.senderName.trim()
        ? body.senderName.trim().slice(0, 80)
        : senderRole === 'admin'
        ? 'Faiyazul Ali (Admin)'
        : state.tickets[idx].userName;

    const reply: ServerSupportTicketMessage = {
      id: `rep_${Date.now()}_${crypto.randomUUID().slice(0, 6)}`,
      senderRole,
      senderName,
      text: text.slice(0, 2000),
      screenshotUrl:
        typeof body.screenshotUrl === 'string' && body.screenshotUrl.trim()
          ? body.screenshotUrl.trim().slice(0, 500000)
          : undefined,
      createdAt: new Date().toISOString(),
    };

    const existing = state.tickets[idx];
    const updatedTicket: ServerSupportTicket = {
      ...existing,
      status: senderRole === 'admin' ? 'replied' : 'open',
      updatedAt: reply.createdAt,
      replies: [...existing.replies, reply],
    };

    const nextTickets = [...state.tickets];
    nextTickets[idx] = updatedTicket;
    await writeSystemState({ ...state, tickets: nextTickets });
    res.json({ ticket: updatedTicket });
  });

  app.patch('/api/support-tickets/:id/status', async (req: Request, res: Response) => {
    const ticketId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const body = (req.body ?? {}) as { status?: unknown };
    const status =
      body.status === 'resolved' || body.status === 'replied' || body.status === 'open'
        ? body.status
        : null;
    if (!status) {
      res.status(400).json({ error: 'Invalid ticket status.' });
      return;
    }

    const state = await readSystemState();
    const idx = state.tickets.findIndex((t) => t.id === ticketId);
    if (idx === -1) {
      res.status(404).json({ error: 'Support ticket not found.' });
      return;
    }

    const updatedTicket: ServerSupportTicket = {
      ...state.tickets[idx],
      status,
      updatedAt: new Date().toISOString(),
    };
    const nextTickets = [...state.tickets];
    nextTickets[idx] = updatedTicket;
    await writeSystemState({ ...state, tickets: nextTickets });
    res.json({ ticket: updatedTicket });
  });

  const ALLOWED_TRANSLATE_LANGUAGES: Record<string, string> = {
    hi: 'Hindi (Devanagari script)',
    en: 'English',
    ur: 'Urdu (Nastaliq / Urdu script)',
    bho: 'Bhojpuri (Devanagari script)',
    bn: 'Bengali (Bengali script)',
    ta: 'Tamil (Tamil script)',
    te: 'Telugu (Telugu script)',
    mr: 'Marathi (Devanagari script)',
    gu: 'Gujarati (Gujarati script)',
    pa: 'Punjabi (Gurmukhi script)',
    ar: 'Arabic (Arabic script)',
    es: 'Spanish',
  };

  let cachedGeminiClient: GoogleGenAI | null = null;
  const getGeminiClient = (): GoogleGenAI | null => {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) return null;
    if (!cachedGeminiClient) {
      cachedGeminiClient = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });
    }
    return cachedGeminiClient;
  };

  app.post('/api/translate', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Translation requires a Gemini API key in Settings > Secrets.',
        code: 'MISSING_API_KEY',
      });
      return;
    }

    const body = (req.body ?? {}) as {
      text?: unknown;
      texts?: unknown;
      targetLang?: unknown;
      targetName?: unknown;
    };

    const langCode =
      typeof body.targetLang === 'string' ? body.targetLang.trim().toLowerCase() : '';
    const resolvedLanguage = ALLOWED_TRANSLATE_LANGUAGES[langCode];
    if (!resolvedLanguage) {
      res.status(400).json({
        error: 'Unsupported target language.',
        code: 'INVALID_LANGUAGE',
      });
      return;
    }

    try {
      if (Array.isArray(body.texts)) {
        const cleanTexts = body.texts
          .filter((item): item is string => typeof item === 'string')
          .map((item) => item.trim())
          .filter(Boolean)
          .slice(0, 25);

        if (cleanTexts.length === 0) {
          res.json({ translations: [] });
          return;
        }

        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: JSON.stringify(cleanTexts),
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            systemInstruction: `You are a real-time chat translator for Social India. Translate every string in the input JSON array naturally and accurately into ${resolvedLanguage}. Preserve emojis, slang warmth, and proper names. If an item is already naturally written in ${resolvedLanguage}, return a clean natural phrasing or keep it concise in ${resolvedLanguage}. Return ONLY a JSON array of translated strings of the exact same length and order.`,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
        });

        const rawJson = (response.text ?? '[]').trim();
        let parsed: unknown;
        try {
          parsed = JSON.parse(rawJson);
        } catch {
          parsed = [];
        }
        const translations = Array.isArray(parsed)
          ? cleanTexts.map((_, idx) =>
              typeof parsed[idx] === 'string' ? parsed[idx].trim() : ''
            )
          : [];
        res.json({ translations });
        return;
      }

      const text = typeof body.text === 'string' ? body.text.trim() : '';
      if (!text) {
        res.status(400).json({
          error: 'No message text provided for translation.',
          code: 'EMPTY_TEXT',
        });
        return;
      }

      const clipped = text.slice(0, 1500);
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: clipped,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction: `You are a real-time chat translator. Translate the user's chat message naturally and concisely into ${resolvedLanguage}. Preserve emojis and tone. Output ONLY the translated text with no quotes, labels, or explanations.`,
        },
      });

      const translatedText = (response.text ?? '').trim();
      res.json({ translatedText });
    } catch (err: unknown) {
      const apiErr = err as { status?: number; message?: string };
      const status = typeof apiErr?.status === 'number' && apiErr.status >= 400 ? apiErr.status : 502;
      res.status(status).json({
        error: apiErr?.message || 'Unable to translate message right now.',
        code: 'TRANSLATION_ERROR',
      });
    }
  });

  app.post('/api/upload', (req: Request, res: Response) => {
    upload.single('media')(req, res, (err: unknown) => {
      if (err) {
        const uploadErr = err as Error & { code?: string };
        if (uploadErr.code === 'LIMIT_FILE_SIZE') {
          res.status(413).json({
            error: 'File size exceeds the 1 GB maximum limit.',
            code: 'FILE_TOO_LARGE',
          });
          return;
        }
        if (uploadErr.code === 'UNSUPPORTED_FORMAT') {
          res.status(415).json({
            error: uploadErr.message,
            code: 'UNSUPPORTED_FORMAT',
          });
          return;
        }
        res.status(400).json({
          error: uploadErr.message || 'Media upload failed.',
          code: 'UPLOAD_ERROR',
        });
        return;
      }

      const file = req.file;
      if (!file) {
        res.status(400).json({
          error: 'No media file received.',
          code: 'NO_FILE',
        });
        return;
      }

      const resolvedPath = path.resolve(file.path);
      if (!resolvedPath.startsWith(UPLOADS_DIR + path.sep)) {
        safeUnlink(resolvedPath);
        res.status(400).json({
          error: 'Invalid upload destination.',
          code: 'INVALID_PATH',
        });
        return;
      }

      const format = resolveMediaFormat(file.mimetype, file.originalname);
      if (!format) {
        safeUnlink(resolvedPath);
        res.status(415).json({
          error: 'Unsupported media format.',
          code: 'UNSUPPORTED_FORMAT',
        });
        return;
      }

      if (format.mediaType === 'image' && file.size > MAX_IMAGE_BYTES) {
        safeUnlink(resolvedPath);
        res.status(413).json({
          error: 'Image size exceeds the 25 MB limit.',
          code: 'FILE_TOO_LARGE',
        });
        return;
      }

      if (file.size === 0) {
        safeUnlink(resolvedPath);
        res.status(400).json({
          error: 'Uploaded media file is empty.',
          code: 'EMPTY_FILE',
        });
        return;
      }

      res.status(201).json({
        url: `/api/media/${encodeURIComponent(file.filename)}`,
        filename: file.filename,
        mimeType: format.mimeType,
        size: file.size,
        mediaType: format.mediaType,
      });
    });
  });

  app.get('/api/media/:filename', async (req: Request, res: Response) => {
    const rawParam = req.params.filename;
    const filename = Array.isArray(rawParam) ? rawParam[0] : rawParam;

    if (!filename || !/^[a-zA-Z0-9_-]+\.[a-z0-9]{2,5}$/.test(filename)) {
      res.status(400).json({ error: 'Invalid media filename.' });
      return;
    }

    const resolvedPath = path.resolve(UPLOADS_DIR, filename);
    if (!resolvedPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(403).json({ error: 'Access denied.' });
      return;
    }

    const ext = path.extname(filename).toLowerCase();
    const format = EXT_TO_FORMAT[ext];
    if (!format) {
      res.status(415).json({ error: 'Unsupported media format.' });
      return;
    }

    try {
      const stat = await fs.promises.stat(resolvedPath);
      if (!stat.isFile()) {
        res.status(404).json({ error: 'Media not found.' });
        return;
      }

      const fileSize = stat.size;
      res.setHeader('Content-Type', format.mimeType);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');

      const rangeHeader = req.headers.range;
      if (rangeHeader) {
        const match = /^bytes=(\d+)-(\d*)$/.exec(rangeHeader);
        if (!match) {
          res.status(416).setHeader('Content-Range', `bytes */${fileSize}`).end();
          return;
        }
        const start = Number(match[1]);
        const end = match[2] ? Math.min(Number(match[2]), fileSize - 1) : fileSize - 1;
        if (Number.isNaN(start) || Number.isNaN(end) || start >= fileSize || start > end) {
          res.status(416).setHeader('Content-Range', `bytes */${fileSize}`).end();
          return;
        }

        res.status(206);
        res.setHeader('Content-Range', `bytes ${start}-${end}/${fileSize}`);
        res.setHeader('Content-Length', String(end - start + 1));
        fs.createReadStream(resolvedPath, { start, end }).pipe(res);
        return;
      }

      res.status(200);
      res.setHeader('Content-Length', String(fileSize));
      fs.createReadStream(resolvedPath).pipe(res);
    } catch {
      res.status(404).json({ error: 'Media not found.' });
    }
  });

  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(DIST_DIR));
    app.get('*', (req: Request, res: Response, next: NextFunction) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      res.sendFile(path.join(DIST_DIR, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Social India server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();

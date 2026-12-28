export interface ChatTranslateLanguage {
  code: string;
  name: string;
  nativeName: string;
  pillLabel: string;
  badgeLabel: string;
  isRtl?: boolean;
}

export const CHAT_TRANSLATE_LANGUAGES: ChatTranslateLanguage[] = [
  { code: 'hi', name: 'Hindi', nativeName: 'हिंदी', pillLabel: 'Hindi (हिंदी)', badgeLabel: 'हिंदी' },
  { code: 'en', name: 'English', nativeName: 'English', pillLabel: 'English', badgeLabel: 'English' },
  { code: 'ur', name: 'Urdu', nativeName: 'اردو', pillLabel: 'Urdu (اردو)', badgeLabel: 'اردو', isRtl: true },
  { code: 'bho', name: 'Bhojpuri', nativeName: 'भोजपुरी', pillLabel: 'Bhojpuri (भोजपुरी)', badgeLabel: 'भोजपुरी' },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা', pillLabel: 'Bengali (বাংলা)', badgeLabel: 'বাংলা' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', pillLabel: 'Tamil (தமிழ்)', badgeLabel: 'தமிழ்' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', pillLabel: 'Telugu (తెలుగు)', badgeLabel: 'తెలుగు' },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी', pillLabel: 'Marathi (मराठी)', badgeLabel: 'मराठी' },
  { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી', pillLabel: 'Gujarati (ગુજરાતી)', badgeLabel: 'ગુજરાતી' },
  { code: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', pillLabel: 'Punjabi (ਪੰਜਾਬੀ)', badgeLabel: 'ਪੰਜਾਬੀ' },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية', pillLabel: 'Arabic (العربية)', badgeLabel: 'العربية', isRtl: true },
  { code: 'es', name: 'Spanish', nativeName: 'Español', pillLabel: 'Spanish', badgeLabel: 'Spanish' },
];

export function getChatTranslateLanguage(code: string): ChatTranslateLanguage {
  return (
    CHAT_TRANSLATE_LANGUAGES.find((l) => l.code === code) ?? CHAT_TRANSLATE_LANGUAGES[0]
  );
}

export function hasTranslatableContent(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return false;
  return /[\p{L}\p{N}]/u.test(trimmed);
}

const translationCache = new Map<string, string>();

function makeCacheKey(targetLang: string, text: string): string {
  return `${targetLang}::${text.trim()}`;
}

export function getCachedChatTranslation(targetLang: string, text: string): string | null {
  const trimmed = text.trim();
  if (!trimmed) return null;
  return translationCache.get(makeCacheKey(targetLang, trimmed)) ?? null;
}

export function setCachedChatTranslation(
  targetLang: string,
  text: string,
  translated: string
): void {
  const trimmed = text.trim();
  const cleanOut = translated.trim();
  if (!trimmed || !cleanOut) return;
  if (translationCache.size > 400) {
    const firstKey = translationCache.keys().next().value;
    if (firstKey) translationCache.delete(firstKey);
  }
  translationCache.set(makeCacheKey(targetLang, trimmed), cleanOut);
}

export async function translateChatText(
  text: string,
  targetLang: string,
  signal?: AbortSignal
): Promise<string> {
  const trimmed = text.trim();
  if (!trimmed || !hasTranslatableContent(trimmed)) {
    return '';
  }

  const cached = getCachedChatTranslation(targetLang, trimmed);
  if (cached) return cached;

  const lang = getChatTranslateLanguage(targetLang);
  const res = await fetch('/api/translate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal,
    body: JSON.stringify({
      text: trimmed,
      targetLang: lang.code,
      targetName: lang.pillLabel,
    }),
  });

  const data = (await res.json().catch(() => ({}))) as {
    translatedText?: string;
    error?: string;
  };

  if (!res.ok) {
    throw new Error(data.error || 'Translation request failed.');
  }

  const translated = (data.translatedText ?? '').trim();
  if (translated) {
    setCachedChatTranslation(lang.code, trimmed, translated);
  }
  return translated;
}

export async function translateChatBatch(
  texts: string[],
  targetLang: string,
  signal?: AbortSignal
): Promise<Record<string, string>> {
  const lang = getChatTranslateLanguage(targetLang);
  const results: Record<string, string> = {};
  const missing: string[] = [];
  const seenMissing = new Set<string>();

  for (const raw of texts) {
    const trimmed = raw.trim();
    if (!trimmed || !hasTranslatableContent(trimmed)) continue;
    const cached = getCachedChatTranslation(lang.code, trimmed);
    if (cached) {
      results[trimmed] = cached;
    } else if (!seenMissing.has(trimmed)) {
      seenMissing.add(trimmed);
      missing.push(trimmed);
    }
  }

  if (missing.length === 0) {
    return results;
  }

  const res = await fetch('/api/translate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal,
    body: JSON.stringify({
      texts: missing.slice(0, 25),
      targetLang: lang.code,
      targetName: lang.pillLabel,
    }),
  });

  const data = (await res.json().catch(() => ({}))) as {
    translations?: string[];
    error?: string;
  };

  if (!res.ok) {
    throw new Error(data.error || 'Batch translation request failed.');
  }

  const list = Array.isArray(data.translations) ? data.translations : [];
  missing.slice(0, 25).forEach((sourceText, index) => {
    const translated = typeof list[index] === 'string' ? list[index].trim() : '';
    if (translated) {
      setCachedChatTranslation(lang.code, sourceText, translated);
      results[sourceText] = translated;
    }
  });

  return results;
}

import { LANGUAGE_OPTIONS } from '../data/initialData';
import { AppLanguage } from '../types';

function resolveIntlLocale(language: AppLanguage): string {
  return LANGUAGE_OPTIONS.find((opt) => opt.code === language)?.intlLocale || 'en-IN';
}

function isIndicDevanagari(language: AppLanguage): boolean {
  return (
    language === 'hi' ||
    language === 'bho' ||
    language === 'mai' ||
    language === 'mag' ||
    language === 'sa'
  );
}

export function formatPostTimestamp(
  createdAt: string | number | undefined,
  fallbackTime: string,
  language: AppLanguage,
  nowMs: number = Date.now()
): string {
  if (createdAt === undefined || createdAt === null || createdAt === '') {
    return fallbackTime;
  }

  const parsedDate =
    typeof createdAt === 'number' ? new Date(createdAt) : new Date(createdAt);
  const timestamp = parsedDate.getTime();
  if (Number.isNaN(timestamp)) {
    return fallbackTime;
  }

  const diffMs = Math.max(0, nowMs - timestamp);
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHr = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHr / 24);

  const locale = resolveIntlLocale(language);
  const nowDate = new Date(nowMs);
  const isSameDay =
    parsedDate.getFullYear() === nowDate.getFullYear() &&
    parsedDate.getMonth() === nowDate.getMonth() &&
    parsedDate.getDate() === nowDate.getDate();
  const isSameYear = parsedDate.getFullYear() === nowDate.getFullYear();

  const useHindiUnits = isIndicDevanagari(language);

  let relativePart: string;
  if (diffSec < 60) {
    relativePart = useHindiUnits ? 'अभी' : 'Just now';
  } else if (diffMin < 60) {
    relativePart = useHindiUnits ? `${diffMin} मि. पहले` : `${diffMin}m ago`;
  } else if (diffHr < 24) {
    relativePart = useHindiUnits ? `${diffHr} घं. पहले` : `${diffHr}h ago`;
  } else if (diffDay < 7) {
    relativePart = useHindiUnits ? `${diffDay} दिन पहले` : `${diffDay}d ago`;
  } else {
    relativePart = parsedDate.toLocaleDateString(locale, {
      month: 'short',
      day: 'numeric',
    });
  }

  let exactPart: string;
  if (isSameDay && diffMin >= 60) {
    exactPart = parsedDate.toLocaleTimeString(locale, {
      hour: 'numeric',
      minute: '2-digit',
    });
  } else {
    exactPart = parsedDate.toLocaleString(locale, {
      month: 'short',
      day: 'numeric',
      ...(isSameYear ? {} : { year: 'numeric' }),
      hour: 'numeric',
      minute: '2-digit',
    });
  }

  return `${relativePart} • ${exactPart}`;
}

export function formatExactDateTitle(
  createdAt: string | number | undefined,
  language: AppLanguage
): string | undefined {
  if (!createdAt) return undefined;
  const date = typeof createdAt === 'number' ? new Date(createdAt) : new Date(createdAt);
  if (Number.isNaN(date.getTime())) return undefined;
  const locale = resolveIntlLocale(language);
  return date.toLocaleString(locale, {
    dateStyle: 'full',
    timeStyle: 'short',
  });
}

export function formatLiveMessageTime(
  timestamp: number,
  fallbackTime: string,
  language: AppLanguage
): string {
  if (!timestamp || Number.isNaN(timestamp)) return fallbackTime;
  const intlLocale = resolveIntlLocale(language);
  try {
    return new Date(timestamp).toLocaleTimeString(intlLocale, {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return fallbackTime;
  }
}

import { ChangeEvent, FormEvent, ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  Ban,
  BarChart2,
  Bell,
  BellOff,
  BookmarkCheck,
  BookmarkPlus,
  Camera,
  Check,
  CheckCheck,
  CheckCircle2,
  CheckSquare,
  ChevronRight,
  Contact,
  Copy,
  CornerUpLeft,
  Download,
  ExternalLink,
  FileText,
  Film,
  FolderOpen,
  Image as ImageIcon,
  Languages,
  LayoutGrid,
  MapPin,
  MessageSquare,
  Mic,
  MoreVertical,
  Palette,
  Paperclip,
  Pause,
  Pencil,
  Phone,
  Play,
  Plus,
  RefreshCw,
  Search,
  Send,
  Share2,
  ShieldAlert,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Upload,
  User as UserIcon,
  UserPlus,
  Users,
  Video,
  X,
} from 'lucide-react';
import {
  COMMUNITY_SUGGESTED_PROFILES,
  LANGUAGE_OPTIONS,
  deriveUsername,
  formatINR,
  getAvatarColor,
  getInitial,
} from '../data/initialData';
import {
  CHAT_THEMES_STORAGE_KEY,
  getChatThemePreset,
  loadStoredChatThemes,
  saveStoredChatThemes,
} from '../data/chatThemes';
import { DESI_STICKER_PACKS, StickerItem } from '../data/emojiAndGifCatalog';
import { useLanguage } from '../i18n/LanguageContext';
import {
  AppLanguage,
  CallMode,
  ChatMessage,
  ChatMessageTranslation,
  ChatReplyQuote,
  ChatRoomThemeConfig,
  ChatThemePresetId,
  Friend,
  MarketplaceChatContext,
  MediaAttachment,
  MediaVisualEdits,
  RecycleBinMessageItem,
} from '../types';
import {
  CHAT_TRANSLATE_LANGUAGES,
  getCachedChatTranslation,
  getChatTranslateLanguage,
  hasTranslatableContent,
  translateChatBatch,
  translateChatText,
} from '../utils/chatTranslation';
import {
  GALLERY_ACCEPT,
  isSupportedImageFile,
  isSupportedVideoFile,
} from '../utils/cameraStream';
import { prepareChatPhotoFile } from '../utils/imageCanvas';
import {
  blobToDataUrl,
  captureVideoPoster,
  compressImageToDataUrl,
  getMediaFromIndexedDB,
  loadAppStateFromIndexedDB,
  saveAppStateToIndexedDB,
  saveDataUrlToIndexedDB,
  saveMediaToIndexedDB,
  usePersistentMedia,
} from '../utils/mediaPersistence';
import { ActiveCallSession, CallOverlayModal } from './CallOverlayModal';
import { ChatRecycleBinModal, ChatThemePickerModal } from './ChatThemeAndRecycleModals';
import { EmojiGifPicker, MediaAttachmentPreview, insertTextAtCursor } from './EmojiGifPicker';
import { FeedVideoPlayer } from './FeedVideoPlayer';
import { LiveCameraModal } from './LiveCameraModal';
import { PhotoLightboxModal } from './PhotoLightboxModal';
import { ResilientImage } from './ResilientImage';
import { UserAvatar } from './UserAvatar';
import { MediaEditorModal, MediaEditorResult } from './editor/MediaEditorModal';

interface ChatViewProps {
  currentUserName: string;
  messages: ChatMessage[];
  friends: Friend[];
  initialRoomId?: string;
  marketplaceContext?: MarketplaceChatContext | null;
  mutedRooms?: string[];
  blockedUsers?: string[];
  recycleBinItems?: RecycleBinMessageItem[];
  onRoomChange?: (roomId: string) => void;
  onBackToMarketplace?: (itemId: string) => void;
  onDismissMarketplaceContext?: () => void;
  onSendMessage: (
    roomId: string,
    text: string,
    attachment?: MediaAttachment,
    replyTo?: ChatReplyQuote,
    translation?: ChatMessageTranslation
  ) => void;
  onUpdateMessageTranslations?: (updates: Record<string, ChatMessageTranslation>) => void;
  onOpenFollowPeople: () => void;
  onOpenUserProfile?: (userName: string) => void;
  onToggleMuteRoom?: (roomId: string, personName: string) => void;
  onClearRoomMessages?: (roomId: string, personName: string) => void;
  onDeleteMarkedMessages?: (roomId: string, messageIds: string[]) => void;
  onRestoreRecycleItem?: (roomId: string, messageId: string) => void;
  onDeleteRecycleItemForever?: (roomId: string, messageId: string) => void;
  onEmptyRecycleBin?: (roomId: string) => void;
  onBlockAndReportUser?: (personName: string, reason: string) => void;
  onUnblockUser?: (personName: string) => void;
  onShowToast?: (message: string) => void;
  callMode?: CallMode;
}

interface FriendThreadItem {
  roomId: string;
  name: string;
  lastMessage: ChatMessage | null;
  city?: string;
}

type BlockReasonKey = 'spam' | 'harassment' | 'fake' | 'other';
type SharedMediaTab = 'photos' | 'videos' | 'files';

type PendingChatMedia =
  | {
      kind: 'photo' | 'video' | 'file';
      file: File;
      previewUrl: string;
      posterUrl?: string;
      caption: string;
      isHd: boolean;
      mediaEdits?: MediaVisualEdits;
    }
  | {
      kind: 'contact';
      contactName: string;
      contactPhone?: string;
      contactCity: string;
      contactHandle: string;
      caption: string;
    };

interface PhoneContactItem {
  id: string;
  name: string;
  phone: string;
  city?: string;
  handle?: string;
  source?: 'device' | 'saved' | 'directory';
}

interface NativeContactEntry {
  name?: string[];
  tel?: string[];
}

interface NavigatorWithContacts extends Navigator {
  contacts?: {
    select: (
      properties: ('name' | 'tel' | 'email' | 'address' | 'icon')[],
      options?: { multiple?: boolean }
    ) => Promise<NativeContactEntry[]>;
  };
}

const PHONE_CONTACTS_STORAGE_KEY = 'msa_phone_contacts';

const DEFAULT_INDIAN_PHONE_CONTACTS: PhoneContactItem[] = [
  { id: 'pc-anjali', name: 'Anjali Verma', phone: '+91 98204 51234', city: 'वाराणसी', source: 'directory' },
  { id: 'pc-rahul', name: 'Rahul Sharma', phone: '+91 98112 74589', city: 'मुंबई', source: 'directory' },
  { id: 'pc-amit', name: 'Amit Kumar', phone: '+91 94152 38910', city: 'लखनऊ', source: 'directory' },
  { id: 'pc-sneha', name: 'Sneha Gupta', phone: '+91 98290 67421', city: 'जयपुर', source: 'directory' },
  { id: 'pc-vikram', name: 'Vikram Singh', phone: '+91 99104 82315', city: 'नई दिल्ली', source: 'directory' },
  { id: 'pc-priya', name: 'Priya Nair', phone: '+91 97451 63920', city: 'इंदौर', source: 'directory' },
  { id: 'pc-arjun', name: 'Arjun Mehta', phone: '+91 98223 41785', city: 'पुणे', source: 'directory' },
  { id: 'pc-kavita', name: 'Kavita Joshi', phone: '+91 98331 54092', city: 'अहमदाबाद', source: 'directory' },
  { id: 'pc-rohan', name: 'Rohan Deshmukh', phone: '+91 97654 12890', city: 'नागपुर', source: 'directory' },
  { id: 'pc-neha', name: 'Neha Kulkarni', phone: '+91 98185 29476', city: 'पुणे', source: 'directory' },
  { id: 'pc-siddharth', name: 'Siddharth Rao', phone: '+91 98450 61238', city: 'बेंगलुरु', source: 'directory' },
  { id: 'pc-meera', name: 'Meera Krishnan', phone: '+91 98401 73915', city: 'चेन्नई', source: 'directory' },
  { id: 'pc-aditya', name: 'Aditya Tiwari', phone: '+91 99342 50817', city: 'पटना', source: 'directory' },
  { id: 'pc-pooja', name: 'Pooja Malhotra', phone: '+91 98156 42089', city: 'चंडीगढ़', source: 'directory' },
  { id: 'pc-karan', name: 'Karan Kapoor', phone: '+91 98103 87412', city: 'गुरुग्राम', source: 'directory' },
  { id: 'pc-divya', name: 'Divya Iyer', phone: '+91 98952 19463', city: 'कोच्चि', source: 'directory' },
  { id: 'pc-rajesh', name: 'Rajesh Yadav', phone: '+91 94310 76543', city: 'गया', source: 'directory' },
  { id: 'pc-sunita', name: 'Sunita Devi', phone: '+91 96502 88419', city: 'कानपुर', source: 'directory' },
];

function normalizePhoneInput(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim();
}

function sanitizeTelHref(phone: string): string {
  return phone.replace(/[^\d+]/g, '');
}

function generateDeterministicIndianPhone(seedName: string): string {
  let hash = 0;
  for (let i = 0; i < seedName.length; i += 1) {
    hash = (hash * 31 + seedName.charCodeAt(i)) >>> 0;
  }
  const firstDigit = ['9', '8', '7', '9'][hash % 4];
  const part1 = String(1000 + (hash % 8999)).padStart(4, '0');
  const part2 = String(10000 + ((hash >> 5) % 89999)).padStart(5, '0');
  return `+91 ${firstDigit}${part1} ${part2}`;
}

function loadSavedPhoneContacts(): PhoneContactItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(PHONE_CONTACTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is PhoneContactItem =>
        Boolean(item && typeof item.name === 'string' && typeof item.phone === 'string')
    );
  } catch {
    return [];
  }
}

function savePhoneContactsToStorage(contacts: PhoneContactItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PHONE_CONTACTS_STORAGE_KEY, JSON.stringify(contacts));
  } catch {
    // Ignore storage quota restrictions
  }
  void saveAppStateToIndexedDB(PHONE_CONTACTS_STORAGE_KEY, contacts);
}

function parseVCardContacts(vcfText: string): PhoneContactItem[] {
  const cards = vcfText.split(/BEGIN:VCARD/i).slice(1);
  const results: PhoneContactItem[] = [];
  cards.forEach((card, idx) => {
    const fnMatch = card.match(/^FN(?:;[^:]*)?:(.+)$/im);
    const nMatch = card.match(/^N(?:;[^:]*)?:([^;\r\n]*);([^;\r\n]*)/im);
    const telMatches = Array.from(card.matchAll(/^TEL(?:;[^:]*)?:(.+)$/gim));
    const parsedName =
      fnMatch?.[1]?.trim() ||
      [nMatch?.[2]?.trim(), nMatch?.[1]?.trim()].filter(Boolean).join(' ').trim();
    const firstPhone = telMatches[0]?.[1]?.trim() || '';
    if (parsedName && firstPhone) {
      results.push({
        id: `vcf-${Date.now()}-${idx}`,
        name: parsedName,
        phone: normalizePhoneInput(firstPhone),
        handle: deriveUsername(parsedName),
        source: 'device',
      });
    }
  });
  return results;
}

function downloadContactVCard(name: string, phone: string, city?: string): void {
  if (typeof document === 'undefined') return;
  const cleanName = name.replace(/[\r\n]/g, ' ').trim() || 'Contact';
  const cleanPhone = phone.replace(/[\r\n]/g, ' ').trim();
  const cleanCity = (city || '').replace(/[\r\n]/g, ' ').trim();
  const lines = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `FN:${cleanName}`,
    ...(cleanPhone ? [`TEL;TYPE=CELL:${cleanPhone}`] : []),
    ...(cleanCity ? [`ADR;TYPE=HOME:;;${cleanCity};;;India`] : []),
    'END:VCARD',
  ];
  const blob = new Blob([lines.join('\r\n')], { type: 'text/vcard;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${cleanName.replace(/[^a-zA-Z0-9\u0900-\u097F_-]+/g, '_')}.vcf`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1200);
}

function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

interface ChatContactOverride {
  customName?: string;
  avatarUrl?: string;
  // === START: CHAT ===
  customAboutStatus?: string;
  // === END: CHAT ===
}

const CHAT_CONTACT_OVERRIDES_KEY = 'social_india_chat_contact_overrides_v1';

const AVATAR_HEX_PALETTE = [
  '#1877F2',
  '#0F766E',
  '#1D4ED8',
  '#B45309',
  '#334155',
  '#0369A1',
];

function loadChatContactOverrides(): Record<string, ChatContactOverride> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(CHAT_CONTACT_OVERRIDES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object'
      ? (parsed as Record<string, ChatContactOverride>)
      : {};
  } catch {
    return {};
  }
}

function saveChatContactOverrides(
  overrides: Record<string, ChatContactOverride>
): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      CHAT_CONTACT_OVERRIDES_KEY,
      JSON.stringify(overrides)
    );
  } catch {
    // Ignore storage quota errors
  }
  void saveAppStateToIndexedDB(CHAT_CONTACT_OVERRIDES_KEY, overrides);
}

function createInitialAvatarDataUrl(name: string): string {
  if (typeof document === 'undefined') return '';
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const code = name.trim().charCodeAt(0) || 0;
  const bgHex = AVATAR_HEX_PALETTE[code % AVATAR_HEX_PALETTE.length];

  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, bgHex);
  grad.addColorStop(1, '#0F172A');
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, size, size);

  ctx.globalAlpha = 0.22;
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  ctx.globalAlpha = 1;

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 220px Inter, system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(getInitial(name), size / 2, size / 2 + 12);

  return canvas.toDataURL('image/png');
}

async function fileToAvatarDataUrl(
  file: File | Blob,
  maxSize = 480
): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Failed to load avatar image'));
      image.src = objectUrl;
    });

    const w = img.naturalWidth || img.width || maxSize;
    const h = img.naturalHeight || img.height || maxSize;
    const scale = Math.min(1, maxSize / Math.max(w, h));
    const targetW = Math.max(1, Math.round(w * scale));
    const targetH = Math.max(1, Math.round(h * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context unavailable');
    }
    ctx.drawImage(img, 0, 0, targetW, targetH);
    return canvas.toDataURL('image/jpeg', 0.86);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function ChatPhotoBubbleMedia({
  attachment,
  onOpenLightbox,
  compactGrid = false,
}: {
  attachment: MediaAttachment;
  onOpenLightbox: (url: string, caption: string) => void;
  compactGrid?: boolean;
}) {
  const { resolvedSrc } = usePersistentMedia(
    attachment.url,
    attachment.localMediaId,
    attachment.posterUrl
  );
  const label = attachment.fileName || attachment.label || 'Photo';

  if (!resolvedSrc) {
    return (
      <div
        className={`${
          compactGrid ? 'w-full h-full' : 'w-48 h-36'
        } rounded-xl bg-slate-200 dark:bg-[#242429] animate-pulse flex items-center justify-center`}
      >
        <ImageIcon className="w-6 h-6 text-slate-400" />
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => onOpenLightbox(resolvedSrc, label)}
      className={`block overflow-hidden rounded-xl cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1877F2] ${
        compactGrid ? 'w-full h-full' : 'max-w-[240px]'
      }`}
    >
      <ResilientImage
        src={resolvedSrc}
        alt={label}
        className={
          compactGrid
            ? 'w-full h-full object-cover group-hover:scale-105 transition-transform duration-300'
            : 'w-full max-h-56 object-cover rounded-xl'
        }
      />
    </button>
  );
}

function ChatFileAttachmentCard({
  attachment,
  isSentBubble = false,
  downloadLabel,
  subText,
}: {
  attachment: MediaAttachment;
  isSentBubble?: boolean;
  downloadLabel: string;
  subText?: string;
}) {
  const { resolvedSrc } = usePersistentMedia(attachment.url, attachment.localMediaId);
  const displayName = attachment.fileName || attachment.label || 'Document';
  const sizeLabel = formatFileSize(attachment.fileSize);
  const ext = displayName.includes('.')
    ? displayName.split('.').pop()?.toUpperCase().slice(0, 5) || 'FILE'
    : 'FILE';

  return (
    <div
      className={`flex items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 ${
        isSentBubble
          ? 'bg-white/15 text-white border border-white/20'
          : 'bg-white/80 dark:bg-[#282E3D] text-[#1F1F1F] dark:text-[#E8EAED] border border-[rgba(66,133,244,0.18)]'
      }`}
    >
      <div className="flex items-center gap-2.5 min-w-0 flex-1">
        <div
          className={`w-9 h-9 rounded-lg flex flex-col items-center justify-center shrink-0 text-[9px] font-extrabold ${
            isSentBubble
              ? 'bg-white/20 text-white'
              : 'bg-[#1877F2]/10 text-[#1877F2] dark:text-[#60A5FA]'
          }`}
        >
          <FileText className="w-4 h-4" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs sm:text-sm font-semibold truncate">{displayName}</p>
          <p
            className={`text-[11px] truncate tabular-nums ${
              isSentBubble ? 'text-white/80' : 'text-slate-500 dark:text-[#B0B3B8]'
            }`}
          >
            {[ext, sizeLabel, subText].filter(Boolean).join(' · ')}
          </p>
        </div>
      </div>

      {resolvedSrc && (
        <a
          href={resolvedSrc}
          download={displayName}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${downloadLabel}: ${displayName}`}
          title={downloadLabel}
          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
            isSentBubble
              ? 'bg-white/20 hover:bg-white/30 text-white'
              : 'bg-slate-200/70 dark:bg-[#2A2A30] hover:bg-slate-300 dark:hover:bg-[#3A3A42] text-slate-700 dark:text-[#E4E6EB]'
          }`}
        >
          <Download className="w-4 h-4" />
        </a>
      )}
    </div>
  );
}

function ChatContactBubbleCard({
  attachment,
  isSentBubble = false,
  contactCardLabel,
  callLabel,
  saveLabel,
  savedLabel,
  isSaved = false,
  onSaveContact,
  onViewProfile,
}: {
  attachment: MediaAttachment;
  isSentBubble?: boolean;
  contactCardLabel: string;
  callLabel: string;
  saveLabel: string;
  savedLabel: string;
  isSaved?: boolean;
  onSaveContact?: (name: string, phone: string, city?: string) => void;
  onViewProfile?: (name: string) => void;
}) {
  const name = attachment.contactName || attachment.label || 'Contact';
  const phone =
    attachment.contactPhone?.trim() || generateDeterministicIndianPhone(name);
  const telHref = `tel:${sanitizeTelHref(phone)}`;
  const city = attachment.contactCity || '';

  return (
    <div
      className={`w-[245px] sm:w-[265px] rounded-xl p-3 space-y-2.5 ${
        isSentBubble
          ? 'bg-white/15 text-white border border-white/20'
          : 'bg-white/80 dark:bg-[#282E3D] text-[#1F1F1F] dark:text-[#E8EAED] border border-[rgba(66,133,244,0.18)]'
      }`}
    >
      <div
        onClick={() => onViewProfile?.(name)}
        role={onViewProfile ? 'button' : undefined}
        tabIndex={onViewProfile ? 0 : undefined}
        onKeyDown={(e) => {
          if (onViewProfile && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            onViewProfile(name);
          }
        }}
        className={`flex items-center gap-2.5 min-w-0 ${
          onViewProfile ? 'cursor-pointer group' : ''
        }`}
      >
        <div
          className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm shrink-0 ${getAvatarColor(
            name
          )}`}
        >
          {getInitial(name)}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-bold uppercase tracking-wider opacity-75">
            {contactCardLabel}
          </p>
          <p className="text-sm font-bold truncate group-hover:underline">{name}</p>
          <p className="text-xs font-semibold tabular-nums flex items-center gap-1 opacity-95 truncate">
            <Phone className="w-3 h-3 shrink-0" />
            <span className="truncate">{phone}</span>
          </p>
          {city && (
            <p className="text-[11px] opacity-75 truncate">{city}</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-1.5 pt-1.5 border-t border-current/15">
        <a
          href={telHref}
          className={`min-h-[34px] px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 truncate ${
            isSentBubble
              ? 'bg-white text-[#1877F2] hover:bg-white/90'
              : 'bg-emerald-600 hover:bg-emerald-700 text-white'
          }`}
        >
          <Phone className="w-3.5 h-3.5 shrink-0" />
          <span>{callLabel}</span>
        </a>

        <button
          type="button"
          onClick={() => onSaveContact?.(name, phone, city)}
          className={`min-h-[34px] px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 truncate ${
            isSentBubble
              ? 'bg-white/20 hover:bg-white/30 text-white'
              : isSaved
              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
              : 'bg-white dark:bg-[#242429] hover:bg-slate-200/70 dark:hover:bg-[#32323A] text-slate-800 dark:text-[#E4E6EB]'
          }`}
        >
          {isSaved ? (
            <BookmarkCheck className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <BookmarkPlus className="w-3.5 h-3.5 shrink-0" />
          )}
          <span>{isSaved ? savedLabel : saveLabel}</span>
        </button>
      </div>
    </div>
  );
}

// === START: CHAT ===
const POLL_VOTES_STORAGE_KEY = 'social_india_chat_poll_votes_v1';

function loadSavedPollVotes(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(POLL_VOTES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, string>) : {};
  } catch {
    return {};
  }
}

function savePollVotesToStorage(votes: Record<string, string>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(POLL_VOTES_STORAGE_KEY, JSON.stringify(votes));
  } catch {
    // Ignore storage quota errors
  }
}

function formatVoiceDuration(seconds?: number): string {
  const safe = Math.max(0, Math.floor(seconds || 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

interface PendingVoiceNote {
  blob: Blob;
  url: string;
  durationSec: number;
  waveform: number[];
  mimeType: string;
}

interface SpeechRecognitionAlternativeLike {
  transcript?: string;
}

interface SpeechRecognitionResultLike {
  isFinal?: boolean;
  0?: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results?: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionInstanceLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstanceLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

const DEFAULT_VOICE_WAVEFORM = [
  32, 58, 84, 46, 92, 68, 40, 78, 95, 52, 64, 88, 44, 72, 60, 48, 80, 38,
];

function ChatVoiceBubble({
  messageId,
  attachment,
  isSentBubble,
  isPlaying,
  progressRatio,
  playAria,
  pauseAria,
  voiceLabel,
  onTogglePlay,
}: {
  messageId: string;
  attachment: MediaAttachment;
  isSentBubble: boolean;
  isPlaying: boolean;
  progressRatio: number;
  playAria: string;
  pauseAria: string;
  voiceLabel: string;
  onTogglePlay: (messageId: string, audioSrc: string, durationSec: number) => void;
}) {
  const { resolvedSrc } = usePersistentMedia(attachment.url, attachment.localMediaId);
  const bars =
    attachment.waveform && attachment.waveform.length > 0
      ? attachment.waveform
      : DEFAULT_VOICE_WAVEFORM;
  const durationSec = Math.max(1, attachment.durationSec || 1);
  const effectiveSrc = resolvedSrc || attachment.url || '';

  return (
    <div
      className={`w-[235px] sm:w-[260px] rounded-xl px-2.5 py-2 flex items-center gap-2.5 ${
        isSentBubble
          ? 'bg-white/15 text-white border border-white/20'
          : 'bg-white/80 dark:bg-[#282E3D] text-[#1F1F1F] dark:text-[#E8EAED] border border-[rgba(66,133,244,0.18)]'
      }`}
    >
      <button
        type="button"
        disabled={!effectiveSrc}
        onClick={() => {
          if (effectiveSrc) {
            onTogglePlay(messageId, effectiveSrc, durationSec);
          }
        }}
        aria-label={isPlaying ? pauseAria : playAria}
        className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-transform active:scale-95 cursor-pointer disabled:opacity-50 ${
          isSentBubble
            ? 'bg-white text-[#1877F2] hover:bg-white/90 shadow-xs'
            : 'bg-[#1877F2] text-white hover:bg-[#166FE5] shadow-xs'
        }`}
      >
        {isPlaying ? (
          <Pause className="w-4 h-4 fill-current" />
        ) : (
          <Play className="w-4 h-4 fill-current translate-x-[1px]" />
        )}
      </button>

      <div className="min-w-0 flex-1 space-y-1">
        <div
          aria-hidden="true"
          className="h-6 flex items-center gap-[3px]"
        >
          {bars.map((pct, idx) => {
            const barProgress = (idx + 1) / bars.length;
            const isActiveBar = isPlaying
              ? barProgress <= Math.max(0.06, progressRatio)
              : false;
            return (
              <span
                key={idx}
                style={{ height: `${Math.max(22, Math.min(100, pct))}%` }}
                className={`flex-1 rounded-full transition-colors duration-150 ${
                  isSentBubble
                    ? isActiveBar
                      ? 'bg-white'
                      : 'bg-white/50'
                    : isActiveBar
                    ? 'bg-[#1877F2]'
                    : 'bg-slate-300 dark:bg-[#3A3A44]'
                }`}
              />
            );
          })}
        </div>
        <div className="flex items-center justify-between text-[11px] font-semibold tabular-nums opacity-85">
          <span className="truncate">{voiceLabel}</span>
          <span>{formatVoiceDuration(durationSec)}</span>
        </div>
      </div>
    </div>
  );
}

function ChatLocationBubble({
  attachment,
  isSentBubble,
  badgeLabel,
  openMapLabel,
}: {
  attachment: MediaAttachment;
  isSentBubble: boolean;
  badgeLabel: string;
  openMapLabel: string;
}) {
  const lat = attachment.latitude ?? 25.5941;
  const lng = attachment.longitude ?? 85.1376;
  const mapUrl = `https://www.google.com/maps?q=${encodeURIComponent(`${lat},${lng}`)}`;

  return (
    <div
      className={`w-[245px] sm:w-[265px] rounded-xl overflow-hidden ${
        isSentBubble
          ? 'bg-white/15 text-white border border-white/20'
          : 'bg-white/80 dark:bg-[#282E3D] text-[#1F1F1F] dark:text-[#E8EAED] border border-[rgba(66,133,244,0.18)]'
      }`}
    >
      <div
        className={`relative h-24 w-full flex items-center justify-center overflow-hidden ${
          isSentBubble
            ? 'bg-gradient-to-br from-emerald-400/35 via-sky-500/30 to-indigo-600/35'
            : 'bg-gradient-to-br from-emerald-50 via-sky-50 to-indigo-100 dark:from-emerald-950/50 dark:via-slate-900 dark:to-indigo-950/60'
        }`}
      >
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-30 bg-[radial-gradient(circle_at_center,_currentColor_1px,_transparent_1px)] [background-size:14px_14px]"
        />
        <div className="relative flex flex-col items-center gap-1">
          <span className="w-10 h-10 rounded-full bg-[#E41E3F] text-white shadow-lg flex items-center justify-center ring-4 ring-white/40">
            <MapPin className="w-5 h-5" />
          </span>
        </div>
        <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-black/55 text-white text-[10px] font-bold tracking-wide">
          {badgeLabel}
        </span>
      </div>

      <div className="p-2.5 space-y-2">
        <div className="min-w-0">
          <p className="text-xs sm:text-sm font-bold truncate">
            {attachment.locationLabel || badgeLabel}
          </p>
          <p className="text-[11px] opacity-80 tabular-nums truncate">
            {lat.toFixed(4)}° N, {lng.toFixed(4)}° E
          </p>
        </div>
        <a
          href={mapUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={`min-h-[34px] px-2.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 w-full transition-colors ${
            isSentBubble
              ? 'bg-white text-[#1877F2] hover:bg-white/90'
              : 'bg-[#1877F2] hover:bg-[#166FE5] text-white'
          }`}
        >
          <span>{openMapLabel}</span>
          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
        </a>
      </div>
    </div>
  );
}

function ChatPollBubble({
  messageId,
  attachment,
  isSentBubble,
  selectedOptionId,
  voteHint,
  totalVotesLabel,
  onVote,
}: {
  messageId: string;
  attachment: MediaAttachment;
  isSentBubble: boolean;
  selectedOptionId?: string;
  voteHint: string;
  totalVotesLabel: (count: number) => string;
  onVote: (messageId: string, optionId: string) => void;
}) {
  const options = attachment.pollOptions || [];
  const totalVotes =
    options.reduce((sum, opt) => sum + opt.votes, 0) + (selectedOptionId ? 1 : 0);

  return (
    <div
      className={`w-[250px] sm:w-[275px] rounded-xl p-3 space-y-2.5 ${
        isSentBubble
          ? 'bg-white/15 text-white border border-white/20'
          : 'bg-white/80 dark:bg-[#282E3D] text-[#1F1F1F] dark:text-[#E8EAED] border border-[rgba(66,133,244,0.18)]'
      }`}
    >
      <div className="flex items-start gap-2">
        <BarChart2 className="w-4 h-4 shrink-0 mt-0.5 opacity-90" />
        <p className="text-sm font-bold leading-snug break-words">
          {attachment.pollQuestion || attachment.label || 'Poll'}
        </p>
      </div>

      <div className="space-y-1.5">
        {options.map((opt) => {
          const isChosen = selectedOptionId === opt.id;
          const votes = opt.votes + (isChosen ? 1 : 0);
          const pct = totalVotes > 0 ? Math.round((votes / totalVotes) * 100) : 0;

          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onVote(messageId, opt.id)}
              className={`relative w-full min-h-[38px] px-2.5 py-1.5 rounded-lg overflow-hidden text-left border transition-all cursor-pointer ${
                isSentBubble
                  ? isChosen
                    ? 'border-white bg-white/25'
                    : 'border-white/25 bg-white/10 hover:bg-white/20'
                  : isChosen
                  ? 'border-[#1877F2] bg-[#1877F2]/10'
                  : 'border-slate-200 dark:border-[#2E2E36] bg-white dark:bg-[#141418] hover:bg-slate-100 dark:hover:bg-[#222228]'
              }`}
            >
              {totalVotes > 0 && (
                <span
                  aria-hidden="true"
                  style={{ width: `${pct}%` }}
                  className={`absolute inset-y-0 left-0 transition-all duration-300 ${
                    isSentBubble ? 'bg-white/20' : 'bg-[#1877F2]/15'
                  }`}
                />
              )}
              <span className="relative z-10 flex items-center justify-between gap-2 text-xs font-semibold">
                <span className="inline-flex items-center gap-1.5 min-w-0">
                  {isChosen && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                  <span className="truncate">{opt.text}</span>
                </span>
                <span className="tabular-nums opacity-85 shrink-0">{pct}%</span>
              </span>
            </button>
          );
        })}
      </div>

      <p className="text-[11px] opacity-80 flex items-center justify-between tabular-nums">
        <span>{voteHint}</span>
        <span className="font-semibold">{totalVotesLabel(totalVotes)}</span>
      </p>
    </div>
  );
}

function ChatInviteBubble({
  attachment,
  isSentBubble,
  badgeLabel,
  headline,
  copyLabel,
  onCopyInvite,
}: {
  attachment: MediaAttachment;
  isSentBubble: boolean;
  badgeLabel: string;
  headline: string;
  copyLabel: string;
  onCopyInvite: (inviteUrl: string) => void;
}) {
  const inviteUrl =
    attachment.inviteUrl ||
    (typeof window !== 'undefined' ? window.location.origin : 'https://socialindia.app');

  return (
    <div
      className={`w-[245px] sm:w-[270px] rounded-xl overflow-hidden ${
        isSentBubble
          ? 'bg-white/15 text-white border border-white/20'
          : 'bg-white/80 dark:bg-[#282E3D] text-[#1F1F1F] dark:text-[#E8EAED] border border-[rgba(66,133,244,0.18)]'
      }`}
    >
      <div className="px-3 py-2.5 bg-gradient-to-r from-[#FF7A00] via-[#E11D48] to-[#1877F2] text-white flex items-center gap-2">
        <span className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center shrink-0">
          <UserPlus className="w-4 h-4" />
        </span>
        <div className="min-w-0">
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-white/90">
            {badgeLabel}
          </p>
          <p className="text-xs sm:text-sm font-extrabold truncate">{headline}</p>
        </div>
      </div>
      <div className="p-2.5 space-y-2">
        {attachment.invitedBy && (
          <p className="text-[11px] opacity-80 truncate">
            {attachment.invitedBy} · Social India
          </p>
        )}
        <button
          type="button"
          onClick={() => onCopyInvite(inviteUrl)}
          className={`min-h-[34px] px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 w-full transition-colors cursor-pointer ${
            isSentBubble
              ? 'bg-white text-[#1877F2] hover:bg-white/90'
              : 'bg-[#1877F2] hover:bg-[#166FE5] text-white'
          }`}
        >
          <Copy className="w-3.5 h-3.5 shrink-0" />
          <span>{copyLabel}</span>
        </button>
      </div>
    </div>
  );
}
// === END: CHAT ===

function getDirectRoomId(userName: string): string {
  if (userName === 'Rahul Sharma') return 'rahul';
  if (userName === 'Anjali Verma') return 'anjali';
  return `dm:${userName}`;
}

function getPersonNameFromRoomId(roomId: string): string {
  if (roomId === 'rahul') return 'Rahul Sharma';
  if (roomId === 'anjali') return 'Anjali Verma';
  if (roomId.startsWith('dm:')) return roomId.slice(3);
  return roomId;
}

function formatLiveMessageTime(
  timestamp: number,
  fallbackTime: string,
  language: AppLanguage
): string {
  if (!timestamp || Number.isNaN(timestamp)) return fallbackTime;
  const intlLocale =
    LANGUAGE_OPTIONS.find((opt) => opt.code === language)?.intlLocale || 'en-IN';
  try {
    return new Date(timestamp).toLocaleTimeString(intlLocale, {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return fallbackTime;
  }
}

function highlightTextMatch(
  text: string,
  query: string,
  isSentBubble: boolean
): ReactNode {
  const trimmed = query.trim();
  if (!trimmed) return text;
  const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`(${escaped})`, 'gi');
  const parts = text.split(regex);
  if (parts.length <= 1) return text;

  const lowerQuery = trimmed.toLowerCase();
  return parts.map((part, idx) =>
    part.toLowerCase() === lowerQuery ? (
      <mark
        key={`${idx}-${part}`}
        className={`rounded px-0.5 font-semibold ${
          isSentBubble
            ? 'bg-amber-300 text-slate-900'
            : 'bg-amber-200 dark:bg-amber-500/40 text-slate-900 dark:text-white'
        }`}
      >
        {part}
      </mark>
    ) : (
      part
    )
  );
}

export function ChatView({
  currentUserName,
  messages,
  friends,
  initialRoomId = 'community',
  marketplaceContext = null,
  mutedRooms = [],
  blockedUsers = [],
  recycleBinItems = [],
  onRoomChange,
  onBackToMarketplace,
  onDismissMarketplaceContext,
  onSendMessage,
  onUpdateMessageTranslations,
  onOpenFollowPeople,
  onOpenUserProfile,
  onToggleMuteRoom,
  onClearRoomMessages,
  onDeleteMarkedMessages,
  onRestoreRecycleItem,
  onDeleteRecycleItemForever,
  onEmptyRecycleBin,
  onBlockAndReportUser,
  onUnblockUser,
  onShowToast,
  callMode = 'hd',
}: ChatViewProps) {
  const { language, t } = useLanguage();
  const [activeRoom, setActiveRoom] = useState<string>(initialRoomId);
  const activeMarketplaceContext =
    marketplaceContext &&
    marketplaceContext.fromMarketplace &&
    marketplaceContext.roomId === activeRoom
      ? marketplaceContext
      : null;
  // === START: CHAT ===
  const [isCommunityRoomOpen, setIsCommunityRoomOpen] = useState(false);
  // === END: CHAT ===
  const [draft, setDraft] = useState('');
  const [isTranslateActive, setIsTranslateActive] = useState(false);
  const [translateTargetLang, setTranslateTargetLang] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('msa_chat_translate_lang');
      if (saved && CHAT_TRANSLATE_LANGUAGES.some((l) => l.code === saved)) {
        return saved;
      }
    } catch {
      // Ignore storage errors
    }
    return 'hi';
  });
  const [liveTranslatedDraft, setLiveTranslatedDraft] = useState('');
  const [isTranslatingDraft, setIsTranslatingDraft] = useState(false);
  const [translateNotice, setTranslateNotice] = useState<string | null>(null);
  const attemptedMsgTranslationsRef = useRef<Set<string>>(new Set());
  const [activeCall, setActiveCall] = useState<ActiveCallSession | null>(null);
  const [isChatMenuOpen, setIsChatMenuOpen] = useState(false);
  const [isChatSearchOpen, setIsChatSearchOpen] = useState(false);
  const [chatSearchQuery, setChatSearchQuery] = useState('');
  const [isClearConfirmOpen, setIsClearConfirmOpen] = useState(false);
  const [isMarkMode, setIsMarkMode] = useState(false);
  const [markedMessageIds, setMarkedMessageIds] = useState<string[]>([]);
  const [isBlockModalOpen, setIsBlockModalOpen] = useState(false);
  const [blockReason, setBlockReason] = useState<BlockReasonKey>('spam');
  const [isSharedMediaOpen, setIsSharedMediaOpen] = useState(false);
  const [sharedMediaTab, setSharedMediaTab] = useState<SharedMediaTab>('photos');
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);
  const [pendingMedia, setPendingMedia] = useState<PendingChatMedia | null>(null);
  const [isAttachMenuOpen, setIsAttachMenuOpen] = useState(false);
  const [isEmojiPickerOpen, setIsEmojiPickerOpen] = useState(false);
  const [isCameraCaptureOpen, setIsCameraCaptureOpen] = useState(false);
  const [isContactPickerOpen, setIsContactPickerOpen] = useState(false);
  const [contactSearchQuery, setContactSearchQuery] = useState('');
  const [savedPhoneContacts, setSavedPhoneContacts] = useState<PhoneContactItem[]>(() =>
    loadSavedPhoneContacts()
  );
  const [isAddingManualContact, setIsAddingManualContact] = useState(false);
  const [manualContactName, setManualContactName] = useState('');
  const [manualContactPhone, setManualContactPhone] = useState('');
  const [manualContactError, setManualContactError] = useState('');
  const [isPreviewEditorOpen, setIsPreviewEditorOpen] = useState(false);
  const [contactOverrides, setContactOverrides] = useState<
    Record<string, ChatContactOverride>
  >(() => loadChatContactOverrides());
  const [isAvatarModalOpen, setIsAvatarModalOpen] = useState(false);
  const [isAvatarEditorOpen, setIsAvatarEditorOpen] = useState(false);
  const [avatarEditorSrc, setAvatarEditorSrc] = useState<string | null>(null);
  const [isNameEditModalOpen, setIsNameEditModalOpen] = useState(false);
  const [editingNameValue, setEditingNameValue] = useState('');
  // === START: CHAT ===
  const [editingAboutValue, setEditingAboutValue] = useState('');
  // === END: CHAT ===
  const [lightboxMedia, setLightboxMedia] = useState<{
    url: string;
    caption: string;
  } | null>(null);

  // === START: CHAT ===
  const [perChatThemes, setPerChatThemes] = useState<Record<string, ChatRoomThemeConfig>>(
    () => loadStoredChatThemes()
  );
  const [isThemeModalOpen, setIsThemeModalOpen] = useState(false);
  const [isRecycleBinOpen, setIsRecycleBinOpen] = useState(false);
  const [isAppDark, setIsAppDark] = useState<boolean>(
    () =>
      typeof document !== 'undefined' &&
      document.documentElement.classList.contains('dark')
  );
  const [chatListSearchQuery, setChatListSearchQuery] = useState('');
  const [isMoreSheetOpen, setIsMoreSheetOpen] = useState(false);
  const [isInviteSheetOpen, setIsInviteSheetOpen] = useState(false);
  const [isPollModalOpen, setIsPollModalOpen] = useState(false);
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOptions, setPollOptions] = useState<string[]>(['', '']);
  const [pollError, setPollError] = useState('');
  const [pollVotesMap, setPollVotesMap] = useState<Record<string, string>>(() =>
    loadSavedPollVotes()
  );
  const [isSendingLocation, setIsSendingLocation] = useState(false);

  // Voice-to-Text Search modal state
  const [voiceSearchTarget, setVoiceSearchTarget] = useState<'list' | 'chat' | null>(null);
  const [voiceSearchTranscript, setVoiceSearchTranscript] = useState('');
  const [isSpeechListening, setIsSpeechListening] = useState(false);
  const [isSpeechSupported, setIsSpeechSupported] = useState(true);
  const speechRecognitionRef = useRef<SpeechRecognitionInstanceLike | null>(null);

  // Hold-to-Record Voice Note state & preview playback
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [pendingVoiceNote, setPendingVoiceNote] = useState<PendingVoiceNote | null>(null);
  const [isPreviewPlaying, setIsPreviewPlaying] = useState(false);
  const [playingAudioMsgId, setPlayingAudioMsgId] = useState<string | null>(null);
  const [playingProgressRatio, setPlayingProgressRatio] = useState(0);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordingStreamRef = useRef<MediaStream | null>(null);
  const recordingChunksRef = useRef<Blob[]>([]);
  const recordingIntervalRef = useRef<number | null>(null);
  const recordingStartMsRef = useRef<number>(0);
  const isPointerHoldingMicRef = useRef(false);
  const cancelRecordingOnAcquireRef = useRef(false);
  const liveWaveformSamplesRef = useRef<number[]>([]);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const bubbleAudioRef = useRef<HTMLAudioElement | null>(null);
  const pendingVoiceUrlRef = useRef<string | null>(null);

  // Press & Swipe-Right to Reply (Quote & Reply) state & refs
  const [replyingTo, setReplyingTo] = useState<ChatReplyQuote | null>(null);
  const [activeSwipe, setActiveSwipe] = useState<{
    messageId: string;
    offsetX: number;
  } | null>(null);
  const [highlightedMessageId, setHighlightedMessageId] = useState<string | null>(null);
  const swipeTrackerRef = useRef<{
    messageId: string;
    msg: ChatMessage;
    startX: number;
    startY: number;
    locked: 'none' | 'horizontal' | 'vertical';
    triggered: boolean;
    lastOffset: number;
    mode: 'touch' | 'mouse';
  } | null>(null);
  const messageRefsMap = useRef<Record<string, HTMLDivElement | null>>({});
  const highlightTimerRef = useRef<number | null>(null);
  // === END: CHAT ===

  const listEndRef = useRef<HTMLDivElement | null>(null);
  const communityListRef = useRef<HTMLDivElement | null>(null);
  const messageInputRef = useRef<HTMLInputElement | null>(null);
  const chatSearchInputRef = useRef<HTMLInputElement | null>(null);
  const chatListSearchInputRef = useRef<HTMLInputElement | null>(null);
  const chatFileInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const documentInputRef = useRef<HTMLInputElement | null>(null);
  const vcfInputRef = useRef<HTMLInputElement | null>(null);
  const avatarFileInputRef = useRef<HTMLInputElement | null>(null);
  const nameEditInputRef = useRef<HTMLInputElement | null>(null);
  const menuContainerRef = useRef<HTMLDivElement | null>(null);
  const attachMenuContainerRef = useRef<HTMLDivElement | null>(null);
  const previewCaptionInputRef = useRef<HTMLInputElement | null>(null);
  const pendingPreviewUrlRef = useRef<string | null>(null);
  const longPressTimerRef = useRef<number | null>(null);
  const longPressTriggeredRef = useRef(false);
  const pointerStartRef = useRef<{ x: number; y: number } | null>(null);

  const isChatIdbHydratedRef = useRef(false);
  const phoneContactsDirtyRef = useRef(false);
  const contactOverridesDirtyRef = useRef(false);
  const chatThemesDirtyRef = useRef(false);

  useEffect(() => {
    setActiveRoom(initialRoomId);
    setIsCommunityRoomOpen(false);
  }, [initialRoomId]);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const [storedContacts, storedOverrides, storedThemes] = await Promise.all([
          loadAppStateFromIndexedDB<PhoneContactItem[]>(PHONE_CONTACTS_STORAGE_KEY),
          loadAppStateFromIndexedDB<Record<string, ChatContactOverride>>(
            CHAT_CONTACT_OVERRIDES_KEY
          ),
          loadAppStateFromIndexedDB<Record<string, ChatRoomThemeConfig>>(
            CHAT_THEMES_STORAGE_KEY
          ),
        ]);
        if (!active) return;

        if (!phoneContactsDirtyRef.current && Array.isArray(storedContacts)) {
          const valid = storedContacts.filter(
            (item): item is PhoneContactItem =>
              Boolean(item && typeof item.name === 'string' && typeof item.phone === 'string')
          );
          if (valid.length > 0) {
            setSavedPhoneContacts(valid);
            try {
              window.localStorage.setItem(
                PHONE_CONTACTS_STORAGE_KEY,
                JSON.stringify(valid)
              );
            } catch {
              // Ignore quota errors
            }
          }
        }

        if (
          !contactOverridesDirtyRef.current &&
          storedOverrides &&
          typeof storedOverrides === 'object'
        ) {
          setContactOverrides(storedOverrides);
          try {
            window.localStorage.setItem(
              CHAT_CONTACT_OVERRIDES_KEY,
              JSON.stringify(storedOverrides)
            );
          } catch {
            // Ignore quota errors
          }
        }

        if (
          !chatThemesDirtyRef.current &&
          storedThemes &&
          typeof storedThemes === 'object'
        ) {
          setPerChatThemes(storedThemes);
          try {
            window.localStorage.setItem(
              CHAT_THEMES_STORAGE_KEY,
              JSON.stringify(storedThemes)
            );
          } catch {
            // Ignore quota errors
          }
        }
      } finally {
        if (active) {
          isChatIdbHydratedRef.current = true;
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!isChatIdbHydratedRef.current && !phoneContactsDirtyRef.current) return;
    savePhoneContactsToStorage(savedPhoneContacts);
  }, [savedPhoneContacts]);

  // Reset transient menu/search/modal states whenever switching rooms
  useEffect(() => {
    setIsChatMenuOpen(false);
    setIsChatSearchOpen(false);
    setChatSearchQuery('');
    setIsClearConfirmOpen(false);
    setIsBlockModalOpen(false);
    setIsSharedMediaOpen(false);
    setSharedMediaTab('photos');
    setIsAttachMenuOpen(false);
    setIsEmojiPickerOpen(false);
    setIsCameraCaptureOpen(false);
    setIsContactPickerOpen(false);
    setContactSearchQuery('');
    setIsPreviewEditorOpen(false);
    setIsMoreSheetOpen(false);
    setIsInviteSheetOpen(false);
    setIsPollModalOpen(false);
    setIsThemeModalOpen(false);
    setIsRecycleBinOpen(false);
    setReplyingTo(null);
    setActiveSwipe(null);
    setHighlightedMessageId(null);
    swipeTrackerRef.current = null;
    setPendingMedia((prev) => {
      if (prev && prev.kind !== 'contact' && prev.previewUrl) {
        URL.revokeObjectURL(prev.previewUrl);
      }
      pendingPreviewUrlRef.current = null;
      return null;
    });
  }, [activeRoom]);

  // Revoke any active object URL & clean up audio/speech listeners on unmount
  useEffect(() => {
    return () => {
      if (pendingPreviewUrlRef.current) {
        URL.revokeObjectURL(pendingPreviewUrlRef.current);
        pendingPreviewUrlRef.current = null;
      }
      if (pendingVoiceUrlRef.current) {
        URL.revokeObjectURL(pendingVoiceUrlRef.current);
        pendingVoiceUrlRef.current = null;
      }
      if (recordingIntervalRef.current !== null) {
        window.clearInterval(recordingIntervalRef.current);
      }
      if (highlightTimerRef.current !== null) {
        window.clearTimeout(highlightTimerRef.current);
      }
      recordingStreamRef.current?.getTracks().forEach((track) => track.stop());
      previewAudioRef.current?.pause();
      bubbleAudioRef.current?.pause();
      try {
        speechRecognitionRef.current?.stop();
      } catch {
        // Ignore speech stop errors
      }
    };
  }, []);

  // Close 3-dots dropdown on Escape key
  useEffect(() => {
    if (!isChatMenuOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsChatMenuOpen(false);
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isChatMenuOpen]);

  // Close attachment popup menu on Escape key
  useEffect(() => {
    if (!isAttachMenuOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsAttachMenuOpen(false);
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isAttachMenuOpen]);

  // Focus chat search bar when opened
  useEffect(() => {
    if (isChatSearchOpen) {
      window.setTimeout(() => chatSearchInputRef.current?.focus(), 40);
    }
  }, [isChatSearchOpen]);

  // Escape closes confirmation, contact picker, avatar/name modals, mark mode, and preview modals
  useEffect(() => {
    if (
      !isClearConfirmOpen &&
      !isMarkMode &&
      !isBlockModalOpen &&
      !isContactPickerOpen &&
      !isAvatarModalOpen &&
      !isNameEditModalOpen &&
      !isMoreSheetOpen &&
      !isInviteSheetOpen &&
      !isPollModalOpen &&
      !isThemeModalOpen &&
      !isRecycleBinOpen &&
      !voiceSearchTarget &&
      !pendingMedia &&
      !replyingTo
    ) {
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isThemeModalOpen) {
          setIsThemeModalOpen(false);
          return;
        }
        if (isRecycleBinOpen) {
          setIsRecycleBinOpen(false);
          return;
        }
        if (isNameEditModalOpen) {
          setIsNameEditModalOpen(false);
          return;
        }
        setIsClearConfirmOpen(false);
        setIsBlockModalOpen(false);
        setIsContactPickerOpen(false);
        setIsNameEditModalOpen(false);
        setIsMoreSheetOpen(false);
        setIsInviteSheetOpen(false);
        setIsPollModalOpen(false);
        setReplyingTo(null);
        if (voiceSearchTarget) {
          stopVoiceSearchRecognition();
          setVoiceSearchTarget(null);
        }
        if (!isAvatarEditorOpen) {
          setIsAvatarModalOpen(false);
        }
        if (isMarkMode) {
          setIsMarkMode(false);
          setMarkedMessageIds([]);
        }
        if (!isUploadingMedia && !isPreviewEditorOpen && pendingMedia) {
          if (pendingMedia.kind !== 'contact' && pendingMedia.previewUrl) {
            URL.revokeObjectURL(pendingMedia.previewUrl);
          }
          pendingPreviewUrlRef.current = null;
          setPendingMedia(null);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    isClearConfirmOpen,
    isMarkMode,
    isBlockModalOpen,
    isContactPickerOpen,
    isAvatarModalOpen,
    isAvatarEditorOpen,
    isNameEditModalOpen,
    isMoreSheetOpen,
    isInviteSheetOpen,
    isPollModalOpen,
    isThemeModalOpen,
    isRecycleBinOpen,
    voiceSearchTarget,
    pendingMedia,
    isUploadingMedia,
    isPreviewEditorOpen,
    replyingTo,
  ]);

  useEffect(() => {
    if (!isNameEditModalOpen) return;
    const raf = window.requestAnimationFrame(() => {
      nameEditInputRef.current?.focus();
      nameEditInputRef.current?.select();
    });
    return () => window.cancelAnimationFrame(raf);
  }, [isNameEditModalOpen]);

  const cancelLongPress = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    pointerStartRef.current = null;
  };

  useEffect(() => {
    return () => {
      if (longPressTimerRef.current !== null) {
        window.clearTimeout(longPressTimerRef.current);
      }
    };
  }, []);

  const exitMarkMode = () => {
    cancelLongPress();
    setIsMarkMode(false);
    setMarkedMessageIds([]);
  };

  const triggerMarkHaptic = () => {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(15);
      } catch {
        // Ignore browser vibration restrictions
      }
    }
  };

  const toggleMarkMessage = (messageId: string) => {
    setMarkedMessageIds((prev) =>
      prev.includes(messageId)
        ? prev.filter((id) => id !== messageId)
        : [...prev, messageId]
    );
  };

  const selectRoom = (nextRoomId: string) => {
    if (marketplaceContext && nextRoomId !== marketplaceContext.roomId) {
      onDismissMarketplaceContext?.();
    }
    exitMarkMode();
    setIsAvatarModalOpen(false);
    setIsAvatarEditorOpen(false);
    setAvatarEditorSrc(null);
    setIsNameEditModalOpen(false);
    setIsCommunityRoomOpen(false);
    setActiveRoom(nextRoomId);
    onRoomChange?.(nextRoomId);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  };

  // === START: CHAT ===
  const openCommunityConversation = () => {
    exitMarkMode();
    setIsAvatarModalOpen(false);
    setIsNameEditModalOpen(false);
    setActiveRoom('community');
    onRoomChange?.('community');
    setIsCommunityRoomOpen(true);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  };
  // === END: CHAT ===

  const startCall = (friendName: string, type: 'audio' | 'video') => {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(15);
      } catch {
        // Ignore browser vibration restrictions
      }
    }
    const matchingContactMsg = messages.find(
      (m) =>
        m.roomId === activeRoom &&
        m.attachment?.type === 'contact' &&
        m.attachment.contactPhone &&
        (m.attachment.contactName?.trim().toLowerCase() === friendName.trim().toLowerCase() ||
          m.sender.trim().toLowerCase() === friendName.trim().toLowerCase())
    );
    const matchingSavedContact = savedPhoneContacts.find(
      (c) => c.name.trim().toLowerCase() === friendName.trim().toLowerCase()
    );
    const friendPhone =
      matchingContactMsg?.attachment?.contactPhone || matchingSavedContact?.phone || undefined;

    setActiveCall({ friendName, type, friendPhone });
  };

  // Build vertical list of friends/connections + active 1-on-1 DM threads
  const friendThreads = useMemo<FriendThreadItem[]>(() => {
    const byRoom = new Map<string, { name: string; city?: string }>();
    const selfLower = currentUserName.trim().toLowerCase();

    const registerPerson = (name: string, city?: string) => {
      const trimmed = name.trim();
      if (!trimmed || trimmed.toLowerCase() === selfLower) return;
      const roomId = getDirectRoomId(trimmed);
      if (!byRoom.has(roomId)) {
        byRoom.set(roomId, { name: trimmed, city });
      }
    };

    // Connected / followed friends first
    for (const f of friends) {
      if (f.added) {
        registerPerson(f.name, f.city);
      }
    }

    // Default starter connections
    registerPerson('Rahul Sharma', 'Patna');
    registerPerson('Anjali Verma', 'Pune');

    // Include any existing DM threads from message history (or currently opened room)
    for (const msg of messages) {
      if (msg.roomId !== 'community') {
        registerPerson(getPersonNameFromRoomId(msg.roomId));
      }
    }
    if (activeRoom !== 'community') {
      registerPerson(getPersonNameFromRoomId(activeRoom));
    }

    const items: FriendThreadItem[] = [];
    byRoom.forEach((meta, roomId) => {
      const roomMsgs = messages.filter((m) => m.roomId === roomId);
      const lastMessage =
        roomMsgs.length > 0
          ? roomMsgs.reduce((latest, cur) =>
              cur.timestamp >= latest.timestamp ? cur : latest
            )
          : null;
      items.push({
        roomId,
        name: meta.name,
        city: meta.city,
        lastMessage,
      });
    });

    // Sort by most recent message timestamp first, then keep stable order
    return items.sort((a, b) => {
      const tsA = a.lastMessage?.timestamp ?? 0;
      const tsB = b.lastMessage?.timestamp ?? 0;
      return tsB - tsA;
    });
  }, [activeRoom, currentUserName, friends, messages]);

  const getDisplayNameForRoom = (roomId: string, fallbackName: string): string => {
    return contactOverrides[roomId]?.customName?.trim() || fallbackName;
  };

  const getAvatarUrlForRoom = (roomId: string): string | null => {
    return contactOverrides[roomId]?.avatarUrl || null;
  };

  // === START: CHAT ===
  const getAboutStatusForRoom = (roomId: string): string => {
    return contactOverrides[roomId]?.customAboutStatus?.trim() || '';
  };
  // === END: CHAT ===

  const getDisplayNameForPerson = (canonicalName: string): string => {
    const directId = getDirectRoomId(canonicalName);
    return getDisplayNameForRoom(directId, canonicalName);
  };

  const isDirectRoom = activeRoom !== 'community';
  // === START: CHAT ===
  const isConversationActive = isDirectRoom || isCommunityRoomOpen;
  // === END: CHAT ===
  const activePersonName = isDirectRoom
    ? getPersonNameFromRoomId(activeRoom)
    : t.chat.communityRoomLabel;
  const activeDisplayName = isDirectRoom
    ? getDisplayNameForRoom(activeRoom, activePersonName)
    : t.chat.communityRoomLabel;
  const activeAvatarUrl = isDirectRoom ? getAvatarUrlForRoom(activeRoom) : null;
  // === START: CHAT ===
  const activeAboutStatus = isDirectRoom ? getAboutStatusForRoom(activeRoom) : '';
  // === END: CHAT ===
  const isCurrentRoomMuted = isDirectRoom && mutedRooms.includes(activeRoom);
  const isCurrentUserBlocked =
    isDirectRoom && blockedUsers.includes(activePersonName);

  useEffect(() => {
    if (!isConversationActive || isMarkMode || isCurrentUserBlocked || isSharedMediaOpen) {
      setIsAttachMenuOpen(false);
      setIsEmojiPickerOpen(false);
    }
  }, [isConversationActive, isMarkMode, isCurrentUserBlocked, isSharedMediaOpen]);

  // === START: CHAT ===
  useEffect(() => {
    if (!isChatIdbHydratedRef.current && !chatThemesDirtyRef.current) return;
    saveStoredChatThemes(perChatThemes);
  }, [perChatThemes]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const syncDark = () => {
      setIsAppDark(document.documentElement.classList.contains('dark'));
    };
    syncDark();
    const observer = new MutationObserver(syncDark);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });
    return () => observer.disconnect();
  }, []);

  const activeRoomTheme: ChatRoomThemeConfig = isDirectRoom
    ? perChatThemes[activeRoom] ?? { presetId: 'default' }
    : { presetId: 'default' };
  const activeThemePreset = getChatThemePreset(activeRoomTheme.presetId);
  const { resolvedSrc: resolvedCustomWallpaper } = usePersistentMedia(
    isDirectRoom && activeRoomTheme.presetId === 'custom_photo'
      ? activeRoomTheme.customWallpaperUrl
      : null,
    isDirectRoom && activeRoomTheme.presetId === 'custom_photo'
      ? activeRoomTheme.customWallpaperIdbId
      : undefined
  );
  const isCustomWallpaperActive =
    isDirectRoom &&
    activeRoomTheme.presetId === 'custom_photo' &&
    Boolean(resolvedCustomWallpaper);
  const isThemedDarkSurface =
    isDirectRoom &&
    (Boolean(activeThemePreset.isDarkSurface) ||
      (isCustomWallpaperActive && (activeRoomTheme.wallpaperDim ?? 0.35) >= 0.25));
  const sentBubbleBgStyle =
    isDirectRoom && activeRoomTheme.presetId !== 'default'
      ? activeRoomTheme.presetId === 'custom_photo'
        ? '#1877F2'
        : activeThemePreset.sentBubbleBg
      : undefined;

  const roomRecycleItems = useMemo(
    () => recycleBinItems.filter((item) => item.roomId === activeRoom),
    [recycleBinItems, activeRoom]
  );

  const handleSelectChatThemePreset = (
    presetId: Exclude<ChatThemePresetId, 'custom_photo'>
  ) => {
    if (!isDirectRoom) return;
    chatThemesDirtyRef.current = true;
    setPerChatThemes((prev) => ({
      ...prev,
      [activeRoom]: { presetId },
    }));
    triggerMarkHaptic();
    if (presetId === 'default') {
      onShowToast?.(t.chat.themeResetToast);
    } else {
      onShowToast?.(t.chat.themeUpdatedToast(activeDisplayName));
    }
  };

  const handleSelectCustomWallpaperPhoto = async (file: File) => {
    if (!isDirectRoom) return;
    if (!isSupportedImageFile(file)) {
      onShowToast?.(t.common.photoReadError);
      return;
    }
    try {
      const prepared = await prepareChatPhotoFile(file, true);
      const localId = await saveMediaToIndexedDB(prepared, 'image');
      let fallbackUrl: string | undefined;
      if (!localId) {
        fallbackUrl = await fileToAvatarDataUrl(prepared);
      }
      chatThemesDirtyRef.current = true;
      setPerChatThemes((prev) => ({
        ...prev,
        [activeRoom]: {
          presetId: 'custom_photo',
          customWallpaperUrl: localId ? `idb://${localId}` : fallbackUrl,
          customWallpaperIdbId: localId ?? undefined,
          wallpaperDim: prev[activeRoom]?.wallpaperDim ?? 0.35,
        },
      }));
      triggerMarkHaptic();
      onShowToast?.(t.chat.themeUpdatedToast(activeDisplayName));
    } catch {
      onShowToast?.(t.common.photoReadError);
    }
  };

  const handleChangeWallpaperDimness = (dim: number) => {
    if (!isDirectRoom) return;
    const clamped = Math.max(0, Math.min(0.75, dim));
    chatThemesDirtyRef.current = true;
    setPerChatThemes((prev) => {
      const current = prev[activeRoom];
      if (!current) return prev;
      return {
        ...prev,
        [activeRoom]: {
          ...current,
          wallpaperDim: clamped,
        },
      };
    });
  };

  const handleRemoveCustomWallpaper = () => {
    if (!isDirectRoom) return;
    chatThemesDirtyRef.current = true;
    setPerChatThemes((prev) => ({
      ...prev,
      [activeRoom]: { presetId: 'default' },
    }));
    onShowToast?.(t.chat.themeResetToast);
  };
  // === END: CHAT ===

  const updateRoomContactOverride = (
    roomId: string,
    patch: Partial<ChatContactOverride>
  ) => {
    contactOverridesDirtyRef.current = true;
    setContactOverrides((prev) => {
      const next: Record<string, ChatContactOverride> = {
        ...prev,
        [roomId]: {
          ...prev[roomId],
          ...patch,
        },
      };
      saveChatContactOverrides(next);
      return next;
    });
  };

  const handleAvatarUploadChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !isDirectRoom) return;
    if (!isSupportedImageFile(file)) {
      onShowToast?.(t.common.photoReadError);
      return;
    }
    try {
      const dataUrl = await fileToAvatarDataUrl(file);
      const localId = dataUrl ? await saveDataUrlToIndexedDB(dataUrl, 'image') : null;
      const persistedAvatar = localId ? `idb://${localId}` : dataUrl;
      updateRoomContactOverride(activeRoom, { avatarUrl: persistedAvatar });
      triggerMarkHaptic();
      onShowToast?.(t.chat.photoUpdatedToast(activeDisplayName));
    } catch {
      onShowToast?.(t.common.photoReadError);
    }
  };

  const handleOpenAvatarEditor = async () => {
    if (!isDirectRoom) return;
    let src = activeAvatarUrl || createInitialAvatarDataUrl(activeDisplayName);
    if (src && src.startsWith('idb://')) {
      const record = await getMediaFromIndexedDB(src.slice(6).trim());
      src = record?.objectUrl || createInitialAvatarDataUrl(activeDisplayName);
    }
    if (!src) return;
    setAvatarEditorSrc(src);
    setIsAvatarEditorOpen(true);
  };

  const handleApplyAvatarEdits = async (result: MediaEditorResult) => {
    try {
      const dataUrl = await fileToAvatarDataUrl(result.file);
      const localId = dataUrl ? await saveDataUrlToIndexedDB(dataUrl, 'image') : null;
      const persistedAvatar = localId ? `idb://${localId}` : dataUrl;
      updateRoomContactOverride(activeRoom, { avatarUrl: persistedAvatar });
      triggerMarkHaptic();
      onShowToast?.(t.chat.photoUpdatedToast(activeDisplayName));
    } finally {
      if (result.previewUrl) {
        URL.revokeObjectURL(result.previewUrl);
      }
      setIsAvatarEditorOpen(false);
      setAvatarEditorSrc(null);
    }
  };

  const openNameEditor = () => {
    if (!isDirectRoom) return;
    setEditingNameValue(activeDisplayName);
    // === START: CHAT ===
    setEditingAboutValue(activeAboutStatus);
    // === END: CHAT ===
    setIsNameEditModalOpen(true);
  };

  const handleSaveCustomName = (e: FormEvent) => {
    e.preventDefault();
    if (!isDirectRoom) return;
    const trimmed = editingNameValue.trim();
    if (!trimmed) return;
    // === START: CHAT ===
    const trimmedAbout = editingAboutValue.trim().slice(0, 100);
    const didAboutChange = trimmedAbout !== activeAboutStatus;
    // === END: CHAT ===
    triggerMarkHaptic();
    updateRoomContactOverride(activeRoom, {
      customName: trimmed === activePersonName ? undefined : trimmed,
      // === START: CHAT ===
      customAboutStatus: trimmedAbout ? trimmedAbout : undefined,
      // === END: CHAT ===
    });
    setIsNameEditModalOpen(false);
    // === START: CHAT ===
    onShowToast?.(
      didAboutChange
        ? t.chat.nameAndStatusUpdatedToast(trimmed)
        : t.chat.nameUpdatedToast(trimmed)
    );
    // === END: CHAT ===
  };

  const roomMessages = useMemo(
    () => messages.filter((m) => m.roomId === activeRoom),
    [messages, activeRoom]
  );

  const sharedPhotos = useMemo(
    () => roomMessages.filter((m) => m.attachment?.type === 'photo'),
    [roomMessages]
  );
  const sharedVideos = useMemo(
    () => roomMessages.filter((m) => m.attachment?.type === 'video'),
    [roomMessages]
  );
  const sharedFiles = useMemo(
    () => roomMessages.filter((m) => m.attachment?.type === 'file'),
    [roomMessages]
  );

  const trimmedChatSearch = chatSearchQuery.trim().toLowerCase();
  const visibleRoomMessages = useMemo(() => {
    if (!isDirectRoom || !isChatSearchOpen || !trimmedChatSearch) {
      return roomMessages;
    }
    return roomMessages.filter((msg) => {
      const textMatch = msg.text.toLowerCase().includes(trimmedChatSearch);
      const mediaMatch =
        msg.attachment?.label?.toLowerCase().includes(trimmedChatSearch) ||
        msg.attachment?.fileName?.toLowerCase().includes(trimmedChatSearch) ||
        false;
      return textMatch || mediaMatch;
    });
  }, [isDirectRoom, isChatSearchOpen, roomMessages, trimmedChatSearch]);

  // === START: CHAT ===
  const selectableMessageIds = useMemo(
    () => visibleRoomMessages.map((m) => m.id),
    [visibleRoomMessages]
  );

  const isAllMarked =
    selectableMessageIds.length > 0 &&
    selectableMessageIds.every((id) => markedMessageIds.includes(id));

  const handleToggleAllMark = () => {
    if (selectableMessageIds.length === 0) return;
    triggerMarkHaptic();
    if (isAllMarked) {
      setMarkedMessageIds([]);
    } else {
      setMarkedMessageIds(selectableMessageIds);
    }
  };

  const handleDeleteMarkedSelection = () => {
    if (markedMessageIds.length === 0) return;
    triggerMarkHaptic();
    onDeleteMarkedMessages?.(activeRoom, markedMessageIds);
    exitMarkMode();
  };
  // === END: CHAT ===

  useEffect(() => {
    if (trimmedChatSearch || isSharedMediaOpen) return;

    if (!isDirectRoom) {
      const box = communityListRef.current;
      if (box) {
        box.scrollTop = box.scrollHeight;
      }
      return;
    }

    const rafId = window.requestAnimationFrame(() => {
      const overflowY =
        document.documentElement.scrollHeight - window.innerHeight;
      if (overflowY > 16) {
        window.scrollTo({ top: overflowY, behavior: 'smooth' });
      } else {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    });

    return () => window.cancelAnimationFrame(rafId);
  }, [roomMessages.length, activeRoom, isDirectRoom, trimmedChatSearch, isSharedMediaOpen]);

  const activeTranslateLangObj = useMemo(
    () => getChatTranslateLanguage(translateTargetLang),
    [translateTargetLang]
  );

  const handleToggleTranslateMode = () => {
    triggerMarkHaptic();
    setTranslateNotice(null);
    setIsTranslateActive((prev) => {
      const next = !prev;
      if (!next) {
        setLiveTranslatedDraft('');
        setIsTranslatingDraft(false);
      }
      return next;
    });
  };

  const handleSelectTranslateLang = (code: string) => {
    triggerMarkHaptic();
    setTranslateNotice(null);
    setTranslateTargetLang(code);
    try {
      localStorage.setItem('msa_chat_translate_lang', code);
    } catch {
      // Ignore storage errors
    }
  };

  useEffect(() => {
    if (!isTranslateActive || !isConversationActive || isRecordingVoice || pendingVoiceNote) {
      setLiveTranslatedDraft('');
      setIsTranslatingDraft(false);
      return;
    }

    const trimmed = draft.trim();
    if (!trimmed || !hasTranslatableContent(trimmed)) {
      setLiveTranslatedDraft('');
      setIsTranslatingDraft(false);
      return;
    }

    const cached = getCachedChatTranslation(translateTargetLang, trimmed);
    if (cached) {
      setLiveTranslatedDraft(cached);
      setIsTranslatingDraft(false);
      setTranslateNotice(null);
      return;
    }

    const controller = new AbortController();
    setIsTranslatingDraft(true);
    const timer = window.setTimeout(async () => {
      try {
        const translated = await translateChatText(
          trimmed,
          translateTargetLang,
          controller.signal
        );
        if (!controller.signal.aborted) {
          setLiveTranslatedDraft(translated);
          setTranslateNotice(null);
        }
      } catch (err: unknown) {
        if (controller.signal.aborted) return;
        const msg = err instanceof Error ? err.message : 'Translation unavailable.';
        setTranslateNotice(msg);
      } finally {
        if (!controller.signal.aborted) {
          setIsTranslatingDraft(false);
        }
      }
    }, 320);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [
    draft,
    isTranslateActive,
    translateTargetLang,
    isConversationActive,
    isRecordingVoice,
    pendingVoiceNote,
  ]);

  useEffect(() => {
    if (!isTranslateActive || !isConversationActive || !onUpdateMessageTranslations) return;

    const untranslated = roomMessages.filter((msg) => {
      if (!msg.text || !hasTranslatableContent(msg.text)) return false;
      if (msg.translation?.targetLang === translateTargetLang && msg.translation.translatedText) {
        return false;
      }
      const attemptKey = `${msg.id}::${translateTargetLang}`;
      if (attemptedMsgTranslationsRef.current.has(attemptKey)) {
        return false;
      }
      return true;
    });

    if (untranslated.length === 0) return;

    const immediateUpdates: Record<string, ChatMessageTranslation> = {};
    const needNetwork: ChatMessage[] = [];
    for (const msg of untranslated) {
      const trimmed = msg.text.trim();
      const cached = getCachedChatTranslation(translateTargetLang, trimmed);
      if (cached) {
        immediateUpdates[msg.id] = {
          targetLang: activeTranslateLangObj.code,
          targetLabel: activeTranslateLangObj.badgeLabel,
          translatedText: cached,
        };
      } else {
        needNetwork.push(msg);
      }
    }

    if (Object.keys(immediateUpdates).length > 0) {
      onUpdateMessageTranslations(immediateUpdates);
    }

    if (needNetwork.length === 0) return;

    needNetwork.forEach((m) => {
      attemptedMsgTranslationsRef.current.add(`${m.id}::${translateTargetLang}`);
    });

    const controller = new AbortController();
    const batchToTranslate = needNetwork.slice(-20);

    void (async () => {
      try {
        const map = await translateChatBatch(
          batchToTranslate.map((m) => m.text),
          translateTargetLang,
          controller.signal
        );
        if (controller.signal.aborted) return;

        const updates: Record<string, ChatMessageTranslation> = {};
        batchToTranslate.forEach((m) => {
          const translatedText = map[m.text.trim()];
          if (translatedText) {
            updates[m.id] = {
              targetLang: activeTranslateLangObj.code,
              targetLabel: activeTranslateLangObj.badgeLabel,
              translatedText,
            };
          }
        });
        if (Object.keys(updates).length > 0) {
          onUpdateMessageTranslations(updates);
          setTranslateNotice(null);
        }
      } catch (err: unknown) {
        if (controller.signal.aborted) return;
        const msg = err instanceof Error ? err.message : 'Translation unavailable.';
        setTranslateNotice(msg);
      }
    })();

    return () => {
      controller.abort();
    };
  }, [
    isTranslateActive,
    isConversationActive,
    translateTargetLang,
    activeTranslateLangObj,
    roomMessages,
    onUpdateMessageTranslations,
  ]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (isCurrentUserBlocked) return;
    if (pendingVoiceNote) {
      void handleSendPendingVoiceNote();
      return;
    }
    const trimmed = draft.trim();
    if (!trimmed) return;
    let outgoingTranslation: ChatMessageTranslation | undefined;
    if (isTranslateActive && hasTranslatableContent(trimmed)) {
      const cached =
        getCachedChatTranslation(translateTargetLang, trimmed) ||
        (liveTranslatedDraft.trim() ? liveTranslatedDraft.trim() : '');
      if (cached) {
        outgoingTranslation = {
          targetLang: activeTranslateLangObj.code,
          targetLabel: activeTranslateLangObj.badgeLabel,
          translatedText: cached,
        };
      }
    }
    onSendMessage(activeRoom, trimmed, undefined, replyingTo ?? undefined, outgoingTranslation);
    setDraft('');
    setLiveTranslatedDraft('');
    setReplyingTo(null);
  };

  // === START: CHAT ===
  const getQuotePreviewText = (msg: ChatMessage): string => {
    const trimmed = msg.text.trim();
    if (trimmed) return trimmed;
    const att = msg.attachment;
    if (!att) return '';
    switch (att.type) {
      case 'photo':
        return t.chat.replyMediaPhoto;
      case 'video':
        return t.chat.replyMediaVideo;
      case 'voice':
        return `${t.chat.replyMediaVoice} (${formatVoiceDuration(att.durationSec)})`;
      case 'file':
        return att.fileName ? `${t.chat.replyMediaFile} · ${att.fileName}` : t.chat.replyMediaFile;
      case 'sticker':
        return `${att.emoji || ''} ${att.stickerCaption || t.chat.replyMediaSticker}`.trim();
      case 'gif':
        return `${att.emoji || ''} ${att.label || t.chat.replyMediaGif}`.trim();
      case 'contact':
        return `👤 ${att.contactName || t.chat.contactCardLabel}`;
      case 'location':
        return `📍 ${att.locationLabel || t.chat.locationCardBadge}`;
      case 'poll':
        return `📊 ${att.pollQuestion || t.chat.createPollBtn}`;
      case 'invite':
        return `💌 ${t.chat.inviteCardHeadline}`;
      default:
        return t.chat.mediaAttachmentPreview;
    }
  };

  const triggerSwipeReply = (msg: ChatMessage) => {
    if (isMarkMode || isCurrentUserBlocked) return;
    triggerMarkHaptic();
    setReplyingTo({
      messageId: msg.id,
      sender: msg.sender,
      textPreview: getQuotePreviewText(msg),
      attachmentType: msg.attachment?.type,
    });
    setActiveSwipe(null);
    window.requestAnimationFrame(() => {
      messageInputRef.current?.focus();
    });
    window.setTimeout(() => {
      messageInputRef.current?.focus();
    }, 60);
  };

  const scrollToAndHighlightMessage = (targetMessageId: string) => {
    const el = messageRefsMap.current[targetMessageId];
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setHighlightedMessageId(targetMessageId);
    if (highlightTimerRef.current !== null) {
      window.clearTimeout(highlightTimerRef.current);
    }
    highlightTimerRef.current = window.setTimeout(() => {
      setHighlightedMessageId(null);
      highlightTimerRef.current = null;
    }, 1600);
  };

  const handleBubbleMouseDown = (msg: ChatMessage, clientX: number, clientY: number) => {
    if (isMarkMode || isCurrentUserBlocked) return;
    swipeTrackerRef.current = {
      messageId: msg.id,
      msg,
      startX: clientX,
      startY: clientY,
      locked: 'none',
      triggered: false,
      lastOffset: 0,
      mode: 'mouse',
    };

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const tracker = swipeTrackerRef.current;
      if (!tracker || tracker.mode !== 'mouse' || tracker.messageId !== msg.id) return;
      const dx = moveEvent.clientX - tracker.startX;
      const dy = Math.abs(moveEvent.clientY - tracker.startY);
      if (tracker.locked === 'none') {
        if (dy > 10 && dy > Math.abs(dx)) {
          tracker.locked = 'vertical';
          return;
        }
        if (dx > 8 && dx > dy * 1.15) {
          tracker.locked = 'horizontal';
        } else {
          return;
        }
      }
      if (tracker.locked === 'horizontal') {
        const clampedDx = Math.max(0, dx);
        const elasticOffset =
          clampedDx <= 40 ? clampedDx : Math.min(56, 40 + (clampedDx - 40) * 0.45);
        tracker.lastOffset = elasticOffset;
        if (elasticOffset >= 40 && !tracker.triggered) {
          tracker.triggered = true;
          swipeTrackerRef.current = null;
          window.removeEventListener('mousemove', handleMouseMove);
          window.removeEventListener('mouseup', handleMouseUp);
          triggerSwipeReply(tracker.msg);
          return;
        }
        setActiveSwipe({ messageId: msg.id, offsetX: elasticOffset });
      }
    };

    const handleMouseUp = () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      const tracker = swipeTrackerRef.current;
      if (tracker && tracker.mode === 'mouse' && tracker.messageId === msg.id) {
        if (!tracker.triggered && tracker.lastOffset >= 40) {
          triggerSwipeReply(tracker.msg);
        }
      }
      swipeTrackerRef.current = null;
      setActiveSwipe(null);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };
  // === END: CHAT ===

  // === START: CHAT ===
  const filteredFriendThreads = useMemo(() => {
    const q = chatListSearchQuery.trim().toLowerCase();
    if (!q) return friendThreads;
    return friendThreads.filter((thread) => {
      const displayName = getDisplayNameForRoom(thread.roomId, thread.name);
      return (
        displayName.toLowerCase().includes(q) ||
        thread.name.toLowerCase().includes(q) ||
        (thread.city && thread.city.toLowerCase().includes(q)) ||
        (thread.lastMessage?.text &&
          thread.lastMessage.text.toLowerCase().includes(q))
      );
    });
  }, [chatListSearchQuery, friendThreads, contactOverrides]);

  const stopBubblePlayback = () => {
    if (bubbleAudioRef.current) {
      bubbleAudioRef.current.pause();
      bubbleAudioRef.current.onended = null;
      bubbleAudioRef.current.ontimeupdate = null;
      bubbleAudioRef.current = null;
    }
    setPlayingAudioMsgId(null);
    setPlayingProgressRatio(0);
  };

  const handleToggleBubbleAudio = (
    messageId: string,
    audioSrc: string,
    durationSec: number
  ) => {
    if (playingAudioMsgId === messageId && bubbleAudioRef.current) {
      stopBubblePlayback();
      return;
    }
    stopBubblePlayback();
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
      setIsPreviewPlaying(false);
    }

    const audio = new Audio(audioSrc);
    bubbleAudioRef.current = audio;
    setPlayingAudioMsgId(messageId);
    setPlayingProgressRatio(0.05);

    audio.ontimeupdate = () => {
      const total =
        Number.isFinite(audio.duration) && audio.duration > 0
          ? audio.duration
          : durationSec;
      if (total > 0) {
        setPlayingProgressRatio(Math.min(1, audio.currentTime / total));
      }
    };
    audio.onended = () => {
      stopBubblePlayback();
    };
    audio.onerror = () => {
      stopBubblePlayback();
    };
    void audio.play().catch(() => {
      stopBubblePlayback();
    });
  };

  const discardPendingVoiceNote = () => {
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
      previewAudioRef.current = null;
    }
    setIsPreviewPlaying(false);
    if (pendingVoiceUrlRef.current) {
      URL.revokeObjectURL(pendingVoiceUrlRef.current);
      pendingVoiceUrlRef.current = null;
    }
    setPendingVoiceNote(null);
  };

  const handleTogglePreviewPlayback = () => {
    if (!pendingVoiceNote) return;
    if (isPreviewPlaying && previewAudioRef.current) {
      previewAudioRef.current.pause();
      setIsPreviewPlaying(false);
      return;
    }
    stopBubblePlayback();
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
    }
    const audio = new Audio(pendingVoiceNote.url);
    previewAudioRef.current = audio;
    setIsPreviewPlaying(true);
    audio.onended = () => setIsPreviewPlaying(false);
    audio.onerror = () => setIsPreviewPlaying(false);
    void audio.play().catch(() => setIsPreviewPlaying(false));
  };

  const handleSendPendingVoiceNote = async () => {
    if (!pendingVoiceNote || isCurrentUserBlocked || isUploadingMedia) return;
    setIsUploadingMedia(true);
    const noteToSend = pendingVoiceNote;
    try {
      const ext = noteToSend.mimeType.includes('mp4')
        ? 'm4a'
        : noteToSend.mimeType.includes('ogg')
        ? 'ogg'
        : 'webm';
      const voiceFile = new File(
        [noteToSend.blob],
        `voice-note-${Date.now()}.${ext}`,
        { type: noteToSend.mimeType || 'audio/webm' }
      );
      const localId = await saveMediaToIndexedDB(voiceFile, 'file');
      const persistentUrl = localId
        ? `idb://${localId}`
        : await blobToDataUrl(voiceFile);
      const attachment: MediaAttachment = {
        type: 'voice',
        url: persistentUrl,
        localMediaId: localId ?? undefined,
        mimeType: noteToSend.mimeType,
        durationSec: noteToSend.durationSec,
        waveform: noteToSend.waveform,
        label: t.chat.voiceNotePreviewLabel,
      };
      onSendMessage(activeRoom, draft.trim(), attachment, replyingTo ?? undefined);
      setDraft('');
      setReplyingTo(null);
      discardPendingVoiceNote();
    } finally {
      setIsUploadingMedia(false);
    }
  };

  const finishVoiceRecordingCapture = () => {
    isPointerHoldingMicRef.current = false;
    cancelRecordingOnAcquireRef.current = true;
    if (recordingIntervalRef.current !== null) {
      window.clearInterval(recordingIntervalRef.current);
      recordingIntervalRef.current = null;
    }
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      try {
        recorder.stop();
      } catch {
        setIsRecordingVoice(false);
      }
    } else {
      recordingStreamRef.current?.getTracks().forEach((track) => track.stop());
      recordingStreamRef.current = null;
      setIsRecordingVoice(false);
    }
  };

  const startVoiceRecording = async () => {
    if (
      isCurrentUserBlocked ||
      isUploadingMedia ||
      isRecordingVoice ||
      pendingVoiceNote
    ) {
      return;
    }
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function' ||
      typeof MediaRecorder === 'undefined'
    ) {
      onShowToast?.(t.chat.voiceNotePermissionDeniedToast);
      return;
    }

    setIsAttachMenuOpen(false);
    setIsEmojiPickerOpen(false);
    isPointerHoldingMicRef.current = true;
    cancelRecordingOnAcquireRef.current = false;
    recordingChunksRef.current = [];
    liveWaveformSamplesRef.current = [];

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!isPointerHoldingMicRef.current || cancelRecordingOnAcquireRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      recordingStreamRef.current = stream;
      const candidateTypes = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/mp4',
        'audio/ogg',
      ];
      const chosenMimeType =
        candidateTypes.find((type) =>
          typeof MediaRecorder.isTypeSupported === 'function'
            ? MediaRecorder.isTypeSupported(type)
            : false
        ) || '';

      const recorder = chosenMimeType
        ? new MediaRecorder(stream, { mimeType: chosenMimeType })
        : new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          recordingChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        recordingStreamRef.current = null;
        mediaRecorderRef.current = null;
        if (recordingIntervalRef.current !== null) {
          window.clearInterval(recordingIntervalRef.current);
          recordingIntervalRef.current = null;
        }
        const elapsedMs = Date.now() - recordingStartMsRef.current;
        setIsRecordingVoice(false);
        setRecordingSeconds(0);

        const chunks = recordingChunksRef.current;
        if (elapsedMs < 350 || chunks.length === 0) {
          onShowToast?.(t.chat.voiceNoteTooShortToast);
          return;
        }

        const finalMime = recorder.mimeType || chosenMimeType || 'audio/webm';
        const blob = new Blob(chunks, { type: finalMime });
        if (blob.size <= 0) {
          onShowToast?.(t.chat.voiceNoteTooShortToast);
          return;
        }

        if (pendingVoiceUrlRef.current) {
          URL.revokeObjectURL(pendingVoiceUrlRef.current);
        }
        const objectUrl = URL.createObjectURL(blob);
        pendingVoiceUrlRef.current = objectUrl;
        const durationSec = Math.max(1, Math.round(elapsedMs / 1000));
        const samples = liveWaveformSamplesRef.current;
        const normalizedWaveform =
          samples.length >= 6
            ? Array.from({ length: 18 }, (_, i) => {
                const idx = Math.floor((i / 18) * samples.length);
                return samples[idx] ?? DEFAULT_VOICE_WAVEFORM[i];
              })
            : DEFAULT_VOICE_WAVEFORM;

        setPendingVoiceNote({
          blob,
          url: objectUrl,
          durationSec,
          waveform: normalizedWaveform,
          mimeType: finalMime,
        });
      };

      recordingStartMsRef.current = Date.now();
      setRecordingSeconds(0);
      setIsRecordingVoice(true);
      recorder.start(120);

      recordingIntervalRef.current = window.setInterval(() => {
        const secs = Math.floor((Date.now() - recordingStartMsRef.current) / 1000);
        setRecordingSeconds(secs);
        liveWaveformSamplesRef.current.push(28 + Math.round(Math.random() * 68));
      }, 250);
    } catch {
      isPointerHoldingMicRef.current = false;
      setIsRecordingVoice(false);
      setRecordingSeconds(0);
      onShowToast?.(t.chat.voiceNotePermissionDeniedToast);
    }
  };

  useEffect(() => {
    if (!isRecordingVoice) return;
    const handleGlobalStop = () => finishVoiceRecordingCapture();
    window.addEventListener('pointerup', handleGlobalStop);
    window.addEventListener('pointercancel', handleGlobalStop);
    return () => {
      window.removeEventListener('pointerup', handleGlobalStop);
      window.removeEventListener('pointercancel', handleGlobalStop);
    };
  }, [isRecordingVoice]);

  const stopVoiceSearchRecognition = () => {
    try {
      speechRecognitionRef.current?.stop();
    } catch {
      // Ignore stop error
    }
    speechRecognitionRef.current = null;
    setIsSpeechListening(false);
  };

  const applyVoiceSearchQuery = (queryText: string, targetOverride?: 'list' | 'chat') => {
    const clean = queryText.trim();
    const target = targetOverride ?? voiceSearchTarget;
    if (!target) return;
    if (clean) {
      if (target === 'list') {
        setChatListSearchQuery(clean);
      } else {
        setIsChatSearchOpen(true);
        setChatSearchQuery(clean);
      }
    }
    stopVoiceSearchRecognition();
    setVoiceSearchTarget(null);
    setVoiceSearchTranscript('');
  };

  const openVoiceSearchModal = (target: 'list' | 'chat') => {
    stopVoiceSearchRecognition();
    setVoiceSearchTarget(target);
    setVoiceSearchTranscript('');
    const SpeechCtor = getSpeechRecognitionCtor();
    if (!SpeechCtor) {
      setIsSpeechSupported(false);
      setIsSpeechListening(false);
      return;
    }
    setIsSpeechSupported(true);
    try {
      const recognition = new SpeechCtor();
      recognition.lang = language === 'hi' ? 'hi-IN' : 'en-IN';
      recognition.interimResults = true;
      recognition.continuous = false;
      recognition.maxAlternatives = 1;

      recognition.onresult = (event) => {
        if (!event.results) return;
        let combined = '';
        let hasFinal = false;
        for (let i = 0; i < event.results.length; i += 1) {
          const item = event.results[i];
          const textPart = item?.[0]?.transcript || '';
          combined += textPart;
          if (item?.isFinal) hasFinal = true;
        }
        const trimmed = combined.trim();
        setVoiceSearchTranscript(trimmed);
        if (trimmed) {
          if (target === 'list') {
            setChatListSearchQuery(trimmed);
          } else {
            setIsChatSearchOpen(true);
            setChatSearchQuery(trimmed);
          }
        }
        if (hasFinal && trimmed) {
          window.setTimeout(() => {
            stopVoiceSearchRecognition();
            setVoiceSearchTarget(null);
          }, 350);
        }
      };

      recognition.onerror = () => {
        setIsSpeechListening(false);
        setIsSpeechSupported(false);
      };
      recognition.onend = () => {
        setIsSpeechListening(false);
      };

      speechRecognitionRef.current = recognition;
      setIsSpeechListening(true);
      recognition.start();
    } catch {
      setIsSpeechSupported(false);
      setIsSpeechListening(false);
    }
  };

  const handleShareLiveLocation = () => {
    if (isCurrentUserBlocked || isSendingLocation) return;
    setIsSendingLocation(true);
    setIsMoreSheetOpen(false);
    onShowToast?.(t.chat.locationFetchingToast);

    const sendCoords = (lat: number, lng: number, label: string) => {
      const attachment: MediaAttachment = {
        type: 'location',
        latitude: lat,
        longitude: lng,
        locationLabel: label,
        label,
      };
      onSendMessage(activeRoom, '', attachment, replyingTo ?? undefined);
      setReplyingTo(null);
      setIsSendingLocation(false);
    };

    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;
          sendCoords(latitude, longitude, t.chat.locationCardBadge);
        },
        () => {
          sendCoords(25.5941, 85.1376, t.chat.locationFallbackLabel);
        },
        { enableHighAccuracy: false, timeout: 6000, maximumAge: 60000 }
      );
    } else {
      sendCoords(25.5941, 85.1376, t.chat.locationFallbackLabel);
    }
  };

  const handleSendQuickSticker = (sticker: StickerItem) => {
    if (isCurrentUserBlocked) return;
    const caption = language === 'en' ? sticker.captionEn : sticker.captionHi;
    const attachment: MediaAttachment = {
      type: 'sticker',
      emoji: sticker.emoji,
      codepoint: sticker.codepoint,
      label: caption,
      stickerId: sticker.id,
      stickerCaption: caption,
      stickerGradient: sticker.gradientClass,
    };
    onSendMessage(activeRoom, '', attachment, replyingTo ?? undefined);
    setReplyingTo(null);
    setIsMoreSheetOpen(false);
  };

  const handleOpenPollComposer = () => {
    setIsMoreSheetOpen(false);
    setPollQuestion('');
    setPollOptions(['', '']);
    setPollError('');
    setIsPollModalOpen(true);
  };

  const handleCreateAndSendPoll = (e: FormEvent) => {
    e.preventDefault();
    if (isCurrentUserBlocked) return;
    const cleanQuestion = pollQuestion.trim();
    const validOptions = pollOptions
      .map((opt) => opt.trim())
      .filter((opt) => opt.length > 0);
    if (!cleanQuestion || validOptions.length < 2) {
      setPollError(t.chat.pollQuestionError);
      return;
    }

    const attachment: MediaAttachment = {
      type: 'poll',
      pollQuestion: cleanQuestion,
      pollOptions: validOptions.map((text, idx) => ({
        id: `opt-${idx}-${Date.now()}`,
        text,
        votes: 0,
      })),
      label: cleanQuestion,
    };
    onSendMessage(activeRoom, '', attachment, replyingTo ?? undefined);
    setReplyingTo(null);
    setIsPollModalOpen(false);
    setPollQuestion('');
    setPollOptions(['', '']);
    setPollError('');
  };

  const handleVotePollOption = (messageId: string, optionId: string) => {
    setPollVotesMap((prev) => {
      const next = { ...prev, [messageId]: optionId };
      savePollVotesToStorage(next);
      return next;
    });
    triggerMarkHaptic();
  };

  const getSocialIndiaInviteUrl = () =>
    typeof window !== 'undefined' ? window.location.origin : 'https://socialindia.app';

  const handleCopyInviteLink = async (inviteUrl: string) => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(inviteUrl);
      }
    } catch {
      // Clipboard fallback silent
    }
    onShowToast?.(t.chat.inviteLinkCopiedToast);
  };

  const handleSendInviteCardInChat = () => {
    if (isCurrentUserBlocked) return;
    const url = getSocialIndiaInviteUrl();
    const attachment: MediaAttachment = {
      type: 'invite',
      invitedBy: currentUserName,
      inviteCode: 'SOCIAL-IN',
      inviteUrl: url,
      label: t.chat.inviteCardHeadline,
    };
    onSendMessage(activeRoom, '', attachment, replyingTo ?? undefined);
    setReplyingTo(null);
    setIsInviteSheetOpen(false);
    onShowToast?.(t.chat.inviteSentToast);
  };

  const handleShareExternalInvite = async () => {
    const url = getSocialIndiaInviteUrl();
    const shareText = `${t.chat.inviteCardHeadline} ${url}`;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'Social India',
          text: t.chat.inviteCardHeadline,
          url,
        });
        setIsInviteSheetOpen(false);
        return;
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') return;
      }
    }
    await handleCopyInviteLink(shareText);
    setIsInviteSheetOpen(false);
  };
  // === END: CHAT ===

  const phoneContactsList = useMemo<PhoneContactItem[]>(() => {
    const map = new Map<string, PhoneContactItem>();
    const selfLower = currentUserName.trim().toLowerCase();

    const addContact = (item: PhoneContactItem) => {
      const cleanName = item.name.trim();
      const cleanPhone = normalizePhoneInput(item.phone);
      if (!cleanName || cleanName.toLowerCase() === selfLower) return;
      const key = `${cleanName.toLowerCase()}::${sanitizeTelHref(cleanPhone)}`;
      if (map.has(key)) return;
      map.set(key, {
        ...item,
        name: cleanName,
        phone: cleanPhone || generateDeterministicIndianPhone(cleanName),
        handle: item.handle || deriveUsername(cleanName),
      });
    };

    // Device-imported & manually saved contacts first
    for (const c of savedPhoneContacts) {
      addContact(c);
    }

    // Default realistic Indian phone contacts & numbers
    for (const c of DEFAULT_INDIAN_PHONE_CONTACTS) {
      addContact(c);
    }

    // Any added/suggested Social India friends not yet in the map
    const existingNames = new Set(
      Array.from(map.values()).map((c) => c.name.trim().toLowerCase())
    );
    for (const f of friends) {
      const lower = f.name.trim().toLowerCase();
      if (!lower || lower === selfLower || existingNames.has(lower)) continue;
      existingNames.add(lower);
      addContact({
        id: `friend-${f.id}`,
        name: f.name,
        phone: generateDeterministicIndianPhone(f.name),
        city: f.city,
        source: 'directory',
      });
    }
    for (const p of COMMUNITY_SUGGESTED_PROFILES) {
      const lower = p.name.trim().toLowerCase();
      if (!lower || lower === selfLower || existingNames.has(lower)) continue;
      existingNames.add(lower);
      addContact({
        id: `profile-${lower}`,
        name: p.name,
        phone: generateDeterministicIndianPhone(p.name),
        city: p.city,
        source: 'directory',
      });
    }

    return Array.from(map.values());
  }, [currentUserName, friends, savedPhoneContacts]);

  const savedPhoneSet = useMemo(() => {
    const set = new Set<string>();
    for (const c of savedPhoneContacts) {
      set.add(sanitizeTelHref(c.phone));
    }
    return set;
  }, [savedPhoneContacts]);

  const filteredContacts = useMemo(() => {
    const q = contactSearchQuery.trim().toLowerCase();
    const digitsQuery = q.replace(/[^\d+]/g, '');
    if (!q) return phoneContactsList;
    return phoneContactsList.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        (digitsQuery.length > 0 && sanitizeTelHref(c.phone).includes(digitsQuery)) ||
        (c.city && c.city.toLowerCase().includes(q)) ||
        (c.handle && c.handle.toLowerCase().includes(q))
    );
  }, [contactSearchQuery, phoneContactsList]);

  const handleCancelPendingMedia = () => {
    if (isUploadingMedia) return;
    setIsPreviewEditorOpen(false);
    if (pendingMedia && pendingMedia.kind !== 'contact' && pendingMedia.previewUrl) {
      URL.revokeObjectURL(pendingMedia.previewUrl);
    }
    pendingPreviewUrlRef.current = null;
    setPendingMedia(null);
  };

  const openMediaPreviewFromFile = (
    file: File,
    forcedKind?: 'photo' | 'video' | 'file',
    existingPreviewUrl?: string
  ) => {
    if (isCurrentUserBlocked || isUploadingMedia) return;

    const kind: 'photo' | 'video' | 'file' =
      forcedKind ??
      (isSupportedImageFile(file)
        ? 'photo'
        : isSupportedVideoFile(file)
        ? 'video'
        : 'file');

    if (pendingPreviewUrlRef.current) {
      URL.revokeObjectURL(pendingPreviewUrlRef.current);
      pendingPreviewUrlRef.current = null;
    }

    const previewUrl = existingPreviewUrl || URL.createObjectURL(file);
    pendingPreviewUrlRef.current = previewUrl;

    setPendingMedia({
      kind,
      file,
      previewUrl,
      caption: isSharedMediaOpen ? '' : draft,
      isHd: false,
    });

    if (kind === 'video') {
      void captureVideoPoster(file).then((posterUrl) => {
        if (!posterUrl) return;
        setPendingMedia((prev) =>
          prev && prev.kind === 'video' && prev.previewUrl === previewUrl
            ? { ...prev, posterUrl }
            : prev
        );
      });
    }

    window.setTimeout(() => previewCaptionInputRef.current?.focus(), 60);
  };

  const handleChatFileSelect = (
    e: ChangeEvent<HTMLInputElement>,
    forcedKind?: 'photo' | 'video' | 'file'
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    openMediaPreviewFromFile(file, forcedKind);
  };

  const mergeSavedPhoneContacts = (incoming: PhoneContactItem[]) => {
    if (incoming.length === 0) return;
    phoneContactsDirtyRef.current = true;
    setSavedPhoneContacts((prev) => {
      const byPhone = new Map<string, PhoneContactItem>();
      for (const item of incoming) {
        const key = sanitizeTelHref(item.phone) || item.name.toLowerCase();
        byPhone.set(key, item);
      }
      for (const existing of prev) {
        const key = sanitizeTelHref(existing.phone) || existing.name.toLowerCase();
        if (!byPhone.has(key)) {
          byPhone.set(key, existing);
        }
      }
      return Array.from(byPhone.values());
    });
  };

  const handleSharePhoneContactDirectly = (contact: PhoneContactItem) => {
    if (isCurrentUserBlocked) return;
    const attachment: MediaAttachment = {
      type: 'contact',
      contactName: contact.name,
      contactPhone: contact.phone,
      contactCity: contact.city || '',
      contactHandle: contact.handle || deriveUsername(contact.name),
      label: `${contact.name} (${contact.phone})`,
    };
    onSendMessage(
      activeRoom,
      isSharedMediaOpen ? '' : draft.trim(),
      attachment,
      replyingTo ?? undefined
    );
    setReplyingTo(null);
    if (!isSharedMediaOpen) {
      setDraft('');
    }
    setIsContactPickerOpen(false);
    setContactSearchQuery('');
    setIsAddingManualContact(false);
    setManualContactName('');
    setManualContactPhone('');
    setManualContactError('');
  };

  const tryNativeContactPicker = async (): Promise<PhoneContactItem[] | null> => {
    if (typeof navigator === 'undefined') return null;
    const nav = navigator as NavigatorWithContacts;
    if (!nav.contacts || typeof nav.contacts.select !== 'function') {
      return null;
    }
    try {
      const picked = await nav.contacts.select(['name', 'tel'], { multiple: true });
      if (!Array.isArray(picked) || picked.length === 0) {
        return [];
      }
      const imported: PhoneContactItem[] = [];
      picked.forEach((entry, idx) => {
        const rawName = entry.name?.[0]?.trim() || '';
        const tels = Array.isArray(entry.tel) ? entry.tel.filter(Boolean) : [];
        if (tels.length > 0) {
          tels.forEach((tel, tIdx) => {
            const cleanPhone = normalizePhoneInput(tel);
            if (!cleanPhone) return;
            imported.push({
              id: `device-${Date.now()}-${idx}-${tIdx}`,
              name: rawName || cleanPhone,
              phone: cleanPhone,
              city: t.chat.deviceContactsBadge,
              handle: deriveUsername(rawName || cleanPhone),
              source: 'device',
            });
          });
        } else if (rawName) {
          imported.push({
            id: `device-${Date.now()}-${idx}`,
            name: rawName,
            phone: '',
            city: t.chat.deviceContactsBadge,
            handle: deriveUsername(rawName),
            source: 'device',
          });
        }
      });
      return imported;
    } catch {
      return null;
    }
  };

  const handleOpenPhoneContactsPicker = async () => {
    if (isCurrentUserBlocked) return;
    setIsAttachMenuOpen(false);
    setContactSearchQuery('');
    setManualContactError('');
    setIsAddingManualContact(false);

    const picked = await tryNativeContactPicker();
    if (picked && picked.length > 0) {
      mergeSavedPhoneContacts(picked);
      if (picked.length === 1 && picked[0].phone) {
        handleSharePhoneContactDirectly(picked[0]);
        return;
      }
      onShowToast?.(t.chat.contactsSyncedToast(picked.length));
    }

    setIsContactPickerOpen(true);
  };

  const handleSyncOrImportContacts = async () => {
    const picked = await tryNativeContactPicker();
    if (picked === null) {
      vcfInputRef.current?.click();
      return;
    }
    if (picked.length > 0) {
      mergeSavedPhoneContacts(picked);
      onShowToast?.(t.chat.contactsSyncedToast(picked.length));
    }
  };

  const handleVcfFileImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const content = await file.text();
      const parsed = parseVCardContacts(content);
      if (parsed.length > 0) {
        mergeSavedPhoneContacts(parsed);
        onShowToast?.(t.chat.contactsSyncedToast(parsed.length));
      }
    } catch {
      // Ignore malformed vCard file
    }
  };

  const handleSaveManualContactAndShare = (e: FormEvent) => {
    e.preventDefault();
    const cleanPhone = normalizePhoneInput(manualContactPhone);
    const digits = cleanPhone.replace(/\D/g, '');
    if (digits.length < 6) {
      setManualContactError(t.chat.invalidPhoneError);
      return;
    }
    const cleanName = manualContactName.trim() || cleanPhone;
    const newContact: PhoneContactItem = {
      id: `manual-${Date.now()}`,
      name: cleanName,
      phone: cleanPhone,
      city: t.chat.savedContactsBadge,
      handle: deriveUsername(cleanName),
      source: 'saved',
    };
    mergeSavedPhoneContacts([newContact]);
    handleSharePhoneContactDirectly(newContact);
  };

  const handleSaveContactFromBubble = (name: string, phone: string, city?: string) => {
    const savedItem: PhoneContactItem = {
      id: `saved-${Date.now()}`,
      name,
      phone,
      city: city || t.chat.savedContactsBadge,
      handle: deriveUsername(name),
      source: 'saved',
    };
    mergeSavedPhoneContacts([savedItem]);
    downloadContactVCard(name, phone, city);
    onShowToast?.(t.chat.contactSavedToast(name));
  };

  const handleApplyMediaEdits = (result: MediaEditorResult) => {
    setPendingMedia((prev) => {
      if (!prev || (prev.kind !== 'photo' && prev.kind !== 'video')) return prev;
      if (prev.previewUrl && prev.previewUrl !== result.previewUrl) {
        URL.revokeObjectURL(prev.previewUrl);
      }
      pendingPreviewUrlRef.current = result.previewUrl;
      return {
        ...prev,
        file: result.file,
        previewUrl: result.previewUrl,
        posterUrl: result.posterUrl || prev.posterUrl,
        mediaEdits: result.mediaEdits,
      };
    });
    setIsPreviewEditorOpen(false);
  };

  const handleConfirmSendPendingMedia = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!pendingMedia || isCurrentUserBlocked || isUploadingMedia) return;

    if (pendingMedia.kind === 'contact') {
      const attachment: MediaAttachment = {
        type: 'contact',
        contactName: pendingMedia.contactName,
        contactPhone: pendingMedia.contactPhone,
        contactCity: pendingMedia.contactCity,
        contactHandle: pendingMedia.contactHandle,
        label: pendingMedia.contactName,
      };
      onSendMessage(
        activeRoom,
        pendingMedia.caption.trim(),
        attachment,
        replyingTo ?? undefined
      );
      setReplyingTo(null);
      if (!isSharedMediaOpen) {
        setDraft('');
      }
      setPendingMedia(null);
      return;
    }

    setIsUploadingMedia(true);
    const {
      file,
      kind,
      previewUrl,
      posterUrl: existingPoster,
      caption,
      isHd,
      mediaEdits,
    } = pendingMedia;
    try {
      let attachment: MediaAttachment;
      if (kind === 'photo') {
        const preparedFile = await prepareChatPhotoFile(file, isHd);
        const localId = await saveMediaToIndexedDB(preparedFile, 'image');
        const persistentUrl = localId
          ? `idb://${localId}`
          : (await compressImageToDataUrl(preparedFile)).dataUrl;
        attachment = {
          type: 'photo',
          url: persistentUrl,
          localMediaId: localId ?? undefined,
          fileName: preparedFile.name,
          fileSize: preparedFile.size,
          mimeType: preparedFile.type || 'image/jpeg',
          label: preparedFile.name,
          isHd: isHd || undefined,
        };
      } else if (kind === 'video') {
        const posterUrl = existingPoster || (await captureVideoPoster(file));
        const localId = await saveMediaToIndexedDB(file, 'video', posterUrl);
        const persistentUrl = localId
          ? `idb://${localId}`
          : await blobToDataUrl(file);
        attachment = {
          type: 'video',
          url: persistentUrl,
          localMediaId: localId ?? undefined,
          posterUrl,
          fileName: file.name,
          fileSize: file.size,
          mimeType: file.type || 'video/mp4',
          label: file.name,
          isHd: isHd || undefined,
          mediaEdits,
        };
      } else {
        const localId = await saveMediaToIndexedDB(file, 'file');
        const persistentUrl = localId
          ? `idb://${localId}`
          : await blobToDataUrl(file);
        attachment = {
          type: 'file',
          url: persistentUrl,
          localMediaId: localId ?? undefined,
          fileName: file.name,
          fileSize: file.size,
          mimeType: file.type || 'application/octet-stream',
          label: file.name,
        };
      }

      onSendMessage(activeRoom, caption.trim(), attachment, replyingTo ?? undefined);
      setReplyingTo(null);
      if (!isSharedMediaOpen) {
        setDraft('');
      }
      if (previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
      pendingPreviewUrlRef.current = null;
      setPendingMedia(null);
    } finally {
      setIsUploadingMedia(false);
    }
  };

  const renderMessageList = (
    heightClass: string,
    emptyLabel: string,
    unifiedPageScroll = false
  ) => {
    const hasCustomRoomTheme =
      isDirectRoom && activeRoomTheme.presetId !== 'default';
    return (
    <div
      ref={unifiedPageScroll ? undefined : communityListRef}
      className={
        unifiedPageScroll
          ? `relative z-10 flex-1 p-4 space-y-3 overflow-x-hidden ${
              hasCustomRoomTheme
                ? 'bg-transparent'
                : 'bg-slate-50/60 dark:bg-[#000000]/60'
            }`
          : `${heightClass} overflow-y-auto overflow-x-hidden p-4 space-y-3 bg-slate-50/60 dark:bg-[#000000]/60`
      }
    >
      {visibleRoomMessages.length === 0 ? (
        isDirectRoom ? (
          <div className="py-12 flex flex-col items-center justify-center text-center px-4">
            {isChatSearchOpen && trimmedChatSearch ? (
              <p
                className={`text-sm font-medium ${
                  isThemedDarkSurface
                    ? 'text-white drop-shadow-xs'
                    : 'text-slate-600 dark:text-[#B0B3B8]'
                }`}
              >
                {t.chat.noSearchMatches}
              </p>
            ) : (
              <>
                <p
                  className={`text-sm font-medium ${
                    isThemedDarkSurface
                      ? 'text-white drop-shadow-xs'
                      : 'text-slate-600 dark:text-[#B0B3B8]'
                  }`}
                >
                  {t.chat.emptyRoom(emptyLabel)}
                </p>
                <p
                  className={`text-xs mt-1 ${
                    isThemedDarkSurface
                      ? 'text-white/80 drop-shadow-xs'
                      : 'text-slate-500 dark:text-[#B0B3B8]'
                  }`}
                >
                  {t.chat.emptyRoomHint}
                </p>
              </>
            )}
          </div>
        ) : null
      ) : (
        visibleRoomMessages.map((msg) => {
          const isSent = msg.sender === currentUserName;
          const senderRoomId = getDirectRoomId(msg.sender);
          const senderDisplayName = isSent
            ? currentUserName
            : isDirectRoom
            ? activeDisplayName
            : getDisplayNameForPerson(msg.sender);
          const senderAvatarUrl = isSent
            ? null
            : isDirectRoom
            ? activeAvatarUrl
            : getAvatarUrlForRoom(senderRoomId);
          const liveTime = formatLiveMessageTime(msg.timestamp, msg.time, language);
          const receiptStatus = msg.status ?? 'seen';
          const isOnlyMediaBubble =
            !msg.text &&
            !msg.replyTo &&
            (msg.attachment?.type === 'sticker' || msg.attachment?.type === 'gif');
          const isMarked = isMarkMode && markedMessageIds.includes(msg.id);
          const swipeOffset =
            !isMarkMode && activeSwipe?.messageId === msg.id ? activeSwipe.offsetX : 0;
          const isHighlighted = highlightedMessageId === msg.id;

          return (
            <div
              key={msg.id}
              ref={(el) => {
                messageRefsMap.current[msg.id] = el;
              }}
              onContextMenu={(e) => {
                e.preventDefault();
              }}
              onTouchStart={(e) => {
                if (isMarkMode || isCurrentUserBlocked || e.touches.length !== 1) return;
                const touch = e.touches[0];
                swipeTrackerRef.current = {
                  messageId: msg.id,
                  msg,
                  startX: touch.clientX,
                  startY: touch.clientY,
                  locked: 'none',
                  triggered: false,
                  lastOffset: 0,
                  mode: 'touch',
                };
              }}
              onTouchMove={(e) => {
                const tracker = swipeTrackerRef.current;
                if (
                  isMarkMode ||
                  !tracker ||
                  tracker.mode !== 'touch' ||
                  tracker.messageId !== msg.id ||
                  e.touches.length !== 1
                ) {
                  return;
                }
                const touch = e.touches[0];
                const dx = touch.clientX - tracker.startX;
                const dy = Math.abs(touch.clientY - tracker.startY);
                if (tracker.locked === 'none') {
                  if (dy > 10 && dy > Math.abs(dx)) {
                    tracker.locked = 'vertical';
                    return;
                  }
                  if (dx > 8 && dx > dy * 1.15) {
                    tracker.locked = 'horizontal';
                  } else {
                    return;
                  }
                }
                if (tracker.locked === 'horizontal') {
                  const clampedDx = Math.max(0, dx);
                  const elasticOffset =
                    clampedDx <= 40
                      ? clampedDx
                      : Math.min(56, 40 + (clampedDx - 40) * 0.45);
                  tracker.lastOffset = elasticOffset;
                  if (elasticOffset >= 40 && !tracker.triggered) {
                    tracker.triggered = true;
                    swipeTrackerRef.current = null;
                    triggerSwipeReply(msg);
                    return;
                  }
                  setActiveSwipe({ messageId: msg.id, offsetX: elasticOffset });
                }
              }}
              onTouchEnd={() => {
                const tracker = swipeTrackerRef.current;
                if (
                  tracker &&
                  tracker.mode === 'touch' &&
                  tracker.messageId === msg.id &&
                  !tracker.triggered &&
                  tracker.lastOffset >= 40
                ) {
                  triggerSwipeReply(msg);
                }
                swipeTrackerRef.current = null;
                setActiveSwipe(null);
              }}
              onTouchCancel={() => {
                swipeTrackerRef.current = null;
                setActiveSwipe(null);
              }}
              onMouseDown={(e) => {
                if (isMarkMode || e.button !== 0) return;
                const targetEl = e.target as HTMLElement | null;
                if (targetEl?.closest('button, a, input, video, audio')) return;
                handleBubbleMouseDown(msg, e.clientX, e.clientY);
              }}
              onPointerDown={(e) => {
                if (!isMarkMode) return;
                longPressTriggeredRef.current = false;
                cancelLongPress();
                pointerStartRef.current = { x: e.clientX, y: e.clientY };
                longPressTimerRef.current = window.setTimeout(() => {
                  longPressTimerRef.current = null;
                  longPressTriggeredRef.current = true;
                  triggerMarkHaptic();
                  toggleMarkMessage(msg.id);
                }, 350);
              }}
              onPointerMove={(e) => {
                if (!isMarkMode || !pointerStartRef.current) return;
                const dx = Math.abs(e.clientX - pointerStartRef.current.x);
                const dy = Math.abs(e.clientY - pointerStartRef.current.y);
                if (dx > 10 || dy > 10) {
                  cancelLongPress();
                }
              }}
              onPointerUp={() => cancelLongPress()}
              onPointerCancel={() => cancelLongPress()}
              onPointerLeave={() => cancelLongPress()}
              onClick={() => {
                if (!isMarkMode) return;
                if (longPressTriggeredRef.current) {
                  longPressTriggeredRef.current = false;
                  return;
                }
                triggerMarkHaptic();
                toggleMarkMessage(msg.id);
              }}
              aria-selected={isMarkMode ? isMarked : undefined}
              className={`relative flex items-end gap-2 ${
                isSent ? 'justify-end' : 'justify-start'
              } ${
                isHighlighted
                  ? 'rounded-2xl px-2 py-1.5 -mx-1 bg-[#1877F2]/15 dark:bg-[#1877F2]/25 ring-2 ring-[#1877F2] transition-all duration-300'
                  : ''
              } ${
                isMarkMode
                  ? `cursor-pointer select-none rounded-2xl px-2 py-1.5 -mx-1 transition-all ${
                      isMarked
                        ? 'bg-[#E41E3F]/10 dark:bg-[#E41E3F]/20 ring-1 ring-[#E41E3F]/35'
                        : 'hover:bg-slate-100/75 dark:hover:bg-[#1B1B1F]/75'
                    }`
                  : ''
              }`}
            >
              {/* === START: CHAT === */}
              {/* Circular Reply Indicator revealed on Press & Swipe-Right */}
              {!isMarkMode && swipeOffset > 2 && (
                <span
                  aria-hidden="true"
                  style={{
                    opacity: Math.min(1, swipeOffset / 28),
                    transform: `translateY(-50%) scale(${
                      0.65 + 0.35 * Math.min(1, swipeOffset / 40)
                    })`,
                  }}
                  className={`pointer-events-none absolute left-1 top-1/2 z-0 w-9 h-9 rounded-full flex items-center justify-center shadow-md transition-colors ${
                    swipeOffset >= 40
                      ? 'bg-[#1877F2] text-white'
                      : 'bg-white dark:bg-[#242429] text-[#1877F2] dark:text-[#60A5FA] border border-slate-200 dark:border-[#3A3A44]'
                  }`}
                >
                  <CornerUpLeft className="w-4 h-4" />
                </span>
              )}
              {/* === END: CHAT === */}

              {isMarkMode && (
                <span
                  aria-hidden="true"
                  className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 mb-1 transition-all ${
                    isMarked
                      ? 'bg-[#E41E3F] text-white shadow-xs scale-105'
                      : 'border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-[#111113]'
                  }`}
                >
                  {isMarked && <Check className="w-3 h-3 stroke-[3]" />}
                </span>
              )}

              {!isSent && (
                <button
                  type="button"
                  disabled={isMarkMode}
                  onClick={() => {
                    if (!isMarkMode) onOpenUserProfile?.(msg.sender);
                  }}
                  aria-label={t.chat.viewProfileAria(senderDisplayName)}
                  style={
                    swipeOffset > 0
                      ? { transform: `translate3d(${swipeOffset}px, 0, 0)` }
                      : undefined
                  }
                  className={`relative z-10 rounded-full shrink-0 ${
                    swipeOffset === 0 ? 'transition-transform duration-200 ease-out' : ''
                  } ${
                    isMarkMode ? 'pointer-events-none' : 'cursor-pointer hover:opacity-90'
                  }`}
                >
                  <UserAvatar
                    name={senderDisplayName}
                    avatarUrl={senderAvatarUrl}
                    sizeClass="w-7 h-7"
                    textClass="text-xs"
                  />
                </button>
              )}

              <div
                style={{
                  ...(swipeOffset > 0
                    ? { transform: `translate3d(${swipeOffset}px, 0, 0)` }
                    : {}),
                  ...(isSent && !isMarked && !isOnlyMediaBubble && sentBubbleBgStyle
                    ? { background: sentBubbleBgStyle }
                    : {}),
                }}
                className={`relative z-10 max-w-[78%] rounded-2xl ${
                  swipeOffset === 0 ? 'transition-all duration-200 ease-out' : 'transition-colors'
                } ${
                  isOnlyMediaBubble
                    ? isMarked
                      ? 'bg-rose-500/20 dark:bg-rose-500/25 ring-2 ring-[#E41E3F] dark:ring-rose-400 p-1.5'
                      : 'bg-transparent p-1'
                    : isMarked
                    ? `bg-gradient-to-br from-rose-100 via-amber-50 to-orange-100 dark:from-rose-950/90 dark:via-[#2C1222] dark:to-amber-950/80 border-2 border-[#E41E3F] dark:border-rose-400 text-slate-900 dark:text-white shadow-md ${
                        isSent ? 'rounded-br-sm' : 'rounded-bl-sm'
                      } px-3.5 py-2.5`
                    : isSent
                    ? `${sentBubbleBgStyle ? 'shadow-sm' : 'bg-[#1877F2]'} text-white rounded-br-sm px-3.5 py-2.5`
                    : 'bg-[#E8F0FE] dark:bg-[#202531] border border-[rgba(66,133,244,0.22)] text-[#1F1F1F] dark:text-[#E8EAED] shadow-[0_1px_2px_rgba(66,133,244,0.08)] rounded-bl-sm px-3.5 py-2.5'
                } ${isMarkMode ? 'pointer-events-none' : ''}`}
              >
                {!isSent && !isOnlyMediaBubble && !isDirectRoom && (
                  <p
                    className={`text-[11px] font-bold mb-0.5 ${
                      isMarked
                        ? 'text-[#E41E3F] dark:text-rose-300'
                        : 'text-[#1877F2] dark:text-[#60A5FA]'
                    }`}
                  >
                    {senderDisplayName}
                  </p>
                )}

                {/* === START: CHAT === */}
                {/* Quoted Reply Card inside Message Bubble (tapping scrolls & highlights original message) */}
                {msg.replyTo && (
                  <button
                    type="button"
                    onClick={(e) => {
                      if (isMarkMode) return;
                      e.stopPropagation();
                      scrollToAndHighlightMessage(msg.replyTo!.messageId);
                    }}
                    className={`w-full text-left mb-2 px-2.5 py-1.5 rounded-xl border-l-[3px] transition-colors cursor-pointer ${
                      isSent
                        ? 'bg-white/15 hover:bg-white/25 border-white text-white'
                        : 'bg-white/75 dark:bg-[#282E3D] hover:bg-white/95 dark:hover:bg-[#31384A] border-[#1A73E8] text-[#1F1F1F] dark:text-[#E8EAED]'
                    }`}
                  >
                    <p
                      className={`text-[11px] font-extrabold truncate ${
                        isSent ? 'text-white' : 'text-[#1877F2] dark:text-[#60A5FA]'
                      }`}
                    >
                      {msg.replyTo.sender === currentUserName
                        ? t.chat.replyYouLabel
                        : getDisplayNameForPerson(msg.replyTo.sender)}
                    </p>
                    <p
                      className={`text-xs truncate ${
                        isSent ? 'text-white/85' : 'text-slate-600 dark:text-[#B0B3B8]'
                      }`}
                    >
                      {msg.replyTo.textPreview}
                    </p>
                  </button>
                )}
                {/* === END: CHAT === */}

                {msg.attachment && (
                  <div className={msg.text ? 'mb-2' : ''}>
                    {msg.attachment.type === 'photo' ? (
                      <div className="relative inline-block">
                        <ChatPhotoBubbleMedia
                          attachment={msg.attachment}
                          onOpenLightbox={(url, caption) =>
                            setLightboxMedia({ url, caption })
                          }
                        />
                        {msg.attachment.isHd && (
                          <span className="pointer-events-none absolute top-2 left-2 px-1.5 py-0.5 rounded-md bg-black/70 border border-white/25 text-white text-[10px] font-extrabold tracking-wide">
                            {t.chat.hdLabel}
                          </span>
                        )}
                      </div>
                    ) : msg.attachment.type === 'video' && msg.attachment.url ? (
                      <div className="relative w-[min(240px,62vw)] rounded-xl overflow-hidden">
                        <FeedVideoPlayer
                          src={msg.attachment.url}
                          localMediaId={msg.attachment.localMediaId}
                          posterUrl={msg.attachment.posterUrl}
                          mediaEdits={msg.attachment.mediaEdits}
                          showNativeControls
                          className="max-h-[260px] rounded-xl"
                        />
                        {msg.attachment.isHd && (
                          <span className="pointer-events-none absolute top-2 left-2 z-10 px-1.5 py-0.5 rounded-md bg-black/70 border border-white/25 text-white text-[10px] font-extrabold tracking-wide">
                            {t.chat.hdLabel}
                          </span>
                        )}
                      </div>
                    ) : msg.attachment.type === 'file' ? (
                      <ChatFileAttachmentCard
                        attachment={msg.attachment}
                        isSentBubble={isSent}
                        downloadLabel={t.chat.downloadFileBtn}
                      />
                    ) : msg.attachment.type === 'contact' ? (
                      <ChatContactBubbleCard
                        attachment={msg.attachment}
                        isSentBubble={isSent}
                        contactCardLabel={t.chat.contactCardLabel}
                        callLabel={t.chat.callContactBtn}
                        saveLabel={t.chat.saveContactBtn}
                        savedLabel={t.chat.savedContactBtn}
                        isSaved={savedPhoneSet.has(
                          sanitizeTelHref(
                            msg.attachment.contactPhone ||
                              generateDeterministicIndianPhone(
                                msg.attachment.contactName || 'Contact'
                              )
                          )
                        )}
                        onSaveContact={handleSaveContactFromBubble}
                        onViewProfile={onOpenUserProfile}
                      />
                    ) : msg.attachment.type === 'voice' ? (
                      <ChatVoiceBubble
                        messageId={msg.id}
                        attachment={msg.attachment}
                        isSentBubble={isSent}
                        isPlaying={playingAudioMsgId === msg.id}
                        progressRatio={
                          playingAudioMsgId === msg.id ? playingProgressRatio : 0
                        }
                        playAria={t.chat.voiceNotePlayAria}
                        pauseAria={t.chat.voiceNotePauseAria}
                        voiceLabel={t.chat.voiceNotePreviewLabel}
                        onTogglePlay={handleToggleBubbleAudio}
                      />
                    ) : msg.attachment.type === 'location' ? (
                      <ChatLocationBubble
                        attachment={msg.attachment}
                        isSentBubble={isSent}
                        badgeLabel={t.chat.locationCardBadge}
                        openMapLabel={t.chat.openMapBtn}
                      />
                    ) : msg.attachment.type === 'poll' ? (
                      <ChatPollBubble
                        messageId={msg.id}
                        attachment={msg.attachment}
                        isSentBubble={isSent}
                        selectedOptionId={pollVotesMap[msg.id]}
                        voteHint={t.chat.pollVoteHint}
                        totalVotesLabel={t.chat.pollTotalVotes}
                        onVote={handleVotePollOption}
                      />
                    ) : msg.attachment.type === 'invite' ? (
                      <ChatInviteBubble
                        attachment={msg.attachment}
                        isSentBubble={isSent}
                        badgeLabel={t.chat.inviteCardBadge}
                        headline={t.chat.inviteCardHeadline}
                        copyLabel={t.chat.inviteCardCopyBtn}
                        onCopyInvite={(url) => void handleCopyInviteLink(url)}
                      />
                    ) : (
                      <MediaAttachmentPreview attachment={msg.attachment} compact />
                    )}
                  </div>
                )}

                {msg.text && (
                  <p className="text-sm leading-snug break-words">
                    {isChatSearchOpen && trimmedChatSearch
                      ? highlightTextMatch(msg.text, chatSearchQuery, isSent)
                      : msg.text}
                  </p>
                )}

                {msg.text && msg.translation?.translatedText && (
                  <div
                    dir={getChatTranslateLanguage(msg.translation.targetLang).isRtl ? 'rtl' : 'ltr'}
                    className={`mt-1.5 pt-1.5 border-t text-xs opacity-85 leading-snug break-words ${
                      isMarked
                        ? 'border-rose-300/70 dark:border-rose-400/40 text-rose-900 dark:text-rose-100'
                        : isSent
                        ? 'border-white/25 text-white/95'
                        : 'border-[rgba(66,133,244,0.22)] dark:border-white/15 text-slate-700 dark:text-[#D5DAE4]'
                    }`}
                  >
                    <span className="font-semibold">🌐 {msg.translation.targetLabel}: </span>
                    <span>{msg.translation.translatedText}</span>
                  </div>
                )}

                <div
                  className={`mt-1 flex items-center justify-end gap-1 text-[10px] tabular-nums ${
                    isMarked
                      ? 'text-rose-700 dark:text-rose-200 font-semibold'
                      : isOnlyMediaBubble
                      ? 'text-slate-500 dark:text-[#B0B3B8]'
                      : isSent
                      ? 'text-white/85'
                      : 'text-[#475569] dark:text-[#9AA0A6]'
                  }`}
                >
                  <span>{liveTime}</span>
                  {isSent && (
                    <>
                      <span aria-hidden="true">·</span>
                      {receiptStatus === 'seen' ? (
                        <span className="inline-flex items-center gap-0.5 font-semibold">
                          <CheckCheck className="w-3 h-3" />
                          <span>{t.chat.seenStatus}</span>
                        </span>
                      ) : receiptStatus === 'delivered' ? (
                        <span className="inline-flex items-center gap-0.5">
                          <CheckCheck className="w-3 h-3" />
                          <span>{t.chat.deliveredStatus}</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-0.5">
                          <Check className="w-3 h-3" />
                          <span>{t.chat.sentStatus}</span>
                        </span>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })
      )}
      <div ref={listEndRef} />
    </div>
    );
  };

  // === START: CHAT ===
  const fixedBottomComposer =
    isConversationActive &&
    !isMarkMode &&
    !isAvatarModalOpen &&
    !isAvatarEditorOpen &&
    !isNameEditModalOpen &&
    !isThemeModalOpen &&
    !isRecycleBinOpen &&
    !activeCall &&
    !isSharedMediaOpen &&
    !pendingMedia &&
    !isCameraCaptureOpen &&
    !isContactPickerOpen &&
    !isMoreSheetOpen &&
    !isInviteSheetOpen &&
    !isPollModalOpen &&
    typeof document !== 'undefined'
      ? createPortal(
          <>
            {isAttachMenuOpen && (
              <div
                aria-hidden="true"
                data-overlay-backdrop="true"
                data-no-tab-swipe="true"
                onMouseDown={(e) => e.stopPropagation()}
                onPointerDown={(e) => e.stopPropagation()}
                onTouchStart={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsAttachMenuOpen(false);
                }}
                className="fixed inset-0 z-40 bg-transparent"
              />
            )}
            <div
              className={`fixed bottom-0 inset-x-0 ${
                isAttachMenuOpen ? 'z-50' : 'z-30'
              } bg-white/95 dark:bg-[#111113]/95 backdrop-blur-md border-t border-slate-200/80 dark:border-[#242429] px-3 pt-2.5 sm:px-4 shadow-[0_-4px_20px_rgba(15,23,42,0.06)] dark:shadow-[0_-4px_20px_rgba(0,0,0,0.45)]`}
              style={{ paddingBottom: 'max(0.625rem, env(safe-area-inset-bottom))' }}
            >
              {isCurrentUserBlocked ? (
                <div className="max-w-2xl mx-auto w-full min-h-[44px] flex items-center justify-between gap-3 px-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Ban className="w-4 h-4 text-[#E41E3F] shrink-0" />
                    <p className="text-xs sm:text-sm font-medium text-slate-600 dark:text-[#B0B3B8] truncate">
                      {t.chat.blockedBanner(activePersonName)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onUnblockUser?.(activePersonName)}
                    className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-[#1B1B1F] hover:bg-slate-200 dark:hover:bg-[#2A2A30] text-slate-900 dark:text-[#E4E6EB] text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {t.chat.unblockBtn}
                  </button>
                </div>
              ) : (
                <div ref={attachMenuContainerRef} className="relative max-w-2xl mx-auto w-full">
                  {/* === START: CHAT === */}
                  {/* 6-Option Attachment Popup Grid (Camera, Gallery, Documents, Contact, More, Invite) */}
                  {isAttachMenuOpen && (
                    <div
                      role="dialog"
                      aria-label={t.chat.attachMenuTitle}
                      className="absolute bottom-[calc(100%+12px)] left-0 right-0 sm:right-auto sm:w-[340px] max-w-full box-border overflow-x-hidden rounded-2xl bg-white dark:bg-[#161619] border border-zinc-300 dark:border-[#303038] shadow-2xl p-3.5 sm:p-4 z-50"
                    >
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-[#B0B3B8]">
                        {t.chat.attachMenuTitle}
                      </p>
                      <button
                        type="button"
                        onClick={() => setIsAttachMenuOpen(false)}
                        aria-label={t.common.close}
                        className="w-6 h-6 rounded-full hover:bg-slate-100 dark:hover:bg-[#242429] text-slate-500 dark:text-[#B0B3B8] flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setIsAttachMenuOpen(false);
                          setIsCameraCaptureOpen(true);
                        }}
                        className="flex flex-col items-center gap-1.5 p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-[#242429] transition-colors cursor-pointer"
                      >
                        <span className="w-12 h-12 rounded-2xl bg-gradient-to-br from-rose-500 to-orange-500 text-white shadow-md flex items-center justify-center">
                          <Camera className="w-5 h-5" />
                        </span>
                        <span className="text-xs font-semibold text-slate-800 dark:text-[#E4E6EB] whitespace-nowrap">
                          {t.chat.attachCamera}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setIsAttachMenuOpen(false);
                          galleryInputRef.current?.click();
                        }}
                        className="flex flex-col items-center gap-1.5 p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-[#242429] transition-colors cursor-pointer"
                      >
                        <span className="w-12 h-12 rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow-md flex items-center justify-center">
                          <ImageIcon className="w-5 h-5" />
                        </span>
                        <span className="text-xs font-semibold text-slate-800 dark:text-[#E4E6EB] whitespace-nowrap">
                          {t.chat.attachGallery}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setIsAttachMenuOpen(false);
                          documentInputRef.current?.click();
                        }}
                        className="flex flex-col items-center gap-1.5 p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-[#242429] transition-colors cursor-pointer"
                      >
                        <span className="w-12 h-12 rounded-2xl bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-md flex items-center justify-center">
                          <FileText className="w-5 h-5" />
                        </span>
                        <span className="text-xs font-semibold text-slate-800 dark:text-[#E4E6EB] whitespace-nowrap">
                          {t.chat.attachDocuments}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleOpenPhoneContactsPicker()}
                        className="flex flex-col items-center gap-1.5 p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-[#242429] transition-colors cursor-pointer"
                      >
                        <span className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md flex items-center justify-center">
                          <Contact className="w-5 h-5" />
                        </span>
                        <span className="text-xs font-semibold text-slate-800 dark:text-[#E4E6EB] whitespace-nowrap">
                          {t.chat.attachContact}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setIsAttachMenuOpen(false);
                          setIsMoreSheetOpen(true);
                        }}
                        className="flex flex-col items-center gap-1.5 p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-[#242429] transition-colors cursor-pointer"
                      >
                        <span className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-md flex items-center justify-center">
                          <LayoutGrid className="w-5 h-5" />
                        </span>
                        <span className="text-xs font-semibold text-slate-800 dark:text-[#E4E6EB] whitespace-nowrap">
                          {t.chat.attachMore}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setIsAttachMenuOpen(false);
                          setIsInviteSheetOpen(true);
                        }}
                        className="flex flex-col items-center gap-1.5 p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-[#242429] transition-colors cursor-pointer"
                      >
                        <span className="w-12 h-12 rounded-2xl bg-gradient-to-br from-pink-500 to-rose-600 text-white shadow-md flex items-center justify-center">
                          <UserPlus className="w-5 h-5" />
                        </span>
                        <span className="text-xs font-semibold text-slate-800 dark:text-[#E4E6EB] whitespace-nowrap">
                          {t.chat.attachInvite}
                        </span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Reply Preview Banner above bottom message input */}
                {replyingTo && !isRecordingVoice && (
                  <div className="mb-2 flex items-center gap-2.5 rounded-xl bg-slate-100/95 dark:bg-[#1B1B22] border border-slate-200/80 dark:border-[#2C2C36] px-2.5 py-2 shadow-xs">
                    <span
                      aria-hidden="true"
                      className="w-1 self-stretch rounded-full bg-[#1877F2] shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-extrabold text-[#1877F2] dark:text-[#60A5FA] flex items-center gap-1 truncate">
                        <CornerUpLeft className="w-3 h-3 shrink-0" />
                        <span className="truncate">
                          {replyingTo.sender === currentUserName
                            ? t.chat.replyYouLabel
                            : getDisplayNameForPerson(replyingTo.sender)}
                        </span>
                      </p>
                      <p className="text-xs text-slate-600 dark:text-[#B0B3B8] truncate">
                        {replyingTo.textPreview}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setReplyingTo(null)}
                      aria-label={t.chat.cancelReplyAria}
                      className="w-8 h-8 rounded-full hover:bg-slate-200/80 dark:hover:bg-[#2A2A34] text-slate-500 dark:text-[#B0B3B8] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {/* Live Translated Typing Preview Bar */}
                {isTranslateActive &&
                  !isRecordingVoice &&
                  !pendingVoiceNote &&
                  (Boolean(draft.trim() && hasTranslatableContent(draft)) ||
                    Boolean(translateNotice)) && (
                    <div className="mb-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-indigo-50/95 via-purple-50/90 to-pink-50/90 dark:from-[#16192C]/95 dark:via-[#1E1932]/95 dark:to-[#28182C]/95 border border-indigo-200/70 dark:border-indigo-400/25 flex items-center gap-2 min-w-0 shadow-xs">
                      <span className="shrink-0 text-[11px] font-bold text-indigo-700 dark:text-indigo-300 whitespace-nowrap">
                        🌐 {activeTranslateLangObj.badgeLabel}:
                      </span>
                      {isTranslatingDraft ? (
                        <span className="text-xs text-slate-500 dark:text-slate-300 italic animate-pulse truncate">
                          Translating...
                        </span>
                      ) : translateNotice ? (
                        <span className="text-[11px] text-rose-600 dark:text-rose-300 truncate">
                          {translateNotice}
                        </span>
                      ) : (
                        <span
                          dir={activeTranslateLangObj.isRtl ? 'rtl' : 'ltr'}
                          className="text-xs font-medium text-slate-800 dark:text-slate-100 truncate flex-1 min-w-0"
                        >
                          {liveTranslatedDraft}
                        </span>
                      )}
                    </div>
                  )}

                <form
                  onSubmit={handleSubmit}
                  className="w-full min-w-0 flex items-center gap-1.5 sm:gap-2"
                >
                  {isRecordingVoice ? (
                    <div className="flex-1 min-w-0 min-h-[44px] flex items-center justify-between gap-2.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-500/40 rounded-xl px-3">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-2.5 h-2.5 rounded-full bg-rose-600 animate-pulse shrink-0" />
                        <span className="text-xs sm:text-sm font-bold text-rose-700 dark:text-rose-300 tabular-nums whitespace-nowrap">
                          {t.chat.voiceNoteRecordingLabel} {formatVoiceDuration(recordingSeconds)}...
                        </span>
                      </div>
                      <div
                        aria-hidden="true"
                        className="flex items-center gap-1 h-5 shrink-0"
                      >
                        {[45, 85, 60, 95, 50, 80, 40].map((h, i) => (
                          <span
                            key={i}
                            style={{ height: `${h}%` }}
                            className="w-1 rounded-full bg-rose-500/75 animate-pulse"
                          />
                        ))}
                      </div>
                    </div>
                  ) : pendingVoiceNote ? (
                    <div className="flex-1 min-w-0 min-h-[44px] flex items-center gap-2 bg-blue-50/90 dark:bg-[#172133] border border-blue-200 dark:border-blue-500/35 rounded-xl px-2 py-1">
                      <button
                        type="button"
                        onClick={handleTogglePreviewPlayback}
                        aria-label={
                          isPreviewPlaying
                            ? t.chat.voiceNotePauseAria
                            : t.chat.voiceNotePlayAria
                        }
                        className="w-9 h-9 rounded-full bg-[#1877F2] hover:bg-[#166FE5] text-white flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                      >
                        {isPreviewPlaying ? (
                          <Pause className="w-4 h-4 fill-current" />
                        ) : (
                          <Play className="w-4 h-4 fill-current translate-x-[1px]" />
                        )}
                      </button>

                      <div className="min-w-0 flex-1 flex flex-col justify-center">
                        <div className="flex items-center gap-[2px] h-3.5" aria-hidden="true">
                          {pendingVoiceNote.waveform.map((pct, idx) => (
                            <span
                              key={idx}
                              style={{ height: `${Math.max(25, pct)}%` }}
                              className="flex-1 rounded-full bg-[#1877F2]/65 dark:bg-blue-400/70"
                            />
                          ))}
                        </div>
                        <p className="text-[11px] font-bold text-slate-700 dark:text-slate-200 tabular-nums truncate mt-0.5">
                          {t.chat.voiceNotePreviewLabel} ·{' '}
                          {formatVoiceDuration(pendingVoiceNote.durationSec)}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={discardPendingVoiceNote}
                        aria-label={t.chat.voiceNoteDeleteAria}
                        title={t.chat.voiceNoteDeleteAria}
                        className="w-8 h-8 rounded-lg hover:bg-rose-100 dark:hover:bg-rose-500/20 text-slate-500 hover:text-rose-600 dark:text-slate-300 dark:hover:text-rose-400 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex-1 min-w-0 flex items-center gap-1.5 bg-white/95 dark:bg-[#1B1B1F] chat-hairline-glow rounded-2xl px-2 py-0.5 transition-colors">
                      <button
                        type="button"
                        disabled={isUploadingMedia}
                        onClick={() => {
                          setIsEmojiPickerOpen(false);
                          setIsAttachMenuOpen((prev) => !prev);
                        }}
                        aria-label={t.chat.attachMediaAria}
                        aria-expanded={isAttachMenuOpen}
                        title={t.chat.attachMediaAria}
                        className={`w-8 h-8 rounded-xl chat-hairline-glow flex items-center justify-center transition-colors cursor-pointer shrink-0 disabled:opacity-50 ${
                          isAttachMenuOpen
                            ? 'bg-[#1877F2] text-white'
                            : 'bg-slate-100/90 dark:bg-[#242429] hover:bg-slate-200/80 dark:hover:bg-[#2E2E36] text-slate-700 dark:text-[#E4E6EB]'
                        }`}
                      >
                        <Paperclip className="w-4 h-4" />
                      </button>
                      <input
                        ref={messageInputRef}
                        type="text"
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        placeholder={t.chat.inputPlaceholder}
                        aria-label={t.chat.inputAria}
                        className="flex-1 w-full min-w-0 min-h-[42px] py-2 px-1 bg-transparent text-sm text-slate-900 dark:text-[#E4E6EB] placeholder:text-slate-500 dark:placeholder:text-[#B0B3B8] focus:outline-none"
                      />
                      <EmojiGifPicker
                        placement="top"
                        align="right"
                        compactButton
                        usePortal
                        buttonClassName={`w-8 h-8 rounded-xl chat-hairline-glow flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                          isEmojiPickerOpen
                            ? 'bg-[#1877F2]/15 text-[#1877F2] dark:bg-[#1877F2]/25 dark:text-[#60A5FA]'
                            : 'bg-slate-100/90 dark:bg-[#242429] hover:bg-slate-200/80 dark:hover:bg-[#2E2E36] text-slate-700 dark:text-[#E4E6EB]'
                        }`}
                        isOpen={isEmojiPickerOpen}
                        onOpenChange={(next) => {
                          if (next) {
                            setIsAttachMenuOpen(false);
                          }
                          setIsEmojiPickerOpen(next);
                        }}
                        onBeforeOpen={() => setIsAttachMenuOpen(false)}
                        targetInputRef={messageInputRef}
                        onSelectEmoji={(emoji) =>
                          insertTextAtCursor(messageInputRef.current, draft, emoji, setDraft)
                        }
                        onSelectAttachment={(attachment) => {
                          onSendMessage(
                            activeRoom,
                            draft.trim(),
                            attachment,
                            replyingTo ?? undefined
                          );
                          setDraft('');
                          setReplyingTo(null);
                        }}
                      />
                    </div>
                  )}

                  {!pendingVoiceNote && (
                    <button
                      type="button"
                      disabled={isUploadingMedia}
                      onContextMenu={(e) => e.preventDefault()}
                      onPointerDown={(e) => {
                        e.preventDefault();
                        void startVoiceRecording();
                      }}
                      onPointerUp={() => finishVoiceRecordingCapture()}
                      onPointerCancel={() => finishVoiceRecordingCapture()}
                      aria-label={t.chat.voiceNoteHoldAria}
                      title={t.chat.voiceNoteHoldAria}
                      className={`w-11 h-11 rounded-xl chat-hairline-glow flex items-center justify-center transition-all cursor-pointer select-none touch-none shrink-0 ${
                        isRecordingVoice
                          ? 'bg-rose-600 text-white scale-105 shadow-lg shadow-rose-500/40'
                          : 'bg-slate-100 dark:bg-[#1B1B1F] hover:bg-slate-200 dark:hover:bg-[#2A2A30] text-slate-700 dark:text-[#E4E6EB]'
                      }`}
                    >
                      <Mic className="w-[18px] h-[18px]" />
                    </button>
                  )}

                  <button
                    type="submit"
                    disabled={(!draft.trim() && !pendingVoiceNote) || isRecordingVoice || isUploadingMedia}
                    aria-label={t.chat.sendBtn}
                    className="min-h-[44px] px-3 sm:px-4 py-2 rounded-xl btn-royal-glow chat-hairline-glow bg-[#1877F2] disabled:bg-slate-200 dark:disabled:bg-[#1B1B1F] disabled:text-slate-400 dark:disabled:text-[#65676B] text-white text-sm font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0"
                  >
                    <Send className="w-4 h-4 shrink-0" />
                    <span className="hidden sm:inline">{t.chat.sendBtn}</span>
                  </button>
                </form>
                {/* === END: CHAT === */}
              </div>
            )}
            </div>
          </>,
          document.body
        )
      : null;
  // === END: CHAT ===

  // === START: CHAT ===
  const markModeBottomBar =
    isMarkMode &&
    isDirectRoom &&
    !isAvatarModalOpen &&
    !isAvatarEditorOpen &&
    !isNameEditModalOpen &&
    !isThemeModalOpen &&
    !isRecycleBinOpen &&
    !activeCall &&
    !isSharedMediaOpen &&
    !pendingMedia &&
    !isCameraCaptureOpen &&
    !isContactPickerOpen &&
    !isMoreSheetOpen &&
    !isInviteSheetOpen &&
    !isPollModalOpen &&
    typeof document !== 'undefined'
      ? createPortal(
          <div
            className="fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-[#111113]/95 backdrop-blur-md border-t border-slate-200/80 dark:border-[#242429] px-3 pt-2.5 sm:px-4 shadow-[0_-4px_20px_rgba(15,23,42,0.08)] dark:shadow-[0_-4px_20px_rgba(0,0,0,0.45)]"
            style={{ paddingBottom: 'max(0.625rem, env(safe-area-inset-bottom))' }}
          >
            <div className="max-w-2xl mx-auto w-full flex items-center gap-2.5">
              <button
                type="button"
                disabled={markedMessageIds.length === 0}
                onClick={handleDeleteMarkedSelection}
                className="flex-1 min-h-[46px] px-4 py-2.5 rounded-2xl bg-[#E41E3F] hover:bg-[#c81835] disabled:bg-slate-200 dark:disabled:bg-[#1B1B1F] disabled:text-slate-400 dark:disabled:text-[#65676B] text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer disabled:cursor-not-allowed tabular-nums"
              >
                <Trash2 className="w-4 h-4 shrink-0" />
                <span>{t.chat.deleteSelectedCountBtn(markedMessageIds.length)}</span>
              </button>
            </div>
          </div>,
          document.body
        )
      : null;
  // === END: CHAT ===

  const clearConfirmModal =
    isClearConfirmOpen && typeof document !== 'undefined'
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="clear-chat-title"
            className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
            onClick={() => setIsClearConfirmOpen(false)}
          >
            <div
              className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#111113] border border-slate-200 dark:border-[#242429] p-5 shadow-2xl space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3
                    id="clear-chat-title"
                    className="font-display text-base font-bold text-slate-900 dark:text-[#E4E6EB]"
                  >
                    {t.chat.clearChatConfirmTitle}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-[#B0B3B8] mt-1 leading-relaxed">
                    {t.chat.clearChatConfirmSub(activePersonName)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsClearConfirmOpen(false)}
                  aria-label={t.common.close}
                  className="w-8 h-8 rounded-full bg-slate-100 dark:bg-[#1B1B1F] hover:bg-slate-200 dark:hover:bg-[#2A2A30] text-slate-600 dark:text-[#B0B3B8] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    exitMarkMode();
                    onClearRoomMessages?.(activeRoom, activePersonName);
                    setIsClearConfirmOpen(false);
                  }}
                  className="min-h-[42px] px-3.5 py-2.5 rounded-xl bg-[#E41E3F] hover:bg-[#c81835] text-white text-sm font-bold inline-flex items-center justify-center gap-1.5 shadow-sm transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Trash2 className="w-4 h-4 shrink-0" />
                  <span>{t.chat.clearChatConfirmBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsClearConfirmOpen(false);
                    setMarkedMessageIds([]);
                    setIsMarkMode(true);
                  }}
                  className="min-h-[42px] px-3.5 py-2.5 rounded-xl btn-royal-glow bg-[#1877F2] text-white text-sm font-bold inline-flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer whitespace-nowrap"
                >
                  <CheckSquare className="w-4 h-4 shrink-0" />
                  <span>{t.chat.markMessagesBtn}</span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  const blockReportModal =
    isBlockModalOpen && typeof document !== 'undefined'
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="block-report-title"
            className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
            onClick={() => setIsBlockModalOpen(false)}
          >
            <div
              className="w-full max-w-md rounded-2xl bg-white dark:bg-[#111113] border border-slate-200 dark:border-[#242429] p-5 shadow-2xl space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-[#E41E3F]/10 text-[#E41E3F] flex items-center justify-center shrink-0">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3
                    id="block-report-title"
                    className="font-display text-base font-bold text-slate-900 dark:text-[#E4E6EB]"
                  >
                    {t.chat.blockModalTitle(activePersonName)}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-[#B0B3B8] mt-1 leading-relaxed">
                    {t.chat.blockModalSub}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-[#B0B3B8]">
                  {t.chat.blockReasonLabel}
                </p>
                <div className="space-y-1.5">
                  {(['spam', 'harassment', 'fake', 'other'] as BlockReasonKey[]).map(
                    (reasonKey) => {
                      const isSelected = blockReason === reasonKey;
                      return (
                        <button
                          key={reasonKey}
                          type="button"
                          onClick={() => setBlockReason(reasonKey)}
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-left text-sm font-medium flex items-center justify-between transition-colors cursor-pointer ${
                            isSelected
                              ? 'border-[#E41E3F] bg-[#E41E3F]/5 text-slate-900 dark:text-[#E4E6EB]'
                              : 'border-slate-200 dark:border-[#242429] bg-slate-50/60 dark:bg-[#1B1B1F]/60 text-slate-700 dark:text-[#B0B3B8] hover:bg-slate-100 dark:hover:bg-[#1B1B1F]'
                          }`}
                        >
                          <span>{t.chat.blockReasons[reasonKey]}</span>
                          <span
                            aria-hidden="true"
                            className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                              isSelected
                                ? 'border-[#E41E3F]'
                                : 'border-slate-300 dark:border-[#4B4F56]'
                            }`}
                          >
                            {isSelected && (
                              <span className="w-2 h-2 rounded-full bg-[#E41E3F]" />
                            )}
                          </span>
                        </button>
                      );
                    }
                  )}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsBlockModalOpen(false)}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-100 dark:bg-[#1B1B1F] hover:bg-slate-200 dark:hover:bg-[#2A2A30] text-slate-800 dark:text-[#E4E6EB] text-sm font-semibold transition-colors cursor-pointer"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onBlockAndReportUser?.(activePersonName, blockReason);
                    setIsBlockModalOpen(false);
                  }}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-[#E41E3F] hover:bg-[#c81835] text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  {t.chat.blockConfirmBtn}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  // === START: CHAT ===
  const activeThemeDisplayName =
    activeRoomTheme.presetId === 'custom_photo'
      ? t.chat.customPhotoThemeLabel
      : language === 'hi'
      ? activeThemePreset.nameHi
      : activeThemePreset.nameEn;

  const avatarViewModal =
    isAvatarModalOpen && isDirectRoom && typeof document !== 'undefined'
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="avatar-modal-title"
            className="fixed inset-0 z-[9998] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/75 backdrop-blur-md"
            onClick={() => setIsAvatarModalOpen(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#141418] border border-slate-200 dark:border-white/15 shadow-2xl overflow-hidden flex flex-col max-h-[90dvh]"
            >
              {/* Header */}
              <div className="px-5 pt-4 pb-3 border-b border-slate-100 dark:border-white/10 flex items-center justify-between gap-2 shrink-0">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <h3
                      id="avatar-modal-title"
                      className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white truncate"
                    >
                      {activeDisplayName}
                    </h3>
                    <button
                      type="button"
                      onClick={() => openNameEditor()}
                      aria-label={t.chat.editNameAria(activeDisplayName)}
                      className="w-7 h-7 rounded-full hover:bg-slate-100 dark:hover:bg-white/15 text-slate-500 dark:text-white/75 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-white/65 truncate">
                    {activeAboutStatus || t.chat.profileSheetSubtitle}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAvatarModalOpen(false)}
                  aria-label={t.common.close}
                  className="w-8 h-8 rounded-full bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/20 text-slate-700 dark:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Scrollable Sheet Content */}
              <div className="p-5 overflow-y-auto space-y-4">
                {/* Profile Photo Showcase & Existing Upload/Edit Controls */}
                <div className="flex flex-col items-center gap-3.5">
                  <div className="w-44 h-44 sm:w-48 sm:h-48 rounded-3xl overflow-hidden border-2 border-slate-200 dark:border-white/15 shadow-xl bg-slate-100 dark:bg-[#1B1B1F] flex items-center justify-center">
                    {activeAvatarUrl ? (
                      <ResilientImage
                        src={activeAvatarUrl}
                        alt={activeDisplayName}
                        variant="feed"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div
                        className={`w-full h-full flex items-center justify-center font-extrabold text-6xl select-none ${getAvatarColor(
                          activeDisplayName
                        )}`}
                      >
                        {getInitial(activeDisplayName)}
                      </div>
                    )}
                  </div>

                  <div className="w-full grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => avatarFileInputRef.current?.click()}
                      className="min-h-[42px] px-3 py-2 rounded-2xl btn-royal-glow bg-[#1877F2] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 shadow-md transition-all cursor-pointer whitespace-nowrap"
                    >
                      <Upload className="w-4 h-4 shrink-0" />
                      <span>{t.chat.uploadPhotoBtn}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleOpenAvatarEditor}
                      className="min-h-[42px] px-3 py-2 rounded-2xl bg-white dark:bg-white/12 hover:bg-zinc-50 dark:hover:bg-white/20 border border-zinc-300 dark:border-white/15 text-zinc-900 dark:text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <SlidersHorizontal className="w-4 h-4 text-[#FF9933] shrink-0" />
                      <span>{t.chat.editPhotoBtn}</span>
                    </button>
                  </div>
                </div>

                {/* About / Status Card (100-Character Bio / Quote / Shayari) */}
                <button
                  type="button"
                  onClick={() => openNameEditor()}
                  className="w-full rounded-2xl border border-zinc-300 dark:border-white/15 bg-white dark:bg-white/6 hover:bg-zinc-50 dark:hover:bg-white/10 px-3.5 py-3 text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-zinc-900 dark:text-zinc-200">
                      <Sparkles className="w-3.5 h-3.5 shrink-0 text-zinc-700 dark:text-zinc-300" />
                      <span>{t.chat.aboutCardTitle}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                      <Pencil className="w-3 h-3 shrink-0" />
                      <span>{t.common.edit}</span>
                    </span>
                  </div>
                  {activeAboutStatus ? (
                    <p className="text-xs sm:text-sm font-medium text-zinc-900 dark:text-white break-words leading-relaxed">
                      {activeAboutStatus}
                    </p>
                  ) : (
                    <p className="text-xs text-zinc-500 dark:text-white/50 italic leading-relaxed">
                      {t.chat.aboutEmptyHint}
                    </p>
                  )}
                </button>

                {/* Quick Call / Media / Mute Controls */}
                <div className="grid grid-cols-4 gap-2">
                  <button
                    type="button"
                    disabled={isCurrentUserBlocked}
                    onClick={() => {
                      setIsAvatarModalOpen(false);
                      startCall(activeDisplayName, 'audio');
                    }}
                    className="min-h-[60px] p-2 rounded-2xl bg-white dark:bg-white/6 hover:bg-zinc-50 dark:hover:bg-white/12 border border-zinc-300 dark:border-white/15 flex flex-col items-center justify-center gap-1 cursor-pointer disabled:opacity-40 transition-colors"
                  >
                    <Phone className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span className="text-[11px] font-semibold text-zinc-900 dark:text-white/90 truncate max-w-full">
                      {t.chat.audioCallLabel}
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={isCurrentUserBlocked}
                    onClick={() => {
                      setIsAvatarModalOpen(false);
                      startCall(activeDisplayName, 'video');
                    }}
                    className="min-h-[60px] p-2 rounded-2xl bg-white dark:bg-white/6 hover:bg-zinc-50 dark:hover:bg-white/12 border border-zinc-300 dark:border-white/15 flex flex-col items-center justify-center gap-1 cursor-pointer disabled:opacity-40 transition-colors"
                  >
                    <Video className="w-4 h-4 text-blue-600 dark:text-sky-400" />
                    <span className="text-[11px] font-semibold text-zinc-900 dark:text-white/90 truncate max-w-full">
                      {t.chat.videoCallLabel}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsAvatarModalOpen(false);
                      setIsSharedMediaOpen(true);
                    }}
                    className="min-h-[60px] p-2 rounded-2xl bg-white dark:bg-white/6 hover:bg-zinc-50 dark:hover:bg-white/12 border border-zinc-300 dark:border-white/15 flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors"
                  >
                    <FolderOpen className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                    <span className="text-[11px] font-semibold text-zinc-900 dark:text-white/90 truncate max-w-full">
                      {t.chat.mediaFilesOption}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleMuteRoom?.(activeRoom, activePersonName)}
                    className="min-h-[60px] p-2 rounded-2xl bg-white dark:bg-white/6 hover:bg-zinc-50 dark:hover:bg-white/12 border border-zinc-300 dark:border-white/15 flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors"
                  >
                    {isCurrentRoomMuted ? (
                      <Bell className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <BellOff className="w-4 h-4 text-zinc-800 dark:text-white/80" />
                    )}
                    <span className="text-[11px] font-semibold text-zinc-900 dark:text-white/90 truncate max-w-full">
                      {isCurrentRoomMuted
                        ? t.chat.unmuteBtn
                        : t.chat.muteBtn}
                    </span>
                  </button>
                </div>

                {/* 4 Main Options in Exact Order: Profile, Search in Chat, Theme, Recycle Bin */}
                <div className="rounded-2xl border border-zinc-300 dark:border-white/15 bg-white dark:bg-white/5 divide-y divide-zinc-200 dark:divide-white/10 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => {
                      setIsAvatarModalOpen(false);
                      onOpenUserProfile?.(activePersonName);
                    }}
                    className="w-full px-3.5 py-3 flex items-center justify-between gap-3 hover:bg-zinc-50 dark:hover:bg-white/10 transition-colors cursor-pointer text-left"
                  >
                    <span className="flex items-center gap-3 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                      <span className="w-8 h-8 rounded-xl bg-zinc-100 dark:bg-white/10 text-zinc-900 dark:text-zinc-100 flex items-center justify-center shrink-0">
                        <UserIcon className="w-4 h-4" />
                      </span>
                      <span>Profile</span>
                    </span>
                    <ChevronRight className="w-4 h-4 text-zinc-400 dark:text-white/50 shrink-0" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsAvatarModalOpen(false);
                      setIsChatSearchOpen(true);
                    }}
                    className="w-full px-3.5 py-3 flex items-center justify-between gap-3 hover:bg-zinc-50 dark:hover:bg-white/10 transition-colors cursor-pointer text-left"
                  >
                    <span className="flex items-center gap-3 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                      <span className="w-8 h-8 rounded-xl bg-zinc-100 dark:bg-white/10 text-zinc-900 dark:text-zinc-100 flex items-center justify-center shrink-0">
                        <Search className="w-4 h-4" />
                      </span>
                      <span>{t.chat.searchInChatOption}</span>
                    </span>
                    <ChevronRight className="w-4 h-4 text-zinc-400 dark:text-white/50 shrink-0" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsThemeModalOpen(true)}
                    className="w-full px-3.5 py-3 flex items-center justify-between gap-3 hover:bg-zinc-50 dark:hover:bg-white/10 transition-colors cursor-pointer text-left"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-8 h-8 rounded-xl flex items-center justify-center text-white shadow-sm shrink-0 overflow-hidden border border-zinc-200 dark:border-white/25"
                        style={
                          isCustomWallpaperActive && resolvedCustomWallpaper
                            ? undefined
                            : { background: activeThemePreset.swatchGradient }
                        }
                      >
                        {isCustomWallpaperActive && resolvedCustomWallpaper ? (
                          <img
                            src={resolvedCustomWallpaper}
                            alt=""
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Palette className="w-4 h-4" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                          Theme
                        </p>
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                          {activeThemeDisplayName} · {t.chat.chatThemeRowSub}
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-zinc-400 dark:text-white/50 shrink-0" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsRecycleBinOpen(true)}
                    className="w-full px-3.5 py-3 flex items-center justify-between gap-3 hover:bg-zinc-50 dark:hover:bg-white/10 transition-colors cursor-pointer text-left"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-8 h-8 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 flex items-center justify-center shrink-0">
                        <Trash2 className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                          {t.chat.recycleBinRowTitle}
                        </p>
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate tabular-nums">
                          {t.chat.recycleBinCountLabel(roomRecycleItems.length)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {roomRecycleItems.length > 0 && (
                        <span className="min-w-[24px] h-6 px-2 rounded-full bg-zinc-900 text-white dark:bg-zinc-200 dark:text-zinc-900 text-xs font-extrabold inline-flex items-center justify-center tabular-nums">
                          {roomRecycleItems.length}
                        </span>
                      )}
                      <ChevronRight className="w-4 h-4 text-zinc-400 dark:text-white/50 shrink-0" />
                    </div>
                  </button>
                </div>

                {/* Block User & Report Card */}
                <div className="rounded-2xl border border-zinc-300 dark:border-white/15 bg-white dark:bg-white/5 overflow-hidden">
                  {isCurrentUserBlocked ? (
                    <button
                      type="button"
                      onClick={() => {
                        setIsAvatarModalOpen(false);
                        onUnblockUser?.(activePersonName);
                      }}
                      className="w-full px-3.5 py-3 flex items-center justify-between gap-3 hover:bg-zinc-50 dark:hover:bg-white/10 transition-colors cursor-pointer text-left"
                    >
                      <span className="flex items-center gap-3 text-sm font-bold text-zinc-900 dark:text-zinc-100">
                        <Ban className="w-4 h-4 shrink-0" />
                        <span>{t.chat.unblockUserOption}</span>
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setIsAvatarModalOpen(false);
                        setBlockReason('spam');
                        setIsBlockModalOpen(true);
                      }}
                      className="w-full px-3.5 py-3 flex items-center justify-between gap-3 hover:bg-zinc-50 dark:hover:bg-white/10 transition-colors cursor-pointer text-left"
                    >
                      <span className="flex items-center gap-3 text-sm font-bold text-zinc-900 dark:text-zinc-100">
                        <ShieldAlert className="w-4 h-4 text-zinc-900 dark:text-zinc-100 shrink-0" />
                        <span>{t.chat.blockReportOption}</span>
                      </span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>,
          document.body
        )
      : null;
  // === END: CHAT ===

  // === START: CHAT ===
  const nameEditModal =
    isNameEditModalOpen && isDirectRoom && typeof document !== 'undefined'
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-name-modal-title"
            className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
            onClick={() => setIsNameEditModalOpen(false)}
          >
            <form
              onSubmit={handleSaveCustomName}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl bg-white dark:bg-[#111113] border border-slate-200 dark:border-[#242429] p-5 shadow-2xl space-y-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <UserAvatar
                    name={activeDisplayName}
                    avatarUrl={activeAvatarUrl}
                    sizeClass="w-10 h-10"
                    textClass="text-sm"
                  />
                  <div className="min-w-0">
                    <h3
                      id="edit-name-modal-title"
                      className="font-display text-base font-bold text-slate-900 dark:text-[#E4E6EB] truncate"
                    >
                      {t.chat.editNameModalTitle}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-[#B0B3B8] truncate">
                      {t.chat.editNameModalSub}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsNameEditModalOpen(false)}
                  aria-label={t.common.close}
                  className="w-8 h-8 rounded-full bg-slate-100 dark:bg-[#1B1B1F] hover:bg-slate-200 dark:hover:bg-[#2A2A30] text-slate-600 dark:text-[#B0B3B8] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Contact Name / Nickname Field */}
              <div className="space-y-1.5">
                <label
                  htmlFor="edit-contact-name-input"
                  className="block text-xs font-bold text-slate-700 dark:text-[#D1D5DB]"
                >
                  {t.chat.editNameFieldLabel}
                </label>
                <input
                  id="edit-contact-name-input"
                  ref={nameEditInputRef}
                  type="text"
                  maxLength={50}
                  value={editingNameValue}
                  onChange={(e) => setEditingNameValue(e.target.value)}
                  placeholder={t.chat.editNamePlaceholder}
                  aria-label={t.chat.editNamePlaceholder}
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-[#1B1B1F] border border-slate-200 dark:border-[#2A2A30] focus:bg-white dark:focus:bg-[#1B1B1F] focus:border-[#1877F2] focus:ring-2 focus:ring-[#1877F2]/25 text-sm font-medium text-slate-900 dark:text-[#E4E6EB] placeholder:text-slate-400 focus:outline-none transition-all"
                />
              </div>

              {/* 100-Character About / Status Section */}
              <div className="space-y-2 pt-1 border-t border-slate-100 dark:border-[#242429]">
                <div className="flex items-center justify-between gap-2 pt-1">
                  <label
                    htmlFor="edit-about-status-input"
                    className="text-xs font-bold text-slate-700 dark:text-[#D1D5DB] truncate"
                  >
                    {t.chat.aboutStatusFieldLabel}
                  </label>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {editingAboutValue.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setEditingAboutValue('')}
                        className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                      >
                        {t.chat.aboutClearBtn}
                      </button>
                    )}
                    <span
                      className={`px-2 py-0.5 rounded-lg text-[11px] font-extrabold tabular-nums ${
                        editingAboutValue.length >= 95
                          ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                          : 'bg-slate-100 dark:bg-[#1B1B1F] text-slate-600 dark:text-[#B0B3B8]'
                      }`}
                    >
                      {editingAboutValue.length} / 100
                    </span>
                  </div>
                </div>

                <textarea
                  id="edit-about-status-input"
                  rows={2}
                  maxLength={100}
                  value={editingAboutValue}
                  onChange={(e) => setEditingAboutValue(e.target.value.slice(0, 100))}
                  placeholder={t.chat.aboutStatusPlaceholder}
                  aria-label={t.chat.aboutStatusFieldLabel}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-[#1B1B1F] border border-slate-200 dark:border-[#2A2A30] focus:bg-white dark:focus:bg-[#1B1B1F] focus:border-[#1877F2] focus:ring-2 focus:ring-[#1877F2]/25 text-sm font-medium text-slate-900 dark:text-[#E4E6EB] placeholder:text-slate-400 focus:outline-none transition-all resize-none"
                />

                {/* Quick Preset Chips (+ Add Quick Status) */}
                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold text-slate-500 dark:text-[#9CA3AF]">
                    {t.chat.aboutQuickPresetsLabel}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {t.chat.aboutQuickPresets.map((preset) => {
                      const isActive = editingAboutValue.trim() === preset;
                      return (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => {
                            triggerMarkHaptic();
                            setEditingAboutValue(preset.slice(0, 100));
                          }}
                          className={`min-h-[32px] px-2.5 py-1 rounded-xl border text-xs font-semibold inline-flex items-center gap-1 transition-all cursor-pointer active:scale-95 ${
                            isActive
                              ? 'bg-[#1877F2] border-[#1877F2] text-white shadow-xs'
                              : 'bg-slate-100 dark:bg-[#1B1B1F] hover:bg-indigo-50 dark:hover:bg-white/10 border-slate-200/80 dark:border-[#2A2A30] text-slate-700 dark:text-[#E4E6EB]'
                          }`}
                        >
                          {isActive ? (
                            <Check className="w-3 h-3 shrink-0" />
                          ) : (
                            <Plus className="w-3 h-3 shrink-0 text-[#1877F2] dark:text-[#60A5FA]" />
                          )}
                          <span>{preset}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsNameEditModalOpen(false)}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-100 dark:bg-[#1B1B1F] hover:bg-slate-200 dark:hover:bg-[#2A2A30] text-slate-800 dark:text-[#E4E6EB] text-sm font-semibold transition-colors cursor-pointer"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  data-skip-press-vibrate="true"
                  disabled={!editingNameValue.trim()}
                  className="min-h-[40px] px-5 py-2 rounded-xl btn-royal-glow bg-[#1877F2] disabled:opacity-50 text-white text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:cursor-not-allowed"
                >
                  <Check className="w-4 h-4 shrink-0" />
                  <span>{t.chat.saveNameBtn}</span>
                </button>
              </div>
            </form>
          </div>,
          document.body
        )
      : null;
  // === END: CHAT ===

  const contactPickerModal =
    isContactPickerOpen && typeof document !== 'undefined'
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="contact-picker-title"
            className="fixed inset-0 z-[9998] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/65 backdrop-blur-xs"
            onClick={() => setIsContactPickerOpen(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#111113] border border-slate-200 dark:border-[#242429] shadow-2xl overflow-hidden flex flex-col max-h-[85dvh]"
            >
              <div className="px-4 py-3.5 border-b border-slate-100 dark:border-[#242429] flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <h3
                    id="contact-picker-title"
                    className="font-display text-base font-bold text-slate-900 dark:text-[#E4E6EB] truncate"
                  >
                    {t.chat.phoneContactsTitle}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-[#B0B3B8] truncate">
                    {t.chat.phoneContactsSubtitle}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsContactPickerOpen(false)}
                  aria-label={t.common.close}
                  className="w-8 h-8 rounded-full bg-slate-100 dark:bg-[#1B1B1F] hover:bg-slate-200 dark:hover:bg-[#2A2A30] text-slate-700 dark:text-[#E4E6EB] flex items-center justify-center cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-3 border-b border-slate-100 dark:border-[#242429] space-y-2.5">
                <div className="flex items-center gap-2 bg-slate-100 dark:bg-[#1B1B1F] rounded-xl px-3 py-2">
                  <Search className="w-4 h-4 text-slate-400 shrink-0" />
                  <input
                    type="text"
                    value={contactSearchQuery}
                    onChange={(e) => setContactSearchQuery(e.target.value)}
                    placeholder={t.chat.searchPhoneContactsPlaceholder}
                    aria-label={t.chat.searchPhoneContactsPlaceholder}
                    className="flex-1 min-w-0 bg-transparent text-sm text-slate-900 dark:text-[#E4E6EB] placeholder:text-slate-500 dark:placeholder:text-[#B0B3B8] focus:outline-none"
                  />
                  {contactSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setContactSearchQuery('')}
                      aria-label={t.common.close}
                      className="text-slate-400 hover:text-slate-600 dark:hover:text-[#E4E6EB] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => void handleSyncOrImportContacts()}
                    className="min-h-[36px] px-3 py-1.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{t.chat.syncPhoneContactsBtn}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsAddingManualContact((prev) => !prev);
                      setManualContactError('');
                    }}
                    className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                      isAddingManualContact
                        ? 'bg-[#1877F2] text-white'
                        : 'bg-[#1877F2]/10 hover:bg-[#1877F2]/20 text-[#1877F2] dark:text-[#60A5FA]'
                    }`}
                  >
                    <Plus className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{t.chat.addNumberManuallyBtn}</span>
                  </button>
                </div>

                {isAddingManualContact && (
                  <form
                    onSubmit={handleSaveManualContactAndShare}
                    className="p-3 rounded-xl bg-slate-50 dark:bg-[#1B1B1F] border border-slate-200/80 dark:border-[#2A2A30] space-y-2"
                  >
                    <input
                      type="text"
                      value={manualContactName}
                      onChange={(e) => setManualContactName(e.target.value)}
                      placeholder={t.chat.manualContactNamePlaceholder}
                      aria-label={t.chat.manualContactNamePlaceholder}
                      className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-white dark:bg-[#111113] border border-slate-200 dark:border-[#2A2A30] text-sm text-slate-900 dark:text-[#E4E6EB] placeholder:text-slate-400 focus:outline-none focus:border-[#1877F2]"
                    />
                    <input
                      type="tel"
                      inputMode="tel"
                      value={manualContactPhone}
                      onChange={(e) => {
                        setManualContactPhone(e.target.value);
                        if (manualContactError) setManualContactError('');
                      }}
                      placeholder={t.chat.manualContactPhonePlaceholder}
                      aria-label={t.chat.manualContactPhonePlaceholder}
                      className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-white dark:bg-[#111113] border border-slate-200 dark:border-[#2A2A30] text-sm text-slate-900 dark:text-[#E4E6EB] placeholder:text-slate-400 focus:outline-none focus:border-[#1877F2]"
                    />
                    {manualContactError && (
                      <p className="text-xs font-medium text-[#E41E3F]">
                        {manualContactError}
                      </p>
                    )}
                    <button
                      type="submit"
                      className="w-full min-h-[38px] px-3 py-2 rounded-lg btn-royal-glow text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{t.chat.saveAndShareContactBtn}</span>
                    </button>
                  </form>
                )}
              </div>

              <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-[#242429]">
                {filteredContacts.length === 0 ? (
                  <p className="py-10 text-center text-sm text-slate-500 dark:text-[#B0B3B8]">
                    {t.chat.noContactsFound}
                  </p>
                ) : (
                  filteredContacts.map((contact) => (
                    <button
                      key={contact.id}
                      type="button"
                      onClick={() => handleSharePhoneContactDirectly(contact)}
                      className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-[#1B1B1F] transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div
                          className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm shrink-0 ${getAvatarColor(
                            contact.name
                          )}`}
                        >
                          {getInitial(contact.name)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <p className="text-sm font-bold text-slate-900 dark:text-[#E4E6EB] truncate">
                              {contact.name}
                            </p>
                            {contact.source === 'device' && (
                              <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold shrink-0">
                                {t.chat.deviceContactsBadge}
                              </span>
                            )}
                            {contact.source === 'saved' && (
                              <span className="px-1.5 py-0.5 rounded bg-[#1877F2]/15 text-[#1877F2] dark:text-[#60A5FA] text-[10px] font-bold shrink-0">
                                {t.chat.savedContactsBadge}
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-semibold text-slate-700 dark:text-[#D1D5DB] tabular-nums flex items-center gap-1 mt-0.5 truncate">
                            <Phone className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                            <span>{contact.phone}</span>
                            {contact.city && (
                              <span className="text-slate-400 dark:text-[#8A8D91] font-normal truncate">
                                · {contact.city}
                              </span>
                            )}
                          </p>
                        </div>
                      </div>
                      <span className="px-2.5 py-1.5 rounded-lg bg-[#1877F2]/10 text-[#1877F2] dark:text-[#60A5FA] text-xs font-semibold inline-flex items-center gap-1 shrink-0">
                        <Send className="w-3 h-3" />
                        <span>{t.chat.tapToShareHint}</span>
                      </span>
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  const mediaPreviewModal =
    pendingMedia && typeof document !== 'undefined'
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="chat-media-preview-title"
            className="fixed inset-0 z-[9998] h-[100dvh] w-full bg-[#090B10] text-white flex flex-col overflow-hidden"
          >
            {/* Full Preview Top Bar: Cancel (✕), Recipient/File Info, & HD + Edit Controls */}
            <header className="shrink-0 px-3 sm:px-5 py-3 bg-[#111319] border-b border-white/10">
              <div className="max-w-3xl mx-auto flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <button
                    type="button"
                    disabled={isUploadingMedia}
                    onClick={handleCancelPendingMedia}
                    aria-label={t.chat.cancelPreviewAria}
                    title={t.common.cancel}
                    className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0 disabled:opacity-50"
                  >
                    <X className="w-5 h-5" />
                  </button>
                  <div className="min-w-0">
                    <h3
                      id="chat-media-preview-title"
                      className="font-display text-sm sm:text-base font-bold text-white truncate"
                    >
                      {pendingMedia.kind === 'photo'
                        ? t.chat.previewPhotoTitle
                        : pendingMedia.kind === 'video'
                        ? t.chat.previewVideoTitle
                        : pendingMedia.kind === 'contact'
                        ? t.chat.previewContactTitle
                        : t.chat.previewFileTitle}
                    </h3>
                    <p className="text-[11px] sm:text-xs text-white/65 truncate">
                      {activePersonName}
                      {pendingMedia.kind !== 'contact' && pendingMedia.file.size > 0
                        ? ` · ${formatFileSize(pendingMedia.file.size)}`
                        : ''}
                    </p>
                  </div>
                </div>

                {/* Top HD Toggle & Edit Buttons for Photos & Videos */}
                {(pendingMedia.kind === 'photo' || pendingMedia.kind === 'video') && (
                  <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={isUploadingMedia}
                      aria-pressed={pendingMedia.isHd}
                      title={pendingMedia.isHd ? t.chat.hdOnLabel : t.chat.hdOffLabel}
                      onClick={() =>
                        setPendingMedia((prev) =>
                          prev && (prev.kind === 'photo' || prev.kind === 'video')
                            ? { ...prev, isHd: !prev.isHd }
                            : prev
                        )
                      }
                      className={`min-h-[36px] px-3 rounded-xl border text-xs font-extrabold tracking-wide inline-flex items-center gap-1 transition-all cursor-pointer ${
                        pendingMedia.isHd
                          ? 'bg-[#1877F2] border-[#60A5FA] text-white shadow-lg shadow-blue-500/25'
                          : 'bg-white/10 hover:bg-white/15 border-white/20 text-white/85'
                      }`}
                    >
                      <span className="px-1 py-0.2 rounded border border-current text-[10px] leading-tight">
                        {t.chat.hdLabel}
                      </span>
                      <span className="hidden sm:inline text-[11px] font-semibold">
                        {pendingMedia.isHd ? 'ON' : ''}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={isUploadingMedia}
                      onClick={() => setIsPreviewEditorOpen(true)}
                      className="min-h-[36px] px-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5 text-[#FF9933] shrink-0" />
                      <span>{t.chat.editMediaBtn}</span>
                    </button>
                  </div>
                )}
              </div>
            </header>

            {/* Full Preview Main Stage */}
            <div className="flex-1 min-h-0 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
              {pendingMedia.kind === 'photo' ? (
                <div className="relative max-w-3xl w-full h-full flex items-center justify-center">
                  <img
                    src={pendingMedia.previewUrl}
                    alt={pendingMedia.file.name}
                    className="max-w-full max-h-full object-contain rounded-2xl shadow-2xl"
                  />
                  {pendingMedia.isHd && (
                    <span className="absolute top-3 left-3 px-2 py-0.5 rounded-lg bg-[#1877F2] border border-[#60A5FA] text-white text-[11px] font-extrabold tracking-wide shadow-lg">
                      {t.chat.hdLabel}
                    </span>
                  )}
                </div>
              ) : pendingMedia.kind === 'video' ? (
                <div className="relative max-w-3xl w-full h-full flex items-center justify-center">
                  <video
                    src={pendingMedia.previewUrl}
                    poster={pendingMedia.posterUrl}
                    controls
                    playsInline
                    style={
                      pendingMedia.mediaEdits?.cssFilter
                        ? { filter: pendingMedia.mediaEdits.cssFilter }
                        : undefined
                    }
                    className="max-w-full max-h-full rounded-2xl bg-black shadow-2xl"
                  />
                  {pendingMedia.isHd && (
                    <span className="pointer-events-none absolute top-3 left-3 px-2 py-0.5 rounded-lg bg-[#1877F2] border border-[#60A5FA] text-white text-[11px] font-extrabold tracking-wide shadow-lg">
                      {t.chat.hdLabel}
                    </span>
                  )}
                </div>
              ) : pendingMedia.kind === 'contact' ? (
                <div className="w-full max-w-sm rounded-3xl bg-[#141720] border border-white/15 p-6 text-center space-y-4 shadow-2xl">
                  <div
                    className={`w-20 h-20 rounded-full mx-auto flex items-center justify-center font-bold text-2xl ${getAvatarColor(
                      pendingMedia.contactName
                    )}`}
                  >
                    {getInitial(pendingMedia.contactName)}
                  </div>
                  <div className="space-y-1">
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-bold uppercase tracking-wider">
                      {t.chat.contactCardLabel}
                    </span>
                    <h4 className="font-display text-xl font-extrabold text-white">
                      {pendingMedia.contactName}
                    </h4>
                    <p className="text-xs text-white/70 inline-flex items-center justify-center gap-1.5">
                      <span>@{pendingMedia.contactHandle}</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#60A5FA]" />
                        <span>{pendingMedia.contactCity}</span>
                      </span>
                    </p>
                  </div>
                </div>
              ) : (
                <div className="w-full max-w-md rounded-3xl bg-[#141720] border border-white/15 p-6 flex flex-col items-center text-center gap-4 shadow-2xl">
                  <div className="w-16 h-16 rounded-2xl bg-[#1877F2]/20 border border-[#60A5FA]/30 text-[#60A5FA] flex flex-col items-center justify-center">
                    <FileText className="w-7 h-7" />
                    <span className="text-[10px] font-extrabold uppercase mt-0.5">
                      {pendingMedia.file.name.includes('.')
                        ? pendingMedia.file.name.split('.').pop()?.toUpperCase().slice(0, 5) ||
                          'FILE'
                        : 'FILE'}
                    </span>
                  </div>
                  <div className="min-w-0 w-full space-y-1">
                    <p className="text-base font-bold text-white break-words">
                      {pendingMedia.file.name}
                    </p>
                    <p className="text-xs text-white/70 tabular-nums">
                      {formatFileSize(pendingMedia.file.size) || 'Document'}
                      {pendingMedia.file.type ? ` · ${pendingMedia.file.type}` : ''}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Caption Input + Prominent Send / Share Button */}
            <form
              onSubmit={handleConfirmSendPendingMedia}
              className="shrink-0 bg-[#111319] border-t border-white/10 px-3 pt-3 sm:px-5"
              style={{ paddingBottom: 'max(0.875rem, env(safe-area-inset-bottom))' }}
            >
              <div className="max-w-3xl mx-auto flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <div className="flex-1 min-w-0 flex items-center gap-1.5 min-h-[44px] pl-3.5 pr-1.5 py-1 rounded-xl bg-white/10 border border-white/15 focus-within:border-[#1877F2] transition-colors">
                  <input
                    ref={previewCaptionInputRef}
                    type="text"
                    value={pendingMedia.caption}
                    onChange={(e) =>
                      setPendingMedia((prev) =>
                        prev ? { ...prev, caption: e.target.value } : null
                      )
                    }
                    placeholder={t.chat.captionPlaceholder}
                    aria-label={t.chat.captionPlaceholder}
                    className="flex-1 min-w-0 min-h-[38px] bg-transparent text-sm text-white placeholder:text-white/55 focus:outline-none"
                  />
                  <EmojiGifPicker
                    placement="top"
                    align="right"
                    darkSurface
                    compactButton
                    targetInputRef={previewCaptionInputRef}
                    onSelectEmoji={(emoji) =>
                      insertTextAtCursor(
                        previewCaptionInputRef.current,
                        pendingMedia.caption,
                        emoji,
                        (next) =>
                          setPendingMedia((prev) =>
                            prev ? { ...prev, caption: next } : null
                          )
                      )
                    }
                  />
                </div>

                <button
                  type="submit"
                  disabled={isUploadingMedia}
                  className="min-h-[44px] px-6 py-2.5 rounded-xl btn-royal-glow text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  <Send className="w-4 h-4 shrink-0" />
                  <span>
                    {isUploadingMedia ? t.chat.sendingBtn : t.chat.sendShareBtn}
                  </span>
                </button>
              </div>
            </form>

            {/* Full Photo/Video Editor (Crop, Rotate, Text, Draw/Markup, Filters) */}
            {(pendingMedia.kind === 'photo' || pendingMedia.kind === 'video') && (
              <MediaEditorModal
                isOpen={isPreviewEditorOpen}
                mediaSrc={pendingMedia.previewUrl}
                mediaFile={pendingMedia.file}
                mediaType={pendingMedia.kind === 'video' ? 'video' : 'image'}
                mode="chat"
                isHd={pendingMedia.isHd}
                onClose={() => setIsPreviewEditorOpen(false)}
                onPublish={handleApplyMediaEdits}
              />
            )}
          </div>,
          document.body
        )
      : null;

  // === START: CHAT ===
  const moreExtrasModal =
    isMoreSheetOpen && typeof document !== 'undefined'
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="chat-more-extras-title"
            className="fixed inset-0 z-[10005] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-xs"
            onClick={() => setIsMoreSheetOpen(false)}
          >
            <div
              className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#141418] border border-slate-200 dark:border-[#2A2A32] p-5 shadow-2xl space-y-4"
              style={{ paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom))' }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3
                    id="chat-more-extras-title"
                    className="font-display text-base font-extrabold text-slate-900 dark:text-white"
                  >
                    {t.chat.moreMenuTitle}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-[#B0B3B8]">
                    {t.chat.moreMenuSub}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsMoreSheetOpen(false)}
                  aria-label={t.common.close}
                  className="w-9 h-9 rounded-full bg-slate-100 dark:bg-[#1F1F26] text-slate-600 dark:text-[#B0B3B8] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={handleShareLiveLocation}
                  className="w-full min-h-[56px] p-3 rounded-2xl bg-slate-50 dark:bg-[#1B1B22] hover:bg-emerald-50 dark:hover:bg-emerald-500/10 border border-slate-200/80 dark:border-[#2A2A34] flex items-center gap-3 text-left transition-colors cursor-pointer"
                >
                  <span className="w-11 h-11 rounded-2xl bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-sm">
                    <MapPin className="w-5 h-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      {t.chat.shareLocationBtn}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-[#B0B3B8] truncate">
                      {t.chat.shareLocationDesc}
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={handleOpenPollComposer}
                  className="w-full min-h-[56px] p-3 rounded-2xl bg-slate-50 dark:bg-[#1B1B22] hover:bg-blue-50 dark:hover:bg-blue-500/10 border border-slate-200/80 dark:border-[#2A2A34] flex items-center gap-3 text-left transition-colors cursor-pointer"
                >
                  <span className="w-11 h-11 rounded-2xl bg-[#1877F2] text-white flex items-center justify-center shrink-0 shadow-sm">
                    <BarChart2 className="w-5 h-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      {t.chat.createPollBtn}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-[#B0B3B8] truncate">
                      {t.chat.createPollDesc}
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                </button>
              </div>

              <div className="rounded-2xl bg-slate-50 dark:bg-[#1B1B22] border border-slate-200/80 dark:border-[#2A2A34] p-3 space-y-2.5">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
                  <div>
                    <p className="text-xs font-bold text-slate-900 dark:text-white">
                      {t.chat.quickStickersBtn}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-[#B0B3B8]">
                      {t.chat.quickStickersDesc}
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {DESI_STICKER_PACKS.slice(0, 6).map((sticker) => (
                    <button
                      key={sticker.id}
                      type="button"
                      onClick={() => handleSendQuickSticker(sticker)}
                      className={`min-h-[64px] rounded-xl bg-gradient-to-br ${sticker.gradientClass} text-white p-2 flex flex-col items-center justify-center gap-0.5 shadow-sm hover:scale-[1.03] active:scale-95 transition-transform cursor-pointer`}
                    >
                      <span className="text-2xl leading-none">{sticker.emoji}</span>
                      <span className="text-[10px] font-extrabold truncate max-w-full">
                        {language === 'en' ? sticker.captionEn : sticker.captionHi}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  const pollComposerModal =
    isPollModalOpen && typeof document !== 'undefined'
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="chat-poll-modal-title"
            className="fixed inset-0 z-[10005] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-xs"
            onClick={() => setIsPollModalOpen(false)}
          >
            <form
              onSubmit={handleCreateAndSendPoll}
              className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#141418] border border-slate-200 dark:border-[#2A2A32] p-5 shadow-2xl space-y-4"
              style={{ paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom))' }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-2">
                <h3
                  id="chat-poll-modal-title"
                  className="font-display text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2"
                >
                  <BarChart2 className="w-5 h-5 text-[#1877F2]" />
                  <span>{t.chat.pollModalTitle}</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setIsPollModalOpen(false)}
                  aria-label={t.common.close}
                  className="w-9 h-9 rounded-full bg-slate-100 dark:bg-[#1F1F26] text-slate-600 dark:text-[#B0B3B8] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <input
                type="text"
                value={pollQuestion}
                onChange={(e) => {
                  setPollQuestion(e.target.value);
                  setPollError('');
                }}
                placeholder={t.chat.pollQuestionPlaceholder}
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-[#1B1B22] border border-slate-200 dark:border-[#2A2A34] text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:border-[#1877F2]"
              />

              <div className="space-y-2">
                {pollOptions.map((optVal, idx) => (
                  <input
                    key={idx}
                    type="text"
                    value={optVal}
                    onChange={(e) => {
                      const val = e.target.value;
                      setPollOptions((prev) =>
                        prev.map((item, i) => (i === idx ? val : item))
                      );
                      setPollError('');
                    }}
                    placeholder={t.chat.pollOptionPlaceholder(idx + 1)}
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-[#1B1B22] border border-slate-200 dark:border-[#2A2A34] text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#1877F2]"
                  />
                ))}
                {pollOptions.length < 4 && (
                  <button
                    type="button"
                    onClick={() => setPollOptions((prev) => [...prev, ''])}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-[#1B1B22] hover:bg-slate-200 dark:hover:bg-[#262630] text-xs font-bold text-[#1877F2] dark:text-[#60A5FA] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{t.chat.pollAddOptionBtn}</span>
                  </button>
                )}
              </div>

              {pollError && (
                <p className="text-xs font-semibold text-[#E41E3F]">{pollError}</p>
              )}

              <button
                type="submit"
                className="w-full min-h-[44px] rounded-xl btn-royal-glow text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>{t.chat.pollSendBtn}</span>
              </button>
            </form>
          </div>,
          document.body
        )
      : null;

  const inviteSheetModal =
    isInviteSheetOpen && typeof document !== 'undefined'
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="chat-invite-modal-title"
            className="fixed inset-0 z-[10005] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-xs"
            onClick={() => setIsInviteSheetOpen(false)}
          >
            <div
              className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#141418] border border-slate-200 dark:border-[#2A2A32] p-5 shadow-2xl space-y-4"
              style={{ paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom))' }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#FF7A00] via-[#E11D48] to-[#1877F2] text-white flex items-center justify-center shrink-0 shadow-md">
                    <UserPlus className="w-6 h-6" />
                  </span>
                  <div className="min-w-0">
                    <h3
                      id="chat-invite-modal-title"
                      className="font-display text-base font-extrabold text-slate-900 dark:text-white"
                    >
                      {t.chat.inviteTitle}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-[#B0B3B8] leading-snug mt-0.5">
                      {t.chat.inviteSub}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsInviteSheetOpen(false)}
                  aria-label={t.common.close}
                  className="w-9 h-9 rounded-full bg-slate-100 dark:bg-[#1F1F26] text-slate-600 dark:text-[#B0B3B8] flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="rounded-2xl bg-gradient-to-r from-orange-50 via-rose-50 to-blue-50 dark:from-[#1B1826] dark:via-[#221726] dark:to-[#152033] border border-indigo-200/70 dark:border-white/10 p-3.5 space-y-1">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                  {t.chat.inviteCardBadge}
                </p>
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  {t.chat.inviteCardHeadline}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300 truncate">
                  {getSocialIndiaInviteUrl()}
                </p>
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={handleSendInviteCardInChat}
                  className="w-full min-h-[46px] px-4 py-2.5 rounded-2xl btn-royal-glow text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Send className="w-4 h-4 shrink-0" />
                  <span>{t.chat.sendInviteCardBtn}</span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleShareExternalInvite()}
                  className="w-full min-h-[46px] px-4 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Share2 className="w-4 h-4 shrink-0" />
                  <span>{t.chat.shareExternalInviteBtn}</span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  const voiceSearchModal =
    voiceSearchTarget && typeof document !== 'undefined'
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="voice-search-title"
            className="fixed inset-0 z-[10005] flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs"
            onClick={() => {
              stopVoiceSearchRecognition();
              setVoiceSearchTarget(null);
            }}
          >
            <div
              className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#141418] border border-slate-200 dark:border-[#2A2A32] p-6 text-center shadow-2xl space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-end -mt-2 -mr-2">
                <button
                  type="button"
                  onClick={() => {
                    stopVoiceSearchRecognition();
                    setVoiceSearchTarget(null);
                  }}
                  aria-label={t.common.close}
                  className="w-8 h-8 rounded-full bg-slate-100 dark:bg-[#1F1F26] text-slate-600 dark:text-[#B0B3B8] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="relative w-20 h-20 mx-auto flex items-center justify-center">
                {isSpeechListening && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full bg-[#1877F2]/25 animate-ping"
                  />
                )}
                <button
                  type="button"
                  onClick={() => {
                    if (isSpeechListening) {
                      stopVoiceSearchRecognition();
                    } else if (voiceSearchTarget) {
                      openVoiceSearchModal(voiceSearchTarget);
                    }
                  }}
                  className={`relative w-16 h-16 rounded-full flex items-center justify-center text-white shadow-lg cursor-pointer transition-transform active:scale-95 ${
                    isSpeechListening
                      ? 'bg-[#1877F2]'
                      : 'bg-slate-600 dark:bg-[#2A2A34]'
                  }`}
                >
                  <Mic className="w-7 h-7" />
                </button>
              </div>

              <div className="space-y-1">
                <h3
                  id="voice-search-title"
                  className="font-display text-base font-extrabold text-slate-900 dark:text-white"
                >
                  {t.chat.voiceSearchListeningTitle}
                </h3>
                <p className="text-xs text-slate-500 dark:text-[#B0B3B8]">
                  {isSpeechSupported
                    ? t.chat.voiceSearchSub
                    : t.chat.voiceSearchFallbackHint}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={voiceSearchTranscript}
                  onChange={(e) => setVoiceSearchTranscript(e.target.value)}
                  placeholder={t.chat.voiceSearchManualPlaceholder}
                  className="flex-1 min-w-0 min-h-[42px] px-3 py-2 rounded-xl bg-slate-100 dark:bg-[#1B1B22] border border-slate-200 dark:border-[#2A2A34] text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#1877F2]"
                />
                <button
                  type="button"
                  onClick={() => applyVoiceSearchQuery(voiceSearchTranscript)}
                  className="min-h-[42px] px-4 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs font-bold cursor-pointer shrink-0"
                >
                  {t.chat.voiceSearchApplyBtn}
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
                {(voiceSearchTarget === 'list'
                  ? ['Rahul', 'Anjali', 'Patna', 'Pune']
                  : ['Namaste', 'Hello', 'Photo', 'Call']
                ).map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => applyVoiceSearchQuery(chip)}
                    className="min-h-[32px] px-3 py-1 rounded-xl bg-slate-100 dark:bg-[#1F1F26] hover:bg-[#1877F2]/15 text-xs font-semibold text-slate-700 dark:text-[#E4E6EB] cursor-pointer transition-colors"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            </div>
          </div>,
          document.body
        )
      : null;
  // === END: CHAT ===

  return (
    <>
      {isDirectRoom ? (
        isSharedMediaOpen ? (
          /* Dedicated Shared Media & Files View (ONLY media/files uploaded in this specific chat conversation) */
          <section
            aria-label={t.chat.mediaFilesTitle}
            className="space-y-3 pb-8"
          >
            {/* Header Bar with Back Button + Title + Upload Trigger */}
            <div className="bg-gradient-to-r from-[#eff6ff]/92 via-[#eef2ff]/90 to-[#f5f3ff]/92 dark:from-[#16203a]/88 dark:via-[#1e1b3a]/88 dark:to-[#281b3d]/88 backdrop-blur-md border border-indigo-200/80 dark:border-indigo-400/25 rounded-2xl px-3 py-3 sm:px-4 flex items-center justify-between gap-2 shadow-[0_10px_28px_-8px_rgba(79,70,229,0.22),inset_0_1px_1px_rgba(255,255,255,0.92)] dark:shadow-[0_12px_28px_-8px_rgba(0,0,0,0.65),inset_0_1px_1px_rgba(255,255,255,0.12)]">
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <button
                  type="button"
                  onClick={() => setIsSharedMediaOpen(false)}
                  aria-label={t.chat.backBtn}
                  className="w-9 h-9 sm:w-auto sm:min-h-[38px] sm:px-3 rounded-full sm:rounded-xl bg-white/75 dark:bg-white/10 hover:bg-white dark:hover:bg-white/20 border border-indigo-200/70 dark:border-white/15 text-indigo-950 dark:text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1 shadow-xs backdrop-blur-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <ArrowLeft className="w-4 h-4 shrink-0" />
                  <span className="hidden sm:inline">{t.chat.backBtn}</span>
                </button>
                <div className="min-w-0">
                  <h2 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
                    {t.chat.mediaFilesTitle}
                  </h2>
                  <p className="text-[11px] sm:text-xs text-indigo-700/80 dark:text-indigo-200/80 truncate">
                    {activeDisplayName} · {t.chat.chatOnlyMediaHint}
                  </p>
                </div>
              </div>

              {!isCurrentUserBlocked && (
                <button
                  type="button"
                  disabled={isUploadingMedia}
                  onClick={() => chatFileInputRef.current?.click()}
                  className="min-h-[36px] px-3 py-1.5 rounded-xl bg-white/80 dark:bg-white/15 hover:bg-white dark:hover:bg-white/25 border border-indigo-200/80 dark:border-white/15 text-indigo-700 dark:text-indigo-200 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shadow-xs backdrop-blur-sm transition-all shrink-0 disabled:opacity-50"
                >
                  <Upload className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden sm:inline">{t.chat.uploadMediaBtn}</span>
                </button>
              )}
            </div>

            {/* 3 Tabs: Photos | Videos | Files */}
            <div className="bg-white dark:bg-[#111113] border border-zinc-300 dark:border-[#303038] shadow-sm rounded-2xl p-1.5 grid grid-cols-3 gap-1">
              {(
                [
                  {
                    id: 'photos' as SharedMediaTab,
                    label: t.chat.photosTab(sharedPhotos.length),
                    icon: ImageIcon,
                  },
                  {
                    id: 'videos' as SharedMediaTab,
                    label: t.chat.videosTab(sharedVideos.length),
                    icon: Film,
                  },
                  {
                    id: 'files' as SharedMediaTab,
                    label: t.chat.filesTab(sharedFiles.length),
                    icon: FileText,
                  },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const isSelected = sharedMediaTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSharedMediaTab(tab.id)}
                    className={`min-h-[40px] px-2 py-1.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap truncate tabular-nums ${
                      isSelected
                        ? 'btn-royal-glow'
                        : 'border border-transparent text-slate-600 dark:text-[#B0B3B8] hover:bg-slate-100 dark:hover:bg-[#1B1B1F]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Shared Photos Grid (Chat Only) */}
            {sharedMediaTab === 'photos' && (
              <div className="bg-white dark:bg-[#111113] border border-zinc-300 dark:border-[#303038] shadow-sm rounded-2xl p-4">
                {sharedPhotos.length === 0 ? (
                  <div className="py-10 text-center space-y-3">
                    <ImageIcon className="w-8 h-8 text-slate-300 dark:text-[#4B4F56] mx-auto" />
                    <p className="text-sm text-slate-600 dark:text-[#B0B3B8]">
                      {t.chat.noSharedPhotos}
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {sharedPhotos.map((msg) => (
                      <div
                        key={msg.id}
                        className="group relative aspect-square rounded-xl overflow-hidden bg-slate-100 dark:bg-[#1B1B1F]"
                      >
                        {msg.attachment && (
                          <ChatPhotoBubbleMedia
                            attachment={msg.attachment}
                            compactGrid
                            onOpenLightbox={(url, caption) =>
                              setLightboxMedia({ url, caption })
                            }
                          />
                        )}
                        <div className="pointer-events-none absolute inset-x-0 bottom-0 p-2 bg-gradient-to-t from-black/75 via-black/30 to-transparent">
                          <p className="text-[11px] text-white/95 truncate">
                            {msg.sender === currentUserName
                              ? t.chat.youPrefix.replace(/:\s*$/, '')
                              : msg.sender}{' '}
                            · {formatLiveMessageTime(msg.timestamp, msg.time, language)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Shared Videos List (Chat Only) */}
            {sharedMediaTab === 'videos' && (
              <div className="space-y-3">
                {sharedVideos.length === 0 ? (
                  <div className="bg-white dark:bg-[#111113] border border-zinc-300 dark:border-[#303038] shadow-sm rounded-2xl p-10 text-center space-y-3">
                    <Film className="w-8 h-8 text-slate-300 dark:text-[#4B4F56] mx-auto" />
                    <p className="text-sm text-slate-600 dark:text-[#B0B3B8]">
                      {t.chat.noSharedVideos}
                    </p>
                  </div>
                ) : (
                  sharedVideos.map((msg) => (
                    <div
                      key={msg.id}
                      className="bg-white dark:bg-[#111113] border border-zinc-300 dark:border-[#303038] shadow-sm rounded-2xl overflow-hidden"
                    >
                      {msg.attachment?.url && (
                        <FeedVideoPlayer
                          src={msg.attachment.url}
                          localMediaId={msg.attachment.localMediaId}
                          posterUrl={msg.attachment.posterUrl}
                          showNativeControls
                        />
                      )}
                      <div className="p-3.5 flex items-center justify-between gap-2">
                        <p className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-[#E4E6EB] truncate">
                          {msg.attachment?.fileName || msg.attachment?.label || 'Video'}
                        </p>
                        <span className="text-[11px] text-slate-500 dark:text-[#B0B3B8] shrink-0 tabular-nums">
                          {msg.sender === currentUserName
                            ? t.chat.youPrefix.replace(/:\s*$/, '')
                            : msg.sender}{' '}
                          · {formatLiveMessageTime(msg.timestamp, msg.time, language)}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* Shared Files List (Chat Only) */}
            {sharedMediaTab === 'files' && (
              <div className="bg-white dark:bg-[#111113] border border-zinc-300 dark:border-[#303038] shadow-sm rounded-2xl p-4">
                {sharedFiles.length === 0 ? (
                  <div className="py-10 text-center space-y-3">
                    <FileText className="w-8 h-8 text-slate-300 dark:text-[#4B4F56] mx-auto" />
                    <p className="text-sm text-slate-600 dark:text-[#B0B3B8]">
                      {t.chat.noSharedFiles}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {sharedFiles.map(
                      (msg) =>
                        msg.attachment && (
                          <ChatFileAttachmentCard
                            key={msg.id}
                            attachment={msg.attachment}
                            downloadLabel={t.chat.downloadFileBtn}
                            subText={`${
                              msg.sender === currentUserName
                                ? t.chat.youPrefix.replace(/:\s*$/, '')
                                : msg.sender
                            } · ${formatLiveMessageTime(msg.timestamp, msg.time, language)}`}
                          />
                        )
                    )}
                  </div>
                )}
              </div>
            )}
          </section>
        ) : (
          /* Dedicated 1-on-1 Personal Chat Screen (Single Unified Page Scroll + Sticky Header) */
          <section aria-label={activePersonName} className="space-y-2 pb-24">
            {isChatMenuOpen && (
              <div
                aria-hidden="true"
                data-overlay-backdrop="true"
                data-no-tab-swipe="true"
                onMouseDown={(e) => e.stopPropagation()}
                onPointerDown={(e) => e.stopPropagation()}
                onTouchStart={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsChatMenuOpen(false);
                }}
                className="fixed inset-0 z-40 bg-transparent"
              />
            )}
            {/* Sticky Chat Header pinned cleanly below Social India top bar with proper top padding */}
            <div
              className={`sticky top-[52px] lg:top-[56px] ${
                isChatMenuOpen ? 'z-50' : 'z-20'
              } -mx-1 px-1 pt-2 sm:pt-2.5 pb-1.5 bg-gradient-to-b from-[#eef2ff]/90 via-[#f4f6f9]/80 to-transparent dark:from-[#090910]/90 dark:via-[#000000]/80 dark:to-transparent backdrop-blur-xs`}
            >
              {/* Frosted-Glass Pastel Sky-Lavender Chat Header or Mark Selection Action Bar */}
              <div className="relative bg-gradient-to-r from-[#eff6ff]/92 via-[#eef2ff]/90 to-[#f5f3ff]/92 dark:from-[#16203a]/88 dark:via-[#1e1b3a]/88 dark:to-[#281b3d]/88 backdrop-blur-md chat-hairline-glow rounded-[20px] px-2 py-2 sm:px-4 sm:py-2.5">
              {/* === START: CHAT === */}
              {isMarkMode ? (
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={exitMarkMode}
                    className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white/80 dark:bg-white/10 hover:bg-white dark:hover:bg-white/20 border border-indigo-200/70 dark:border-white/15 text-indigo-950 dark:text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 shadow-xs backdrop-blur-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <X className="w-4 h-4 shrink-0" />
                    <span>{t.common.cancel}</span>
                  </button>

                  <div className="min-w-0 flex-1 flex flex-col items-center justify-center px-1">
                    <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#1877F2]/12 dark:bg-[#1877F2]/25 border border-[#1877F2]/25 dark:border-[#60A5FA]/30 text-[#1877F2] dark:text-[#93C5FD] font-display text-xs sm:text-sm font-extrabold truncate tabular-nums">
                      {t.chat.markSelectedCount(markedMessageIds.length)}
                    </span>
                    <p className="text-[10px] sm:text-[11px] text-indigo-700/80 dark:text-indigo-200/80 truncate mt-0.5 max-w-full">
                      {t.chat.markModeHint}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={selectableMessageIds.length === 0}
                    onClick={handleToggleAllMark}
                    aria-pressed={isAllMarked}
                    className={`min-h-[40px] px-3 sm:px-3.5 py-1.5 rounded-full border text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 shadow-xs transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap shrink-0 ${
                      isAllMarked
                        ? 'bg-[#1877F2] hover:bg-[#166FE5] border-[#1877F2] text-white'
                        : 'bg-white/85 dark:bg-white/15 hover:bg-white dark:hover:bg-white/25 border-indigo-200/80 dark:border-white/20 text-indigo-950 dark:text-white'
                    }`}
                  >
                    <CheckSquare className="w-4 h-4 shrink-0" />
                    <span>{isAllMarked ? t.chat.unmarkAllBtn : t.chat.allMarkBtn}</span>
                  </button>
                </div>
              ) : (
              /* === END: CHAT === */
              <div className="flex items-center justify-between gap-1 sm:gap-2">
                <div className="flex items-center gap-1 sm:gap-2.5 min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => {
                      if (activeMarketplaceContext && onBackToMarketplace) {
                        onBackToMarketplace(activeMarketplaceContext.itemId);
                      } else {
                        selectRoom('community');
                      }
                    }}
                    aria-label={
                      activeMarketplaceContext ? 'Back to Marketplace' : t.chat.backBtn
                    }
                    title={activeMarketplaceContext ? 'Back to Marketplace' : t.chat.backBtn}
                    className="w-7 h-7 sm:w-auto sm:min-h-[38px] sm:px-3 rounded-full sm:rounded-xl bg-white/80 dark:bg-white/12 hover:bg-white dark:hover:bg-white/20 chat-hairline-glow text-indigo-950 dark:text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1 backdrop-blur-sm transition-all cursor-pointer active:scale-95 whitespace-nowrap shrink-0"
                  >
                    <ArrowLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                    <span className="hidden sm:inline">
                      {activeMarketplaceContext ? 'Market' : t.chat.backBtn}
                    </span>
                  </button>

                  {/* Interactive Avatar Button with Instagram-Style Gradient Ring & Crisp Active Pulse Dot */}
                  <button
                    type="button"
                    onClick={() => setIsAvatarModalOpen(true)}
                    aria-label={t.chat.viewPhotoAria(activeDisplayName)}
                    className="relative shrink-0 rounded-full cursor-pointer group focus:outline-none"
                  >
                    <span className="block rounded-full p-[2px] sm:p-[2.5px] bg-gradient-to-tr from-[#f58529] via-[#dd2a7b] to-[#8134af] shadow-[0_3px_10px_rgba(221,42,123,0.34)] group-hover:scale-[1.04] transition-transform duration-150">
                      <span className="block rounded-full p-[1px] sm:p-[1.5px] bg-white dark:bg-[#191b30]">
                        <UserAvatar
                          name={activeDisplayName}
                          avatarUrl={activeAvatarUrl}
                          sizeClass="w-7 h-7 sm:w-9 sm:h-9"
                          textClass="text-xs sm:text-sm"
                        />
                      </span>
                    </span>
                    {!isCurrentUserBlocked && (
                      <span
                        aria-hidden="true"
                        className="absolute -bottom-0.5 -right-0.5 flex h-2.5 w-2.5 sm:h-3.5 sm:w-3.5 items-center justify-center"
                      >
                        <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75 animate-ping" />
                        <span className="relative inline-flex h-2 w-2 sm:h-3 sm:w-3 rounded-full bg-emerald-500 border-[1.5px] sm:border-2 border-white dark:border-[#191b30] shadow-[0_0_8px_rgba(16,185,129,0.85)]" />
                      </span>
                    )}
                  </button>

                  {/* Interactive Profile Name Button -> Opens Chat User Info / Profile Sheet, Pencil edits Name & About/Status */}
                  {/* === START: CHAT === */}
                  <div className="min-w-0 flex-1">
                    <div className="w-full min-w-0 flex items-center gap-0.5 sm:gap-1">
                      <button
                        type="button"
                        onClick={() => setIsAvatarModalOpen(true)}
                        aria-label={t.chat.viewProfileAria(activeDisplayName)}
                        className="min-w-0 flex-initial text-left cursor-pointer group focus:outline-none"
                      >
                        <h2 className="font-display text-[13.5px] sm:text-base font-bold leading-tight tracking-[-0.01em] text-slate-900 dark:text-white group-hover:text-indigo-700 dark:group-hover:text-indigo-300 truncate transition-colors">
                          {activeDisplayName}
                        </h2>
                      </button>
                      <button
                        type="button"
                        onClick={openNameEditor}
                        aria-label={t.chat.editNameAria(activeDisplayName)}
                        className="w-5 h-5 sm:w-7 sm:h-7 rounded-full hover:bg-white/60 dark:hover:bg-white/10 text-indigo-500/80 dark:text-indigo-300/80 hover:text-indigo-700 dark:hover:text-indigo-200 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                      >
                        <Pencil aria-hidden="true" className="w-3 h-3" />
                      </button>
                    </div>
                    <div className="flex items-center gap-1.5 text-[10.5px] sm:text-xs font-semibold leading-tight truncate">
                      {isCurrentUserBlocked ? (
                        <span className="text-[#E41E3F] truncate">
                          {t.chat.blockedBanner(activeDisplayName)}
                        </span>
                      ) : (
                        <span className="text-emerald-700 dark:text-emerald-400 truncate">
                          {t.chat.activeNow}
                        </span>
                      )}
                      {isCurrentRoomMuted && (
                        <span className="inline-flex items-center gap-0.5 text-indigo-600/80 dark:text-indigo-200/80 shrink-0">
                          <span aria-hidden="true">·</span>
                          <BellOff className="w-3 h-3" />
                          <span>{t.chat.mutedStatusTag}</span>
                        </span>
                      )}
                    </div>
                    {activeAboutStatus && !isCurrentUserBlocked && (
                      <button
                        type="button"
                        onClick={() => setIsAvatarModalOpen(true)}
                        title={activeAboutStatus}
                        className="mt-0.5 block w-full min-w-0 text-left text-[10.5px] sm:text-[11px] leading-tight text-slate-600 dark:text-indigo-100/80 hover:text-indigo-700 dark:hover:text-white truncate cursor-pointer focus:outline-none"
                      >
                        {activeAboutStatus}
                      </button>
                    )}
                  </div>
                  {/* === END: CHAT === */}
                </div>

                {/* Translate, Audio Call, Video Call, Shared Media & Files Icon, & 3-Dots Menu (⋮) in Compact Hairline-Glow Circular Pills */}
                <div className="flex items-center gap-[3px] sm:gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleToggleTranslateMode}
                    aria-label="Live Chat Translation"
                    aria-pressed={isTranslateActive}
                    title="Live Chat Translation"
                    className={`relative w-7 h-7 sm:w-9 sm:h-9 rounded-full chat-hairline-glow backdrop-blur-sm flex items-center justify-center transition-all cursor-pointer active:scale-95 ${
                      isTranslateActive
                        ? 'bg-gradient-to-tr from-indigo-600 via-purple-600 to-pink-500 text-white shadow-[0_0_12px_rgba(139,92,246,0.65)] scale-105'
                        : 'bg-white/80 hover:bg-white dark:bg-white/12 dark:hover:bg-white/20 text-indigo-700 dark:text-indigo-200'
                    }`}
                  >
                    <Languages className="w-[14px] h-[14px] sm:w-[17px] sm:h-[17px]" />
                    {isTranslateActive && (
                      <span
                        aria-hidden="true"
                        className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border-[1.5px] border-white dark:border-[#191b30] shadow-[0_0_6px_rgba(52,211,153,0.9)]"
                      />
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={isCurrentUserBlocked}
                    onClick={() => startCall(activeDisplayName, 'audio')}
                    aria-label={t.chat.audioCallAria(activeDisplayName)}
                    title={t.chat.audioCallLabel}
                    className="w-7 h-7 sm:w-9 sm:h-9 rounded-full bg-emerald-500/15 hover:bg-emerald-500/25 dark:bg-emerald-400/15 dark:hover:bg-emerald-400/25 chat-hairline-glow text-emerald-700 dark:text-emerald-300 backdrop-blur-sm flex items-center justify-center transition-all cursor-pointer active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <Phone className="w-[14px] h-[14px] sm:w-[17px] sm:h-[17px]" />
                  </button>
                  <button
                    type="button"
                    disabled={isCurrentUserBlocked}
                    onClick={() => startCall(activeDisplayName, 'video')}
                    aria-label={t.chat.videoCallAria(activeDisplayName)}
                    title={t.chat.videoCallLabel}
                    className="w-7 h-7 sm:w-9 sm:h-9 rounded-full bg-blue-500/15 hover:bg-blue-500/25 dark:bg-sky-400/15 dark:hover:bg-sky-400/25 chat-hairline-glow text-blue-700 dark:text-sky-300 backdrop-blur-sm flex items-center justify-center transition-all cursor-pointer active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <Video className="w-[14px] h-[14px] sm:w-[17px] sm:h-[17px]" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsSharedMediaOpen(true)}
                    aria-label={t.chat.mediaFilesHeaderAria}
                    title={t.chat.mediaFilesOption}
                    className="w-7 h-7 sm:w-9 sm:h-9 rounded-full bg-white/80 hover:bg-white dark:bg-white/12 dark:hover:bg-white/20 chat-hairline-glow text-indigo-700 dark:text-indigo-200 backdrop-blur-sm flex items-center justify-center transition-all cursor-pointer active:scale-95"
                  >
                    <FolderOpen className="w-[14px] h-[14px] sm:w-[17px] sm:h-[17px]" />
                  </button>

                  {/* 3-Dots Menu Trigger & Dropdown */}
                  <div ref={menuContainerRef} className="relative">
                    <button
                      type="button"
                      onClick={() => setIsChatMenuOpen((prev) => !prev)}
                      aria-label={t.chat.moreOptionsAria}
                      aria-expanded={isChatMenuOpen}
                      aria-haspopup="menu"
                      className={`w-7 h-7 sm:w-9 sm:h-9 rounded-full chat-hairline-glow backdrop-blur-sm flex items-center justify-center transition-all cursor-pointer active:scale-95 ${
                        isChatMenuOpen
                          ? 'bg-white dark:bg-white/25 text-indigo-950 dark:text-white'
                          : 'bg-white/80 hover:bg-white dark:bg-white/12 dark:hover:bg-white/20 text-indigo-800 dark:text-indigo-100'
                      }`}
                    >
                      <MoreVertical className="w-[15px] h-[15px] sm:w-[17px] sm:h-[17px]" />
                    </button>

                    {isChatMenuOpen && (
                      <div
                        role="menu"
                        aria-label={t.chat.moreOptionsAria}
                        className="absolute right-0 top-11 z-50 w-56 rounded-2xl bg-white dark:bg-[#161619] border border-zinc-300 dark:border-[#303038] shadow-xl py-1.5 overflow-hidden"
                      >
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setIsChatMenuOpen(false);
                            onOpenUserProfile?.(activePersonName);
                          }}
                          className="w-full px-3.5 py-2.5 text-left text-sm font-medium text-slate-800 dark:text-[#E4E6EB] hover:bg-slate-100 dark:hover:bg-[#242429] flex items-center gap-2.5 transition-colors cursor-pointer"
                        >
                          <UserIcon className="w-4 h-4 text-slate-500 dark:text-[#B0B3B8] shrink-0" />
                          <span>{t.chat.viewProfileOption}</span>
                        </button>

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setIsChatMenuOpen(false);
                            setIsSharedMediaOpen(true);
                          }}
                          className="w-full px-3.5 py-2.5 text-left text-sm font-medium text-slate-800 dark:text-[#E4E6EB] hover:bg-slate-100 dark:hover:bg-[#242429] flex items-center gap-2.5 transition-colors cursor-pointer"
                        >
                          <FolderOpen className="w-4 h-4 text-slate-500 dark:text-[#B0B3B8] shrink-0" />
                          <span>{t.chat.mediaFilesOption}</span>
                        </button>

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setIsChatMenuOpen(false);
                            setIsChatSearchOpen(true);
                          }}
                          className="w-full px-3.5 py-2.5 text-left text-sm font-medium text-slate-800 dark:text-[#E4E6EB] hover:bg-slate-100 dark:hover:bg-[#242429] flex items-center gap-2.5 transition-colors cursor-pointer"
                        >
                          <Search className="w-4 h-4 text-slate-500 dark:text-[#B0B3B8] shrink-0" />
                          <span>{t.chat.searchInChatOption}</span>
                        </button>

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setIsChatMenuOpen(false);
                            onToggleMuteRoom?.(activeRoom, activePersonName);
                          }}
                          className="w-full px-3.5 py-2.5 text-left text-sm font-medium text-slate-800 dark:text-[#E4E6EB] hover:bg-slate-100 dark:hover:bg-[#242429] flex items-center gap-2.5 transition-colors cursor-pointer"
                        >
                          {isCurrentRoomMuted ? (
                            <Bell className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          ) : (
                            <BellOff className="w-4 h-4 text-slate-500 dark:text-[#B0B3B8] shrink-0" />
                          )}
                          <span>
                            {isCurrentRoomMuted
                              ? t.chat.unmuteNotificationsOption
                              : t.chat.muteNotificationsOption}
                          </span>
                        </button>

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setIsChatMenuOpen(false);
                            setIsClearConfirmOpen(true);
                          }}
                          className="w-full px-3.5 py-2.5 text-left text-sm font-medium text-slate-800 dark:text-[#E4E6EB] hover:bg-slate-100 dark:hover:bg-[#242429] flex items-center gap-2.5 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4 text-slate-500 dark:text-[#B0B3B8] shrink-0" />
                          <span>{t.chat.clearChatOption}</span>
                        </button>

                        <div className="my-1 border-t border-slate-100 dark:border-[#242429]" />

                        {isCurrentUserBlocked ? (
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setIsChatMenuOpen(false);
                              onUnblockUser?.(activePersonName);
                            }}
                            className="w-full px-3.5 py-2.5 text-left text-sm font-semibold text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 flex items-center gap-2.5 transition-colors cursor-pointer"
                          >
                            <Ban className="w-4 h-4 shrink-0" />
                            <span>{t.chat.unblockUserOption}</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setIsChatMenuOpen(false);
                              setBlockReason('spam');
                              setIsBlockModalOpen(true);
                            }}
                            className="w-full px-3.5 py-2.5 text-left text-sm font-semibold text-[#E41E3F] hover:bg-rose-50 dark:hover:bg-rose-500/10 flex items-center gap-2.5 transition-colors cursor-pointer"
                          >
                            <ShieldAlert className="w-4 h-4 shrink-0" />
                            <span>{t.chat.blockReportOption}</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
              )}

              {/* Inline Search in Chat Bar */}
              {isChatSearchOpen && (
                <div className="mt-2.5 pt-2.5 border-t border-slate-100 dark:border-[#242429] flex items-center gap-2">
                  <div className="flex-1 min-w-0 flex items-center gap-1.5 bg-slate-100 dark:bg-[#1B1B1F] border border-transparent focus-within:border-[#1877F2] rounded-xl px-2.5 py-1">
                    <Search className="w-4 h-4 text-slate-400 shrink-0" />
                    <input
                      ref={chatSearchInputRef}
                      type="text"
                      value={chatSearchQuery}
                      onChange={(e) => setChatSearchQuery(e.target.value)}
                      placeholder={t.chat.searchChatPlaceholder}
                      aria-label={t.chat.searchChatPlaceholder}
                      className="flex-1 min-w-0 bg-transparent text-sm text-slate-900 dark:text-[#E4E6EB] placeholder:text-slate-500 dark:placeholder:text-[#B0B3B8] focus:outline-none"
                    />
                    {trimmedChatSearch && (
                      <span className="text-[11px] font-semibold text-slate-500 dark:text-[#B0B3B8] whitespace-nowrap tabular-nums">
                        {t.chat.searchMatchesCount(visibleRoomMessages.length)}
                      </span>
                    )}
                    <EmojiGifPicker
                      placement="bottom"
                      align="right"
                      compactButton
                      targetInputRef={chatSearchInputRef}
                      onSelectEmoji={(emoji) =>
                        insertTextAtCursor(
                          chatSearchInputRef.current,
                          chatSearchQuery,
                          emoji,
                          setChatSearchQuery
                        )
                      }
                    />
                    <button
                      type="button"
                      onClick={() => openVoiceSearchModal('chat')}
                      aria-label={t.chat.voiceSearchAria}
                      title={t.chat.voiceSearchAria}
                      className="w-8 h-8 rounded-lg hover:bg-slate-200/80 dark:hover:bg-[#2A2A30] text-slate-600 dark:text-[#B0B3B8] hover:text-[#1877F2] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                    >
                      <Mic className="w-4 h-4" />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsSharedMediaOpen(true)}
                    aria-label={t.chat.mediaFilesHeaderAria}
                    title={t.chat.mediaFilesOption}
                    className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-[#1B1B1F] hover:bg-slate-200 dark:hover:bg-[#2A2A30] text-slate-700 dark:text-[#E4E6EB] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                  >
                    <FolderOpen className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsChatSearchOpen(false);
                      setChatSearchQuery('');
                    }}
                    aria-label={t.chat.closeSearchAria}
                    className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-[#1B1B1F] hover:bg-slate-200 dark:hover:bg-[#2A2A30] text-slate-700 dark:text-[#E4E6EB] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}
              </div>

              {/* Compact Dismissible Marketplace Item Context Bar */}
              {activeMarketplaceContext && !isMarkMode && (
                <div
                  role="region"
                  aria-label="Marketplace item context"
                  className="mt-1.5 rounded-2xl bg-blue-50/95 dark:bg-[#152036]/95 border border-blue-200/85 dark:border-blue-500/30 px-2.5 py-2 flex items-center justify-between gap-2.5 shadow-xs backdrop-blur-sm"
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <div className="w-10 h-10 rounded-xl overflow-hidden bg-slate-200 dark:bg-[#1B1B1F] border border-white/80 dark:border-white/10 shrink-0 flex items-center justify-center">
                      {activeMarketplaceContext.itemImage ? (
                        <ResilientImage
                          src={activeMarketplaceContext.itemImage}
                          alt={activeMarketplaceContext.itemTitle}
                          variant="thumb"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <ShoppingBag className="w-4 h-4 text-[#1877F2]" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {activeMarketplaceContext.itemTitle}
                      </p>
                      <p className="text-[11px] font-extrabold text-[#1877F2] dark:text-[#60A5FA] tabular-nums">
                        {formatINR(activeMarketplaceContext.itemPrice)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onBackToMarketplace?.(activeMarketplaceContext.itemId)}
                      className="min-h-[32px] px-2.5 py-1 rounded-xl bg-white dark:bg-[#1E2B48] hover:bg-blue-100/80 dark:hover:bg-blue-900/50 border border-blue-200 dark:border-blue-500/35 text-[#1877F2] dark:text-[#93C5FD] text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer shadow-xs transition-colors"
                    >
                      <ArrowLeft className="w-3 h-3 shrink-0" />
                      <span>Back to Item</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDismissMarketplaceContext?.()}
                      aria-label="Dismiss marketplace item bar"
                      className="w-7 h-7 rounded-full hover:bg-blue-200/60 dark:hover:bg-white/10 text-slate-500 dark:text-slate-300 flex items-center justify-center cursor-pointer transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {/* Slim Horizontal Live Translation Language Selector Strip */}
              {isTranslateActive && !isMarkMode && (
                <div
                  role="region"
                  aria-label="Live translation language selector"
                  className="mt-1.5 px-1 flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
                >
                  {CHAT_TRANSLATE_LANGUAGES.map((lang) => {
                    const selected = translateTargetLang === lang.code;
                    return (
                      <button
                        key={lang.code}
                        type="button"
                        onClick={() => handleSelectTranslateLang(lang.code)}
                        aria-pressed={selected}
                        className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
                          selected
                            ? 'bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-white shadow-sm shadow-purple-500/30 border border-white/30'
                            : 'bg-white/85 dark:bg-[#1B1B24]/90 hover:bg-white dark:hover:bg-[#242430] text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-white/15'
                        }`}
                      >
                        {lang.pillLabel}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Unified Page-Scroll 1-on-1 Chat History with Per-Chat Theme Wallpaper */}
            <div
              className="relative bg-white dark:bg-[#111113] border border-zinc-300 dark:border-[#303038] shadow-sm rounded-2xl flex flex-col overflow-hidden min-h-[calc(100dvh-225px)]"
              style={
                !isCustomWallpaperActive && activeRoomTheme.presetId !== 'default'
                  ? {
                      backgroundImage: isAppDark
                        ? activeThemePreset.wallpaperDark
                        : activeThemePreset.wallpaperLight,
                    }
                  : undefined
              }
            >
              {isCustomWallpaperActive && resolvedCustomWallpaper && (
                <>
                  <img
                    src={resolvedCustomWallpaper}
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-0 w-full h-full object-cover"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-0"
                    style={{
                      backgroundColor: `rgba(10, 12, 18, ${
                        activeRoomTheme.wallpaperDim ?? 0.35
                      })`,
                    }}
                  />
                </>
              )}
              {renderMessageList('', activeDisplayName, true)}
            </div>
          </section>
        )
      ) : isCommunityRoomOpen ? (
        /* === START: CHAT === */
        /* Dedicated Open Community Chat Screen (Header + Messages + Bottom Input Bar) */
        <section aria-label={t.chat.communityRoomLabel} className="space-y-2 pb-24">
          <div className="sticky top-[52px] lg:top-[56px] z-20 -mx-1 px-1 pt-2 sm:pt-2.5 pb-1.5 bg-gradient-to-b from-[#eef2ff]/90 via-[#f4f6f9]/80 to-transparent dark:from-[#090910]/90 dark:via-[#000000]/80 dark:to-transparent backdrop-blur-xs">
            <div className="relative bg-gradient-to-r from-[#eff6ff]/92 via-[#eef2ff]/90 to-[#f5f3ff]/92 dark:from-[#16203a]/88 dark:via-[#1e1b3a]/88 dark:to-[#281b3d]/88 backdrop-blur-md chat-hairline-glow rounded-[20px] px-2.5 py-2 sm:px-4 sm:py-2.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
                <button
                  type="button"
                  onClick={() => setIsCommunityRoomOpen(false)}
                  aria-label={t.chat.backBtn}
                  className="w-7 h-7 sm:w-auto sm:min-h-[38px] sm:px-3 rounded-full sm:rounded-xl bg-white/80 dark:bg-white/12 hover:bg-white dark:hover:bg-white/20 chat-hairline-glow text-indigo-950 dark:text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1 backdrop-blur-sm transition-all cursor-pointer active:scale-95 whitespace-nowrap shrink-0"
                >
                  <ArrowLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                  <span className="hidden sm:inline">{t.chat.backBtn}</span>
                </button>
                <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl btn-royal-glow flex items-center justify-center shrink-0">
                  <MessageSquare className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate leading-tight">
                    {t.chat.communityRoomLabel}
                  </h2>
                  <p className="text-[11px] sm:text-xs font-semibold text-indigo-700/80 dark:text-indigo-200/80 truncate leading-tight">
                    {t.chat.communityRoomSub}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handleToggleTranslateMode}
                  aria-label="Live Chat Translation"
                  aria-pressed={isTranslateActive}
                  title="Live Chat Translation"
                  className={`relative w-8 h-8 sm:w-9 sm:h-9 rounded-full chat-hairline-glow backdrop-blur-sm flex items-center justify-center transition-all cursor-pointer active:scale-95 ${
                    isTranslateActive
                      ? 'bg-gradient-to-tr from-indigo-600 via-purple-600 to-pink-500 text-white shadow-[0_0_12px_rgba(139,92,246,0.65)] scale-105'
                      : 'bg-white/80 hover:bg-white dark:bg-white/12 dark:hover:bg-white/20 text-indigo-700 dark:text-indigo-200'
                  }`}
                >
                  <Languages className="w-[15px] h-[15px] sm:w-[17px] sm:h-[17px]" />
                  {isTranslateActive && (
                    <span
                      aria-hidden="true"
                      className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border-[1.5px] border-white dark:border-[#191b30] shadow-[0_0_6px_rgba(52,211,153,0.9)]"
                    />
                  )}
                </button>

                <button
                  type="button"
                  onClick={onOpenFollowPeople}
                  className="min-h-[34px] sm:min-h-[38px] px-2.5 sm:px-3 py-1.5 rounded-xl bg-white/80 dark:bg-white/12 hover:bg-white dark:hover:bg-white/20 chat-hairline-glow text-indigo-950 dark:text-white text-[11px] sm:text-xs font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Users className="w-3.5 h-3.5 text-[#1877F2] dark:text-[#60A5FA] shrink-0" />
                  <span>{t.chat.addFriendsBtn}</span>
                </button>
              </div>
            </div>

            {isTranslateActive && (
              <div
                role="region"
                aria-label="Live translation language selector"
                className="mt-1.5 px-1 flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
              >
                {CHAT_TRANSLATE_LANGUAGES.map((lang) => {
                  const selected = translateTargetLang === lang.code;
                  return (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={() => handleSelectTranslateLang(lang.code)}
                      aria-pressed={selected}
                      className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
                        selected
                          ? 'bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-white shadow-sm shadow-purple-500/30 border border-white/30'
                          : 'bg-white/85 dark:bg-[#1B1B24]/90 hover:bg-white dark:hover:bg-[#242430] text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-white/15'
                      }`}
                    >
                      {lang.pillLabel}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="relative bg-white dark:bg-[#111113] border border-zinc-300 dark:border-[#303038] shadow-sm rounded-2xl flex flex-col overflow-hidden min-h-[calc(100dvh-225px)]">
            {renderMessageList('', t.chat.communityRoomLabel, true)}
          </div>
        </section>
        /* === END: CHAT === */
      ) : (
        /* Main Messages / SMS Overview Screen: Colorful Banner + Community Chat Row + Friends List (No Bottom Input Bar) */
        <section aria-label={t.chat.sectionLabel} className="space-y-3 pb-8">
          {/* 1. Colorful Top Banner + Community Chat Row */}
          <div className="bg-white dark:bg-[#111113] border border-zinc-300 dark:border-[#303038] shadow-sm rounded-2xl overflow-hidden flex flex-col">
            <div className="w-full px-4 py-3.5 sm:px-5 sm:py-4 bg-gradient-to-r from-[#FF7A00] via-[#E11D48] to-[#1877F2] text-white flex items-center justify-center text-center">
              <p className="font-display text-sm sm:text-base font-extrabold tracking-tight text-white drop-shadow-xs">
                {t.chat.communityTopBanner}
              </p>
            </div>

            <div className="px-3.5 py-3 sm:px-5 sm:py-3.5 flex items-center justify-between gap-2 sm:gap-3">
              <button
                type="button"
                onClick={openCommunityConversation}
                className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1 text-left group cursor-pointer focus:outline-none"
              >
                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl btn-royal-glow flex items-center justify-center shrink-0 group-hover:scale-[1.03] transition-transform">
                  <MessageSquare className="w-[18px] h-[18px] sm:w-5 sm:h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="font-display text-[15px] sm:text-lg font-bold text-slate-900 dark:text-[#E4E6EB] group-hover:text-[#1877F2] dark:group-hover:text-[#60A5FA] whitespace-nowrap leading-tight transition-colors">
                    {t.chat.communityRoomLabel}
                  </h2>
                  <p className="text-[11px] sm:text-xs text-slate-500 dark:text-[#B0B3B8] truncate">
                    {t.chat.communityRoomSub}
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={onOpenFollowPeople}
                className="min-h-[36px] sm:min-h-[40px] px-2.5 sm:px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-[#1B1B1F] hover:bg-slate-200 dark:hover:bg-[#2A2A30] text-slate-800 dark:text-[#E4E6EB] text-[11px] sm:text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Users className="w-3.5 h-3.5 text-[#1877F2] shrink-0" />
                <span>{t.chat.addFriendsBtn}</span>
              </button>
            </div>

            {roomMessages.length > 0 && (
              <div className="border-t border-slate-100 dark:border-[#242429]">
                {renderMessageList(
                  'max-h-[240px] sm:max-h-[280px]',
                  t.chat.communityRoomLabel
                )}
              </div>
            )}
          </div>

          {/* 2. Vertical Friends & Connections List Below Community Chat (No call icons here) */}
          <div className="space-y-3">
            <div className="bg-white dark:bg-[#111113] border border-zinc-300 dark:border-[#303038] shadow-sm rounded-2xl px-4 py-3.5 sm:px-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-[#E4E6EB]">
                  {t.chat.friendsSectionTitle}
                </h3>
                <span className="text-xs font-semibold text-slate-500 dark:text-[#B0B3B8] tabular-nums">
                  {t.chat.friendsSectionSub(filteredFriendThreads.length)}
                </span>
              </div>

              {/* === START: CHAT === */}
              {/* Chat List Search Bar with Right-Side Voice-to-Text Mic */}
              <div className="flex items-center gap-1.5 min-h-[44px] bg-slate-100 dark:bg-[#1B1B1F] border border-transparent dark:border-[#242429] focus-within:bg-white dark:focus-within:bg-[#1B1B1F] focus-within:border-[#1877F2] rounded-xl px-3 transition-colors">
                <Search className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  ref={chatListSearchInputRef}
                  type="text"
                  value={chatListSearchQuery}
                  onChange={(e) => setChatListSearchQuery(e.target.value)}
                  placeholder={t.chat.chatListSearchPlaceholder}
                  aria-label={t.chat.chatListSearchPlaceholder}
                  className="flex-1 min-w-0 min-h-[40px] bg-transparent text-sm text-slate-900 dark:text-[#E4E6EB] placeholder:text-slate-500 dark:placeholder:text-[#B0B3B8] focus:outline-none"
                />
                {chatListSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setChatListSearchQuery('')}
                    aria-label={t.chat.closeSearchAria}
                    className="w-7 h-7 rounded-full hover:bg-slate-200 dark:hover:bg-[#2A2A30] text-slate-500 dark:text-[#B0B3B8] flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => openVoiceSearchModal('list')}
                  aria-label={t.chat.voiceSearchAria}
                  title={t.chat.voiceSearchAria}
                  className="w-8 h-8 rounded-lg hover:bg-slate-200/80 dark:hover:bg-[#2A2A30] text-slate-600 dark:text-[#B0B3B8] hover:text-[#1877F2] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                >
                  <Mic className="w-4 h-4" />
                </button>
              </div>
              {/* === END: CHAT === */}
            </div>

            {filteredFriendThreads.length === 0 ? (
              <div className="bg-white dark:bg-[#111113] border border-zinc-300 dark:border-[#303038] shadow-sm rounded-2xl py-10 px-4 text-center text-sm text-slate-500 dark:text-[#B0B3B8]">
                {t.chat.noFriendThreadsFound}
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {filteredFriendThreads.map((thread) => {
                  const lastMsg = thread.lastMessage;
                  const previewText = lastMsg
                    ? `${
                        lastMsg.sender === currentUserName ? t.chat.youPrefix : ''
                      }${
                        lastMsg.text ||
                        lastMsg.attachment?.label ||
                        t.chat.mediaAttachmentPreview
                      }`
                    : t.chat.startChatPreview;
                  const previewTime = lastMsg
                    ? formatLiveMessageTime(lastMsg.timestamp, lastMsg.time, language)
                    : null;
                  const isThreadMuted = mutedRooms.includes(thread.roomId);
                  const threadDisplayName = getDisplayNameForRoom(
                    thread.roomId,
                    thread.name
                  );
                  const threadAvatarUrl = getAvatarUrlForRoom(thread.roomId);

                  return (
                    <div
                      key={thread.roomId}
                      className="rounded-2xl p-[1.5px] bg-[linear-gradient(125deg,rgba(96,165,250,0.68)_0%,rgba(168,85,247,0.56)_35%,rgba(244,114,182,0.58)_68%,rgba(251,146,60,0.64)_100%)] dark:bg-[linear-gradient(125deg,rgba(96,165,250,0.52)_0%,rgba(168,85,247,0.48)_35%,rgba(244,114,182,0.46)_68%,rgba(251,146,60,0.48)_100%)] shadow-sm hover:shadow-md active:scale-[0.99] transition-all"
                    >
                      <button
                        type="button"
                        onClick={() => selectRoom(thread.roomId)}
                        className="w-full rounded-[14.5px] bg-white dark:bg-[#111113] hover:bg-slate-50/90 dark:hover:bg-[#17171C] p-3.5 sm:px-4 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <div className="relative shrink-0">
                            <UserAvatar
                              name={threadDisplayName}
                              avatarUrl={threadAvatarUrl}
                              sizeClass="w-11 h-11"
                              textClass="text-base"
                            />
                            <span
                              aria-hidden="true"
                              className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white dark:border-[#111113]"
                            />
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <p className="text-sm sm:text-[15px] font-bold text-slate-900 dark:text-[#E4E6EB] truncate">
                                  {threadDisplayName}
                                </p>
                                {isThreadMuted && (
                                  <BellOff
                                    className="w-3.5 h-3.5 text-slate-400 dark:text-[#8A8D91] shrink-0"
                                    aria-label={t.chat.mutedStatusTag}
                                  />
                                )}
                              </div>
                              {previewTime && (
                                <span className="text-[11px] text-slate-400 dark:text-[#B0B3B8] tabular-nums shrink-0">
                                  {previewTime}
                                </span>
                              )}
                            </div>
                            <p
                              className={`text-xs mt-0.5 truncate ${
                                lastMsg
                                  ? 'text-slate-600 dark:text-[#B0B3B8]'
                                  : 'text-slate-400 dark:text-[#8A8D91]'
                              }`}
                            >
                              {previewText}
                            </p>
                          </div>
                        </div>

                        <ChevronRight className="w-4 h-4 text-slate-400 dark:text-[#65676B] shrink-0" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}

      {fixedBottomComposer}
      {markModeBottomBar}
      {contactPickerModal}
      {mediaPreviewModal}
      {clearConfirmModal}
      {blockReportModal}
      {avatarViewModal}
      {nameEditModal}
      {moreExtrasModal}
      {pollComposerModal}
      {inviteSheetModal}
      {voiceSearchModal}

      {/* === START: CHAT === */}
      <ChatThemePickerModal
        isOpen={isThemeModalOpen && isDirectRoom}
        contactName={activeDisplayName}
        currentTheme={activeRoomTheme}
        isAppDark={isAppDark}
        onSelectPreset={handleSelectChatThemePreset}
        onSelectCustomPhoto={handleSelectCustomWallpaperPhoto}
        onChangeDimness={handleChangeWallpaperDimness}
        onRemoveCustomPhoto={handleRemoveCustomWallpaper}
        onClose={() => setIsThemeModalOpen(false)}
      />

      <ChatRecycleBinModal
        isOpen={isRecycleBinOpen && isDirectRoom}
        contactName={activeDisplayName}
        currentUserName={currentUserName}
        items={roomRecycleItems}
        onRestore={(messageId) => onRestoreRecycleItem?.(activeRoom, messageId)}
        onDeleteForever={(messageId) =>
          onDeleteRecycleItemForever?.(activeRoom, messageId)
        }
        onEmptyBin={() => onEmptyRecycleBin?.(activeRoom)}
        onClose={() => setIsRecycleBinOpen(false)}
      />
      {/* === END: CHAT === */}

      <MediaEditorModal
        isOpen={isAvatarEditorOpen}
        mediaSrc={avatarEditorSrc}
        mediaType="image"
        mode="chat"
        onClose={() => {
          setIsAvatarEditorOpen(false);
          setAvatarEditorSrc(null);
        }}
        onPublish={handleApplyAvatarEdits}
        onShowToast={onShowToast}
      />

      <LiveCameraModal
        isOpen={isCameraCaptureOpen}
        mode="photo"
        captureOnly
        onClose={() => setIsCameraCaptureOpen(false)}
        onPublishLiveSummary={() => {}}
        onCaptureRaw={({ file, mediaType, previewUrl }) =>
          openMediaPreviewFromFile(
            file,
            mediaType === 'video' ? 'video' : 'photo',
            previewUrl
          )
        }
        onCaptureMedia={() => {}}
      />

      <input
        ref={avatarFileInputRef}
        type="file"
        accept="image/*"
        onChange={(e) => void handleAvatarUploadChange(e)}
        className="hidden"
        aria-hidden="true"
        tabIndex={-1}
      />

      <input
        ref={chatFileInputRef}
        type="file"
        onChange={(e) => handleChatFileSelect(e)}
        className="hidden"
        aria-hidden="true"
        tabIndex={-1}
      />

      <input
        ref={galleryInputRef}
        type="file"
        accept={GALLERY_ACCEPT}
        onChange={(e) => handleChatFileSelect(e)}
        className="hidden"
        aria-hidden="true"
        tabIndex={-1}
      />

      <input
        ref={documentInputRef}
        type="file"
        accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.rtf,.zip,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.*,text/plain"
        onChange={(e) => handleChatFileSelect(e, 'file')}
        className="hidden"
        aria-hidden="true"
        tabIndex={-1}
      />

      <input
        ref={vcfInputRef}
        type="file"
        accept=".vcf,text/vcard,text/x-vcard"
        onChange={(e) => void handleVcfFileImport(e)}
        className="hidden"
        aria-hidden="true"
        tabIndex={-1}
      />

      <PhotoLightboxModal
        isOpen={Boolean(lightboxMedia)}
        imageUrl={lightboxMedia?.url ?? null}
        authorName={activeDisplayName}
        caption={lightboxMedia?.caption ?? ''}
        onClose={() => setLightboxMedia(null)}
      />

      <CallOverlayModal
        activeCall={activeCall}
        callMode={callMode}
        onEndCall={() => setActiveCall(null)}
      />
    </>
  );
}

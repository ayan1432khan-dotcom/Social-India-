import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  Check,
  Copy,
  Film,
  Image as ImageIcon,
  Instagram,
  MapPin,
  MessageCircle,
  Search,
  Send,
  Share2,
  ShoppingBag,
  Users,
  X,
} from 'lucide-react';
import { ShareTarget } from '../context/ShareContext';
import { formatINR } from '../data/initialData';
import { useLanguage } from '../i18n/LanguageContext';
import { Friend, MarketItem, Post } from '../types';
import { ResilientImage } from './ResilientImage';
import { UserAvatar } from './UserAvatar';

interface ShareBottomSheetProps {
  target: ShareTarget | null;
  friends: Friend[];
  currentUserName: string;
  onClose: () => void;
  onShareToFriends: (target: ShareTarget, friendNames: string[], note: string) => void;
  onShowToast: (message: string) => void;
}

interface ShareRecipient {
  name: string;
  city: string;
  added: boolean;
}

const DEFAULT_COMMUNITY_CONTACTS: ShareRecipient[] = [
  { name: 'Rahul Sharma', city: 'Patna, Bihar', added: true },
  { name: 'Anjali Verma', city: 'Pune, Maharashtra', added: true },
];

async function copyTextReliably(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function buildPostSharePayload(
  post: Post,
  fallbackVideoCaption: string,
  fallbackPostCaption: string
) {
  const origin =
    typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}` : '';
  const shareUrl = origin ? `${origin}?post=${encodeURIComponent(String(post.id))}` : '';
  const rawCaption = post.text.trim();
  const caption =
    rawCaption || (post.mediaType === 'video' ? fallbackVideoCaption : fallbackPostCaption);
  const title = `${post.author} · Social India`;
  const formattedText = shareUrl
    ? `${post.author} on Social India:\n${caption}\n\n${shareUrl}`
    : `${post.author} on Social India:\n${caption}`;

  return {
    title,
    caption,
    shareUrl,
    formattedText,
  };
}

export function buildMarketSharePayload(item: MarketItem) {
  const origin =
    typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}` : '';
  const shareUrl = origin ? `${origin}?item=${encodeURIComponent(item.id)}` : '';
  const priceText = formatINR(item.price);
  const title = `${item.title} (${priceText}) · Social India Marketplace`;
  const caption = `${item.title} — ${priceText}${item.city ? ` · ${item.city}` : ''}`;
  const formattedText = shareUrl
    ? `${item.title} (${priceText}) by ${item.seller}${
        item.city ? ` in ${item.city}` : ''
      } on Social India Marketplace:\n\n${shareUrl}`
    : caption;

  return {
    title,
    caption,
    shareUrl,
    formattedText,
  };
}

export function ShareBottomSheet({
  target,
  friends,
  currentUserName,
  onClose,
  onShareToFriends,
  onShowToast,
}: ShareBottomSheetProps) {
  const { t } = useLanguage();
  const [viewMode, setViewMode] = useState<'main' | 'all_friends'>('main');
  const [selectedNames, setSelectedNames] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const [friendSearch, setFriendSearch] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const targetKey = target
    ? target.kind === 'post'
      ? `post:${target.post.id}`
      : `market:${target.item.id}`
    : '';

  useEffect(() => {
    if (!target) return;
    setViewMode('main');
    setSelectedNames([]);
    setNote('');
    setFriendSearch('');
    setCopiedLink(false);
  }, [targetKey, target]);

  useEffect(() => {
    if (!target) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (viewMode === 'all_friends') {
          setViewMode('main');
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [target, viewMode, onClose]);

  useEffect(() => {
    if (target && viewMode === 'all_friends') {
      const timer = window.setTimeout(() => {
        searchInputRef.current?.focus();
      }, 60);
      return () => window.clearTimeout(timer);
    }
  }, [target, viewMode]);

  const allRecipients = useMemo<ShareRecipient[]>(() => {
    const map = new Map<string, ShareRecipient>();
    const currentLower = currentUserName.trim().toLowerCase();

    const addCandidate = (candidate: ShareRecipient) => {
      const key = candidate.name.trim().toLowerCase();
      if (!key || key === currentLower) return;
      const existing = map.get(key);
      if (!existing || (!existing.added && candidate.added)) {
        map.set(key, candidate);
      }
    };

    friends.forEach((f) =>
      addCandidate({ name: f.name, city: f.city, added: Boolean(f.added) })
    );
    DEFAULT_COMMUNITY_CONTACTS.forEach(addCandidate);

    return Array.from(map.values()).sort((a, b) => Number(b.added) - Number(a.added));
  }, [friends, currentUserName]);

  const filteredRecipients = useMemo(() => {
    const q = friendSearch.trim().toLowerCase();
    if (!q) return allRecipients;
    return allRecipients.filter(
      (f) =>
        f.name.toLowerCase().includes(q) ||
        f.city.toLowerCase().includes(q)
    );
  }, [allRecipients, friendSearch]);

  if (!target || typeof document === 'undefined') return null;

  const payload =
    target.kind === 'post'
      ? buildPostSharePayload(
          target.post,
          t.shareSheet.videoFallbackCaption,
          t.shareSheet.postFallbackCaption
        )
      : buildMarketSharePayload(target.item);

  const sheetTitle =
    viewMode === 'all_friends'
      ? t.shareSheet.allFriendsTitle
      : target.kind === 'market'
      ? t.shareSheet.marketTitle
      : target.post.mediaType === 'video'
      ? t.shareSheet.videoTitle
      : t.shareSheet.title;

  const toggleFriendSelection = (name: string) => {
    setSelectedNames((prev) =>
      prev.includes(name) ? prev.filter((item) => item !== name) : [...prev, name]
    );
  };

  const handleSendToSelected = (e?: FormEvent) => {
    if (e) e.preventDefault();
    if (selectedNames.length === 0) return;
    onShareToFriends(target, selectedNames, note.trim());
    onClose();
  };

  const handleCopyLink = async () => {
    await copyTextReliably(payload.shareUrl || payload.formattedText);
    setCopiedLink(true);
    onShowToast(t.shareSheet.linkCopiedToast);
    window.setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleNativeMoreApps = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: payload.title,
          text: payload.caption,
          url: payload.shareUrl || undefined,
        });
        onClose();
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
      }
    }
    await copyTextReliably(payload.formattedText);
    onShowToast(t.shareSheet.shareFallbackToast);
  };

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(payload.formattedText)}`;
  const facebookHref = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
    payload.shareUrl || 'https://socialindia.in'
  )}&quote=${encodeURIComponent(payload.formattedText)}`;
  const instagramHref = 'https://www.instagram.com/';

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={sheetTitle}
      style={{ zIndex: 10015 }}
      className="fixed inset-0 z-[10015] flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
        aria-hidden="true"
        className="fixed inset-0 bg-black/60 backdrop-blur-[2px]"
      />

      <div
        onClick={(e) => e.stopPropagation()}
        style={{ zIndex: 10 }}
        className="relative z-10 w-full max-w-lg bg-white dark:bg-[#111113] rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-[#242429] shadow-2xl flex flex-col max-h-[88dvh] sm:max-h-[84vh] overflow-hidden"
      >
        {/* Header */}
        <div className="shrink-0 px-4 pt-3 pb-2.5 border-b border-slate-100 dark:border-[#242429]">
          <div className="w-10 h-1 bg-slate-300 dark:bg-[#2A2A30] rounded-full mx-auto mb-2.5 sm:hidden" />
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              {viewMode === 'all_friends' && (
                <button
                  type="button"
                  onClick={() => setViewMode('main')}
                  aria-label={t.shareSheet.backBtn}
                  className="min-h-[38px] min-w-[38px] rounded-xl text-slate-600 dark:text-[#B0B3B8] hover:bg-slate-100 dark:hover:bg-[#1B1B1F] flex items-center justify-center cursor-pointer shrink-0"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
              )}
              <h3 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-[#E4E6EB] truncate">
                {sheetTitle}
              </h3>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label={t.common.close}
              className="min-h-[40px] min-w-[40px] rounded-xl text-slate-500 dark:text-[#B0B3B8] hover:bg-slate-100 dark:hover:bg-[#1B1B1F] flex items-center justify-center cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {viewMode === 'main' ? (
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 py-3.5 space-y-4">
            {/* Compact Target Summary Snippet (Post or Marketplace Item) */}
            {target.kind === 'post' ? (
              <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-50 dark:bg-[#1B1B1F]/70 border border-slate-200/70 dark:border-[#242429]">
                {target.post.image && target.post.mediaType !== 'video' ? (
                  <ResilientImage
                    src={target.post.image}
                    localMediaId={target.post.localMediaId}
                    alt={target.post.author}
                    variant="thumb"
                    className="w-11 h-11 rounded-lg object-cover shrink-0"
                  />
                ) : (
                  <UserAvatar name={target.post.author} sizeClass="w-10 h-10" textClass="text-xs" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <p className="text-xs font-bold text-slate-900 dark:text-[#E4E6EB] truncate">
                      {target.post.author}
                    </p>
                    {target.post.image && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#1877F2] dark:text-[#60A5FA] shrink-0">
                        {target.post.mediaType === 'video' ? (
                          <Film className="w-3 h-3" />
                        ) : (
                          <ImageIcon className="w-3 h-3" />
                        )}
                        <span>
                          {target.post.mediaType === 'video'
                            ? t.shareSheet.videoBadge
                            : t.shareSheet.photoBadge}
                        </span>
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-[#B0B3B8] truncate mt-0.5">
                    {payload.caption}
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-50 dark:bg-[#1B1B1F]/70 border border-slate-200/70 dark:border-[#242429]">
                <ResilientImage
                  src={target.item.images?.[0] || target.item.image}
                  alt={target.item.title}
                  variant="thumb"
                  className="w-12 h-12 rounded-xl object-cover shrink-0 bg-slate-200 dark:bg-[#242429]"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/40 text-[#1877F2] dark:text-[#60A5FA] text-[10px] font-bold shrink-0">
                      <ShoppingBag className="w-2.5 h-2.5" />
                      <span>{t.shareSheet.marketBadge}</span>
                    </span>
                    <p className="text-xs font-extrabold text-[#1877F2] dark:text-[#60A5FA] tabular-nums">
                      {formatINR(target.item.price)}
                    </p>
                  </div>
                  <p className="text-xs font-bold text-slate-900 dark:text-[#E4E6EB] truncate mt-0.5">
                    {target.item.title}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-[#B0B3B8] truncate flex items-center gap-1 mt-0.5">
                    <MapPin className="w-3 h-3 shrink-0" />
                    <span className="truncate">
                      {target.item.city} · {target.item.seller}
                    </span>
                  </p>
                </div>
              </div>
            )}

            {/* Top Section — Send to Social India Friends */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-[#B0B3B8]">
                  {t.shareSheet.sendToFriendsHeading}
                </h4>
                {selectedNames.length > 0 && (
                  <span className="text-xs font-bold text-[#1877F2] dark:text-[#60A5FA] tabular-nums">
                    {t.shareSheet.selectedCount(selectedNames.length)}
                  </span>
                )}
              </div>

              <div className="flex items-start gap-3 overflow-x-auto pb-1.5">
                {allRecipients.slice(0, 7).map((friend) => {
                  const isSelected = selectedNames.includes(friend.name);
                  return (
                    <button
                      key={friend.name}
                      type="button"
                      onClick={() => toggleFriendSelection(friend.name)}
                      aria-pressed={isSelected}
                      className="flex flex-col items-center gap-1.5 w-[64px] shrink-0 cursor-pointer group"
                    >
                      <div
                        className={`relative rounded-full p-0.5 transition-all ${
                          isSelected
                            ? 'ring-2 ring-[#1877F2] bg-[#1877F2]/10'
                            : 'group-hover:scale-105'
                        }`}
                      >
                        <UserAvatar
                          name={friend.name}
                          sizeClass="w-12 h-12"
                          textClass="text-base"
                        />
                        {isSelected && (
                          <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-[#1877F2] border-2 border-white dark:border-[#111113] text-white flex items-center justify-center">
                            <Check className="w-3 h-3 stroke-[3]" />
                          </span>
                        )}
                      </div>
                      <span
                        className={`text-[11px] leading-tight text-center line-clamp-2 w-full ${
                          isSelected
                            ? 'font-bold text-[#1877F2] dark:text-[#60A5FA]'
                            : 'font-medium text-slate-700 dark:text-[#E4E6EB]'
                        }`}
                      >
                        {friend.name}
                      </span>
                    </button>
                  );
                })}

                {/* More / All Friends Button */}
                <button
                  type="button"
                  onClick={() => setViewMode('all_friends')}
                  className="flex flex-col items-center gap-1.5 w-[64px] shrink-0 cursor-pointer group"
                >
                  <div className="w-[52px] h-[52px] rounded-full bg-slate-100 dark:bg-[#1B1B1F] group-hover:bg-slate-200 dark:group-hover:bg-[#2A2A30] border border-slate-200/80 dark:border-[#2A2A30] text-slate-700 dark:text-[#E4E6EB] flex items-center justify-center transition-colors">
                    <Users className="w-5 h-5 text-[#1877F2] dark:text-[#60A5FA]" />
                  </div>
                  <span className="text-[11px] font-semibold text-slate-700 dark:text-[#E4E6EB] text-center leading-tight">
                    {t.shareSheet.moreFriends}
                  </span>
                </button>
              </div>

              {selectedNames.length > 0 && (
                <form
                  onSubmit={handleSendToSelected}
                  className="pt-1 flex items-center gap-2 min-w-0"
                >
                  <input
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder={t.shareSheet.optionalMessagePlaceholder}
                    className="flex-1 min-w-0 min-h-[42px] px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-[#1B1B1F] border border-transparent focus:bg-white dark:focus:bg-[#1B1B1F] focus:border-[#1877F2] text-sm text-slate-900 dark:text-[#E4E6EB] placeholder:text-slate-500 dark:placeholder:text-[#B0B3B8] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="min-h-[42px] px-4 py-2 rounded-xl btn-royal-glow text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
                  >
                    <Send className="w-4 h-4 shrink-0" />
                    <span>{t.shareSheet.sendToCountBtn(selectedNames.length)}</span>
                  </button>
                </form>
              )}
            </div>

            {/* Bottom Section — Share via Apps & Copy */}
            <div className="pt-3 border-t border-slate-100 dark:border-[#242429] space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-[#B0B3B8]">
                {t.shareSheet.shareAppsHeading}
              </h4>

              <div className="grid grid-cols-5 gap-2">
                {/* WhatsApp */}
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    void copyTextReliably(payload.formattedText);
                    onShowToast(t.shareSheet.appOpenedToast(t.shareSheet.whatsapp));
                  }}
                  className="flex flex-col items-center gap-1.5 py-1.5 rounded-xl hover:bg-slate-50 dark:hover:bg-[#1B1B1F]/60 transition-colors cursor-pointer"
                >
                  <span className="w-12 h-12 rounded-2xl bg-[#25D366] text-white flex items-center justify-center shadow-xs">
                    <MessageCircle className="w-6 h-6" />
                  </span>
                  <span className="text-[11px] font-semibold text-slate-700 dark:text-[#E4E6EB] text-center leading-tight">
                    {t.shareSheet.whatsapp}
                  </span>
                </a>

                {/* Facebook */}
                <a
                  href={facebookHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    void copyTextReliably(payload.formattedText);
                    onShowToast(t.shareSheet.appOpenedToast(t.shareSheet.facebook));
                  }}
                  className="flex flex-col items-center gap-1.5 py-1.5 rounded-xl hover:bg-slate-50 dark:hover:bg-[#1B1B1F]/60 transition-colors cursor-pointer"
                >
                  <span className="w-12 h-12 rounded-2xl bg-[#1877F2] text-white font-display font-black text-2xl flex items-center justify-center shadow-xs">
                    f
                  </span>
                  <span className="text-[11px] font-semibold text-slate-700 dark:text-[#E4E6EB] text-center leading-tight">
                    {t.shareSheet.facebook}
                  </span>
                </a>

                {/* Instagram */}
                <a
                  href={instagramHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    void copyTextReliably(payload.formattedText);
                    onShowToast(t.shareSheet.instagramCopiedToast);
                  }}
                  className="flex flex-col items-center gap-1.5 py-1.5 rounded-xl hover:bg-slate-50 dark:hover:bg-[#1B1B1F]/60 transition-colors cursor-pointer"
                >
                  <span className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF] text-white flex items-center justify-center shadow-xs">
                    <Instagram className="w-6 h-6" />
                  </span>
                  <span className="text-[11px] font-semibold text-slate-700 dark:text-[#E4E6EB] text-center leading-tight">
                    {t.shareSheet.instagram}
                  </span>
                </a>

                {/* Copy Link */}
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="flex flex-col items-center gap-1.5 py-1.5 rounded-xl hover:bg-slate-50 dark:hover:bg-[#1B1B1F]/60 transition-colors cursor-pointer"
                >
                  <span
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-xs transition-colors ${
                      copiedLink
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-100 dark:bg-[#1B1B1F] text-slate-800 dark:text-[#E4E6EB]'
                    }`}
                  >
                    {copiedLink ? <Check className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-700 dark:text-[#E4E6EB] text-center leading-tight">
                    {copiedLink ? t.shareSheet.copied : t.shareSheet.copyLink}
                  </span>
                </button>

                {/* More Apps (Native Web Share API) */}
                <button
                  type="button"
                  onClick={handleNativeMoreApps}
                  className="flex flex-col items-center gap-1.5 py-1.5 rounded-xl hover:bg-slate-50 dark:hover:bg-[#1B1B1F]/60 transition-colors cursor-pointer"
                >
                  <span className="w-12 h-12 rounded-2xl bg-slate-900 dark:bg-[#2A2A30] text-white flex items-center justify-center shadow-xs">
                    <Share2 className="w-5 h-5" />
                  </span>
                  <span className="text-[11px] font-semibold text-slate-700 dark:text-[#E4E6EB] text-center leading-tight">
                    {t.shareSheet.moreApps}
                  </span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* Full Searchable Multi-Select Friends List */
          <>
            <div className="shrink-0 px-4 py-3 border-b border-slate-100 dark:border-[#242429]">
              <div className="bg-slate-100 dark:bg-[#1B1B1F] rounded-xl px-3 flex items-center gap-2">
                <Search className="w-4 h-4 text-slate-500 dark:text-[#B0B3B8] shrink-0" />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={friendSearch}
                  onChange={(e) => setFriendSearch(e.target.value)}
                  placeholder={t.shareSheet.searchFriendsPlaceholder}
                  aria-label={t.shareSheet.searchFriendsPlaceholder}
                  className="w-full min-h-[40px] bg-transparent text-sm text-slate-900 dark:text-[#E4E6EB] placeholder:text-slate-500 dark:placeholder:text-[#B0B3B8] focus:outline-none"
                />
              </div>
            </div>

            <div
              className="flex-1 min-h-0 overflow-y-auto overscroll-contain divide-y divide-slate-100 dark:divide-[#242429]"
              style={{ WebkitOverflowScrolling: 'touch' }}
            >
              {filteredRecipients.length === 0 ? (
                <p className="py-10 px-4 text-center text-sm text-slate-500 dark:text-[#B0B3B8]">
                  {t.shareSheet.noFriendsFound}
                </p>
              ) : (
                filteredRecipients.map((friend) => {
                  const isChecked = selectedNames.includes(friend.name);
                  return (
                    <button
                      key={friend.name}
                      type="button"
                      role="checkbox"
                      aria-checked={isChecked}
                      onClick={() => toggleFriendSelection(friend.name)}
                      className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-[#1B1B1F]/60 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <UserAvatar
                          name={friend.name}
                          sizeClass="w-10 h-10"
                          textClass="text-sm"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="text-sm font-semibold text-slate-900 dark:text-[#E4E6EB] truncate">
                              {friend.name}
                            </p>
                            {friend.added && (
                              <span className="text-[10px] font-semibold text-[#138808] dark:text-emerald-400 shrink-0">
                                · {t.shareSheet.friendBadge}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500 dark:text-[#B0B3B8] truncate">
                            {friend.city}
                          </p>
                        </div>
                      </div>

                      <span
                        aria-hidden="true"
                        className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center shrink-0 transition-colors ${
                          isChecked
                            ? 'bg-[#1877F2] border-[#1877F2] text-white'
                            : 'border-slate-300 dark:border-[#65676B] bg-white dark:bg-[#111113]'
                        }`}
                      >
                        {isChecked && <Check className="w-4 h-4 stroke-[3]" />}
                      </span>
                    </button>
                  );
                })
              )}
            </div>

            <form
              onSubmit={handleSendToSelected}
              className="shrink-0 border-t border-slate-100 dark:border-[#242429] bg-white dark:bg-[#111113] px-4 py-3 space-y-2.5"
            >
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={t.shareSheet.optionalMessagePlaceholder}
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-[#1B1B1F] border border-transparent focus:bg-white dark:focus:bg-[#1B1B1F] focus:border-[#1877F2] text-sm text-slate-900 dark:text-[#E4E6EB] placeholder:text-slate-500 dark:placeholder:text-[#B0B3B8] focus:outline-none"
              />
              <button
                type="submit"
                disabled={selectedNames.length === 0}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl btn-royal-glow bg-[#1877F2] disabled:bg-slate-200 dark:disabled:bg-[#1B1B1F] disabled:text-slate-400 dark:disabled:text-[#65676B] text-white text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer disabled:cursor-not-allowed"
              >
                <Send className="w-4 h-4 shrink-0" />
                <span>
                  {selectedNames.length > 0
                    ? t.shareSheet.sendToCountBtn(selectedNames.length)
                    : t.shareSheet.sendBtn}
                </span>
              </button>
            </form>
          </>
        )}
      </div>
    </div>,
    document.body
  );
}

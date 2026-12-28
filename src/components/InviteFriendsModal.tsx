import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Contact,
  Copy,
  Gift,
  MessageCircle,
  MessageSquareText,
  Pencil,
  Search,
  Share2,
  Sparkles,
  X,
} from 'lucide-react';
import { Friend } from '../types';
import { UserAvatar } from './UserAvatar';

export const INVITE_APP_URL = 'https://socialindia.app';
export const DEFAULT_INVITE_BODY =
  "Join me on Social India (S India) — India's own social network! Download & connect here:";
export const DEFAULT_INVITE_MESSAGE = `${DEFAULT_INVITE_BODY} ${INVITE_APP_URL}`;

interface ContactAddress {
  name?: string[];
  tel?: string[];
}

interface NavigatorWithContacts extends Navigator {
  contacts?: {
    select: (
      properties: Array<'name' | 'tel' | 'email'>,
      options?: { multiple?: boolean }
    ) => Promise<ContactAddress[]>;
  };
}

interface InviteContactItem {
  id: string;
  name: string;
  subtitle: string;
  phone?: string;
  source: 'phone' | 'suggested';
}

const FALLBACK_INDIAN_CONTACTS: Omit<InviteContactItem, 'source'>[] = [
  { id: 'sug-rohit', name: 'Rohit Sharma', subtitle: 'Patna, Bihar · +91 98350 11204', phone: '+919835011204' },
  { id: 'sug-neha', name: 'NehaKumari Verma', subtitle: 'Gaya, Bihar · +91 94312 44890', phone: '+919431244890' },
  { id: 'sug-aman', name: 'Aman Raj', subtitle: 'Ranchi, Jharkhand · +91 99341 67012', phone: '+919934167012' },
  { id: 'sug-pooja', name: 'Pooja Mishra', subtitle: 'Varanasi, UP · +91 97952 33108', phone: '+919795233108' },
  { id: 'sug-aditya', name: 'Aditya Singh', subtitle: 'Jaipur, Rajasthan · +91 98290 75219', phone: '+919829075219' },
  { id: 'sug-kavita', name: 'Kavita Patel', subtitle: 'Ahmedabad, Gujarat · +91 98981 52430', phone: '+919898152430' },
  { id: 'sug-imran', name: 'Imran Khan', subtitle: 'Lucknow, UP · +91 94150 88214', phone: '+919415088214' },
  { id: 'sug-meera', name: 'Meera Iyer', subtitle: 'Chennai, Tamil Nadu · +91 98401 64920', phone: '+919840164920' },
];

async function copyTextReliably(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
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

function normalizePhoneDigits(phone?: string): string {
  if (!phone) return '';
  return phone.replace(/[^\d]/g, '');
}

function buildSmsHref(message: string, phone?: string): string {
  const cleanedPhone = phone ? phone.replace(/[^\d+]/g, '') : '';
  const encoded = encodeURIComponent(message);
  return cleanedPhone ? `sms:${cleanedPhone}?body=${encoded}` : `sms:?body=${encoded}`;
}

function buildWhatsAppHref(message: string, phone?: string): string {
  const digits = normalizePhoneDigits(phone);
  const encoded = encodeURIComponent(message);
  return digits ? `https://wa.me/${digits}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
}

export interface InviteFriendsModalProps {
  isOpen: boolean;
  currentUserName: string;
  friends?: Friend[];
  onClose: () => void;
  onShowToast?: (message: string) => void;
}

export function InviteFriendsModal({
  isOpen,
  currentUserName,
  friends = [],
  onClose,
  onShowToast,
}: InviteFriendsModalProps) {
  const [inviteMessage, setInviteMessage] = useState(DEFAULT_INVITE_MESSAGE);
  const [isEditingMessage, setIsEditingMessage] = useState(false);
  const [copied, setCopied] = useState(false);
  const [contactSearch, setContactSearch] = useState('');
  const [pickedPhoneContacts, setPickedPhoneContacts] = useState<InviteContactItem[]>([]);
  const [invitedIds, setInvitedIds] = useState<string[]>([]);
  const [contactsNotice, setContactsNotice] = useState<string | null>(null);
  const [isPickingContacts, setIsPickingContacts] = useState(false);

  const contactSearchInputRef = useRef<HTMLInputElement | null>(null);
  const contactsSectionRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setCopied(false);
    setContactsNotice(null);
    setIsEditingMessage(false);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  const allContacts = useMemo<InviteContactItem[]>(() => {
    const currentLower = currentUserName.trim().toLowerCase();
    const seen = new Set<string>();
    const combined: InviteContactItem[] = [];

    const addItem = (item: InviteContactItem) => {
      const nameKey = item.name.trim().toLowerCase();
      if (!nameKey || nameKey === currentLower) return;
      const phoneKey = normalizePhoneDigits(item.phone);
      const dedupeKey = phoneKey ? `tel:${phoneKey}` : `name:${nameKey}`;
      if (seen.has(dedupeKey)) return;
      seen.add(dedupeKey);
      combined.push(item);
    };

    pickedPhoneContacts.forEach(addItem);

    friends.forEach((f) => {
      addItem({
        id: `fr-${f.id}`,
        name: f.name,
        subtitle: f.city ? `${f.city} · Social India` : 'Social India Contact',
        source: 'suggested',
      });
    });

    FALLBACK_INDIAN_CONTACTS.forEach((item) => {
      addItem({
        ...item,
        name: item.name === 'NehaKumari Verma' ? 'Neha Kumari Verma' : item.name,
        source: 'suggested',
      });
    });

    return combined;
  }, [pickedPhoneContacts, friends, currentUserName]);

  const filteredContacts = useMemo(() => {
    const q = contactSearch.trim().toLowerCase();
    if (!q) return allContacts;
    return allContacts.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.subtitle.toLowerCase().includes(q) ||
        (c.phone && c.phone.toLowerCase().includes(q))
    );
  }, [allContacts, contactSearch]);

  if (!isOpen || typeof document === 'undefined') return null;

  const activeMessage = inviteMessage.trim() || DEFAULT_INVITE_MESSAGE;
  const whatsappHref = buildWhatsAppHref(activeMessage);
  const smsHref = buildSmsHref(activeMessage);

  const triggerHaptic = (ms = 15) => {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(ms);
      }
    } catch {
      // Ignore vibration errors on unsupported browsers
    }
  };

  const handleCopyLink = async () => {
    const ok = await copyTextReliably(activeMessage);
    triggerHaptic(15);
    if (ok) {
      setCopied(true);
      onShowToast?.('Invite link copied!');
      window.setTimeout(() => setCopied(false), 2200);
    } else {
      onShowToast?.('Could not copy automatically. Long press to copy.');
    }
  };

  const handleMoreAppsShare = async () => {
    triggerHaptic(12);
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'Social India',
          text: activeMessage,
          url: INVITE_APP_URL,
        });
        onShowToast?.('Invite shared!');
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
      }
    }

    const ok = await copyTextReliably(activeMessage);
    if (ok) {
      setCopied(true);
      onShowToast?.('Invite link copied! Paste in any app to share.');
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  const handlePickPhoneContacts = async () => {
    triggerHaptic(12);
    const nav = typeof navigator !== 'undefined' ? (navigator as NavigatorWithContacts) : null;

    if (nav?.contacts && typeof nav.contacts.select === 'function') {
      setIsPickingContacts(true);
      setContactsNotice(null);
      try {
        const selected = await nav.contacts.select(['name', 'tel'], { multiple: true });
        if (Array.isArray(selected) && selected.length > 0) {
          const parsed: InviteContactItem[] = selected
            .map((entry, idx) => {
              const rawName = entry.name?.[0]?.trim() || 'Phone Contact';
              const rawTel = entry.tel?.[0]?.trim() || '';
              return {
                id: `phone-${normalizePhoneDigits(rawTel) || idx}-${rawName.toLowerCase()}`,
                name: rawName,
                subtitle: rawTel ? `Phone Contact · ${rawTel}` : 'Phone Contact',
                phone: rawTel || undefined,
                source: 'phone' as const,
              };
            })
            .filter((item) => Boolean(item.name));

          if (parsed.length > 0) {
            setPickedPhoneContacts((prev) => {
              const map = new Map<string, InviteContactItem>();
              [...parsed, ...prev].forEach((c) => {
                map.set(c.id, c);
              });
              return Array.from(map.values());
            });
            setContactsNotice(
              `${parsed.length} contact${parsed.length > 1 ? 's' : ''} loaded from your phone. Tap Invite or WhatsApp to send!`
            );
            onShowToast?.(`${parsed.length} phone contact${parsed.length > 1 ? 's' : ''} added!`);
          }
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          setIsPickingContacts(false);
          return;
        }
        setContactsNotice(
          'Contacts permission was not granted. You can still search & invite friends below.'
        );
      } finally {
        setIsPickingContacts(false);
      }
    } else {
      setContactsNotice(
        'Search & invite contacts below via SMS or WhatsApp (native picker opens on supported mobile browsers).'
      );
    }

    contactsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    window.setTimeout(() => {
      contactSearchInputRef.current?.focus();
    }, 120);
  };

  const markContactInvited = (contact: InviteContactItem, channel: 'SMS' | 'WhatsApp') => {
    triggerHaptic(12);
    setInvitedIds((prev) => (prev.includes(contact.id) ? prev : [...prev, contact.id]));
    onShowToast?.(`Opening ${channel} invite for ${contact.name}...`);
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="inviteFriendsModalTitle"
      style={{ zIndex: 10005 }}
      className="fixed inset-0 z-[10005] flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div
        onClick={onClose}
        aria-hidden="true"
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-[2px]"
      />

      <div
        onClick={(e) => e.stopPropagation()}
        style={{ zIndex: 10 }}
        className="relative z-10 w-full max-w-lg bg-white dark:bg-[#111113] rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-[#242429] shadow-2xl flex flex-col max-h-[90dvh] sm:max-h-[86vh] overflow-hidden"
      >
        {/* Header */}
        <div className="shrink-0 px-4 pt-3 pb-3 border-b border-slate-100 dark:border-[#242429]">
          <div className="w-10 h-1 bg-slate-300 dark:bg-[#2A2A30] rounded-full mx-auto mb-2.5 sm:hidden" />
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-zinc-100 text-zinc-700 border border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700 flex items-center justify-center shrink-0">
                <Gift className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <h3
                  id="inviteFriendsModalTitle"
                  className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-[#E4E6EB] truncate"
                >
                  Invite Friends
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-[#B0B3B8] truncate">
                  Bring your friends to Social India (S India)
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="min-h-[40px] min-w-[40px] rounded-xl text-slate-500 dark:text-[#B0B3B8] hover:bg-slate-100 dark:hover:bg-[#1B1B1F] flex items-center justify-center cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div
          className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 py-4 space-y-4"
          style={{ WebkitOverflowScrolling: 'touch' }}
        >
          {/* Invite Message Preview Card */}
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#1B1B1F] border border-slate-200/80 dark:border-[#242429] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-[#B0B3B8]">
                <Sparkles className="w-3.5 h-3.5 text-theme-accent" />
                <span>Invite Message & Link</span>
              </span>
              <button
                type="button"
                onClick={() => setIsEditingMessage((prev) => !prev)}
                className="px-2.5 py-1 rounded-lg bg-zinc-100 text-zinc-700 border border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer hover:opacity-90"
              >
                <Pencil className="w-3 h-3" />
                <span>{isEditingMessage ? 'Done' : 'Edit'}</span>
              </button>
            </div>

            {isEditingMessage ? (
              <textarea
                rows={3}
                value={inviteMessage}
                onChange={(e) => setInviteMessage(e.target.value)}
                aria-label="Invite message"
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#111113] border border-slate-200 dark:border-[#2A2A30] text-xs sm:text-sm text-slate-900 dark:text-[#E4E6EB] focus:outline-none focus:ring-2 focus:ring-[#1877F2]/30 resize-none"
              />
            ) : (
              <p className="text-xs sm:text-sm text-slate-800 dark:text-[#E4E6EB] leading-relaxed break-words select-all">
                {activeMessage}
              </p>
            )}
          </div>

          {/* 5 Quick Share Options */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-[#B0B3B8]">
              Share Instantly
            </h4>

            <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
              {/* 1. WhatsApp */}
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  triggerHaptic(12);
                  onShowToast?.('Opening WhatsApp...');
                }}
                className="flex flex-col items-center gap-1.5 py-1.5 px-1 rounded-xl hover:bg-slate-50 dark:hover:bg-[#1B1B1F]/70 transition-colors cursor-pointer"
              >
                <span className="w-12 h-12 rounded-2xl bg-[#25D366] text-white flex items-center justify-center shadow-xs">
                  <MessageCircle className="w-6 h-6" />
                </span>
                <span className="text-[11px] font-semibold text-slate-700 dark:text-[#E4E6EB] text-center leading-tight">
                  WhatsApp
                </span>
              </a>

              {/* 2. SMS / Messages */}
              <a
                href={smsHref}
                onClick={() => {
                  triggerHaptic(12);
                  onShowToast?.('Opening SMS Messages...');
                }}
                className="flex flex-col items-center gap-1.5 py-1.5 px-1 rounded-xl hover:bg-slate-50 dark:hover:bg-[#1B1B1F]/70 transition-colors cursor-pointer"
              >
                <span className="w-12 h-12 rounded-2xl bg-[#0EA5E9] text-white flex items-center justify-center shadow-xs">
                  <MessageSquareText className="w-5 h-5" />
                </span>
                <span className="text-[11px] font-semibold text-slate-700 dark:text-[#E4E6EB] text-center leading-tight">
                  SMS
                </span>
              </a>

              {/* 3. Phone Contacts (Native Picker + Fallback) */}
              <button
                type="button"
                onClick={handlePickPhoneContacts}
                disabled={isPickingContacts}
                className="flex flex-col items-center gap-1.5 py-1.5 px-1 rounded-xl hover:bg-slate-50 dark:hover:bg-[#1B1B1F]/70 transition-colors cursor-pointer disabled:opacity-60"
              >
                <span className="w-12 h-12 rounded-2xl bg-[#6366F1] text-white flex items-center justify-center shadow-xs">
                  <Contact className="w-5 h-5" />
                </span>
                <span className="text-[11px] font-semibold text-slate-700 dark:text-[#E4E6EB] text-center leading-tight">
                  Contacts
                </span>
              </button>

              {/* 4. Copy Link */}
              <button
                type="button"
                onClick={handleCopyLink}
                className="flex flex-col items-center gap-1.5 py-1.5 px-1 rounded-xl hover:bg-slate-50 dark:hover:bg-[#1B1B1F]/70 transition-colors cursor-pointer"
              >
                <span
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-xs transition-colors ${
                    copied
                      ? 'bg-emerald-600 text-white'
                      : 'bg-zinc-100 text-zinc-700 border border-zinc-200 dark:bg-zinc-800 dark:text-zinc-200 dark:border-zinc-700'
                  }`}
                >
                  {copied ? <Check className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
                </span>
                <span
                  className={`text-[11px] font-semibold text-center leading-tight ${
                    copied
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-slate-700 dark:text-[#E4E6EB]'
                  }`}
                >
                  {copied ? 'Copied ✓' : 'Copy Link'}
                </span>
              </button>

              {/* 5. More Apps (Web Share API) */}
              <button
                type="button"
                onClick={handleMoreAppsShare}
                className="flex flex-col items-center gap-1.5 py-1.5 px-1 rounded-xl hover:bg-slate-50 dark:hover:bg-[#1B1B1F]/70 transition-colors cursor-pointer"
              >
                <span className="w-12 h-12 rounded-2xl bg-slate-900 dark:bg-[#2A2A30] text-white flex items-center justify-center shadow-xs">
                  <Share2 className="w-5 h-5" />
                </span>
                <span className="text-[11px] font-semibold text-slate-700 dark:text-[#E4E6EB] text-center leading-tight">
                  More Apps
                </span>
              </button>
            </div>
          </div>

          {/* Searchable Phone & Friend Contacts Invite List */}
          <div
            ref={contactsSectionRef}
            className="pt-3 border-t border-slate-100 dark:border-[#242429] space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-[#B0B3B8]">
                Invite from Contacts
              </h4>
              <button
                type="button"
                onClick={handlePickPhoneContacts}
                disabled={isPickingContacts}
                className="px-2.5 py-1 rounded-lg bg-zinc-100 text-zinc-700 border border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer hover:opacity-90"
              >
                <Contact className="w-3 h-3" />
                <span>{isPickingContacts ? 'Opening...' : 'Pick Phone Contacts'}</span>
              </button>
            </div>

            {contactsNotice && (
              <div className="px-3 py-2 rounded-xl bg-zinc-100 text-zinc-700 border border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700 text-xs leading-snug">
                {contactsNotice}
              </div>
            )}

            {/* Search Contacts Input */}
            <div className="bg-slate-100 dark:bg-[#1B1B1F] rounded-xl px-3 flex items-center gap-2 border border-transparent focus-within:border-slate-300 dark:focus-within:border-[#2A2A30]">
              <Search className="w-4 h-4 text-slate-500 dark:text-[#B0B3B8] shrink-0" />
              <input
                ref={contactSearchInputRef}
                type="search"
                value={contactSearch}
                onChange={(e) => setContactSearch(e.target.value)}
                placeholder="Search contacts by name, city or number..."
                aria-label="Search contacts"
                className="w-full min-h-[40px] bg-transparent text-xs sm:text-sm text-slate-900 dark:text-[#E4E6EB] placeholder:text-slate-500 dark:placeholder:text-[#B0B3B8] focus:outline-none"
              />
              {contactSearch && (
                <button
                  type="button"
                  onClick={() => setContactSearch('')}
                  aria-label="Clear search"
                  className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Contacts List */}
            <div className="rounded-2xl border border-slate-200/80 dark:border-[#242429] divide-y divide-slate-100 dark:divide-[#242429] overflow-hidden">
              {filteredContacts.length === 0 ? (
                <p className="py-6 px-4 text-center text-xs text-slate-500 dark:text-[#B0B3B8]">
                  No contacts match &ldquo;{contactSearch}&rdquo;.
                </p>
              ) : (
                filteredContacts.map((contact) => {
                  const isInvited = invitedIds.includes(contact.id);
                  const contactSmsHref = buildSmsHref(activeMessage, contact.phone);
                  const contactWaHref = buildWhatsAppHref(activeMessage, contact.phone);

                  return (
                    <div
                      key={contact.id}
                      className="px-3 py-2.5 flex items-center justify-between gap-2.5 bg-white dark:bg-[#111113] hover:bg-slate-50 dark:hover:bg-[#1B1B1F]/60 transition-colors"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <UserAvatar
                          name={contact.name}
                          sizeClass="w-9 h-9"
                          textClass="text-xs"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-[#E4E6EB] truncate">
                              {contact.name}
                            </p>
                            {contact.source === 'phone' && (
                              <span className="px-1.5 py-0.5 rounded bg-zinc-100 text-zinc-700 border border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700 text-[10px] font-semibold shrink-0">
                                Phone
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-[#B0B3B8] truncate">
                            {contact.subtitle}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <a
                          href={contactWaHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => markContactInvited(contact, 'WhatsApp')}
                          title={`Invite ${contact.name} on WhatsApp`}
                          aria-label={`Invite ${contact.name} on WhatsApp`}
                          className="min-h-[34px] min-w-[34px] rounded-xl bg-[#25D366]/12 text-[#128C7E] dark:text-[#25D366] border border-[#25D366]/25 hover:bg-[#25D366]/20 flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <MessageCircle className="w-4 h-4" />
                        </a>

                        <a
                          href={contactSmsHref}
                          onClick={() => markContactInvited(contact, 'SMS')}
                          className={`min-h-[34px] px-3 py-1 rounded-xl text-xs font-semibold inline-flex items-center gap-1 transition-all cursor-pointer whitespace-nowrap ${
                            isInvited
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60'
                              : 'btn-royal-glow'
                          }`}
                        >
                          {isInvited ? (
                            <>
                              <Check className="w-3.5 h-3.5 shrink-0" />
                              <span>Invited ✓</span>
                            </>
                          ) : (
                            <span>Invite</span>
                          )}
                        </a>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

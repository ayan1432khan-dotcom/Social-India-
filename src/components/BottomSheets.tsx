import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  BadgeCheck,
  BarChart3,
  Bookmark,
  BookOpen,
  Camera,
  Check,
  ChevronRight,
  Film,
  Globe,
  ImagePlus,
  LogOut,
  Moon,
  PenSquare,
  Radio,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { LANGUAGE_OPTIONS } from '../data/initialData';
import { useLanguage } from '../i18n/LanguageContext';
import { AppLanguage, QuickAccountProfile, User } from '../types';
import { BrandLogo } from './BrandLogo';
import { UserAvatar } from './UserAvatar';

interface CreateSheetProps {
  isOpen: boolean;
  onClose: () => void;
  onCreatePost: () => void;
  onOpenCamera: () => void;
  onUploadCropPhoto: () => void;
  onAddStory: () => void;
  onCreateReel: () => void;
  onGoLive: () => void;
}

export function CreateMenuSheet({
  isOpen,
  onClose,
  onCreatePost,
  onOpenCamera,
  onUploadCropPhoto,
  onAddStory,
  onCreateReel,
  onGoLive,
}: CreateSheetProps) {
  const { t } = useLanguage();

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleEsc);
    };
  }, [isOpen, onClose]);

  if (!isOpen || typeof document === 'undefined') return null;

  const actions = [
    {
      label: t.createMenu.createPostTitle,
      sub: t.createMenu.createPostSub,
      icon: PenSquare,
      iconColor: 'text-[#1877F2]',
      iconBg: 'bg-[#1877F2]/10 dark:bg-[#1877F2]/20',
      onClick: onCreatePost,
    },
    {
      label: t.createMenu.openCameraTitle,
      sub: t.createMenu.openCameraSub,
      icon: Camera,
      iconColor: 'text-[#138808] dark:text-emerald-400',
      iconBg: 'bg-[#138808]/10 dark:bg-emerald-500/20',
      onClick: onOpenCamera,
    },
    {
      label: t.createMenu.uploadStudioTitle,
      sub: t.createMenu.uploadStudioSub,
      icon: ImagePlus,
      iconColor: 'text-[#FF9933]',
      iconBg: 'bg-[#FF9933]/15 dark:bg-[#FF9933]/20',
      onClick: onUploadCropPhoto,
    },
    {
      label: t.createMenu.addStoryTitle,
      sub: t.createMenu.addStorySub,
      icon: BookOpen,
      iconColor: 'text-[#0EA5E9]',
      iconBg: 'bg-sky-500/10 dark:bg-sky-500/20',
      onClick: onAddStory,
    },
    {
      label: t.createMenu.createReelTitle,
      sub: t.createMenu.createReelSub,
      icon: Film,
      iconColor: 'text-[#8B5CF6]',
      iconBg: 'bg-violet-500/10 dark:bg-violet-500/20',
      onClick: onCreateReel,
    },
    {
      label: t.createMenu.goLiveTitle,
      sub: t.createMenu.goLiveSub,
      icon: Radio,
      iconColor: 'text-[#E41E3F]',
      iconBg: 'bg-red-500/10 dark:bg-red-500/20',
      onClick: onGoLive,
    },
  ];

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.createMenu.dialogLabel}
      style={{
        position: 'fixed',
        inset: 0,
        width: '100%',
        height: '100dvh',
        overflowY: 'auto',
        zIndex: 9999,
      }}
      className="bg-[#F0F2F5] dark:bg-[#000000] text-slate-900 dark:text-[#E4E6EB]"
    >
      {/* Clear Sticky Top Header */}
      <div className="sticky top-0 z-10 bg-white dark:bg-[#111113] border-b border-slate-200 dark:border-[#242429] px-4 py-3">
        <div className="max-w-xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <BrandLogo size="sm" showText={false} />
            <h2 className="font-display text-lg font-extrabold text-slate-900 dark:text-[#E4E6EB] truncate">
              {t.createMenu.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="min-h-[40px] px-3.5 py-1.5 rounded-full bg-[#F0F2F5] dark:bg-[#1B1B1F] hover:bg-slate-200 dark:hover:bg-[#2A2A30] text-slate-800 dark:text-[#E4E6EB] text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <X className="w-4 h-4" />
            <span>{t.common.close}</span>
          </button>
        </div>
      </div>

      {/* Scrollable Full-Screen Options */}
      <div className="max-w-xl mx-auto px-4 py-5 pb-12 space-y-3">
        <p className="text-xs font-semibold text-slate-500 dark:text-[#B0B3B8] px-1">
          {t.createMenu.subtitle}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {actions.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  item.onClick();
                  onClose();
                }}
                className="w-full min-h-[76px] p-4 bg-white dark:bg-[#111113] hover:bg-slate-50 dark:hover:bg-[#1B1B1F] border border-slate-200/80 dark:border-[#242429] rounded-2xl flex items-center gap-3.5 text-left shadow-xs transition-colors cursor-pointer"
              >
                <div
                  className={`w-12 h-12 rounded-2xl ${item.iconBg} flex items-center justify-center shrink-0`}
                >
                  <Icon className={`w-6 h-6 ${item.iconColor}`} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm sm:text-[15px] font-bold text-slate-900 dark:text-[#E4E6EB]">
                    {item.label}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-[#B0B3B8] mt-0.5 leading-snug">
                    {item.sub}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>,
    document.body
  );
}

interface AppMenuSheetProps {
  isOpen: boolean;
  user: User;
  isDark: boolean;
  savedCount: number;
  myPostsCount: number;
  totalViews: number;
  groupsCount: number;
  marketCount: number;
  knownAccounts?: QuickAccountProfile[];
  pendingRequestsByAccount?: Record<string, number>;
  onSwitchAccount?: (account: QuickAccountProfile) => void;
  onClose: () => void;
  onToggleDark: () => void;
  onOpenProfile: () => void;
  onOpenDashboard: () => void;
  onOpenSaved: () => void;
  onOpenGroups: () => void;
  onOpenMarket: () => void;
  onOpenSettings: () => void;
  onLogout: () => void;
}

export function AppMenuSheet({
  isOpen,
  user,
  isDark,
  savedCount,
  myPostsCount,
  totalViews,
  groupsCount,
  marketCount,
  knownAccounts = [],
  pendingRequestsByAccount = {},
  onSwitchAccount,
  onClose,
  onToggleDark,
  onOpenProfile,
  onOpenDashboard,
  onOpenSaved,
  onOpenGroups,
  onOpenMarket,
  onOpenSettings,
  onLogout,
}: AppMenuSheetProps) {
  const { language, setLanguage, t } = useLanguage();

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleEsc);
    };
  }, [isOpen, onClose]);

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.appMenu.dialogLabel}
      style={{
        position: 'fixed',
        inset: 0,
        width: '100%',
        height: '100dvh',
        overflowY: 'auto',
        zIndex: 9999,
      }}
      className="bg-[#F0F2F5] dark:bg-[#000000] text-slate-900 dark:text-[#E4E6EB]"
    >
      {/* Clear Sticky Top Header */}
      <div className="sticky top-0 z-10 bg-white dark:bg-[#111113] border-b border-slate-200 dark:border-[#242429] px-4 py-3">
        <div className="max-w-xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <BrandLogo size="sm" showText={false} />
            <h2 className="font-display text-lg font-extrabold text-slate-900 dark:text-[#E4E6EB] truncate">
              {t.appMenu.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="min-h-[40px] px-3.5 py-1.5 rounded-full bg-[#F0F2F5] dark:bg-[#1B1B1F] hover:bg-slate-200 dark:hover:bg-[#2A2A30] text-slate-800 dark:text-[#E4E6EB] text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <X className="w-4 h-4" />
            <span>{t.common.close}</span>
          </button>
        </div>
      </div>

      {/* Scrollable Full-Screen Menu Content */}
      <div className="max-w-xl mx-auto px-4 py-4 pb-12 space-y-4">
        {/* 1. User Profile Card */}
        <button
          type="button"
          onClick={() => {
            onOpenProfile();
            onClose();
          }}
          className="w-full p-4 bg-white dark:bg-[#111113] hover:bg-slate-50 dark:hover:bg-[#1B1B1F]/80 border border-slate-200/80 dark:border-[#242429] rounded-2xl flex items-center justify-between gap-3 text-left shadow-xs transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <UserAvatar
              name={user.name}
              avatarUrl={user.avatarUrl}
              sizeClass="w-12 h-12"
              textClass="text-lg"
            />
            <div className="min-w-0">
              <p className="font-display text-base font-bold text-slate-900 dark:text-[#E4E6EB] flex items-center gap-1.5 truncate">
                <span className="truncate">{user.name}</span>
                {user.verified && (
                  <BadgeCheck className="w-4 h-4 text-[#1877F2] fill-[#1877F2] stroke-white shrink-0" />
                )}
              </p>
              <p className="text-xs text-slate-500 dark:text-[#B0B3B8] truncate">
                {t.appMenu.seeProfile} ·{' '}
                {user.isProfileLocked
                  ? t.profile.lockProfile.lockedStatusTag
                  : user.isAdmin
                  ? t.common.founderAdmin
                  : user.contact}
              </p>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-slate-400 shrink-0" />
        </button>

        {/* 2. Shortcuts Grid (Dashboard, Saved Posts, Groups, Marketplace) */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => {
              onOpenDashboard();
              onClose();
            }}
            className="p-4 bg-white dark:bg-[#111113] hover:bg-slate-50 dark:hover:bg-[#1B1B1F] border border-slate-200/80 dark:border-[#242429] rounded-2xl text-left shadow-xs transition-colors cursor-pointer"
          >
            <BarChart3 className="w-6 h-6 text-[#1877F2] mb-2" />
            <p className="text-sm font-bold text-slate-900 dark:text-[#E4E6EB]">
              {t.appMenu.dashboardTitle}
            </p>
            <p className="text-xs text-slate-500 dark:text-[#B0B3B8] mt-0.5 tabular-nums">
              {t.appMenu.dashboardMeta(myPostsCount, totalViews.toLocaleString('en-IN'))}
            </p>
          </button>

          <button
            type="button"
            onClick={() => {
              onOpenSaved();
              onClose();
            }}
            className="p-4 bg-white dark:bg-[#111113] hover:bg-slate-50 dark:hover:bg-[#1B1B1F] border border-slate-200/80 dark:border-[#242429] rounded-2xl text-left shadow-xs transition-colors cursor-pointer"
          >
            <Bookmark className="w-6 h-6 text-[#FF9933] mb-2" />
            <p className="text-sm font-bold text-slate-900 dark:text-[#E4E6EB]">
              {t.appMenu.savedTitle}
            </p>
            <p className="text-xs text-slate-500 dark:text-[#B0B3B8] mt-0.5 tabular-nums">
              {t.appMenu.savedMeta(savedCount)}
            </p>
          </button>

          <button
            type="button"
            onClick={() => {
              onOpenGroups();
              onClose();
            }}
            className="p-4 bg-white dark:bg-[#111113] hover:bg-slate-50 dark:hover:bg-[#1B1B1F] border border-slate-200/80 dark:border-[#242429] rounded-2xl text-left shadow-xs transition-colors cursor-pointer"
          >
            <Users className="w-6 h-6 text-[#0EA5E9] mb-2" />
            <p className="text-sm font-bold text-slate-900 dark:text-[#E4E6EB]">
              {t.appMenu.groupsTitle}
            </p>
            <p className="text-xs text-slate-500 dark:text-[#B0B3B8] mt-0.5 tabular-nums">
              {t.appMenu.groupsMeta(groupsCount)}
            </p>
          </button>

          <button
            type="button"
            onClick={() => {
              onOpenMarket();
              onClose();
            }}
            className="p-4 bg-white dark:bg-[#111113] hover:bg-slate-50 dark:hover:bg-[#1B1B1F] border border-slate-200/80 dark:border-[#242429] rounded-2xl text-left shadow-xs transition-colors cursor-pointer"
          >
            <ShoppingBag className="w-6 h-6 text-[#138808] dark:text-emerald-400 mb-2" />
            <p className="text-sm font-bold text-slate-900 dark:text-[#E4E6EB]">
              {t.appMenu.marketTitle}
            </p>
            <p className="text-xs text-slate-500 dark:text-[#B0B3B8] mt-0.5 tabular-nums">
              {t.appMenu.marketMeta(marketCount)}
            </p>
          </button>
        </div>

        {/* 2.5 Switch Account Section (For multi-user friend requests & messaging) */}
        {onSwitchAccount && knownAccounts.length > 0 && (
          <div className="bg-white dark:bg-[#111113] border border-slate-200/80 dark:border-[#242429] rounded-2xl p-3.5 space-y-2.5 shadow-xs">
            <div className="flex items-center justify-between gap-2 px-0.5">
              <div className="flex items-center gap-2">
                <RefreshCw className="w-4 h-4 text-[#1877F2]" />
                <p className="text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-[#B0B3B8]">
                  {language === 'hi' ? 'अकाउंट बदलें' : 'Switch Account'}
                </p>
              </div>
              <span className="text-[11px] text-slate-400 dark:text-[#8E9297]">
                {language === 'hi' ? '1-टैप स्विच' : '1-tap switch'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {knownAccounts.map((acc) => {
                const isCurrent =
                  acc.name.trim().toLowerCase() === user.name.trim().toLowerCase();
                const pendingCount =
                  pendingRequestsByAccount[acc.name.trim().toLowerCase()] ?? 0;
                return (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => {
                      if (!isCurrent) {
                        onSwitchAccount(acc);
                      }
                      onClose();
                    }}
                    className={`px-3 py-2.5 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                      isCurrent
                        ? 'bg-[#1877F2]/8 dark:bg-[#1877F2]/15 border-[#1877F2]/40'
                        : 'bg-slate-50 dark:bg-[#1B1B1F] hover:bg-slate-100 dark:hover:bg-[#242429] border-zinc-200/80 dark:border-[#2A2A30]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <UserAvatar
                        name={acc.name}
                        avatarUrl={acc.avatarUrl}
                        sizeClass="w-8 h-8"
                        textClass="text-xs"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 dark:text-[#E4E6EB] truncate">
                          {acc.name}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-[#B0B3B8] truncate">
                          {acc.city}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {pendingCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full bg-[#E41E3F] text-white text-[10px] font-bold tabular-nums">
                          {pendingCount}
                        </span>
                      )}
                      {isCurrent && (
                        <span className="w-5 h-5 rounded-full bg-[#1877F2] text-white flex items-center justify-center">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 3. Language, Dark Mode, Privacy & Settings, Log Out */}
        <div className="bg-white dark:bg-[#111113] border border-slate-200/80 dark:border-[#242429] rounded-2xl divide-y divide-slate-100 dark:divide-[#242429] overflow-hidden shadow-xs">
          {/* Language Switcher (22+ Languages) */}
          <div className="px-4 py-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-full bg-slate-100 dark:bg-[#1B1B1F] flex items-center justify-center shrink-0">
                <Globe className="w-4 h-4 text-theme-accent" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900 dark:text-[#E4E6EB]">
                  {t.appMenu.languageTitle}
                </p>
                <p className="text-xs text-slate-500 dark:text-[#B0B3B8] truncate">
                  {t.profile.languagesCountLabel(LANGUAGE_OPTIONS.length)}
                </p>
              </div>
            </div>

            <select
              aria-label={t.appMenu.languageTitle}
              value={language}
              onChange={(e) => setLanguage(e.target.value as AppLanguage)}
              className="min-h-[38px] max-w-[165px] px-3 py-1.5 rounded-xl bg-[#F0F2F5] dark:bg-[#1B1B1F] border border-slate-200 dark:border-[#242429] text-xs font-bold text-slate-800 dark:text-[#E4E6EB] focus:outline-none focus:ring-2 focus:ring-[#1877F2]/30 cursor-pointer shrink-0"
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.nativeName} ({opt.englishName})
                </option>
              ))}
            </select>
          </div>

          {/* Dark Mode Toggle */}
          <button
            type="button"
            onClick={onToggleDark}
            className="w-full min-h-[60px] px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-[#1B1B1F] transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-slate-100 dark:bg-[#1B1B1F] flex items-center justify-center shrink-0">
                {isDark ? (
                  <Sun className="w-4 h-4 text-amber-400" />
                ) : (
                  <Moon className="w-4 h-4 text-[#1877F2]" />
                )}
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-[#E4E6EB]">
                  {t.appMenu.darkModeTitle}
                </p>
                <p className="text-xs text-slate-500 dark:text-[#B0B3B8]">
                  {isDark ? t.appMenu.darkModeOn : t.appMenu.darkModeOff}
                </p>
              </div>
            </div>
            <span
              className={`px-3 py-1 rounded-full text-xs font-bold ${
                isDark
                  ? 'btn-royal-glow'
                  : 'border border-transparent bg-slate-100 dark:bg-[#1B1B1F] text-slate-700 dark:text-[#E4E6EB]'
              }`}
            >
              {isDark ? t.appMenu.on : t.appMenu.off}
            </span>
          </button>

          {/* Privacy & Settings */}
          <button
            type="button"
            onClick={() => {
              onOpenSettings();
              onClose();
            }}
            className="w-full min-h-[60px] px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-[#1B1B1F] transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-slate-100 dark:bg-[#1B1B1F] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4 text-[#138808] dark:text-emerald-400" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-[#E4E6EB]">
                  {t.appMenu.privacySettingsTitle}
                </p>
                <p className="text-xs text-slate-500 dark:text-[#B0B3B8]">
                  {t.appMenu.privacySettingsSub}
                </p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-slate-400 shrink-0" />
          </button>

          {/* Log Out */}
          <button
            type="button"
            onClick={() => {
              onClose();
              onLogout();
            }}
            className="w-full min-h-[60px] px-4 py-3.5 flex items-center gap-3 text-left hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer"
          >
            <div className="w-9 h-9 rounded-full bg-red-50 dark:bg-red-950/50 flex items-center justify-center shrink-0">
              <LogOut className="w-4 h-4 text-red-600 dark:text-red-400" />
            </div>
            <span className="text-sm font-bold text-red-600 dark:text-red-400">
              {t.appMenu.logout}
            </span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

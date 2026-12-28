import { ChangeEvent, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  AtSign,
  BadgeCheck,
  Bell,
  BellOff,
  Bookmark,
  Camera,
  Check,
  CheckCheck,
  ChevronDown,
  Eye,
  Film,
  Gift,
  Headphones,
  ImagePlus,
  Info,
  Languages,
  Lock,
  MapPin,
  Minus,
  Moon,
  Music,
  Palette,
  Pencil,
  Plus,
  PlusCircle,
  RotateCcw,
  Search,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Sun,
  Unlock,
  UserCheck,
  Users,
  Vibrate,
  Volume1,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  COVER_IMAGE_URL,
  LANGUAGE_OPTIONS,
  deriveUsername,
} from '../data/initialData';
import {
  FROZEN_PROFILE_LAYOUT,
  FROZEN_PROFILE_UI_LABELS,
} from '../data/profileConstants';
import { THEME_COLORS, getThemeColorPreset } from '../data/themeColors';
import {
  IMAGE_ACCEPT,
  MAX_IMAGE_BYTES,
  MAX_VIDEO_BYTES,
  VIDEO_ACCEPT,
  isSupportedImageFile,
  isSupportedVideoFile,
} from '../utils/cameraStream';
import { persistMediaAsset } from '../utils/mediaPersistence';
import { MediaUploadError } from '../utils/mediaUpload';
import {
  getTonePreset,
  playVolumeSampleBeep,
  setMasterVolume,
  triggerNotificationFeedback,
} from '../utils/soundEngine';
import { useLanguage } from '../i18n/LanguageContext';
import {
  ActiveSession,
  AdminControlConfig,
  Friend,
  FriendRequestItem,
  MediaAttachment,
  MediaVisualEdits,
  NotificationItem,
  NotificationMode,
  NotificationPreferences,
  Post,
  ProEditorMediaSlot,
  ReactionType,
  SupportTicket,
  ThemeColorId,
  ToneId,
  User,
} from '../types';
import {
  DEFAULT_ADMIN_CONFIG,
  isOwnerAccount,
} from '../utils/supportAndAdminStore';
import { AdminControlPanelModal } from './AdminControlPanelModal';
import {
  DirectMediaPostPreviewModal,
  DirectProfileMediaDraft,
} from './DirectMediaPostPreviewModal';
import { HelpSupportChatModal } from './HelpSupportChatModal';
import { InviteFriendsModal } from './InviteFriendsModal';
import { LocationMapPicker } from './LocationMapPicker';
import { NotificationsView } from './NotificationsView';
import {
  PersonalDetailsInlineSection,
  PersonalDetailsModal,
} from './PersonalDetailsModal';
import { PhotoLightboxModal } from './PhotoLightboxModal';
import { PostCard } from './PostCard';
import { PrivacySecuritySection } from './PrivacySecurityCard';
import { ProfileAboutCard } from './ProfileAboutCard';
import { ResilientImage } from './ResilientImage';
import { TonePickerModal } from './TonePickerModal';
import { UserAvatar } from './UserAvatar';

export type ProfileSubTab = 'posts' | 'saved' | 'settings' | 'alerts';

export interface ProfileViewProps {
  user: User;
  viewedProfileUser?: User;
  sessions: ActiveSession[];
  myPosts: Post[];
  savedPosts: Post[];
  myReelsCount: number;
  totalViews: number;
  friendCount: number;
  joinedGroupCount: number;
  notifications: NotificationItem[];
  isDark: boolean;
  themeColor: ThemeColorId;
  notifPrefs: NotificationPreferences;
  initialSubTab?: ProfileSubTab;
  onToggleDark: () => void;
  onChangeThemeColor: (id: ThemeColorId) => void;
  onUpdateNotifPrefs: (
    updater:
      | NotificationPreferences
      | ((prev: NotificationPreferences) => NotificationPreferences)
  ) => void;
  onUpdateAvatar: (dataUrl: string, profileOwnerId?: string) => void;
  onUpdateCover: (dataUrl: string, profileOwnerId?: string) => void;
  onUpdatePersonalDetails: (
    patch: Partial<User>,
    previousName: string,
    profileOwnerId?: string
  ) => void;
  onUpdateUserSettings: (patch: Partial<User>, profileOwnerId?: string) => void;
  onProfilePostUpload?: (
    caption: string,
    mediaUrl: string | null,
    mediaType: 'image' | 'video',
    mediaMeta?: {
      localMediaId?: string;
      posterUrl?: string;
      mediaEdits?: MediaVisualEdits;
    },
    profileOwnerId?: string
  ) => void;
  onAddStory?: (
    caption: string,
    image: string,
    mediaType?: 'image' | 'video',
    mediaEdits?: MediaVisualEdits,
    mediaMeta?: { localMediaId?: string; posterUrl?: string }
  ) => void;
  onShowToast?: (message: string) => void;
  onLogoutAllDevices: () => void;
  onResetSampleData: () => void;
  onReactPost: (postId: number, reaction: ReactionType) => void;
  onDoubleTapLike?: (postId: number) => void;
  onAddComment: (postId: number, commentText: string, attachment?: MediaAttachment) => void;
  onToggleSave: (postId: number) => void;
  onTogglePin?: (postId: number) => void;
  onEditPost: (postId: number, newText: string) => void;
  onDeletePost: (postId: number) => void;
  onMarkAllRead: () => void;
  onNotificationClick: (notif: NotificationItem) => void;
  onSendBirthdayWish?: (notif: NotificationItem) => void;
  onAcceptFriendRequest?: (requestId: string) => void;
  onDeclineFriendRequest?: (requestId: string) => void;
  friends?: Friend[];
  friendRequests?: FriendRequestItem[];
  onOpenFriends: () => void;
  onGoToHome: () => void;
  onOpenUserProfile?: (userName: string) => void;
  onToggleFriendByName?: (userName: string, city?: string) => void;
  onVotePoll?: (postId: number, optionId: string) => void;
  onSelectLocation?: (location: string) => void;
  adminConfig?: AdminControlConfig;
  supportTickets?: SupportTicket[];
  onRefreshSupportTickets?: (adminMode: boolean) => Promise<void>;
  onCreateSupportTicket?: (input: {
    topic: string;
    message: string;
    screenshotUrl?: string;
  }) => Promise<SupportTicket>;
  onReplySupportTicket?: (
    ticketId: string,
    text: string,
    senderRole: 'user' | 'admin'
  ) => Promise<void>;
  onUpdateSupportTicketStatus?: (
    ticketId: string,
    status: SupportTicket['status']
  ) => Promise<void>;
  onUpdateAdminConfig?: (patch: Partial<AdminControlConfig>) => Promise<void>;
  onOpenProEditor?: (media: ProEditorMediaSlot) => void;
}

// === START: PROFILE ===
export function ProfileView({
  user,
  viewedProfileUser,
  sessions,
  myPosts,
  savedPosts,
  myReelsCount,
  totalViews,
  friendCount,
  joinedGroupCount,
  notifications,
  isDark,
  themeColor,
  notifPrefs,
  initialSubTab = 'posts',
  onToggleDark,
  onChangeThemeColor,
  onUpdateNotifPrefs,
  onUpdateAvatar,
  onUpdateCover,
  onUpdatePersonalDetails,
  onUpdateUserSettings,
  onProfilePostUpload,
  onShowToast,
  onLogoutAllDevices,
  onResetSampleData,
  onReactPost,
  onDoubleTapLike,
  onAddComment,
  onToggleSave,
  onTogglePin,
  onEditPost,
  onDeletePost,
  onMarkAllRead,
  onNotificationClick,
  onSendBirthdayWish,
  onAcceptFriendRequest,
  onDeclineFriendRequest,
  friends,
  friendRequests = [],
  onOpenFriends,
  onGoToHome,
  onOpenUserProfile,
  onToggleFriendByName,
  onVotePoll,
  onSelectLocation,
  adminConfig = DEFAULT_ADMIN_CONFIG,
  supportTickets = [],
  onRefreshSupportTickets,
  onCreateSupportTicket,
  onReplySupportTicket,
  onUpdateSupportTicketStatus,
  onUpdateAdminConfig,
  onOpenProEditor,
}: ProfileViewProps) {
  const { language, setLanguage, t } = useLanguage();
  const currentUser = user;
  const profileUser = viewedProfileUser ?? user;
  const isOwnProfile = Boolean(
    currentUser && profileUser && currentUser.id === profileUser.id
  );
  const isAppOwner = isOwnerAccount(profileUser);

  const [subTab, setSubTab] = useState<ProfileSubTab>(initialSubTab);
  const [isPersonalModalOpen, setIsPersonalModalOpen] = useState(false);
  const [isAvatarLightboxOpen, setIsAvatarLightboxOpen] = useState(false);
  const [avatarLockNotice, setAvatarLockNotice] = useState(false);
  const [isPublicPreview, setIsPublicPreview] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [languageSearch, setLanguageSearch] = useState('');
  const [tonePickerTarget, setTonePickerTarget] = useState<'notification' | 'press' | null>(
    null
  );
  const [profileMediaToEdit, setProfileMediaToEdit] =
    useState<DirectProfileMediaDraft | null>(null);
  const photoUploadInputRef = useRef<HTMLInputElement | null>(null);
  const videoUploadInputRef = useRef<HTMLInputElement | null>(null);
  // All Settings accordion sections start closed by default; opening one closes others
  const [openSection, setOpenSection] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [showResetWarningModal, setShowResetWarningModal] = useState(false);
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [isHelpSupportOpen, setIsHelpSupportOpen] = useState(false);
  const [isAdminControlOpen, setIsAdminControlOpen] = useState(false);
  const lastVolumeBeepRef = useRef<number>(0);

  const canShowOwnerControls = isOwnProfile && !isPublicPreview;
  const myUserTickets = useMemo(
    () =>
      supportTickets.filter(
        (tk) =>
          tk.userId === profileUser.id ||
          tk.userName.trim().toLowerCase() === profileUser.name.trim().toLowerCase()
      ),
    [supportTickets, profileUser.id, profileUser.name]
  );
  const openTicketsForOwnerCount = useMemo(
    () => supportTickets.filter((tk) => tk.status === 'open').length,
    [supportTickets]
  );
  const userRepliedTicketsCount = useMemo(
    () => myUserTickets.filter((tk) => tk.status === 'replied').length,
    [myUserTickets]
  );

  const activeLanguageOption =
    LANGUAGE_OPTIONS.find((opt) => opt.code === language) ?? LANGUAGE_OPTIONS[0];
  const activeThemePreset = getThemeColorPreset(themeColor);
  const useHindiLabels =
    language === 'hi' ||
    language === 'bho' ||
    language === 'mai' ||
    language === 'mag' ||
    language === 'sa';

  const filteredLanguages = useMemo(() => {
    const q = languageSearch.trim().toLowerCase();
    if (!q) return LANGUAGE_OPTIONS;
    return LANGUAGE_OPTIONS.filter(
      (opt) =>
        opt.nativeName.toLowerCase().includes(q) ||
        opt.englishName.toLowerCase().includes(q) ||
        opt.regionTag.toLowerCase().includes(q) ||
        opt.code.toLowerCase().includes(q)
    );
  }, [languageSearch]);

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  useEffect(() => {
    if (subTab === 'settings') {
      setOpenSection(null);
      setConfirmReset(false);
      setShowResetWarningModal(false);
    }
  }, [subTab]);

  useEffect(() => {
    if (!showResetWarningModal) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowResetWarningModal(false);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [showResetWarningModal]);

  useEffect(() => {
    if (!profileUser.isProfileLocked) {
      setIsPublicPreview(false);
      setAvatarLockNotice(false);
    }
  }, [profileUser.isProfileLocked]);

  const totalReactions = myPosts.reduce((sum, p) => sum + p.likes, 0);
  const totalComments = myPosts.reduce((sum, p) => sum + p.comments.length, 0);
  const unreadCount = notifications.filter((n) => !n.read).length;

  const isLocked = Boolean(profileUser.isProfileLocked);
  const usernameHandle = profileUser.username || deriveUsername(profileUser.name);

  const handleUploadCover = async (e: ChangeEvent<HTMLInputElement>) => {
    if (!currentUser || !profileUser || profileUser.id !== currentUser.id) return;
    await handleImageUpload(e, (url) => onUpdateCover(url, profileUser.id));
  };

  const handleChangeDP = async (e: ChangeEvent<HTMLInputElement>) => {
    if (!currentUser || !profileUser || profileUser.id !== currentUser.id) return;
    await handleImageUpload(e, (url) => onUpdateAvatar(url, profileUser.id));
  };

  const handleProfileMediaFileSelect = (
    e: ChangeEvent<HTMLInputElement>,
    mediaType: 'image' | 'video'
  ) => {
    if (!currentUser || !profileUser || profileUser.id !== currentUser.id) return;
    const file = e.target.files?.[0];
    if (!file) return;
    if (mediaType === 'image') {
      if (!isSupportedImageFile(file)) {
        setPhotoError(t.common.photoOnly);
        e.target.value = '';
        return;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        setPhotoError(t.common.photoTooLarge);
        e.target.value = '';
        return;
      }
    } else {
      if (!isSupportedVideoFile(file)) {
        setPhotoError(t.reels.mediaTypeError);
        e.target.value = '';
        return;
      }
      if (file.size > MAX_VIDEO_BYTES) {
        setPhotoError(t.composer.videoTooLarge);
        e.target.value = '';
        return;
      }
    }
    setPhotoError(null);
    const objectUrl = URL.createObjectURL(file);
    setProfileMediaToEdit({ url: objectUrl, file, mediaType });
    e.target.value = '';
  };

  const handleProfilePostUpload = async (payload: {
    file: Blob | File;
    mediaType: 'image' | 'video';
    caption: string;
    mediaEdits?: MediaVisualEdits;
    posterUrl?: string;
  }) => {
    if (!currentUser || !profileUser || profileUser.id !== currentUser.id) return;
    try {
      const persisted = await persistMediaAsset(payload.file, payload.mediaType);
      onProfilePostUpload?.(
        payload.caption,
        persisted.url,
        payload.mediaType,
        {
          localMediaId: persisted.localMediaId || undefined,
          posterUrl: persisted.posterUrl || payload.posterUrl,
          mediaEdits: payload.mediaEdits,
        },
        profileUser.id
      );
      onShowToast?.(t.feed.postPublishedNotif);
      setSubTab('posts');
    } catch (err) {
      setPhotoError(
        err instanceof MediaUploadError && err.message
          ? err.message
          : t.composer.uploadError
      );
      throw err;
    }
  };

  const handleEditProfile = (patch: Partial<User>, previousName: string) => {
    if (!currentUser || !profileUser || profileUser.id !== currentUser.id) return;
    onUpdatePersonalDetails(patch, previousName, profileUser.id);
  };

  const handleDeletePostAction = (postId: number) => {
    if (!currentUser || !profileUser || profileUser.id !== currentUser.id) return;
    onDeletePost(postId);
  };

  const handleImageUpload = async (
    e: ChangeEvent<HTMLInputElement>,
    onDone: (url: string) => void
  ) => {
    if (!currentUser || !profileUser || profileUser.id !== currentUser.id) return;
    const file = e.target.files?.[0];
    if (!file) return;
    if (!isSupportedImageFile(file)) {
      setPhotoError(t.common.photoOnly);
      e.target.value = '';
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setPhotoError(t.common.photoTooLarge);
      e.target.value = '';
      return;
    }
    setPhotoError(null);
    try {
      const persisted = await persistMediaAsset(file, 'image');
      onDone(persisted.url);
    } catch (err) {
      setPhotoError(
        err instanceof MediaUploadError && err.message
          ? err.message
          : t.composer.uploadError
      );
    } finally {
      e.target.value = '';
    }
  };

  const handleAvatarClick = () => {
    if (isLocked) {
      setAvatarLockNotice(true);
      setTimeout(() => setAvatarLockNotice(false), 3200);
      return;
    }
    if (profileUser.avatarUrl) {
      setIsAvatarLightboxOpen(true);
    }
  };

  const toggleAccordion = (key: string) => {
    setOpenSection((prev) => (prev === key ? null : key));
  };

  const handleVolumeUpdate = (nextVolumeRaw: number, immediateBeep = false) => {
    const clamped = Math.max(0, Math.min(100, Math.round(nextVolumeRaw)));
    setMasterVolume(clamped);
    onUpdateNotifPrefs((prev) => ({ ...prev, volume: clamped }));
    const now = Date.now();
    if (immediateBeep || now - lastVolumeBeepRef.current >= 95) {
      lastVolumeBeepRef.current = now;
      playVolumeSampleBeep(clamped);
    }
  };

  const privacyBadgeLabel =
    profileUser.privacyMode === 'only_me'
      ? t.profile.privacyOnlyMe
      : profileUser.privacyMode === 'friends'
      ? t.profile.privacyFriends
      : t.profile.privacyPublic;

  return (
    <section aria-label={t.profile.sectionLabel} className="space-y-4">
      {/* Public Preview Banner */}
      {isPublicPreview && isLocked && (
        <div className="bg-[#1877F2] text-white rounded-2xl px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <Eye className="w-4 h-4 shrink-0" />
            <p className="text-xs sm:text-sm font-semibold truncate">
              {t.profile.lockProfile.publicPreviewNotice}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsPublicPreview(false)}
            className="min-h-[34px] px-3 py-1 rounded-xl bg-white text-[#1877F2] text-xs font-bold shrink-0 cursor-pointer whitespace-nowrap"
          >
            {t.profile.lockProfile.exitPreviewBtn}
          </button>
        </div>
      )}

      {/* Cover + Avatar + Bio + Lock Shield Card */}
      <div className="bg-white dark:bg-[#111113] border border-zinc-300 dark:border-[#303038] shadow-sm rounded-2xl overflow-hidden">
        <div className={`${FROZEN_PROFILE_LAYOUT.coverBannerHeightClass} w-full relative bg-gradient-to-r from-[#FF9933] via-[#1877F2] to-[#138808]`}>
          <ResilientImage
            src={profileUser.coverUrl || COVER_IMAGE_URL}
            alt={t.profile.coverAlt}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent" />

          {canShowOwnerControls && (
            <label className="absolute bottom-3 right-3 min-h-[38px] px-3 py-1.5 rounded-xl bg-white/95 dark:bg-[#111113]/95 text-slate-900 dark:text-[#E4E6EB] text-xs font-semibold flex items-center gap-1.5 shadow-sm cursor-pointer">
              <Camera className="w-3.5 h-3.5 text-[#1877F2]" />
              <span>{t.profile.changeCover || FROZEN_PROFILE_UI_LABELS.uploadCover}</span>
              <input
                type="file"
                accept={IMAGE_ACCEPT}
                onChange={handleUploadCover}
                className="sr-only"
              />
            </label>
          )}
        </div>

        <div className="px-5 pb-6 text-center">
          <div className="relative w-24 h-24 mx-auto -mt-12 z-10">
            <button
              type="button"
              onClick={handleAvatarClick}
              aria-label={profileUser.name}
              className="w-24 h-24 rounded-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1877F2]"
            >
              <UserAvatar
                name={profileUser.name}
                avatarUrl={profileUser.avatarUrl}
                sizeClass="w-24 h-24"
                textClass="text-4xl"
                className="border-4 border-white dark:border-[#111113] shadow-sm"
              />
            </button>

            {isLocked && (
              <span
                title={t.profile.lockProfile.lockedStatusTag}
                className="absolute bottom-0 left-0 w-7 h-7 rounded-full bg-[#1877F2] text-white border-2 border-white dark:border-[#111113] flex items-center justify-center shadow-sm"
              >
                <Lock className="w-3.5 h-3.5" />
              </span>
            )}

            {canShowOwnerControls && (
              <label
                title={t.profile.changeAvatarAria || FROZEN_PROFILE_UI_LABELS.changeDp}
                aria-label={t.profile.changeAvatarAria || FROZEN_PROFILE_UI_LABELS.changeDp}
                className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-[#1877F2] hover:bg-[#166FE5] text-white border-2 border-white dark:border-[#111113] flex items-center justify-center shadow-sm cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
                <input
                  type="file"
                  accept={IMAGE_ACCEPT}
                  onChange={handleChangeDP}
                  className="sr-only"
                />
              </label>
            )}
          </div>

          {avatarLockNotice && (
            <div
              role="status"
              className="mt-2.5 max-w-sm mx-auto px-3 py-2 rounded-xl bg-[#1877F2]/10 border border-[#1877F2]/25 text-[#1877F2] dark:text-[#60A5FA] text-xs font-semibold flex items-center justify-center gap-1.5"
            >
              <Lock className="w-3.5 h-3.5 shrink-0" />
              <span>{t.profile.lockProfile.avatarZoomLocked}</span>
            </div>
          )}

          {photoError && (
            <p role="alert" className="mt-2 text-xs font-medium text-red-600 dark:text-red-400">
              {photoError}
            </p>
          )}

          <h2 className="mt-3 font-display text-2xl font-bold text-slate-900 dark:text-[#E4E6EB] inline-flex items-center justify-center gap-1.5">
            <span>{profileUser.name}</span>
            {profileUser.verified && (
              <BadgeCheck
                aria-label={t.common.verifiedAccount}
                className="w-5 h-5 text-[#1877F2] fill-[#1877F2] stroke-white shrink-0"
              />
            )}
          </h2>

          <div className="text-xs text-slate-500 dark:text-[#B0B3B8] mt-1 flex items-center justify-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1 font-semibold text-slate-600 dark:text-[#B0B3B8]">
              <AtSign className="w-3 h-3" />
              {usernameHandle}
            </span>

            {profileUser.city && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-[#1877F2]" />
                  {profileUser.city}
                </span>
              </>
            )}

            {profileUser.isAdmin && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-[#1877F2] dark:text-[#60A5FA]">
                  {t.common.founderAdmin}
                </span>
              </>
            )}
          </div>

          <p className="mt-2.5 text-sm text-slate-600 dark:text-[#B0B3B8] max-w-md mx-auto leading-relaxed">
            {profileUser.bio}
          </p>

          {/* Owner-Only Action Buttons: Edit Profile + Upload Photo + Upload Video + Lock Profile + Friends */}
          {canShowOwnerControls && (
            <div className="mt-4 space-y-2.5">
              <div className="flex items-center justify-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => setIsPersonalModalOpen(true)}
                  className="min-h-[42px] px-4 py-2 rounded-xl btn-royal-glow text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Pencil className="w-3.5 h-3.5 shrink-0" />
                  <span>{t.profile.personalDetails.editProfileBtn || FROZEN_PROFILE_UI_LABELS.editProfile}</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onUpdateUserSettings({ isProfileLocked: !isLocked }, profileUser.id)
                  }
                  aria-pressed={isLocked}
                  className={`min-h-[42px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                    isLocked
                      ? 'bg-[#1877F2]/12 text-[#1877F2] dark:bg-[#1877F2]/25 dark:text-[#60A5FA] hover:bg-[#1877F2]/20'
                      : 'bg-slate-100 dark:bg-[#1B1B1F] hover:bg-slate-200/80 dark:hover:bg-[#2A2A30] text-slate-800 dark:text-[#E4E6EB]'
                  }`}
                >
                  {isLocked ? (
                    <Unlock className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <Lock className="w-3.5 h-3.5 text-[#1877F2] dark:text-[#60A5FA] shrink-0" />
                  )}
                  <span>
                    {isLocked
                      ? t.profile.lockProfile.unlockBtn
                      : t.profile.lockProfile.lockBtn}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onOpenFriends}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-slate-100 dark:bg-[#1B1B1F] hover:bg-slate-200/80 dark:hover:bg-[#2A2A30] text-slate-800 dark:text-[#E4E6EB] text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Users className="w-3.5 h-3.5 text-[#1877F2] dark:text-[#60A5FA] shrink-0" />
                  <span>{t.profile.friendsCountBtn(friendCount)}</span>
                </button>
              </div>

              {/* Owner-Only Upload Photo & Upload Video Controls */}
              {onProfilePostUpload && (
                <div className="flex items-center justify-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => photoUploadInputRef.current?.click()}
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/35 hover:bg-emerald-100 dark:hover:bg-emerald-950/55 border border-emerald-200/80 dark:border-emerald-800/40 text-emerald-700 dark:text-emerald-300 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <ImagePlus className="w-4 h-4 shrink-0" />
                    <span>{FROZEN_PROFILE_UI_LABELS.uploadPhoto}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => videoUploadInputRef.current?.click()}
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-violet-50 dark:bg-violet-950/35 hover:bg-violet-100 dark:hover:bg-violet-950/55 border border-violet-200/80 dark:border-violet-800/40 text-violet-700 dark:text-violet-300 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Film className="w-4 h-4 shrink-0" />
                    <span>{FROZEN_PROFILE_UI_LABELS.uploadVideo}</span>
                  </button>

                  <input
                    ref={photoUploadInputRef}
                    type="file"
                    accept={IMAGE_ACCEPT}
                    onChange={(e) => handleProfileMediaFileSelect(e, 'image')}
                    className="sr-only"
                  />
                  <input
                    ref={videoUploadInputRef}
                    type="file"
                    accept={VIDEO_ACCEPT}
                    onChange={(e) => handleProfileMediaFileSelect(e, 'video')}
                    className="sr-only"
                  />
                </div>
              )}
            </div>
          )}

          {/* Clear Blue Shield Lock Banner when Locked */}
          {isLocked && (
            <div className="mt-4 p-4 rounded-2xl bg-[#1877F2]/10 dark:bg-[#1877F2]/15 border border-[#1877F2]/25 text-left flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-[#1877F2] text-white flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-[#1877F2] dark:text-[#60A5FA]">
                    {t.profile.lockProfile.lockedBannerTitle}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-[#B0B3B8] mt-0.5 leading-relaxed">
                    {t.profile.lockProfile.lockedBannerSub}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsPublicPreview((prev) => !prev)}
                className="min-h-[36px] px-3 py-1.5 rounded-xl bg-white dark:bg-[#111113] border border-[#1877F2]/30 text-[#1877F2] dark:text-[#60A5FA] text-xs font-bold inline-flex items-center gap-1.5 self-start sm:self-center shrink-0 cursor-pointer whitespace-nowrap"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>
                  {isPublicPreview
                    ? t.profile.lockProfile.exitPreviewBtn
                    : t.profile.lockProfile.previewPublicBtn}
                </span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Professional Creator Dashboard */}
      <div
        id="professional-dashboard"
        className="bg-white dark:bg-[#111113] border border-zinc-300 dark:border-[#303038] shadow-sm rounded-2xl p-4 sm:p-5 scroll-mt-20"
      >
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-[#E4E6EB]">
            {t.profile.dashboardTitle}
          </h3>
          <span className="text-xs text-slate-500 dark:text-[#B0B3B8]">
            {privacyBadgeLabel}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="bg-slate-50 dark:bg-[#1B1B1F] rounded-xl p-3.5">
            <p className="font-display text-xl font-extrabold text-[#1877F2] dark:text-[#60A5FA] tabular-nums">
              {myPosts.length + myReelsCount}
            </p>
            <p className="text-xs text-slate-600 dark:text-[#B0B3B8] mt-0.5">
              {t.profile.totalPostsReels}
            </p>
          </div>
          <div className="bg-slate-50 dark:bg-[#1B1B1F] rounded-xl p-3.5">
            <p className="font-display text-xl font-extrabold text-[#1877F2] dark:text-[#60A5FA] tabular-nums">
              {totalViews.toLocaleString('en-IN')}
            </p>
            <p className="text-xs text-slate-600 dark:text-[#B0B3B8] mt-0.5">
              {t.profile.totalViewsReach}
            </p>
          </div>
          <div className="bg-slate-50 dark:bg-[#1B1B1F] rounded-xl p-3.5">
            <p className="font-display text-xl font-extrabold text-[#138808] dark:text-emerald-400 tabular-nums">
              {totalReactions + totalComments}
            </p>
            <p className="text-xs text-slate-600 dark:text-[#B0B3B8] mt-0.5">
              {t.profile.reactionsComments}
            </p>
          </div>
          <div className="bg-slate-50 dark:bg-[#1B1B1F] rounded-xl p-3.5">
            <p className="font-display text-xl font-extrabold text-[#FF9933] tabular-nums">
              {friendCount + joinedGroupCount}
            </p>
            <p className="text-xs text-slate-600 dark:text-[#B0B3B8] mt-0.5">
              {t.profile.friendsJoinedGroups}
            </p>
          </div>
        </div>
      </div>

      {/* Profile Sub-Tabs */}
      <div className={`grid ${isOwnProfile ? 'grid-cols-4' : 'grid-cols-1'} gap-1 p-1 bg-white dark:bg-[#111113] border border-zinc-300 dark:border-[#303038] shadow-sm rounded-2xl`}>
        <button
          type="button"
          onClick={() => setSubTab('posts')}
          className={`min-h-[40px] px-2 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap truncate ${
            subTab === 'posts'
              ? 'btn-royal-glow'
              : 'border border-transparent text-slate-600 dark:text-[#B0B3B8] hover:bg-slate-100 dark:hover:bg-[#1B1B1F]'
          }`}
        >
          {t.profile.postsTab(myPosts.length)}
        </button>
        {isOwnProfile && (
          <>
            <button
              type="button"
              onClick={() => setSubTab('saved')}
              className={`min-h-[40px] px-2 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap truncate ${
                subTab === 'saved'
                  ? 'btn-royal-glow'
                  : 'border border-transparent text-slate-600 dark:text-[#B0B3B8] hover:bg-slate-100 dark:hover:bg-[#1B1B1F]'
              }`}
            >
              {t.profile.savedTab(savedPosts.length)}
            </button>
            <button
              type="button"
              onClick={() => setSubTab('alerts')}
              className={`min-h-[40px] px-2 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap truncate ${
                subTab === 'alerts'
                  ? 'btn-royal-glow'
                  : 'border border-transparent text-slate-600 dark:text-[#B0B3B8] hover:bg-slate-100 dark:hover:bg-[#1B1B1F]'
              }`}
            >
              {t.profile.alertsTab(unreadCount)}
            </button>
            <button
              type="button"
              onClick={() => setSubTab('settings')}
              className={`min-h-[40px] px-2 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap truncate ${
                subTab === 'settings'
                  ? 'btn-royal-glow'
                  : 'border border-transparent text-slate-600 dark:text-[#B0B3B8] hover:bg-slate-100 dark:hover:bg-[#1B1B1F]'
              }`}
            >
              {t.profile.settingsTab}
            </button>
          </>
        )}
      </div>

      {/* Sub-tab Content: Posts */}
      {subTab === 'posts' && (
        isPublicPreview && isLocked ? (
          <div className="bg-white dark:bg-[#111113] border border-[#1877F2]/25 rounded-2xl p-8 text-center space-y-2.5">
            <div className="w-12 h-12 rounded-full bg-[#1877F2]/12 text-[#1877F2] dark:text-[#60A5FA] flex items-center justify-center mx-auto">
              <Lock className="w-6 h-6" />
            </div>
            <p className="text-sm font-bold text-slate-900 dark:text-[#E4E6EB]">
              {t.profile.lockProfile.lockedBannerTitle}
            </p>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-[#B0B3B8] max-w-md mx-auto">
              {t.profile.lockProfile.postsRestrictedBanner}
            </p>
          </div>
        ) : myPosts.length === 0 ? (
          <div className="bg-white dark:bg-[#111113] border border-zinc-300 dark:border-[#303038] shadow-sm rounded-2xl p-8 text-center">
            <p className="text-sm text-slate-600 dark:text-[#B0B3B8]">
              {t.profile.noMyPosts}
            </p>
            <button
              type="button"
              onClick={onGoToHome}
              className="mt-3 min-h-[44px] px-4 py-2 rounded-xl btn-royal-glow text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <PlusCircle className="w-4 h-4 shrink-0" />
              <span>{t.profile.writeFirstPost}</span>
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {myPosts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                currentUserName={currentUser.name}
                currentUserId={currentUser.id}
                currentUserAvatarUrl={currentUser.avatarUrl}
                isAdmin={false}
                forceReadOnlyOwner={!canShowOwnerControls}
                friends={friends}
                onReactPost={onReactPost}
                onDoubleTapLike={onDoubleTapLike}
                onAddComment={onAddComment}
                onToggleSave={onToggleSave}
                onTogglePin={canShowOwnerControls ? onTogglePin : undefined}
                onEditPost={canShowOwnerControls ? onEditPost : undefined}
                onDeletePost={canShowOwnerControls ? handleDeletePostAction : undefined}
                onOpenUserProfile={onOpenUserProfile}
                onToggleFriendByName={onToggleFriendByName}
                onVotePoll={onVotePoll}
                onSelectLocation={onSelectLocation}
              />
            ))}
          </div>
        )
      )}

      {/* Sub-tab Content: Saved */}
      {isOwnProfile && subTab === 'saved' && (
        savedPosts.length === 0 ? (
          <div className="bg-white dark:bg-[#111113] border border-zinc-300 dark:border-[#303038] shadow-sm rounded-2xl p-8 text-center">
            <Bookmark className="w-7 h-7 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
            <p className="text-sm text-slate-600 dark:text-[#B0B3B8]">
              {t.profile.noSavedPosts}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {savedPosts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                currentUserName={currentUser.name}
                currentUserId={currentUser.id}
                currentUserAvatarUrl={currentUser.avatarUrl}
                isAdmin={false}
                forceReadOnlyOwner={!canShowOwnerControls}
                friends={friends}
                friendRequests={friendRequests}
                onReactPost={onReactPost}
                onDoubleTapLike={onDoubleTapLike}
                onAddComment={onAddComment}
                onToggleSave={onToggleSave}
                onTogglePin={canShowOwnerControls ? onTogglePin : undefined}
                onEditPost={canShowOwnerControls ? onEditPost : undefined}
                onDeletePost={canShowOwnerControls ? handleDeletePostAction : undefined}
                onOpenUserProfile={onOpenUserProfile}
                onToggleFriendByName={onToggleFriendByName}
                onVotePoll={onVotePoll}
                onSelectLocation={onSelectLocation}
              />
            ))}
          </div>
        )
      )}

      {/* Sub-tab Content: Alerts */}
      {isOwnProfile && subTab === 'alerts' && (
        <div id="profile-alerts-section" className="scroll-mt-20">
          <NotificationsView
            notifications={notifications}
            friendRequests={friendRequests}
            onMarkAllRead={onMarkAllRead}
            onNotificationClick={onNotificationClick}
            onSendBirthdayWish={onSendBirthdayWish}
            onAcceptFriendRequest={onAcceptFriendRequest}
            onDeclineFriendRequest={onDeclineFriendRequest}
            onOpenUserProfile={onOpenUserProfile}
          />
        </div>
      )}

      {/* Sub-tab Content: Personal Details, Privacy & Security Center, Preferences */}
      {isOwnProfile && subTab === 'settings' && (
        <div className="bg-white dark:bg-[#111113] border border-zinc-300 dark:border-[#303038] shadow-sm rounded-2xl divide-y divide-zinc-200/80 dark:divide-[#242429] overflow-hidden">
          {/* 1. Personal Details */}
          <div>
            <button
              type="button"
              onClick={() => toggleAccordion('personal')}
              aria-expanded={openSection === 'personal'}
              className="w-full min-h-[60px] px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-[#1B1B1F]/60 cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <UserCheck className="w-4 h-4 text-[#1877F2] shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 dark:text-[#E4E6EB]">
                    {t.profile.personalDetails.sectionTitle}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-[#B0B3B8] truncate">
                    {t.profile.personalDetails.sectionSub}
                  </p>
                </div>
              </div>
              <ChevronDown
                className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
                  openSection === 'personal' ? 'rotate-180' : ''
                }`}
              />
            </button>
            {openSection === 'personal' && (
              <div className="px-4 pb-4">
                <PersonalDetailsInlineSection
                  user={user}
                  onSave={onUpdatePersonalDetails}
                />
              </div>
            )}
          </div>

          {/* 2. Interactive Location & Map Picker */}
          <div>
            <button
              type="button"
              onClick={() => toggleAccordion('location')}
              aria-expanded={openSection === 'location'}
              className="w-full min-h-[60px] px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-[#1B1B1F]/60 cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <MapPin className="w-4 h-4 text-theme-accent shrink-0" />
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-sm font-bold text-slate-900 dark:text-[#E4E6EB]">
                      {t.profile.locationPicker.sectionTitle}
                    </p>
                    {user.city && (
                      <span className="px-2 py-0.5 rounded-md bg-zinc-100 text-zinc-700 border border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700 text-[11px] font-semibold truncate max-w-[180px]">
                        {user.city}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-[#B0B3B8] truncate">
                    {t.profile.locationPicker.sectionSub}
                  </p>
                </div>
              </div>
              <ChevronDown
                className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
                  openSection === 'location' ? 'rotate-180' : ''
                }`}
              />
            </button>
            {openSection === 'location' && (
              <div className="px-4 pb-4">
                <LocationMapPicker
                  currentCity={user.city}
                  currentCoords={user.locationCoords}
                  onSaveLocation={(cityName, coords) =>
                    onUpdatePersonalDetails(
                      { city: cityName, locationCoords: coords },
                      user.name
                    )
                  }
                />
              </div>
            )}
          </div>

          {/* 3. Privacy & Security Center */}
          <div>
            <button
              type="button"
              onClick={() => toggleAccordion('privacy')}
              aria-expanded={openSection === 'privacy'}
              className="w-full min-h-[60px] px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-[#1B1B1F]/60 cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <ShieldCheck className="w-4 h-4 text-[#138808] dark:text-emerald-400 shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 dark:text-[#E4E6EB]">
                    {t.profile.privacySecurity.sectionTitle}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-[#B0B3B8] truncate">
                    {t.profile.privacySecurity.sectionSub}
                  </p>
                </div>
              </div>
              <ChevronDown
                className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
                  openSection === 'privacy' ? 'rotate-180' : ''
                }`}
              />
            </button>
            {openSection === 'privacy' && (
              <div className="px-4 pb-4">
                <PrivacySecuritySection
                  user={user}
                  sessions={sessions}
                  onUpdateUserSettings={onUpdateUserSettings}
                  onLogoutAllDevices={onLogoutAllDevices}
                />
              </div>
            )}
          </div>

          {/* 4. Language (22+ Languages Selector) */}
          <div>
            <button
              type="button"
              onClick={() => toggleAccordion('language')}
              aria-expanded={openSection === 'language'}
              className="w-full min-h-[56px] px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-[#1B1B1F]/60 cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <Languages className="w-4 h-4 text-theme-accent shrink-0" />
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-bold text-slate-900 dark:text-[#E4E6EB]">
                      {t.profile.languageSectionTitle}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-zinc-100 text-zinc-700 border border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700 text-[11px] font-bold">
                      {activeLanguageOption.nativeName}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-[#B0B3B8] truncate">
                    {t.profile.languagesCountLabel(LANGUAGE_OPTIONS.length)}
                  </p>
                </div>
              </div>
              <ChevronDown
                className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
                  openSection === 'language' ? 'rotate-180' : ''
                }`}
              />
            </button>
            {openSection === 'language' && (
              <div className="px-4 pb-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <span className="text-xs text-slate-600 dark:text-[#B0B3B8]">
                    {t.profile.languageSectionSub}
                  </span>
                  <div className="relative sm:w-64">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="search"
                      value={languageSearch}
                      onChange={(e) => setLanguageSearch(e.target.value)}
                      placeholder={t.profile.languageSearchPlaceholder}
                      className="w-full min-h-[36px] pl-8 pr-3 py-1 rounded-xl bg-slate-50 dark:bg-[#1B1B1F] border border-slate-200 dark:border-[#242429] text-xs text-slate-900 dark:text-[#E4E6EB] focus:outline-none focus:ring-2 focus:ring-[#1877F2]/30"
                    />
                  </div>
                </div>

                <div className="max-h-64 overflow-y-auto overscroll-contain pr-1 grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {filteredLanguages.map((opt) => {
                    const isSelected = language === opt.code;
                    return (
                      <button
                        key={opt.code}
                        type="button"
                        onClick={() => setLanguage(opt.code)}
                        aria-pressed={isSelected}
                        className={`px-3 py-2 rounded-xl text-left transition-all cursor-pointer flex items-center justify-between gap-2 ${
                          isSelected
                            ? 'btn-royal-glow'
                            : 'bg-slate-50 dark:bg-[#1B1B1F] hover:bg-slate-100 dark:hover:bg-[#2A2A30] border border-slate-200/80 dark:border-[#242429] text-slate-800 dark:text-[#E4E6EB]'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm font-bold truncate">
                            {opt.nativeName}
                          </p>
                          <p
                            className={`text-[10px] truncate ${
                              isSelected
                                ? 'text-white/85'
                                : 'text-slate-500 dark:text-[#B0B3B8]'
                            }`}
                          >
                            {opt.englishName}
                          </p>
                        </div>
                        {isSelected && <Check className="w-3.5 h-3.5 shrink-0 text-white" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* 5. Theme & Display (Dark/Light Mode + 12 Glossy Theme Colors) */}
          <div>
            <div className="w-full min-h-[56px] px-4 py-2.5 flex items-center justify-between gap-2 hover:bg-slate-50 dark:hover:bg-[#1B1B1F]/60">
              <button
                type="button"
                onClick={() => toggleAccordion('theme')}
                aria-expanded={openSection === 'theme'}
                className="flex-1 min-w-0 min-h-[40px] flex items-center gap-3 text-left cursor-pointer"
              >
                {isDark ? (
                  <Sun className="w-4 h-4 text-amber-400 shrink-0" />
                ) : (
                  <Moon className="w-4 h-4 text-theme-accent shrink-0" />
                )}
                <div className="flex items-center gap-2 min-w-0 flex-wrap">
                  <span className="text-sm font-bold text-slate-900 dark:text-[#E4E6EB]">
                    {t.profile.themeSectionTitle}
                  </span>
                  <span
                    className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-zinc-100 text-zinc-700 border border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700 text-[11px] font-semibold"
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: activeThemePreset.hex }}
                    />
                    <span>
                      {useHindiLabels ? activeThemePreset.nameHi : activeThemePreset.nameEn}
                    </span>
                  </span>
                </div>
              </button>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={onToggleDark}
                  aria-label={isDark ? t.login.switchToLight : t.login.switchToDark}
                  aria-pressed={isDark}
                  className="min-h-[36px] px-2.5 py-1 rounded-full bg-slate-100 dark:bg-[#1B1B1F] hover:bg-slate-200 dark:hover:bg-[#2A2A30] border border-slate-200/80 dark:border-[#242429] text-slate-800 dark:text-[#E4E6EB] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {isDark ? (
                    <>
                      <Sun className="w-3.5 h-3.5 text-amber-400" />
                      <span>{useHindiLabels ? 'लाइट' : 'Light'}</span>
                    </>
                  ) : (
                    <>
                      <Moon className="w-3.5 h-3.5 text-theme-accent" />
                      <span>{useHindiLabels ? 'डार्क' : 'OLED Dark'}</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => toggleAccordion('theme')}
                  aria-label={t.profile.themeSectionTitle}
                  aria-expanded={openSection === 'theme'}
                  className="min-h-[36px] min-w-[32px] flex items-center justify-center text-slate-400 cursor-pointer"
                >
                  <ChevronDown
                    className={`w-4 h-4 transition-transform duration-200 ${
                      openSection === 'theme' ? 'rotate-180' : ''
                    }`}
                  />
                </button>
              </div>
            </div>
            {openSection === 'theme' && (
              <div className="px-4 pb-4 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs sm:text-sm text-slate-600 dark:text-[#B0B3B8]">
                    {t.profile.currentTheme(isDark)}
                  </span>
                  <button
                    type="button"
                    onClick={onToggleDark}
                    className="min-h-[40px] px-4 py-1.5 rounded-xl btn-royal-glow text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                    <span>{isDark ? t.login.switchToLight : t.login.switchToDark}</span>
                  </button>
                </div>

                {/* 12 Beautiful Glossy Theme Colors Grid */}
                <div className="pt-3 border-t border-slate-100 dark:border-[#242429] space-y-2.5">
                  <div className="flex items-center gap-2">
                    <Palette className="w-4 h-4 text-theme-accent shrink-0" />
                    <div>
                      <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-[#E4E6EB]">
                        {t.profile.themeColorsTitle}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-[#B0B3B8]">
                        {t.profile.themeColorsSub}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                    {THEME_COLORS.map((color) => {
                      const isActive = themeColor === color.id;
                      const label = useHindiLabels ? color.nameHi : color.nameEn;
                      return (
                        <button
                          key={color.id}
                          type="button"
                          onClick={() => onChangeThemeColor(color.id)}
                          aria-pressed={isActive}
                          className={`p-2 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2 ${
                            isActive
                              ? 'bg-slate-900/5 dark:bg-white/10 border-slate-400 dark:border-white/40 ring-2 ring-offset-1 ring-slate-300 dark:ring-slate-600'
                              : 'bg-slate-50 dark:bg-[#1B1B1F] border-slate-200/80 dark:border-[#242429] hover:bg-slate-100 dark:hover:bg-[#2A2A30]'
                          }`}
                        >
                          <span
                            className="w-7 h-7 rounded-lg shrink-0 flex items-center justify-center border border-white/60 shadow-sm"
                            style={{
                              backgroundImage: `linear-gradient(145deg, ${color.btnTop} 0%, ${color.btnMid} 55%, ${color.btnBottom} 100%)`,
                              boxShadow: isActive
                                ? `inset 0 1px 2px rgba(255,255,255,0.85), 0 0 10px ${color.glowSoft}`
                                : 'inset 0 1px 2px rgba(255,255,255,0.65)',
                            }}
                          >
                            {isActive && <Check className="w-3.5 h-3.5 text-white drop-shadow" />}
                          </span>
                          <span className="text-[11px] font-bold text-slate-800 dark:text-[#E4E6EB] leading-tight line-clamp-2">
                            {label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 6. Notifications & Sound Settings */}
          <div>
            <button
              type="button"
              onClick={() => toggleAccordion('notif')}
              aria-expanded={openSection === 'notif'}
              className="w-full min-h-[56px] px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-[#1B1B1F]/60 cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <Bell className="w-4 h-4 text-[#FF9933] shrink-0" />
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-bold text-slate-900 dark:text-[#E4E6EB]">
                      {t.profile.notifSectionTitle}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-zinc-100 text-zinc-700 border border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700 text-[11px] font-semibold">
                      {t.profile.soundSettings.modes[notifPrefs.mode]} · {notifPrefs.volume}%
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-[#B0B3B8] truncate">
                    {t.profile.notifSectionSub}
                  </p>
                </div>
              </div>
              <ChevronDown
                className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
                  openSection === 'notif' ? 'rotate-180' : ''
                }`}
              />
            </button>
            {openSection === 'notif' && (
              <div className="px-4 pb-5 space-y-4">
                {/* Master On/Off + Test Feedback */}
                <div className="flex flex-wrap items-center justify-between gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-[#1B1B1F] border border-slate-200/70 dark:border-[#242429]">
                  <span className="text-xs sm:text-sm font-medium text-slate-700 dark:text-[#E4E6EB]">
                    {t.profile.notifSectionSub}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      data-skip-press-tone="true"
                      onClick={() => triggerNotificationFeedback(notifPrefs, 'general', true)}
                      className="min-h-[36px] px-3 py-1.5 rounded-xl bg-white dark:bg-[#111113] border border-slate-200 dark:border-[#2A2A30] hover:bg-slate-100 dark:hover:bg-[#2A2A30] text-slate-800 dark:text-[#E4E6EB] text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <Volume2 className="w-3.5 h-3.5 text-theme-accent" />
                      <span>{t.profile.soundSettings.testFeedbackBtn}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateUserSettings({
                          notifyInteractions: user.notifyInteractions === false,
                        })
                      }
                      className={`min-h-[36px] px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                        user.notifyInteractions !== false
                          ? 'bg-[#138808] text-white'
                          : 'bg-slate-200 dark:bg-[#2A2A30] text-slate-700 dark:text-[#E4E6EB]'
                      }`}
                    >
                      {user.notifyInteractions !== false
                        ? t.profile.notifEnabled
                        : t.profile.notifDisabled}
                    </button>
                  </div>
                </div>

                {/* Sound Volume Up/Down Slider (0% - 100%) */}
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#1B1B1F] border border-slate-200/70 dark:border-[#242429] space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-8 h-8 rounded-xl bg-zinc-100 text-zinc-700 border border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700 flex items-center justify-center shrink-0">
                        {notifPrefs.volume === 0 ? (
                          <VolumeX className="w-4 h-4" />
                        ) : notifPrefs.volume <= 50 ? (
                          <Volume1 className="w-4 h-4" />
                        ) : (
                          <Volume2 className="w-4 h-4" />
                        )}
                      </span>
                      <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-[#E4E6EB] truncate">
                        {t.profile.soundSettings.volumeLabel}
                      </span>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-lg bg-zinc-100 text-zinc-700 border border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700 text-xs font-extrabold tabular-nums">
                      {notifPrefs.volume}%
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      data-skip-press-tone="true"
                      onClick={() => handleVolumeUpdate(notifPrefs.volume - 10, true)}
                      disabled={notifPrefs.volume <= 0}
                      aria-label={t.profile.soundSettings.volumeDownAria}
                      className="w-9 h-9 rounded-xl bg-white dark:bg-[#111113] border border-slate-200 dark:border-[#2A2A30] hover:bg-slate-100 dark:hover:bg-[#2A2A30] disabled:opacity-40 text-slate-800 dark:text-[#E4E6EB] flex items-center justify-center cursor-pointer shrink-0 transition-colors"
                    >
                      <Minus className="w-4 h-4" />
                    </button>

                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      data-skip-press-tone="true"
                      value={notifPrefs.volume}
                      onChange={(e) => handleVolumeUpdate(Number(e.target.value), false)}
                      aria-label={t.profile.soundSettings.volumeLabel}
                      className="w-full h-2 rounded-full bg-slate-200 dark:bg-[#2A2A30] cursor-pointer accent-[var(--theme-accent)]"
                    />

                    <button
                      type="button"
                      data-skip-press-tone="true"
                      onClick={() => handleVolumeUpdate(notifPrefs.volume + 10, true)}
                      disabled={notifPrefs.volume >= 100}
                      aria-label={t.profile.soundSettings.volumeUpAria}
                      className="w-9 h-9 rounded-xl bg-white dark:bg-[#111113] border border-slate-200 dark:border-[#2A2A30] hover:bg-slate-100 dark:hover:bg-[#2A2A30] disabled:opacity-40 text-slate-800 dark:text-[#E4E6EB] flex items-center justify-center cursor-pointer shrink-0 transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* 4-Mode Segmented Selector */}
                <div className="space-y-2">
                  <p className="text-xs font-bold text-slate-800 dark:text-[#E4E6EB]">
                    {t.profile.soundSettings.modeHeading}
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 rounded-2xl bg-slate-100 dark:bg-[#0D0D10] border border-slate-200/80 dark:border-[#242429]">
                    {(
                      [
                        { id: 'only_tone' as NotificationMode, icon: Volume2 },
                        { id: 'only_vibrate' as NotificationMode, icon: Vibrate },
                        { id: 'tone_and_vibrate' as NotificationMode, icon: Bell },
                        { id: 'manual' as NotificationMode, icon: SlidersHorizontal },
                      ] as const
                    ).map((item) => {
                      const Icon = item.icon;
                      const isActive = notifPrefs.mode === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() =>
                            onUpdateNotifPrefs((prev) => ({ ...prev, mode: item.id }))
                          }
                          aria-pressed={isActive}
                          className={`min-h-[42px] px-2.5 py-2 rounded-xl text-[11px] sm:text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                            isActive
                              ? 'btn-royal-glow'
                              : 'text-slate-600 dark:text-[#B0B3B8] hover:bg-white/80 dark:hover:bg-[#1B1B1F]'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">
                            {t.profile.soundSettings.modes[item.id]}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-[#B0B3B8] px-1">
                    {t.profile.soundSettings.modeHints[notifPrefs.mode]}
                  </p>

                  <div className="flex items-start gap-2 px-3 py-2 rounded-xl bg-amber-50/80 dark:bg-amber-950/25 border border-amber-200/80 dark:border-amber-800/40 text-amber-800 dark:text-amber-300">
                    <Info className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                    <p className="text-[11px] leading-snug">
                      {t.profile.soundSettings.vibrationNote}
                    </p>
                  </div>
                </div>

                {/* Manual / Custom Category Toggles */}
                {notifPrefs.mode === 'manual' && (
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#1B1B1F]/70 border border-slate-200/80 dark:border-[#242429] space-y-2.5">
                    <p className="text-xs font-bold text-slate-900 dark:text-[#E4E6EB]">
                      {t.profile.soundSettings.customHeading}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {(
                        [
                          'messages',
                          'likes',
                          'comments',
                          'friendRequests',
                          'silentMute',
                        ] as const
                      ).map((catKey) => {
                        const checked = notifPrefs.customCategories[catKey];
                        const isSilentRow = catKey === 'silentMute';
                        return (
                          <button
                            key={catKey}
                            type="button"
                            onClick={() =>
                              onUpdateNotifPrefs((prev) => ({
                                ...prev,
                                customCategories: {
                                  ...prev.customCategories,
                                  [catKey]: !prev.customCategories[catKey],
                                },
                              }))
                            }
                            aria-pressed={checked}
                            className={`px-3 py-2.5 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                              isSilentRow && checked
                                ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-300 dark:border-amber-700/60'
                                : 'bg-white dark:bg-[#111113] border-slate-200/80 dark:border-[#242429] hover:bg-slate-50 dark:hover:bg-[#1B1B1F]'
                            }`}
                          >
                            <span className="text-xs font-semibold text-slate-800 dark:text-[#E4E6EB] flex items-center gap-1.5">
                              {isSilentRow && (
                                <BellOff className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                              )}
                              <span>{t.profile.soundSettings.customLabels[catKey]}</span>
                            </span>
                            <span
                              className={`w-9 h-5 rounded-full p-0.5 transition-colors flex items-center shrink-0 ${
                                checked
                                  ? isSilentRow
                                    ? 'bg-amber-500 justify-end'
                                    : 'bg-theme-accent justify-end'
                                  : 'bg-slate-300 dark:bg-[#2A2A30] justify-start'
                              }`}
                            >
                              <span className="w-4 h-4 rounded-full bg-white shadow-xs" />
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Notification Tone Selector */}
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#1B1B1F] border border-slate-200/70 dark:border-[#242429] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-9 h-9 rounded-xl bg-zinc-100 text-zinc-700 border border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700 flex items-center justify-center shrink-0">
                      <Music className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-[#E4E6EB]">
                        {t.profile.soundSettings.notifToneLabel}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-[#B0B3B8] truncate">
                        {useHindiLabels
                          ? getTonePreset(notifPrefs.notificationTone).nameHi
                          : getTonePreset(notifPrefs.notificationTone).nameEn}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTonePickerTarget('notification')}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-xl btn-royal-glow text-xs font-bold cursor-pointer shrink-0 whitespace-nowrap"
                  >
                    {t.profile.soundSettings.chooseToneBtn}
                  </button>
                </div>

                {/* Screen Press Tones Toggle + Tone Selector */}
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#1B1B1F] border border-slate-200/70 dark:border-[#242429] space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-9 h-9 rounded-xl bg-zinc-100 text-zinc-700 border border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700 flex items-center justify-center shrink-0">
                        <Smartphone className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-[#E4E6EB]">
                          {t.profile.soundSettings.screenPressTitle}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-[#B0B3B8]">
                          {t.profile.soundSettings.screenPressSub}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateNotifPrefs((prev) => ({
                          ...prev,
                          screenPressEnabled: !prev.screenPressEnabled,
                        }))
                      }
                      aria-pressed={notifPrefs.screenPressEnabled}
                      className={`w-11 h-6 rounded-full p-0.5 transition-colors flex items-center shrink-0 cursor-pointer ${
                        notifPrefs.screenPressEnabled
                          ? 'bg-theme-accent justify-end'
                          : 'bg-slate-300 dark:bg-[#2A2A30] justify-start'
                      }`}
                    >
                      <span className="w-5 h-5 rounded-full bg-white shadow-xs" />
                    </button>
                  </div>

                  <div className="pt-2.5 border-t border-slate-200/70 dark:border-[#2A2A30] flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-700 dark:text-[#E4E6EB]">
                        {t.profile.soundSettings.screenPressToneLabel}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-[#B0B3B8] truncate">
                        {useHindiLabels
                          ? getTonePreset(notifPrefs.screenPressTone).nameHi
                          : getTonePreset(notifPrefs.screenPressTone).nameEn}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setTonePickerTarget('press')}
                      className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-white dark:bg-[#111113] border border-slate-200 dark:border-[#2A2A30] hover:bg-slate-100 dark:hover:bg-[#2A2A30] text-slate-800 dark:text-[#E4E6EB] text-xs font-semibold cursor-pointer shrink-0 whitespace-nowrap"
                    >
                      {t.profile.soundSettings.chooseToneBtn}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 7. Data & Reset */}
          <div>
            <button
              type="button"
              onClick={() => toggleAccordion('data')}
              aria-expanded={openSection === 'data'}
              className="w-full min-h-[56px] px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-[#1B1B1F]/60 cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <RotateCcw className="w-4 h-4 text-slate-500" />
                <span className="text-sm font-bold text-slate-900 dark:text-[#E4E6EB]">
                  {t.profile.dataSectionTitle}
                </span>
              </div>
              <ChevronDown
                className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${
                  openSection === 'data' ? 'rotate-180' : ''
                }`}
              />
            </button>
            {openSection === 'data' && (
              <div className="px-4 pb-4 space-y-2.5">
                <p className="text-xs text-slate-600 dark:text-[#B0B3B8]">
                  {t.profile.dataSectionPrompt}
                </p>
                {confirmReset ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowResetWarningModal(true)}
                      className="min-h-[40px] px-4 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer transition-colors"
                    >
                      {t.profile.confirmResetBtn}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmReset(false);
                        setShowResetWarningModal(false);
                      }}
                      className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-[#1B1B1F] text-slate-700 dark:text-[#E4E6EB] text-xs font-semibold cursor-pointer"
                    >
                      {t.common.cancel}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="min-h-[40px] px-4 py-1.5 rounded-xl bg-slate-100 dark:bg-[#1B1B1F] hover:bg-red-50 dark:hover:bg-red-950/30 text-slate-800 dark:text-[#E4E6EB] hover:text-red-600 text-xs font-semibold cursor-pointer"
                  >
                    {t.profile.resetBtn}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Profile About Card — rendered strictly at the bottom of the Settings tab */}
      {isOwnProfile && subTab === 'settings' && (
        <>
          <ProfileAboutCard
            user={profileUser}
            canEdit={canShowOwnerControls}
            onEdit={canShowOwnerControls ? () => setIsPersonalModalOpen(true) : undefined}
            onSaveAbout={
              canShowOwnerControls
                ? (patch) => {
                    handleEditProfile(patch, profileUser.name);
                    onShowToast?.('Profile About updated ✓');
                  }
                : undefined
            }
          />

          {/* 24/7 In-App Help & Support Chat — right above Invite Friends */}
          <button
            type="button"
            onClick={() => setIsHelpSupportOpen(true)}
            className="w-full rounded-2xl bg-gradient-to-r from-[#1877F2] via-indigo-600 to-blue-700 text-white border border-white/25 shadow-md hover:shadow-lg transition-all active:scale-[0.99] cursor-pointer text-left px-4 py-3.5 flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-11 h-11 rounded-xl bg-white/20 backdrop-blur-md border border-white/30 flex items-center justify-center shrink-0">
                <Headphones className="w-5 h-5 text-white" />
              </span>
              <div className="min-w-0">
                <p className="font-display text-sm sm:text-base font-extrabold leading-snug truncate">
                  🎧 Help &amp; Support Chat
                </p>
                <p className="text-xs text-white/90 truncate">
                  24/7 Instant Assistant &amp; Direct Admin Support
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {userRepliedTicketsCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-emerald-400 text-slate-950 text-[10px] font-extrabold">
                  {userRepliedTicketsCount} Reply
                </span>
              )}
              <span className="px-3 py-1.5 rounded-full bg-white text-[#1877F2] text-xs font-extrabold shadow-xs whitespace-nowrap">
                Open Chat →
              </span>
            </div>
          </button>

          {/* Discreet Owner-Only Admin Control Panel (Unlocked for Faiyazul Ali) */}
          {isAppOwner && (
            <button
              type="button"
              onClick={() => setIsAdminControlOpen(true)}
              className="w-full rounded-2xl bg-slate-900 dark:bg-[#161619] hover:bg-slate-800 dark:hover:bg-[#1E1E24] text-white border border-slate-700/80 dark:border-[#303038] shadow-sm transition-all cursor-pointer text-left px-4 py-3 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-amber-400/15 border border-amber-400/35 flex items-center justify-center shrink-0">
                  <Shield className="w-4 h-4 text-amber-300" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-extrabold text-white truncate">
                    🛡️ Admin Control Panel
                  </p>
                  <p className="text-[11px] text-slate-300 truncate">
                    Tickets Inbox · Update Banner · Call Mode ({adminConfig.callMode === 'fallback' ? 'Fallback' : 'HD'})
                  </p>
                </div>
              </div>
              {openTicketsForOwnerCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-rose-500 text-white text-[11px] font-extrabold shrink-0">
                  {openTicketsForOwnerCount} Open
                </span>
              )}
            </button>
          )}

          {/* Invite Friends Showcase Card — strictly below About inside Settings */}
          <button
            type="button"
            onClick={() => setIsInviteModalOpen(true)}
            className="group relative w-full overflow-hidden rounded-2xl bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 invite-card-gradient-flow border border-white/30 shadow-lg shadow-purple-500/30 hover:shadow-xl hover:shadow-purple-500/45 transition-all duration-300 active:scale-95 cursor-pointer text-left"
          >
            {/* Ambient Warm Gold/Saffron & Indigo Halo Orbs */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -right-10 -top-10 w-36 h-36 rounded-full bg-amber-400/35 blur-2xl"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -left-8 -bottom-10 w-32 h-32 rounded-full bg-indigo-300/25 blur-2xl"
            />

            {/* Continuous Glossy Light Shimmer Sweep */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-1/2 invite-card-shimmer-sweep"
            />

            {/* Crisp Translucent Glass Inner Border */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset ring-white/25"
            />

            <div className="relative z-10 px-4 py-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3.5 min-w-0 flex-1">
                {/* Frosted Glass 3D Gift / Sparkle Circle */}
                <span className="relative w-12 h-12 rounded-full bg-white/20 backdrop-blur-md border border-white/40 shadow-[inset_0_1.5px_3px_rgba(255,255,255,0.65),0_6px_16px_rgba(15,23,42,0.28)] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform duration-300">
                  <Gift className="w-6 h-6 text-white drop-shadow-[0_2px_6px_rgba(251,191,36,0.75)]" />
                  <Sparkles className="w-4 h-4 text-amber-200 absolute -top-0.5 -right-0.5 drop-shadow-[0_0_6px_rgba(251,191,36,0.95)]" />
                </span>

                <div className="min-w-0 flex-1">
                  <p className="font-display text-sm sm:text-base font-extrabold text-white drop-shadow-[0_1px_2px_rgba(15,23,42,0.35)] leading-snug">
                    Invite Friends to Social India ✨
                  </p>
                  <p className="text-xs text-white/90 font-medium leading-snug mt-0.5 drop-shadow-[0_1px_1px_rgba(15,23,42,0.2)]">
                    Share the joy &amp; bring your friends together
                  </p>
                </div>
              </div>

              {/* Glossy White/Pearl Action Pill */}
              <span className="shrink-0 inline-flex items-center gap-1 px-3.5 py-2 rounded-full bg-gradient-to-b from-white via-white to-purple-50 text-indigo-700 font-display text-xs sm:text-sm font-extrabold shadow-[0_4px_14px_rgba(255,255,255,0.4),inset_0_1px_1px_rgba(255,255,255,1)] border border-white/80 group-hover:scale-105 group-hover:shadow-[0_6px_18px_rgba(255,255,255,0.55)] transition-all duration-200 whitespace-nowrap">
                Invite Now →
              </span>
            </div>
          </button>
        </>
      )}

      <HelpSupportChatModal
        isOpen={isHelpSupportOpen}
        user={profileUser}
        userTickets={myUserTickets}
        onClose={() => setIsHelpSupportOpen(false)}
        onRefreshTickets={async () => {
          await onRefreshSupportTickets?.(false);
        }}
        onCreateTicket={async (input) => {
          if (onCreateSupportTicket) {
            return onCreateSupportTicket(input);
          }
          const now = new Date().toISOString();
          return {
            id: `tkt_${Date.now()}`,
            userId: profileUser.id,
            userName: profileUser.name,
            userCity: profileUser.city,
            topic: input.topic,
            message: input.message,
            screenshotUrl: input.screenshotUrl,
            status: 'open',
            createdAt: now,
            updatedAt: now,
            replies: [],
          };
        }}
        onReplyTicket={async (ticketId, text) => {
          await onReplySupportTicket?.(ticketId, text, 'user');
        }}
        onShowToast={onShowToast}
      />

      {isAppOwner && (
        <AdminControlPanelModal
          isOpen={isAdminControlOpen}
          adminName={profileUser.name}
          config={adminConfig}
          tickets={supportTickets}
          onClose={() => setIsAdminControlOpen(false)}
          onRefreshTickets={async () => {
            await onRefreshSupportTickets?.(true);
          }}
          onUpdateConfig={async (patch) => {
            await onUpdateAdminConfig?.(patch);
          }}
          onReplyTicket={async (ticketId, text) => {
            await onReplySupportTicket?.(ticketId, text, 'admin');
          }}
          onUpdateTicketStatus={async (ticketId, status) => {
            await onUpdateSupportTicketStatus?.(ticketId, status);
          }}
          onShowToast={onShowToast}
        />
      )}

      <InviteFriendsModal
        isOpen={isInviteModalOpen}
        currentUserName={profileUser.name}
        friends={friends}
        onClose={() => setIsInviteModalOpen(false)}
        onShowToast={onShowToast}
      />

      <TonePickerModal
        isOpen={tonePickerTarget !== null}
        title={
          tonePickerTarget === 'press'
            ? t.profile.soundSettings.toneModalPressTitle
            : t.profile.soundSettings.toneModalNotifTitle
        }
        initialTone={
          tonePickerTarget === 'press'
            ? notifPrefs.screenPressTone
            : notifPrefs.notificationTone
        }
        previewIntensity={tonePickerTarget === 'press' ? 'press' : 'notification'}
        onClose={() => setTonePickerTarget(null)}
        onSaveTone={(nextTone: ToneId) => {
          onUpdateNotifPrefs((prev) =>
            tonePickerTarget === 'press'
              ? { ...prev, screenPressTone: nextTone }
              : { ...prev, notificationTone: nextTone }
          );
        }}
      />

      {canShowOwnerControls && (
        <PersonalDetailsModal
          isOpen={isPersonalModalOpen}
          user={profileUser}
          onClose={() => setIsPersonalModalOpen(false)}
          onSave={handleEditProfile}
        />
      )}

      {canShowOwnerControls && (
        <DirectMediaPostPreviewModal
          media={profileMediaToEdit}
          onClose={() => {
            if (profileMediaToEdit?.url.startsWith('blob:')) {
              URL.revokeObjectURL(profileMediaToEdit.url);
            }
            setProfileMediaToEdit(null);
          }}
          onPublish={handleProfilePostUpload}
          onOpenProEditor={onOpenProEditor}
        />
      )}

      <PhotoLightboxModal
        isOpen={isAvatarLightboxOpen}
        imageUrl={profileUser.avatarUrl ?? null}
        authorName={profileUser.name}
        caption={profileUser.bio}
        onClose={() => setIsAvatarLightboxOpen(false)}
      />

      {showResetWarningModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="resetWarningTitle"
            aria-describedby="resetWarningDesc"
            style={{ zIndex: 10010 }}
            className="fixed inset-0 z-[10010] flex items-center justify-center p-4"
          >
            <div
              onClick={() => setShowResetWarningModal(false)}
              aria-hidden="true"
              className="fixed inset-0 bg-slate-950/65 backdrop-blur-xs"
            />
            <div className="relative z-10 w-full max-w-sm bg-white dark:bg-[#111113] rounded-2xl border border-slate-200 dark:border-[#242429] p-5 shadow-2xl space-y-4">
              <div className="flex items-start gap-3">
                <span className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </span>
                <div className="min-w-0 space-y-1.5">
                  <h3
                    id="resetWarningTitle"
                    className="font-display text-base font-bold text-slate-900 dark:text-[#E4E6EB]"
                  >
                    Confirm Full Data Reset
                  </h3>
                  <p
                    id="resetWarningDesc"
                    className="text-xs sm:text-sm text-slate-600 dark:text-[#B0B3B8] leading-relaxed"
                  >
                    ⚠️ Warning: Are you sure you want to reset? This will permanently erase all your newly created posts, messages, and custom profile changes.
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowResetWarningModal(false)}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-slate-100 dark:bg-[#1B1B1F] hover:bg-slate-200 dark:hover:bg-[#2A2A30] text-slate-700 dark:text-[#E4E6EB] text-xs sm:text-sm font-semibold cursor-pointer transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onResetSampleData();
                    setShowResetWarningModal(false);
                    setConfirmReset(false);
                  }}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs sm:text-sm font-semibold cursor-pointer transition-colors"
                >
                  Yes, Reset Everything
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </section>
  );
}
// === END: PROFILE ===

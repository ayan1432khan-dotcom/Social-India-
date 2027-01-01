import { lazy, Suspense } from 'react';
const StudioEditorBridge = lazy(() => import('./studio-editor/StudioEditorBridge').then(m => ({ default: m.StudioEditorBridge })));
import { persistMediaAsset } from './utils/mediaPersistence';
import { ChangeEvent, FormEvent, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  BadgeCheck,
  Bell,
  Check,
  Film,
  Home,
  Loader2,
  Megaphone,
  MessageCircle,
  Moon,
  MoreVertical,
  Plus,
  Search,
  Send,
  ShoppingBag,
  Sun,
  User as UserIcon,
  Wrench,
  X,
} from 'lucide-react';
import { AppMenuSheet, CreateMenuSheet } from './components/BottomSheets';
import { BrandLogo } from './components/BrandLogo';
import { ChatView } from './components/ChatView';
import { CreatePostExtraMeta, CreatePostModal } from './components/CreatePostModal';
import {
  EmojiGifPicker,
  MediaAttachmentPreview,
  insertTextAtCursor,
} from './components/EmojiGifPicker';
import { FlatList, FlatListHandle } from './components/FlatList';
import { FollowGlassButton } from './components/FollowGlassButton';
import { FollowPeopleView } from './components/FollowPeopleView';
import { FriendsView } from './components/FriendsView';
import { GlobalOverlayAnimator } from './components/GlobalOverlayAnimator';
import { GlobalSearchOverlay } from './components/GlobalSearchOverlay';
import { GroupsView } from './components/GroupsView';
import { CameraModalMode, LiveCameraModal } from './components/LiveCameraModal';
import { LoginScreen } from './components/LoginScreen';
import { MarketView } from './components/MarketView';
import { PostCard } from './components/PostCard';
import { CapturedMediaPayload, PostComposer } from './components/PostComposer';
import { ProfileSubTab, ProfileView } from './components/ProfileView';
import {
  PullToRefreshIndicator,
  PullToRefreshIndicatorHandle,
} from './components/PullToRefreshIndicator';
import { ReelsView } from './components/ReelsView';
import {
  ShareBottomSheet,
  buildMarketSharePayload,
  buildPostSharePayload,
} from './components/ShareBottomSheet';
import { StoriesBar } from './components/StoriesBar';
import { UserAvatar } from './components/UserAvatar';
import { UserProfileView } from './components/UserProfileView';
import { ShareContext, ShareTarget } from './context/ShareContext';
import {
  COMMUNITY_SUGGESTED_PROFILES,
  DEFAULT_BIO,
  DEFAULT_USER_PASSWORD,
  INITIAL_FRIENDS,
  INITIAL_GROUPS,
  INITIAL_MARKET_ITEMS,
  INITIAL_NOTIFICATIONS,
  INITIAL_POSTS,
  INITIAL_REELS,
  INITIAL_STORIES,
  STORAGE_KEYS,
  buildRefreshedFeedPosts,
  buildRefreshedMarketItems,
  deriveUserId,
  deriveUsername,
  formatCurrentTime,
  formatINR,
  getDefaultSessions,
  loadStoredChatMessages,
  loadStoredDarkMode,
  loadStoredFriends,
  loadStoredGroups,
  loadStoredMarketItems,
  loadStoredNotificationPrefs,
  loadStoredNotifications,
  loadStoredPosts,
  loadStoredReels,
  loadStoredSessions,
  loadStoredStories,
  loadStoredUser,
  normalizeStoredChatMessages,
  normalizeStoredFriends,
  normalizeStoredGroups,
  normalizeStoredMarketItems,
  normalizeStoredNotifications,
  normalizeStoredPosts,
  normalizeStoredReels,
  normalizeStoredStories,
  normalizeStoredUser,
  persistAppStateSlice,
  safeSaveStorage,
  saveStoredNotificationPrefs,
  splitContactInfo,
} from './data/initialData';
import {
  applyThemeColorVariables,
  loadStoredThemeColor,
  saveStoredThemeColor,
} from './data/themeColors';
import { useLanguage } from './i18n/LanguageContext';
import {
  CHAT_RECYCLE_BIN_STORAGE_KEY,
  loadStoredChatRecycleBin,
  saveStoredChatRecycleBin,
} from './data/chatThemes';
import {
  ActiveSession,
  AdminControlConfig,
  ChatMessage,
  ChatMessageTranslation,
  Friend,
  GroupItem,
  MarketItem,
  MarketplaceChatContext,
  MediaAttachment,
  MediaVisualEdits,
  NotificationCategoryType,
  NotificationEventCategory,
  NotificationItem,
  NotificationPreferences,
  Post,
  ReactionType,
  RecycleBinMessageItem,
  ReelItem,
  StoryItem,
  SupportTicket,
  TabId,
  ThemeColorId,
  User,
} from './types';
import {
  createSupportTicket,
  fetchAdminConfigFromServer,
  fetchSupportTicketsFromServer,
  isOwnerAccount,
  loadStoredAdminConfig,
  loadStoredSupportTickets,
  replyToSupportTicket,
  updateAdminConfigOnServer,
  updateSupportTicketStatus,
} from './utils/supportAndAdminStore';
import {
  GALLERY_ACCEPT,
  IMAGE_ACCEPT,
  MAX_IMAGE_BYTES,
  MAX_VIDEO_BYTES,
  VIDEO_ACCEPT,
  isSupportedImageFile,
  isSupportedVideoFile,
} from './utils/cameraStream';
import { getDirectRoomIdForUsers } from './utils/chatRooms';
import { prewarmImageCache } from './utils/imageCache';
import {
  loadAllAppStateFromIndexedDB,
  removeAppStateFromIndexedDB,
} from './utils/mediaPersistence';
import {
  playTone,
  setMasterVolume,
  triggerNotificationFeedback,
  unlockAudioContext,
} from './utils/soundEngine';
import { formatPostTimestamp } from './utils/timeFormat';

const HOME_POSTS_PAGE_SIZE = 10;
const MAIN_SWIPE_TABS: TabId[] = ['home', 'reels', 'market', 'chat', 'profile'];

const getMainTabIndex = (tab: TabId): number => {
  if (tab === 'home' || tab === 'groups' || tab === 'friends') return 0;
  const idx = MAIN_SWIPE_TABS.indexOf(tab);
  return idx >= 0 ? idx : 0;
};

const triggerTabHaptic = () => {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(15);
    } catch {
      // Ignore browser vibration restrictions
    }
  }
};

const MUTED_CHATS_STORAGE_KEY = 'msa_muted_chats';
const BLOCKED_CHATS_STORAGE_KEY = 'msa_blocked_chats';

const loadStoredStringArray = (key: string): string[] => {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string')
      : [];
  } catch {
    return [];
  }
};

export default function App() {
  const { language, t } = useLanguage();
  const [user, setUser] = useState<User | null>(() => loadStoredUser());
  const [isDark, setIsDark] = useState<boolean>(() => loadStoredDarkMode());
  const [themeColor, setThemeColor] = useState<ThemeColorId>(() => loadStoredThemeColor());
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [profileSubTab, setProfileSubTab] = useState<ProfileSubTab>('posts');
  const [viewingProfileUser, setViewingProfileUser] = useState<string | null>(null);
  const [viewingProfileFromChat, setViewingProfileFromChat] = useState<boolean>(false);
  const [viewingProfileFollowBack, setViewingProfileFollowBack] = useState<boolean>(false);
  const [isFollowPeopleOpen, setIsFollowPeopleOpen] = useState<boolean>(false);
  const [chatRoomId, setChatRoomId] = useState<string>('community');
  const [marketplaceChatContext, setMarketplaceChatContext] =
    useState<MarketplaceChatContext | null>(null);
  const [focusedMarketItemId, setFocusedMarketItemId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // === START: NOTIFICATION ROUTING ===
  const [focusedPostDetail, setFocusedPostDetail] = useState<{
    postId: number;
    openComments: boolean;
  } | null>(null);
  const [focusedPostCommentDraft, setFocusedPostCommentDraft] = useState('');
  const [pendingReelId, setPendingReelId] = useState<number | string | null>(null);
  const [pendingStoryId, setPendingStoryId] = useState<string | null>(null);
  // === END: NOTIFICATION ROUTING ===

  const [cameraModalMode, setCameraModalMode] = useState<CameraModalMode | null>(null);
  const [cameraTarget, setCameraTarget] = useState<'post' | 'story'>('post');
  const [capturedPostPhoto, setCapturedPostPhoto] =
    useState<CapturedMediaPayload | null>(null);
  const [capturedPostVideo, setCapturedPostVideo] =
    useState<CapturedMediaPayload | null>(null);
  const [pendingStoryPhoto, setPendingStoryPhoto] = useState<string | null>(null);
  const [pendingStoryFile, setPendingStoryFile] = useState<Blob | File | null>(null);
  const [pendingStoryMediaType, setPendingStoryMediaType] = useState<'image' | 'video'>(
    'image'
  );
  const [pendingReelVideoUrl, setPendingReelVideoUrl] = useState<string | null>(null);
  const [pendingReelVideoFile, setPendingReelVideoFile] = useState<Blob | File | null>(null);
  const [studioEditorPayload, setStudioEditorPayload] = useState<{ src: string | null; file: Blob | File | null; type: 'image' | 'video'; mode: 'post' | 'story'; caption?: string; targetTab?: 'home' | 'reels' } | null>(null);
  useEffect(() => {
    const onDocChange = (e: Event) => {
      if (activeTab === 'market' || activeTab === 'chat' || studioEditorPayload) return;
      const input = e.target as HTMLInputElement | null;
      if (!input || input.tagName !== 'INPUT' || input.type !== 'file') return;
      if (input.closest('[data-no-studio-editor]')) return;
      const file = input.files?.[0];
      if (!file) return;
      const isVid = file.type.startsWith('video/') || /\.(mp4|webm|mov|m4v|mkv)$/i.test(file.name);
      const isImg = !isVid && (file.type.startsWith('image/') || /\.(jpg|jpeg|png|webp|gif|heic)$/i.test(file.name));
      if (!isImg && !isVid) return;
      e.stopImmediatePropagation();
      const url = URL.createObjectURL(file);
      const isStory = (input.id === 'storyPhotoInput' || input.id === 'storiesBarGalleryInput') || Boolean(input.closest('[data-story-composer]')) || Boolean(input.closest('[aria-label*="Story" i], [aria-label*="स्टोरी"]'));
      const targetTab = input.id === 'reelVideoInput' || activeTab === 'reels' ? 'reels' : 'home';
      setIsCreatePostModalOpen(false);
      setStudioEditorPayload({ src: url, file, type: isVid ? 'video' : 'image', mode: isStory ? 'story' : 'post', targetTab });
      input.value = '';
    };
    const onCustomOpenEditor = (ev: Event) => {
      const detail = (ev as CustomEvent).detail;
      if (detail?.src) {
        setIsCreatePostModalOpen(false);
        setStudioEditorPayload(detail);
      }
    };
    document.addEventListener('change', onDocChange, true);
    window.addEventListener('socialindia:open-studio-editor', onCustomOpenEditor);
    return () => {
      document.removeEventListener('change', onDocChange, true);
      window.removeEventListener('socialindia:open-studio-editor', onCustomOpenEditor);
    };
  }, [activeTab, studioEditorPayload]);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isCreateSheetOpen, setIsCreateSheetOpen] = useState(false);
  const [isCreatePostModalOpen, setIsCreatePostModalOpen] = useState(false);
  const [isMenuSheetOpen, setIsMenuSheetOpen] = useState(false);
  const [sharingTarget, setSharingTarget] = useState<ShareTarget | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isRefreshingFeed, setIsRefreshingFeed] = useState(false);
  const [visibleHomePostCount, setVisibleHomePostCount] = useState<number>(HOME_POSTS_PAGE_SIZE);

  const [posts, setPosts] = useState<Post[]>(() => loadStoredPosts());
  const [reels, setReels] = useState<ReelItem[]>(() => loadStoredReels());
  const [marketItems, setMarketItems] = useState<MarketItem[]>(() =>
    loadStoredMarketItems()
  );
  const [groups, setGroups] = useState<GroupItem[]>(() => loadStoredGroups());
  const [stories, setStories] = useState<StoryItem[]>(() => loadStoredStories());
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(() =>
    loadStoredChatMessages()
  );
  // === START: CHAT ===
  const [chatRecycleBin, setChatRecycleBin] = useState<RecycleBinMessageItem[]>(() =>
    loadStoredChatRecycleBin()
  );
  // === END: CHAT ===
  const [friends, setFriends] = useState<Friend[]>(() => loadStoredFriends());
  const [notifications, setNotifications] = useState<NotificationItem[]>(() =>
    loadStoredNotifications()
  );
  const [notifPrefs, setNotifPrefs] = useState<NotificationPreferences>(() =>
    loadStoredNotificationPrefs()
  );
  const [mutedChatRooms, setMutedChatRooms] = useState<string[]>(() =>
    loadStoredStringArray(MUTED_CHATS_STORAGE_KEY)
  );
  const [blockedChatUsers, setBlockedChatUsers] = useState<string[]>(() =>
    loadStoredStringArray(BLOCKED_CHATS_STORAGE_KEY)
  );
  const [sessions, setSessions] = useState<ActiveSession[]>(() =>
    loadStoredSessions(user?.city)
  );
  const [adminConfig, setAdminConfig] = useState<AdminControlConfig>(() =>
    loadStoredAdminConfig()
  );
  const [supportTickets, setSupportTickets] = useState<SupportTicket[]>(() =>
    loadStoredSupportTickets()
  );
  const [isBannerDismissedForSession, setIsBannerDismissedForSession] =
    useState(false);
  const [isIdbHydrated, setIsIdbHydrated] = useState(false);

  const PULL_REFRESH_THRESHOLD = 68;
  const broadcastRef = useRef<BroadcastChannel | null>(null);
  const notifPrefsRef = useRef<NotificationPreferences>(notifPrefs);
  const notifyMasterRef = useRef<boolean>(user?.notifyInteractions !== false);
  const mutedChatRoomsRef = useRef<string[]>(mutedChatRooms);
  const blockedChatUsersRef = useRef<string[]>(blockedChatUsers);
  const userRef = useRef<User | null>(user);
  const friendsRef = useRef<Friend[]>(friends);
  const postsRef = useRef<Post[]>(posts);
  const marketItemsRef = useRef<MarketItem[]>(marketItems);
  const reelsRef = useRef<ReelItem[]>(reels);
  const groupsRef = useRef<GroupItem[]>(groups);
  const storiesRef = useRef<StoryItem[]>(stories);
  const chatMessagesRef = useRef<ChatMessage[]>(chatMessages);
  const chatRecycleBinRef = useRef<RecycleBinMessageItem[]>(chatRecycleBin);
  const notificationsRef = useRef<NotificationItem[]>(notifications);
  const sessionsRef = useRef<ActiveSession[]>(sessions);
  const mountSnapshotRef = useRef({
    user,
    posts,
    reels,
    marketItems,
    groups,
    stories,
    chatMessages,
    chatRecycleBin,
    friends,
    notifications,
    sessions,
    mutedChatRooms,
    blockedChatUsers,
  });
  const pullDistanceRef = useRef<number>(0);
  const isRefreshingFeedRef = useRef<boolean>(false);
  const canPullRefreshRef = useRef<boolean>(false);
  const justNowLabelRef = useRef<string>(t.common.justNow);
  const tRef = useRef(t);
  const ptrIndicatorRef = useRef<PullToRefreshIndicatorHandle | null>(null);
  const pullRefreshWrapperRef = useRef<HTMLDivElement | null>(null);
  const executeRefreshRef = useRef<(() => Promise<void>) | null>(null);
  const activeTabRef = useRef<TabId>(activeTab);
  const canTabSwipeRef = useRef<boolean>(false);
  const swipeContainerRef = useRef<HTMLDivElement | null>(null);
  const swipeContentRef = useRef<HTMLDivElement | null>(null);
  const mobileNavIndicatorRef = useRef<HTMLDivElement | null>(null);
  const desktopNavRef = useRef<HTMLElement | null>(null);
  const desktopNavIndicatorRef = useRef<HTMLDivElement | null>(null);
  const pendingTabSlideRef = useRef<{ startOffsetPct: number } | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const homeScrollYRef = useRef<number>(0);
  const homeFlatListRef = useRef<FlatListHandle | null>(null);
  const composerRef = useRef<HTMLTextAreaElement | null>(null);
  const studioPhotoInputRef = useRef<HTMLInputElement | null>(null);
  const storyPhotoInputRef = useRef<HTMLInputElement | null>(null);
  const reelVideoInputRef = useRef<HTMLInputElement | null>(null);
  const focusedPostCommentInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  useEffect(() => {
    friendsRef.current = friends;
  }, [friends]);

  useEffect(() => {
    postsRef.current = posts;
  }, [posts]);

  useEffect(() => {
    marketItemsRef.current = marketItems;
  }, [marketItems]);

  useEffect(() => {
    reelsRef.current = reels;
  }, [reels]);

  useEffect(() => {
    groupsRef.current = groups;
  }, [groups]);

  useEffect(() => {
    storiesRef.current = stories;
  }, [stories]);

  useEffect(() => {
    chatMessagesRef.current = chatMessages;
  }, [chatMessages]);

  useEffect(() => {
    chatRecycleBinRef.current = chatRecycleBin;
  }, [chatRecycleBin]);

  useEffect(() => {
    notificationsRef.current = notifications;
  }, [notifications]);

  useEffect(() => {
    sessionsRef.current = sessions;
  }, [sessions]);

  // Hydrate full persistent app state from SocialIndiaDB (IndexedDB) on startup
  useEffect(() => {
    let active = true;
    void loadAllAppStateFromIndexedDB()
      .then((idbMap) => {
        if (!active) return;
        const snap = mountSnapshotRef.current;

        if (
          idbMap[STORAGE_KEYS.USER] !== undefined &&
          userRef.current === snap.user
        ) {
          const restoredUser = normalizeStoredUser(idbMap[STORAGE_KEYS.USER]);
          if (restoredUser) setUser(restoredUser);
        }
        if (
          Array.isArray(idbMap[STORAGE_KEYS.SESSIONS]) &&
          sessionsRef.current === snap.sessions
        ) {
          setSessions(idbMap[STORAGE_KEYS.SESSIONS] as ActiveSession[]);
        }
        if (
          Array.isArray(idbMap[STORAGE_KEYS.POSTS]) &&
          postsRef.current === snap.posts &&
          !studioEditorPayload
        ) {
          setPosts((current) => {
            if (current.length > snap.posts.length) return current;
            return normalizeStoredPosts(idbMap[STORAGE_KEYS.POSTS]);
          });
        }
        if (
          Array.isArray(idbMap[STORAGE_KEYS.REELS]) &&
          reelsRef.current === snap.reels
        ) {
          setReels(normalizeStoredReels(idbMap[STORAGE_KEYS.REELS]));
        }
        if (
          Array.isArray(idbMap[STORAGE_KEYS.MARKET]) &&
          marketItemsRef.current === snap.marketItems
        ) {
          setMarketItems(normalizeStoredMarketItems(idbMap[STORAGE_KEYS.MARKET]));
        }
        if (
          Array.isArray(idbMap[STORAGE_KEYS.GROUPS]) &&
          groupsRef.current === snap.groups
        ) {
          setGroups(normalizeStoredGroups(idbMap[STORAGE_KEYS.GROUPS]));
        }
        if (
          Array.isArray(idbMap[STORAGE_KEYS.STORIES]) &&
          storiesRef.current === snap.stories
        ) {
          setStories(normalizeStoredStories(idbMap[STORAGE_KEYS.STORIES]));
        }
        if (
          Array.isArray(idbMap[STORAGE_KEYS.CHAT]) &&
          chatMessagesRef.current === snap.chatMessages
        ) {
          setChatMessages(normalizeStoredChatMessages(idbMap[STORAGE_KEYS.CHAT]));
        }
        if (
          Array.isArray(idbMap[CHAT_RECYCLE_BIN_STORAGE_KEY]) &&
          chatRecycleBinRef.current === snap.chatRecycleBin
        ) {
          setChatRecycleBin(
            idbMap[CHAT_RECYCLE_BIN_STORAGE_KEY] as RecycleBinMessageItem[]
          );
        }
        if (
          Array.isArray(idbMap[STORAGE_KEYS.FRIENDS]) &&
          friendsRef.current === snap.friends
        ) {
          setFriends(normalizeStoredFriends(idbMap[STORAGE_KEYS.FRIENDS]));
        }
        if (
          Array.isArray(idbMap[STORAGE_KEYS.NOTIFICATIONS]) &&
          notificationsRef.current === snap.notifications
        ) {
          setNotifications(
            normalizeStoredNotifications(idbMap[STORAGE_KEYS.NOTIFICATIONS])
          );
        }
        if (
          Array.isArray(idbMap[MUTED_CHATS_STORAGE_KEY]) &&
          mutedChatRoomsRef.current === snap.mutedChatRooms
        ) {
          setMutedChatRooms(
            idbMap[MUTED_CHATS_STORAGE_KEY].filter(
              (x): x is string => typeof x === 'string'
            )
          );
        }
        if (
          Array.isArray(idbMap[BLOCKED_CHATS_STORAGE_KEY]) &&
          blockedChatUsersRef.current === snap.blockedChatUsers
        ) {
          setBlockedChatUsers(
            idbMap[BLOCKED_CHATS_STORAGE_KEY].filter(
              (x): x is string => typeof x === 'string'
            )
          );
        }
      })
      .finally(() => {
        if (active) setIsIdbHydrated(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    justNowLabelRef.current = t.common.justNow;
    tRef.current = t;
  }, [t]);

  useEffect(() => {
    let active = true;
    const syncAdminAndTickets = async () => {
      const cfg = await fetchAdminConfigFromServer();
      if (!active) return;
      setAdminConfig((prev) => {
        if (prev.updatedAt !== cfg.updatedAt) {
          setIsBannerDismissedForSession(false);
        }
        return cfg;
      });
      if (user) {
        const list = await fetchSupportTicketsFromServer({
          admin: isOwnerAccount(user),
          userId: user.id,
          userName: user.name,
        });
        if (active) setSupportTickets(list);
      }
    };
    void syncAdminAndTickets();
    const interval = window.setInterval(() => {
      void syncAdminAndTickets();
    }, 15000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [user]);

  const handleRefreshSupportTickets = useCallback(
    async (adminMode: boolean) => {
      if (!user) return;
      const list = await fetchSupportTicketsFromServer({
        admin: adminMode && isOwnerAccount(user),
        userId: user.id,
        userName: user.name,
      });
      setSupportTickets(list);
    },
    [user]
  );

  const handleCreateSupportTicket = useCallback(
    async (input: { topic: string; message: string; screenshotUrl?: string }) => {
      const created = await createSupportTicket({
        userId: user?.id || 'guest',
        userName: user?.name || 'Social India User',
        userCity: user?.city || '',
        topic: input.topic,
        message: input.message,
        screenshotUrl: input.screenshotUrl,
      });
      setSupportTickets((prev) => [
        created,
        ...prev.filter((item) => item.id !== created.id),
      ]);
      return created;
    },
    [user]
  );

  const handleReplySupportTicket = useCallback(
    async (ticketId: string, text: string, senderRole: 'user' | 'admin') => {
      const updated = await replyToSupportTicket({
        ticketId,
        text,
        senderRole,
        senderName:
          senderRole === 'admin'
            ? `${user?.name || 'Faiyazul Ali'} (Admin)`
            : user?.name || 'User',
      });
      if (updated) {
        setSupportTickets((prev) =>
          prev.map((item) => (item.id === updated.id ? updated : item))
        );
      }
    },
    [user]
  );

  const handleUpdateSupportTicketStatus = useCallback(
    async (ticketId: string, status: SupportTicket['status']) => {
      const updated = await updateSupportTicketStatus(ticketId, status);
      if (updated) {
        setSupportTickets((prev) =>
          prev.map((item) => (item.id === updated.id ? updated : item))
        );
      }
    },
    []
  );

  const handleUpdateAdminConfig = useCallback(
    async (patch: Partial<AdminControlConfig>) => {
      const next = await updateAdminConfigOnServer(patch);
      setAdminConfig(next);
      setIsBannerDismissedForSession(false);
    },
    []
  );

  useEffect(() => {
    mutedChatRoomsRef.current = mutedChatRooms;
    if (!isIdbHydrated) return;
    persistAppStateSlice(MUTED_CHATS_STORAGE_KEY, mutedChatRooms);
  }, [mutedChatRooms, isIdbHydrated]);

  useEffect(() => {
    blockedChatUsersRef.current = blockedChatUsers;
    if (!isIdbHydrated) return;
    persistAppStateSlice(BLOCKED_CHATS_STORAGE_KEY, blockedChatUsers);
  }, [blockedChatUsers, isIdbHydrated]);

  useEffect(() => {
    activeTabRef.current = activeTab;
    const inPersonalChat =
      activeTab === 'chat' &&
      chatRoomId !== 'community' &&
      viewingProfileUser === null &&
      !isFollowPeopleOpen;
    const isModalFree =
      Boolean(user) &&
      viewingProfileUser === null &&
      !isFollowPeopleOpen &&
      cameraModalMode === null &&
      sharingTarget === null &&
      focusedPostDetail === null &&
      !isCreateSheetOpen &&
      !isCreatePostModalOpen &&
      !isMenuSheetOpen &&
      !isSearchOpen;

    canPullRefreshRef.current = isModalFree;
    canTabSwipeRef.current = isModalFree && !inPersonalChat;
  }, [
    user,
    activeTab,
    chatRoomId,
    viewingProfileUser,
    isFollowPeopleOpen,
    cameraModalMode,
    sharingTarget,
    focusedPostDetail,
    isCreateSheetOpen,
    isCreatePostModalOpen,
    isMenuSheetOpen,
    isSearchOpen,
  ]);

  useEffect(() => {
    notifPrefsRef.current = notifPrefs;
    setMasterVolume(notifPrefs.volume);
    saveStoredNotificationPrefs(notifPrefs);
  }, [notifPrefs]);

  useEffect(() => {
    notifyMasterRef.current = user?.notifyInteractions !== false;
  }, [user?.notifyInteractions]);

  useEffect(() => {
    let lastFeedbackAt = 0;
    const handleGlobalPointerDown = (e: PointerEvent) => {
      // Unlock/resume single shared AudioContext on the very first screen tap
      unlockAudioContext();

      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.closest('[data-skip-press-tone="true"]')) return;

      const interactive = target.closest(
        'button, a, [role="button"], input, select, summary'
      ) as HTMLElement | null;
      if (!interactive) return;

      if (
        (interactive as HTMLButtonElement | HTMLInputElement | HTMLSelectElement).disabled ||
        interactive.getAttribute('aria-disabled') === 'true'
      ) {
        return;
      }

      const now = Date.now();
      if (now - lastFeedbackAt < 45) return;
      lastFeedbackAt = now;

      const prefs = notifPrefsRef.current;
      const soundAllowedByMode =
        prefs.mode === 'only_tone' ||
        prefs.mode === 'tone_and_vibrate' ||
        (prefs.mode === 'manual' && !prefs.customCategories.silentMute);

      const vibrateAllowedByMode =
        prefs.mode === 'only_vibrate' ||
        prefs.mode === 'tone_and_vibrate' ||
        (prefs.mode === 'manual' &&
          !prefs.customCategories.silentMute &&
          prefs.screenPressEnabled);

      if (
        prefs.screenPressEnabled &&
        prefs.screenPressTone !== 'none' &&
        soundAllowedByMode &&
        prefs.volume > 0
      ) {
        playTone(prefs.screenPressTone, 'press', prefs.volume);
      }

      // Call navigator.vibrate synchronously inside pointerdown for Android Chrome
      const skipPressVibrate = Boolean(
        target.closest('[data-skip-press-vibrate="true"]')
      );
      if (
        !skipPressVibrate &&
        vibrateAllowedByMode &&
        typeof navigator !== 'undefined' &&
        typeof navigator.vibrate === 'function'
      ) {
        try {
          navigator.vibrate(35);
        } catch {
          // Ignore browser vibration restrictions
        }
      }
    };

    window.addEventListener('pointerdown', handleGlobalPointerDown, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', handleGlobalPointerDown);
    };
  }, []);

  const isLoggedIn = Boolean(user);

  // Smooth horizontal slide-in transition when switching between tabs
  useLayoutEffect(() => {
    if (!isLoggedIn || viewingProfileUser !== null) {
      pendingTabSlideRef.current = null;
      return;
    }

    const slideSpec = pendingTabSlideRef.current;
    pendingTabSlideRef.current = null;
    const contentEl = swipeContentRef.current;
    if (!slideSpec || !contentEl) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion || typeof contentEl.animate !== 'function') {
      return;
    }

    const anim = contentEl.animate(
      [
        {
          transform: `translate3d(${slideSpec.startOffsetPct}%, 0, 0)`,
          opacity: 0.72,
        },
        {
          transform: 'translate3d(0, 0, 0)',
          opacity: 1,
        },
      ],
      {
        duration: 260,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
        fill: 'none',
      }
    );

    return () => {
      anim.cancel();
    };
  }, [activeTab, isLoggedIn, viewingProfileUser]);

  // Keep Desktop active underline bar smoothly aligned on tab / language / resize changes
  useLayoutEffect(() => {
    if (!isLoggedIn) return;
    const syncDesktopIndicator = () => {
      const nav = desktopNavRef.current;
      const indicator = desktopNavIndicatorRef.current;
      if (!nav || !indicator) return;
      const activeIdx = getMainTabIndex(activeTabRef.current);
      const activeBtn = nav.querySelector<HTMLButtonElement>(
        `[data-desktop-nav-idx="${activeIdx}"]`
      );
      if (!activeBtn) return;
      indicator.style.width = `${activeBtn.offsetWidth}px`;
      indicator.style.transform = `translate3d(${activeBtn.offsetLeft}px, 0, 0)`;
    };

    syncDesktopIndicator();
    window.addEventListener('resize', syncDesktopIndicator);
    return () => {
      window.removeEventListener('resize', syncDesktopIndicator);
    };
  }, [activeTab, chatRoomId, viewingProfileUser, isFollowPeopleOpen, isLoggedIn, language, user?.name]);

  // 60fps Horizontal Swipe Navigation across the 5 main top tabs with synced underline & haptic snap
  useEffect(() => {
    const container = swipeContainerRef.current;
    if (!isLoggedIn || !container) return;

    let startX = 0;
    let startY = 0;
    let lastX = 0;
    let lastTime = 0;
    let velocityX = 0;
    let isCandidate = false;
    let isLockedHorizontal = false;
    // === START: STORE ===
    let startedOnMarketPhoto = false;
    let currentDy = 0;
    // === END: STORE ===
    let currentDx = 0;
    let rafId: number | null = null;
    let settleTimer: number | null = null;

    const shouldIgnoreSwipeTarget = (target: HTMLElement | null): boolean => {
      if (!target) return true;
      if (
        target.closest(
          'input, textarea, select, [contenteditable="true"], .leaflet-container, [data-no-tab-swipe="true"], [role="dialog"], [aria-modal="true"]'
        )
      ) {
        return true;
      }

      // === START: STORE ===
      if (target.closest('[data-market-photo-swipe="true"]')) {
        return false;
      }
      // === END: STORE ===

      let el: HTMLElement | null = target;
      while (el && el !== container && el !== document.body) {
        const style = window.getComputedStyle(el);
        const overflowX = style.overflowX;
        if (
          (overflowX === 'auto' || overflowX === 'scroll') &&
          el.scrollWidth > el.clientWidth + 4
        ) {
          return true;
        }
        el = el.parentElement;
      }
      return false;
    };

    const getEffectiveDrag = (rawDx: number, activeIdx: number) => {
      const atLeftBoundary = activeIdx === 0 && rawDx > 0;
      const atRightBoundary =
        activeIdx === MAIN_SWIPE_TABS.length - 1 && rawDx < 0;
      const containerWidth = Math.max(container.clientWidth, 320);
      const damped =
        atLeftBoundary || atRightBoundary ? rawDx * 0.24 : rawDx * 0.92;
      const maxDrag = containerWidth * 0.85;
      const clampedDx = Math.max(-maxDrag, Math.min(maxDrag, damped));
      const progressDelta = Math.max(
        -0.95,
        Math.min(0.95, -clampedDx / containerWidth)
      );
      return { clampedDx, progressDelta };
    };

    const flushDragFrame = () => {
      rafId = null;
      const contentEl = swipeContentRef.current;
      if (!contentEl) return;
      const activeIdx = getMainTabIndex(activeTabRef.current);
      const { clampedDx, progressDelta } = getEffectiveDrag(currentDx, activeIdx);

      contentEl.style.transition = 'none';
      contentEl.style.willChange = 'transform, opacity';
      contentEl.style.transform = `translate3d(${clampedDx.toFixed(1)}px, 0, 0)`;
      contentEl.style.opacity = `${Math.max(0.76, 1 - Math.abs(progressDelta) * 0.26).toFixed(3)}`;

      const mobileIndicator = mobileNavIndicatorRef.current;
      if (mobileIndicator) {
        mobileIndicator.style.transition = 'none';
        mobileIndicator.style.transform = `translate3d(${((activeIdx + progressDelta) * 100).toFixed(2)}%, 0, 0)`;
      }
    };

    const resetVisualStateSpring = (activeIdx: number) => {
      const contentEl = swipeContentRef.current;
      const mobileIndicator = mobileNavIndicatorRef.current;

      if (contentEl) {
        contentEl.style.transition =
          'transform 280ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease';
        contentEl.style.transform = 'translate3d(0, 0, 0)';
        contentEl.style.opacity = '1';
      }

      if (mobileIndicator) {
        mobileIndicator.style.transition =
          'transform 280ms cubic-bezier(0.22, 1, 0.36, 1)';
        mobileIndicator.style.transform = `translate3d(${activeIdx * 100}%, 0, 0)`;
      }

      if (settleTimer !== null) window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(() => {
        if (swipeContentRef.current) {
          swipeContentRef.current.style.transition = '';
          swipeContentRef.current.style.transform = '';
          swipeContentRef.current.style.opacity = '';
          swipeContentRef.current.style.willChange = 'auto';
        }
        if (mobileNavIndicatorRef.current) {
          mobileNavIndicatorRef.current.style.transition = '';
        }
      }, 290);
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (
        !canTabSwipeRef.current ||
        isRefreshingFeedRef.current ||
        pullDistanceRef.current > 4 ||
        e.touches.length !== 1
      ) {
        isCandidate = false;
        isLockedHorizontal = false;
        startedOnMarketPhoto = false;
        return;
      }

      const targetEl = e.target as HTMLElement | null;
      if (shouldIgnoreSwipeTarget(targetEl)) {
        isCandidate = false;
        isLockedHorizontal = false;
        startedOnMarketPhoto = false;
        return;
      }

      if (settleTimer !== null) {
        window.clearTimeout(settleTimer);
        settleTimer = null;
      }

      const touch = e.touches[0];
      startX = touch.clientX;
      startY = touch.clientY;
      lastX = touch.clientX;
      lastTime = performance.now();
      velocityX = 0;
      currentDx = 0;
      currentDy = 0;
      // === START: STORE ===
      startedOnMarketPhoto = Boolean(
        targetEl?.closest('[data-market-photo-swipe="true"]')
      );
      // === END: STORE ===
      isCandidate = true;
      isLockedHorizontal = false;
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!isCandidate || e.touches.length !== 1) return;

      if (
        pullDistanceRef.current > 4 ||
        isRefreshingFeedRef.current ||
        document.documentElement.dataset.reactionPickerActive === 'true'
      ) {
        isCandidate = false;
        startedOnMarketPhoto = false;
        if (isLockedHorizontal) {
          isLockedHorizontal = false;
          resetVisualStateSpring(getMainTabIndex(activeTabRef.current));
        }
        return;
      }

      const touch = e.touches[0];
      const dx = touch.clientX - startX;
      const dy = touch.clientY - startY;

      if (!isLockedHorizontal) {
        if (Math.abs(dx) < 12 && Math.abs(dy) < 12) return;

        // Yield cleanly to vertical scrolling & Home pull-to-refresh
        if (startedOnMarketPhoto) {
          // === START: STORE ===
          if (Math.abs(dy) > Math.abs(dx)) {
            isCandidate = false;
            startedOnMarketPhoto = false;
            return;
          }

          if (Math.abs(dx) >= 12 && Math.abs(dx) > Math.abs(dy) * 1.5) {
            isLockedHorizontal = true;
          } else {
            return;
          }
          // === END: STORE ===
        } else {
          if (Math.abs(dy) >= Math.abs(dx) * 0.85) {
            isCandidate = false;
            return;
          }

          if (Math.abs(dx) >= 12 && Math.abs(dx) > Math.abs(dy) * 1.25) {
            isLockedHorizontal = true;
          } else {
            return;
          }
        }
      }

      if (e.cancelable) {
        e.preventDefault();
      }

      const now = performance.now();
      const dt = now - lastTime;
      if (dt > 4) {
        velocityX = (touch.clientX - lastX) / dt;
        lastX = touch.clientX;
        lastTime = now;
      }
      currentDx = dx;
      currentDy = dy;

      if (rafId === null) {
        rafId = window.requestAnimationFrame(flushDragFrame);
      }
    };

    const handleTouchEndOrCancel = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }

      if (!isLockedHorizontal) {
        isCandidate = false;
        startedOnMarketPhoto = false;
        return;
      }

      const wasMarketPhotoSwipe = startedOnMarketPhoto;
      isCandidate = false;
      isLockedHorizontal = false;
      startedOnMarketPhoto = false;

      const activeIdx = getMainTabIndex(activeTabRef.current);
      const containerWidth = Math.max(container.clientWidth, 320);
      const distanceThreshold = Math.min(88, containerWidth * 0.22);
      const flickThreshold = 0.35;
      // === START: STORE ===
      const marketHorizontalDominant =
        !wasMarketPhotoSwipe || Math.abs(currentDx) > Math.abs(currentDy) * 1.5;
      const swipedNext =
        marketHorizontalDominant &&
        ((wasMarketPhotoSwipe ? currentDx < -45 : currentDx <= -distanceThreshold) ||
          velocityX <= -flickThreshold) &&
        currentDx < -18;
      const swipedPrev =
        marketHorizontalDominant &&
        ((wasMarketPhotoSwipe ? currentDx > 45 : currentDx >= distanceThreshold) ||
          velocityX >= flickThreshold) &&
        currentDx > 18;
      // === END: STORE ===

      const targetIdx = swipedNext
        ? activeIdx + 1
        : swipedPrev
        ? activeIdx - 1
        : activeIdx;

      if (
        targetIdx !== activeIdx &&
        targetIdx >= 0 &&
        targetIdx < MAIN_SWIPE_TABS.length
      ) {
        // Trigger subtle crisp keypad micro-vibration the exact moment a swipe snaps
        triggerTabHaptic();

        const mobileIndicator = mobileNavIndicatorRef.current;
        if (mobileIndicator) {
          mobileIndicator.style.transition =
            'transform 280ms cubic-bezier(0.22, 1, 0.36, 1)';
          mobileIndicator.style.transform = `translate3d(${targetIdx * 100}%, 0, 0)`;
        }

        if (swipeContentRef.current) {
          swipeContentRef.current.style.transition = '';
          swipeContentRef.current.style.transform = '';
          swipeContentRef.current.style.opacity = '';
          swipeContentRef.current.style.willChange = 'auto';
        }

        const directionRight = targetIdx > activeIdx;
        pendingTabSlideRef.current = {
          startOffsetPct: directionRight ? 36 : -36,
        };
        setViewingProfileUser(null);
        setActiveTab(MAIN_SWIPE_TABS[targetIdx]);
        window.scrollTo({ top: 0, behavior: 'auto' });

        settleTimer = window.setTimeout(() => {
          if (mobileNavIndicatorRef.current) {
            mobileNavIndicatorRef.current.style.transition = '';
          }
        }, 290);
      } else {
        resetVisualStateSpring(activeIdx);
      }

      currentDx = 0;
      currentDy = 0;
      velocityX = 0;
    };

    container.addEventListener('touchstart', handleTouchStart, { passive: true });
    container.addEventListener('touchmove', handleTouchMove, { passive: false });
    container.addEventListener('touchend', handleTouchEndOrCancel, {
      passive: true,
    });
    container.addEventListener('touchcancel', handleTouchEndOrCancel, {
      passive: true,
    });

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      if (settleTimer !== null) window.clearTimeout(settleTimer);
      container.removeEventListener('touchstart', handleTouchStart);
      container.removeEventListener('touchmove', handleTouchMove);
      container.removeEventListener('touchend', handleTouchEndOrCancel);
      container.removeEventListener('touchcancel', handleTouchEndOrCancel);
    };
  }, [isLoggedIn]);

  // All-Tabs 60fps Elastic Rubber-Band Pull-to-Refresh & Spring Bounce-Back
  useEffect(() => {
    let startX = 0;
    let startY = 0;
    let isCandidate = false;
    let isLockedPull = false;
    let hapticFired = false;
    let rafId: number | null = null;
    let pendingStretch = 0;

    // Asymptotic elastic rubber-band curve: responsive initially, smoothly resists further stretching
    const computeRubberBand = (rawDy: number) => {
      const maxStretch = 148;
      const stiffness = 135;
      return (maxStretch * rawDy) / (rawDy + stiffness);
    };

    const hasScrolledAncestor = (target: HTMLElement | null): boolean => {
      let node: HTMLElement | null = target;
      while (node && node !== document.body && node !== document.documentElement) {
        if (node.scrollTop > 2) {
          const style = window.getComputedStyle(node);
          if (style.overflowY === 'auto' || style.overflowY === 'scroll') {
            return true;
          }
        }
        node = node.parentElement;
      }
      return false;
    };

    const applyFeedRubberTransform = (
      stretchPx: number,
      mode: 'drag' | 'settle-refresh' | 'spring-back'
    ) => {
      const el = pullRefreshWrapperRef.current;
      if (!el) return;

      if (mode === 'drag') {
        const stretchFactor = Math.min(1, stretchPx / 140);
        const scaleY = 1 + stretchFactor * 0.016;
        el.style.transition = 'none';
        el.style.transformOrigin = 'top center';
        el.style.willChange = 'transform';
        el.style.transform = `translate3d(0, ${stretchPx.toFixed(1)}px, 0) scaleY(${scaleY.toFixed(4)})`;
      } else if (mode === 'settle-refresh') {
        el.style.transition = 'transform 340ms cubic-bezier(0.22, 1.24, 0.36, 1)';
        el.style.transformOrigin = 'top center';
        el.style.transform = 'translate3d(0, 54px, 0) scaleY(1)';
      } else {
        el.style.transition = 'transform 420ms cubic-bezier(0.22, 1.26, 0.36, 1)';
        el.style.transformOrigin = 'top center';
        el.style.transform = 'translate3d(0, 0px, 0) scaleY(1)';
      }
    };

    const flushDragFrame = () => {
      rafId = null;
      applyFeedRubberTransform(pendingStretch, 'drag');
      ptrIndicatorRef.current?.setPullProgress(pendingStretch, false);
    };

    const preloadVideoSrc = (src: string): Promise<void> =>
      new Promise((resolve) => {
        if (typeof document === 'undefined' || !src || src.startsWith('idb://')) {
          resolve();
          return;
        }
        const vid = document.createElement('video');
        vid.preload = 'metadata';
        vid.muted = true;
        let done = false;
        const finish = () => {
          if (done) return;
          done = true;
          vid.removeAttribute('src');
          vid.load();
          resolve();
        };
        const timer = window.setTimeout(finish, 950);
        vid.addEventListener('loadeddata', () => {
          window.clearTimeout(timer);
          finish();
        });
        vid.addEventListener('error', () => {
          window.clearTimeout(timer);
          finish();
        });
        vid.src = src;
      });

    const executeRefresh = async () => {
      if (isRefreshingFeedRef.current) return;
      isRefreshingFeedRef.current = true;
      setIsRefreshingFeed(true);
      pullDistanceRef.current = 0;

      // Smoothly spring-settle stretched screen into resting refresh height without jumping
      applyFeedRubberTransform(54, 'settle-refresh');
      ptrIndicatorRef.current?.snapToRefreshing();

      const currentTab = activeTabRef.current;
      const minSpinDelay = new Promise<void>((resolve) =>
        window.setTimeout(resolve, 680)
      );

      if (currentTab === 'market') {
        const nextMarket = buildRefreshedMarketItems(
          marketItemsRef.current,
          justNowLabelRef.current
        );
        await minSpinDelay;
        setMarketItems(nextMarket);
      } else if (currentTab === 'chat') {
        await minSpinDelay;
        const storedMsgs = loadStoredChatMessages();
        setChatMessages((prev) => {
          const byId = new Map<string, ChatMessage>();
          [...storedMsgs, ...prev].forEach((m) => {
            byId.set(m.id, m.status === 'delivered' ? { ...m, status: 'seen' } : m);
          });
          return Array.from(byId.values()).sort((a, b) => a.timestamp - b.timestamp);
        });
      } else if (currentTab === 'profile') {
        const nextFeed = buildRefreshedFeedPosts(
          postsRef.current,
          justNowLabelRef.current
        );
        await minSpinDelay;
        setPosts(nextFeed);
      } else {
        const nextFeed = buildRefreshedFeedPosts(
          postsRef.current,
          justNowLabelRef.current
        );
        const topVideosToPreload = nextFeed
          .filter((p) => p.mediaType === 'video' && Boolean(p.image))
          .slice(0, 2)
          .map((p) => p.image as string);

        await Promise.all([
          minSpinDelay,
          ...topVideosToPreload.map((url) => preloadVideoSrc(url)),
        ]);

        setPosts(nextFeed);
      }

      // Wait for React to commit the refreshed view, then smoothly spring back to 0px
      window.requestAnimationFrame(() => {
        window.setTimeout(() => {
          applyFeedRubberTransform(0, 'spring-back');
          ptrIndicatorRef.current?.hideSmoothly();
          isRefreshingFeedRef.current = false;
          setIsRefreshingFeed(false);

          window.setTimeout(() => {
            if (!isRefreshingFeedRef.current && pullRefreshWrapperRef.current) {
              pullRefreshWrapperRef.current.style.willChange = 'auto';
              pullRefreshWrapperRef.current.style.transform = '';
            }
          }, 440);
        }, 120);
      });
    };

    executeRefreshRef.current = executeRefresh;

    const handleTouchStart = (e: TouchEvent) => {
      if (
        !canPullRefreshRef.current ||
        isRefreshingFeedRef.current ||
        window.scrollY > 2 ||
        e.touches.length !== 1
      ) {
        isCandidate = false;
        isLockedPull = false;
        return;
      }

      const target = e.target as HTMLElement | null;
      if (
        (target && target.closest('input, textarea, select, [contenteditable="true"]')) ||
        hasScrolledAncestor(target)
      ) {
        isCandidate = false;
        isLockedPull = false;
        return;
      }

      const touch = e.touches[0];
      startX = touch.clientX;
      startY = touch.clientY;
      isCandidate = true;
      isLockedPull = false;
      hapticFired = false;
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!isCandidate || e.touches.length !== 1) return;

      if (window.scrollY > 2) {
        isCandidate = false;
        if (isLockedPull) {
          isLockedPull = false;
          pullDistanceRef.current = 0;
          if (rafId !== null) {
            window.cancelAnimationFrame(rafId);
            rafId = null;
          }
          applyFeedRubberTransform(0, 'spring-back');
          ptrIndicatorRef.current?.hideSmoothly();
        }
        return;
      }

      const touch = e.touches[0];
      const dx = touch.clientX - startX;
      const dy = touch.clientY - startY;

      if (!isLockedPull) {
        if (dy < -6 || (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 0.85)) {
          isCandidate = false;
          return;
        }
        if (dy > 8) {
          isLockedPull = true;
        } else {
          return;
        }
      }

      if (e.cancelable) {
        e.preventDefault();
      }

      const elasticPull = computeRubberBand(Math.max(0, dy - 8));
      pullDistanceRef.current = elasticPull;
      pendingStretch = elasticPull;

      if (rafId === null) {
        rafId = window.requestAnimationFrame(flushDragFrame);
      }

      if (!hapticFired && elasticPull >= PULL_REFRESH_THRESHOLD) {
        hapticFired = true;
        const prefs = notifPrefsRef.current;
        if (
          (prefs.mode === 'only_vibrate' ||
            prefs.mode === 'tone_and_vibrate' ||
            (prefs.mode === 'manual' && !prefs.customCategories.silentMute)) &&
          typeof navigator !== 'undefined' &&
          typeof navigator.vibrate === 'function'
        ) {
          try {
            navigator.vibrate(18);
          } catch {
            // Ignore browser vibration restrictions
          }
        }
      }
    };

    const handleTouchEndOrCancel = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }

      if (isLockedPull) {
        if (pullDistanceRef.current >= PULL_REFRESH_THRESHOLD) {
          void executeRefresh();
        } else {
          pullDistanceRef.current = 0;
          applyFeedRubberTransform(0, 'spring-back');
          ptrIndicatorRef.current?.hideSmoothly();
          window.setTimeout(() => {
            if (
              !isRefreshingFeedRef.current &&
              pullDistanceRef.current === 0 &&
              pullRefreshWrapperRef.current
            ) {
              pullRefreshWrapperRef.current.style.willChange = 'auto';
              pullRefreshWrapperRef.current.style.transform = '';
            }
          }, 440);
        }
      }
      isCandidate = false;
      isLockedPull = false;
      hapticFired = false;
    };

    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: false });
    window.addEventListener('touchend', handleTouchEndOrCancel, { passive: true });
    window.addEventListener('touchcancel', handleTouchEndOrCancel, { passive: true });

    return () => {
      executeRefreshRef.current = null;
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEndOrCancel);
      window.removeEventListener('touchcancel', handleTouchEndOrCancel);
    };
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem(STORAGE_KEYS.DARK_MODE, String(isDark));
    } catch {
      // Ignore storage errors
    }
  }, [isDark]);

  useEffect(() => {
    applyThemeColorVariables(themeColor);
    saveStoredThemeColor(themeColor);
  }, [themeColor]);

  useEffect(() => {
    if (!isIdbHydrated) return;
    if (user) {
      persistAppStateSlice(STORAGE_KEYS.USER, user);
    } else {
      try {
        localStorage.removeItem(STORAGE_KEYS.USER);
      } catch {
        // Ignore storage removal errors
      }
      void removeAppStateFromIndexedDB(STORAGE_KEYS.USER);
    }
  }, [user, isIdbHydrated]);

  useEffect(() => {
    if (!isIdbHydrated || !user) return;
    persistAppStateSlice(STORAGE_KEYS.SESSIONS, sessions);
  }, [sessions, user, isIdbHydrated]);

  useEffect(() => {
    if (!isIdbHydrated) return;
    persistAppStateSlice(STORAGE_KEYS.POSTS, posts);
  }, [posts, isIdbHydrated]);

  useEffect(() => {
    if (!isIdbHydrated) return;
    persistAppStateSlice(STORAGE_KEYS.REELS, reels);
  }, [reels, isIdbHydrated]);

  useEffect(() => {
    if (!isIdbHydrated) return;
    persistAppStateSlice(STORAGE_KEYS.MARKET, marketItems);
  }, [marketItems, isIdbHydrated]);

  useEffect(() => {
    if (!isIdbHydrated) return;
    persistAppStateSlice(STORAGE_KEYS.GROUPS, groups);
  }, [groups, isIdbHydrated]);

  useEffect(() => {
    if (!isIdbHydrated) return;
    persistAppStateSlice(STORAGE_KEYS.STORIES, stories);
  }, [stories, isIdbHydrated]);

  useEffect(() => {
    if (!isIdbHydrated) return;
    persistAppStateSlice(STORAGE_KEYS.CHAT, chatMessages);
  }, [chatMessages, isIdbHydrated]);

  // === START: CHAT ===
  useEffect(() => {
    if (!isIdbHydrated) return;
    saveStoredChatRecycleBin(chatRecycleBin);
  }, [chatRecycleBin, isIdbHydrated]);
  // === END: CHAT ===

  useEffect(() => {
    if (!isIdbHydrated) return;
    persistAppStateSlice(STORAGE_KEYS.FRIENDS, friends);
  }, [friends, isIdbHydrated]);

  useEffect(() => {
    if (!isIdbHydrated) return;
    persistAppStateSlice(STORAGE_KEYS.NOTIFICATIONS, notifications);
  }, [notifications, isIdbHydrated]);

  // Real-time cross-tab chat sync via BroadcastChannel & storage events
  useEffect(() => {
    if (typeof BroadcastChannel !== 'undefined') {
      const channel = new BroadcastChannel('msa_chat_sync');
      broadcastRef.current = channel;
      channel.onmessage = (event) => {
        const incoming = event.data as ChatMessage | undefined;
        if (incoming && incoming.id) {
          setChatMessages((prev) =>
            prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]
          );
        }
      };
    }

    const handleStorageSync = (e: StorageEvent) => {
      if (e.key === STORAGE_KEYS.CHAT && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) {
            setChatMessages(parsed);
          }
        } catch {
          // Ignore malformed storage sync
        }
      }
    };

    window.addEventListener('storage', handleStorageSync);
    return () => {
      window.removeEventListener('storage', handleStorageSync);
      broadcastRef.current?.close();
      broadcastRef.current = null;
    };
  }, []);

  const unreadAlertCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const addedFriendCount = useMemo(
    () => friends.filter((f) => f.added).length,
    [friends]
  );

  const discoverSuggestions = useMemo(() => {
    const selfLower = (user?.name ?? '').trim().toLowerCase();
    const map = new Map<
      string,
      { name: string; city: string; mutualCount: number; added: boolean }
    >();

    for (const f of friends) {
      const key = f.name.trim().toLowerCase();
      if (!key || key === selfLower) continue;
      map.set(key, {
        name: f.name,
        city: f.city || 'India',
        mutualCount: f.mutualCount || 3,
        added: f.added,
      });
    }

    for (const profile of COMMUNITY_SUGGESTED_PROFILES) {
      const key = profile.name.trim().toLowerCase();
      if (!key || key === selfLower) continue;
      if (!map.has(key)) {
        map.set(key, {
          name: profile.name,
          city: profile.city || 'India',
          mutualCount: profile.mutualCount ?? 4,
          added: false,
        });
      }
    }

    return Array.from(map.values()).filter((person) => !person.added);
  }, [friends, user?.name]);

  const joinedGroupCount = useMemo(
    () => groups.filter((g) => g.joined).length,
    [groups]
  );

  const myPosts = useMemo(
    () => (user ? posts.filter((p) => p.author === user.name) : []),
    [posts, user]
  );

  const savedPosts = useMemo(
    () => posts.filter((p) => Boolean(p.saved)),
    [posts]
  );

  const myReelsCount = useMemo(
    () =>
      user
        ? posts.filter(
            (p) =>
              p.author === user.name &&
              p.mediaType === 'video' &&
              Boolean(p.image)
          ).length
        : 0,
    [posts, user]
  );

  const totalDashboardViews = useMemo(() => {
    const reelViews = reels.reduce((sum, r) => sum + r.views, 0);
    const postEngagement = posts.reduce(
      (sum, p) => sum + p.likes * 18 + p.comments.length * 12 + 45,
      0
    );
    return reelViews + postEngagement;
  }, [posts, reels]);

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const matched = !q
      ? posts
      : posts.filter(
          (p) =>
            p.author.toLowerCase().includes(q) ||
            p.text.toLowerCase().includes(q) ||
            (p.location ?? '').toLowerCase().includes(q) ||
            (p.feeling?.label ?? '').toLowerCase().includes(q) ||
            Boolean(p.taggedFriends?.some((f) => f.toLowerCase().includes(q)))
        );
    const pinned = matched.filter((p) => p.pinned);
    const regular = matched.filter((p) => !p.pinned);
    return [...pinned, ...regular];
  }, [posts, searchQuery]);

  useEffect(() => {
    setVisibleHomePostCount(HOME_POSTS_PAGE_SIZE);
  }, [searchQuery]);

  // Pre-warm lightweight thumbnails for the initial visible batch
  useEffect(() => {
    const initialFeedPhotos = filteredPosts
      .slice(0, HOME_POSTS_PAGE_SIZE)
      .filter((p) => p.mediaType !== 'video' && Boolean(p.image))
      .map((p) => p.image);
    const initialStoryPhotos = stories
      .slice(0, 8)
      .filter((s) => s.mediaType !== 'video')
      .map((s) => s.image);
    prewarmImageCache(initialFeedPhotos, 'feed');
    prewarmImageCache(initialStoryPhotos, 'thumb');
  }, [filteredPosts, stories]);

  const paginatedHomePosts = useMemo(
    () => filteredPosts.slice(0, visibleHomePostCount),
    [filteredPosts, visibleHomePostCount]
  );

  const hasMoreHomePosts = visibleHomePostCount < filteredPosts.length;

  const handleLoadMoreHomePosts = useCallback(() => {
    setVisibleHomePostCount((prev) =>
      prev >= filteredPosts.length
        ? prev
        : Math.min(filteredPosts.length, prev + HOME_POSTS_PAGE_SIZE)
    );
  }, [filteredPosts.length]);

  const pushNotification = useCallback(
    (
      text: string,
      targetTab: TabId = 'home',
      category: NotificationEventCategory = 'general',
      type: NotificationCategoryType = 'system',
      actorName?: string,
      targetId?: string | number
    ) => {
      if (userRef.current?.notifyInteractions === false) return;
      const newItem: NotificationItem = {
        id: `n-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        text,
        time: justNowLabelRef.current,
        read: false,
        targetTab,
        type,
        actorName,
        targetId,
      };
      setNotifications((prev) => [newItem, ...prev]);
      triggerNotificationFeedback(notifPrefsRef.current, category, true);
    },
    []
  );

  const handleLogin = (name: string, contact: string) => {
    const inferred = splitContactInfo(contact);
    const defaultCity = 'Bihar, India';
    setUser({
      id: deriveUserId(name),
      name,
      username: deriveUsername(name),
      contact,
      email: inferred.email,
      phone: inferred.phone,
      dateOfBirth: '',
      gender: 'prefer_not_to_say',
      city: defaultCity,
      bio: t.login.defaultBio || DEFAULT_BIO,
      isAdmin: false,
      verified: false,
      isProfileLocked: false,
      privacyMode: 'public',
      notifyInteractions: true,
      twoFactorEnabled: false,
      password: DEFAULT_USER_PASSWORD,
    });
    setSessions(getDefaultSessions(defaultCity));
    setActiveTab('home');
  };

  const handleDemoLogin = () => {
    const defaultCity = 'Bihar, India';
    setUser({
      id: 'usr_faiyazul.ali',
      name: 'Faiyazul Ali',
      username: 'faiyazul.ali',
      contact: 'founder@sindia.in',
      email: 'founder@sindia.in',
      phone: '',
      dateOfBirth: '',
      gender: 'male',
      city: defaultCity,
      bio: t.login.adminBio,
      isAdmin: true,
      verified: true,
      isProfileLocked: false,
      privacyMode: 'public',
      notifyInteractions: true,
      twoFactorEnabled: false,
      password: DEFAULT_USER_PASSWORD,
    });
    setSessions(getDefaultSessions(defaultCity));
    setActiveTab('home');
  };

  const handleLogout = () => {
    setUser(null);
    setViewingProfileUser(null);
    setActiveTab('home');
    setSearchQuery('');
  };

  const handleLogoutAllDevices = () => {
    try {
      localStorage.removeItem(STORAGE_KEYS.SESSIONS);
    } catch {
      // Ignore storage errors
    }
    setSessions([]);
    handleLogout();
  };

  const handleCreatePost = (
    text: string,
    mediaUrl: string | null,
    mediaType: 'image' | 'video' = 'image',
    attachment?: MediaAttachment,
    mediaMeta?: {
      localMediaId?: string;
      posterUrl?: string;
      mediaEdits?: MediaVisualEdits;
    },
    extraMeta?: CreatePostExtraMeta
  ) => {
    if (!user) return;
    const rawUrl = mediaUrl && mediaUrl.trim().length > 0 ? mediaUrl.trim() : null;
    const safeUrl =
      rawUrl && rawUrl.startsWith('blob:')
        ? mediaMeta?.localMediaId
          ? `idb://${mediaMeta.localMediaId}`
          : rawUrl
        : rawUrl;
    const newPost: Post = {
      id: Date.now(),
      authorId: user.id,
      author: user.name,
      verified: user.verified,
      time: t.common.justNow,
      createdAt: new Date().toISOString(),
      text,
      image: safeUrl,
      mediaType,
      localMediaId: mediaMeta?.localMediaId,
      posterUrl: mediaMeta?.posterUrl,
      mediaEdits: mediaMeta?.mediaEdits,
      mediaGallery: extraMeta?.mediaGallery,
      attachment,
      privacy: extraMeta?.privacy ?? user.privacyMode ?? 'public',
      backgroundGradient: extraMeta?.backgroundGradient,
      feeling: extraMeta?.feeling,
      taggedFriends: extraMeta?.taggedFriends,
      location: extraMeta?.location,
      likes: 0,
      liked: false,
      userReaction: null,
      reactions: {},
      saved: false,
      comments: [],
    };
    setPosts((prev) => [newPost, ...prev]);
    if (mediaType === 'video' && safeUrl) {
      pushNotification(
        t.feed.reelPublishedNotif,
        'reels',
        'general',
        'reel',
        user.name,
        newPost.id
      );
    } else {
      pushNotification(
        t.feed.postPublishedNotif,
        'home',
        'general',
        'post',
        user.name,
        newPost.id
      );
    }
  };

  const handleVotePostPoll = useCallback((postId: number, optionId: string) => {
    setPosts((prev) =>
      prev.map((post) => {
        if (post.id !== postId || post.attachment?.type !== 'poll') return post;
        const options = post.attachment.pollOptions ?? [];
        const prevChoice = post.pollUserVoteOptionId;
        if (prevChoice === optionId) {
          return {
            ...post,
            pollUserVoteOptionId: undefined,
            attachment: {
              ...post.attachment,
              pollOptions: options.map((opt) =>
                opt.id === optionId
                  ? { ...opt, votes: Math.max(0, opt.votes - 1) }
                  : opt
              ),
            },
          };
        }
        return {
          ...post,
          pollUserVoteOptionId: optionId,
          attachment: {
            ...post.attachment,
            pollOptions: options.map((opt) => {
              if (opt.id === optionId) {
                return { ...opt, votes: opt.votes + 1 };
              }
              if (prevChoice && opt.id === prevChoice) {
                return { ...opt, votes: Math.max(0, opt.votes - 1) };
              }
              return opt;
            }),
          },
        };
      })
    );
  }, []);

  const handlePublishLiveSummary = (title: string) => {
    handleCreatePost(`${t.feed.liveSummaryPrefix} ${title}`, null, 'image');
  };

  const handleReactPost = useCallback((postId: number, reaction: ReactionType) => {
    const existingPost = postsRef.current.find((p) => p.id === postId);
    const isAddingOrChanging =
      existingPost && (existingPost.userReaction ?? null) !== reaction;

    setPosts((prev) =>
      prev.map((post) => {
        if (post.id !== postId) return post;
        const prevReaction = post.userReaction ?? null;
        const nextReactions = { ...(post.reactions ?? {}) };

        if (prevReaction === reaction) {
          nextReactions[reaction] = Math.max(0, (nextReactions[reaction] ?? 1) - 1);
          return {
            ...post,
            liked: false,
            userReaction: null,
            likes: Math.max(0, post.likes - 1),
            reactions: nextReactions,
          };
        }

        if (prevReaction) {
          nextReactions[prevReaction] = Math.max(0, (nextReactions[prevReaction] ?? 1) - 1);
        }
        nextReactions[reaction] = (nextReactions[reaction] ?? 0) + 1;

        return {
          ...post,
          liked: true,
          userReaction: reaction,
          likes: prevReaction ? post.likes : post.likes + 1,
          reactions: nextReactions,
        };
      })
    );

    if (isAddingOrChanging) {
      triggerNotificationFeedback(
        notifPrefsRef.current,
        'likes',
        notifyMasterRef.current
      );
    }
  }, []);

  const handleDoubleTapLikePost = useCallback((postId: number) => {
    const existingPost = postsRef.current.find((p) => p.id === postId);
    const alreadyLiked = Boolean(existingPost?.liked || existingPost?.userReaction);

    setPosts((prev) =>
      prev.map((post) => {
        if (post.id !== postId) return post;
        const prevReaction = post.userReaction ?? null;
        if (prevReaction === 'love' && post.liked) {
          return post;
        }
        const nextReactions = { ...(post.reactions ?? {}) };
        if (prevReaction && prevReaction !== 'love') {
          nextReactions[prevReaction] = Math.max(0, (nextReactions[prevReaction] ?? 1) - 1);
        }
        if (prevReaction !== 'love') {
          nextReactions.love = (nextReactions.love ?? 0) + 1;
        }
        return {
          ...post,
          liked: true,
          userReaction: 'love',
          likes: prevReaction || post.liked ? post.likes : post.likes + 1,
          reactions: nextReactions,
        };
      })
    );

    if (!alreadyLiked) {
      triggerNotificationFeedback(
        notifPrefsRef.current,
        'likes',
        notifyMasterRef.current
      );
    }
  }, []);

  const handleToggleSavePost = useCallback((postId: number) => {
    setPosts((prev) =>
      prev.map((post) =>
        post.id === postId ? { ...post, saved: !post.saved } : post
      )
    );
  }, []);

  const handleTogglePinPost = useCallback((postId: number) => {
    setPosts((prev) =>
      prev.map((post) =>
        post.id === postId ? { ...post, pinned: !post.pinned } : post
      )
    );
  }, []);

  const handleEditPost = useCallback((postId: number, newText: string) => {
    setPosts((prev) =>
      prev.map((post) =>
        post.id === postId
          ? {
              ...post,
              text: newText,
              edited: newText !== post.text ? true : post.edited,
              editedAt:
                newText !== post.text
                  ? new Date().toISOString()
                  : post.editedAt,
            }
          : post
      )
    );
  }, []);

  // === START: STORE ===
  const handleAddMarketListing = (
    item: Omit<MarketItem, 'id' | 'seller' | 'time'>
  ) => {
    if (!user) return;
    const newListing: MarketItem = {
      ...item,
      id: `mk-${Date.now()}`,
      seller: user.name,
      sellerAvatar: user.avatarUrl ?? null,
      time: t.common.justNow,
    };
    setMarketItems((prev) => [newListing, ...prev]);
    pushNotification(t.feed.marketListedNotif(item.title), 'market');
  };

  const handleDeleteMarketListing = (itemId: string) => {
    setMarketItems((prev) => prev.filter((item) => item.id !== itemId));
  };

  const handleContactSeller = (item: MarketItem) => {
    if (!user) return;
    const targetRoom =
      item.seller === 'Anjali Verma'
        ? 'anjali'
        : item.seller === 'Rahul Sharma'
        ? 'rahul'
        : `dm:${item.seller}`;

    const inquiry: ChatMessage = {
      id: `m-${Date.now()}-mk`,
      roomId: targetRoom,
      sender: user.name,
      text: t.feed.sellerChatMessage(item.title, formatINR(item.price)),
      time: formatCurrentTime(),
      timestamp: Date.now(),
    };
    setChatMessages((prev) => [...prev, inquiry]);
    broadcastRef.current?.postMessage(inquiry);
    setFocusedMarketItemId(null);
    setMarketplaceChatContext({
      fromMarketplace: true,
      roomId: targetRoom,
      itemId: item.id,
      itemTitle: item.title,
      itemPrice: item.price,
      itemImage: item.images?.[0] || item.image || '',
    });
    setChatRoomId(targetRoom);
    switchTab('chat');
  };

  const handleBackToMarketplace = (itemId: string) => {
    triggerTabHaptic();
    setMarketplaceChatContext(null);
    setFocusedMarketItemId(itemId);
    setViewingProfileUser(null);
    setViewingProfileFromChat(false);
    setIsFollowPeopleOpen(false);
    setActiveTab('market');
  };
  // === END: STORE ===

  const handleToggleJoinGroup = (groupId: string) => {
    const target = groups.find((g) => g.id === groupId);
    setGroups((prev) =>
      prev.map((g) => {
        if (g.id !== groupId) return g;
        const nextJoined = !g.joined;
        return {
          ...g,
          joined: nextJoined,
          members: nextJoined ? g.members + 1 : Math.max(0, g.members - 1),
        };
      })
    );
    if (target && !target.joined) {
      pushNotification(t.feed.groupJoinedNotif(target.name), 'groups');
    }
  };

  const handleCreateGroup = (name: string, category: string, description: string) => {
    const newGroup: GroupItem = {
      id: `g-${Date.now()}`,
      name,
      category,
      members: 1,
      description,
      joined: true,
    };
    setGroups((prev) => [newGroup, ...prev]);
    pushNotification(t.feed.groupCreatedNotif(name), 'groups');
  };

  const handleAddStory = (
    caption: string,
    image: string,
    mediaType: 'image' | 'video' = 'image',
    mediaEdits?: MediaVisualEdits,
    mediaMeta?: { localMediaId?: string; posterUrl?: string }
  ) => {
    if (!user) return;
    const safeImage =
      image.startsWith('blob:') && mediaMeta?.localMediaId
        ? `idb://${mediaMeta.localMediaId}`
        : image;
    const newStory: StoryItem = {
      id: `s-${Date.now()}`,
      author: user.name,
      caption,
      image: safeImage,
      mediaType,
      localMediaId: mediaMeta?.localMediaId,
      posterUrl: mediaMeta?.posterUrl,
      mediaEdits,
      time: t.common.justNow,
      createdAt: new Date().toISOString(),
      viewed: false,
    };
    setStories((prev) => [newStory, ...prev]);
    pushNotification(
      t.feed.storyAddedNotif,
      'home',
      'general',
      'story',
      user.name,
      newStory.id
    );
  };

  const handleMarkStoryViewed = (storyId: string) => {
    setStories((prev) =>
      prev.map((s) => (s.id === storyId ? { ...s, viewed: true } : s))
    );
  };

  const handleSendMessage = (
    roomId: string,
    text: string,
    attachment?: MediaAttachment,
    replyTo?: ChatMessage['replyTo'],
    translation?: ChatMessageTranslation
  ) => {
    if (!user) return;
    const trimmed = text.trim();
    if (!trimmed && !attachment) return;

    const isCommunity = roomId === 'community';
    const responderName = !isCommunity
      ? roomId === 'rahul'
        ? 'Rahul Sharma'
        : roomId === 'anjali'
        ? 'Anjali Verma'
        : roomId.startsWith('dm:')
        ? roomId.slice(3)
        : ''
      : '';

    if (responderName && blockedChatUsersRef.current.includes(responderName)) {
      return;
    }

    const msgId = `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    const msg: ChatMessage = {
      id: msgId,
      roomId,
      sender: user.name,
      text: trimmed,
      time: formatCurrentTime(),
      timestamp: Date.now(),
      attachment,
      replyTo,
      status: isCommunity ? 'seen' : 'sent',
      ...(translation ? { translation } : {}),
    };
    setChatMessages((prev) => [...prev, msg]);
    broadcastRef.current?.postMessage(msg);

    if (!isCommunity) {
      window.setTimeout(() => {
        setChatMessages((prev) =>
          prev.map((m) => (m.id === msgId ? { ...m, status: 'delivered' } : m))
        );
      }, 260);

      window.setTimeout(() => {
        setChatMessages((prev) =>
          prev.map((m) =>
            m.roomId === roomId && m.sender === user.name ? { ...m, status: 'seen' } : m
          )
        );
      }, 600);

      if (responderName) {
        const replyText = attachment
          ? language === 'en'
            ? attachment.type === 'gif'
              ? 'Love that GIF!'
              : attachment.type === 'photo'
              ? 'Got your photo, looks great!'
              : attachment.type === 'video'
              ? 'Received your video, checking it now!'
              : attachment.type === 'file'
              ? `Received your file${attachment.fileName ? ` (${attachment.fileName})` : ''}!`
              : attachment.type === 'contact'
              ? `Thanks for sharing ${attachment.contactName || 'this contact'}!`
              : attachment.type === 'voice'
              ? 'Just listened to your voice message!'
              : attachment.type === 'location'
              ? 'Thanks for sharing your live location!'
              : attachment.type === 'poll'
              ? 'Nice poll! Just checked the options.'
              : attachment.type === 'invite'
              ? 'Thanks for the Social India invite! Sharing with friends.'
              : 'Awesome 3D sticker!'
            : attachment.type === 'gif'
            ? 'यह GIF बहुत बढ़िया है!'
            : attachment.type === 'photo'
            ? 'आपकी फ़ोटो मिल गई, बहुत बढ़िया!'
            : attachment.type === 'video'
            ? 'आपका वीडियो मिल गया, अभी देख रहा हूँ!'
            : attachment.type === 'file'
            ? `आपकी फ़ाइल${attachment.fileName ? ` (${attachment.fileName})` : ''} मिल गई!`
            : attachment.type === 'contact'
            ? `${attachment.contactName || 'संपर्क'} साझा करने के लिए धन्यवाद!`
            : attachment.type === 'voice'
            ? 'आपका वॉइस संदेश सुन लिया, बहुत बढ़िया!'
            : attachment.type === 'location'
            ? 'आपकी लाइव लोकेशन मिल गई!'
            : attachment.type === 'poll'
            ? 'बढ़िया पोल! अभी वोट करता हूँ।'
            : attachment.type === 'invite'
            ? 'Social India आमंत्रण के लिए धन्यवाद! दोस्तों को भी जोड़ते हैं।'
            : 'वाह, कमाल का 3D स्टिकर भेजा!'
          : language === 'en'
          ? roomId === 'rahul'
            ? 'Got your message! I am online right now.'
            : roomId === 'anjali'
            ? 'Thanks for reaching out, great to hear from you!'
            : `Hi! Thanks for messaging me on Social India.`
          : roomId === 'rahul'
          ? 'बिल्कुल! संदेश मिल गया — अभी ऑनलाइन ही हूँ।'
          : roomId === 'anjali'
          ? 'जी बिल्कुल, आपकी बात सुनकर अच्छा लगा!'
          : 'नमस्ते! आपका संदेश मिल गया, अभी जवाब दे रहा हूँ।';

        window.setTimeout(() => {
          if (blockedChatUsersRef.current.includes(responderName)) return;
          const reply: ChatMessage = {
            id: `m-${Date.now()}-r`,
            roomId,
            sender: responderName,
            text: replyText,
            time: formatCurrentTime(),
            timestamp: Date.now(),
            status: 'seen',
          };
          setChatMessages((prev) => [...prev, reply]);
          broadcastRef.current?.postMessage(reply);
          if (!mutedChatRoomsRef.current.includes(roomId)) {
            triggerNotificationFeedback(
              notifPrefsRef.current,
              'messages',
              notifyMasterRef.current
            );
          }
        }, 850);
      }
    }
  };

  const handleUpdateMessageTranslations = (
    updates: Record<string, ChatMessageTranslation>
  ) => {
    const ids = Object.keys(updates);
    if (ids.length === 0) return;
    setChatMessages((prev) =>
      prev.map((m) => (updates[m.id] ? { ...m, translation: updates[m.id] } : m))
    );
  };

  const handleToggleMuteChatRoom = (roomId: string, personName: string) => {
    const isCurrentlyMuted = mutedChatRoomsRef.current.includes(roomId);
    setMutedChatRooms((prev) =>
      isCurrentlyMuted ? prev.filter((id) => id !== roomId) : [...prev, roomId]
    );
    showToast(
      isCurrentlyMuted
        ? t.chat.unmutedToast(personName)
        : t.chat.mutedToast(personName)
    );
  };

  // === START: CHAT ===
  const handleClearChatRoom = (roomId: string, personName: string) => {
    const now = Date.now();
    const toRecycle: RecycleBinMessageItem[] = chatMessages
      .map((msg, idx) => ({ msg, idx }))
      .filter(({ msg }) => msg.roomId === roomId)
      .map(({ msg, idx }) => ({
        ...msg,
        deletedAt: now,
        originalIndex: idx,
      }));
    if (toRecycle.length > 0) {
      setChatRecycleBin((prev) => {
        const existingIds = new Set(prev.map((item) => item.id));
        const fresh = toRecycle.filter((item) => !existingIds.has(item.id));
        return [...fresh, ...prev];
      });
    }
    setChatMessages((prev) => prev.filter((msg) => msg.roomId !== roomId));
    showToast(t.chat.chatClearedToast(personName));
  };

  const handleDeleteMarkedMessages = (roomId: string, messageIds: string[]) => {
    if (messageIds.length === 0) return;
    const idSet = new Set(messageIds);
    const now = Date.now();
    const toRecycle: RecycleBinMessageItem[] = chatMessages
      .map((msg, idx) => ({ msg, idx }))
      .filter(({ msg }) => msg.roomId === roomId && idSet.has(msg.id))
      .map(({ msg, idx }) => ({
        ...msg,
        deletedAt: now,
        originalIndex: idx,
      }));
    if (toRecycle.length > 0) {
      setChatRecycleBin((prev) => {
        const existingIds = new Set(prev.map((item) => item.id));
        const fresh = toRecycle.filter((item) => !existingIds.has(item.id));
        return [...fresh, ...prev];
      });
    }
    setChatMessages((prev) =>
      prev.filter((msg) => !(msg.roomId === roomId && idSet.has(msg.id)))
    );
    showToast(t.chat.deletedMarkedToast(messageIds.length));
  };

  const handleRestoreRecycleItem = (roomId: string, messageId: string) => {
    const target = chatRecycleBin.find(
      (item) => item.roomId === roomId && item.id === messageId
    );
    if (!target) return;
    const { deletedAt: _deletedAt, originalIndex, ...restoredMsg } = target;
    setChatRecycleBin((prev) =>
      prev.filter((item) => !(item.roomId === roomId && item.id === messageId))
    );
    setChatMessages((prev) => {
      if (prev.some((m) => m.id === restoredMsg.id)) return prev;
      const next = [...prev];
      const insertAt = next.findIndex((m) => m.timestamp > restoredMsg.timestamp);
      if (insertAt !== -1) {
        next.splice(insertAt, 0, restoredMsg);
      } else if (
        typeof originalIndex === 'number' &&
        originalIndex >= 0 &&
        originalIndex <= next.length
      ) {
        next.splice(originalIndex, 0, restoredMsg);
      } else {
        next.push(restoredMsg);
      }
      return next;
    });
    showToast(t.chat.restoredToast);
  };

  const handleDeleteRecycleItemForever = (roomId: string, messageId: string) => {
    setChatRecycleBin((prev) =>
      prev.filter((item) => !(item.roomId === roomId && item.id === messageId))
    );
    showToast(t.chat.deletedForeverToast);
  };

  const handleEmptyRecycleBin = (roomId: string) => {
    setChatRecycleBin((prev) => prev.filter((item) => item.roomId !== roomId));
    showToast(t.chat.emptiedBinToast);
  };
  // === END: CHAT ===

  const handleBlockAndReportUser = (personName: string, _reason: string) => {
    setBlockedChatUsers((prev) =>
      prev.includes(personName) ? prev : [...prev, personName]
    );
    showToast(t.chat.blockedToast(personName));
  };

  const handleUnblockUser = (personName: string) => {
    setBlockedChatUsers((prev) => prev.filter((name) => name !== personName));
    showToast(t.chat.unblockedToast(personName));
  };

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 2800);
  }, []);

  const handleSelectPostLocation = useCallback(
    (loc: string) => {
      setViewingProfileUser(null);
      setViewingProfileFromChat(false);
      setViewingProfileFollowBack(false);
      setIsFollowPeopleOpen(false);
      setFocusedPostDetail(null);
      setSearchQuery(loc);
      setActiveTab('home');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      showToast(`📍 ${loc}`);
    },
    [showToast]
  );

  const handleShareTargetToFriends = (
    target: ShareTarget,
    recipientNames: string[],
    note: string
  ) => {
    if (!user || recipientNames.length === 0) return;

    const payload =
      target.kind === 'post'
        ? buildPostSharePayload(
            target.post,
            t.shareSheet.videoFallbackCaption,
            t.shareSheet.postFallbackCaption
          )
        : buildMarketSharePayload(target.item);

    const attachment: MediaAttachment =
      target.kind === 'post'
        ? {
            type: 'shared_post',
            sharedPostId: target.post.id,
            sharedTitle: payload.caption,
            sharedAuthor: target.post.author,
            sharedSubtitle: target.post.location || target.post.time,
            sharedImage: target.post.image ?? undefined,
            sharedMediaType: target.post.mediaType === 'video' ? 'video' : 'image',
            sharedUrl: payload.shareUrl,
            label: payload.title,
          }
        : {
            type: 'shared_market_item',
            sharedMarketItemId: target.item.id,
            sharedTitle: target.item.title,
            sharedAuthor: target.item.seller,
            sharedSubtitle: target.item.city || target.item.category,
            sharedPrice: target.item.price,
            sharedImage: target.item.images?.[0] || target.item.image,
            sharedUrl: payload.shareUrl,
            label: payload.title,
          };

    const trimmedNote = note.trim();
    const sharedText = trimmedNote || payload.caption;
    const now = Date.now();
    const formattedTime = formatCurrentTime();

    const outgoingMessages: ChatMessage[] = recipientNames.map((recipientName, idx) => ({
      id: `m-${now}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      roomId: getDirectRoomIdForUsers(user.name, recipientName),
      sender: user.name,
      text: sharedText,
      time: formattedTime,
      timestamp: now + idx,
      status: 'delivered',
      attachment,
    }));

    setChatMessages((prev) => [...prev, ...outgoingMessages]);
    outgoingMessages.forEach((msg) => broadcastRef.current?.postMessage(msg));

    const createdIds = new Set(outgoingMessages.map((m) => m.id));
    window.setTimeout(() => {
      setChatMessages((prev) =>
        prev.map((m) => (createdIds.has(m.id) ? { ...m, status: 'seen' } : m))
      );
    }, 650);

    showToast(t.shareSheet.sentSuccessToast(recipientNames.length));
  };

  const handleReplyToStory = (
    authorName: string,
    replyText: string,
    attachment?: MediaAttachment
  ) => {
    const targetRoom =
      authorName === 'Rahul Sharma'
        ? 'rahul'
        : authorName === 'Anjali Verma'
        ? 'anjali'
        : `dm:${authorName}`;
    const prefixedText = replyText.trim()
      ? `${t.stories.replyPrefix} ${replyText.trim()}`
      : t.stories.replyPrefix;
    handleSendMessage(targetRoom, prefixedText, attachment);
  };

  const handleAddComment = useCallback(
    (postId: number, commentText: string, attachment?: MediaAttachment) => {
      const currentUser = userRef.current;
      if (!currentUser) return;
      setPosts((prev) =>
        prev.map((post) => {
          if (post.id !== postId) return post;
          return {
            ...post,
            comments: [
              ...post.comments,
              {
                id: `c-${Date.now()}`,
                author: currentUser.name,
                text: commentText,
                time: justNowLabelRef.current,
                createdAt: new Date().toISOString(),
                attachment,
              },
            ],
          };
        })
      );
      triggerNotificationFeedback(
        notifPrefsRef.current,
        'comments',
        notifyMasterRef.current
      );
    },
    []
  );

  const handleDeletePost = useCallback((postId: number) => {
    const activeUser = userRef.current;
    if (!activeUser) return;
    const targetPost = postsRef.current.find((p) => p.id === postId);
    if (!targetPost) return;
    const isOwner = targetPost.authorId
      ? targetPost.authorId === activeUser.id
      : targetPost.author === activeUser.name;
    if (!isOwner) return;
    setPosts((prev) => prev.filter((p) => p.id !== postId));
  }, []);

  const handleToggleFriend = (friendId: number) => {
    const target = friends.find((f) => f.id === friendId);
    setFriends((prev) =>
      prev.map((f) => (f.id === friendId ? { ...f, added: !f.added } : f))
    );
    if (target && !target.added) {
      pushNotification(
        t.feed.friendAddedNotif(target.name),
        'friends',
        'friendRequests',
        'follow',
        target.name,
        deriveUserId(target.name)
      );
    }
  };

  const handleToggleFriendByName = useCallback(
    (userName: string, city?: string) => {
      const existing = friendsRef.current.find((f) => f.name === userName);
      if (existing) {
        setFriends((prev) =>
          prev.map((f) => (f.id === existing.id ? { ...f, added: !f.added } : f))
        );
        if (!existing.added) {
          pushNotification(
            tRef.current.feed.friendRequestSentNotif(existing.name),
            'friends',
            'friendRequests',
            'follow',
            existing.name,
            deriveUserId(existing.name)
          );
        }
        return;
      }
      const newFriend: Friend = {
        id: Date.now(),
        name: userName,
        mutualCount: 5,
        city: city || 'India',
        added: true,
      };
      setFriends((prev) => [newFriend, ...prev]);
      pushNotification(
        tRef.current.feed.friendRequestSentNotif(userName),
        'friends',
        'friendRequests',
        'follow',
        userName,
        deriveUserId(userName)
      );
    },
    [pushNotification]
  );

  const handleMarkAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const handleSendBirthdayWish = (notif: NotificationItem) => {
    if (notif.wished) return;
    const friendName = notif.actorName || 'Friend';
    const targetRoom =
      friendName === 'Rahul Sharma'
        ? 'rahul'
        : friendName === 'Anjali Verma'
        ? 'anjali'
        : `dm:${friendName}`;

    handleSendMessage(targetRoom, t.notifications.birthdayWishMessage(friendName));
    setNotifications((prev) =>
      prev.map((n) =>
        n.id === notif.id ? { ...n, read: true, wished: true } : n
      )
    );
    triggerTabHaptic();
    showToast(t.notifications.wishSentToast(friendName));
  };

  // === START: PROFILE ===
  const handleUpdatePersonalDetails = (
    patch: Partial<User>,
    previousName: string,
    profileOwnerId?: string
  ) => {
    if (!user || (profileOwnerId && profileOwnerId !== user.id)) return;
    setUser((prev) => (prev ? { ...prev, ...patch } : null));
    const nextName = patch.name?.trim();
    if (nextName && nextName !== previousName) {
      setPosts((prev) =>
        prev.map((p) => ({
          ...p,
          author: p.author === previousName ? nextName : p.author,
          comments: p.comments.map((c) =>
            c.author === previousName ? { ...c, author: nextName } : c
          ),
        }))
      );
      setReels((prev) =>
        prev.map((r) => (r.author === previousName ? { ...r, author: nextName } : r))
      );
      setStories((prev) =>
        prev.map((s) => (s.author === previousName ? { ...s, author: nextName } : s))
      );
      setMarketItems((prev) =>
        prev.map((m) => (m.seller === previousName ? { ...m, seller: nextName } : m))
      );
      setChatMessages((prev) =>
        prev.map((msg) =>
          msg.sender === previousName ? { ...msg, sender: nextName } : msg
        )
      );
    }
    if (patch.city !== undefined) {
      const nextCity = patch.city.trim() || 'India';
      setSessions((prev) => prev.map((s) => ({ ...s, location: nextCity })));
    }
  };

  const handleUpdateUserSettings = (
    patch: Partial<User>,
    profileOwnerId?: string
  ) => {
    if (!user || (profileOwnerId && profileOwnerId !== user.id)) return;
    setUser((prev) => (prev ? { ...prev, ...patch } : null));
  };

  const handleUploadCover = (coverUrl: string, profileOwnerId?: string) => {
    if (!user || !profileOwnerId || profileOwnerId !== user.id) return;
    handleUpdateUserSettings({ coverUrl }, profileOwnerId);
  };

  const handleChangeDP = (avatarUrl: string, profileOwnerId?: string) => {
    if (!user || !profileOwnerId || profileOwnerId !== user.id) return;
    handleUpdateUserSettings({ avatarUrl }, profileOwnerId);
  };

  const handleProfilePostUpload = (
    caption: string,
    mediaUrl: string | null,
    mediaType: 'image' | 'video',
    mediaMeta?: {
      localMediaId?: string;
      posterUrl?: string;
      mediaEdits?: MediaVisualEdits;
    },
    profileOwnerId?: string
  ) => {
    if (!user || !profileOwnerId || profileOwnerId !== user.id) return;
    handleCreatePost(caption, mediaUrl, mediaType, undefined, mediaMeta);
  };
  // === END: PROFILE ===

  const handleResetSampleData = () => {
    setPosts(INITIAL_POSTS);
    setReels(INITIAL_REELS);
    setMarketItems(INITIAL_MARKET_ITEMS);
    setGroups(INITIAL_GROUPS);
    setStories(INITIAL_STORIES);
    setFriends(INITIAL_FRIENDS);
    setNotifications(INITIAL_NOTIFICATIONS);
  };

  const geminiScreenBorderOverlay = (
    /* === START: FULL-SCREEN GEMINI BORDER === */
    <div aria-hidden="true" className="gemini-screen-overlay">
      <div className="gemini-screen-glow-wrap">
        <div className="gemini-screen-ring">
          <div className="gemini-screen-rotor" />
        </div>
      </div>
      <div className="gemini-screen-ring">
        <div className="gemini-screen-rotor" />
      </div>
    </div>
    /* === END: FULL-SCREEN GEMINI BORDER === */
  );


  const navItems: { id: TabId; label: string; icon: typeof Home; count?: number }[] = [
    { id: 'home', label: t.nav.home, icon: Home },
    { id: 'reels', label: t.nav.reels, icon: Film },
    { id: 'market', label: t.nav.market, icon: ShoppingBag },
    { id: 'chat', label: t.nav.chat, icon: MessageCircle },
    { id: 'profile', label: t.nav.profile, icon: UserIcon },
  ];

  const triggerManualRefresh = () => {
    if (isRefreshingFeedRef.current) return;
    if (viewingProfileUser) {
      setViewingProfileUser(null);
      setViewingProfileFromChat(false);
    }
    if (isFollowPeopleOpen) {
      setIsFollowPeopleOpen(false);
    }
    triggerTabHaptic();
    if (window.scrollY > 12) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      window.setTimeout(() => {
        void executeRefreshRef.current?.();
      }, 220);
      return;
    }
    void executeRefreshRef.current?.();
  };

  const switchTab = (tab: TabId) => {
    if (!viewingProfileUser && !isFollowPeopleOpen && activeTabRef.current === tab) {
      if (window.scrollY > 12) {
        triggerTabHaptic();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        triggerManualRefresh();
      }
      return;
    }
    const prevIdx = getMainTabIndex(activeTabRef.current);
    const nextIdx = getMainTabIndex(tab);
    if (prevIdx !== nextIdx) {
      pendingTabSlideRef.current = {
        startOffsetPct: nextIdx > prevIdx ? 28 : -28,
      };
    } else if (activeTabRef.current !== tab) {
      const subOrder: TabId[] = ['home', 'groups', 'friends'];
      const prevSub = subOrder.indexOf(activeTabRef.current);
      const nextSub = subOrder.indexOf(tab);
      if (prevSub >= 0 && nextSub >= 0 && prevSub !== nextSub) {
        pendingTabSlideRef.current = {
          startOffsetPct: nextSub > prevSub ? 18 : -18,
        };
      }
    }
    triggerTabHaptic();
    if (tab !== 'chat') {
      setMarketplaceChatContext(null);
    }
    setViewingProfileUser(null);
    setViewingProfileFromChat(false);
    setIsFollowPeopleOpen(false);
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenFollowPeople = () => {
    if (
      !viewingProfileUser &&
      !isFollowPeopleOpen &&
      (activeTab === 'home' ||
        activeTab === 'reels' ||
        activeTab === 'chat' ||
        activeTab === 'friends')
    ) {
      homeScrollYRef.current = window.scrollY;
    }
    triggerTabHaptic();
    setViewingProfileUser(null);
    setViewingProfileFromChat(false);
    setIsFollowPeopleOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCloseFollowPeople = () => {
    triggerTabHaptic();
    setIsFollowPeopleOpen(false);
    requestAnimationFrame(() => {
      window.scrollTo({ top: homeScrollYRef.current, behavior: 'auto' });
    });
  };

  const viewingProfileUserRef = useRef(viewingProfileUser);
  const isFollowPeopleOpenRef = useRef(isFollowPeopleOpen);
  useEffect(() => {
    viewingProfileUserRef.current = viewingProfileUser;
    isFollowPeopleOpenRef.current = isFollowPeopleOpen;
  }, [viewingProfileUser, isFollowPeopleOpen]);

  const handleOpenUserProfile = useCallback(
    (authorName: string, fromChat = false, followBackPrompt = false) => {
      if (
        !viewingProfileUserRef.current &&
        !isFollowPeopleOpenRef.current &&
        (activeTabRef.current === 'home' || activeTabRef.current === 'reels')
      ) {
        homeScrollYRef.current = window.scrollY;
      }
      setViewingProfileFromChat(fromChat);
      setViewingProfileFollowBack(followBackPrompt);
      setViewingProfileUser(authorName);
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    []
  );

  // === START: NOTIFICATION ROUTING ===
  const scrollAndHighlightFeedPost = useCallback(
    (postId: number) => {
      const idx = filteredPosts.findIndex((p) => p.id === postId);
      if (idx >= 0) {
        setVisibleHomePostCount((prev) =>
          Math.max(
            prev,
            Math.ceil((idx + 1) / HOME_POSTS_PAGE_SIZE) * HOME_POSTS_PAGE_SIZE
          )
        );
        window.setTimeout(() => {
          homeFlatListRef.current?.scrollToIndex(idx, {
            behavior: 'smooth',
            block: 'center',
          });
          window.setTimeout(() => {
            const el = document.getElementById(`post-${postId}`);
            if (el) {
              el.classList.add('ring-2', 'ring-[#1877F2]');
              window.setTimeout(() => {
                el.classList.remove('ring-2', 'ring-[#1877F2]');
              }, 1500);
            }
          }, 260);
        }, 120);
        return;
      }

      window.setTimeout(() => {
        const el = document.getElementById(`post-${postId}`);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          el.classList.add('ring-2', 'ring-[#1877F2]');
          window.setTimeout(() => {
            el.classList.remove('ring-2', 'ring-[#1877F2]');
          }, 1500);
        }
      }, 120);
    },
    [filteredPosts]
  );

  const handleNotificationClick = (notif: NotificationItem) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === notif.id ? { ...n, read: true } : n))
    );
    triggerTabHaptic();

    const kind = notif.type ?? 'system';

    if (kind === 'post' || kind === 'like' || kind === 'comment' || kind === 'reaction') {
      setSearchQuery('');
      setViewingProfileUser(null);
      setViewingProfileFromChat(false);
      setViewingProfileFollowBack(false);
      setIsFollowPeopleOpen(false);
      setActiveTab('home');

      const matchedPost =
        notif.targetId !== undefined && notif.targetId !== null
          ? postsRef.current.find((p) => String(p.id) === String(notif.targetId))
          : notif.actorName
          ? postsRef.current.find((p) => p.author === notif.actorName)
          : undefined;

      if (!matchedPost) {
        showToast(t.notifications.contentUnavailableToast);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      setFocusedPostCommentDraft('');
      setFocusedPostDetail({
        postId: matchedPost.id,
        openComments: kind === 'comment' || kind === 'post',
      });
      scrollAndHighlightFeedPost(matchedPost.id);
      return;
    }

    if (kind === 'reel') {
      const targetReel =
        notif.targetId !== undefined && notif.targetId !== null
          ? postsRef.current.find(
              (p) =>
                p.mediaType === 'video' &&
                Boolean(p.image) &&
                String(p.id) === String(notif.targetId)
            )
          : notif.actorName
          ? postsRef.current.find(
              (p) =>
                p.mediaType === 'video' &&
                Boolean(p.image) &&
                p.author === notif.actorName
            )
          : undefined;

      setSearchQuery('');
      setViewingProfileUser(null);
      setViewingProfileFromChat(false);
      setViewingProfileFollowBack(false);
      setIsFollowPeopleOpen(false);

      if (!targetReel) {
        setActiveTab('home');
        showToast(t.notifications.contentUnavailableToast);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      setActiveTab('reels');
      setPendingReelId(targetReel.id);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (kind === 'story') {
      const targetStory =
        notif.targetId !== undefined && notif.targetId !== null
          ? stories.find((s) => s.id === String(notif.targetId))
          : notif.actorName
          ? stories.find((s) => s.author === notif.actorName)
          : undefined;

      setViewingProfileUser(null);
      setViewingProfileFromChat(false);
      setViewingProfileFollowBack(false);
      setIsFollowPeopleOpen(false);
      setActiveTab('home');

      if (!targetStory) {
        showToast(t.notifications.contentUnavailableToast);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      setPendingStoryId(targetStory.id);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (kind === 'follow' || kind === 'follower') {
      const candidateNames = [
        ...friendsRef.current.map((f) => f.name),
        ...COMMUNITY_SUGGESTED_PROFILES.map((p) => p.name),
        ...postsRef.current.map((p) => p.author),
      ];
      const matchedName =
        notif.actorName ||
        (notif.targetId
          ? candidateNames.find(
              (name) => deriveUserId(name) === String(notif.targetId)
            )
          : undefined);

      if (!matchedName) {
        setViewingProfileUser(null);
        setViewingProfileFromChat(false);
        setViewingProfileFollowBack(false);
        setIsFollowPeopleOpen(false);
        setActiveTab('friends');
        showToast(t.notifications.contentUnavailableToast);
        return;
      }

      setIsFollowPeopleOpen(false);
      handleOpenUserProfile(matchedName, false, true);
      return;
    }

    if (kind === 'birthday' && notif.actorName) {
      setIsFollowPeopleOpen(false);
      handleOpenUserProfile(notif.actorName, false, false);
      return;
    }

    if (notif.targetTab) {
      setViewingProfileUser(null);
      setViewingProfileFromChat(false);
      setViewingProfileFollowBack(false);
      setIsFollowPeopleOpen(false);
      setActiveTab(notif.targetTab);
    }
  };

  const activeFocusedPost = useMemo(
    () =>
      focusedPostDetail
        ? posts.find((p) => p.id === focusedPostDetail.postId) ?? null
        : null,
    [focusedPostDetail, posts]
  );

  useEffect(() => {
    if (!focusedPostDetail) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setFocusedPostDetail(null);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [focusedPostDetail]);
  // === END: NOTIFICATION ROUTING ===

  const shareContextValue = useMemo(
    () => ({
      openShareSheet: (post: Post) => setSharingTarget({ kind: 'post', post }),
      openMarketShareSheet: (item: MarketItem) =>
        setSharingTarget({ kind: 'market', item }),
    }),
    []
  );

  const homePostKeyExtractor = useCallback((post: Post) => String(post.id), []);

  const renderHomePostItem = useCallback(
    ({ item: post }: { item: Post }) => {
      const activeUser = userRef.current;
      return (
        <PostCard
          post={post}
          currentUserName={activeUser?.name ?? ''}
          currentUserId={activeUser?.id}
          currentUserAvatarUrl={activeUser?.avatarUrl}
          isAdmin={activeUser?.isAdmin}
          friends={friends}
          onReactPost={handleReactPost}
          onDoubleTapLike={handleDoubleTapLikePost}
          onAddComment={handleAddComment}
          onToggleSave={handleToggleSavePost}
          onTogglePin={handleTogglePinPost}
          onEditPost={handleEditPost}
          onDeletePost={handleDeletePost}
          onOpenUserProfile={handleOpenUserProfile}
          onToggleFriendByName={handleToggleFriendByName}
          onVotePoll={handleVotePostPoll}
          onSelectLocation={handleSelectPostLocation}
        />
      );
    },
    [
      friends,
      handleReactPost,
      handleDoubleTapLikePost,
      handleAddComment,
      handleToggleSavePost,
      handleTogglePinPost,
      handleEditPost,
      handleDeletePost,
      handleOpenUserProfile,
      handleToggleFriendByName,
      handleVotePostPoll,
      handleSelectPostLocation,
    ]
  );

  const handleCloseUserProfile = () => {
    setViewingProfileUser(null);
    setViewingProfileFromChat(false);
    setViewingProfileFollowBack(false);
    if (!isFollowPeopleOpen && (activeTab === 'home' || activeTab === 'reels')) {
      requestAnimationFrame(() => {
        window.scrollTo({ top: homeScrollYRef.current, behavior: 'auto' });
      });
    }
  };

  const handleMessageUser = (userName: string) => {
    const targetRoom =
      userName === 'Rahul Sharma'
        ? 'rahul'
        : userName === 'Anjali Verma'
        ? 'anjali'
        : `dm:${userName}`;
    setChatRoomId(targetRoom);
    setViewingProfileUser(null);
    setViewingProfileFromChat(false);
    switchTab('chat');
  };

  const openCameraWithGesture = (
    mode: CameraModalMode,
    target: 'post' | 'story' = 'post'
  ) => {
    setCameraTarget(target);
    setCameraModalMode(mode);
  };

  const handleGalleryPhotoForStudio = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !isSupportedImageFile(file) || file.size > MAX_IMAGE_BYTES) {
      e.target.value = '';
      return;
    }
    const objectUrl = URL.createObjectURL(file);
    switchTab('home');
    setCapturedPostPhoto({ url: objectUrl, file });
    e.target.value = '';
  };

  const handleCreateStoryPhoto = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const isVideo = isSupportedVideoFile(file);
    const isImage = isSupportedImageFile(file);
    if (
      (!isImage && !isVideo) ||
      false
    ) {
      e.target.value = '';
      return;
    }
    const objectUrl = URL.createObjectURL(file);
    switchTab('home');
    setPendingStoryPhoto(null);
    setPendingStoryFile(null);
    setStudioEditorPayload({
      src: objectUrl,
      file,
      type: isVideo ? 'video' : 'image',
      mode: 'story',
      caption: '',
      targetTab: 'home',
    });
    e.target.value = '';
  };

  const handleCreateReelVideo = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !isSupportedVideoFile(file) ) {
      e.target.value = '';
      return;
    }
    const videoUrl = URL.createObjectURL(file);
    switchTab('reels');
    setPendingReelVideoUrl(videoUrl);
    setPendingReelVideoFile(file);
    e.target.value = '';
  };

  const openProfileSection = (sub: ProfileSubTab) => {
    setProfileSubTab(sub);
    switchTab('profile');
  };

  const handleOpenAlertsFromBell = () => {
    triggerTabHaptic();
    setViewingProfileUser(null);
    setIsFollowPeopleOpen(false);
    setProfileSubTab('alerts');
    if (activeTab !== 'profile') {
      pendingTabSlideRef.current = {
        startOffsetPct: 28,
      };
      setActiveTab('profile');
    }
    window.setTimeout(() => {
      const el = document.getElementById('profile-alerts-section');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 90);
  };

  const toggleSearchDrawer = () => {
    setIsSearchOpen((prev) => !prev);
  };

  const handleSelectSearchPost = (post: Post) => {
    setSearchQuery('');
    setViewingProfileUser(null);
    setIsFollowPeopleOpen(false);
    const targetTab: TabId =
      post.mediaType === 'video' && Boolean(post.image) ? 'reels' : 'home';
    setActiveTab(targetTab);

    if (targetTab === 'home') {
      const idx = filteredPosts.findIndex((p) => p.id === post.id);
      if (idx >= 0) {
        setVisibleHomePostCount((prev) =>
          Math.max(prev, Math.ceil((idx + 1) / HOME_POSTS_PAGE_SIZE) * HOME_POSTS_PAGE_SIZE)
        );
        window.setTimeout(() => {
          homeFlatListRef.current?.scrollToIndex(idx, {
            behavior: 'smooth',
            block: 'center',
          });
          window.setTimeout(() => {
            const el = document.getElementById(`post-${post.id}`);
            if (el) {
              el.classList.add('ring-2', 'ring-[#1877F2]');
              window.setTimeout(() => {
                el.classList.remove('ring-2', 'ring-[#1877F2]');
              }, 1400);
            }
          }, 260);
        }, 120);
        return;
      }
    }

    window.setTimeout(() => {
      const el = document.getElementById(`post-${post.id}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.classList.add('ring-2', 'ring-[#1877F2]');
        window.setTimeout(() => {
          el.classList.remove('ring-2', 'ring-[#1877F2]');
        }, 1400);
      }
    }, 120);

};
  if (!user) {
    return (
      <>
        <LoginScreen
          isDark={isDark}
          onToggleDark={() => setIsDark((prev) => !prev)}
          onLogin={handleLogin}
          onDemoLogin={handleDemoLogin}
        />
        {geminiScreenBorderOverlay}
      </>
    );
  }

  const isHomeCluster =
    activeTab === 'home' || activeTab === 'groups' || activeTab === 'friends';
  const activeMainTabIndex = getMainTabIndex(activeTab);
  const isChatProfileView = Boolean(
    viewingProfileUser &&
      viewingProfileFromChat &&
      !isFollowPeopleOpen
  );

  const isInPersonalChat =
    activeTab === 'chat' &&
    chatRoomId !== 'community' &&
    !viewingProfileUser &&
    !isFollowPeopleOpen;

  const hideMainHeaderChrome = isInPersonalChat || isChatProfileView;

  return (
    <ShareContext.Provider value={shareContextValue}>
      <div className="min-h-screen bg-[#F4F6F9] dark:bg-[#000000] text-slate-900 dark:text-[#E4E6EB] pb-8 transition-colors duration-200">
      {!viewingProfileUser && !isFollowPeopleOpen && (
        <PullToRefreshIndicator
          ref={ptrIndicatorRef}
          isRefreshing={isRefreshingFeed}
          threshold={PULL_REFRESH_THRESHOLD}
        />
      )}
      {/* === START: TOP HEADER === */}
      <header
        className={`sticky top-0 z-30 transition-colors duration-200 ${
          hideMainHeaderChrome
            ? 'bg-gradient-to-r from-[#1d4ed8] via-[#4338ca] to-[#6d28d9] dark:from-[#172554] dark:via-[#312e81] dark:to-[#4c1d95] border-b border-indigo-200/35 dark:border-indigo-400/20 shadow-[0_8px_24px_-6px_rgba(67,56,202,0.45)] dark:shadow-[0_8px_24px_-6px_rgba(0,0,0,0.78)]'
            : 'bg-white dark:bg-[#111113] border-b border-slate-200 dark:border-[#242429] shadow-xs'
        }`}
      >
        {hideMainHeaderChrome && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(255,255,255,0.22),transparent_56%),linear-gradient(180deg,rgba(255,255,255,0.14)_0%,transparent_48%)]"
          />
        )}
        <div className="relative z-10 max-w-6xl mx-auto h-[52px] lg:h-14 px-4 sm:px-6 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Back Arrow (on Chat Profile View) + 3D Animated Brand Logo */}
          <div className="flex items-center gap-2.5 min-w-0">
            {isChatProfileView && (
              <button
                type="button"
                onClick={handleCloseUserProfile}
                aria-label={t.userProfile.backToChat}
                title={t.userProfile.backToChat}
                className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 text-white border border-white/25 backdrop-blur-sm flex items-center justify-center transition-colors cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => (isChatProfileView ? handleCloseUserProfile() : switchTab('home'))}
              className="flex items-center whitespace-nowrap shrink-0 cursor-pointer"
            >
              <BrandLogo
                size="md"
                title={t.common.brandName}
                variant={hideMainHeaderChrome ? 'onDark' : 'default'}
              />
            </button>
          </div>

          {/* Zone 2: Desktop Single-line Nav Links (Hidden inside 1-on-1 personal chat & chat profile view) */}
          {!hideMainHeaderChrome && (
            <nav
              ref={desktopNavRef}
              aria-label={t.nav.mainLabel}
              className="relative hidden lg:flex items-center gap-6 h-full"
            >
              {navItems.map((item, idx) => {
                const Icon = item.icon;
                const isActive =
                  item.id === 'home' ? isHomeCluster : activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-desktop-nav-idx={idx}
                    data-skip-press-vibrate="true"
                    onClick={() => switchTab(item.id)}
                    className={`relative h-full px-2 text-sm font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'text-theme-accent'
                        : 'text-slate-600 dark:text-[#B0B3B8] hover:text-slate-900 dark:hover:text-[#E4E6EB]'
                    }`}
                  >
                    <Icon className="w-[18px] h-[18px]" strokeWidth={isActive ? 2.3 : 1.9} />
                    <span>{item.label}</span>
                    {typeof item.count === 'number' && item.count > 0 && (
                      <span className="text-xs font-bold tabular-nums text-theme-accent">
                        ({item.count})
                      </span>
                    )}
                  </button>
                );
              })}
              <div
                ref={desktopNavIndicatorRef}
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 left-0 h-[3.5px] nav-line-glow rounded-t-full transition-[transform,width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
              />
            </nav>
          )}

          {/* Zone 3: Circular Theme Toggle, Search, + Create, & 3-Dots Menu Actions (Hidden inside 1-on-1 personal chat & chat profile view) */}
          {!hideMainHeaderChrome && (
            <div className="flex items-center gap-1 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setIsDark((prev) => !prev)}
                aria-label={isDark ? t.login.switchToLight : t.login.switchToDark}
                aria-pressed={isDark}
                title={isDark ? t.login.switchToLight : t.login.switchToDark}
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#F0F2F5] dark:bg-[#1B1B1F] hover:bg-slate-200 dark:hover:bg-[#2A2A30] text-slate-800 dark:text-[#E4E6EB] flex items-center justify-center transition-colors cursor-pointer shrink-0"
              >
                {isDark ? (
                  <Sun className="w-[17px] h-[17px] sm:w-[18px] sm:h-[18px] text-amber-400" />
                ) : (
                  <Moon className="w-[17px] h-[17px] sm:w-[18px] sm:h-[18px]" />
                )}
              </button>

              <button
                type="button"
                onClick={toggleSearchDrawer}
                aria-label={t.nav.search}
                aria-expanded={isSearchOpen}
                className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                  isSearchOpen || searchQuery
                    ? 'bg-theme-tint'
                    : 'bg-[#F0F2F5] dark:bg-[#1B1B1F] hover:bg-slate-200 dark:hover:bg-[#2A2A30] text-slate-800 dark:text-[#E4E6EB]'
                }`}
              >
                <Search className="w-[17px] h-[17px] sm:w-[18px] sm:h-[18px]" />
              </button>

              <button
                type="button"
                onClick={handleOpenAlertsFromBell}
                aria-label={t.nav.notificationsBell}
                title={t.nav.notificationsBell}
                aria-pressed={
                  activeTab === 'profile' &&
                  profileSubTab === 'alerts' &&
                  !viewingProfileUser &&
                  !isFollowPeopleOpen
                }
                className={`relative w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                  activeTab === 'profile' &&
                  profileSubTab === 'alerts' &&
                  !viewingProfileUser &&
                  !isFollowPeopleOpen
                    ? 'bg-theme-tint'
                    : 'bg-[#F0F2F5] dark:bg-[#1B1B1F] hover:bg-slate-200 dark:hover:bg-[#2A2A30] text-slate-800 dark:text-[#E4E6EB]'
                }`}
              >
                <Bell className="w-[17px] h-[17px] sm:w-[18px] sm:h-[18px]" />
                {unreadAlertCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#E41E3F] text-white text-[10px] font-bold flex items-center justify-center tabular-nums ring-2 ring-white dark:ring-[#111113]">
                    {unreadAlertCount > 99 ? '99+' : unreadAlertCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setIsCreateSheetOpen(true)}
                aria-label={t.nav.createNew}
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#F0F2F5] dark:bg-[#1B1B1F] hover:bg-slate-200 dark:hover:bg-[#2A2A30] text-slate-800 dark:text-[#E4E6EB] flex items-center justify-center transition-colors cursor-pointer shrink-0"
              >
                <Plus className="w-[18px] h-[18px] sm:w-5 sm:h-5" />
              </button>

              <button
                type="button"
                onClick={() => setIsMenuSheetOpen(true)}
                aria-label={t.nav.menuSettings}
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#F0F2F5] dark:bg-[#1B1B1F] hover:bg-slate-200 dark:hover:bg-[#2A2A30] text-slate-800 dark:text-[#E4E6EB] flex items-center justify-center transition-colors cursor-pointer shrink-0"
              >
                <MoreVertical className="w-[18px] h-[18px] sm:w-5 sm:h-5" />
              </button>
            </div>
          )}
        </div>

        {/* Mobile/Tablet Top Tab Bar (Hidden inside 1-on-1 personal chat & chat profile view) */}
        {!hideMainHeaderChrome && (
          <nav
            aria-label={t.nav.mobileLabel}
            className="relative lg:hidden grid grid-cols-5 border-t border-slate-100 dark:border-[#242429]"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.id === 'home' ? isHomeCluster : activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-skip-press-vibrate="true"
                  onClick={() => switchTab(item.id)}
                  aria-label={item.label}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative h-[44px] flex items-center justify-center transition-colors cursor-pointer ${
                    isActive
                      ? 'text-theme-accent'
                      : 'text-slate-500 dark:text-[#B0B3B8] hover:text-slate-800 dark:hover:text-[#E4E6EB]'
                  }`}
                >
                  <div className="relative">
                    <Icon className="w-[21px] h-[21px]" strokeWidth={isActive ? 2.4 : 1.9} />
                    {typeof item.count === 'number' && item.count > 0 && (
                      <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-[#E41E3F] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                        {item.count}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
            <div
              ref={mobileNavIndicatorRef}
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0 left-0 w-1/5 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{ transform: `translate3d(${activeMainTabIndex * 100}%, 0, 0)` }}
            >
              <div className="mx-2 h-[3.5px] nav-line-glow rounded-t-full" />
            </div>
          </nav>
        )}
      </header>
      {/* === END: TOP HEADER === */}

      {/* Live App Update / Maintenance Alert Banner (Controlled from Admin Panel) */}
      {adminConfig.bannerEnabled && !isBannerDismissedForSession && (
        <div
          role="status"
          className={`w-full px-3 sm:px-6 py-2 text-xs font-bold flex items-center justify-center gap-2.5 border-b ${
            adminConfig.bannerTone === 'maintenance'
              ? 'bg-amber-500 text-slate-950 border-amber-600/30'
              : 'bg-gradient-to-r from-[#1877F2] via-indigo-600 to-purple-600 text-white border-white/15'
          }`}
        >
          {adminConfig.bannerTone === 'maintenance' ? (
            <Wrench className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <Megaphone className="w-3.5 h-3.5 shrink-0" />
          )}
          <span className="truncate">{adminConfig.bannerText}</span>
          <button
            type="button"
            onClick={() => setIsBannerDismissedForSession(true)}
            aria-label="Dismiss announcement banner"
            className="w-6 h-6 rounded-full hover:bg-black/15 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Responsive Container */}
      <main
        className={`max-w-6xl mx-auto px-2 sm:px-5 ${
          isInPersonalChat ? 'pt-2 sm:pt-3' : 'pt-4 sm:pt-6'
        } grid grid-cols-1 lg:grid-cols-12 gap-6 items-start`}
      >
        {/* Left Sidebar (Desktop) */}
        <aside className="hidden lg:block lg:col-span-3 space-y-4 sticky top-20">
          <div className="bg-white dark:bg-[#111113] border border-zinc-300 dark:border-[#303038] shadow-sm rounded-2xl p-5">
            <button
              type="button"
              onClick={() => handleOpenUserProfile(user.name)}
              aria-label={t.userProfile.viewProfileAria(user.name)}
              className="w-full flex items-center gap-3 text-left cursor-pointer group"
            >
              <UserAvatar
                name={user.name}
                avatarUrl={user.avatarUrl}
                sizeClass="w-12 h-12"
                textClass="text-lg"
              />
              <div className="min-w-0">
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-[#E4E6EB] flex items-center gap-1 truncate group-hover:underline">
                  <span className="truncate">{user.name}</span>
                  {user.verified && (
                    <BadgeCheck className="w-4 h-4 text-[#1877F2] fill-[#1877F2] stroke-white shrink-0" />
                  )}
                </h2>
                <p className="text-xs text-slate-500 dark:text-[#B0B3B8] truncate">
                  {user.isProfileLocked
                    ? `@${user.username || deriveUsername(user.name)} · ${t.profile.lockProfile.lockedStatusTag}`
                    : user.isAdmin
                    ? t.common.founderAdmin
                    : `@${user.username || deriveUsername(user.name)}${user.city ? ` · ${user.city}` : ''}`}
                </p>
              </div>
            </button>

            <p className="mt-3 text-xs text-slate-600 dark:text-[#B0B3B8] leading-relaxed line-clamp-3">
              {user.bio}
            </p>

            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-[#242429] flex items-center justify-between text-xs text-slate-600 dark:text-[#B0B3B8] tabular-nums">
              <span>{t.sidebar.postsCount(myPosts.length)}</span>
              <span aria-hidden="true">·</span>
              <span>{t.sidebar.savedCount(savedPosts.length)}</span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => openProfileSection('saved')}
                className="min-h-[40px] px-3 py-2 rounded-xl bg-slate-100 dark:bg-[#1B1B1F] hover:bg-slate-200/80 dark:hover:bg-[#2A2A30] text-slate-800 dark:text-[#E4E6EB] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                {t.sidebar.saved}
              </button>
              <button
                type="button"
                onClick={() => openProfileSection('settings')}
                className="min-h-[40px] px-3 py-2 rounded-xl bg-theme-tint hover:opacity-90 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap"
              >
                {t.sidebar.settings}
              </button>
            </div>
          </div>
        </aside>

        {/* Center Main Column (Horizontal Swipe Surface) */}
        <div
          ref={swipeContainerRef}
          className="lg:col-span-6 overflow-x-clip touch-pan-y"
        >
          <div ref={swipeContentRef}>
          <div ref={pullRefreshWrapperRef} className="space-y-4">

          {/* Sub-navigation Switcher for Home Cluster (Feed | Groups | Friends) */}
          {isHomeCluster && !viewingProfileUser && !isFollowPeopleOpen && (
            <div className="grid grid-cols-3 gap-1 p-1 bg-white dark:bg-[#111113] border border-zinc-300 dark:border-[#303038] shadow-sm rounded-2xl">
              <button
                type="button"
                onClick={() => switchTab('home')}
                className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  activeTab === 'home'
                    ? 'btn-royal-glow'
                    : 'border border-transparent text-slate-600 dark:text-[#B0B3B8] hover:bg-slate-100 dark:hover:bg-[#1B1B1F]'
                }`}
              >
                {t.subNav.publicFeed}
              </button>
              <button
                type="button"
                onClick={() => switchTab('groups')}
                className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  activeTab === 'groups'
                    ? 'btn-royal-glow'
                    : 'border border-transparent text-slate-600 dark:text-[#B0B3B8] hover:bg-slate-100 dark:hover:bg-[#1B1B1F]'
                }`}
              >
                {t.subNav.groupsCount(groups.length)}
              </button>
              <button
                type="button"
                onClick={() => switchTab('friends')}
                className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  activeTab === 'friends'
                    ? 'btn-royal-glow'
                    : 'border border-transparent text-slate-600 dark:text-[#B0B3B8] hover:bg-slate-100 dark:hover:bg-[#1B1B1F]'
                }`}
              >
                {t.subNav.friendsCount(addedFriendCount)}
              </button>
            </div>
          )}

          {/* === START: PROFILE === Dedicated Clickable User Profile View */}
          {viewingProfileUser !== null && (
            <UserProfileView
              key={viewingProfileUser}
              targetUserName={viewingProfileUser}
              currentUser={user}
              posts={posts}
              stories={stories}
              reels={reels}
              friends={friends}
              friendCount={addedFriendCount}
              onBack={handleCloseUserProfile}
              hideFeedContent={viewingProfileFromChat}
              isFollowBackPrompt={viewingProfileFollowBack}
              onSelectUserProfile={(name) => handleOpenUserProfile(name, viewingProfileFromChat)}
              onToggleFriendByName={handleToggleFriendByName}
              onMessageUser={handleMessageUser}
              onEditOwnProfile={() => {
                setViewingProfileUser(null);
                setViewingProfileFromChat(false);
                openProfileSection('settings');
              }}
              onUpdateCover={handleUploadCover}
              onUpdateAvatar={handleChangeDP}
              onProfilePostUpload={handleProfilePostUpload}
              onAddStory={handleAddStory}
              onShowToast={showToast}
              onToggleProfileLock={() =>
                handleUpdateUserSettings({ isProfileLocked: !user.isProfileLocked }, user.id)
              }
              onOpenFriends={() => {
                setViewingProfileUser(null);
                setViewingProfileFromChat(false);
                switchTab('friends');
              }}
              onReactPost={handleReactPost}
              onDoubleTapLike={handleDoubleTapLikePost}
              onAddComment={handleAddComment}
              onToggleSave={handleToggleSavePost}
              onTogglePin={handleTogglePinPost}
              onEditPost={handleEditPost}
              onDeletePost={handleDeletePost}
              onVotePoll={handleVotePostPoll}
              onSelectLocation={handleSelectPostLocation}
            />
          )}
          {/* === END: PROFILE === */}

          {/* Dedicated Follow People / Discover People Page */}
          {viewingProfileUser === null && isFollowPeopleOpen && (
            <FollowPeopleView
              currentUserName={user.name}
              friends={friends}
              posts={posts}
              stories={stories}
              globalSearchQuery={searchQuery}
              onBack={handleCloseFollowPeople}
              onToggleFollowByName={handleToggleFriendByName}
              onOpenUserProfile={handleOpenUserProfile}
              onOpenFriends={() => switchTab('friends')}
            />
          )}

          {/* Keep Home Feed mounted when viewing a profile or Follow People so scroll position & comment state stay preserved */}
          {activeTab === 'home' && (
            <div
              className={
                viewingProfileUser || isFollowPeopleOpen ? 'hidden' : 'space-y-4'
              }
            >
              <StoriesBar
                stories={stories}
                currentUserName={user.name}
                currentUserAvatarUrl={user.avatarUrl}
                userCity={user.city}
                isProfileLocked={Boolean(user.isProfileLocked)}
                externalStoryPhoto={pendingStoryPhoto}
                externalStoryFile={pendingStoryFile}
                externalStoryMediaType={pendingStoryMediaType}
                onClearExternalStoryPhoto={() => {
                  setPendingStoryPhoto(null);
                  setPendingStoryFile(null);
                }}
                externalOpenStoryId={pendingStoryId}
                onClearExternalOpenStoryId={() => setPendingStoryId(null)}
                onOpenCameraForStory={() => openCameraWithGesture('photo', 'story')}
                onAddStory={handleAddStory}
                onMarkViewed={handleMarkStoryViewed}
                onOpenUserProfile={handleOpenUserProfile}
                onReplyStory={handleReplyToStory}
                onShowToast={showToast}
              />

              <PostComposer
                userName={user.name}
                userAvatarUrl={user.avatarUrl}
                userCity={user.city}
                textareaRef={composerRef}
                capturedPhoto={capturedPostPhoto}
                onClearCapturedPhoto={() => setCapturedPostPhoto(null)}
                capturedVideo={capturedPostVideo}
                onClearCapturedVideo={() => setCapturedPostVideo(null)}
                onCreatePost={handleCreatePost}
                onAddStory={handleAddStory}
                onShowToast={showToast}
                onOpenCamera={() => openCameraWithGesture('photo', 'post')}
                onOpenLive={() => openCameraWithGesture('live', 'post')}
                onOpenFullComposer={() => setIsCreatePostModalOpen(true)}
              />

              <FlatList
                ref={homeFlatListRef}
                data={paginatedHomePosts}
                renderItem={renderHomePostItem}
                keyExtractor={homePostKeyExtractor}
                initialNumToRender={HOME_POSTS_PAGE_SIZE}
                maxToRenderPerBatch={HOME_POSTS_PAGE_SIZE}
                windowSize={3}
                estimatedItemSize={460}
                itemGapPx={16}
                onEndReached={handleLoadMoreHomePosts}
                onEndReachedThreshold={0.45}
                useWindowScroll
                extraData={user.avatarUrl}
                ariaLabel={t.subNav.publicFeed}
                ListEmptyComponent={
                  <div className="bg-white dark:bg-[#111113] border border-zinc-300 dark:border-[#303038] shadow-sm rounded-2xl p-8 text-center">
                    <p className="text-sm text-slate-600 dark:text-[#B0B3B8]">
                      {searchQuery
                        ? t.feed.noSearchPosts(searchQuery)
                        : t.feed.noPosts}
                    </p>
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        className="mt-3 min-h-[40px] px-4 py-1.5 rounded-xl bg-slate-100 dark:bg-[#1B1B1F] hover:bg-slate-200 dark:hover:bg-[#2A2A30] text-slate-800 dark:text-[#E4E6EB] text-xs font-semibold cursor-pointer"
                      >
                        {t.feed.resetSearch}
                      </button>
                    )}
                  </div>
                }
                ListFooterComponent={
                  hasMoreHomePosts ? (
                    <div className="py-4 flex items-center justify-center">
                      <Loader2 className="w-5 h-5 animate-spin text-[#1877F2]" />
                    </div>
                  ) : null
                }
              />
            </div>
          )}

          {!viewingProfileUser && !isFollowPeopleOpen && activeTab === 'groups' && (
            <GroupsView
              groups={groups}
              searchQuery={searchQuery}
              onToggleJoin={handleToggleJoinGroup}
              onCreateGroup={handleCreateGroup}
            />
          )}

          {!viewingProfileUser && !isFollowPeopleOpen && activeTab === 'reels' && (
            <ReelsView
              posts={posts}
              friends={friends}
              currentUserName={user.name}
              currentUserId={user.id}
              currentUserAvatarUrl={user.avatarUrl ?? undefined}
              userCity={user.city}
              isAdmin={user.isAdmin}
              searchQuery={searchQuery}
              externalReelVideoUrl={pendingReelVideoUrl}
              externalReelVideoFile={pendingReelVideoFile}
              onClearExternalReelVideo={() => {
                setPendingReelVideoUrl(null);
                setPendingReelVideoFile(null);
              }}
              focusedReelId={pendingReelId}
              onClearFocusedReel={() => setPendingReelId(null)}
              onCreateVideoPost={(caption, mediaUrl, mediaMeta) =>
                handleCreatePost(caption, mediaUrl, 'video', undefined, mediaMeta)
              }
              onAddStory={handleAddStory}
              onShowToast={showToast}
              onOpenVideoCamera={() => openCameraWithGesture('video', 'post')}
              onReactPost={handleReactPost}
              onDoubleTapLike={handleDoubleTapLikePost}
              onAddComment={handleAddComment}
              onToggleSave={handleToggleSavePost}
              onTogglePin={handleTogglePinPost}
              onEditPost={handleEditPost}
              onDeletePost={handleDeletePost}
              onOpenUserProfile={handleOpenUserProfile}
              onToggleFriendByName={handleToggleFriendByName}
              onVotePoll={handleVotePostPoll}
              onSelectLocation={handleSelectPostLocation}
            />
          )}

          {!viewingProfileUser && !isFollowPeopleOpen && activeTab === 'market' && (
            /* === START: STORE === */
            <MarketView
              items={marketItems}
              currentUserName={user.name}
              currentUserAvatarUrl={user.avatarUrl}
              currentUserCity={user.city}
              isAdmin={user.isAdmin}
              searchQuery={searchQuery}
              focusedItemId={focusedMarketItemId}
              onClearFocusedItem={() => setFocusedMarketItemId(null)}
              onAddListing={handleAddMarketListing}
              onDeleteListing={handleDeleteMarketListing}
              onContactSeller={handleContactSeller}
              onShowToast={showToast}
            />
            /* === END: STORE === */
          )}

          {!viewingProfileUser && !isFollowPeopleOpen && activeTab === 'chat' && (
            <ChatView
              currentUserName={user.name}
              messages={chatMessages}
              friends={friends}
              initialRoomId={chatRoomId}
              marketplaceContext={marketplaceChatContext}
              mutedRooms={mutedChatRooms}
              blockedUsers={blockedChatUsers}
              onRoomChange={setChatRoomId}
              onBackToMarketplace={handleBackToMarketplace}
              onDismissMarketplaceContext={() => setMarketplaceChatContext(null)}
              onSendMessage={handleSendMessage}
              onUpdateMessageTranslations={handleUpdateMessageTranslations}
              onOpenFollowPeople={handleOpenFollowPeople}
              onOpenUserProfile={(name) => handleOpenUserProfile(name, true)}
              onToggleMuteRoom={handleToggleMuteChatRoom}
              onClearRoomMessages={handleClearChatRoom}
              onDeleteMarkedMessages={handleDeleteMarkedMessages}
              recycleBinItems={chatRecycleBin}
              onRestoreRecycleItem={handleRestoreRecycleItem}
              onDeleteRecycleItemForever={handleDeleteRecycleItemForever}
              onEmptyRecycleBin={handleEmptyRecycleBin}
              onBlockAndReportUser={handleBlockAndReportUser}
              onUnblockUser={handleUnblockUser}
              onShowToast={showToast}
              callMode={adminConfig.callMode}
            />
          )}

          {!viewingProfileUser && !isFollowPeopleOpen && activeTab === 'friends' && (
            <FriendsView
              friends={friends}
              searchQuery={searchQuery}
              onToggleFriend={handleToggleFriend}
              onOpenUserProfile={handleOpenUserProfile}
              onOpenFollowPeople={handleOpenFollowPeople}
            />
          )}

          {!viewingProfileUser && !isFollowPeopleOpen && activeTab === 'profile' && (
            /* === START: PROFILE === */
            <ProfileView
              user={user}
              viewedProfileUser={user}
              sessions={sessions}
              myPosts={myPosts}
              savedPosts={savedPosts}
              myReelsCount={myReelsCount}
              totalViews={totalDashboardViews}
              friendCount={addedFriendCount}
              joinedGroupCount={joinedGroupCount}
              notifications={notifications}
              isDark={isDark}
              themeColor={themeColor}
              notifPrefs={notifPrefs}
              initialSubTab={profileSubTab}
              onToggleDark={() => setIsDark((prev) => !prev)}
              onChangeThemeColor={setThemeColor}
              onUpdateNotifPrefs={setNotifPrefs}
              onUpdateAvatar={handleChangeDP}
              onUpdateCover={handleUploadCover}
              onUpdatePersonalDetails={handleUpdatePersonalDetails}
              onUpdateUserSettings={handleUpdateUserSettings}
              onProfilePostUpload={handleProfilePostUpload}
              onAddStory={handleAddStory}
              onShowToast={showToast}
              onLogoutAllDevices={handleLogoutAllDevices}
              onResetSampleData={handleResetSampleData}
              onReactPost={handleReactPost}
              onDoubleTapLike={handleDoubleTapLikePost}
              onAddComment={handleAddComment}
              onToggleSave={handleToggleSavePost}
              onTogglePin={handleTogglePinPost}
              onEditPost={handleEditPost}
              onDeletePost={handleDeletePost}
              onMarkAllRead={handleMarkAllRead}
              onNotificationClick={handleNotificationClick}
              onSendBirthdayWish={handleSendBirthdayWish}
              friends={friends}
              onOpenFriends={() => switchTab('friends')}
              onGoToHome={() => switchTab('home')}
              onOpenUserProfile={handleOpenUserProfile}
              onToggleFriendByName={handleToggleFriendByName}
              onVotePoll={handleVotePostPoll}
              onSelectLocation={handleSelectPostLocation}
              adminConfig={adminConfig}
              supportTickets={supportTickets}
              onRefreshSupportTickets={handleRefreshSupportTickets}
              onCreateSupportTicket={handleCreateSupportTicket}
              onReplySupportTicket={handleReplySupportTicket}
              onUpdateSupportTicketStatus={handleUpdateSupportTicketStatus}
              onUpdateAdminConfig={handleUpdateAdminConfig}
            />
            /* === END: PROFILE === */
          )}
          </div>
          </div>
        </div>

        {/* Right Discovery Rail (Desktop) */}
        <aside className="hidden lg:block lg:col-span-3 space-y-4 sticky top-20">
          <div className="bg-white dark:bg-[#111113] border border-zinc-300 dark:border-[#303038] shadow-sm rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-sm font-bold text-slate-900 dark:text-[#E4E6EB]">
                {t.followPeople.title}
              </h2>
              <button
                type="button"
                onClick={handleOpenFollowPeople}
                className="text-xs font-semibold text-[#1877F2] dark:text-[#60A5FA] hover:underline cursor-pointer whitespace-nowrap"
              >
                {t.common.seeAll}
              </button>
            </div>

            {discoverSuggestions.length === 0 ? (
              <div className="py-3 text-center space-y-2">
                <p className="text-xs text-slate-500 dark:text-[#B0B3B8]">
                  {t.followPeople.emptyTitle}
                </p>
                <button
                  type="button"
                  onClick={() => switchTab('friends')}
                  className="text-xs font-semibold text-[#1877F2] dark:text-[#60A5FA] hover:underline cursor-pointer"
                >
                  {t.followPeople.viewFriendsBtn}
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-[#242429]">
                {discoverSuggestions.slice(0, 3).map((person) => (
                  <div
                    key={person.name}
                    className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-2.5"
                  >
                    <button
                      type="button"
                      onClick={() => handleOpenUserProfile(person.name)}
                      aria-label={t.userProfile.viewProfileAria(person.name)}
                      className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer group"
                    >
                      <UserAvatar
                        name={person.name}
                        sizeClass="w-9 h-9"
                        textClass="text-sm"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 dark:text-[#E4E6EB] group-hover:underline truncate">
                          {person.name}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-[#B0B3B8] tabular-nums truncate">
                          {t.sidebar.mutualFriends(person.mutualCount)}
                        </p>
                      </div>
                    </button>

                    <FollowGlassButton
                      isFollowing={false}
                      onClick={() => handleToggleFriendByName(person.name, person.city)}
                      size="xs"
                      showIcon={false}
                      followLabel={t.followPeople.followBtn}
                      ariaLabel={t.friends.addFriendAria(person.name, false)}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white dark:bg-[#111113] border border-zinc-300 dark:border-[#303038] shadow-sm rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-sm font-bold text-slate-900 dark:text-[#E4E6EB]">
                {t.sidebar.communityGroups}
              </h2>
              <button
                type="button"
                onClick={() => switchTab('groups')}
                className="text-xs font-semibold text-[#1877F2] dark:text-[#60A5FA] hover:underline cursor-pointer whitespace-nowrap"
              >
                {t.common.seeAll}
              </button>
            </div>
            <div className="space-y-2.5">
              {groups.slice(0, 2).map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => switchTab('groups')}
                  className="w-full text-left block py-1.5 hover:bg-slate-50 dark:hover:bg-[#1B1B1F]/60 rounded-lg px-1.5 -mx-1.5 transition-colors cursor-pointer"
                >
                  <p className="text-xs font-bold text-slate-900 dark:text-[#E4E6EB] truncate">
                    {g.name}
                  </p>
                  <span className="text-[11px] text-slate-500 dark:text-[#B0B3B8] tabular-nums block mt-0.5">
                    {g.category} · {t.sidebar.membersCount(g.members.toLocaleString('en-IN'))}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </aside>
      </main>

      {/* Modals & Full-Screen Menus */}
      <LiveCameraModal
        isOpen={cameraModalMode !== null}
        mode={cameraModalMode ?? 'live'}
        target={cameraTarget}
        userCity={user.city}
        onClose={() => setCameraModalMode(null)}
        onPublishLiveSummary={handlePublishLiveSummary}
        onCaptureMedia={(mediaUrl, mediaType, mediaFile, caption, mediaMeta) => {
          const isStoryDest = mediaMeta?.destination === 'story' || (mediaMeta?.destination !== 'post' && cameraTarget === 'story');
          setCameraModalMode(null);
          setStudioEditorPayload({ src: mediaUrl, file: mediaFile ?? null, type: mediaType, mode: isStoryDest ? 'story' : 'post', caption: caption ?? '', targetTab: mediaType === 'video' && activeTab === 'reels' ? 'reels' : 'home' });
        }}
      />
      <Suspense fallback={null}><StudioEditorBridge
        isOpen={Boolean(studioEditorPayload)}
        mediaSrc={studioEditorPayload?.src ?? null}
        mediaFile={studioEditorPayload?.file ?? null}
        mediaType={studioEditorPayload?.type ?? 'image'}
        initialMode={studioEditorPayload?.mode ?? 'post'}
        initialCaption={studioEditorPayload?.caption ?? ''}
        onClose={() => {
          setStudioEditorPayload(null);
          if (typeof document !== 'undefined') {
            document.documentElement.classList.toggle('dark', isDark);
            document.body.style.backgroundColor = '';
            document.body.style.color = '';
          }
        }}
        onShowToast={showToast}
        onPublish={async (res) => {
          const destTab = studioEditorPayload?.targetTab ?? 'home';
          setStudioEditorPayload(null);
          if (typeof document !== 'undefined') {
            document.documentElement.classList.toggle('dark', isDark);
            document.body.style.backgroundColor = '';
            document.body.style.color = '';
          }
          try {
            const hasRealBytes = res.file && res.file.size > 0;
            const persisted = hasRealBytes
              ? await persistMediaAsset(res.file, res.mediaType)
              : { url: res.previewUrl, localMediaId: '', posterUrl: undefined, mimeType: res.mediaType === 'video' ? 'video/mp4' : 'image/jpeg', size: 0, mediaType: res.mediaType };
            const finalMediaUrl =
              persisted.url && !persisted.url.startsWith('blob:')
                ? persisted.url
                : res.previewUrl || persisted.url;
            if (res.destination === 'story') {
              setPendingStoryPhoto(null);
              setPendingStoryFile(null);
              handleAddStory(res.caption || 'My Story', persisted.url || finalMediaUrl, res.mediaType, res.mediaEdits, { localMediaId: persisted.localMediaId, posterUrl: persisted.posterUrl || (res.mediaType === "image" ? finalMediaUrl : undefined) });
              switchTab('home');
            } else {
              handleCreatePost(res.caption || '', persisted.url || finalMediaUrl, res.mediaType, undefined, { localMediaId: persisted.localMediaId, posterUrl: persisted.posterUrl, mediaEdits: res.mediaEdits });
              switchTab(res.mediaType === 'video' && destTab === 'reels' ? 'reels' : 'home');
            }
          } catch {
            if (res.destination === 'story') {
              setPendingStoryPhoto(null);
              setPendingStoryFile(null);
              handleAddStory(res.caption || 'My Story', res.previewUrl, res.mediaType, res.mediaEdits);
              switchTab('home');
            } else {
              handleCreatePost(res.caption || '', res.previewUrl, res.mediaType, undefined, { mediaEdits: res.mediaEdits });
              switchTab('home');
            }
          }
        }}
      />
      </Suspense>

      <input
        id="studioPhotoInput"
        ref={studioPhotoInputRef}
        type="file"
        accept={IMAGE_ACCEPT}
        onChange={handleGalleryPhotoForStudio}
        className="sr-only"
      />

      <input
        id="storyPhotoInput"
        ref={storyPhotoInputRef}
        type="file"
        accept={GALLERY_ACCEPT}
        onChange={handleCreateStoryPhoto}
        className="sr-only"
      />

      <input
        id="reelVideoInput"
        ref={reelVideoInputRef}
        type="file"
        accept={VIDEO_ACCEPT}
        onChange={handleCreateReelVideo}
        className="sr-only"
      />

      <CreateMenuSheet
        isOpen={isCreateSheetOpen}
        onClose={() => setIsCreateSheetOpen(false)}
        onCreatePost={() => {
          setIsCreateSheetOpen(false);
          setIsCreatePostModalOpen(true);
        }}
        onOpenCamera={() => openCameraWithGesture('photo', 'post')}
        onUploadCropPhoto={() => {
          studioPhotoInputRef.current?.click();
        }}
        onAddStory={() => {
          storyPhotoInputRef.current?.click();
        }}
        onCreateReel={() => {
          reelVideoInputRef.current?.click();
        }}
        onGoLive={() => openCameraWithGesture('live', 'post')}
      />

      <CreatePostModal
        isOpen={isCreatePostModalOpen}
        userName={user.name}
        userAvatarUrl={user.avatarUrl}
        userCity={user.city}
        defaultPrivacy={user.privacyMode ?? 'public'}
        friends={friends}
        onClose={() => setIsCreatePostModalOpen(false)}
        onCreatePost={(text, mediaUrl, mediaType, attachment, mediaMeta, extraMeta) => {
          handleCreatePost(text, mediaUrl, mediaType, attachment, mediaMeta, extraMeta);
          setSearchQuery('');
          setViewingProfileUser(null);
          setViewingProfileFromChat(false);
          setViewingProfileFollowBack(false);
          setIsFollowPeopleOpen(false);
          setActiveTab('home');
          setIsCreatePostModalOpen(false);
          window.scrollTo({ top: 0, behavior: 'smooth' });
          showToast('Post published successfully! ✓');
        }}
        onAddStory={handleAddStory}
        onShowToast={showToast}
      />

      <AppMenuSheet
        isOpen={isMenuSheetOpen}
        user={user}
        isDark={isDark}
        savedCount={savedPosts.length}
        myPostsCount={myPosts.length}
        totalViews={totalDashboardViews}
        groupsCount={groups.length}
        marketCount={marketItems.length}
        onClose={() => setIsMenuSheetOpen(false)}
        onToggleDark={() => setIsDark((prev) => !prev)}
        onOpenProfile={() => openProfileSection('posts')}
        onOpenDashboard={() => {
          openProfileSection('posts');
          setTimeout(() => {
            document
              .getElementById('professional-dashboard')
              ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }, 120);
        }}
        onOpenSaved={() => openProfileSection('saved')}
        onOpenGroups={() => switchTab('groups')}
        onOpenMarket={() => switchTab('market')}
        onOpenSettings={() => openProfileSection('settings')}
        onLogout={handleLogout}
      />

      <ShareBottomSheet
        target={sharingTarget}
        friends={friends}
        currentUserName={user.name}
        onClose={() => setSharingTarget(null)}
        onShareToFriends={handleShareTargetToFriends}
        onShowToast={showToast}
      />

      <GlobalSearchOverlay
        isOpen={isSearchOpen}
        query={searchQuery}
        onQueryChange={setSearchQuery}
        onClose={() => setIsSearchOpen(false)}
        currentUser={user}
        friends={friends}
        posts={posts}
        stories={stories}
        onSelectPerson={handleOpenUserProfile}
        onSelectPost={handleSelectSearchPost}
        onToggleFriendByName={handleToggleFriendByName}
      />

      {/* === START: NOTIFICATION ROUTING === Focused Post Detail & Comments Modal */}
      {activeFocusedPost &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t.notifications.postDetailModalTitle}
            style={{ zIndex: 9999 }}
            className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center p-0 sm:p-4"
          >
            <div
              onClick={(e) => {
                e.stopPropagation();
                setFocusedPostDetail(null);
              }}
              aria-hidden="true"
              className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm"
            />
            <div
              onClick={(e) => e.stopPropagation()}
              style={{ zIndex: 10 }}
              className="relative z-10 w-full max-w-xl max-h-[92dvh] bg-white dark:bg-[#111113] rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-[#242429] shadow-2xl flex flex-col overflow-hidden"
            >
              <div className="shrink-0 px-4 py-3 border-b border-slate-100 dark:border-[#242429] flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="font-display text-base font-bold text-slate-900 dark:text-[#E4E6EB] truncate">
                    {t.notifications.postDetailModalTitle}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-[#B0B3B8] truncate">
                    {activeFocusedPost.author}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setFocusedPostDetail(null)}
                  aria-label={t.common.close}
                  className="min-h-[40px] min-w-[40px] rounded-xl text-slate-500 dark:text-[#B0B3B8] hover:bg-slate-100 dark:hover:bg-[#1B1B1F] flex items-center justify-center cursor-pointer shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 sm:p-4 space-y-4">
                <PostCard
                  post={activeFocusedPost}
                  currentUserName={user.name}
                  currentUserId={user.id}
                  currentUserAvatarUrl={user.avatarUrl}
                  isAdmin={user.isAdmin}
                  friends={friends}
                  onReactPost={handleReactPost}
                  onDoubleTapLike={handleDoubleTapLikePost}
                  onAddComment={handleAddComment}
                  onToggleSave={handleToggleSavePost}
                  onTogglePin={handleTogglePinPost}
                  onEditPost={handleEditPost}
                  onDeletePost={(postId) => {
                    handleDeletePost(postId);
                    setFocusedPostDetail(null);
                  }}
                  onOpenUserProfile={(name) => {
                    setFocusedPostDetail(null);
                    handleOpenUserProfile(name);
                  }}
                  onToggleFriendByName={handleToggleFriendByName}
                  onVotePoll={handleVotePostPoll}
                  onSelectLocation={handleSelectPostLocation}
                />

                <div className="border-t border-slate-100 dark:border-[#242429] pt-3 space-y-2.5">
                  <h4 className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-[#B0B3B8]">
                    {t.postCard.commentsModalTitle(activeFocusedPost.comments.length)}
                  </h4>

                  {activeFocusedPost.comments.length === 0 ? (
                    <p className="py-4 text-center text-xs sm:text-sm text-slate-500 dark:text-[#B0B3B8]">
                      {t.postCard.noCommentsYet}
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {activeFocusedPost.comments.map((comment) => (
                        <div
                          key={comment.id}
                          className="flex items-start gap-2.5 bg-slate-50 dark:bg-[#1B1B1F] rounded-2xl px-3.5 py-2.5"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setFocusedPostDetail(null);
                              handleOpenUserProfile(comment.author);
                            }}
                            aria-label={t.userProfile.viewProfileAria(comment.author)}
                            className="rounded-full shrink-0 mt-0.5 cursor-pointer hover:opacity-90"
                          >
                            <UserAvatar
                              name={comment.author}
                              avatarUrl={
                                comment.author === user.name ? user.avatarUrl : null
                              }
                              sizeClass="w-8 h-8"
                              textClass="text-xs"
                            />
                          </button>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 text-xs flex-wrap tabular-nums">
                              <button
                                type="button"
                                onClick={() => {
                                  setFocusedPostDetail(null);
                                  handleOpenUserProfile(comment.author);
                                }}
                                className="font-semibold text-slate-900 dark:text-[#E4E6EB] hover:underline cursor-pointer text-left"
                              >
                                {comment.author}
                              </button>
                              <span aria-hidden="true" className="text-slate-400">
                                ·
                              </span>
                              <time
                                dateTime={comment.createdAt}
                                className="text-slate-500 dark:text-[#B0B3B8]"
                              >
                                {formatPostTimestamp(
                                  comment.createdAt,
                                  comment.time,
                                  language
                                )}
                              </time>
                            </div>
                            {comment.text && (
                              <p className="mt-0.5 text-sm text-slate-700 dark:text-[#E4E6EB] break-words">
                                {comment.text}
                              </p>
                            )}
                            {comment.attachment && (
                              <div className="mt-1.5">
                                <MediaAttachmentPreview
                                  attachment={comment.attachment}
                                  compact
                                />
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="shrink-0 border-t border-slate-100 dark:border-[#242429] bg-white dark:bg-[#111113] px-3 py-2.5 sm:px-4 sm:py-3">
                <form
                  onSubmit={(e: FormEvent) => {
                    e.preventDefault();
                    const trimmed = focusedPostCommentDraft.trim();
                    if (!trimmed) return;
                    handleAddComment(activeFocusedPost.id, trimmed);
                    setFocusedPostCommentDraft('');
                  }}
                  className="w-full min-w-0 flex items-center gap-1.5 sm:gap-2"
                >
                  <div className="flex-1 min-w-0 flex items-center gap-1 bg-slate-100 dark:bg-[#1B1B1F] border border-transparent dark:border-[#242429] rounded-2xl px-2.5 focus-within:bg-white dark:focus-within:bg-[#1B1B1F] focus-within:border-[#1877F2] transition-colors">
                    <input
                      ref={focusedPostCommentInputRef}
                      type="text"
                      value={focusedPostCommentDraft}
                      onChange={(e) => setFocusedPostCommentDraft(e.target.value)}
                      placeholder={t.postCard.commentPlaceholder}
                      aria-label={t.postCard.commentAria}
                      className="flex-1 w-full min-w-0 min-h-[42px] py-2 px-1 bg-transparent text-sm text-slate-900 dark:text-[#E4E6EB] placeholder:text-slate-500 dark:placeholder:text-[#B0B3B8] focus:outline-none"
                    />
                    <EmojiGifPicker
                      placement="top"
                      align="right"
                      compactButton
                      targetInputRef={focusedPostCommentInputRef}
                      onSelectEmoji={(emoji) =>
                        insertTextAtCursor(
                          focusedPostCommentInputRef.current,
                          focusedPostCommentDraft,
                          emoji,
                          setFocusedPostCommentDraft
                        )
                      }
                      onSelectAttachment={(attachment) => {
                        handleAddComment(
                          activeFocusedPost.id,
                          focusedPostCommentDraft.trim(),
                          attachment
                        );
                        setFocusedPostCommentDraft('');
                      }}
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={!focusedPostCommentDraft.trim()}
                    aria-label={t.common.send}
                    className="min-h-[42px] px-3.5 py-2 rounded-xl btn-royal-glow bg-[#1877F2] disabled:bg-slate-200 dark:disabled:bg-[#1B1B1F] disabled:text-slate-400 dark:disabled:text-[#65676B] text-white text-xs sm:text-sm font-semibold transition-all cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0 flex items-center justify-center gap-1.5"
                  >
                    <Send className="w-4 h-4 shrink-0 sm:hidden" />
                    <span className="hidden sm:inline">{t.common.send}</span>
                  </button>
                </form>
              </div>
            </div>
          </div>,
          document.body
        )}
      {/* === END: NOTIFICATION ROUTING === */}

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          style={{ zIndex: 10002 }}
          className="pointer-events-none fixed bottom-6 inset-x-0 z-[10002] flex justify-center px-4"
        >
          <div className="px-4 py-2.5 rounded-full bg-slate-900 dark:bg-[#E4E6EB] text-white dark:text-slate-900 shadow-xl flex items-center gap-2 text-xs sm:text-sm font-semibold">
            <Check className="w-4 h-4 text-emerald-400 dark:text-emerald-600 shrink-0" />
            <span>{toastMessage}</span>
          </div>
        </div>
      )}
      {geminiScreenBorderOverlay}
      <GlobalOverlayAnimator />
      </div>
    </ShareContext.Provider>
  );
}

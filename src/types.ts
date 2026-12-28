export type TabId = 'home' | 'reels' | 'market' | 'chat' | 'groups' | 'friends' | 'profile';

export type AppLanguage =
  | 'hi'
  | 'en'
  | 'ur'
  | 'bho'
  | 'mai'
  | 'mag'
  | 'bn'
  | 'ta'
  | 'te'
  | 'mr'
  | 'gu'
  | 'pa'
  | 'kn'
  | 'ml'
  | 'or'
  | 'as'
  | 'sa'
  | 'ar'
  | 'es'
  | 'fr'
  | 'de'
  | 'ja';

export type ThemeColorId =
  | 'royal_blue'
  | 'saffron'
  | 'emerald'
  | 'crimson'
  | 'royal_purple'
  | 'turquoise'
  | 'golden'
  | 'magenta'
  | 'indigo'
  | 'teal'
  | 'ruby'
  | 'slate';

export type NotificationMode =
  | 'only_tone'
  | 'only_vibrate'
  | 'tone_and_vibrate'
  | 'manual';

export type ToneId =
  | 'soft_pop'
  | 'crystal_drop'
  | 'water_bubble'
  | 'classic_bell'
  | 'digital_tap'
  | 'namaste_chime'
  | 'subtle_click'
  | 'none';

export type NotificationEventCategory =
  | 'messages'
  | 'likes'
  | 'comments'
  | 'friendRequests'
  | 'general';

export interface NotificationPreferences {
  mode: NotificationMode;
  notificationTone: ToneId;
  screenPressEnabled: boolean;
  screenPressTone: ToneId;
  volume: number;
  customCategories: {
    messages: boolean;
    likes: boolean;
    comments: boolean;
    friendRequests: boolean;
    silentMute: boolean;
  };
}

export interface LocationCoords {
  lat: number;
  lng: number;
}

export type ReactionType =
  | 'like'
  | 'love'
  | 'care'
  | 'haha'
  | 'wow'
  | 'sad'
  | 'angry'
  | 'fire'
  | 'clap'
  | 'namaste';

export type UserGender = 'male' | 'female' | 'other' | 'prefer_not_to_say';

export type FuturePostPrivacy = 'public' | 'friends' | 'only_me';

export interface ActiveSession {
  id: string;
  deviceType: 'android' | 'ios' | 'desktop';
  deviceName: string;
  location: string;
  isCurrent: boolean;
  lastActive?: string;
}

export interface User {
  id: string;
  name: string;
  username?: string;
  contact: string;
  email?: string;
  phone?: string;
  dateOfBirth?: string;
  gender?: UserGender;
  city?: string;
  locationCoords?: LocationCoords | null;
  qualification?: string;
  college?: string;
  hobbies?: string[];
  workTitle?: string;
  workCompany?: string;
  bio: string;
  avatarUrl?: string | null;
  coverUrl?: string | null;
  isAdmin?: boolean;
  verified?: boolean;
  isProfileLocked?: boolean;
  privacyMode?: FuturePostPrivacy;
  notifyInteractions?: boolean;
  twoFactorEnabled?: boolean;
  password?: string;
}

// === START: CHAT ===
export interface PollOptionItem {
  id: string;
  text: string;
  votes: number;
}

export interface MediaAttachment {
  type:
    | 'gif'
    | 'sticker'
    | 'photo'
    | 'video'
    | 'file'
    | 'contact'
    | 'voice'
    | 'location'
    | 'poll'
    | 'invite'
    | 'shared_post'
    | 'shared_market_item';
  url?: string;
  localMediaId?: string;
  posterUrl?: string;
  fileName?: string;
  fileSize?: number;
  mimeType?: string;
  isHd?: boolean;
  mediaEdits?: MediaVisualEdits;
  contactName?: string;
  contactPhone?: string;
  contactCity?: string;
  contactHandle?: string;
  durationSec?: number;
  waveform?: number[];
  latitude?: number;
  longitude?: number;
  locationLabel?: string;
  pollQuestion?: string;
  pollOptions?: PollOptionItem[];
  inviteCode?: string;
  inviteUrl?: string;
  invitedBy?: string;
  sharedPostId?: number;
  sharedMarketItemId?: string;
  sharedTitle?: string;
  sharedAuthor?: string;
  sharedSubtitle?: string;
  sharedPrice?: number;
  sharedImage?: string;
  sharedMediaType?: 'image' | 'video';
  sharedUrl?: string;
  emoji?: string;
  codepoint?: string;
  label?: string;
  stickerId?: string;
  stickerCaption?: string;
  stickerGradient?: string;
  gifId?: string;
  gifAnimation?: string;
  category?: string;
}
// === END: CHAT ===

export interface CommentItem {
  id: string;
  author: string;
  text: string;
  time: string;
  createdAt?: string;
  attachment?: MediaAttachment;
}

export interface MediaVisualEdits {
  cssFilter?: string;
  rotation?: number;
  flipped?: boolean;
  aspectId?: 'free' | '1:1' | '4:5' | '9:16' | '16:9';
  blurFill?: boolean;
  frameId?: string;
  vignette?: number;
  overlayDataUrl?: string;
  trimStart?: number;
  trimEnd?: number;
  playbackRate?: number;
  originalVolume?: number;
  originalMuted?: boolean;
  musicTrackId?: string | null;
  musicTrackTitle?: string;
  musicVolume?: number;
  customMusicUrl?: string;
  cropRect?: { x: number; y: number; w: number; h: number };
  zoom?: number;
  panX?: number;
  panY?: number;
}

export interface PostReactionUser {
  id: string;
  name: string;
  city?: string;
  verified?: boolean;
  reaction: ReactionType;
}

export interface PostFeeling {
  emoji: string;
  label: string;
}

export interface PostMediaItem {
  url: string;
  mediaType: 'image' | 'video';
  localMediaId?: string;
  posterUrl?: string;
  mediaEdits?: MediaVisualEdits;
}

export interface ProEditorMediaSlot {
  source: 'post' | 'story' | 'reel' | 'camera' | 'profile';
  mediaUrl: string;
  mediaFile: Blob | File | null;
  mediaType: 'image' | 'video';
  caption?: string;
  mediaEdits?: MediaVisualEdits;
  onApplyEdits?: (updated: {
    mediaUrl: string;
    mediaFile?: Blob | File | null;
    mediaType?: 'image' | 'video';
    mediaEdits?: MediaVisualEdits;
    caption?: string;
    posterUrl?: string;
  }) => void;
}

export interface Post {
  id: number;
  authorId?: string;
  author: string;
  verified?: boolean;
  time: string;
  createdAt?: string;
  text: string;
  image: string | null;
  mediaType?: 'image' | 'video';
  localMediaId?: string;
  posterUrl?: string;
  mediaEdits?: MediaVisualEdits;
  mediaGallery?: PostMediaItem[];
  attachment?: MediaAttachment;
  privacy?: FuturePostPrivacy;
  backgroundGradient?: string;
  feeling?: PostFeeling;
  taggedFriends?: string[];
  location?: string;
  videoTitle?: string;
  videoCategory?: string;
  videoMood?: string;
  hashtags?: string[];
  pollUserVoteOptionId?: string;
  likes: number;
  liked: boolean;
  userReaction?: ReactionType | null;
  reactions?: Partial<Record<ReactionType, number>>;
  reactionUsers?: PostReactionUser[];
  comments: CommentItem[];
  saved?: boolean;
  pinned?: boolean;
  edited?: boolean;
  editedAt?: string;
}

export interface ReelItem {
  id: string;
  author: string;
  verified?: boolean;
  caption: string;
  mediaUrl: string;
  mediaType: 'image' | 'video';
  localMediaId?: string;
  posterUrl?: string;
  mediaEdits?: MediaVisualEdits;
  time: string;
  createdAt?: string;
  likes: number;
  liked: boolean;
  views: number;
}

// === START: STORE ===
export interface MarketItem {
  id: string;
  title: string;
  description?: string;
  price: number;
  city: string;
  coords?: LocationCoords;
  category: string;
  brand?: string;
  condition?: string;
  seller: string;
  sellerAvatar?: string | null;
  image: string;
  images?: string[];
  isHd?: boolean;
  time: string;
}

export interface MarketplaceChatContext {
  fromMarketplace: true;
  roomId: string;
  itemId: string;
  itemTitle: string;
  itemPrice: number;
  itemImage: string;
}
// === END: STORE ===

export interface GroupItem {
  id: string;
  name: string;
  category: string;
  members: number;
  description: string;
  joined: boolean;
}

export interface StoryItem {
  id: string;
  author: string;
  caption: string;
  image: string;
  mediaType?: 'image' | 'video';
  localMediaId?: string;
  posterUrl?: string;
  mediaEdits?: MediaVisualEdits;
  time: string;
  createdAt?: string;
  viewed?: boolean;
}

// === START: CHAT ===
export interface ChatReplyQuote {
  messageId: string;
  sender: string;
  textPreview: string;
  attachmentType?: MediaAttachment['type'];
}

export interface ChatMessageTranslation {
  targetLang: string;
  targetLabel: string;
  translatedText: string;
}

export interface ChatMessage {
  id: string;
  roomId: string;
  sender: string;
  text: string;
  time: string;
  timestamp: number;
  attachment?: MediaAttachment;
  replyTo?: ChatReplyQuote;
  status?: 'sent' | 'delivered' | 'seen';
  translation?: ChatMessageTranslation;
}

export type ChatThemePresetId =
  | 'default'
  | 'classic_blue'
  | 'royal_purple'
  | 'emerald_mint'
  | 'sunset_coral'
  | 'midnight_dark'
  | 'rose_gold'
  | 'ocean_breeze'
  | 'festive_saffron'
  | 'custom_photo';

export interface ChatRoomThemeConfig {
  presetId: ChatThemePresetId;
  customWallpaperUrl?: string;
  customWallpaperIdbId?: string;
  wallpaperDim?: number;
}

export interface RecycleBinMessageItem extends ChatMessage {
  deletedAt: number;
  originalIndex?: number;
}
// === END: CHAT ===

export interface Friend {
  id: number;
  name: string;
  mutualCount: number;
  city: string;
  added: boolean;
}

export type FriendRequestStatus = 'pending' | 'accepted' | 'declined';

export type FriendshipState =
  | 'self'
  | 'friends'
  | 'pending_outgoing'
  | 'pending_incoming'
  | 'none';

export interface FriendRequestItem {
  id: string;
  fromUserId: string;
  fromUserName: string;
  fromCity?: string;
  fromAvatarUrl?: string | null;
  toUserId: string;
  toUserName: string;
  toCity?: string;
  status: FriendRequestStatus;
  createdAt: string;
  respondedAt?: string;
}

export interface FriendshipConnection {
  id: string;
  users: [string, string];
  displayNames: [string, string];
  cities?: [string, string];
  connectedAt: string;
}

export interface QuickAccountProfile {
  id: string;
  name: string;
  username: string;
  contact: string;
  city: string;
  bio: string;
  verified?: boolean;
  isAdmin?: boolean;
  avatarUrl?: string | null;
}

export type NotificationCategoryType =
  | 'post'
  | 'reel'
  | 'story'
  | 'follow'
  | 'like'
  | 'comment'
  | 'reaction'
  | 'follower'
  | 'friend_request'
  | 'friend_accept'
  | 'friend_decline'
  | 'birthday'
  | 'system';

export interface NotificationItem {
  id: string;
  text: string;
  time: string;
  read: boolean;
  targetTab?: TabId;
  type?: NotificationCategoryType;
  targetId?: string | number;
  actorName?: string;
  recipientName?: string;
  recipientUserId?: string;
  requestId?: string;
  requestActionStatus?: FriendRequestStatus;
  reactionEmoji?: string;
  wished?: boolean;
}

export type CallMode = 'hd' | 'fallback';

export interface SupportTicketMessage {
  id: string;
  senderRole: 'user' | 'admin';
  senderName: string;
  text: string;
  screenshotUrl?: string;
  createdAt: string;
}

export interface SupportTicket {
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
  replies: SupportTicketMessage[];
}

export interface AdminControlConfig {
  bannerEnabled: boolean;
  bannerText: string;
  bannerTone: 'update' | 'maintenance';
  callMode: CallMode;
  updatedAt: string;
}


import { ChangeEvent, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  Camera,
  Check,
  Film,
  Grid,
  Image as ImageIcon,
  ImagePlus,
  Lock,
  MapPin,
  MessageCircle,
  Pencil,
  Unlock,
  Users,
  X,
} from 'lucide-react';
import { COVER_IMAGE_URL, deriveUserId, deriveUsername } from '../data/initialData';
import {
  FROZEN_PROFILE_LAYOUT,
  FROZEN_PROFILE_UI_LABELS,
} from '../data/profileConstants';
import { useLanguage } from '../i18n/LanguageContext';
import {
  Friend,
  FriendRequestItem,
  MediaAttachment,
  MediaVisualEdits,
  Post,
  ProEditorMediaSlot,
  ReactionType,
  ReelItem,
  StoryItem,
  User,
} from '../types';
import {
  IMAGE_ACCEPT,
  MAX_IMAGE_BYTES,
  MAX_VIDEO_BYTES,
  VIDEO_ACCEPT,
  isSupportedImageFile,
  isSupportedVideoFile,
} from '../utils/cameraStream';
import { getFriendshipStateForUser } from '../utils/friendships';
import { persistMediaAsset } from '../utils/mediaPersistence';
import { MediaUploadError } from '../utils/mediaUpload';
import { formatPostTimestamp } from '../utils/timeFormat';
import {
  DirectMediaPostPreviewModal,
  DirectProfileMediaDraft,
} from './DirectMediaPostPreviewModal';
import { FeedVideoPlayer } from './FeedVideoPlayer';
import { FollowGlassButton } from './FollowGlassButton';
import { PhotoLightboxModal } from './PhotoLightboxModal';
import { PostCard } from './PostCard';
import { ProfileAboutCard } from './ProfileAboutCard';
import { ResilientImage } from './ResilientImage';
import { UserAvatar } from './UserAvatar';

export type UserProfileSubTab = 'posts' | 'photos' | 'videos' | 'friends';

interface DirectoryProfilePreset {
  coverUrl: string;
  cityHi: string;
  cityEn: string;
  bioHi: string;
  bioEn: string;
  verified?: boolean;
}

const COMMUNITY_PROFILE_DIRECTORY: Record<string, DirectoryProfilePreset> = {
  'Rahul Sharma': {
    coverUrl: '/src/assets/images/story_rooftop_evening_1796404701977.jpg',
    cityHi: 'पटना, बिहार',
    cityEn: 'Patna, Bihar',
    bioHi: 'कम्युनिटी बिल्डर, चाय प्रेमी और भारतीय तकनीक की कहानियाँ साझा करने वाला लेखक।',
    bioEn: 'Community builder, chai enthusiast, and storyteller exploring everyday tech in India.',
    verified: true,
  },
  'Anjali Verma': {
    coverUrl: '/src/assets/images/story_coffee_books_1796404702573.jpg',
    cityHi: 'पुणे, महाराष्ट्र',
    cityEn: 'Pune, Maharashtra',
    bioHi: 'यात्रा, किताबें और मानसून की रेल यात्राओं के खूबसूरत पल संजोती हूँ।',
    bioEn: 'Book lover, coffee explorer, and chronicler of monsoon train journeys across India.',
    verified: true,
  },
  'Vikram Singh': {
    coverUrl: '/src/assets/images/story_mountain_morning_1796404701627.jpg',
    cityHi: 'नई दिल्ली',
    cityEn: 'New Delhi',
    bioHi: 'फ़ोटोग्राफ़ी, पहाड़ों की यात्रा और देसी कहानियों का शौकीन।',
    bioEn: 'Landscape photographer, mountain traveler, and visual creator.',
    verified: false,
  },
  'Amit Kumar': {
    coverUrl: '/src/assets/images/market_bicycle_hero_1796406498168.jpg',
    cityHi: 'लखनऊ, उत्तर प्रदेश',
    cityEn: 'Lucknow, Uttar Pradesh',
    bioHi: 'साइक्लिंग, फ़िटनेस और स्थानीय कम्युनिटी गतिविधियों से जुड़ा सक्रिय सदस्य।',
    bioEn: 'Cycling enthusiast and active Social India community contributor from Lucknow.',
  },
  'Sneha Gupta': {
    coverUrl: '/src/assets/images/market_study_desk_1796406498246.jpg',
    cityHi: 'जयपुर, राजस्थान',
    cityEn: 'Jaipur, Rajasthan',
    bioHi: 'इंटीरियर डिज़ाइन और मिनिमल वर्कस्पेस की शौकीन।',
    bioEn: 'Minimal workspace designer and craft enthusiast from Jaipur.',
  },
  'Priya Nair': {
    coverUrl: '/src/assets/images/post_weather_park_1796404045283.jpg',
    cityHi: 'इंदौर, मध्य प्रदेश',
    cityEn: 'Indore, Madhya Pradesh',
    bioHi: 'प्रकृति, कला और स्वच्छ शहर पहल की समर्थक।',
    bioEn: 'Nature admirer, illustrator, and community volunteer from Indore.',
  },
  'Arjun Mehta': {
    coverUrl: '/src/assets/images/post_chai_workspace_1796404046703.jpg',
    cityHi: 'पुणे, महाराष्ट्र',
    cityEn: 'Pune, Maharashtra',
    bioHi: 'डिज़ाइनर और इंडी बिल्डर — रोज़मर्रा के विचार व फ़ोटोग्राफ़ी साझा करता हूँ।',
    bioEn: 'Product designer and indie builder sharing everyday snapshots and notes.',
  },
};

interface UserProfileViewProps {
  targetUserName: string;
  currentUser: User;
  posts: Post[];
  stories: StoryItem[];
  reels: ReelItem[];
  friends: Friend[];
  friendRequests?: FriendRequestItem[];
  friendCount?: number;
  hideFeedContent?: boolean;
  isFollowBackPrompt?: boolean;
  onBack: () => void;
  onSelectUserProfile: (userName: string) => void;
  onToggleFriendByName: (userName: string, city?: string) => void;
  onAcceptFriendRequest?: (requestId: string) => void;
  onDeclineFriendRequest?: (requestId: string) => void;
  onMessageUser: (userName: string) => void;
  onEditOwnProfile: () => void;
  onUpdateCover?: (coverUrl: string, profileOwnerId?: string) => void;
  onUpdateAvatar?: (avatarUrl: string, profileOwnerId?: string) => void;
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
  onToggleProfileLock?: () => void;
  onOpenFriends?: () => void;
  onReactPost: (postId: number, reaction: ReactionType) => void;
  onDoubleTapLike?: (postId: number) => void;
  onAddComment: (postId: number, commentText: string, attachment?: MediaAttachment) => void;
  onToggleSave: (postId: number) => void;
  onTogglePin?: (postId: number) => void;
  onEditPost: (postId: number, newText: string) => void;
  onDeletePost: (postId: number) => void;
  onVotePoll?: (postId: number, optionId: string) => void;
  onSelectLocation?: (location: string) => void;
  onOpenProEditor?: (media: ProEditorMediaSlot) => void;
}

// === START: PROFILE ===
export function UserProfileView({
  targetUserName,
  currentUser,
  posts,
  stories,
  reels,
  friends,
  friendRequests = [],
  friendCount,
  hideFeedContent = false,
  isFollowBackPrompt = false,
  onBack,
  onSelectUserProfile,
  onToggleFriendByName,
  onAcceptFriendRequest,
  onDeclineFriendRequest,
  onMessageUser,
  onEditOwnProfile,
  onUpdateCover,
  onUpdateAvatar,
  onProfilePostUpload,
  onShowToast,
  onToggleProfileLock,
  onOpenFriends,
  onReactPost,
  onDoubleTapLike,
  onAddComment,
  onToggleSave,
  onTogglePin,
  onEditPost,
  onDeletePost,
  onVotePoll,
  onSelectLocation,
  onOpenProEditor,
}: UserProfileViewProps) {
  const { language, t } = useLanguage();
  const [activeTab, setActiveTab] = useState<UserProfileSubTab>('posts');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [profileMediaToEdit, setProfileMediaToEdit] =
    useState<DirectProfileMediaDraft | null>(null);
  const [lightboxMedia, setLightboxMedia] = useState<{
    url: string;
    caption: string;
  } | null>(null);
  const photoUploadInputRef = useRef<HTMLInputElement | null>(null);
  const videoUploadInputRef = useRef<HTMLInputElement | null>(null);

  const preset = COMMUNITY_PROFILE_DIRECTORY[targetUserName];
  const matchedFriendRecord = friends.find(
    (f) => f.name.trim().toLowerCase() === targetUserName.trim().toLowerCase()
  );
  const friendshipState = getFriendshipStateForUser(
    currentUser.name,
    targetUserName,
    friends,
    friendRequests
  );
  const isFriendAdded = friendshipState === 'friends';
  const incomingPendingReq =
    friendshipState === 'pending_incoming'
      ? friendRequests.find(
          (r) =>
            r.status === 'pending' &&
            r.fromUserName.trim().toLowerCase() === targetUserName.trim().toLowerCase() &&
            r.toUserName.trim().toLowerCase() === currentUser.name.trim().toLowerCase()
        )
      : undefined;

  const userPosts = posts.filter((p) => p.author === targetUserName);
  const userStories = stories.filter((s) => s.author === targetUserName);
  const userReels = reels.filter((r) => r.author === targetUserName);

  const useHindiPresets =
    language === 'hi' ||
    language === 'bho' ||
    language === 'mai' ||
    language === 'mag' ||
    language === 'sa';

  const profileUser: User = useMemo(() => {
    const isTargetCurrent =
      targetUserName.trim().toLowerCase() === currentUser.name.trim().toLowerCase();
    if (isTargetCurrent) {
      return currentUser;
    }
    const baseDerivedId = deriveUserId(targetUserName);
    const nonMatchingId =
      baseDerivedId === currentUser.id ? `other_${baseDerivedId}` : baseDerivedId;
    return {
      id: nonMatchingId,
      name: targetUserName,
      username: deriveUsername(targetUserName),
      contact: '',
      city:
        matchedFriendRecord?.city ||
        (useHindiPresets ? preset?.cityHi : preset?.cityEn) ||
        'India',
      bio:
        (useHindiPresets ? preset?.bioHi : preset?.bioEn) ||
        (useHindiPresets
          ? `${targetUserName} Social India कम्युनिटी के सक्रिय सदस्य हैं।`
          : `${targetUserName} is an active member of the Social India community.`),
      avatarUrl: null,
      coverUrl: preset?.coverUrl || COVER_IMAGE_URL,
      verified: Boolean(
        preset?.verified ||
          userPosts.some((p) => p.verified) ||
          userReels.some((r) => r.verified)
      ),
    };
  }, [
    currentUser,
    matchedFriendRecord?.city,
    preset,
    targetUserName,
    useHindiPresets,
    userPosts,
    userReels,
  ]);

  // Strict Owner Verification
  const isOwnProfile = Boolean(
    currentUser && profileUser && currentUser.id === profileUser.id
  );

  // Function-Level Double Security Guards
  const handleUploadCover = async (e: ChangeEvent<HTMLInputElement>) => {
    if (!currentUser || profileUser.id !== currentUser.id) return;
    const file = e.target.files?.[0];
    if (!file) return;
    if (!isSupportedImageFile(file)) {
      setUploadError(t.common.photoOnly);
      e.target.value = '';
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setUploadError(t.common.photoTooLarge);
      e.target.value = '';
      return;
    }
    setUploadError(null);
    try {
      const persisted = await persistMediaAsset(file, 'image');
      onUpdateCover?.(persisted.url, profileUser.id);
    } catch (err) {
      setUploadError(
        err instanceof MediaUploadError && err.message ? err.message : t.composer.uploadError
      );
    } finally {
      e.target.value = '';
    }
  };

  const handleChangeDP = async (e: ChangeEvent<HTMLInputElement>) => {
    if (!currentUser || profileUser.id !== currentUser.id) return;
    const file = e.target.files?.[0];
    if (!file) return;
    if (!isSupportedImageFile(file)) {
      setUploadError(t.common.photoOnly);
      e.target.value = '';
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setUploadError(t.common.photoTooLarge);
      e.target.value = '';
      return;
    }
    setUploadError(null);
    try {
      const persisted = await persistMediaAsset(file, 'image');
      onUpdateAvatar?.(persisted.url, profileUser.id);
    } catch (err) {
      setUploadError(
        err instanceof MediaUploadError && err.message ? err.message : t.composer.uploadError
      );
    } finally {
      e.target.value = '';
    }
  };

  const handleSelectProfileUploadMedia = (
    e: ChangeEvent<HTMLInputElement>,
    mediaType: 'image' | 'video'
  ) => {
    if (!currentUser || profileUser.id !== currentUser.id) return;
    const file = e.target.files?.[0];
    if (!file) return;
    if (mediaType === 'image') {
      if (!isSupportedImageFile(file)) {
        setUploadError(t.common.photoOnly);
        e.target.value = '';
        return;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        setUploadError(t.common.photoTooLarge);
        e.target.value = '';
        return;
      }
    } else {
      if (!isSupportedVideoFile(file)) {
        setUploadError(t.reels.mediaTypeError);
        e.target.value = '';
        return;
      }
      if (file.size > MAX_VIDEO_BYTES) {
        setUploadError(t.composer.videoTooLarge);
        e.target.value = '';
        return;
      }
    }
    setUploadError(null);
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
    if (!currentUser || profileUser.id !== currentUser.id) return;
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
      setActiveTab('posts');
    } catch (err) {
      setUploadError(
        err instanceof MediaUploadError && err.message ? err.message : t.composer.uploadError
      );
      throw err;
    }
  };

  const handleEditProfile = () => {
    if (!currentUser || profileUser.id !== currentUser.id) return;
    onEditOwnProfile();
  };

  const handleDeletePost = (postId: number) => {
    if (!currentUser || profileUser.id !== currentUser.id) return;
    onDeletePost(postId);
  };

  const isVerified = Boolean(profileUser.verified);
  const coverUrl = profileUser.coverUrl || COVER_IMAGE_URL;
  const avatarUrl = profileUser.avatarUrl ?? null;
  const handle = profileUser.username || deriveUsername(targetUserName);
  const city = profileUser.city || 'India';
  const bio = profileUser.bio;

  // Aggregate photos uploaded by this user across posts, stories, and image reels
  const photoItems: { id: string; url: string; caption: string; timestampLabel: string }[] = [
    ...userPosts
      .filter((p) => Boolean(p.image) && p.mediaType !== 'video')
      .map((p) => ({
        id: `post-photo-${p.id}`,
        url: p.image as string,
        caption: p.text,
        timestampLabel: formatPostTimestamp(p.createdAt, p.time, language),
      })),
    ...userStories.map((s) => ({
      id: `story-photo-${s.id}`,
      url: s.image,
      caption: s.caption,
      timestampLabel: formatPostTimestamp(s.createdAt, s.time, language),
    })),
    ...userReels
      .filter((r) => r.mediaType !== 'video')
      .map((r) => ({
        id: `reel-photo-${r.id}`,
        url: r.mediaUrl,
        caption: r.caption,
        timestampLabel: formatPostTimestamp(r.createdAt, r.time, language),
      })),
  ];

  // Aggregate videos uploaded by this user across posts and reels
  const videoItems: {
    id: string;
    url: string;
    localMediaId?: string;
    posterUrl?: string;
    mediaEdits?: MediaVisualEdits;
    caption: string;
    timestampLabel: string;
  }[] = [
    ...userPosts
      .filter((p) => Boolean(p.image) && p.mediaType === 'video')
      .map((p) => ({
        id: `post-video-${p.id}`,
        url: p.image as string,
        localMediaId: p.localMediaId,
        posterUrl: p.posterUrl,
        mediaEdits: p.mediaEdits,
        caption: p.text,
        timestampLabel: formatPostTimestamp(p.createdAt, p.time, language),
      })),
    ...userReels
      .filter((r) => r.mediaType === 'video')
      .map((r) => ({
        id: `reel-video-${r.id}`,
        url: r.mediaUrl,
        localMediaId: r.localMediaId,
        posterUrl: r.posterUrl,
        mediaEdits: r.mediaEdits,
        caption: r.caption,
        timestampLabel: formatPostTimestamp(r.createdAt, r.time, language),
      })),
  ];

  // Connected friends for this profile view
  const profileFriendsList: {
    name: string;
    city: string;
    mutualCount: number;
    added: boolean;
  }[] = isOwnProfile
    ? friends.filter((f) => f.added)
    : [
        ...friends
          .filter((f) => f.name !== targetUserName)
          .map((f) => ({
            name: f.name,
            city: f.city,
            mutualCount: f.mutualCount,
            added: f.added,
          })),
        ...['Rahul Sharma', 'Anjali Verma']
          .filter(
            (name) =>
              name !== targetUserName &&
              name !== currentUser.name &&
              !friends.some((f) => f.name === name)
          )
          .map((name, idx) => ({
            name,
            city:
              useHindiPresets
                ? COMMUNITY_PROFILE_DIRECTORY[name]?.cityHi || 'India'
                : COMMUNITY_PROFILE_DIRECTORY[name]?.cityEn || 'India',
            mutualCount: idx === 0 ? 6 : 9,
            added: false,
          })),
      ];

  const tabs: {
    id: UserProfileSubTab;
    label: string;
    icon: typeof Grid;
  }[] = [
    { id: 'posts', label: t.userProfile.postsTab(userPosts.length), icon: Grid },
    { id: 'photos', label: t.userProfile.photosTab(photoItems.length), icon: ImageIcon },
    { id: 'videos', label: t.userProfile.videosTab(videoItems.length), icon: Film },
    {
      id: 'friends',
      label: t.userProfile.friendsTab(profileFriendsList.length),
      icon: Users,
    },
  ];

  return (
    <section aria-label={targetUserName} className="space-y-4">
      {/* Top Back Navigation Bar (shown on feed/non-chat profile views; chat profile uses top header back arrow) */}
      {!hideFeedContent && (
        <div className="bg-white dark:bg-[#111113] border border-zinc-300 dark:border-[#303038] shadow-sm rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-[#1B1B1F] hover:bg-slate-200 dark:hover:bg-[#2A2A30] text-slate-900 dark:text-[#E4E6EB] text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>{t.userProfile.backToFeed}</span>
          </button>

          <p className="text-sm font-bold text-slate-900 dark:text-[#E4E6EB] truncate">
            {targetUserName}
          </p>
        </div>
      )}

      {/* Cover Photo + Avatar + Bio + Owner-Locked Controls */}
      <div className="bg-white dark:bg-[#111113] border border-zinc-300 dark:border-[#303038] shadow-sm rounded-2xl overflow-hidden">
        <div
          className={`${
            hideFeedContent ? 'h-28 sm:h-36' : FROZEN_PROFILE_LAYOUT.coverBannerHeightClass
          } w-full relative bg-gradient-to-r from-[#FF9933] via-[#1877F2] to-[#138808]`}
        >
          {!hideFeedContent && (
            <ResilientImage
              src={coverUrl}
              alt={t.userProfile.coverAlt(targetUserName)}
              className="w-full h-full object-cover"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent" />

          {isOwnProfile && onUpdateCover && (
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
            <UserAvatar
              name={targetUserName}
              avatarUrl={avatarUrl}
              sizeClass="w-24 h-24"
              textClass="text-4xl"
              className="border-4 border-white dark:border-[#111113] shadow-sm"
            />

            {isOwnProfile && onUpdateAvatar && (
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

          {uploadError && (
            <p role="alert" className="mt-2 text-xs font-medium text-red-600 dark:text-red-400">
              {uploadError}
            </p>
          )}

          <div className="mt-3">
            <h1 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-[#E4E6EB] inline-flex items-center justify-center gap-1.5">
              <span>{targetUserName}</span>
              {isVerified && (
                <BadgeCheck
                  aria-label={t.common.verifiedAccount}
                  className="w-5 h-5 text-[#1877F2] fill-[#1877F2] stroke-white shrink-0"
                />
              )}
            </h1>

            <div className="mt-1 flex items-center justify-center gap-2 text-xs text-slate-500 dark:text-[#B0B3B8] flex-wrap">
              <span>@{handle}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-[#1877F2]" />
                <span>{city}</span>
              </span>
              {!isOwnProfile && hideFeedContent && (
                <>
                  <span aria-hidden="true">·</span>
                  <span
                    className={`font-semibold ${
                      isFriendAdded
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-slate-500 dark:text-[#B0B3B8]'
                    }`}
                  >
                    {isFriendAdded
                      ? t.userProfile.followingStatus
                      : t.userProfile.notFollowingStatus}
                  </span>
                </>
              )}
              {isOwnProfile && currentUser.isProfileLocked && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-[#1877F2] dark:text-[#60A5FA] font-semibold">
                    <Lock className="w-3 h-3" />
                    <span>{t.profile.lockProfile.lockedStatusTag}</span>
                  </span>
                </>
              )}
            </div>

            <p className="mt-3 text-sm text-slate-700 dark:text-[#E4E6EB] max-w-md mx-auto leading-relaxed">
              {bio}
            </p>
          </div>

          {/* Primary Profile Actions — Strict Owner Lock */}
          <div className="mt-5 flex flex-col items-center gap-2.5">
            {isOwnProfile ? (
              <>
                <div className="flex items-center justify-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={handleEditProfile}
                    className="min-h-[42px] px-4 py-2 rounded-xl btn-royal-glow text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Pencil className="w-3.5 h-3.5 shrink-0" />
                    <span>{t.profile.personalDetails.editProfileBtn || FROZEN_PROFILE_UI_LABELS.editProfile}</span>
                  </button>

                  {onToggleProfileLock && (
                    <button
                      type="button"
                      onClick={onToggleProfileLock}
                      aria-pressed={Boolean(currentUser.isProfileLocked)}
                      className={`min-h-[42px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                        currentUser.isProfileLocked
                          ? 'bg-[#1877F2]/12 text-[#1877F2] dark:bg-[#1877F2]/25 dark:text-[#60A5FA] hover:bg-[#1877F2]/20'
                          : 'bg-slate-100 dark:bg-[#1B1B1F] hover:bg-slate-200/80 dark:hover:bg-[#2A2A30] text-slate-800 dark:text-[#E4E6EB]'
                      }`}
                    >
                      {currentUser.isProfileLocked ? (
                        <Unlock className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <Lock className="w-3.5 h-3.5 text-[#1877F2] dark:text-[#60A5FA] shrink-0" />
                      )}
                      <span>
                        {currentUser.isProfileLocked
                          ? t.profile.lockProfile.unlockBtn
                          : t.profile.lockProfile.lockBtn}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => (onOpenFriends ? onOpenFriends() : setActiveTab('friends'))}
                    className="min-h-[42px] px-4 py-2 rounded-xl bg-slate-100 dark:bg-[#1B1B1F] hover:bg-slate-200/80 dark:hover:bg-[#2A2A30] text-slate-800 dark:text-[#E4E6EB] text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Users className="w-3.5 h-3.5 text-[#1877F2] dark:text-[#60A5FA] shrink-0" />
                    <span>
                      {t.profile.friendsCountBtn(
                        friendCount ?? friends.filter((f) => f.added).length
                      )}
                    </span>
                  </button>
                </div>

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
                      onChange={(e) => handleSelectProfileUploadMedia(e, 'image')}
                      className="sr-only"
                    />
                    <input
                      ref={videoUploadInputRef}
                      type="file"
                      accept={VIDEO_ACCEPT}
                      onChange={(e) => handleSelectProfileUploadMedia(e, 'video')}
                      className="sr-only"
                    />
                  </div>
                )}
              </>
            ) : (
              <div className="flex items-center justify-center gap-2 flex-wrap">
                {incomingPendingReq ? (
                  <>
                    <button
                      type="button"
                      onClick={() => onAcceptFriendRequest?.(incomingPendingReq.id)}
                      className="min-h-[44px] px-5 py-2 rounded-xl btn-royal-glow text-sm font-bold flex items-center gap-2 cursor-pointer whitespace-nowrap"
                    >
                      <Check className="w-4 h-4 shrink-0" />
                      <span>{t.notifications.acceptBtn}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeclineFriendRequest?.(incomingPendingReq.id)}
                      className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-100 dark:bg-[#1B1B1F] hover:bg-slate-200 dark:hover:bg-[#2A2A30] text-slate-800 dark:text-[#E4E6EB] text-sm font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <X className="w-4 h-4 shrink-0" />
                      <span>{t.notifications.declineBtn}</span>
                    </button>
                  </>
                ) : (
                  <FollowGlassButton
                    isFollowing={isFriendAdded}
                    status={friendshipState}
                    onClick={() => onToggleFriendByName(targetUserName, city)}
                    size="md"
                    followLabel={
                      !isFriendAdded &&
                      friendshipState === 'none' &&
                      isFollowBackPrompt
                        ? t.userProfile.followBackBtn
                        : undefined
                    }
                    ariaLabel={t.friends.addFriendAria(targetUserName, isFriendAdded)}
                  />
                )}

                <button
                  type="button"
                  onClick={() => onMessageUser(targetUserName)}
                  className="min-h-[44px] px-5 py-2 rounded-xl bg-slate-100 dark:bg-[#1B1B1F] hover:bg-slate-200 dark:hover:bg-[#2A2A30] text-slate-900 dark:text-[#E4E6EB] text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4 text-[#1877F2] shrink-0" />
                  <span>{t.userProfile.messageBtn}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {!hideFeedContent && (
        <>
          {/* Navigation Tabs: Posts | Photos | Videos | Friends */}
          <div className="bg-white dark:bg-[#111113] border border-zinc-300 dark:border-[#303038] shadow-sm rounded-2xl p-1.5 grid grid-cols-4 gap-1">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`min-h-[42px] px-2 py-1.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap truncate tabular-nums ${
                    isSelected
                      ? 'btn-royal-glow'
                      : 'border border-transparent text-slate-600 dark:text-[#B0B3B8] hover:bg-slate-100 dark:hover:bg-[#1B1B1F]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0 hidden sm:inline" />
                  <span className="truncate">{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Tab Content */}
          {activeTab === 'posts' && (
            <div className="space-y-4">
              {userPosts.length === 0 ? (
                <div className="bg-white dark:bg-[#111113] border border-zinc-300 dark:border-[#303038] shadow-sm rounded-2xl p-8 text-center">
                  <p className="text-sm text-slate-600 dark:text-[#B0B3B8]">
                    {t.userProfile.noPosts(targetUserName)}
                  </p>
                </div>
              ) : (
                userPosts.map((post) => (
                  <PostCard
                    key={post.id}
                    post={post}
                    currentUserName={currentUser.name}
                    currentUserId={currentUser.id}
                    currentUserAvatarUrl={currentUser.avatarUrl}
                    isAdmin={false}
                    forceReadOnlyOwner={!isOwnProfile}
                    friends={friends}
                    friendRequests={friendRequests}
                    onReactPost={onReactPost}
                    onDoubleTapLike={onDoubleTapLike}
                    onAddComment={onAddComment}
                    onToggleSave={onToggleSave}
                    onTogglePin={isOwnProfile ? onTogglePin : undefined}
                    onEditPost={isOwnProfile ? onEditPost : undefined}
                    onDeletePost={isOwnProfile ? handleDeletePost : undefined}
                    onOpenUserProfile={onSelectUserProfile}
                    onToggleFriendByName={onToggleFriendByName}
                    onVotePoll={onVotePoll}
                    onSelectLocation={onSelectLocation}
                  />
                ))
              )}
            </div>
          )}

          {activeTab === 'photos' && (
            <div className="bg-white dark:bg-[#111113] border border-zinc-300 dark:border-[#303038] shadow-sm rounded-2xl p-4">
              {photoItems.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-600 dark:text-[#B0B3B8]">
                  {t.userProfile.noPhotos(targetUserName)}
                </p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {photoItems.map((photo) => (
                    <button
                      key={photo.id}
                      type="button"
                      onClick={() =>
                        setLightboxMedia({ url: photo.url, caption: photo.caption })
                      }
                      className="group relative aspect-square rounded-xl overflow-hidden bg-slate-100 dark:bg-[#1B1B1F] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1877F2]"
                    >
                      <ResilientImage
                        src={photo.url}
                        alt={photo.caption || targetUserName}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute inset-x-0 bottom-0 p-2 bg-gradient-to-t from-black/75 via-black/30 to-transparent text-left">
                        <p className="text-[11px] text-white/90 truncate tabular-nums">
                          {photo.timestampLabel}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'videos' && (
            <div className="space-y-4">
              {videoItems.length === 0 ? (
                <div className="bg-white dark:bg-[#111113] border border-zinc-300 dark:border-[#303038] shadow-sm rounded-2xl p-8 text-center">
                  <p className="text-sm text-slate-600 dark:text-[#B0B3B8]">
                    {t.userProfile.noVideos(targetUserName)}
                  </p>
                </div>
              ) : (
                videoItems.map((video) => (
                  <div
                    key={video.id}
                    className="bg-white dark:bg-[#111113] border border-zinc-300 dark:border-[#303038] shadow-sm rounded-2xl overflow-hidden"
                  >
                    <FeedVideoPlayer
                      src={video.url}
                      localMediaId={video.localMediaId}
                      posterUrl={video.posterUrl}
                      mediaEdits={video.mediaEdits}
                      showNativeControls
                    />
                    <div className="p-3.5">
                      {video.caption && (
                        <p className="text-sm text-slate-800 dark:text-[#E4E6EB] mb-1">
                          {video.caption}
                        </p>
                      )}
                      <p className="text-xs text-slate-500 dark:text-[#B0B3B8] tabular-nums">
                        {video.timestampLabel}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'friends' && (
            <div className="bg-white dark:bg-[#111113] border border-zinc-300 dark:border-[#303038] shadow-sm rounded-2xl p-4">
              {profileFriendsList.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-600 dark:text-[#B0B3B8]">
                  {t.userProfile.noFriends}
                </p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-[#242429]">
                  {profileFriendsList.map((friend) => (
                    <div
                      key={friend.name}
                      className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3"
                    >
                      <button
                        type="button"
                        onClick={() => onSelectUserProfile(friend.name)}
                        className="flex items-center gap-3 min-w-0 text-left cursor-pointer group"
                      >
                        <UserAvatar name={friend.name} sizeClass="w-11 h-11" textClass="text-base" />
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 dark:text-[#E4E6EB] group-hover:underline truncate">
                            {friend.name}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-[#B0B3B8] truncate tabular-nums">
                            {friend.city} · {t.userProfile.mutualFriends(friend.mutualCount)}
                          </p>
                        </div>
                      </button>

                      {friend.name !== currentUser.name && (
                        <FollowGlassButton
                          isFollowing={friend.added}
                          onClick={() => onToggleFriendByName(friend.name, friend.city)}
                          size="sm"
                          ariaLabel={t.friends.addFriendAria(friend.name, friend.added)}
                        />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* Profile About Card at the bottom of the Profile page */}
      <ProfileAboutCard
        user={profileUser}
        canEdit={isOwnProfile}
        onEdit={isOwnProfile ? handleEditProfile : undefined}
      />

      {isOwnProfile && (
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
        isOpen={Boolean(lightboxMedia)}
        imageUrl={lightboxMedia?.url ?? null}
        authorName={targetUserName}
        caption={lightboxMedia?.caption ?? ''}
        onClose={() => setLightboxMedia(null)}
      />
    </section>
  );
}
// === END: PROFILE ===

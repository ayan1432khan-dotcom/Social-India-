import {
  ActiveSession,
  AppLanguage,
  ChatMessage,
  CommentItem,
  Friend,
  FriendRequestItem,
  FriendshipConnection,
  GroupItem,
  MarketItem,
  NotificationItem,
  NotificationMode,
  NotificationPreferences,
  Post,
  PostReactionUser,
  QuickAccountProfile,
  ReactionType,
  ReelItem,
  StoryItem,
  ToneId,
  User,
  UserGender,
} from '../types';
import { saveAppStateToIndexedDB } from '../utils/mediaPersistence';
import { DEFAULT_NOTIFICATION_PREFS, TONE_LIBRARY } from '../utils/soundEngine';

export const COVER_IMAGE_URL = '/src/assets/images/profile_cover_skyline_1796404045298.jpg';

export interface LanguageOption {
  code: AppLanguage;
  nativeName: string;
  englishName: string;
  regionTag: string;
  intlLocale: string;
  isRtl?: boolean;
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: 'hi', nativeName: 'हिन्दी', englishName: 'Hindi', regionTag: 'India', intlLocale: 'hi-IN' },
  { code: 'en', nativeName: 'English', englishName: 'English', regionTag: 'India / Global', intlLocale: 'en-IN' },
  { code: 'ur', nativeName: 'اردو', englishName: 'Urdu', regionTag: 'India', intlLocale: 'ur-IN', isRtl: true },
  { code: 'bho', nativeName: 'भोजपुरी', englishName: 'Bhojpuri', regionTag: 'Bihar / UP', intlLocale: 'hi-IN' },
  { code: 'mai', nativeName: 'मैथिली', englishName: 'Maithili', regionTag: 'Bihar', intlLocale: 'hi-IN' },
  { code: 'mag', nativeName: 'मगही', englishName: 'Magahi', regionTag: 'Bihar', intlLocale: 'hi-IN' },
  { code: 'bn', nativeName: 'বাংলা', englishName: 'Bengali', regionTag: 'West Bengal', intlLocale: 'bn-IN' },
  { code: 'ta', nativeName: 'தமிழ்', englishName: 'Tamil', regionTag: 'Tamil Nadu', intlLocale: 'ta-IN' },
  { code: 'te', nativeName: 'తెలుగు', englishName: 'Telugu', regionTag: 'AP / Telangana', intlLocale: 'te-IN' },
  { code: 'mr', nativeName: 'मराठी', englishName: 'Marathi', regionTag: 'Maharashtra', intlLocale: 'mr-IN' },
  { code: 'gu', nativeName: 'ગુજરાતી', englishName: 'Gujarati', regionTag: 'Gujarat', intlLocale: 'gu-IN' },
  { code: 'pa', nativeName: 'ਪੰਜਾਬੀ', englishName: 'Punjabi', regionTag: 'Punjab', intlLocale: 'pa-IN' },
  { code: 'kn', nativeName: 'ಕನ್ನಡ', englishName: 'Kannada', regionTag: 'Karnataka', intlLocale: 'kn-IN' },
  { code: 'ml', nativeName: 'മലയാളം', englishName: 'Malayalam', regionTag: 'Kerala', intlLocale: 'ml-IN' },
  { code: 'or', nativeName: 'ଓଡ଼ିଆ', englishName: 'Odia', regionTag: 'Odisha', intlLocale: 'or-IN' },
  { code: 'as', nativeName: 'অসমীয়া', englishName: 'Assamese', regionTag: 'Assam', intlLocale: 'as-IN' },
  { code: 'sa', nativeName: 'संस्कृतम्', englishName: 'Sanskrit', regionTag: 'Classical India', intlLocale: 'hi-IN' },
  { code: 'ar', nativeName: 'العربية', englishName: 'Arabic', regionTag: 'Global', intlLocale: 'ar-SA', isRtl: true },
  { code: 'es', nativeName: 'Español', englishName: 'Spanish', regionTag: 'Global', intlLocale: 'es-ES' },
  { code: 'fr', nativeName: 'Français', englishName: 'French', regionTag: 'Global', intlLocale: 'fr-FR' },
  { code: 'de', nativeName: 'Deutsch', englishName: 'German', regionTag: 'Global', intlLocale: 'de-DE' },
  { code: 'ja', nativeName: '日本語', englishName: 'Japanese', regionTag: 'Global', intlLocale: 'ja-JP' },
];

export const SUGGESTED_HOBBIES: string[] = [
  'Cricket',
  'Music',
  'Coding',
  'Traveling',
  'Photography',
  'Reading',
  'Cooking',
  'Fitness',
  'Chai & Books',
  'Cinema',
];

export const QUALIFICATION_PRESETS: string[] = [
  '10th',
  '12th',
  'Diploma',
  'Graduate',
  'B.Tech',
  'B.Sc',
  'B.Com',
  'B.A.',
  'Post Graduate',
  'M.Tech',
  'MBA',
  'Ph.D.',
];

export const STORAGE_KEYS = {
  USER: 'msa_user',
  POSTS: 'msa_posts',
  REELS: 'msa_reels',
  MARKET: 'msa_market',
  GROUPS: 'msa_groups',
  STORIES: 'msa_stories',
  CHAT: 'msa_chat',
  FRIENDS: 'msa_friends',
  FRIEND_REQUESTS: 'msa_friend_requests',
  CONNECTIONS: 'msa_connections',
  KNOWN_ACCOUNTS: 'msa_known_accounts',
  NOTIFICATIONS: 'msa_notifs',
  DARK_MODE: 'msa_dark_mode',
  LANGUAGE: 'msa_language',
  THEME_COLOR: 'msa_theme_color',
  NOTIFICATION_PREFS: 'msa_notif_prefs',
  SESSIONS: 'msa_sessions',
} as const;

export const DEFAULT_QUICK_ACCOUNTS: QuickAccountProfile[] = [
  {
    id: 'usr_faiyazul.ali',
    name: 'Faiyazul Ali',
    username: 'faiyazul.ali',
    contact: 'founder@sindia.in',
    city: 'Bihar, India',
    bio: 'Creator & Founder of Social India (S India) — Connecting people across India.',
    verified: true,
    isAdmin: true,
  },
  {
    id: 'usr_sneha.gupta',
    name: 'Sneha Gupta',
    username: 'sneha.gupta',
    contact: 'sneha@sindia.in',
    city: 'Jaipur, Rajasthan',
    bio: 'Minimal workspace designer and craft enthusiast from Jaipur.',
    verified: false,
  },
  {
    id: 'usr_rahul.sharma',
    name: 'Rahul Sharma',
    username: 'rahul.sharma',
    contact: 'rahul@sindia.in',
    city: 'Patna, Bihar',
    bio: 'Community builder, chai enthusiast, and storyteller exploring everyday tech in India.',
    verified: true,
  },
  {
    id: 'usr_anjali.verma',
    name: 'Anjali Verma',
    username: 'anjali.verma',
    contact: 'anjali@sindia.in',
    city: 'Pune, Maharashtra',
    bio: 'Book lover, coffee explorer, and chronicler of monsoon train journeys across India.',
    verified: true,
  },
  {
    id: 'usr_amit.kumar',
    name: 'Amit Kumar',
    username: 'amit.kumar',
    contact: 'amit@sindia.in',
    city: 'Lucknow, Uttar Pradesh',
    bio: 'Cycling enthusiast and active Social India community contributor from Lucknow.',
  },
  {
    id: 'usr_vikram.singh',
    name: 'Vikram Singh',
    username: 'vikram.singh',
    contact: 'vikram@sindia.in',
    city: 'New Delhi',
    bio: 'Landscape photographer, mountain traveler, and visual creator.',
  },
  {
    id: 'usr_priya.nair',
    name: 'Priya Nair',
    username: 'priya.nair',
    contact: 'priya@sindia.in',
    city: 'Indore, Madhya Pradesh',
    bio: 'Nature admirer, illustrator, and community volunteer from Indore.',
  },
];

export const DEFAULT_USER_PASSWORD = '123456';

export const DEFAULT_BIO =
  'Creator & Member of Social India (S India) — Connecting people across India.';

export function deriveUsername(name: string): string {
  const cleaned = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '.')
    .replace(/^\.+|\.+$/g, '');
  return cleaned || 'sindia.member';
}

export function deriveUserId(nameOrHandle: string): string {
  return `usr_${deriveUsername(nameOrHandle)}`;
}

export function splitContactInfo(contact: string): { email: string; phone: string } {
  const trimmed = contact.trim();
  if (!trimmed) return { email: '', phone: '' };
  if (trimmed.includes('@')) return { email: trimmed, phone: '' };
  return { email: '', phone: trimmed };
}

export function detectDeviceType(): ActiveSession['deviceType'] {
  if (typeof navigator === 'undefined') return 'desktop';
  const ua = navigator.userAgent.toLowerCase();
  if (ua.includes('android')) return 'android';
  if (ua.includes('iphone') || ua.includes('ipad') || ua.includes('ipod')) return 'ios';
  return 'desktop';
}

export function getDefaultSessions(city?: string): ActiveSession[] {
  const deviceType = detectDeviceType();
  const location = city?.trim() || 'India';
  return [
    {
      id: 'sess-current',
      deviceType,
      deviceName:
        deviceType === 'android'
          ? 'Android Mobile'
          : deviceType === 'ios'
          ? 'iPhone / iPad'
          : 'Web Browser',
      location,
      isCurrent: true,
    },
    {
      id: 'sess-secondary',
      deviceType: deviceType === 'desktop' ? 'android' : 'desktop',
      deviceName: deviceType === 'desktop' ? 'Android Chrome' : 'Desktop Chrome',
      location,
      isCurrent: false,
      lastActive: '2h',
    },
  ];
}

export const REACTION_OPTIONS: { type: ReactionType; emoji: string; label: string }[] = [
  { type: 'like', emoji: '👍', label: 'Like' },
  { type: 'love', emoji: '❤️', label: 'Love' },
  { type: 'care', emoji: '🤗', label: 'Care' },
  { type: 'haha', emoji: '😂', label: 'Haha' },
  { type: 'wow', emoji: '😮', label: 'Wow' },
  { type: 'sad', emoji: '😢', label: 'Sad' },
  { type: 'angry', emoji: '😡', label: 'Angry' },
  { type: 'fire', emoji: '🔥', label: 'Fire' },
  { type: 'clap', emoji: '👏', label: 'Clap' },
  { type: 'namaste', emoji: '🙏', label: 'Namaste' },
];

const hoursAgoIso = (hours: number) =>
  new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();

export const INITIAL_STORIES: StoryItem[] = [
  {
    id: 's-1',
    author: 'Rahul Sharma',
    caption: 'शाम की छत, हल्की रोशनी और दोस्तों के साथ गपशप।',
    image: '/src/assets/images/story_rooftop_evening_1796404701977.jpg',
    time: '1 घंटे पहले',
    createdAt: hoursAgoIso(1),
    viewed: false,
  },
  {
    id: 's-2',
    author: 'Anjali Verma',
    caption: 'सुबह की कॉफ़ी और नई किताब की शुरुआत।',
    image: '/src/assets/images/story_coffee_books_1796404702573.jpg',
    time: '3 घंटे पहले',
    createdAt: hoursAgoIso(3),
    viewed: false,
  },
  {
    id: 's-3',
    author: 'Vikram Singh',
    caption: 'पहाड़ों की सुबह और ताज़ी हवा — अनमोल सुकून।',
    image: '/src/assets/images/story_mountain_morning_1796404701627.jpg',
    time: '6 घंटे पहले',
    createdAt: hoursAgoIso(6),
    viewed: false,
  },
];

export const INITIAL_REELS: ReelItem[] = [
  {
    id: 'r-1',
    author: 'Anjali Verma',
    verified: true,
    caption: 'मानसून की रेल यात्रा और हरी-भरी पहाड़ियों का मनमोहक नज़ारा।',
    mediaUrl: '/src/assets/images/reel_monsoon_train_window_1796405906652.jpg',
    mediaType: 'image',
    time: '1 घंटे पहले',
    createdAt: hoursAgoIso(1),
    likes: 142,
    liked: false,
    views: 1280,
  },
  {
    id: 'r-2',
    author: 'Rahul Sharma',
    verified: true,
    caption: 'शाम की रौनक और गरमा-गरम स्ट्रीट चाट का स्वाद — शहर की असली जान!',
    mediaUrl: '/src/assets/images/reel_street_food_market_1796405905729.jpg',
    mediaType: 'image',
    time: '4 घंटे पहले',
    createdAt: hoursAgoIso(4),
    likes: 98,
    liked: false,
    views: 890,
  },
];

// === START: STORE ===
export const INITIAL_MARKET_ITEMS: MarketItem[] = [
  {
    id: 'mk-1',
    title: 'Hero Sprint Hybrid City Bicycle (21-Speed Gear)',
    description:
      '21-speed Shimano gears, lightweight alloy frame, dual disc brakes, and brand-new tyres — ready for daily city rides & fitness.',
    price: 9500,
    city: 'Lucknow, Uttar Pradesh',
    category: 'Vehicles & Bikes',
    brand: 'Hero Sprint',
    condition: 'Like New',
    seller: 'Amit Kumar',
    image: '/src/assets/images/market_bicycle_hero_1796406498168.jpg',
    isHd: true,
    time: '2 hours ago',
  },
  {
    id: 'mk-2',
    title: 'Solid Teakwood Study Desk & Ergonomic Chair Set',
    description:
      'Handcrafted pure Sheesham & teakwood study table with ergonomic chair. Ideal for WFH or study setup, zero scratches.',
    price: 12800,
    city: 'Jaipur, Rajasthan',
    category: 'Home & Furniture',
    brand: 'Jaipur Woodcraft',
    condition: 'Mint Condition',
    seller: 'Sneha Gupta',
    image: '/src/assets/images/market_study_desk_1796406498246.jpg',
    images: [
      '/src/assets/images/market_study_desk_1796406498246.jpg',
      '/src/assets/images/post_chai_workspace_1796404046703.jpg',
    ],
    isHd: true,
    time: '5 hours ago',
  },
  {
    id: 'mk-3',
    title: 'Sony Alpha Mirrorless DSLR Camera + 35mm Prime Lens',
    description:
      'Lightly used 24MP mirrorless camera with 35mm f/1.8 lens, extra battery, charger, and original padded camera bag.',
    price: 42000,
    city: 'New Delhi, Delhi',
    category: 'Mobiles & Electronics',
    brand: 'Sony',
    condition: 'Like New',
    seller: 'Vikram Singh',
    image: '/src/assets/images/market_dslr_camera_1796406499554.jpg',
    isHd: true,
    time: '1 day ago',
  },
  {
    id: 'mk-4',
    title: 'OnePlus 12R 5G Smartphone (16GB RAM · 256GB)',
    description:
      'Super AMOLED 120Hz display, Snapdragon 8 Gen 2, original 100W SuperVOOC charger & box included. Under official warranty.',
    price: 31500,
    city: 'Patna, Bihar',
    category: 'Mobiles & Electronics',
    brand: 'OnePlus',
    condition: 'Box Open · Warranty',
    seller: 'Rahul Sharma',
    image: '/src/assets/images/market_smartphone_5g_1797177029853.jpg',
    isHd: true,
    time: '3 hours ago',
  },
  {
    id: 'mk-5',
    title: 'Royal Enfield Classic 350 Bike (Halcyon Green)',
    description:
      'Single-owner 2023 model, only 4,200 km driven, dual-channel ABS, showroom serviced with complete insurance & RC.',
    price: 168000,
    city: 'Pune, Maharashtra',
    category: 'Vehicles & Bikes',
    brand: 'Royal Enfield',
    condition: 'Single Owner · Used',
    seller: 'Arjun Mehta',
    image: '/src/assets/images/market_royal_bike_1797177030844.jpg',
    isHd: true,
    time: '6 hours ago',
  },
  {
    id: 'mk-6',
    title: 'Handloom Silk Kurta & Textured Nehru Jacket Set',
    description:
      'Authentic Varanasi handloom cotton-silk festive kurta paired with a woven indigo Nehru jacket. Size M/L available.',
    price: 2450,
    city: 'Varanasi, Uttar Pradesh',
    category: 'Fashion & Clothes',
    brand: 'Varanasi Looms',
    condition: 'Brand New',
    seller: 'Anjali Verma',
    image: '/src/assets/images/market_ethnic_fashion_1797177030987.jpg',
    isHd: true,
    time: '8 hours ago',
  },
  {
    id: 'mk-7',
    title: '2 BHK Semi-Furnished Flat Near Metro Station',
    description:
      '1,050 sq.ft airy balcony apartment with teakwood sofa, modular kitchen, 24x7 power backup & covered car parking. Direct owner.',
    price: 18500,
    city: 'Bengaluru, Karnataka',
    category: 'Property',
    brand: 'Direct Owner',
    condition: 'Ready to Move',
    seller: 'Siddharth Rao',
    image: '/src/assets/images/market_modern_apartment_1797177030438.jpg',
    isHd: true,
    time: '12 hours ago',
  },
  {
    id: 'mk-8',
    title: 'Handmade Ceramic Coffee Mug & Bestseller Book Combo',
    description:
      'Two artisanal glazed ceramic mugs paired with three popular Hindi & English novels — great local gift deal.',
    price: 850,
    city: 'Indore, Madhya Pradesh',
    category: 'Local Deals',
    brand: 'Artisan Studio',
    condition: 'Brand New',
    seller: 'Priya Nair',
    image: '/src/assets/images/story_coffee_books_1796404702573.jpg',
    images: [
      '/src/assets/images/story_coffee_books_1796404702573.jpg',
      '/src/assets/images/post_chai_workspace_1796404046703.jpg',
    ],
    isHd: false,
    time: '2 days ago',
  },
];
// === END: STORE ===

export const INITIAL_GROUPS: GroupItem[] = [
  {
    id: 'g-1',
    name: 'भारत टेक और स्टार्टअप',
    category: 'तकनीक',
    members: 1420,
    description: 'भारतीय डेवलपर्स, क्रिएटर्स और स्टार्टअप संस्थापकों का खुला मंच।',
    joined: true,
  },
  {
    id: 'g-2',
    name: 'यात्रा भारत (Incredible India)',
    category: 'यात्रा',
    members: 3890,
    description: 'पहाड़ों, ऐतिहासिक शहरों और अनदेखे पर्यटन स्थलों की कहानियाँ।',
    joined: false,
  },
  {
    id: 'g-3',
    name: 'देसी स्वाद और रेसिपीज़',
    category: 'खान-पान',
    members: 2150,
    description: 'घर के बने पारंपरिक व्यंजन, स्ट्रीट फ़ूड और चाय-नाश्ते के नुस्खे।',
    joined: false,
  },
  {
    id: 'g-4',
    name: 'हिंदी साहित्य एवं पुस्तक चर्चा',
    category: 'किताबें',
    members: 940,
    description: 'उपन्यास, कविता और नई पुस्तकों की समीक्षा व पठन समूह।',
    joined: false,
  },
];

export const COMMUNITY_SUGGESTED_PROFILES: {
  name: string;
  city: string;
  verified?: boolean;
  mutualCount?: number;
}[] = [
  { name: 'Amit Kumar', city: 'लखनऊ', verified: false, mutualCount: 5 },
  { name: 'Sneha Gupta', city: 'जयपुर', verified: false, mutualCount: 12 },
  { name: 'Vikram Singh', city: 'नई दिल्ली', verified: true, mutualCount: 2 },
  { name: 'Priya Nair', city: 'इंदौर', verified: false, mutualCount: 8 },
  { name: 'Arjun Mehta', city: 'पुणे', verified: true, mutualCount: 4 },
  { name: 'Anjali Verma', city: 'वाराणसी', verified: true, mutualCount: 9 },
  { name: 'Rahul Sharma', city: 'मुंबई', verified: true, mutualCount: 6 },
  { name: 'Rohan Deshmukh', city: 'नागपुर', verified: false, mutualCount: 3 },
  { name: 'Kavita Joshi', city: 'अहमदाबाद', verified: false, mutualCount: 7 },
  { name: 'Neha Kulkarni', city: 'पुणे', verified: false, mutualCount: 5 },
  { name: 'Siddharth Rao', city: 'बेंगलुरु', verified: true, mutualCount: 11 },
  { name: 'Meera Krishnan', city: 'चेन्नई', verified: false, mutualCount: 4 },
  { name: 'Aditya Tiwari', city: 'पटना', verified: false, mutualCount: 6 },
  { name: 'Pooja Malhotra', city: 'चंडीगढ़', verified: false, mutualCount: 3 },
  { name: 'Karan Kapoor', city: 'गुरुग्राम', verified: true, mutualCount: 8 },
  { name: 'Divya Iyer', city: 'कोच्चि', verified: false, mutualCount: 2 },
];

const SAMPLE_REACTOR_PROFILES = COMMUNITY_SUGGESTED_PROFILES;

export function buildSampleReactionUsers(
  postId: number,
  author: string,
  reactions?: Partial<Record<ReactionType, number>>,
  likesCount = 0
): PostReactionUser[] {
  const candidates = SAMPLE_REACTOR_PROFILES.filter((u) => u.name !== author);
  const offset = Math.abs(postId) % candidates.length;
  const rotated = [...candidates.slice(offset), ...candidates.slice(0, offset)];

  const weightedTypes: ReactionType[] = [];
  if (reactions) {
    const ordered = (Object.entries(reactions) as [ReactionType, number | undefined][])
      .filter(([, count]) => typeof count === 'number' && count > 0)
      .sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0));
    for (const [type, count] of ordered) {
      const share = Math.max(1, Math.min(4, Math.round(((count ?? 1) / Math.max(1, likesCount)) * 8)));
      for (let i = 0; i < share; i++) {
        weightedTypes.push(type);
      }
    }
  }

  if (weightedTypes.length === 0 && likesCount > 0) {
    weightedTypes.push('like', 'love', 'care', 'fire', 'namaste', 'clap');
  }

  if (weightedTypes.length === 0) {
    return [];
  }

  const targetCount = Math.min(rotated.length, Math.max(4, Math.min(12, likesCount || 8)));
  const result: PostReactionUser[] = [];
  for (let i = 0; i < targetCount; i++) {
    const profile = rotated[i];
    const reaction = weightedTypes[i % weightedTypes.length];
    result.push({
      id: `ru-${postId}-${i}`,
      name: profile.name,
      city: profile.city,
      verified: profile.verified,
      reaction,
    });
  }
  return result;
}

const RAW_DISCOVER_VIDEO_POOL: Post[] = [
  {
    id: 10001,
    author: 'Anjali Verma',
    verified: true,
    time: '35 mins ago',
    createdAt: hoursAgoIso(0.6),
    videoTitle: 'Monsoon Train Window Emotional Journey & Yaadein',
    videoCategory: 'Sad & Emotional',
    videoMood: 'Emotional · Nostalgic',
    hashtags: ['#sad', '#emotional', '#shayari', '#monsoon', '#train'],
    text: 'मानसून की रेल यात्रा, खिड़की की बूंदें और पुरानी यादें — सफ़र कभी-कभी बहुत भावुक कर देता है। 🚂🌧️ #sad #emotional #shayari',
    image: '/videos/monsoon_train.mp4',
    mediaType: 'video',
    posterUrl: '/src/assets/images/reel_monsoon_train_window_1796405906652.jpg',
    likes: 142,
    liked: false,
    userReaction: null,
    reactions: { love: 78, sad: 42, like: 22 },
    saved: false,
    comments: [],
  },
  {
    id: 10002,
    author: 'Rahul Sharma',
    verified: true,
    time: '1 hour ago',
    createdAt: hoursAgoIso(1),
    videoTitle: 'Desi Street Chaat & Diet Plan Funny Comedy',
    videoCategory: 'Funny & Comedy',
    videoMood: 'Funny · Desi Humor',
    hashtags: ['#funny', '#comedy', '#desi', '#chaat', '#masti'],
    text: 'जब दोस्त कहे "आज डाइट पर हूँ" और सामने गरमा-गरम गोलगप्पे आ जाएं! 😂🍛 #funny #comedy #desi',
    image: '/videos/street_food.mp4',
    mediaType: 'video',
    posterUrl: '/src/assets/images/reel_street_food_market_1796405905729.jpg',
    likes: 198,
    liked: false,
    userReaction: null,
    reactions: { haha: 112, like: 54, love: 32 },
    saved: false,
    comments: [],
  },
  {
    id: 10003,
    author: 'Vikram Singh',
    verified: true,
    time: '2 hours ago',
    createdAt: hoursAgoIso(2),
    videoTitle: '5 AM Mountain Sunrise Success & Discipline Motivation',
    videoCategory: 'Motivation',
    videoMood: 'Inspiring · Grind',
    hashtags: ['#motivation', '#success', '#mindset', '#goals', '#morning'],
    text: 'सुबह 5 बजे उठकर पहाड़ों की चढ़ाई — जब लक्ष्य बड़ा हो तो आराम मायने नहीं रखता। 🏔️💪 #motivation #inspiration #success',
    image: '/videos/mountain_morning.mp4',
    mediaType: 'video',
    posterUrl: '/src/assets/images/story_mountain_morning_1796404701627.jpg',
    likes: 176,
    liked: false,
    userReaction: null,
    reactions: { fire: 62, love: 74, namaste: 40 },
    saved: false,
    comments: [],
  },
  {
    id: 10004,
    author: 'Priya Nair',
    verified: false,
    time: '3 hours ago',
    createdAt: hoursAgoIso(3),
    videoTitle: 'Rooftop Acoustic Evening — Bollywood Unplugged Song',
    videoCategory: 'Songs & Music',
    videoMood: 'Romantic · Chill',
    hashtags: ['#song', '#music', '#bollywood', '#unplugged', '#melody'],
    text: 'शाम ढलते ही छत की हल्की रोशनी और दिल को छू लेने वाला हिंदी गीत — सुकून भरी शाम! 🎶✨ #song #music #melody',
    image: '/videos/rooftop_evening.mp4',
    mediaType: 'video',
    posterUrl: '/src/assets/images/story_rooftop_evening_1796404701977.jpg',
    likes: 214,
    liked: false,
    userReaction: null,
    reactions: { love: 138, like: 76 },
    saved: false,
    comments: [],
  },
  {
    id: 10005,
    author: 'Rahul Sharma',
    verified: true,
    time: '4 hours ago',
    createdAt: hoursAgoIso(4),
    videoTitle: 'Monday Morning Office Comedy & Kulhad Chai Sketch',
    videoCategory: 'Funny & Comedy',
    videoMood: 'Comedy · Relatable',
    hashtags: ['#comedy', '#funny', '#chai', '#officehumor', '#reels'],
    text: 'मीटिंग से पहले 2 मिनट की कुल्हड़ चाय बनाम बॉस का कॉल — हर वर्किंग प्रोफेशनल की कहानी! 🤣☕ #comedy #funny #chai',
    image: '/videos/chai_vibes.mp4',
    mediaType: 'video',
    posterUrl: '/src/assets/images/post_chai_workspace_1796404046703.jpg',
    likes: 234,
    liked: false,
    userReaction: null,
    reactions: { haha: 128, like: 69, love: 37 },
    saved: false,
    comments: [],
  },
  {
    id: 10006,
    author: 'Sneha Gupta',
    verified: false,
    time: '5 hours ago',
    createdAt: hoursAgoIso(5),
    videoTitle: 'Morning Park Walk — Daily Discipline & Positive Mindset',
    videoCategory: 'Motivation',
    videoMood: 'Positive · Calm',
    hashtags: ['#motivation', '#fitness', '#wellness', '#mindset', '#hindi'],
    text: 'रोज़ 30 मिनट की सुबह की सैर आपकी सोच और ऊर्जा दोनों बदल देती है। आज से शुरुआत करें! 🌿💪 #motivation #mindset',
    image: '/videos/park_walk.mp4',
    mediaType: 'video',
    posterUrl: '/src/assets/images/post_weather_park_1796404045283.jpg',
    likes: 117,
    liked: false,
    userReaction: null,
    reactions: { like: 72, namaste: 45 },
    saved: false,
    comments: [],
  },
  {
    id: 10007,
    author: 'Anjali Verma',
    verified: true,
    time: '6 hours ago',
    createdAt: hoursAgoIso(6),
    videoTitle: 'Rainy Night Sad Poetry, Shayari & Broken Heart Vibes',
    videoCategory: 'Sad & Emotional',
    videoMood: 'Sad · Heartfelt',
    hashtags: ['#sad', '#emotional', '#dard', '#poetry', '#shayari'],
    text: 'बारिश की बूंदें, अधूरी बातें और खामोश शाम — कुछ जज़्बात शब्दों में बयान नहीं होते। 🌧️💔 #sad #emotional #shayari',
    image: '/videos/coffee_books.mp4',
    mediaType: 'video',
    posterUrl: '/src/assets/images/story_coffee_books_1796404702573.jpg',
    likes: 259,
    liked: false,
    userReaction: null,
    reactions: { sad: 110, love: 105, like: 44 },
    saved: false,
    comments: [],
  },
  {
    id: 10008,
    author: 'Arjun Mehta',
    verified: true,
    time: '7 hours ago',
    createdAt: hoursAgoIso(7),
    videoTitle: 'India Evening News Bulletin & Viral Tech Trends',
    videoCategory: 'News & Trending',
    videoMood: 'Breaking · Informative',
    hashtags: ['#news', '#trending', '#india', '#headline', '#viral'],
    text: 'आज की बड़ी ख़बरें: भारत के स्मार्ट सिटीज़, हाई-स्पीड रेल और डिजिटल क्रांति की ताज़ा रिपोर्ट। 📰🇮🇳 #news #trending #india',
    image: '/videos/city_skyline.mp4',
    mediaType: 'video',
    posterUrl: '/src/assets/images/profile_cover_skyline_1796404045298.jpg',
    likes: 205,
    liked: false,
    userReaction: null,
    reactions: { wow: 88, like: 72, fire: 45 },
    saved: false,
    comments: [],
  },
  {
    id: 10009,
    author: 'Arjun Mehta',
    verified: true,
    time: '8 hours ago',
    createdAt: hoursAgoIso(8),
    videoTitle: 'Mehfil-e-Qawwali — Sufi Night Live Harmonium Session',
    videoCategory: 'Qawwali & Sufi',
    videoMood: 'Spiritual · Sufi',
    hashtags: ['#qawwali', '#sufi', '#mehfil', '#kalam', '#soulful'],
    text: 'रूह को सुकून देने वाली शाम की महफ़िल-ए-क़व्वाली और सूफ़ी कलाम — दिल से सुनिए। 🕌🎶 #qawwali #sufi #mehfil',
    image: '/videos/rooftop_evening.mp4',
    mediaType: 'video',
    posterUrl: '/src/assets/images/story_rooftop_evening_1796404701977.jpg',
    likes: 312,
    liked: false,
    userReaction: null,
    reactions: { love: 168, namaste: 94, clap: 50 },
    saved: false,
    comments: [],
  },
  {
    id: 10010,
    author: 'Rahul Sharma',
    verified: true,
    time: '9 hours ago',
    createdAt: hoursAgoIso(9),
    videoTitle: 'Khawaja Garib Nawaz Sufi Qawwali & Morning Sukoon',
    videoCategory: 'Qawwali & Sufi',
    videoMood: 'Devotional · Qawwali',
    hashtags: ['#qawwali', '#sufi', '#sukoon', '#spiritual', '#song'],
    text: 'सुबह की ताज़ी हवा और रूहानी सूफ़ी क़व्वाली — हर दिल को मिले शांति और सुकून। 🙏✨ #qawwali #sufi #sukoon',
    image: '/videos/park_walk.mp4',
    mediaType: 'video',
    posterUrl: '/src/assets/images/post_weather_park_1796404045283.jpg',
    likes: 245,
    liked: false,
    userReaction: null,
    reactions: { namaste: 120, love: 85, like: 40 },
    saved: false,
    comments: [],
  },
  {
    id: 10011,
    author: 'Vikram Singh',
    verified: true,
    time: '10 hours ago',
    createdAt: hoursAgoIso(10),
    videoTitle: 'Pahadi Folk Song & Guitar Lo-Fi Instrumental',
    videoCategory: 'Songs & Music',
    videoMood: 'Peaceful · Song',
    hashtags: ['#song', '#songs', '#music', '#lofi', '#pahadi'],
    text: 'पहाड़ों के बीच गिटार की मधुर धुन और पसंदीदा लोकगीत — एक बार ज़रूर सुनें। 🎸🏔️ #song #music #lofi',
    image: '/videos/mountain_morning.mp4',
    mediaType: 'video',
    posterUrl: '/src/assets/images/story_mountain_morning_1796404701627.jpg',
    likes: 188,
    liked: false,
    userReaction: null,
    reactions: { love: 112, wow: 46, like: 30 },
    saved: false,
    comments: [],
  },
  {
    id: 10012,
    author: 'Anjali Verma',
    verified: true,
    time: '11 hours ago',
    createdAt: hoursAgoIso(11),
    videoTitle: 'Monsoon Railway Update & Viral India Travel News',
    videoCategory: 'News & Trending',
    videoMood: 'Trending · Travel News',
    hashtags: ['#news', '#trending', '#railway', '#monsoon', '#india'],
    text: 'ताज़ा अपडेट: मानसून सीज़न में कोंकण और पहाड़ी रेल रूट्स पर रिकॉर्ड यात्रियों की भीड़। 🚆📢 #news #trending',
    image: '/videos/monsoon_train.mp4',
    mediaType: 'video',
    posterUrl: '/src/assets/images/reel_monsoon_train_window_1796405906652.jpg',
    likes: 164,
    liked: false,
    userReaction: null,
    reactions: { wow: 74, like: 60, fire: 30 },
    saved: false,
    comments: [],
  },
  {
    id: 10013,
    author: 'Siddharth Rao',
    verified: true,
    time: '12 hours ago',
    createdAt: hoursAgoIso(12),
    videoTitle: 'Developer Desk Setup, AI Tools & Startup Tech Stack',
    videoCategory: 'Tech',
    videoMood: 'Tech · Coding',
    hashtags: ['#tech', '#coding', '#ai', '#startup', '#gadgets'],
    text: 'मेरा मिनिमल कोडिंग डेस्क सेटअप और 2026 के सबसे तेज़ भारतीय AI डेवलपर टूल्स। 💻⚡ #tech #coding #ai',
    image: '/videos/chai_vibes.mp4',
    mediaType: 'video',
    posterUrl: '/src/assets/images/post_chai_workspace_1796404046703.jpg',
    likes: 229,
    liked: false,
    userReaction: null,
    reactions: { fire: 95, like: 84, wow: 50 },
    saved: false,
    comments: [],
  },
  {
    id: 10014,
    author: 'Arjun Mehta',
    verified: true,
    time: '14 hours ago',
    createdAt: hoursAgoIso(14),
    videoTitle: 'Smart City 5G Infrastructure & Future Tech in India',
    videoCategory: 'Tech',
    videoMood: 'Future · Digital',
    hashtags: ['#tech', '#5g', '#smartcity', '#digitalindia', '#innovation'],
    text: 'देखिए कैसे 5G, EV और AI तकनीक भारतीय शहरों को स्मार्ट बना रही है। 🌆🤖 #tech #digitalindia #innovation',
    image: '/videos/city_skyline.mp4',
    mediaType: 'video',
    posterUrl: '/src/assets/images/profile_cover_skyline_1796404045298.jpg',
    likes: 193,
    liked: false,
    userReaction: null,
    reactions: { wow: 82, fire: 61, like: 50 },
    saved: false,
    comments: [],
  },
];

export const DISCOVER_VIDEO_POOL: Post[] = RAW_DISCOVER_VIDEO_POOL.map((post) => ({
  ...post,
  reactionUsers:
    post.reactionUsers && post.reactionUsers.length > 0
      ? post.reactionUsers
      : buildSampleReactionUsers(post.id, post.author, post.reactions, post.likes),
}));

const DISCOVER_VIDEO_IDS = new Set(DISCOVER_VIDEO_POOL.map((v) => v.id));

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Generates a fresh feed batch with a brand-new set of videos at the top
 * while preserving user-created posts and their reactions/comments/bookmarks.
 */
export function buildRefreshedFeedPosts(
  currentPosts: Post[],
  justNowLabel: string
): Post[] {
  const existingById = new Map<number, Post>();
  for (const post of currentPosts) {
    existingById.set(post.id, post);
  }

  // Track currently visible discover video IDs near the top so we surface fresh ones
  const currentTopDiscoverIds = new Set(
    currentPosts
      .filter((p) => DISCOVER_VIDEO_IDS.has(p.id))
      .slice(0, 4)
      .map((p) => p.id)
  );

  const unseenVideos = DISCOVER_VIDEO_POOL.filter(
    (v) => !currentTopDiscoverIds.has(v.id)
  );
  const seenVideos = DISCOVER_VIDEO_POOL.filter((v) =>
    currentTopDiscoverIds.has(v.id)
  );

  const freshPool =
    unseenVideos.length >= 4
      ? shuffleArray(unseenVideos).slice(0, 4)
      : [...shuffleArray(unseenVideos), ...shuffleArray(seenVideos)].slice(0, 4);

  const nowIso = new Date().toISOString();
  const refreshedVideos = freshPool.map((template, idx) => {
    const prev = existingById.get(template.id);
    const createdIso = new Date(Date.now() - idx * 60_000).toISOString();
    return {
      ...template,
      likes: prev ? prev.likes : template.likes,
      liked: prev ? prev.liked : template.liked,
      userReaction: prev ? prev.userReaction : template.userReaction,
      reactions: prev ? prev.reactions : template.reactions,
      saved: prev ? prev.saved : template.saved,
      comments: prev ? prev.comments : template.comments,
      time: justNowLabel,
      createdAt: idx === 0 ? nowIso : createdIso,
    };
  });

  const refreshedVideoIds = new Set(refreshedVideos.map((v) => v.id));

  // Keep user-created posts (and non-discover image posts) intact, unpinning sample post 1
  // so brand-new refreshed videos appear right at the top of the screen
  const customAndPhotoPosts = currentPosts
    .filter((p) => !DISCOVER_VIDEO_IDS.has(p.id))
    .map((p) => (p.id === 1 ? { ...p, pinned: false } : p));

  const remainingDiscoverVideos = shuffleArray(
    DISCOVER_VIDEO_POOL.filter((v) => !refreshedVideoIds.has(v.id)).map((template) => {
      const prev = existingById.get(template.id);
      return prev ? { ...template, ...prev } : template;
    })
  );

  const userPinned = customAndPhotoPosts.filter((p) => p.pinned);
  const unpinnedOthers = shuffleArray([
    ...customAndPhotoPosts.filter((p) => !p.pinned),
    ...remainingDiscoverVideos,
  ]);

  return [...userPinned, ...refreshedVideos, ...unpinnedOthers];
}

export function buildRefreshedMarketItems(
  currentItems: MarketItem[],
  justNowLabel: string
): MarketItem[] {
  const defaultIds = new Set(['mk-1', 'mk-2', 'mk-3', 'mk-4']);
  const customListings = currentItems.filter((item) => !defaultIds.has(item.id));
  const sampleListings = currentItems.filter((item) => defaultIds.has(item.id));
  const pool = sampleListings.length > 0 ? sampleListings : INITIAL_MARKET_ITEMS;
  const rotated = shuffleArray(pool).map((item, idx) =>
    idx === 0 ? { ...item, time: justNowLabel } : item
  );
  return [...customListings, ...rotated];
}

export const INITIAL_POSTS: Post[] = [
  DISCOVER_VIDEO_POOL[0],
  {
    id: 1,
    author: 'Rahul Sharma',
    verified: true,
    time: '2 घंटे पहले',
    createdAt: hoursAgoIso(2),
    text: 'Social India (S India) बहुत तेज़ और सहज है! सुबह की कुल्हड़ चाय के साथ काम शुरू करने का मज़ा ही कुछ और है।',
    image: '/src/assets/images/post_chai_workspace_1796404046703.jpg',
    mediaType: 'image',
    likes: 14,
    liked: false,
    userReaction: null,
    reactions: { like: 9, love: 3, namaste: 2 },
    reactionUsers: buildSampleReactionUsers(1, 'Rahul Sharma', { like: 9, love: 3, namaste: 2 }, 14),
    saved: false,
    comments: [
      {
        id: 'c-101',
        author: 'Anjali Verma',
        text: 'बिल्कुल सही कहा भाई! रिएक्शन बार और ग्रुप्स फ़ीचर भी बहुत बढ़िया हैं।',
        time: '1 घंटे पहले',
        createdAt: hoursAgoIso(1),
      },
    ],
  },
  DISCOVER_VIDEO_POOL[1],
  {
    id: 2,
    author: 'Anjali Verma',
    verified: true,
    time: '5 घंटे पहले',
    createdAt: hoursAgoIso(5),
    text: 'आज का मौसम बहुत सुहावना है — सुबह की सैर और ताज़ी हवा मन को तरोताज़ा कर देती है।',
    image: '/src/assets/images/post_weather_park_1796404045283.jpg',
    mediaType: 'image',
    likes: 28,
    liked: false,
    userReaction: null,
    reactions: { love: 16, like: 10, wow: 2 },
    reactionUsers: buildSampleReactionUsers(2, 'Anjali Verma', { love: 16, like: 10, wow: 2 }, 28),
    saved: false,
    comments: [],
  },
];

export const INITIAL_CHAT_MESSAGES: ChatMessage[] = [
  {
    id: 'm-3',
    roomId: 'rahul',
    sender: 'Rahul Sharma',
    text: 'हाय! S India का नया क्रिएटर डैशबोर्ड देखा?',
    time: '08:45 AM',
    timestamp: Date.now() - 1000 * 60 * 50,
    status: 'seen',
  },
];

export const INITIAL_FRIENDS: Friend[] = [
  { id: 101, name: 'Amit Kumar', mutualCount: 5, city: 'लखनऊ', added: false },
  { id: 102, name: 'Sneha Gupta', mutualCount: 12, city: 'जयपुर', added: false },
  { id: 103, name: 'Vikram Singh', mutualCount: 2, city: 'नई दिल्ली', added: false },
  { id: 104, name: 'Priya Nair', mutualCount: 8, city: 'इंदौर', added: false },
  { id: 105, name: 'Arjun Mehta', mutualCount: 4, city: 'पुणे', added: false },
];

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'n-bday-1',
    text: 'आज Sneha Gupta का जन्मदिन है! 🎂 उन्हें जन्मदिन की शुभकामनाएँ भेजें।',
    time: 'आज',
    read: false,
    targetTab: 'friends',
    type: 'birthday',
    targetId: 'usr_sneha.gupta',
    actorName: 'Sneha Gupta',
    wished: false,
  },
  {
    id: 'n-react-1',
    text: 'Vikram Singh ने आपके पोस्ट पर ❤️ Love रिएक्शन दिया।',
    time: '5 मिनट पहले',
    read: false,
    targetTab: 'home',
    type: 'like',
    targetId: 1,
    actorName: 'Vikram Singh',
    reactionEmoji: '❤️',
  },
  {
    id: 'n-comment-1',
    text: 'Anjali Verma ने आपके पोस्ट पर टिप्पणी की: "बहुत शानदार पोस्ट भाई! 🔥"',
    time: '10 मिनट पहले',
    read: false,
    targetTab: 'home',
    type: 'comment',
    targetId: 1,
    actorName: 'Anjali Verma',
  },
  {
    id: 'n-reel-1',
    text: 'Anjali Verma ने नया मानसून रेल वीडियो रील साझा किया। 🎬',
    time: '12 मिनट पहले',
    read: false,
    targetTab: 'reels',
    type: 'reel',
    targetId: 10001,
    actorName: 'Anjali Verma',
  },
  {
    id: 'n-story-1',
    text: 'Rahul Sharma ने एक नई स्टोरी साझा की: "शाम की छत और हल्की रोशनी"।',
    time: '14 मिनट पहले',
    read: false,
    targetTab: 'home',
    type: 'story',
    targetId: 's-1',
    actorName: 'Rahul Sharma',
  },
  {
    id: 'n-1',
    text: 'Rahul Sharma ने Social India पर आपके पोस्ट को पसंद किया।',
    time: '15 मिनट पहले',
    read: false,
    targetTab: 'home',
    type: 'post',
    targetId: 2,
    actorName: 'Rahul Sharma',
  },
  {
    id: 'n-follow-1',
    text: 'Priya Nair ने आपको फ़ॉलो करना शुरू किया।',
    time: '30 मिनट पहले',
    read: false,
    targetTab: 'friends',
    type: 'follow',
    targetId: 'usr_priya.nair',
    actorName: 'Priya Nair',
  },
  {
    id: 'n-2',
    text: 'आपका प्रोफ़ेशनल क्रिएटर डैशबोर्ड अब प्रोफ़ाइल टैब में उपलब्ध है।',
    time: 'आज',
    read: true,
    targetTab: 'profile',
    type: 'system',
  },
];

const AVATAR_PALETTE = [
  'bg-[#1877F2] text-white',
  'bg-[#0F766E] text-white',
  'bg-[#1D4ED8] text-white',
  'bg-[#B45309] text-white',
  'bg-[#334155] text-white',
  'bg-[#0369A1] text-white',
];

export function getAvatarColor(name: string): string {
  const code = name.trim().charCodeAt(0) || 0;
  return AVATAR_PALETTE[code % AVATAR_PALETTE.length];
}

export function getInitial(name: string): string {
  const trimmed = name.trim();
  return trimmed ? trimmed.charAt(0).toUpperCase() : 'S';
}

export function formatCurrentTime(): string {
  return new Date().toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatINR(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

export function loadStoredDarkMode(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEYS.DARK_MODE) === 'true';
  } catch {
    return false;
  }
}

export function loadStoredLanguage(): AppLanguage {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.LANGUAGE);
    if (raw && LANGUAGE_OPTIONS.some((opt) => opt.code === raw)) {
      return raw as AppLanguage;
    }
    return 'hi';
  } catch {
    return 'hi';
  }
}

const VALID_MODES: NotificationMode[] = [
  'only_tone',
  'only_vibrate',
  'tone_and_vibrate',
  'manual',
];

function isValidToneId(value: unknown): value is ToneId {
  return typeof value === 'string' && TONE_LIBRARY.some((t) => t.id === value);
}

export function loadStoredNotificationPrefs(): NotificationPreferences {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.NOTIFICATION_PREFS);
    if (!raw) return DEFAULT_NOTIFICATION_PREFS;
    const parsed = JSON.parse(raw) as Partial<NotificationPreferences>;
    const mode = VALID_MODES.includes(parsed.mode as NotificationMode)
      ? (parsed.mode as NotificationMode)
      : DEFAULT_NOTIFICATION_PREFS.mode;
    const notificationTone = isValidToneId(parsed.notificationTone)
      ? parsed.notificationTone
      : DEFAULT_NOTIFICATION_PREFS.notificationTone;
    const screenPressTone = isValidToneId(parsed.screenPressTone)
      ? parsed.screenPressTone
      : DEFAULT_NOTIFICATION_PREFS.screenPressTone;
    const volume =
      typeof parsed.volume === 'number' && Number.isFinite(parsed.volume)
        ? Math.max(0, Math.min(100, Math.round(parsed.volume)))
        : DEFAULT_NOTIFICATION_PREFS.volume;
    const cc = parsed.customCategories || DEFAULT_NOTIFICATION_PREFS.customCategories;

    return {
      mode,
      notificationTone,
      screenPressEnabled:
        typeof parsed.screenPressEnabled === 'boolean'
          ? parsed.screenPressEnabled
          : DEFAULT_NOTIFICATION_PREFS.screenPressEnabled,
      screenPressTone,
      volume,
      customCategories: {
        messages: cc.messages !== false,
        likes: cc.likes !== false,
        comments: cc.comments !== false,
        friendRequests: cc.friendRequests !== false,
        silentMute: Boolean(cc.silentMute),
      },
    };
  } catch {
    return DEFAULT_NOTIFICATION_PREFS;
  }
}

export function saveStoredNotificationPrefs(prefs: NotificationPreferences): void {
  try {
    localStorage.setItem(STORAGE_KEYS.NOTIFICATION_PREFS, JSON.stringify(prefs));
  } catch {
    // Ignore storage errors
  }
}

export function loadStoredSessions(city?: string): ActiveSession[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SESSIONS);
    if (!raw) return getDefaultSessions(city);
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return getDefaultSessions(city);
    return parsed;
  } catch {
    return getDefaultSessions(city);
  }
}

function recoverStoredMediaUrl(
  url: unknown,
  localMediaId?: unknown
): string | null {
  const cleanId =
    typeof localMediaId === 'string' && localMediaId.trim()
      ? localMediaId.trim()
      : undefined;
  if (typeof url === 'string' && url.trim()) {
    const trimmed = url.trim();
    if (trimmed.startsWith('blob:')) {
      return cleanId ? `idb://${cleanId}` : null;
    }
    return trimmed;
  }
  return cleanId ? `idb://${cleanId}` : null;
}

export function normalizeStoredUser(parsed: unknown): User | null {
  if (!parsed || typeof parsed !== 'object') return null;
  const raw = parsed as Record<string, unknown>;
  if (typeof raw.name !== 'string' || !raw.name.trim()) return null;

  const contact = typeof raw.contact === 'string' ? raw.contact : '';
  const inferred = splitContactInfo(contact);
  const validGender: UserGender =
    raw.gender === 'male' ||
    raw.gender === 'female' ||
    raw.gender === 'other' ||
    raw.gender === 'prefer_not_to_say'
      ? raw.gender
      : 'prefer_not_to_say';
  const privacyMode =
    raw.privacyMode === 'friends' || raw.privacyMode === 'only_me'
      ? raw.privacyMode
      : 'public';

  const coordsObj = raw.locationCoords as { lat?: unknown; lng?: unknown } | null | undefined;
  const coords =
    coordsObj &&
    typeof coordsObj.lat === 'number' &&
    typeof coordsObj.lng === 'number' &&
    !Number.isNaN(coordsObj.lat) &&
    !Number.isNaN(coordsObj.lng)
      ? { lat: coordsObj.lat, lng: coordsObj.lng }
      : null;

  const hobbies = Array.isArray(raw.hobbies)
    ? raw.hobbies
        .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
        .map((item) => item.trim())
    : [];

  const resolvedName = raw.name.trim();
  const resolvedId =
    typeof raw.id === 'string' && raw.id.trim()
      ? raw.id.trim()
      : deriveUserId(resolvedName);

  const safeAvatar = recoverStoredMediaUrl(raw.avatarUrl);
  const safeCover = recoverStoredMediaUrl(raw.coverUrl);

  return {
    id: resolvedId,
    name: resolvedName,
    username:
      typeof raw.username === 'string' && raw.username.trim()
        ? raw.username.trim().replace(/^@+/, '')
        : deriveUsername(resolvedName),
    contact,
    email: typeof raw.email === 'string' ? raw.email : inferred.email,
    phone: typeof raw.phone === 'string' ? raw.phone : inferred.phone,
    dateOfBirth: typeof raw.dateOfBirth === 'string' ? raw.dateOfBirth : '',
    gender: validGender,
    city: typeof raw.city === 'string' ? raw.city : 'Bihar, India',
    locationCoords: coords,
    qualification: typeof raw.qualification === 'string' ? raw.qualification : '',
    college: typeof raw.college === 'string' ? raw.college : '',
    hobbies,
    workTitle: typeof raw.workTitle === 'string' ? raw.workTitle : '',
    workCompany: typeof raw.workCompany === 'string' ? raw.workCompany : '',
    bio: typeof raw.bio === 'string' && raw.bio.trim() ? raw.bio : DEFAULT_BIO,
    avatarUrl: safeAvatar,
    coverUrl: safeCover,
    isAdmin: Boolean(raw.isAdmin),
    verified: Boolean(raw.verified || raw.isAdmin),
    isProfileLocked: Boolean(raw.isProfileLocked),
    privacyMode,
    notifyInteractions: raw.notifyInteractions !== false,
    twoFactorEnabled: Boolean(raw.twoFactorEnabled),
    password:
      typeof raw.password === 'string' && raw.password.length > 0
        ? raw.password
        : DEFAULT_USER_PASSWORD,
  };
}

export function loadStoredUser(): User | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.USER);
    if (!raw) return null;
    return normalizeStoredUser(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function normalizeStoredPosts(parsed: unknown): Post[] {
  if (!Array.isArray(parsed)) return INITIAL_POSTS;
  return parsed.map((rawItem, idx) => {
    const item = (rawItem && typeof rawItem === 'object' ? rawItem : {}) as Record<string, unknown>;
    const numericId = typeof item.id === 'number' ? item.id : Date.now() + idx;
    const inferredCreatedAt =
      typeof item.createdAt === 'string' && item.createdAt
        ? item.createdAt
        : typeof item.createdAt === 'number'
        ? new Date(item.createdAt).toISOString()
        : numericId > 1_000_000_000_000
        ? new Date(numericId).toISOString()
        : INITIAL_POSTS.find((p) => p.id === numericId)?.createdAt;

    const localMediaId =
      typeof item.localMediaId === 'string' && item.localMediaId
        ? item.localMediaId
        : undefined;
    const recoveredImage = recoverStoredMediaUrl(item.image, localMediaId);
    const recoveredGallery = Array.isArray(item.mediaGallery)
      ? item.mediaGallery
          .map((g) => {
            if (!g || typeof g !== 'object') return null;
            const entry = g as Record<string, unknown>;
            const entryIdb =
              typeof entry.localMediaId === 'string' && entry.localMediaId
                ? entry.localMediaId
                : undefined;
            const entryUrl = recoverStoredMediaUrl(entry.url, entryIdb);
            if (!entryUrl) return null;
            return {
              ...entry,
              url: entryUrl,
              localMediaId: entryIdb,
              mediaType: entry.mediaType === 'video' ? 'video' : 'image',
            };
          })
          .filter((x): x is NonNullable<typeof x> => Boolean(x))
      : undefined;

    const likesCount = typeof item.likes === 'number' ? item.likes : 0;
    const reactionsMap =
      (item.reactions as Post['reactions']) ?? (likesCount ? { like: likesCount } : {});
    const authorName = typeof item.author === 'string' ? item.author : 'सदस्य';

    return {
      id: numericId,
      authorId:
        typeof item.authorId === 'string' && item.authorId
          ? item.authorId
          : undefined,
      author: authorName,
      verified: Boolean(item.verified),
      time: typeof item.time === 'string' ? item.time : 'अभी',
      createdAt: inferredCreatedAt,
      text: typeof item.text === 'string' ? item.text : '',
      image: recoveredImage ?? (recoveredGallery && recoveredGallery[0]?.url ? recoveredGallery[0].url : null),
      mediaType: item.mediaType === 'video' ? 'video' : 'image',
      localMediaId,
      posterUrl:
        typeof item.posterUrl === 'string' && item.posterUrl && !item.posterUrl.startsWith('blob:')
          ? item.posterUrl
          : undefined,
      mediaEdits:
        item.mediaEdits && typeof item.mediaEdits === 'object'
          ? (item.mediaEdits as Post['mediaEdits'])
          : undefined,
      attachment:
        item.attachment && typeof item.attachment === 'object'
          ? (item.attachment as Post['attachment'])
          : undefined,
      privacy: item.privacy as Post['privacy'],
      backgroundGradient:
        typeof item.backgroundGradient === 'string' ? item.backgroundGradient : undefined,
      feeling:
        item.feeling && typeof item.feeling === 'object'
          ? (item.feeling as Post['feeling'])
          : undefined,
      taggedFriends: Array.isArray(item.taggedFriends)
        ? (item.taggedFriends as string[])
        : undefined,
      location: typeof item.location === 'string' ? item.location : undefined,
      videoTitle: typeof item.videoTitle === 'string' ? item.videoTitle : undefined,
      videoCategory:
        typeof item.videoCategory === 'string' ? item.videoCategory : undefined,
      videoMood: typeof item.videoMood === 'string' ? item.videoMood : undefined,
      hashtags: Array.isArray(item.hashtags) ? (item.hashtags as string[]) : undefined,
      mediaGallery:
        recoveredGallery && recoveredGallery.length > 0
          ? (recoveredGallery as Post['mediaGallery'])
          : undefined,
      pollUserVoteOptionId:
        typeof item.pollUserVoteOptionId === 'string'
          ? item.pollUserVoteOptionId
          : undefined,
      likes: likesCount,
      liked: Boolean(item.liked),
      userReaction:
        (item.userReaction as Post['userReaction']) ?? (item.liked ? 'like' : null),
      reactions: reactionsMap,
      reactionUsers:
        Array.isArray(item.reactionUsers) && item.reactionUsers.length > 0
          ? (item.reactionUsers as Post['reactionUsers'])
          : buildSampleReactionUsers(
              numericId,
              authorName,
              reactionsMap,
              likesCount
            ),
      saved: Boolean(item.saved),
      pinned: Boolean(item.pinned),
      edited: Boolean(item.edited),
      editedAt:
        typeof item.editedAt === 'string' && item.editedAt
          ? item.editedAt
          : undefined,
      comments: Array.isArray(item.comments)
        ? item.comments.map((c: unknown, cIdx: number): CommentItem => {
            if (typeof c === 'string') {
              return { id: `c-legacy-${idx}-${cIdx}`, author: 'सदस्य', text: c, time: 'कुछ समय पहले' };
            }
            const obj = c as Partial<CommentItem>;
            return {
              id: typeof obj.id === 'string' ? obj.id : `c-${idx}-${cIdx}`,
              author: typeof obj.author === 'string' ? obj.author : 'सदस्य',
              text: typeof obj.text === 'string' ? obj.text : '',
              time: typeof obj.time === 'string' ? obj.time : 'अभी',
              createdAt:
                typeof obj.createdAt === 'string' ? obj.createdAt : undefined,
              attachment:
                obj.attachment && typeof obj.attachment === 'object'
                  ? obj.attachment
                  : undefined,
            };
          })
        : [],
    };
  });
}

export function loadStoredPosts(): Post[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.POSTS);
    if (!raw) return INITIAL_POSTS;
    return normalizeStoredPosts(JSON.parse(raw));
  } catch {
    return INITIAL_POSTS;
  }
}

export function normalizeStoredReels(parsed: unknown): ReelItem[] {
  if (!Array.isArray(parsed)) return INITIAL_REELS;
  return parsed
    .map((rawItem) => {
      if (!rawItem || typeof rawItem !== 'object') return null;
      const item = rawItem as ReelItem;
      const localMediaId =
        typeof item.localMediaId === 'string' && item.localMediaId
          ? item.localMediaId
          : undefined;
      const mediaUrl = recoverStoredMediaUrl(item.mediaUrl, localMediaId) ?? '';
      return {
        ...item,
        mediaUrl,
        localMediaId,
        posterUrl:
          typeof item.posterUrl === 'string' && item.posterUrl && !item.posterUrl.startsWith('blob:')
            ? item.posterUrl
            : undefined,
      } as ReelItem;
    })
    .filter((item): item is ReelItem => Boolean(item && item.mediaUrl));
}

export function loadStoredReels(): ReelItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.REELS);
    if (!raw) return INITIAL_REELS;
    return normalizeStoredReels(JSON.parse(raw));
  } catch {
    return INITIAL_REELS;
  }
}

export function normalizeStoredMarketItems(parsed: unknown): MarketItem[] {
  if (!Array.isArray(parsed)) return INITIAL_MARKET_ITEMS;
  const starterById = new Map(INITIAL_MARKET_ITEMS.map((item) => [item.id, item]));
  return parsed.map((rawItem) => {
    const item = rawItem as MarketItem;
    const starter = starterById.get(item.id);
    const cleanedImages = Array.isArray(item.images)
      ? item.images.filter((url) => typeof url === 'string' && url && !url.startsWith('blob:'))
      : starter?.images;
    const cleanedImage =
      recoverStoredMediaUrl(item.image) ??
      (cleanedImages && cleanedImages[0]) ??
      starter?.image ??
      '';
    if (!starter) {
      return {
        ...item,
        image: cleanedImage,
        images: cleanedImages,
      };
    }
    return {
      ...item,
      image: cleanedImage,
      description: item.description ?? starter.description,
      images: cleanedImages ?? starter.images,
      isHd: item.isHd ?? starter.isHd,
      brand: item.brand ?? starter.brand,
      condition: item.condition ?? starter.condition,
    };
  });
}

export function loadStoredMarketItems(): MarketItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.MARKET);
    if (!raw) return INITIAL_MARKET_ITEMS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return INITIAL_MARKET_ITEMS;
    const enriched = normalizeStoredMarketItems(parsed);
    const hasSeededOnce = localStorage.getItem('msa_market_seeded_v2') === '1';
    if (!hasSeededOnce) {
      try {
        localStorage.setItem('msa_market_seeded_v2', '1');
      } catch {
        // Ignore storage quota errors
      }
      const existingIds = new Set(enriched.map((item) => item.id));
      const missingStarters = INITIAL_MARKET_ITEMS.filter(
        (item) => !existingIds.has(item.id)
      );
      return [...enriched, ...missingStarters];
    }
    return enriched;
  } catch {
    return INITIAL_MARKET_ITEMS;
  }
}

export function normalizeStoredGroups(parsed: unknown): GroupItem[] {
  if (!Array.isArray(parsed)) return INITIAL_GROUPS;
  return parsed as GroupItem[];
}

export function loadStoredGroups(): GroupItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.GROUPS);
    if (!raw) return INITIAL_GROUPS;
    return normalizeStoredGroups(JSON.parse(raw));
  } catch {
    return INITIAL_GROUPS;
  }
}

export function normalizeStoredStories(parsed: unknown): StoryItem[] {
  if (!Array.isArray(parsed)) return INITIAL_STORIES;
  return parsed
    .map((rawItem) => {
      if (!rawItem || typeof rawItem !== 'object') return null;
      const item = rawItem as StoryItem;
      const localMediaId =
        typeof item.localMediaId === 'string' && item.localMediaId
          ? item.localMediaId
          : undefined;
      const recovered = recoverStoredMediaUrl(item.image, localMediaId);
      if (!recovered) return null;
      return {
        ...item,
        image: recovered,
        localMediaId,
        posterUrl:
          typeof item.posterUrl === 'string' && item.posterUrl && !item.posterUrl.startsWith('blob:')
            ? item.posterUrl
            : undefined,
      } as StoryItem;
    })
    .filter((item): item is StoryItem => Boolean(item));
}

export function loadStoredStories(): StoryItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.STORIES);
    if (!raw) return INITIAL_STORIES;
    return normalizeStoredStories(JSON.parse(raw));
  } catch {
    return INITIAL_STORIES;
  }
}

export function normalizeStoredChatMessages(parsed: unknown): ChatMessage[] {
  if (!Array.isArray(parsed)) return INITIAL_CHAT_MESSAGES;
  return parsed
    .filter((msg): msg is ChatMessage => Boolean(msg && typeof msg === 'object'))
    .map((msg) => {
      let nextAttachment = msg.attachment;
      if (nextAttachment && typeof nextAttachment === 'object') {
        const recoveredUrl = recoverStoredMediaUrl(
          nextAttachment.url,
          nextAttachment.localMediaId
        );
        nextAttachment = {
          ...nextAttachment,
          url: recoveredUrl ?? undefined,
          posterUrl:
            typeof nextAttachment.posterUrl === 'string' &&
            !nextAttachment.posterUrl.startsWith('blob:')
              ? nextAttachment.posterUrl
              : undefined,
        };
      }
      const updatedText =
        typeof msg.text === 'string'
          ? msg.text.replace(/MySocialApp(?:\s+Pro)?/gi, 'Social India')
          : '';
      return {
        ...msg,
        text: updatedText,
        attachment: nextAttachment,
      };
    });
}

export function loadStoredChatMessages(): ChatMessage[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CHAT);
    if (!raw) return INITIAL_CHAT_MESSAGES;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return INITIAL_CHAT_MESSAGES;

    const alreadyClearedCommunity =
      localStorage.getItem('msa_community_cleared_v1') === '1';
    if (!alreadyClearedCommunity) {
      try {
        localStorage.setItem('msa_community_cleared_v1', '1');
      } catch {
        // Ignore storage errors
      }
    }

    const filtered = parsed.filter((msg) => {
      if (!msg || typeof msg !== 'object') return false;
      if (msg.roomId === 'community') {
        if (!alreadyClearedCommunity) return false;
        if (msg.id === 'm-1' || msg.id === 'm-2') return false;
        if (typeof msg.id === 'string' && msg.id.endsWith('-mk')) return false;
        if (
          typeof msg.text === 'string' &&
          (/interested in your listing/i.test(msg.text) ||
            /लिस्टिंग\s+["“].+["”]\s+में रुचि है/.test(msg.text))
        ) {
          return false;
        }
      }
      return true;
    });

    return normalizeStoredChatMessages(filtered);
  } catch {
    return INITIAL_CHAT_MESSAGES;
  }
}

export function normalizeStoredFriends(parsed: unknown): Friend[] {
  return Array.isArray(parsed) ? (parsed as Friend[]) : INITIAL_FRIENDS;
}

export function loadStoredFriends(): Friend[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.FRIENDS);
    if (!raw) return INITIAL_FRIENDS;
    return normalizeStoredFriends(JSON.parse(raw));
  } catch {
    return INITIAL_FRIENDS;
  }
}

export function normalizeStoredNotifications(parsed: unknown): NotificationItem[] {
  if (!Array.isArray(parsed)) return INITIAL_NOTIFICATIONS;
  if (parsed.length === 0) return [];

  const existingById = new Map<string, NotificationItem>();
  for (const item of parsed) {
    if (item && typeof item.id === 'string') {
      existingById.set(item.id, item as NotificationItem);
    }
  }

  const mergedStarter = INITIAL_NOTIFICATIONS.map((starter) => {
    const existing = existingById.get(starter.id);
    if (existing) {
      return {
        ...starter,
        ...existing,
        type: existing.type ?? starter.type,
        targetId: existing.targetId ?? starter.targetId,
        actorName: existing.actorName ?? starter.actorName,
        reactionEmoji: existing.reactionEmoji ?? starter.reactionEmoji,
      };
    }
    return starter;
  });

  const starterIds = new Set(INITIAL_NOTIFICATIONS.map((n) => n.id));
  const customNotifications = parsed.filter(
    (n): n is NotificationItem =>
      Boolean(n && typeof n.id === 'string' && !starterIds.has(n.id))
  );

  const alreadyHadRichAlerts = parsed.some((n) => n && n.id === 'n-bday-1');
  if (alreadyHadRichAlerts) {
    return [
      ...customNotifications,
      ...mergedStarter.filter((n) => existingById.has(n.id)),
    ];
  }

  return [...customNotifications, ...mergedStarter];
}

export function loadStoredNotifications(): NotificationItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS);
    if (!raw) return INITIAL_NOTIFICATIONS;
    return normalizeStoredNotifications(JSON.parse(raw));
  } catch {
    return INITIAL_NOTIFICATIONS;
  }
}

export function normalizeStoredFriendRequests(
  parsed: unknown
): FriendRequestItem[] {
  if (!Array.isArray(parsed)) return [];
  return parsed.filter(
    (r): r is FriendRequestItem =>
      Boolean(
        r &&
          typeof r === 'object' &&
          typeof (r as FriendRequestItem).id === 'string' &&
          typeof (r as FriendRequestItem).fromUserName === 'string' &&
          typeof (r as FriendRequestItem).toUserName === 'string'
      )
  );
}

export function loadStoredFriendRequests(): FriendRequestItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.FRIEND_REQUESTS);
    if (!raw) return [];
    return normalizeStoredFriendRequests(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function normalizeStoredConnections(
  parsed: unknown
): FriendshipConnection[] {
  if (!Array.isArray(parsed)) return [];
  return parsed.filter(
    (c): c is FriendshipConnection =>
      Boolean(
        c &&
          typeof c === 'object' &&
          typeof (c as FriendshipConnection).id === 'string' &&
          Array.isArray((c as FriendshipConnection).users) &&
          (c as FriendshipConnection).users.length === 2
      )
  );
}

export function loadStoredConnections(): FriendshipConnection[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CONNECTIONS);
    if (!raw) return [];
    return normalizeStoredConnections(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function normalizeStoredKnownAccounts(
  parsed: unknown
): QuickAccountProfile[] {
  if (!Array.isArray(parsed)) return DEFAULT_QUICK_ACCOUNTS;
  const byId = new Map<string, QuickAccountProfile>();
  DEFAULT_QUICK_ACCOUNTS.forEach((acc) => byId.set(acc.id, acc));
  for (const raw of parsed) {
    if (
      raw &&
      typeof raw === 'object' &&
      typeof (raw as QuickAccountProfile).id === 'string' &&
      typeof (raw as QuickAccountProfile).name === 'string'
    ) {
      const acc = raw as QuickAccountProfile;
      byId.set(acc.id, { ...(byId.get(acc.id) ?? acc), ...acc });
    }
  }
  return Array.from(byId.values());
}

export function loadStoredKnownAccounts(): QuickAccountProfile[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.KNOWN_ACCOUNTS);
    if (!raw) return DEFAULT_QUICK_ACCOUNTS;
    return normalizeStoredKnownAccounts(JSON.parse(raw));
  } catch {
    return DEFAULT_QUICK_ACCOUNTS;
  }
}

export function safeSaveStorage(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function persistAppStateSlice(key: string, value: unknown): void {
  safeSaveStorage(key, value);
  void saveAppStateToIndexedDB(key, value);
}

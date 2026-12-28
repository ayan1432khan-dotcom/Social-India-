import { AppLanguage } from '../types';
import type { TranslationDictionary } from './translations';

interface VariantPatch {
  base: 'hi' | 'en';
  common?: Partial<TranslationDictionary['common']>;
  nav?: Partial<TranslationDictionary['nav']>;
  subNav?: {
    publicFeed?: string;
  };
  sidebar?: {
    saved?: string;
    settings?: string;
    suggestedFriends?: string;
    communityGroups?: string;
  };
  composer?: {
    placeholder?: string;
    postBtn?: string;
    camera?: string;
    photo?: string;
    video?: string;
    live?: string;
  };
  reels?: {
    title?: string;
    forYouTab?: string;
    followingTab?: string;
    uploadShortBtn?: string;
    recordShortBtn?: string;
  };
  market?: {
    title?: string;
    sellBtn?: string;
  };
  chat?: {
    title?: string;
    inputPlaceholder?: string;
    sendBtn?: string;
  };
  friends?: {
    title?: string;
    addFriendBtn?: string;
  };
  profile?: {
    settingsTab?: string;
    languageSectionTitle?: string;
    languageSectionSub?: string;
    themeSectionTitle?: string;
    themeColorsTitle?: string;
    locationTitle?: string;
    aboutTitle?: string;
    personalDetailsTitle?: string;
    editProfileBtn?: string;
    saveChangesBtn?: string;
  };
}

function mergeVariant(
  hi: TranslationDictionary,
  en: TranslationDictionary,
  patch: VariantPatch
): TranslationDictionary {
  const base = patch.base === 'hi' ? hi : en;
  return {
    ...base,
    common: {
      ...base.common,
      ...patch.common,
    },
    nav: {
      ...base.nav,
      ...patch.nav,
    },
    subNav: {
      ...base.subNav,
      ...(patch.subNav?.publicFeed ? { publicFeed: patch.subNav.publicFeed } : {}),
    },
    sidebar: {
      ...base.sidebar,
      ...(patch.sidebar ?? {}),
    },
    composer: {
      ...base.composer,
      ...(patch.composer ?? {}),
    },
    reels: {
      ...base.reels,
      ...(patch.reels ?? {}),
    },
    market: {
      ...base.market,
      ...(patch.market ?? {}),
    },
    chat: {
      ...base.chat,
      ...(patch.chat ?? {}),
    },
    friends: {
      ...base.friends,
      ...(patch.friends ?? {}),
    },
    profile: {
      ...base.profile,
      ...(patch.profile?.settingsTab ? { settingsTab: patch.profile.settingsTab } : {}),
      ...(patch.profile?.languageSectionTitle
        ? { languageSectionTitle: patch.profile.languageSectionTitle }
        : {}),
      ...(patch.profile?.languageSectionSub
        ? { languageSectionSub: patch.profile.languageSectionSub }
        : {}),
      ...(patch.profile?.themeSectionTitle
        ? { themeSectionTitle: patch.profile.themeSectionTitle }
        : {}),
      ...(patch.profile?.themeColorsTitle
        ? { themeColorsTitle: patch.profile.themeColorsTitle }
        : {}),
      aboutSection: {
        ...base.profile.aboutSection,
        ...(patch.profile?.aboutTitle ? { title: patch.profile.aboutTitle } : {}),
      },
      locationPicker: {
        ...base.profile.locationPicker,
        ...(patch.profile?.locationTitle
          ? { sectionTitle: patch.profile.locationTitle }
          : {}),
      },
      personalDetails: {
        ...base.profile.personalDetails,
        ...(patch.profile?.personalDetailsTitle
          ? { sectionTitle: patch.profile.personalDetailsTitle }
          : {}),
        ...(patch.profile?.editProfileBtn
          ? { editProfileBtn: patch.profile.editProfileBtn }
          : {}),
        ...(patch.profile?.saveChangesBtn
          ? { saveChangesBtn: patch.profile.saveChangesBtn }
          : {}),
      },
    },
  };
}

const LANGUAGE_VARIANTS: Record<Exclude<AppLanguage, 'hi' | 'en'>, VariantPatch> = {
  ur: {
    base: 'en',
    common: { save: 'محفوظ کریں', cancel: 'منسوخ', close: 'بند کریں', edit: 'ترمیم', send: 'بھیجیں' },
    nav: { home: 'ہوم', reels: 'ویڈیوز', market: 'مارکیٹ', chat: 'چیٹ', profile: 'پروفائل', search: 'تلاش' },
    subNav: { publicFeed: 'عوامی فیڈ' },
    sidebar: { saved: 'محفوظ پوسٹس', settings: 'ترتیبات', suggestedFriends: 'تجویز کردہ دوست', communityGroups: 'کمیونٹی گروپس' },
    composer: { placeholder: 'آپ کے ذہن میں کیا ہے؟', postBtn: 'پوسٹ', camera: 'کیمرہ', photo: 'تصویر', video: 'ویڈیو', live: 'لائیو' },
    reels: { title: 'ویڈیوز اور واچ', forYouTab: 'آپ کے لیے', followingTab: 'فالوونگ' },
    market: { title: 'مارکیٹ پلیس', sellBtn: 'سامان بیچیں' },
    chat: { title: 'چیٹ', inputPlaceholder: 'پیغام لکھیں...', sendBtn: 'بھیجیں' },
    friends: { title: 'فالوونگ', addFriendBtn: 'فالو کریں' },
    profile: {
      settingsTab: 'ترتیبات',
      languageSectionTitle: 'ایپ کی زبان',
      themeSectionTitle: 'تھیم اور ڈسپلے',
      themeColorsTitle: '12 چمکدار تھیم رنگ',
      locationTitle: 'مقام اور لائیو نقشہ',
      aboutTitle: 'تعارف (About)',
      personalDetailsTitle: 'ذاتی تفصیلات',
      editProfileBtn: 'پروفائل ترمیم',
      saveChangesBtn: 'تفصیلات محفوظ کریں',
    },
  },
  bho: {
    base: 'hi',
    common: { save: 'सेव करीं', cancel: 'रद्द करीं', close: 'बंद करीं', edit: 'बदलीं', send: 'भेजीं' },
    nav: { home: 'होम', reels: 'वीडियो', market: 'बाजार', chat: 'चैट', profile: 'प्रोफाइल', search: 'खोजीं' },
    subNav: { publicFeed: 'पब्लिक फ़ीड' },
    sidebar: { saved: 'सेव कइल पोस्ट', settings: 'सेटिंग्स', suggestedFriends: 'संगी-साथी', communityGroups: 'समुदाय समूह' },
    composer: { placeholder: 'राउर मन में का बा?', postBtn: 'पोस्ट करीं', camera: 'कैमरा', photo: 'फोटो', video: 'वीडियो', live: 'लाइव' },
    reels: { title: 'वीडियो अउर वॉच', forYouTab: 'राउर खातिर', followingTab: 'फॉलो कइल' },
    market: { title: 'बाजार', sellBtn: 'सामान बेचीं' },
    chat: { title: 'चैट', inputPlaceholder: 'संदेश लिखीं...', sendBtn: 'भेजीं' },
    friends: { title: 'संगी-साथी', addFriendBtn: 'फ़ॉलो करीं' },
    profile: {
      settingsTab: 'सेटिंग्स',
      languageSectionTitle: 'ऐप के भाषा',
      themeSectionTitle: 'थीम अउर रंग',
      themeColorsTitle: '12 गो चमकदार थीम रंग',
      locationTitle: 'जगह अउर लाइव मैप',
      aboutTitle: 'हमरा बारे में (About)',
      personalDetailsTitle: 'निजी जानकारी',
      editProfileBtn: 'प्रोफाइल बदलीं',
      saveChangesBtn: 'जानकारी सेव करीं',
    },
  },
  mai: {
    base: 'hi',
    common: { save: 'सहेजू', cancel: 'रद्द करू', close: 'बंद करू', edit: 'संपादित करू', send: 'पठाउ' },
    nav: { home: 'होम', reels: 'वीडियो', market: 'बजार', chat: 'गपशप', profile: 'प्रोफाइल', search: 'ताकू' },
    subNav: { publicFeed: 'सार्वजनिक फ़ीड' },
    composer: { placeholder: 'अहाँक मोन मे की अछि?', postBtn: 'पोस्ट करू' },
    reels: { title: 'वीडियो आ वॉच', forYouTab: 'अहाँ लेल', followingTab: 'फॉलो' },
    profile: {
      settingsTab: 'सेटिंग्स',
      languageSectionTitle: 'ऐपक भाषा',
      themeSectionTitle: 'थीम आ डिस्प्ले',
      locationTitle: 'स्थान आ लाइव नक्शा',
      aboutTitle: 'परिचय (About)',
      personalDetailsTitle: 'व्यक्तिगत विवरण',
    },
  },
  mag: {
    base: 'hi',
    common: { save: 'सेव करऽ', cancel: 'रद्द करऽ', close: 'बंद करऽ', edit: 'बदलऽ', send: 'भेजऽ' },
    nav: { home: 'होम', reels: 'वीडियो', market: 'बाजार', chat: 'बतियावऽ', profile: 'प्रोफाइल', search: 'खोजऽ' },
    subNav: { publicFeed: 'पब्लिक फ़ीड' },
    composer: { placeholder: 'तोहर मन में का हइ?', postBtn: 'पोस्ट करऽ' },
    reels: { title: 'वीडियो आ वॉच', forYouTab: 'तोहरा ला', followingTab: 'फॉलो' },
    profile: {
      settingsTab: 'सेटिंग्स',
      languageSectionTitle: 'ऐप के भाषा',
      themeSectionTitle: 'थीम आ रंग',
      locationTitle: 'जगह आ मैप',
      aboutTitle: 'परिचय (About)',
      personalDetailsTitle: 'निजी जानकारी',
    },
  },
  bn: {
    base: 'en',
    common: { save: 'সেভ করুন', cancel: 'বাতিল', close: 'বন্ধ করুন', edit: 'সম্পাদনা', send: 'পাঠান' },
    nav: { home: 'হোম', reels: 'ভিডিও', market: 'মার্কেট', chat: 'চ্যাট', profile: 'প্রোফাইল', search: 'খুঁজুন' },
    subNav: { publicFeed: 'পাবলিক ফিড' },
    sidebar: { saved: 'সংরক্ষিত পোস্ট', settings: 'সেটিংস', suggestedFriends: 'প্রস্তাবিত বন্ধু', communityGroups: 'কমিউনিটি গ্রুপ' },
    composer: { placeholder: 'আপনার মনে কী চলছে?', postBtn: 'পোস্ট', camera: 'ক্যামেরা', photo: 'ছবি', video: 'ভিডিও', live: 'লাইভ' },
    reels: { title: 'ভিডিও ও ওয়াচ', forYouTab: 'আপনার জন্য', followingTab: 'ফলোয়িং' },
    market: { title: 'মার্কেটপ্লেস', sellBtn: 'বিক্রি করুন' },
    chat: { title: 'চ্যাট', inputPlaceholder: 'বার্তা লিখুন...', sendBtn: 'পাঠান' },
    friends: { title: 'বন্ধুরা', addFriendBtn: 'ফলো করুন' },
    profile: {
      settingsTab: 'সেটিংস',
      languageSectionTitle: 'অ্যাপের ভাষা',
      themeSectionTitle: 'থিম ও ডিসপ্লে',
      themeColorsTitle: '১২টি গ্লসি থিম রঙ',
      locationTitle: 'অবস্থান ও লাইভ ম্যাপ',
      aboutTitle: 'পরিচিতি (About)',
      personalDetailsTitle: 'ব্যক্তিগত তথ্য',
      editProfileBtn: 'প্রোফাইল সম্পাদনা',
      saveChangesBtn: 'তথ্য সেভ করুন',
    },
  },
  ta: {
    base: 'en',
    common: { save: 'சேமி', cancel: 'ரத்து', close: 'மூடு', edit: 'திருத்து', send: 'அனுப்பு' },
    nav: { home: 'முகப்பு', reels: 'வீடியோ', market: 'சந்தை', chat: 'அரட்டை', profile: 'சுயவிவரம்', search: 'தேடு' },
    subNav: { publicFeed: 'பொது ஊட்டம்' },
    sidebar: { saved: 'சேமித்தவை', settings: 'அமைப்புகள்', suggestedFriends: 'பரிந்துரை நண்பர்கள்', communityGroups: 'குழுக்கள்' },
    composer: { placeholder: 'உங்கள் மனதில் என்ன உள்ளது?', postBtn: 'பதிவிடு', camera: 'கேமரா', photo: 'புகைப்படம்', video: 'வீடியோ', live: 'நேரலை' },
    reels: { title: 'வீடியோக்கள் & வாட்ச்', forYouTab: 'உங்களுக்காக', followingTab: 'பின்தொடர்பவை' },
    market: { title: 'சந்தை', sellBtn: 'விற்கவும்' },
    chat: { title: 'அரட்டை', inputPlaceholder: 'செய்தி எழுதுங்கள்...', sendBtn: 'அனுப்பு' },
    friends: { title: 'நண்பர்கள்', addFriendBtn: 'பின்தொடர்' },
    profile: {
      settingsTab: 'அமைப்புகள்',
      languageSectionTitle: 'செயலி மொழி',
      themeSectionTitle: 'தீம் & காட்சி',
      themeColorsTitle: '12 பளபளப்பான தீம் நிறங்கள்',
      locationTitle: 'இடம் & நேரடி வரைபடம்',
      aboutTitle: 'என்னைப் பற்றி (About)',
      personalDetailsTitle: 'தனிப்பட்ட விவரங்கள்',
      editProfileBtn: 'சுயவிவரம் திருத்து',
      saveChangesBtn: 'விவரங்களை சேமி',
    },
  },
  te: {
    base: 'en',
    common: { save: 'సేవ్', cancel: 'రద్దు', close: 'మూసివేయి', edit: 'సవరించు', send: 'పంపు' },
    nav: { home: 'హోమ్', reels: 'వీడియోలు', market: 'మార్కెట్', chat: 'చాట్', profile: 'ప్రొఫైల్', search: 'వెతుకు' },
    subNav: { publicFeed: 'పబ్లిక్ ఫీడ్' },
    sidebar: { saved: 'సేవ్ చేసినవి', settings: 'సెట్టింగ్స్', suggestedFriends: 'సూచించిన స్నేహితులు', communityGroups: 'కమ్యూనిటీ గ్రూపులు' },
    composer: { placeholder: 'మీ మనసులో ఏముంది?', postBtn: 'పోస్ట్', camera: 'కెమెరా', photo: 'ఫోటో', video: 'వీడియో', live: 'లైవ్' },
    reels: { title: 'వీడియోలు & వాచ్', forYouTab: 'మీ కోసం', followingTab: 'ఫాలోయింగ్' },
    market: { title: 'మార్కెట్‌ప్లేస్', sellBtn: 'అమ్మండి' },
    chat: { title: 'చాట్', inputPlaceholder: 'సందేశం రాయండి...', sendBtn: 'పంపు' },
    friends: { title: 'స్నేహితులు', addFriendBtn: 'ఫాలో' },
    profile: {
      settingsTab: 'సెట్టింగ్స్',
      languageSectionTitle: 'యాప్ భాష',
      themeSectionTitle: 'థీమ్ & డిస్‌ప్లే',
      themeColorsTitle: '12 గ్లోసీ థీమ్ రంగులు',
      locationTitle: 'స్థానం & లైవ్ మ్యాప్',
      aboutTitle: 'నా గురించి (About)',
      personalDetailsTitle: 'వ్యక్తిగత వివరాలు',
      editProfileBtn: 'ప్రొఫైల్ సవరించు',
      saveChangesBtn: 'వివరాలు సేవ్ చేయి',
    },
  },
  mr: {
    base: 'en',
    common: { save: 'जतन करा', cancel: 'रद्द करा', close: 'बंद करा', edit: 'संपादित करा', send: 'पाठवा' },
    nav: { home: 'होम', reels: 'व्हिडिओ', market: 'मार्केट', chat: 'चॅट', profile: 'प्रोफाइल', search: 'शोधा' },
    subNav: { publicFeed: 'पब्लिक फीड' },
    sidebar: { saved: 'जतन केलेल्या पोस्ट', settings: 'सेटिंग्ज', suggestedFriends: 'सुचवलेले मित्र', communityGroups: 'कम्युनिटी ग्रुप्स' },
    composer: { placeholder: 'तुमच्या मनात काय आहे?', postBtn: 'पोस्ट करा', camera: 'कॅमेरा', photo: 'फोटो', video: 'व्हिडिओ', live: 'लाइव्ह' },
    reels: { title: 'व्हिडिओ आणि वॉच', forYouTab: 'तुमच्यासाठी', followingTab: 'फॉलोइंग' },
    market: { title: 'मार्केटप्लेस', sellBtn: 'वस्तू विका' },
    chat: { title: 'चॅट', inputPlaceholder: 'संदेश लिहा...', sendBtn: 'पाठवा' },
    friends: { title: 'मित्र', addFriendBtn: 'फॉलो करा' },
    profile: {
      settingsTab: 'सेटिंग्ज',
      languageSectionTitle: 'अ‍ॅपची भाषा',
      themeSectionTitle: 'थीम आणि डिस्प्ले',
      themeColorsTitle: '12 ग्लॉसी थीम रंग',
      locationTitle: 'ठिकाण आणि लाइव्ह मॅप',
      aboutTitle: 'माहिती (About)',
      personalDetailsTitle: 'वैयक्तिक माहिती',
      editProfileBtn: 'प्रोफाइल बदला',
      saveChangesBtn: 'माहिती जतन करा',
    },
  },
  gu: {
    base: 'en',
    common: { save: 'સાચવો', cancel: 'રદ કરો', close: 'બંધ કરો', edit: 'ફેરફાર', send: 'મોકલો' },
    nav: { home: 'હોમ', reels: 'વીડિયો', market: 'માર્કેટ', chat: 'ચેટ', profile: 'પ્રોફાઇલ', search: 'શોધો' },
    subNav: { publicFeed: 'પબ્લિક ફીડ' },
    sidebar: { saved: 'સાચવેલી પોસ્ટ', settings: 'સેટિંગ્સ', suggestedFriends: 'સૂચવેલા મિત્રો', communityGroups: 'કોમ્યુનિટી ગ્રુપ્સ' },
    composer: { placeholder: 'તમારા મનમાં શું છે?', postBtn: 'પોસ્ટ', camera: 'કેમેરા', photo: 'ફોટો', video: 'વીડિયો', live: 'લાઇવ' },
    reels: { title: 'વીડિયો અને વોચ', forYouTab: 'તમારા માટે', followingTab: 'ફોલોઇંગ' },
    market: { title: 'માર્કેટપ્લેસ', sellBtn: 'વસ્તુ વેચો' },
    chat: { title: 'ચેટ', inputPlaceholder: 'સંદેશ લખો...', sendBtn: 'મોકલો' },
    friends: { title: 'મિત્રો', addFriendBtn: 'ફોલો કરો' },
    profile: {
      settingsTab: 'સેટિંગ્સ',
      languageSectionTitle: 'એપની ભાષા',
      themeSectionTitle: 'થીમ અને ડિસ્પ્લે',
      themeColorsTitle: '12 ગ્લોસી થીમ રંગો',
      locationTitle: 'સ્થળ અને લાઇવ મેપ',
      aboutTitle: 'મારા વિશે (About)',
      personalDetailsTitle: 'વ્યક્તિગત વિગતો',
      editProfileBtn: 'પ્રોફાઇલ બદલો',
      saveChangesBtn: 'વિગતો સાચવો',
    },
  },
  pa: {
    base: 'en',
    common: { save: 'ਸੰਭਾਲੋ', cancel: 'ਰੱਦ ਕਰੋ', close: 'ਬੰਦ ਕਰੋ', edit: 'ਸੋਧੋ', send: 'ਭੇਜੋ' },
    nav: { home: 'ਹੋਮ', reels: 'ਵੀਡੀਓ', market: 'ਮਾਰਕੀਟ', chat: 'ਚੈਟ', profile: 'ਪ੍ਰੋਫਾਈਲ', search: 'ਖੋਜੋ' },
    subNav: { publicFeed: 'ਪਬਲਿਕ ਫੀਡ' },
    sidebar: { saved: 'ਸੰਭਾਲੀਆਂ ਪੋਸਟਾਂ', settings: 'ਸੈਟਿੰਗਾਂ', suggestedFriends: 'ਸੁਝਾਏ ਦੋਸਤ', communityGroups: 'ਕਮਿਊਨਿਟੀ ਗਰੁੱਪ' },
    composer: { placeholder: 'ਤੁਹਾਡੇ ਮਨ ਵਿੱਚ ਕੀ ਹੈ?', postBtn: 'ਪੋਸਟ', camera: 'ਕੈਮਰਾ', photo: 'ਫੋਟੋ', video: 'ਵੀਡੀਓ', live: 'ਲਾਈਵ' },
    reels: { title: 'ਵੀਡੀਓ ਅਤੇ ਵਾਚ', forYouTab: 'ਤੁਹਾਡੇ ਲਈ', followingTab: 'ਫਾਲੋਇੰਗ' },
    market: { title: 'ਮਾਰਕੀਟਪਲੇਸ', sellBtn: 'ਸਮਾਨ ਵੇਚੋ' },
    chat: { title: 'ਚੈਟ', inputPlaceholder: 'ਸੁਨੇਹਾ ਲਿਖੋ...', sendBtn: 'ਭੇਜੋ' },
    friends: { title: 'ਦੋਸਤ', addFriendBtn: 'ਫਾਲੋ ਕਰੋ' },
    profile: {
      settingsTab: 'ਸੈਟਿੰਗਾਂ',
      languageSectionTitle: 'ਐਪ ਦੀ ਭਾਸ਼ਾ',
      themeSectionTitle: 'ਥੀਮ ਅਤੇ ਡਿਸਪਲੇ',
      themeColorsTitle: '12 ਗਲੌਸੀ ਥੀਮ ਰੰਗ',
      locationTitle: 'ਟਿਕਾਣਾ ਅਤੇ ਲਾਈਵ ਮੈਪ',
      aboutTitle: 'ਮੇਰੇ ਬਾਰੇ (About)',
      personalDetailsTitle: 'ਨਿੱਜੀ ਜਾਣਕਾਰੀ',
      editProfileBtn: 'ਪ੍ਰੋਫਾਈਲ ਸੋਧੋ',
      saveChangesBtn: 'ਜਾਣਕਾਰੀ ਸੰਭਾਲੋ',
    },
  },
  kn: {
    base: 'en',
    common: { save: 'ಉಳಿಸಿ', cancel: 'ರದ್ದು', close: 'ಮುಚ್ಚಿ', edit: 'ತಿದ್ದು', send: 'ಕಳುಹಿಸಿ' },
    nav: { home: 'ಮುಖಪುಟ', reels: 'ವೀಡಿಯೊಗಳು', market: 'ಮಾರುಕಟ್ಟೆ', chat: 'ಚಾಟ್', profile: 'ಪ್ರೊಫೈಲ್', search: 'ಹುಡುಕಿ' },
    subNav: { publicFeed: 'ಸಾರ್ವಜನಿಕ ಫೀಡ್' },
    composer: { placeholder: 'ನಿಮ್ಮ ಮನಸ್ಸಿನಲ್ಲಿ ಏನಿದೆ?', postBtn: 'ಪೋಸ್ಟ್' },
    reels: { title: 'ವೀಡಿಯೊಗಳು ಮತ್ತು ವಾಚ್', forYouTab: 'ನಿಮಗಾಗಿ', followingTab: 'ಫಾಲೋಯಿಂಗ್' },
    profile: {
      settingsTab: 'ಸೆಟ್ಟಿಂಗ್ಸ್',
      languageSectionTitle: 'ಆ್ಯಪ್ ಭಾಷೆ',
      themeSectionTitle: 'ಥೀಮ್ ಮತ್ತು ಡಿಸ್‌ಪ್ಲೇ',
      themeColorsTitle: '12 ಗ್ಲಾಸಿ ಥೀಮ್ ಬಣ್ಣಗಳು',
      locationTitle: 'ಸ್ಥಳ ಮತ್ತು ನಕ್ಷೆ',
      aboutTitle: 'ನನ್ನ ಬಗ್ಗೆ (About)',
      personalDetailsTitle: 'ವೈಯಕ್ತಿಕ ವಿವರಗಳು',
    },
  },
  ml: {
    base: 'en',
    common: { save: 'സേവ് ചെയ്യുക', cancel: 'റദ്ദാക്കുക', close: 'അടയ്ക്കുക', edit: 'തിരുത്തുക', send: 'അയയ്ക്കുക' },
    nav: { home: 'ഹോം', reels: 'വീഡിയോകൾ', market: 'മാർക്കറ്റ്', chat: 'ചാറ്റ്', profile: 'പ്രൊഫൈൽ', search: 'തിരയുക' },
    subNav: { publicFeed: 'പബ്ലിക് ഫീഡ്' },
    composer: { placeholder: 'നിങ്ങളുടെ മനസ്സിൽ എന്താണ്?', postBtn: 'പോസ്റ്റ്' },
    reels: { title: 'വീഡിയോകളും വാച്ചും', forYouTab: 'നിങ്ങൾക്കായി', followingTab: 'ഫോളോയിംഗ്' },
    profile: {
      settingsTab: 'സെറ്റിംഗ്സ്',
      languageSectionTitle: 'ആപ്പ് ഭാഷ',
      themeSectionTitle: 'തീമും ഡിസ്പ്ലേയും',
      themeColorsTitle: '12 ഗ്ലോസി തീം നിറങ്ങൾ',
      locationTitle: 'സ്ഥലവും ലൈവ് മാപ്പും',
      aboutTitle: 'എന്നെക്കുറിച്ച് (About)',
      personalDetailsTitle: 'വ്യക്തിഗത വിവരങ്ങൾ',
    },
  },
  or: {
    base: 'en',
    common: { save: 'ସେଭ୍ କରନ୍ତୁ', cancel: 'ବାତିଲ୍', close: 'ବନ୍ଦ କରନ୍ତୁ', edit: 'ସମ୍ପାଦନା', send: 'ପଠାନ୍ତୁ' },
    nav: { home: 'ହୋମ୍', reels: 'ଭିଡିଓ', market: 'ମାର୍କେଟ୍', chat: 'ଚାଟ୍', profile: 'ପ୍ରୋଫାଇଲ୍', search: 'ଖୋଜନ୍ତୁ' },
    subNav: { publicFeed: 'ପବ୍ଲିକ୍ ଫିଡ୍' },
    composer: { placeholder: 'ଆପଣଙ୍କ ମନରେ କଣ ଅଛି?', postBtn: 'ପୋଷ୍ଟ' },
    reels: { title: 'ଭିଡିଓ ଏବଂ ୱାଚ୍', forYouTab: 'ଆପଣଙ୍କ ପାଇଁ', followingTab: 'ଫଲୋଇଂ' },
    profile: {
      settingsTab: 'ସେଟିଂସ୍',
      languageSectionTitle: 'ଆପ୍ ଭାଷା',
      themeSectionTitle: 'ଥିମ୍ ଏବଂ ଡିସପ୍ଲେ',
      locationTitle: 'ସ୍ଥାନ ଏବଂ ଲାଇଭ୍ ମ୍ୟାପ୍',
      aboutTitle: 'ମୋ ବିଷୟରେ (About)',
      personalDetailsTitle: 'ବ୍ୟକ୍ତିଗତ ତଥ୍ୟ',
    },
  },
  as: {
    base: 'en',
    common: { save: 'সংৰক্ষণ কৰক', cancel: 'বাতিল', close: 'বন্ধ কৰক', edit: 'সম্পাদনা', send: 'পঠিয়াওক' },
    nav: { home: 'হোম', reels: 'ভিডিঅ’', market: 'বজাৰ', chat: 'চাট', profile: 'প্ৰ’ফাইল', search: 'বিচাৰক' },
    subNav: { publicFeed: 'ৰাজহুৱা ফীড' },
    composer: { placeholder: 'আপোনাৰ মনত কি চলি আছে?', postBtn: 'পোষ্ট' },
    reels: { title: 'ভিডিঅ’ আৰু ৱাচ', forYouTab: 'আপোনাৰ বাবে', followingTab: 'ফলোয়িং' },
    profile: {
      settingsTab: 'ছেটিংছ',
      languageSectionTitle: 'এপৰ ভাষা',
      themeSectionTitle: 'থিম আৰু ডিছপ্লে',
      locationTitle: 'স্থান আৰু লাইভ মেপ',
      aboutTitle: 'মোৰ বিষয়ে (About)',
      personalDetailsTitle: 'ব্যক্তিগত তথ্য',
    },
  },
  sa: {
    base: 'hi',
    common: { save: 'रक्षतु', cancel: 'निरस्यतु', close: 'पिदधातु', edit: 'संपादयतु', send: 'प्रेषयतु' },
    nav: { home: 'गृहम्', reels: 'चलच्चित्राणि', market: 'विपणिः', chat: 'संवादः', profile: 'परिचयः', search: 'अन्विष्यतु' },
    subNav: { publicFeed: 'सार्वजनिकम्' },
    composer: { placeholder: 'भवतः मनसि किम् अस्ति?', postBtn: 'प्रकाशयतु' },
    reels: { title: 'चलच्चित्राणि', forYouTab: 'भवदर्थम्', followingTab: 'अनुगताः' },
    profile: {
      settingsTab: 'विन्यासाः',
      languageSectionTitle: 'भाषा',
      themeSectionTitle: 'वर्णविन्यासः',
      locationTitle: 'स्थानं मानचित्रं च',
      aboutTitle: 'परिचयः (About)',
      personalDetailsTitle: 'व्यक्तिगतविवरणम्',
    },
  },
  ar: {
    base: 'en',
    common: { save: 'حفظ', cancel: 'إلغاء', close: 'إغلاق', edit: 'تعديل', send: 'إرسال' },
    nav: { home: 'الرئيسية', reels: 'فيديو', market: 'المتجر', chat: 'الدردشة', profile: 'الملف الشخصي', search: 'بحث' },
    subNav: { publicFeed: 'المنشورات العامة' },
    sidebar: { saved: 'المحفوظات', settings: 'الإعدادات', suggestedFriends: 'أصدقاء مقترحون', communityGroups: 'المجموعات' },
    composer: { placeholder: 'بم تفكر؟', postBtn: 'نشر', camera: 'كاميرا', photo: 'صورة', video: 'فيديو', live: 'مباشر' },
    reels: { title: 'الفيديو والمشاهدة', forYouTab: 'لك', followingTab: 'المتابَعون' },
    market: { title: 'السوق', sellBtn: 'بيع منتج' },
    chat: { title: 'الدردشة', inputPlaceholder: 'اكتب رسالة...', sendBtn: 'إرسال' },
    friends: { title: 'المتابَعون', addFriendBtn: 'متابعة' },
    profile: {
      settingsTab: 'الإعدادات',
      languageSectionTitle: 'لغة التطبيق',
      themeSectionTitle: 'المظهر والألوان',
      themeColorsTitle: '12 لوناً لامعاً للمظهر',
      locationTitle: 'الموقع والخريطة التفاعلية',
      aboutTitle: 'نبذة عني (About)',
      personalDetailsTitle: 'المعلومات الشخصية',
      editProfileBtn: 'تعديل الملف',
      saveChangesBtn: 'حفظ التغييرات',
    },
  },
  es: {
    base: 'en',
    common: { save: 'Guardar', cancel: 'Cancelar', close: 'Cerrar', edit: 'Editar', send: 'Enviar' },
    nav: { home: 'Inicio', reels: 'Videos', market: 'Tienda', chat: 'Mensajes', profile: 'Perfil', search: 'Buscar' },
    subNav: { publicFeed: 'Feed Público' },
    sidebar: { saved: 'Guardados', settings: 'Configuración', suggestedFriends: 'Amigos Sugeridos', communityGroups: 'Grupos' },
    composer: { placeholder: '¿Qué estás pensando?', postBtn: 'Publicar', camera: 'Cámara', photo: 'Foto', video: 'Video', live: 'En vivo' },
    reels: { title: 'Videos y Watch', forYouTab: 'Para ti', followingTab: 'Siguiendo' },
    market: { title: 'Mercado', sellBtn: 'Vender' },
    chat: { title: 'Mensajes', inputPlaceholder: 'Escribe un mensaje...', sendBtn: 'Enviar' },
    friends: { title: 'Siguiendo', addFriendBtn: 'Seguir' },
    profile: {
      settingsTab: 'Ajustes',
      languageSectionTitle: 'Idioma de la App',
      themeSectionTitle: 'Tema y Pantalla',
      themeColorsTitle: '12 Colores Brillantes',
      locationTitle: 'Ubicación y Mapa Interactivo',
      aboutTitle: 'Acerca de mí (About)',
      personalDetailsTitle: 'Datos Personales',
      editProfileBtn: 'Editar Perfil',
      saveChangesBtn: 'Guardar Cambios',
    },
  },
  fr: {
    base: 'en',
    common: { save: 'Enregistrer', cancel: 'Annuler', close: 'Fermer', edit: 'Modifier', send: 'Envoyer' },
    nav: { home: 'Accueil', reels: 'Vidéos', market: 'Boutique', chat: 'Messages', profile: 'Profil', search: 'Rechercher' },
    subNav: { publicFeed: 'Fil Public' },
    sidebar: { saved: 'Enregistrés', settings: 'Paramètres', suggestedFriends: 'Amis Suggérés', communityGroups: 'Groupes' },
    composer: { placeholder: 'Que souhaitez-vous partager ?', postBtn: 'Publier', camera: 'Caméra', photo: 'Photo', video: 'Vidéo', live: 'Direct' },
    reels: { title: 'Vidéos & Watch', forYouTab: 'Pour vous', followingTab: 'Abonnements' },
    market: { title: 'Marketplace', sellBtn: 'Vendre' },
    chat: { title: 'Messages', inputPlaceholder: 'Écrire un message...', sendBtn: 'Envoyer' },
    friends: { title: 'Abonnements', addFriendBtn: 'Suivre' },
    profile: {
      settingsTab: 'Paramètres',
      languageSectionTitle: "Langue de l'app",
      themeSectionTitle: 'Thème & Affichage',
      themeColorsTitle: '12 Couleurs Glossy',
      locationTitle: 'Localisation & Carte Interactive',
      aboutTitle: 'À propos (About)',
      personalDetailsTitle: 'Informations Personnelles',
      editProfileBtn: 'Modifier le profil',
      saveChangesBtn: 'Enregistrer',
    },
  },
  de: {
    base: 'en',
    common: { save: 'Speichern', cancel: 'Abbrechen', close: 'Schließen', edit: 'Bearbeiten', send: 'Senden' },
    nav: { home: 'Startseite', reels: 'Videos', market: 'Markt', chat: 'Nachrichten', profile: 'Profil', search: 'Suchen' },
    subNav: { publicFeed: 'Öffentlicher Feed' },
    sidebar: { saved: 'Gespeichert', settings: 'Einstellungen', suggestedFriends: 'Freundesvorschläge', communityGroups: 'Gruppen' },
    composer: { placeholder: 'Was möchtest du teilen?', postBtn: 'Posten', camera: 'Kamera', photo: 'Foto', video: 'Video', live: 'Live' },
    reels: { title: 'Videos & Watch', forYouTab: 'Für dich', followingTab: 'Folge ich' },
    market: { title: 'Marktplatz', sellBtn: 'Verkaufen' },
    chat: { title: 'Nachrichten', inputPlaceholder: 'Nachricht schreiben...', sendBtn: 'Senden' },
    friends: { title: 'Folge ich', addFriendBtn: 'Folgen' },
    profile: {
      settingsTab: 'Einstellungen',
      languageSectionTitle: 'App-Sprache',
      themeSectionTitle: 'Design & Anzeige',
      themeColorsTitle: '12 Glänzende Themenfarben',
      locationTitle: 'Standort & Interaktive Karte',
      aboutTitle: 'Über mich (About)',
      personalDetailsTitle: 'Persönliche Daten',
      editProfileBtn: 'Profil bearbeiten',
      saveChangesBtn: 'Speichern',
    },
  },
  ja: {
    base: 'en',
    common: { save: '保存', cancel: 'キャンセル', close: '閉じる', edit: '編集', send: '送信' },
    nav: { home: 'ホーム', reels: '動画', market: 'マーケット', chat: 'チャット', profile: 'プロフィール', search: '検索' },
    subNav: { publicFeed: 'パブリックフィード' },
    sidebar: { saved: '保存済み', settings: '設定', suggestedFriends: 'おすすめの友達', communityGroups: 'グループ' },
    composer: { placeholder: 'いまどうしてる？', postBtn: '投稿', camera: 'カメラ', photo: '写真', video: '動画', live: 'ライブ' },
    reels: { title: '動画 & ウォッチ', forYouTab: 'おすすめ', followingTab: 'フォロー中' },
    market: { title: 'マーケット', sellBtn: '出品する' },
    chat: { title: 'チャット', inputPlaceholder: 'メッセージを入力...', sendBtn: '送信' },
    friends: { title: 'フォロー中', addFriendBtn: 'フォロー' },
    profile: {
      settingsTab: '設定',
      languageSectionTitle: 'アプリの言語',
      themeSectionTitle: 'テーマと表示',
      themeColorsTitle: '12種類のグロッシーテーマカラー',
      locationTitle: '位置情報とインタラクティブマップ',
      aboutTitle: '自己紹介 (About)',
      personalDetailsTitle: '個人情報',
      editProfileBtn: 'プロフィール編集',
      saveChangesBtn: '保存する',
    },
  },
};

export function buildAllLanguageTranslations(
  hi: TranslationDictionary,
  en: TranslationDictionary
): Record<AppLanguage, TranslationDictionary> {
  const result = {
    hi,
    en,
  } as Record<AppLanguage, TranslationDictionary>;

  (Object.keys(LANGUAGE_VARIANTS) as Exclude<AppLanguage, 'hi' | 'en'>[]).forEach(
    (code) => {
      result[code] = mergeVariant(hi, en, LANGUAGE_VARIANTS[code]);
    }
  );

  return result;
}

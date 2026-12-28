import { AppLanguage } from '../types';

export interface HelpAssistantReply {
  text: string;
  detectedStyle: 'hi' | 'hinglish' | 'en';
  matchedTopic: string;
  suggestAdminEscalation?: boolean;
}

export interface HelpQuickTopic {
  id: string;
  label: string;
  prompt: string;
}

export const HELP_QUICK_TOPICS: HelpQuickTopic[] = [
  {
    id: 'post_edit',
    label: 'How to Post/Edit?',
    prompt: 'How to create a post, story, or use the Pro Editor?',
  },
  {
    id: 'calls',
    label: 'Audio/Video Call Issue',
    prompt: 'Audio or video call is not connecting or disconnecting',
  },
  {
    id: 'privacy',
    label: 'Privacy & Account',
    prompt: 'How to lock profile, change privacy, or manage account settings?',
  },
  {
    id: 'market',
    label: 'Marketplace Help',
    prompt: 'How to sell products, filter by city, or message a seller on Marketplace?',
  },
  {
    id: 'bug',
    label: 'Report a Bug',
    prompt: 'I found a bug or issue and need help from Admin',
  },
];

function detectReplyStyle(
  query: string,
  appLanguage: AppLanguage
): 'hi' | 'hinglish' | 'en' {
  if (/[\u0900-\u097F]/.test(query)) return 'hi';

  const lower = query.toLowerCase();
  const hinglishKeywords = [
    'kaise',
    'kya',
    'nahi',
    'nhi',
    'kyu',
    'kyon',
    'madad',
    'batao',
    'btao',
    'karna',
    'kare',
    'karo',
    'kaha',
    'kahan',
    'mera',
    'meri',
    'chal',
    'raha',
    'rahi',
    'dikkat',
    'samasya',
    'bheje',
    'lagaye',
    'chalu',
    'band',
    'paisa',
    'bechna',
    'kharidna',
    'bhai',
    'yaar',
    'please bata',
  ];
  if (hinglishKeywords.some((kw) => lower.includes(kw))) {
    return 'hinglish';
  }

  if (appLanguage === 'hi' && query.trim().length < 4) {
    return 'hi';
  }
  return appLanguage === 'hi' ? 'hi' : 'en';
}

export function generateHelpAssistantReply(
  query: string,
  appLanguage: AppLanguage
): HelpAssistantReply {
  const style = detectReplyStyle(query, appLanguage);
  const q = query.toLowerCase();

  // 1. Bug report or direct human/admin escalation
  if (
    q.includes('bug') ||
    q.includes('crash') ||
    q.includes('error') ||
    q.includes('glitch') ||
    q.includes('admin') ||
    q.includes('human') ||
    q.includes('complaint') ||
    q.includes('report') ||
    q.includes('नहीं चल') ||
    q.includes('खराब') ||
    q.includes('शिकायत') ||
    q.includes('दिक्कत') ||
    q.includes('dikkat')
  ) {
    if (style === 'hi') {
      return {
        matchedTopic: 'Bug / Admin Support',
        detectedStyle: style,
        suggestAdminEscalation: true,
        text:
          'यदि ऐप में कोई बग या समस्या आ रही है, तो आप सीधे हमारे एडमिन (Faiyazul Ali) को संदेश भेज सकते हैं:\n\n' +
          '1. नीचे **"📩 Message Admin Directly"** बटन दबाएँ।\n' +
          '2. समस्या का पूरा विवरण लिखें (जैसे किस स्क्रीन पर और क्या एरर आया)।\n' +
          '3. चाहें तो स्क्रीनशॉट भी जोड़ें और **Send to Admin** दबाएँ।\n\n' +
          'एडमिन का जवाब आपको इसी Help Chat के **"My Tickets"** सेक्शन में मिल जाएगा।',
      };
    }
    if (style === 'hinglish') {
      return {
        matchedTopic: 'Bug / Admin Support',
        detectedStyle: style,
        suggestAdminEscalation: true,
        text:
          'Agar aapko app mein koi bug ya technical dikkat aa rahi hai, to aap seedhe Admin (Faiyazul Ali) ko message bhej sakte hain:\n\n' +
          '1. Neeche **"📩 Message Admin Directly"** button par tap karein.\n' +
          '2. Apni problem detail mein likhein aur chahein to **screenshot** bhi attach karein.\n' +
          '3. **Send to Admin** dabate hi aapka ticket save ho jayega aur Admin ka reply aapko yahin dikhega!',
      };
    }
    return {
      matchedTopic: 'Bug / Admin Support',
      detectedStyle: style,
      suggestAdminEscalation: true,
      text:
        'Sorry you ran into an issue! You can send a direct report to the Social India Admin (Faiyazul Ali):\n\n' +
        '1. Tap **"📩 Message Admin Directly"** below.\n' +
        '2. Describe what happened and optionally attach a screenshot.\n' +
        '3. Tap **Send to Admin** — your ticket goes straight to the Admin Inbox, and replies appear right here in Help Chat.',
    };
  }

  // 2. Audio / Video Call Issues
  if (
    q.includes('call') ||
    q.includes('audio') ||
    q.includes('video') ||
    q.includes('mic') ||
    q.includes('camera') ||
    q.includes('disconnect') ||
    q.includes('reconnect') ||
    q.includes('कॉल') ||
    q.includes('आवाज़') ||
    q.includes('वीडियो')
  ) {
    if (style === 'hi') {
      return {
        matchedTopic: 'Audio/Video Call Issue',
        detectedStyle: style,
        text:
          'ऑडियो/वीडियो कॉल के लिए ये आसान कदम अपनाएँ:\n\n' +
          '1. ब्राउज़र/फोन सेटिंग में Social India को **Microphone** और **Camera** की अनुमति (Allow) दें।\n' +
          '2. नेटवर्क कमजोर होने पर ऐप अपने-आप **3 बार Auto-Reconnect** करता है।\n' +
          '3. यदि कॉल फिर भी न जुड़े, तो स्क्रीन पर दिखने वाले **"📞 Call via Phone"** या **"💬 Retry Call"** कार्ड से तुरंत फोन कॉल कर सकते हैं।',
      };
    }
    if (style === 'hinglish') {
      return {
        matchedTopic: 'Audio/Video Call Issue',
        detectedStyle: style,
        text:
          'Audio/Video Call thik karne ke liye yeh steps follow karein:\n\n' +
          '1. Browser ya phone settings mein **Mic aur Camera permission** Allow karein.\n' +
          '2. Network slow hone par Social India khud **3 baar Auto-Reconnect** try karta hai.\n' +
          '3. Agar fir bhi internet issue aaye, to screen par **"📞 Call via Phone"** ya **"💬 Retry Call"** option turant aa jayega!',
      };
    }
    return {
      matchedTopic: 'Audio/Video Call Issue',
      detectedStyle: style,
      text:
        'Here is how Social India keeps your Audio & Video calls reliable:\n\n' +
        '1. Make sure **Microphone & Camera** permissions are allowed in your browser/device.\n' +
        '2. Calls use multiple public STUN servers and **auto-reconnect up to 3 times** if your network fluctuates.\n' +
        '3. If the connection still fails, an instant **"📞 Call via Phone"** and **"💬 Retry Call"** fallback card appears so you are never stuck.',
    };
  }

  // 3. Posts, Stories, Reels & Pro Editor
  if (
    q.includes('post') ||
    q.includes('edit') ||
    q.includes('story') ||
    q.includes('stories') ||
    q.includes('reel') ||
    q.includes('photo') ||
    q.includes('filter') ||
    q.includes('music') ||
    q.includes('crop') ||
    q.includes('पोस्ट') ||
    q.includes('स्टोरी') ||
    q.includes('एडिटर')
  ) {
    if (style === 'hi') {
      return {
        matchedTopic: 'Posts, Stories & Pro Editor',
        detectedStyle: style,
        text:
          'पोस्ट, स्टोरी और प्रो एडिटर का उपयोग करने के तरीके:\n\n' +
          '1. **पोस्ट बनाएँ:** Home पर **"What’s on your mind?"** या **Photo/Video** चुनें। आप मूड, टैग फ्रेंड्स, लोकेशन और रंगीन बैकग्राउंड जोड़ सकते हैं।\n' +
          '2. **Pro Media Editor:** फोटो/वीडियो चुनने के बाद **Edit** बटन दबाएँ—यहाँ Crop, Filters, Text, Stickers, Video Trim और Music जोड़ सकते हैं।\n' +
          '3. **Edit / Pin / Delete:** किसी भी अपनी पोस्ट के ऊपर दाईं ओर **3-Dot (⋮)** मेन्यू से पोस्ट एडिट, पिन या डिलीट करें।\n' +
          '4. **Stories:** Home के सबसे ऊपर **Add Story (+)** कार्ड से 24 घंटे की स्टोरी लगाएँ।',
      };
    }
    if (style === 'hinglish') {
      return {
        matchedTopic: 'Posts, Stories & Pro Editor',
        detectedStyle: style,
        text:
          'Post, Story aur Pro Editor use karna bahut aasaan hai:\n\n' +
          '1. **Post kaise banayein:** Home tab par **"What’s on your mind?"** box mein likhein ya Photo/Video select karein.\n' +
          '2. **Pro Editor:** Media select karne ke baad **Edit** par click karke Crop, Filters, Text, Stickers, Video Trim aur Background Music laga sakte hain.\n' +
          '3. **Post Edit / Pin / Delete:** Apni post ke top-right **3-Dot (⋮)** menu se aap post edit, pin ya delete kar sakte hain.\n' +
          '4. **Stories:** Home par sabse upar **Add Story (+)** par tap karke 24-hour story share karein.',
      };
    }
    return {
      matchedTopic: 'Posts, Stories & Pro Editor',
      detectedStyle: style,
      text:
        'Using Posts, Stories & the Pro Media Editor:\n\n' +
        '1. **Create a Post:** Tap **"What’s on your mind?"** or **Photo/Video** on Home. You can add moods, friend tags, locations, polls, or gradient backgrounds.\n' +
        '2. **Pro Editor:** After selecting a photo or video, tap **Edit** to crop, apply filters, draw, add text/stickers, trim video, or mix music.\n' +
        '3. **Edit / Pin / Save:** Tap the **3-dot (⋮)** menu on your post to edit text, pin to top, save, or delete.\n' +
        '4. **Stories:** Tap **Add Story (+)** at the top of the Home feed to publish a 24-hour photo or video story.',
    };
  }

  // 4. Privacy & Account Settings
  if (
    q.includes('privacy') ||
    q.includes('lock') ||
    q.includes('account') ||
    q.includes('password') ||
    q.includes('2fa') ||
    q.includes('dark') ||
    q.includes('theme') ||
    q.includes('language') ||
    q.includes('प्राइवेसी') ||
    q.includes('लॉक') ||
    q.includes('अकाउंट') ||
    q.includes('भाषा')
  ) {
    if (style === 'hi') {
      return {
        matchedTopic: 'Privacy & Account',
        detectedStyle: style,
        text:
          'अपनी प्राइवेसी और अकाउंट सेटिंग्स ऐसे संभालें:\n\n' +
          '1. **Profile -> Settings** खोलें।\n' +
          '2. **Lock Profile:** प्रोफ़ाइल लॉक ऑन करने पर अनजान लोग आपकी फ़ोटो ज़ूम या निजी पोस्ट नहीं देख पाएँगे।\n' +
          '3. **Post Privacy & 2FA:** यहीं से **Public / Friends / Only Me**, टू-फ़ैक्टर सुरक्षा और **Active Sessions** चेक करें।\n' +
          '4. **Language & Theme:** **22+ भारतीय व वैश्विक भाषाएँ**, OLED Dark Mode और 12 थीम रंग भी Settings में उपलब्ध हैं।',
      };
    }
    if (style === 'hinglish') {
      return {
        matchedTopic: 'Privacy & Account',
        detectedStyle: style,
        text:
          'Apni Privacy aur Account control karne ke liye **Profile -> Settings** mein jaayein:\n\n' +
          '1. **Lock Profile:** Isko on karne se sirf friends aapki details aur full photos dekh payenge.\n' +
          '2. **Privacy & Security:** Default post privacy (**Public / Friends / Only Me**), 2FA aur **Logout All Devices** options yahin milte hain.\n' +
          '3. **Theme & Language:** OLED Dark Mode, 12 glossy theme colors aur 22+ languages bhi yahin se badal sakte hain.',
      };
    }
    return {
      matchedTopic: 'Privacy & Account',
      detectedStyle: style,
      text:
        'Manage Privacy & Account Controls from **Profile -> Settings**:\n\n' +
        '1. **Lock Profile:** Restricts strangers from zooming your avatar or viewing private posts.\n' +
        '2. **Privacy & Security:** Choose default audience (**Public / Friends / Only Me**), toggle Two-Factor Protection, or review Active Sessions & Logout All Devices.\n' +
        '3. **Appearance & Language:** Switch between Light / OLED Dark mode, 12 color themes, notification tones, and 22+ languages.',
    };
  }

  // 5. Marketplace Help
  if (
    q.includes('market') ||
    q.includes('sell') ||
    q.includes('buy') ||
    q.includes('product') ||
    q.includes('price') ||
    q.includes('listing') ||
    q.includes('मार्केट') ||
    q.includes('बेच') ||
    q.includes('खरीद') ||
    q.includes('सामान')
  ) {
    if (style === 'hi') {
      return {
        matchedTopic: 'Marketplace Help',
        detectedStyle: style,
        text:
          'Social India Marketplace पर खरीदना और बेचना आसान है:\n\n' +
          '1. **सामान बेचें:** Marketplace टैब में **"+ Sell"** दबाएँ, शीर्षक, कीमत (₹), शहर/GPS लोकेशन और 10 तक HD फ़ोटो अपलोड करें।\n' +
          '2. **खोजें व फ़िल्टर:** सर्च बार, कैटेगरी और **Location** बटन से अपने शहर के सामान देखें।\n' +
          '3. **खरीदार/विक्रेता से बात:** किसी भी कार्ड पर **"Message Seller"** दबाकर सीधे चैट शुरू करें।',
      };
    }
    if (style === 'hinglish') {
      return {
        matchedTopic: 'Marketplace Help',
        detectedStyle: style,
        text:
          'Marketplace par saaman bechna ya kharidna bahut simple hai:\n\n' +
          '1. **Item Sell karein:** Marketplace tab par **"+ Sell"** button dabakar title, price (₹), city/GPS aur 10 tak HD photos add karein.\n' +
          '2. **Search & City Filter:** Upar search bar aur Location filter se apne aas-paas ke products dekhein.\n' +
          '3. **Contact Seller:** Kisi bhi product par **"Message Seller"** tap karke seedhe chat mein baat karein.',
      };
    }
    return {
      matchedTopic: 'Marketplace Help',
      detectedStyle: style,
      text:
        'Buying & Selling on Social India Marketplace:\n\n' +
        '1. **Sell an Item:** Tap **"+ Sell"** on the Marketplace tab, add title, INR price, category, city/GPS location, and up to 10 HD photos.\n' +
        '2. **Find Items:** Use the search bar, category pills, and **Location Filter** to browse listings near you.\n' +
        '3. **Chat with Seller:** Tap **"Message Seller"** on any product card to start a direct chat with the product card attached.',
    };
  }

  // 6. Chat, Real-Time Translation, Stickers, Recycle Bin
  if (
    q.includes('chat') ||
    q.includes('translat') ||
    q.includes('emoji') ||
    q.includes('sticker') ||
    q.includes('gif') ||
    q.includes('wallpaper') ||
    q.includes('recycle') ||
    q.includes('delete') ||
    q.includes('चैट') ||
    q.includes('अनुवाद') ||
    q.includes('स्टिकर')
  ) {
    if (style === 'hi') {
      return {
        matchedTopic: 'Chat & Real-Time Translation',
        detectedStyle: style,
        text:
          'Chat और Live Translation की मुख्य सुविधाएँ:\n\n' +
          '1. **Live Translation (🌐):** चैट हेडर में **🌐 Translate** आइकन दबाकर कोई भी भाषा चुनें—सभी संदेश तुरंत आपकी भाषा में अनुवाद हो जाएँगे।\n' +
          '2. **3D Emojis, GIFs & Stickers:** मैसेज बॉक्स में 😊 आइकन से 3D इमोजी टेक्स्ट में जोड़ें या 3D GIF/Sticker भेजें।\n' +
          '3. **Theme & Recycle Bin:** चैट के **⋮ (3-Dot)** मेन्यू से चैट वॉलपेपर बदलें या डिलीट हुए संदेश Recycle Bin से वापस लाएँ।',
      };
    }
    if (style === 'hinglish') {
      return {
        matchedTopic: 'Chat & Real-Time Translation',
        detectedStyle: style,
        text:
          'Chat aur Live Translation ke smart features:\n\n' +
          '1. **Live Translation (🌐):** Chat top bar mein **🌐 Translate** icon par tap karke Hindi, Hinglish, Urdu, Bhojpuri, English wagairah mein real-time translate karein.\n' +
          '2. **3D Emojis, GIFs & Stickers:** Message bar ke 😊 button se 3D Emojis likhein ya 3D GIFs aur Desi Stickers bhejein.\n' +
          '3. **Chat Theme & Recycle Bin:** Top-right **⋮** menu se custom chat wallpaper lagayein ya deleted messages Recycle Bin se restore karein.',
      };
    }
    return {
      matchedTopic: 'Chat & Real-Time Translation',
      detectedStyle: style,
      text:
        'Chat & Real-Time Translation Tips:\n\n' +
        '1. **Real-Time Translate (🌐):** Tap the **Translate** icon in any chat header to translate messages live into Hindi, English, Urdu, Bhojpuri, Bengali, Tamil, and more.\n' +
        '2. **3D Emojis, GIFs & Stickers:** Tap the smiley icon inside **"Write a message..."** to insert 3D emojis or send animated 3D GIFs and Desi Stickers.\n' +
        '3. **Wallpapers & Recycle Bin:** Open the **⋮** menu inside a chat to customize the chat theme/wallpaper or restore deleted messages from the Recycle Bin.',
    };
  }

  // Default smart overview response
  if (style === 'hi') {
    return {
      matchedTopic: 'General Help',
      detectedStyle: style,
      text:
        'नमस्ते! मैं **Social India Help Assistant** हूँ।\n\n' +
        'आप मुझसे इन विषयों पर कोई भी सवाल पूछ सकते हैं:\n' +
        '• **Posts, Stories & Pro Editor** (फ़ोटो/वीडियो एडिट करना, संगीत, पिन/डिलीट)\n' +
        '• **Audio & Video Calls** (कॉल कनेक्टिविटी, Auto-Reconnect, फोन फ़ॉलबैक)\n' +
        '• **Privacy & Account** (Lock Profile, 2FA, थीम व 22+ भाषाएँ)\n' +
        '• **Marketplace & Chat Translation** (सामान बेचना, लाइव अनुवाद, 3D स्टिकर)\n\n' +
        'यदि कोई तकनीकी समस्या हल न हो, तो नीचे **"📩 Message Admin Directly"** दबाकर सीधे एडमिन को संदेश भेजें।',
    };
  }
  if (style === 'hinglish') {
    return {
      matchedTopic: 'General Help',
      detectedStyle: style,
      text:
        'Namaste! Main **Social India Help Assistant** hoon — 24/7 aapki madad ke liye.\n\n' +
        'Aap upar quick pills par tap karein ya apna sawaal likhein:\n' +
        '• **Posts, Stories & Pro Editor** (Crop, Filters, Music, Edit/Delete)\n' +
        '• **Audio/Video Calls** (Mic/Camera, Auto-Reconnect, Phone Fallback)\n' +
        '• **Privacy & Account** (Lock Profile, 2FA, Dark Mode, Languages)\n' +
        '• **Marketplace & Live Chat Translation**\n\n' +
        'Agar Admin se direct madad chahiye, to neeche **"📩 Message Admin Directly"** par tap karein!',
    };
  }
  return {
    matchedTopic: 'General Help',
    detectedStyle: style,
    text:
      'Namaste! I am the **Social India 24/7 Help Assistant**.\n\n' +
      'Ask me anything in English, Hindi, or Hinglish—or tap a topic pill above:\n' +
      '• **Posts, Stories & Pro Editor** (creating, editing, filters, music)\n' +
      '• **Audio & Video Calls** (STUN auto-reconnect, permissions, phone fallback)\n' +
      '• **Privacy & Account** (Lock Profile, 2FA, themes & 22+ languages)\n' +
      '• **Marketplace & Chat Translation** (selling items, live chat translator, 3D stickers)\n\n' +
      'Need human help or want to report a bug? Tap **"📩 Message Admin Directly"** below anytime.',
  };
}

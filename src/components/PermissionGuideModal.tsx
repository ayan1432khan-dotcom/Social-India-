import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Camera,
  FolderOpen,
  Lock,
  MapPin,
  Mic,
  RefreshCw,
  ShieldAlert,
  Smartphone,
  X,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import {
  DevicePermissionKind,
  PermissionOutcomeReason,
} from '../utils/mobilePermissions';

interface PermissionGuideModalProps {
  isOpen: boolean;
  permission: DevicePermissionKind;
  reason?: PermissionOutcomeReason;
  onClose: () => void;
  onRetry?: () => void;
}

export function PermissionGuideModal({
  isOpen,
  permission,
  reason = 'denied',
  onClose,
  onRetry,
}: PermissionGuideModalProps) {
  const { language } = useLanguage();
  const isHindi = language === 'hi';

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen || typeof document === 'undefined') return null;

  const metaByKind: Record<
    DevicePermissionKind,
    {
      icon: typeof Camera;
      titleEn: string;
      titleHi: string;
      descEn: string;
      descHi: string;
      permNameEn: string;
      permNameHi: string;
      accentBg: string;
      accentText: string;
    }
  > = {
    camera: {
      icon: Camera,
      titleEn: 'Camera Permission Needed',
      titleHi: 'कैमरा अनुमति आवश्यक है',
      descEn:
        'Social India needs access to your camera to capture photos, record videos, or go live.',
      descHi:
        'फ़ोटो खींचने, वीडियो रिकॉर्ड करने या लाइव जाने के लिए Social India को आपके कैमरे की अनुमति चाहिए।',
      permNameEn: 'Camera',
      permNameHi: 'Camera (कैमरा)',
      accentBg: 'bg-blue-500/15',
      accentText: 'text-[#1877F2] dark:text-[#60A5FA]',
    },
    microphone: {
      icon: Mic,
      titleEn: 'Microphone Permission Needed',
      titleHi: 'माइक्रोफ़ोन अनुमति आवश्यक है',
      descEn:
        'Allow microphone access to record voice messages and make audio or video calls.',
      descHi:
        'वॉइस संदेश रिकॉर्ड करने और ऑडियो/वीडियो कॉल के लिए माइक्रोफ़ोन की अनुमति दें।',
      permNameEn: 'Microphone',
      permNameHi: 'Microphone (माइक्रोफ़ोन)',
      accentBg: 'bg-emerald-500/15',
      accentText: 'text-emerald-600 dark:text-emerald-400',
    },
    location: {
      icon: MapPin,
      titleEn: 'Location Permission Needed',
      titleHi: 'लोकेशन अनुमति आवश्यक है',
      descEn:
        'Allow location access to detect your current city, browse nearby marketplace items, or share your live location in chat.',
      descHi:
        'अपना शहर पहचानने, नज़दीकी मार्केटप्लेस आइटम देखने या चैट में लाइव लोकेशन भेजने के लिए लोकेशन अनुमति दें।',
      permNameEn: 'Location',
      permNameHi: 'Location (लोकेशन)',
      accentBg: 'bg-orange-500/15',
      accentText: 'text-orange-600 dark:text-orange-400',
    },
    gallery: {
      icon: FolderOpen,
      titleEn: 'Storage & Photos Access Needed',
      titleHi: 'गैलरी व स्टोरेज अनुमति आवश्यक है',
      descEn:
        'Allow photo and file access in your mobile browser or device settings so Social India can read the selected media.',
      descHi:
        'चुनी गई फ़ोटो या वीडियो लोड करने के लिए अपने मोबाइल ब्राउज़र या डिवाइस सेटिंग्स में फ़ोटो/स्टोरेज अनुमति चालू करें।',
      permNameEn: 'Photos & Files / Storage',
      permNameHi: 'Photos & Files / Storage',
      accentBg: 'bg-violet-500/15',
      accentText: 'text-violet-600 dark:text-violet-400',
    },
  };

  const meta = metaByKind[permission];
  const Icon = meta.icon;

  const isInsecure = reason === 'insecure';
  const isUnavailable = reason === 'unavailable';

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isHindi ? meta.titleHi : meta.titleEn}
      style={{ zIndex: 10050 }}
      className="fixed inset-0 z-[10050] flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div
        onClick={onClose}
        aria-hidden="true"
        className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs"
      />
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ zIndex: 10 }}
        className="relative z-10 w-full max-w-md bg-white dark:bg-[#111113] rounded-t-3xl sm:rounded-2xl border border-zinc-200 dark:border-[#242429] shadow-2xl overflow-hidden"
      >
        <div className="px-4 py-3.5 border-b border-slate-100 dark:border-[#242429] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className={`w-9 h-9 rounded-xl ${meta.accentBg} ${meta.accentText} flex items-center justify-center shrink-0`}
            >
              <Icon className="w-5 h-5" />
            </span>
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-[#E4E6EB] truncate">
              {isHindi ? meta.titleHi : meta.titleEn}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isHindi ? 'बंद करें' : 'Close'}
            className="min-h-[38px] min-w-[38px] rounded-xl text-slate-500 dark:text-[#B0B3B8] hover:bg-slate-100 dark:hover:bg-[#1B1B1F] flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          <p className="text-xs sm:text-sm text-slate-600 dark:text-[#B0B3B8] leading-relaxed">
            {isInsecure
              ? isHindi
                ? 'यह ब्राउज़र असुरक्षित कनेक्शन (HTTP) पर है। मोबाइल अनुमति के लिए HTTPS या localhost आवश्यक है।'
                : 'Your browser blocked this permission because the page is not running over HTTPS or localhost.'
              : isUnavailable
              ? isHindi
                ? 'इस डिवाइस पर यह हार्डवेयर या सेंसर अभी उपलब्ध नहीं है। सुनिश्चित करें कि कोई अन्य ऐप इसका उपयोग नहीं कर रहा है।'
                : 'This sensor or hardware is currently unavailable or in use by another app.'
              : isHindi
              ? meta.descHi
              : meta.descEn}
          </p>

          <div className="rounded-2xl border border-zinc-200 dark:border-[#242429] bg-slate-50 dark:bg-[#1B1B1F]/70 p-3.5 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-[#E4E6EB]">
              <Smartphone className="w-4 h-4 text-[#1877F2] shrink-0" />
              <span>
                {isHindi
                  ? 'मोबाइल पर अनुमति कैसे चालू करें:'
                  : 'How to enable on your mobile device:'}
              </span>
            </div>

            <ol className="space-y-2 text-xs text-slate-600 dark:text-[#B0B3B8] list-decimal list-inside leading-relaxed">
              <li>
                <span className="font-semibold text-slate-800 dark:text-[#E4E6EB]">
                  {isHindi ? 'Android / Chrome:' : 'Android / Chrome:'}
                </span>{' '}
                {isHindi ? (
                  <>
                    ऊपर एड्रेस बार में{' '}
                    <Lock className="inline w-3 h-3 text-slate-500 mx-0.5" />{' '}
                    या सेटिंग्स आइकन पर टैप करें →{' '}
                    <span className="font-semibold">Permissions</span> →{' '}
                    <span className="font-semibold">{meta.permNameHi}</span> को{' '}
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                      Allow
                    </span>{' '}
                    करें।
                  </>
                ) : (
                  <>
                    Tap the{' '}
                    <Lock className="inline w-3 h-3 text-slate-500 mx-0.5" />{' '}
                    Site Settings icon in the address bar →{' '}
                    <span className="font-semibold">Permissions</span> → set{' '}
                    <span className="font-semibold">{meta.permNameEn}</span> to{' '}
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                      Allow
                    </span>
                    .
                  </>
                )}
              </li>
              <li>
                <span className="font-semibold text-slate-800 dark:text-[#E4E6EB]">
                  {isHindi ? 'iPhone / Safari:' : 'iPhone / Safari:'}
                </span>{' '}
                {isHindi ? (
                  <>
                    <span className="font-semibold">aA</span> आइकन →{' '}
                    <span className="font-semibold">Website Settings</span> →{' '}
                    <span className="font-semibold">{meta.permNameHi}</span> को{' '}
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                      Allow
                    </span>{' '}
                    पर चुनें।
                  </>
                ) : (
                  <>
                    Tap <span className="font-semibold">aA</span> in the address
                    bar → <span className="font-semibold">Website Settings</span>{' '}
                    → set{' '}
                    <span className="font-semibold">{meta.permNameEn}</span> to{' '}
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                      Allow
                    </span>
                    .
                  </>
                )}
              </li>
              <li>
                <span className="font-semibold text-slate-800 dark:text-[#E4E6EB]">
                  {isHindi ? 'डिवाइस सेटिंग्स:' : 'Phone Settings:'}
                </span>{' '}
                {isHindi
                  ? 'यदि अभी भी ब्लॉक है, तो Phone Settings → Apps → Browser → Permissions में जाकर अनुमति दें।'
                  : 'If still blocked, check Phone Settings → Apps → Browser → Permissions.'}
              </li>
            </ol>
          </div>

          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[42px] px-4 py-2 rounded-xl bg-slate-100 dark:bg-[#1B1B1F] hover:bg-slate-200 dark:hover:bg-[#2A2A30] text-slate-800 dark:text-[#E4E6EB] text-xs sm:text-sm font-semibold cursor-pointer transition-colors"
            >
              {isHindi ? 'बंद करें' : 'Dismiss'}
            </button>
            {onRetry && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onRetry();
                }}
                className="flex-1 min-h-[42px] px-4 py-2 rounded-xl btn-royal-glow text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4 shrink-0" />
                <span>{isHindi ? 'पुनः प्रयास करें' : 'Try Again'}</span>
              </button>
            )}
          </div>

          <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400 dark:text-[#8E9297]">
            <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
            <span>
              {isHindi
                ? 'आपकी गोपनीयता सुरक्षित है — अनुमति केवल आपके कहने पर उपयोग होती है।'
                : 'Your privacy stays protected — access is only used when you tap an action.'}
            </span>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

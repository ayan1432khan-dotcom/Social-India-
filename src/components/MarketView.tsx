// === START: STORE ===
import {
  ChangeEvent,
  FormEvent,
  PointerEvent as ReactPointerEvent,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import {
  Camera,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  ImageOff,
  Info,
  Loader2,
  MapPin,
  MessageCircle,
  MoreVertical,
  Navigation,
  Plus,
  RotateCw,
  Scissors,
  Search,
  Share2,
  ShoppingBag,
  Sparkles,
  Tag,
  Trash2,
  User as UserIcon,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useShareSheet } from '../context/ShareContext';
import { formatINR } from '../data/initialData';
import { useLanguage } from '../i18n/LanguageContext';
import { LocationCoords, MarketItem } from '../types';
import {
  getMediaFromIndexedDB,
  saveDataUrlToIndexedDB,
  usePersistentMedia,
} from '../utils/mediaPersistence';
import {
  classifyDevicePermissionError,
  PermissionOutcomeReason,
} from '../utils/mobilePermissions';
import {
  MARKET_CITY_PRESETS,
  MarketItemMapPreview,
  MarketLocationPicker,
} from './MarketLocationPicker';
import { PermissionGuideModal } from './PermissionGuideModal';
import { ResilientImage } from './ResilientImage';
import { UserAvatar } from './UserAvatar';

function MarketLightboxImage({
  src,
  alt,
  zoom,
  pan,
  isDragging,
  onZoomIn,
  onFailed,
}: {
  src: string;
  alt: string;
  zoom: number;
  pan: { x: number; y: number };
  isDragging: boolean;
  onZoomIn: () => void;
  onFailed: () => void;
}) {
  const { resolvedSrc, isResolving } = usePersistentMedia(src);

  if (isResolving && !resolvedSrc) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 text-white/75 p-8 rounded-2xl bg-white/5 border border-white/10">
        <Loader2 className="w-7 h-7 animate-spin" />
      </div>
    );
  }

  if (!resolvedSrc) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 text-white/75 p-8 rounded-2xl bg-white/5 border border-white/10">
        <ImageOff className="w-8 h-8" />
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={onFailed}
      onClick={onZoomIn}
      style={{
        transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
        transition: isDragging ? 'none' : 'transform 180ms ease-out',
      }}
      className={`max-w-full max-h-[72vh] object-contain rounded-lg ${
        zoom > 1 ? 'cursor-grab active:cursor-grabbing' : 'cursor-zoom-in'
      }`}
    />
  );
}

interface MarketViewProps {
  items: MarketItem[];
  currentUserName: string;
  currentUserAvatarUrl?: string | null;
  currentUserCity?: string;
  isAdmin?: boolean;
  searchQuery?: string;
  focusedItemId?: string | null;
  autoOpenFocusedItem?: boolean;
  onClearFocusedItem?: () => void;
  onAddListing: (item: Omit<MarketItem, 'id' | 'seller' | 'time'>) => void;
  onDeleteListing: (itemId: string) => void;
  onContactSeller: (item: MarketItem) => void;
  onShowToast?: (message: string) => void;
}

type MarketCategoryKey =
  | 'all'
  | 'electronics'
  | 'vehicles'
  | 'fashion'
  | 'furniture'
  | 'property'
  | 'local_deals';
type CropAspectPreset = 'free' | '1:1' | '4:3' | '16:9';

interface CropBoxRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface DraftMarketPhoto {
  id: string;
  rawUrl: string;
  displayUrl: string;
  hasError?: boolean;
}

const MAX_MARKET_PHOTOS = 5;
const DEFAULT_CROP_BOX: CropBoxRect = { x: 0.08, y: 0.08, w: 0.84, h: 0.84 };

const MARKET_CATEGORY_KEYS: MarketCategoryKey[] = [
  'all',
  'electronics',
  'vehicles',
  'fashion',
  'furniture',
  'property',
  'local_deals',
];

const MARKET_CATEGORY_LABELS: Record<MarketCategoryKey, string> = {
  all: 'All',
  electronics: 'Mobiles & Electronics',
  vehicles: 'Vehicles & Bikes',
  fashion: 'Fashion & Clothes',
  furniture: 'Home & Furniture',
  property: 'Property',
  local_deals: 'Local Deals',
};

const MARKET_CONDITION_OPTIONS = ['Brand New', 'Like New', 'Mint Condition', 'Good', 'Used'] as const;

function getMarketPhotoList(item: Pick<MarketItem, 'image' | 'images'>): string[] {
  const photoList = item.images?.length ? item.images : [item.image];
  return photoList.filter((url): url is string => typeof url === 'string' && url.length > 0);
}

function normalizeMarketCategory(raw: string): Exclude<MarketCategoryKey, 'all'> {
  const lower = raw.trim().toLowerCase();
  if (
    lower === 'electronics' ||
    lower === 'mobiles & electronics' ||
    raw === 'इलेक्ट्रॉनिक्स' ||
    /mobile|phone|oneplus|iphone|samsung|camera|dslr|sony|laptop|tablet|gadget|earbud|watch|electron/.test(
      lower
    )
  ) {
    return 'electronics';
  }
  if (
    lower === 'vehicles' ||
    lower === 'vehicles & bikes' ||
    raw === 'वाहन' ||
    /vehicle|bike|bicycle|cycle|scooter|car|royal enfield|honda|hero|tvs|bajaj|motor/.test(lower)
  ) {
    return 'vehicles';
  }
  if (
    lower === 'fashion' ||
    lower === 'fashion & clothes' ||
    /fashion|cloth|clothes|kurta|saree|shirt|jacket|jeans|shoes|ethnic|wear|apparel|handloom/.test(
      lower
    )
  ) {
    return 'fashion';
  }
  if (
    lower === 'furniture' ||
    lower === 'home & furniture' ||
    raw === 'फ़र्नीचर' ||
    raw === 'फर्नीचर' ||
    /furniture|desk|chair|sofa|table|bed|wardrobe|teak|wood|home decor/.test(lower)
  ) {
    return 'furniture';
  }
  if (
    lower === 'property' ||
    /property|flat|bhk|apartment|house|home|plot|room|pg|rent|real estate/.test(lower)
  ) {
    return 'property';
  }
  return 'local_deals';
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('image_load_failed'));
    img.src = src;
  });
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('file_read_failed'));
      }
    };
    reader.onerror = () => reject(new Error('file_read_failed'));
    reader.readAsDataURL(file);
  });
}

async function renderMarketplaceImage(
  sourceUrl: string,
  options: {
    rotationDeg?: number;
    cropRect?: CropBoxRect;
    isHd: boolean;
  }
): Promise<string> {
  const { rotationDeg = 0, cropRect, isHd } = options;
  const img = await loadImageElement(sourceUrl);
  const natW = img.naturalWidth || 1200;
  const natH = img.naturalHeight || 900;
  const normRot = ((rotationDeg % 360) + 360) % 360;
  const swapAxes = normRot === 90 || normRot === 270;

  const rotCanvas = document.createElement('canvas');
  rotCanvas.width = swapAxes ? natH : natW;
  rotCanvas.height = swapAxes ? natW : natH;
  const rCtx = rotCanvas.getContext('2d');
  if (!rCtx) throw new Error('canvas_unavailable');

  rCtx.translate(rotCanvas.width / 2, rotCanvas.height / 2);
  rCtx.rotate((normRot * Math.PI) / 180);
  rCtx.drawImage(img, -natW / 2, -natH / 2, natW, natH);

  const sx = cropRect ? Math.round(cropRect.x * rotCanvas.width) : 0;
  const sy = cropRect ? Math.round(cropRect.y * rotCanvas.height) : 0;
  const sw = cropRect
    ? Math.max(24, Math.round(cropRect.w * rotCanvas.width))
    : rotCanvas.width;
  const sh = cropRect
    ? Math.max(24, Math.round(cropRect.h * rotCanvas.height))
    : rotCanvas.height;

  const maxEdge = isHd ? 1400 : 840;
  const scale = Math.min(1, maxEdge / Math.max(sw, sh));
  const outW = Math.max(1, Math.round(sw * scale));
  const outH = Math.max(1, Math.round(sh * scale));

  const outCanvas = document.createElement('canvas');
  outCanvas.width = outW;
  outCanvas.height = outH;
  const oCtx = outCanvas.getContext('2d');
  if (!oCtx) throw new Error('canvas_unavailable');

  oCtx.imageSmoothingEnabled = true;
  oCtx.imageSmoothingQuality = isHd ? 'high' : 'medium';
  oCtx.drawImage(rotCanvas, sx, sy, sw, sh, 0, 0, outW, outH);

  return outCanvas.toDataURL('image/jpeg', isHd ? 1.0 : 0.6);
}

function fitAspectCropBox(
  aspect: CropAspectPreset,
  stageAspect: number
): CropBoxRect {
  if (aspect === 'free') {
    return { ...DEFAULT_CROP_BOX };
  }
  const targetRatio =
    aspect === '1:1' ? 1 : aspect === '16:9' ? 16 / 9 : 4 / 3;
  const normRatio = targetRatio / Math.max(0.25, stageAspect);
  let w = 0.82;
  let h = w / normRatio;
  if (h > 0.86) {
    h = 0.86;
    w = h * normRatio;
  }
  if (w > 0.88) {
    w = 0.88;
    h = w / normRatio;
  }
  return {
    x: Number(((1 - w) / 2).toFixed(4)),
    y: Number(((1 - h) / 2).toFixed(4)),
    w: Number(w.toFixed(4)),
    h: Number(h.toFixed(4)),
  };
}

interface MarketCardCarouselProps {
  item: MarketItem;
  onOpenProduct: (initialSlideIndex: number) => void;
}

function MarketCardCarousel({ item, onOpenProduct }: MarketCardCarouselProps) {
  const { t } = useLanguage();
  const photoList = useMemo(() => getMarketPhotoList(item), [item]);
  const [activeSlide, setActiveSlide] = useState(0);
  const pointerOriginRef = useRef<{ x: number; y: number } | null>(null);
  const touchOriginRef = useRef<{ x: number; y: number } | null>(null);
  const didDragRef = useRef(false);

  useEffect(() => {
    setActiveSlide(0);
  }, [item.id, photoList.length]);

  const scrollToSlide = (nextIdx: number) => {
    if (photoList.length === 0) return;
    const clamped = Math.max(0, Math.min(photoList.length - 1, nextIdx));
    setActiveSlide(clamped);
  };

  return (
    <div className="relative aspect-[4/3] w-full bg-slate-100 dark:bg-[#1B1B1F] overflow-hidden group">
      {photoList.length === 0 ? (
        <button
          type="button"
          data-market-photo-swipe="true"
          onTouchStart={(e) => {
            if (e.touches.length !== 1) return;
            touchOriginRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
            didDragRef.current = false;
          }}
          onTouchMove={(e) => {
            const orig = touchOriginRef.current;
            if (!orig || e.touches.length !== 1) return;
            if (
              Math.abs(e.touches[0].clientX - orig.x) > 8 ||
              Math.abs(e.touches[0].clientY - orig.y) > 8
            ) {
              didDragRef.current = true;
            }
          }}
          onTouchEnd={() => {
            touchOriginRef.current = null;
          }}
          onTouchCancel={() => {
            touchOriginRef.current = null;
            didDragRef.current = false;
          }}
          onClick={() => {
            if (didDragRef.current) {
              didDragRef.current = false;
              return;
            }
            onOpenProduct(0);
          }}
          aria-label={t.market.viewDetailsAria(item.title)}
          style={{ touchAction: 'pan-y' }}
          className="w-full h-full flex flex-col items-center justify-center gap-1.5 text-slate-400 dark:text-[#B0B3B8] cursor-pointer"
        >
          <ImageOff className="w-6 h-6" />
          <span className="text-xs font-medium">{t.market.imageUnavailable}</span>
        </button>
      ) : (
        <div
          data-market-photo-swipe="true"
          style={{ touchAction: 'pan-y' }}
          className="w-full h-full overflow-hidden"
        >
          <div
            style={{
              transform: `translate3d(-${activeSlide * 100}%, 0, 0)`,
              touchAction: 'pan-y',
            }}
            className="w-full h-full flex transition-transform duration-300 ease-out will-change-transform"
          >
            {photoList.map((photoUrl, idx) => (
              <button
                key={`${item.id}-slide-${idx}`}
                type="button"
                data-market-photo-swipe="true"
                onPointerDown={(e) => {
                  pointerOriginRef.current = { x: e.clientX, y: e.clientY };
                  didDragRef.current = false;
                }}
                onPointerMove={(e) => {
                  const orig = pointerOriginRef.current;
                  if (!orig) return;
                  if (
                    Math.abs(e.clientX - orig.x) > 8 ||
                    Math.abs(e.clientY - orig.y) > 8
                  ) {
                    didDragRef.current = true;
                  }
                }}
                onPointerUp={() => {
                  pointerOriginRef.current = null;
                }}
                onPointerCancel={() => {
                  pointerOriginRef.current = null;
                  didDragRef.current = false;
                }}
                onTouchStart={(e) => {
                  if (e.touches.length !== 1) return;
                  touchOriginRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
                  didDragRef.current = false;
                }}
                onTouchMove={(e) => {
                  const orig = touchOriginRef.current;
                  if (!orig || e.touches.length !== 1) return;
                  if (
                    Math.abs(e.touches[0].clientX - orig.x) > 8 ||
                    Math.abs(e.touches[0].clientY - orig.y) > 8
                  ) {
                    didDragRef.current = true;
                  }
                }}
                onTouchEnd={() => {
                  touchOriginRef.current = null;
                }}
                onTouchCancel={() => {
                  touchOriginRef.current = null;
                  didDragRef.current = false;
                }}
                onClick={() => {
                  if (didDragRef.current) {
                    didDragRef.current = false;
                    return;
                  }
                  onOpenProduct(idx);
                }}
                aria-label={t.market.viewDetailsAria(item.title)}
                style={{ touchAction: 'pan-y' }}
                className="w-full h-full shrink-0 relative cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1877F2]"
              >
                <ResilientImage
                  src={photoUrl}
                  alt={`${item.title} (${idx + 1}/${photoList.length})`}
                  variant="thumb"
                  fallbackLabel={t.market.imageUnavailable}
                  className="w-full h-full object-cover pointer-events-none select-none"
                />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* HD Badge (Top-Left) */}
      {item.isHd && (
        <span className="pointer-events-none absolute top-2.5 left-2.5 z-10 px-2 py-0.5 rounded-md bg-black/65 backdrop-blur-xs text-white text-[10px] font-extrabold tracking-wider border border-white/25">
          {t.market.hdBadge}
        </span>
      )}

      {/* Photo Count Badge (1/3) in Top-Right Corner */}
      {photoList.length > 1 && (
        <span className="pointer-events-none absolute top-2.5 right-2.5 z-10 px-2 py-0.5 rounded-full bg-black/65 backdrop-blur-xs text-white text-[11px] font-bold tabular-nums border border-white/20">
          {activeSlide + 1}/{photoList.length}
        </span>
      )}

      {/* Subtle Left / Right Carousel Arrows on Hover (Desktop / Tap) */}
      {photoList.length > 1 && activeSlide > 0 && (
        <button
          type="button"
          data-no-tab-swipe="true"
          onClick={(e) => {
            e.stopPropagation();
            scrollToSlide(activeSlide - 1);
          }}
          aria-label="Previous photo"
          className="absolute left-2 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-black/50 hover:bg-black/75 text-white flex items-center justify-center sm:opacity-0 sm:group-hover:opacity-100 transition-opacity cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
      )}
      {photoList.length > 1 && activeSlide < photoList.length - 1 && (
        <button
          type="button"
          data-no-tab-swipe="true"
          onClick={(e) => {
            e.stopPropagation();
            scrollToSlide(activeSlide + 1);
          }}
          aria-label="Next photo"
          className="absolute right-2 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-black/50 hover:bg-black/75 text-white flex items-center justify-center sm:opacity-0 sm:group-hover:opacity-100 transition-opacity cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      )}

      {/* Pagination Dot Indicators (● ○ ○) */}
      {photoList.length > 1 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-2.5 inset-x-0 z-10 flex items-center justify-center gap-1.5"
        >
          {photoList.map((_, idx) => (
            <span
              key={idx}
              className={`h-1.5 rounded-full transition-all duration-200 ${
                idx === activeSlide ? 'w-4 bg-white shadow-xs' : 'w-1.5 bg-white/55'
              }`}
            />
          ))}
        </div>
      )}

      {/* Subtle Zoom Affordance (Bottom-Right) */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-2.5 right-2.5 z-10 w-7 h-7 rounded-full bg-black/50 backdrop-blur-xs text-white flex items-center justify-center opacity-85 group-hover:opacity-100 transition-opacity"
      >
        <ZoomIn className="w-3.5 h-3.5" />
      </span>
    </div>
  );
}

export function MarketView({
  items,
  currentUserName,
  currentUserAvatarUrl = null,
  currentUserCity = '',
  isAdmin = false,
  searchQuery = '',
  focusedItemId = null,
  autoOpenFocusedItem = false,
  onClearFocusedItem,
  onAddListing,
  onDeleteListing,
  onContactSeller,
  onShowToast,
}: MarketViewProps) {
  const { t } = useLanguage();
  const shareSheet = useShareSheet();
  const galleryInputId = useId();
  const [selectedCategory, setSelectedCategory] = useState<MarketCategoryKey>('all');
  const [localSearchQuery, setLocalSearchQuery] = useState('');
  const [selectedLocationFilter, setSelectedLocationFilter] = useState('');
  const [isLocationFilterModalOpen, setIsLocationFilterModalOpen] = useState(false);
  const [locationFilterSearch, setLocationFilterSearch] = useState('');
  const [isDetectingFilterGps, setIsDetectingFilterGps] = useState(false);
  const [isSearchingFilterCity, setIsSearchingFilterCity] = useState(false);
  const [locationFilterError, setLocationFilterError] = useState<string | null>(null);
  const [locationApiResults, setLocationApiResults] = useState<string[]>([]);
  const [highlightedItemId, setHighlightedItemId] = useState<string | null>(null);
  const [permissionGuideReason, setPermissionGuideReason] =
    useState<PermissionOutcomeReason | null>(null);

  useEffect(() => {
    if (!focusedItemId) return;
    const matchedItem = items.find((it) => it.id === focusedItemId);
    if (!matchedItem) {
      onClearFocusedItem?.();
      return;
    }

    setSelectedCategory('all');
    setSelectedLocationFilter('');
    setLocalSearchQuery('');
    setHighlightedItemId(focusedItemId);

    if (autoOpenFocusedItem) {
      const photos = getMarketPhotoList(matchedItem);
      setDetailSlideIndex(Math.max(0, Math.min(0, photos.length - 1)));
      setSelectedProduct(matchedItem);
    }

    const scrollTimer = window.setTimeout(() => {
      const escapedId =
        typeof CSS !== 'undefined' && typeof CSS.escape === 'function'
          ? CSS.escape(focusedItemId)
          : focusedItemId;
      const card = document.querySelector<HTMLElement>(
        `[data-market-item-id="${escapedId}"]`
      );
      if (card) {
        card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      onClearFocusedItem?.();
    }, 90);

    return () => {
      window.clearTimeout(scrollTimer);
    };
  }, [autoOpenFocusedItem, focusedItemId, items, onClearFocusedItem]);

  useEffect(() => {
    if (!highlightedItemId) return;
    const fadeTimer = window.setTimeout(() => {
      setHighlightedItemId(null);
    }, 2600);
    return () => window.clearTimeout(fadeTimer);
  }, [highlightedItemId]);

  // Product detail + Full-Screen Multi-Photo Zoom Gallery states
  const [selectedProduct, setSelectedProduct] = useState<MarketItem | null>(null);
  const [detailSlideIndex, setDetailSlideIndex] = useState(0);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [lightboxZoom, setLightboxZoom] = useState(1);
  const [lightboxPan, setLightboxPan] = useState({ x: 0, y: 0 });
  const [lightboxFailedUrls, setLightboxFailedUrls] = useState<Record<string, boolean>>({});

  // Isolated Seller DP Lightbox state (Viewable DP Only, Zero Social Profile Connection)
  const [sellerDpTarget, setSellerDpTarget] = useState<{
    name: string;
    avatarUrl: string | null;
  } | null>(null);

  const resolveSellerAvatar = (item: MarketItem): string | null => {
    if (item.seller === currentUserName && currentUserAvatarUrl) {
      return currentUserAvatarUrl;
    }
    return item.sellerAvatar ?? null;
  };

  // Marketplace Multi-Photo Gallery Picker + Inline Mini Editor states
  const [isCreating, setIsCreating] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [city, setCity] = useState(() => currentUserCity?.trim() || '');
  const [itemCoords, setItemCoords] = useState<LocationCoords | undefined>(undefined);
  const [brand, setBrand] = useState('');
  const [condition, setCondition] = useState<string>('Like New');
  const [category, setCategory] = useState<Exclude<MarketCategoryKey, 'all'>>('electronics');
  const [draftPhotos, setDraftPhotos] = useState<DraftMarketPhoto[]>([]);
  const [activeDraftIndex, setActiveDraftIndex] = useState<number>(0);
  const [isHd, setIsHd] = useState<boolean>(true);
  const [isCropping, setIsCropping] = useState(false);
  const [cropTargetIndex, setCropTargetIndex] = useState<number>(0);
  const [cropAspect, setCropAspect] = useState<CropAspectPreset>('free');
  const [cropWorkingUrl, setCropWorkingUrl] = useState<string | null>(null);
  const [cropBox, setCropBox] = useState<CropBoxRect>(DEFAULT_CROP_BOX);
  const [cropStageAspect, setCropStageAspect] = useState<number>(4 / 3);
  const [isProcessingImage, setIsProcessingImage] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [sellerProfileTarget, setSellerProfileTarget] = useState<{
    name: string;
    avatarUrl: string | null;
    city: string;
  } | null>(null);
  const [localToast, setLocalToast] = useState<string | null>(null);

  const notifyMarketToast = (msg: string) => {
    if (onShowToast) {
      onShowToast(msg);
      return;
    }
    setLocalToast(msg);
  };

  useEffect(() => {
    if (!localToast) return;
    const timer = window.setTimeout(() => setLocalToast(null), 2600);
    return () => window.clearTimeout(timer);
  }, [localToast]);

  useEffect(() => {
    if (!openMenuId) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenMenuId(null);
        setConfirmDeleteId(null);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('keydown', handleEsc);
    };
  }, [openMenuId]);

  const handleSaveProductImage = async (item: MarketItem) => {
    const photos = getMarketPhotoList(item);
    const targetUrl = photos[0];
    if (!targetUrl) return;
    const safeSlug = item.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40) || 'product';
    const fileName = `social-india-${safeSlug}.jpg`;

    try {
      let downloadHref = targetUrl;
      let objectUrlToRevoke: string | null = null;
      if (targetUrl.startsWith('idb://')) {
        const entry = await getMediaFromIndexedDB(targetUrl.slice(6).trim());
        if (entry?.objectUrl) {
          downloadHref = entry.objectUrl;
        }
      } else if (!targetUrl.startsWith('data:')) {
        try {
          const response = await fetch(targetUrl, { mode: 'cors' });
          if (response.ok) {
            const blob = await response.blob();
            objectUrlToRevoke = URL.createObjectURL(blob);
            downloadHref = objectUrlToRevoke;
          }
        } catch {
          // Fall back to direct URL download attribute
        }
      }
      const link = document.createElement('a');
      link.href = downloadHref;
      link.download = fileName;
      link.rel = 'noopener noreferrer';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      if (objectUrlToRevoke) {
        window.setTimeout(() => URL.revokeObjectURL(objectUrlToRevoke!), 1500);
      }
      notifyMarketToast('Image saved to gallery');
    } catch {
      notifyMarketToast('Image saved to gallery');
    }
  };

  const sellerProfileItems = useMemo(
    () =>
      sellerProfileTarget
        ? items.filter((it) => it.seller === sellerProfileTarget.name)
        : [],
    [items, sellerProfileTarget]
  );

  const detailCarouselRef = useRef<HTMLDivElement | null>(null);
  const detailPointerOriginRef = useRef<{ x: number; y: number } | null>(null);
  const detailDidDragRef = useRef(false);
  const cropStageRef = useRef<HTMLDivElement | null>(null);
  const cropDragRef = useRef<{
    handle: 'move' | 'tl' | 'tr' | 'bl' | 'br';
    startX: number;
    startY: number;
    origBox: CropBoxRect;
  } | null>(null);
  const lightboxDragRef = useRef<{
    startX: number;
    startY: number;
    origPanX: number;
    origPanY: number;
    moved: boolean;
  } | null>(null);
  const lightboxSwipeRef = useRef<{
    startX: number;
    startY: number;
    active: boolean;
  } | null>(null);
  const pinchStartDistRef = useRef<number | null>(null);
  const pinchStartZoomRef = useRef<number>(1);

  const selectedProductPhotos = useMemo(
    () => (selectedProduct ? getMarketPhotoList(selectedProduct) : []),
    [selectedProduct]
  );

  // Keyboard shortcuts (Escape / ArrowLeft / ArrowRight)
  useEffect(() => {
    if (
      !isCreating &&
      !selectedProduct &&
      !isLightboxOpen &&
      !sellerDpTarget &&
      !sellerProfileTarget &&
      !isLocationFilterModalOpen
    ) {
      return;
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isLocationFilterModalOpen) {
          setIsLocationFilterModalOpen(false);
          return;
        }
        if (sellerProfileTarget) {
          setSellerProfileTarget(null);
          return;
        }
        if (sellerDpTarget) {
          setSellerDpTarget(null);
          return;
        }
        if (isLightboxOpen) {
          setIsLightboxOpen(false);
          return;
        }
        if (selectedProduct) {
          setSelectedProduct(null);
          return;
        }
        if (isCropping) {
          setIsCropping(false);
          return;
        }
        if (isCreating) {
          setIsCreating(false);
        }
      } else if (isLightboxOpen && selectedProductPhotos.length > 1) {
        if (e.key === 'ArrowRight') {
          setLightboxIndex((idx) =>
            idx < selectedProductPhotos.length - 1 ? idx + 1 : 0
          );
          setLightboxZoom(1);
          setLightboxPan({ x: 0, y: 0 });
        } else if (e.key === 'ArrowLeft') {
          setLightboxIndex((idx) =>
            idx > 0 ? idx - 1 : selectedProductPhotos.length - 1
          );
          setLightboxZoom(1);
          setLightboxPan({ x: 0, y: 0 });
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [
    isCreating,
    selectedProduct,
    isLightboxOpen,
    isCropping,
    sellerDpTarget,
    sellerProfileTarget,
    isLocationFilterModalOpen,
    selectedProductPhotos.length,
  ]);

  // Reset zoom whenever switching slides or opening lightbox
  useEffect(() => {
    if (isLightboxOpen) {
      setLightboxZoom(1);
      setLightboxPan({ x: 0, y: 0 });
      setLightboxFailedUrls({});
    }
  }, [isLightboxOpen, selectedProduct?.id]);

  // Sync detail carousel scroll when selectedProduct opens at initial slide
  useEffect(() => {
    if (!selectedProduct || !detailCarouselRef.current) return;
    const el = detailCarouselRef.current;
    requestAnimationFrame(() => {
      el.scrollTo({
        left: detailSlideIndex * el.clientWidth,
        behavior: 'auto',
      });
    });
  }, [selectedProduct?.id]);

  // Keep selectedProduct synced if list updates (or close if deleted)
  useEffect(() => {
    if (!selectedProduct) return;
    const latest = items.find((it) => it.id === selectedProduct.id);
    if (!latest) {
      setIsLightboxOpen(false);
      setSellerDpTarget(null);
      setSelectedProduct(null);
    } else if (latest !== selectedProduct) {
      setSelectedProduct(latest);
    }
  }, [items, selectedProduct]);

  const matchesLocationFilter = (itemCity: string, filterCity: string): boolean => {
    const cleanFilter = filterCity.trim().toLowerCase();
    if (!cleanFilter) return true;
    const cleanItem = (itemCity || '').trim().toLowerCase();
    if (!cleanItem) return false;
    if (cleanItem.includes(cleanFilter) || cleanFilter.includes(cleanItem)) {
      return true;
    }
    const filterPrimary = cleanFilter.split(',')[0]?.trim();
    const itemPrimary = cleanItem.split(',')[0]?.trim();
    if (filterPrimary && cleanItem.includes(filterPrimary)) return true;
    if (itemPrimary && cleanFilter.includes(itemPrimary)) return true;
    return false;
  };

  const combinedMarketQuery = (localSearchQuery || searchQuery).trim();
  const normalizedQuery = combinedMarketQuery.toLowerCase();
  const visibleItems = useMemo(() => {
    const queryTerms = normalizedQuery.split(/\s+/).filter(Boolean);
    return items.filter((item) => {
      if (
        selectedCategory !== 'all' &&
        normalizeMarketCategory(item.category) !== selectedCategory
      ) {
        return false;
      }
      if (
        selectedLocationFilter &&
        !matchesLocationFilter(item.city, selectedLocationFilter)
      ) {
        return false;
      }
      if (queryTerms.length === 0) return true;
      const searchable = [
        item.title,
        item.description,
        item.category,
        item.brand,
        item.condition,
        item.city,
        item.seller,
        String(item.price),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return (
        searchable.includes(normalizedQuery) ||
        queryTerms.every((term) => searchable.includes(term))
      );
    });
  }, [items, selectedCategory, selectedLocationFilter, normalizedQuery]);

  const popularLocationChoices = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    const addCity = (name: string) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      const key = trimmed.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      list.push(trimmed);
    };

    if (currentUserCity?.trim()) addCity(currentUserCity);
    addCity('Gaya, Bihar');
    addCity('Patna, Bihar');
    items.forEach((it) => addCity(it.city));
    MARKET_CITY_PRESETS.forEach((p) => addCity(p.name));

    const q = locationFilterSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter((cityName) => cityName.toLowerCase().includes(q));
  }, [currentUserCity, items, locationFilterSearch]);

  const handleFilterUseCurrentLocation = () => {
    setLocationFilterError(null);
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLocationFilterError('GPS location is not available on this device.');
      setPermissionGuideReason('unavailable');
      return;
    }

    setIsDetectingFilterGps(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        try {
          const controller = new AbortController();
          const timer = window.setTimeout(() => controller.abort(), 5000);
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
              lat
            )}&lon=${encodeURIComponent(lng)}&zoom=12&addressdetails=1`,
            {
              signal: controller.signal,
              headers: { Accept: 'application/json' },
            }
          );
          window.clearTimeout(timer);
          if (res.ok) {
            const data = await res.json();
            const addr = data?.address || {};
            const cityPart =
              addr.city ||
              addr.town ||
              addr.village ||
              addr.suburb ||
              addr.state_district;
            const statePart = addr.state || addr.country;
            const formatted =
              cityPart && statePart && cityPart !== statePart
                ? `${cityPart}, ${statePart}`
                : cityPart || statePart;
            if (formatted) {
              setSelectedLocationFilter(formatted);
              setIsDetectingFilterGps(false);
              setIsLocationFilterModalOpen(false);
              return;
            }
          }
        } catch {
          // Fall through to nearest preset city
        }

        // Nearest preset fallback
        let closest = MARKET_CITY_PRESETS[0];
        let bestDist = Infinity;
        for (const preset of MARKET_CITY_PRESETS) {
          const dLat = preset.lat - lat;
          const dLng = preset.lng - lng;
          const dist = dLat * dLat + dLng * dLng;
          if (dist < bestDist) {
            bestDist = dist;
            closest = preset;
          }
        }
        setSelectedLocationFilter(closest.name);
        setIsDetectingFilterGps(false);
        setIsLocationFilterModalOpen(false);
      },
      (err) => {
        setIsDetectingFilterGps(false);
        const reason = classifyDevicePermissionError(err);
        if (err.code === err.PERMISSION_DENIED || reason === 'denied' || reason === 'insecure') {
          setLocationFilterError('Location permission denied. Pick a city below.');
          setPermissionGuideReason(reason);
        } else {
          setLocationFilterError('Unable to detect GPS location. Try picking a city.');
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  const handleSearchFilterLocations = async () => {
    const q = locationFilterSearch.trim();
    if (!q) return;
    setLocationFilterError(null);
    setIsSearchingFilterCity(true);
    try {
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), 5000);
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
          q
        )}&limit=5&addressdetails=1`,
        {
          signal: controller.signal,
          headers: { Accept: 'application/json' },
        }
      );
      window.clearTimeout(timer);
      if (!res.ok) throw new Error('Search failed');
      const results = (await res.json()) as Array<{
        display_name?: string;
        address?: Record<string, string>;
      }>;
      const mapped = results
        .map((r) => {
          const addr = r.address || {};
          const cityPart =
            addr.city ||
            addr.town ||
            addr.village ||
            addr.suburb ||
            addr.state_district ||
            addr.state ||
            r.display_name?.split(',')[0]?.trim();
          const statePart = addr.state || addr.country || '';
          if (!cityPart) return null;
          return statePart && statePart !== cityPart ? `${cityPart}, ${statePart}` : cityPart;
        })
        .filter((x): x is string => Boolean(x));
      setLocationApiResults(Array.from(new Set(mapped)));
    } catch {
      setLocationApiResults([]);
    } finally {
      setIsSearchingFilterCity(false);
    }
  };

  // Mini cropper pointer move/up listeners
  useEffect(() => {
    if (!isCropping) return;
    const onPointerMove = (e: PointerEvent) => {
      const drag = cropDragRef.current;
      const stage = cropStageRef.current;
      if (!drag || !stage) return;
      const rect = stage.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const dx = (e.clientX - drag.startX) / rect.width;
      const dy = (e.clientY - drag.startY) / rect.height;
      const o = drag.origBox;
      const minSize = 0.2;
      let nextX = o.x;
      let nextY = o.y;
      let nextW = o.w;
      let nextH = o.h;

      if (drag.handle === 'move') {
        nextX = Math.max(0, Math.min(1 - o.w, o.x + dx));
        nextY = Math.max(0, Math.min(1 - o.h, o.y + dy));
      } else {
        if (drag.handle.includes('l')) {
          const left = Math.max(0, Math.min(o.x + o.w - minSize, o.x + dx));
          nextW = o.w + (o.x - left);
          nextX = left;
        }
        if (drag.handle.includes('r')) {
          nextW = Math.max(minSize, Math.min(1 - o.x, o.w + dx));
        }
        if (drag.handle.includes('t')) {
          const top = Math.max(0, Math.min(o.y + o.h - minSize, o.y + dy));
          nextH = o.h + (o.y - top);
          nextY = top;
        }
        if (drag.handle.includes('b')) {
          nextH = Math.max(minSize, Math.min(1 - o.y, o.h + dy));
        }

        if (cropAspect !== 'free') {
          const targetRatio =
            cropAspect === '1:1' ? 1 : cropAspect === '16:9' ? 16 / 9 : 4 / 3;
          const normRatio = targetRatio / Math.max(0.25, cropStageAspect);
          nextH = Math.min(1 - nextY, Math.max(minSize, nextW / normRatio));
          nextW = Math.min(1 - nextX, nextH * normRatio);
        }
      }

      setCropBox({
        x: Number(nextX.toFixed(4)),
        y: Number(nextY.toFixed(4)),
        w: Number(nextW.toFixed(4)),
        h: Number(nextH.toFixed(4)),
      });
    };

    const onPointerUp = () => {
      cropDragRef.current = null;
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, [isCropping, cropAspect, cropStageAspect]);

  // Lock background page scroll while Sell Item modal is open
  useEffect(() => {
    if (!isCreating) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isCreating]);

  const handleOpenProductModal = (item: MarketItem, initialSlide = 0) => {
    const photos = getMarketPhotoList(item);
    const clampedSlide = Math.max(0, Math.min(Math.max(0, photos.length - 1), initialSlide));
    setDetailSlideIndex(clampedSlide);
    setSelectedProduct(item);
  };

  const handleOpenCreateModal = () => {
    setError(null);
    setIsCropping(false);
    setCity((prev) => prev || currentUserCity?.trim() || '');
    setIsCreating(true);
  };

  const handleCloseCreateModal = () => {
    setIsCropping(false);
    setIsCreating(false);
    setError(null);
  };

  const handleFilesChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (selectedFiles.length === 0) return;

    const validImages: File[] = [];
    for (const file of selectedFiles) {
      if (!file.type.startsWith('image/')) {
        setError(t.common.photoOnly);
        continue;
      }
      if (file.size > 15 * 1024 * 1024) {
        setError(t.common.photoTooLarge);
        continue;
      }
      validImages.push(file);
    }

    if (validImages.length === 0) return;

    const remainingSlots = Math.max(0, MAX_MARKET_PHOTOS - draftPhotos.length);
    if (remainingSlots <= 0) {
      setError(t.market.maxPhotosToast(MAX_MARKET_PHOTOS));
      return;
    }

    const acceptedFiles = validImages.slice(0, remainingSlots);
    if (validImages.length > remainingSlots) {
      setError(t.market.maxPhotosToast(MAX_MARKET_PHOTOS));
    } else {
      setError(null);
    }

    setIsProcessingImage(true);
    try {
      const processedPhotos: DraftMarketPhoto[] = await Promise.all(
        acceptedFiles.map(async (file, idx) => {
          const originalDataUrl = await readFileAsDataUrl(file);
          let displayUrl = originalDataUrl;
          try {
            displayUrl = await renderMarketplaceImage(originalDataUrl, { isHd });
          } catch {
            displayUrl = originalDataUrl;
          }
          return {
            id: `draft-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
            rawUrl: originalDataUrl,
            displayUrl,
            hasError: false,
          };
        })
      );

      setDraftPhotos((prev) => {
        const nextList = [...prev, ...processedPhotos].slice(0, MAX_MARKET_PHOTOS);
        setActiveDraftIndex(prev.length);
        return nextList;
      });
      setIsCropping(false);
    } catch {
      setError(t.market.imageUnavailable);
    } finally {
      setIsProcessingImage(false);
    }
  };

  const handleRemoveDraftPhoto = (idxToRemove: number) => {
    setDraftPhotos((prev) => {
      const next = prev.filter((_, idx) => idx !== idxToRemove);
      setActiveDraftIndex((curr) => {
        if (next.length === 0) return 0;
        if (curr >= next.length) return next.length - 1;
        if (curr > idxToRemove) return curr - 1;
        return curr;
      });
      if (next.length === 0 || cropTargetIndex === idxToRemove) {
        setIsCropping(false);
        setCropWorkingUrl(null);
      }
      return next;
    });
    if (error === t.market.maxPhotosToast(MAX_MARKET_PHOTOS)) {
      setError(null);
    }
  };

  const handleToggleHdQuality = async () => {
    const nextHd = !isHd;
    setIsHd(nextHd);
    if (draftPhotos.length === 0) return;

    setIsProcessingImage(true);
    try {
      const updated = await Promise.all(
        draftPhotos.map(async (photo) => {
          try {
            const rendered = await renderMarketplaceImage(photo.rawUrl, {
              isHd: nextHd,
            });
            return { ...photo, displayUrl: rendered, hasError: false };
          } catch {
            return photo;
          }
        })
      );
      setDraftPhotos(updated);
    } finally {
      setIsProcessingImage(false);
    }
  };

  const handleOpenCropper = (targetIdx = activeDraftIndex) => {
    const target = draftPhotos[targetIdx];
    if (!target) return;
    const source = target.rawUrl || target.displayUrl;
    setCropTargetIndex(targetIdx);
    setCropWorkingUrl(source);
    setCropAspect('free');
    setCropBox(DEFAULT_CROP_BOX);
    void loadImageElement(source)
      .then((img) => {
        if (img.naturalWidth && img.naturalHeight) {
          setCropStageAspect(img.naturalWidth / img.naturalHeight);
        }
      })
      .catch(() => {
        setCropStageAspect(4 / 3);
      });
    setIsCropping(true);
  };

  const handleSelectAspect = (preset: CropAspectPreset) => {
    setCropAspect(preset);
    setCropBox(fitAspectCropBox(preset, cropStageAspect));
  };

  const handleRotateCrop = async () => {
    const fallbackPhoto = draftPhotos[cropTargetIndex];
    const source =
      cropWorkingUrl || fallbackPhoto?.rawUrl || fallbackPhoto?.displayUrl;
    if (!source) return;
    try {
      setIsProcessingImage(true);
      const rotated = await renderMarketplaceImage(source, {
        rotationDeg: 90,
        isHd: true,
      });
      const nextAspect = 1 / Math.max(0.25, cropStageAspect);
      setCropWorkingUrl(rotated);
      setCropStageAspect(nextAspect);
      setCropBox(fitAspectCropBox(cropAspect, nextAspect));
    } catch {
      setError(t.market.imageUnavailable);
    } finally {
      setIsProcessingImage(false);
    }
  };

  const handleApplyCrop = async () => {
    const fallbackPhoto = draftPhotos[cropTargetIndex];
    const source =
      cropWorkingUrl || fallbackPhoto?.rawUrl || fallbackPhoto?.displayUrl;
    if (!source) return;
    try {
      setIsProcessingImage(true);
      const croppedUrl = await renderMarketplaceImage(source, {
        cropRect: cropBox,
        isHd,
      });
      setDraftPhotos((prev) =>
        prev.map((photo, idx) =>
          idx === cropTargetIndex
            ? {
                ...photo,
                rawUrl: croppedUrl,
                displayUrl: croppedUrl,
                hasError: false,
              }
            : photo
        )
      );
      setCropWorkingUrl(null);
      setIsCropping(false);
    } catch {
      setError(t.market.imageUnavailable);
    } finally {
      setIsProcessingImage(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isProcessingImage) return;
    const trimmedTitle = title.trim();
    const trimmedDescription = description.trim();
    const numericPrice = Number(price);
    const trimmedCity = city.trim();

    if (draftPhotos.length === 0) {
      setError(t.market.photoRequired);
      return;
    }
    if (!trimmedTitle) {
      setError(t.market.itemTitleRequired);
      return;
    }
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      setError(t.market.priceRequired);
      return;
    }
    if (!trimmedCity) {
      setError(t.market.cityRequired);
      return;
    }

    setIsProcessingImage(true);
    let finalUrls: string[] = [];
    try {
      finalUrls = await Promise.all(
        draftPhotos.map(async (photo) => {
          const src = photo.displayUrl;
          if (src.startsWith('idb://')) return src;
          if (src.startsWith('data:')) {
            const id = await saveDataUrlToIndexedDB(src, 'image');
            return id ? `idb://${id}` : src;
          }
          return src;
        })
      );
    } finally {
      setIsProcessingImage(false);
    }

    onAddListing({
      title: trimmedTitle,
      description: trimmedDescription || undefined,
      price: Math.round(numericPrice),
      city: trimmedCity,
      coords: itemCoords,
      category: MARKET_CATEGORY_LABELS[category],
      brand: brand.trim() || undefined,
      condition: condition.trim() || 'Like New',
      image: finalUrls[0],
      images: finalUrls,
      isHd,
    });

    setTitle('');
    setDescription('');
    setPrice('');
    setCity(currentUserCity?.trim() || '');
    setItemCoords(undefined);
    setBrand('');
    setCondition('Like New');
    setCategory('electronics');
    setDraftPhotos([]);
    setActiveDraftIndex(0);
    setIsHd(true);
    setError(null);
    setCropWorkingUrl(null);
    setIsCropping(false);
    setIsCreating(false);
  };

  const activeDraftPhoto = draftPhotos[activeDraftIndex] ?? draftPhotos[0] ?? null;
  const cropFallbackPhoto = draftPhotos[cropTargetIndex];
  const cropSource =
    cropWorkingUrl || cropFallbackPhoto?.rawUrl || cropFallbackPhoto?.displayUrl || '';

  const activeLightboxUrl =
    selectedProductPhotos[lightboxIndex] ?? selectedProductPhotos[0] ?? '';

  const switchLightboxPhoto = (nextIdx: number) => {
    if (selectedProductPhotos.length === 0) return;
    const clamped =
      ((nextIdx % selectedProductPhotos.length) + selectedProductPhotos.length) %
      selectedProductPhotos.length;
    setLightboxIndex(clamped);
    setLightboxZoom(1);
    setLightboxPan({ x: 0, y: 0 });
  };

  return (
    <>
      <section aria-label={t.market.sectionLabel} className="space-y-4">
        {openMenuId !== null && (
          <div
            aria-hidden="true"
            data-overlay-backdrop="true"
            data-no-tab-swipe="true"
            onMouseDown={(e) => e.stopPropagation()}
            onMouseUp={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
            onPointerUp={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            onTouchEnd={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setOpenMenuId(null);
              setConfirmDeleteId(null);
            }}
            className="fixed inset-0 z-40 bg-transparent"
          />
        )}
        <div className="bg-white dark:bg-[#111113] border border-zinc-300 dark:border-[#303038] shadow-sm rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-[#E4E6EB]">
                {t.market.title}
              </h2>
              <p className="text-xs text-slate-500 dark:text-[#B0B3B8] mt-0.5 tabular-nums">
                {t.market.availableCount(visibleItems.length)}
              </p>
            </div>

            <button
              type="button"
              data-no-tab-swipe="true"
              onClick={(e) => {
                e.stopPropagation();
                handleOpenCreateModal();
              }}
              className="relative z-10 min-h-[44px] px-4 py-2 rounded-xl btn-royal-glow text-sm font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 touch-manipulation"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>{t.market.sellBtn}</span>
            </button>
          </div>

          {/* Dedicated Smart Marketplace Search Bar + Compact Location Filter Pill */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2" data-no-tab-swipe="true">
            <div className="relative flex-1 flex items-center min-w-0">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 w-4 h-4 text-slate-400 dark:text-[#8A8D91]"
              />
              <input
                type="text"
                value={localSearchQuery}
                onChange={(e) => setLocalSearchQuery(e.target.value)}
                placeholder="Search products, brands, bikes, mobiles, clothes, or city..."
                aria-label="Search marketplace products"
                className="w-full min-h-[44px] pl-10 pr-11 py-2 rounded-full bg-slate-100 dark:bg-[#1B1B1F] border border-slate-200/80 dark:border-[#2A2A32] text-sm text-slate-900 dark:text-[#E4E6EB] placeholder:text-slate-500 dark:placeholder:text-[#8A8D91] focus:outline-none focus:ring-2 focus:ring-[#1877F2]/35 focus:border-[#1877F2] transition-all"
              />
              {localSearchQuery.length > 0 && (
                <button
                  type="button"
                  onClick={() => setLocalSearchQuery('')}
                  aria-label="Clear marketplace search"
                  className="absolute right-1.5 min-h-[36px] min-w-[36px] rounded-full text-slate-500 dark:text-[#B0B3B8] hover:bg-slate-200/80 dark:hover:bg-[#2A2A32] flex items-center justify-center cursor-pointer transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                setLocationFilterSearch('');
                setLocationApiResults([]);
                setLocationFilterError(null);
                setIsLocationFilterModalOpen(true);
              }}
              aria-label="Filter marketplace by location"
              className={`min-h-[44px] px-3.5 py-2 rounded-full border text-xs font-semibold inline-flex items-center justify-between sm:justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-all max-w-full sm:max-w-[220px] ${
                selectedLocationFilter
                  ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-200 dark:border-blue-800 text-[#1877F2] dark:text-[#60A5FA]'
                  : 'bg-slate-100 dark:bg-[#1B1B1F] border-slate-200/80 dark:border-[#2A2A32] text-slate-700 dark:text-[#E4E6EB] hover:bg-slate-200/70 dark:hover:bg-[#2A2A32]'
              }`}
            >
              <span className="inline-flex items-center gap-1.5 min-w-0">
                <MapPin className="w-3.5 h-3.5 text-[#1877F2] dark:text-[#60A5FA] shrink-0" />
                <span className="truncate">
                  {selectedLocationFilter || 'All Locations'}
                </span>
              </span>
              <ChevronDown className="w-3.5 h-3.5 opacity-70 shrink-0" />
            </button>
          </div>

          {/* Scrollable Category Filter Pills */}
          <div
            data-no-tab-swipe="true"
            role="group"
            aria-label="Marketplace categories"
            className="flex items-center gap-1.5 overflow-x-auto pb-0.5 [&::-webkit-scrollbar]:hidden"
            style={{ scrollbarWidth: 'none' }}
          >
            {MARKET_CATEGORY_KEYS.map((catKey) => {
              const active = selectedCategory === catKey;
              return (
                <button
                  key={catKey}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedCategory(catKey)}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'btn-royal-glow'
                      : 'border border-slate-200/80 dark:border-[#2A2A32] bg-slate-50 dark:bg-[#1B1B1F] text-slate-700 dark:text-[#E4E6EB] hover:bg-slate-200/70 dark:hover:bg-[#2A2A32]'
                  }`}
                >
                  {MARKET_CATEGORY_LABELS[catKey]}
                </button>
              );
            })}
          </div>
        </div>

        {visibleItems.length === 0 ? (
          <div className="bg-white dark:bg-[#111113] border border-zinc-300 dark:border-[#303038] shadow-sm rounded-2xl p-8 text-center space-y-3">
            <ShoppingBag className="w-7 h-7 text-slate-300 dark:text-slate-600 mx-auto" />
            <p className="text-sm text-slate-600 dark:text-[#B0B3B8]">
              {combinedMarketQuery
                ? t.market.noSearchItems(combinedMarketQuery)
                : selectedLocationFilter
                  ? `No items found in ${selectedLocationFilter}`
                  : t.market.noItemsInCategory}
            </p>
            {(localSearchQuery || selectedCategory !== 'all' || selectedLocationFilter) && (
              <button
                type="button"
                onClick={() => {
                  setLocalSearchQuery('');
                  setSelectedCategory('all');
                  setSelectedLocationFilter('');
                }}
                className="min-h-[40px] px-4 py-2 rounded-xl btn-royal-glow text-xs font-semibold cursor-pointer"
              >
                Show All Listings
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {visibleItems.map((item) => {
              const isOwner = item.seller === currentUserName;
              const isMenuOpen = openMenuId === item.id;
              const isConfirming = confirmDeleteId === item.id;
              const sellerAvatarUrl = resolveSellerAvatar(item);

              return (
                <article
                  key={item.id}
                  data-market-item-id={item.id}
                  className={`relative bg-white dark:bg-[#111113] border rounded-2xl overflow-visible flex flex-col justify-between transition-all shadow-sm hover:shadow-md ${
                    highlightedItemId === item.id
                      ? 'border-[#1877F2] ring-2 ring-[#1877F2] shadow-lg shadow-blue-500/20'
                      : 'border-zinc-300 dark:border-[#303038]'
                  }`}
                >
                  {/* 1. Clean Post-Style Seller Header Directly ABOVE the Product Photo */}
                  <div className="px-3.5 py-2.5 flex items-center justify-between gap-2 border-b border-slate-100 dark:border-[#242429] rounded-t-2xl">
                    <button
                      type="button"
                      onClick={() =>
                        setSellerDpTarget({
                          name: item.seller,
                          avatarUrl: sellerAvatarUrl,
                        })
                      }
                      aria-label={t.market.sellerProfilePhotoAria(item.seller)}
                      className="min-h-[40px] flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer group/dp"
                    >
                      <UserAvatar
                        name={item.seller}
                        avatarUrl={sellerAvatarUrl}
                        sizeClass="w-[38px] h-[38px]"
                        textClass="text-xs"
                        className="ring-1 ring-slate-200 dark:ring-[#2A2A30] group-hover/dp:ring-2 group-hover/dp:ring-[#1877F2] transition-all"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-[#E4E6EB] truncate">
                          {item.seller}
                          <span className="font-normal text-slate-500 dark:text-[#B0B3B8]">
                            {' '}
                            · {item.city}
                          </span>
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-[#B0B3B8] truncate">
                          {item.time}
                        </p>
                      </div>
                    </button>

                    {/* Top-Right 3-Dot Action Menu */}
                    <div
                      className={`relative shrink-0 ${isMenuOpen ? 'z-50' : ''}`}
                      data-market-card-menu={item.id}
                    >
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setConfirmDeleteId(null);
                          setOpenMenuId((curr) => (curr === item.id ? null : item.id));
                        }}
                        aria-label="Listing options"
                        aria-expanded={isMenuOpen}
                        aria-haspopup="menu"
                        className="min-h-[38px] min-w-[38px] rounded-full text-slate-500 dark:text-[#B0B3B8] hover:bg-slate-100 dark:hover:bg-[#1B1B1F] hover:text-slate-900 dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <MoreVertical className="w-4 h-4" />
                      </button>

                      {isMenuOpen && (
                        <div
                          role="menu"
                          aria-label="Listing options menu"
                          onClick={(e) => e.stopPropagation()}
                          className="absolute right-0 top-10 z-50 w-48 bg-white dark:bg-[#161619] rounded-xl shadow-lg border border-zinc-200 dark:border-[#303038] py-1.5 overflow-hidden"
                        >
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setOpenMenuId(null);
                              setSellerProfileTarget({
                                name: item.seller,
                                avatarUrl: sellerAvatarUrl,
                                city: item.city,
                              });
                            }}
                            className="w-full px-3.5 py-2.5 text-left text-xs sm:text-sm font-medium text-slate-800 dark:text-[#E4E6EB] hover:bg-slate-50 dark:hover:bg-[#242429] flex items-center gap-2.5 transition-colors cursor-pointer"
                          >
                            <UserIcon className="w-4 h-4 text-slate-500 dark:text-[#B0B3B8] shrink-0" />
                            <span>Seller Profile</span>
                          </button>

                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setOpenMenuId(null);
                              handleOpenProductModal(item, 0);
                            }}
                            className="w-full px-3.5 py-2.5 text-left text-xs sm:text-sm font-medium text-slate-800 dark:text-[#E4E6EB] hover:bg-slate-50 dark:hover:bg-[#242429] flex items-center gap-2.5 transition-colors cursor-pointer"
                          >
                            <Info className="w-4 h-4 text-slate-500 dark:text-[#B0B3B8] shrink-0" />
                            <span>Product Details</span>
                          </button>

                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setOpenMenuId(null);
                              shareSheet?.openMarketShareSheet(item);
                            }}
                            className="w-full px-3.5 py-2.5 text-left text-xs sm:text-sm font-medium text-slate-800 dark:text-[#E4E6EB] hover:bg-slate-50 dark:hover:bg-[#242429] flex items-center gap-2.5 transition-colors cursor-pointer"
                          >
                            <Share2 className="w-4 h-4 text-[#1877F2] dark:text-[#60A5FA] shrink-0" />
                            <span>Share Listing</span>
                          </button>

                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setOpenMenuId(null);
                              void handleSaveProductImage(item);
                            }}
                            className="w-full px-3.5 py-2.5 text-left text-xs sm:text-sm font-medium text-slate-800 dark:text-[#E4E6EB] hover:bg-slate-50 dark:hover:bg-[#242429] flex items-center gap-2.5 transition-colors cursor-pointer"
                          >
                            <Download className="w-4 h-4 text-slate-500 dark:text-[#B0B3B8] shrink-0" />
                            <span>Save Image</span>
                          </button>

                          {isOwner && (
                            <>
                              <div className="my-1 border-t border-zinc-100 dark:border-[#242429]" />
                              {isConfirming ? (
                                <div className="px-3 py-1.5 flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenMenuId(null);
                                      setConfirmDeleteId(null);
                                      onDeleteListing(item.id);
                                    }}
                                    className="flex-1 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer"
                                  >
                                    Confirm
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-[#242429] text-slate-700 dark:text-[#E4E6EB] text-xs font-medium cursor-pointer"
                                  >
                                    {t.common.cancelShort}
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={() => setConfirmDeleteId(item.id)}
                                  className="w-full px-3.5 py-2.5 text-left text-xs sm:text-sm font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 flex items-center gap-2.5 transition-colors cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4 shrink-0" />
                                  <span>{t.common.delete}</span>
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* 2. Product Photo Gallery Carousel (Vertical Scroll Unblocked) */}
                  <MarketCardCarousel
                    item={item}
                    onOpenProduct={(slideIdx) => handleOpenProductModal(item, slideIdx)}
                  />

                  {/* 3. Minimal Card Footer: Price + Share + Vibrant Message Seller Button */}
                  <div className="px-3.5 pt-3 pb-3.5 space-y-2.5 rounded-b-2xl">
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => handleOpenProductModal(item, 0)}
                        className="text-left cursor-pointer group/price min-w-0"
                      >
                        <p className="font-display text-xl font-extrabold text-[#1877F2] dark:text-[#60A5FA] tabular-nums group-hover/price:underline truncate">
                          {formatINR(item.price)}
                        </p>
                      </button>

                      {shareSheet && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            shareSheet.openMarketShareSheet(item);
                          }}
                          aria-label={`Share ${item.title}`}
                          title="Share"
                          className="min-h-[36px] min-w-[36px] rounded-xl bg-slate-100 hover:bg-blue-50 dark:bg-[#1B1B1F] dark:hover:bg-blue-950/40 text-slate-600 hover:text-[#1877F2] dark:text-[#B0B3B8] dark:hover:text-[#60A5FA] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                        >
                          <Share2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => onContactSeller(item)}
                      className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-sm font-bold shadow-md shadow-blue-500/20 flex items-center justify-center gap-2 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
                    >
                      <MessageCircle className="w-5 h-5 shrink-0" />
                      <span>Message Seller</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Product Photo & Detail Viewer Modal */}
      {selectedProduct &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={selectedProduct.title}
            style={{ zIndex: 10005 }}
            className="fixed inset-0 z-[10005] flex items-end sm:items-center justify-center p-0 sm:p-4"
          >
            <div
              onClick={(e) => {
                e.stopPropagation();
                setSelectedProduct(null);
              }}
              aria-hidden="true"
              className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm"
            />
            <div
              onClick={(e) => e.stopPropagation()}
              style={{ zIndex: 10 }}
              className="relative z-10 w-full max-w-lg max-h-[92dvh] bg-white dark:bg-[#111113] rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-[#242429] shadow-2xl flex flex-col overflow-hidden"
            >
              {/* Top Header */}
              <div className="shrink-0 px-4 py-3 border-b border-slate-100 dark:border-[#242429] flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-[#1B1B1F] text-xs font-semibold text-slate-700 dark:text-[#E4E6EB] truncate">
                    {selectedProduct.category}
                  </span>
                  {selectedProduct.isHd && (
                    <span className="px-2 py-0.5 rounded-md bg-[#1877F2]/12 text-[#1877F2] dark:text-[#60A5FA] text-[11px] font-extrabold tracking-wide">
                      {t.market.hdBadge}
                    </span>
                  )}
                  {selectedProductPhotos.length > 1 && (
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-[#1B1B1F] text-[11px] font-bold text-slate-600 dark:text-[#B0B3B8] tabular-nums">
                      {detailSlideIndex + 1}/{selectedProductPhotos.length}
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedProduct(null)}
                  aria-label={t.common.close}
                  className="min-h-[40px] min-w-[40px] rounded-xl text-slate-500 dark:text-[#B0B3B8] hover:bg-slate-100 dark:hover:bg-[#1B1B1F] flex items-center justify-center cursor-pointer shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Scrollable Body */}
              <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
                {/* Seller Row Above Photo in Detail Modal */}
                <div className="px-4 py-2.5 flex items-center justify-between gap-3 border-b border-slate-100 dark:border-[#242429]">
                  <button
                    type="button"
                    onClick={() =>
                      setSellerDpTarget({
                        name: selectedProduct.seller,
                        avatarUrl: resolveSellerAvatar(selectedProduct),
                      })
                    }
                    aria-label={t.market.sellerProfilePhotoAria(selectedProduct.seller)}
                    className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer group"
                  >
                    <UserAvatar
                      name={selectedProduct.seller}
                      avatarUrl={resolveSellerAvatar(selectedProduct)}
                      sizeClass="w-[38px] h-[38px]"
                      textClass="text-xs"
                      className="ring-1 ring-slate-200 dark:ring-[#2A2A30] group-hover:ring-2 group-hover:ring-[#1877F2] transition-all"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 dark:text-[#E4E6EB] truncate">
                        {selectedProduct.seller}
                        <span className="font-normal text-xs text-slate-500 dark:text-[#B0B3B8]">
                          {' '}
                          · {selectedProduct.city}
                        </span>
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-[#B0B3B8]">
                        {selectedProduct.time}
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-[#B0B3B8] shrink-0">
                    <MapPin className="w-3.5 h-3.5 text-[#1877F2] shrink-0" />
                    <span>{selectedProduct.city}</span>
                  </div>
                </div>

                {/* Swipeable High-Resolution Multi-Photo Stage (Vertical Scroll Unblocked) */}
                <div className="relative w-full bg-slate-950 overflow-hidden group">
                  <div
                    ref={detailCarouselRef}
                    data-no-tab-swipe="true"
                    onScroll={(e) => {
                      const el = e.currentTarget;
                      const idx = Math.round(el.scrollLeft / Math.max(1, el.clientWidth));
                      if (
                        idx !== detailSlideIndex &&
                        idx >= 0 &&
                        idx < selectedProductPhotos.length
                      ) {
                        setDetailSlideIndex(idx);
                      }
                    }}
                    style={{
                      touchAction: 'pan-x pan-y',
                      WebkitOverflowScrolling: 'touch',
                      scrollbarWidth: 'none',
                    }}
                    className="w-full flex overflow-x-auto snap-x snap-mandatory scroll-smooth [&::-webkit-scrollbar]:hidden"
                  >
                    {selectedProductPhotos.map((photoUrl, idx) => (
                      <button
                        key={`detail-slide-${idx}`}
                        type="button"
                        onPointerDown={(e) => {
                          detailPointerOriginRef.current = { x: e.clientX, y: e.clientY };
                          detailDidDragRef.current = false;
                        }}
                        onPointerMove={(e) => {
                          const orig = detailPointerOriginRef.current;
                          if (!orig) return;
                          if (
                            Math.abs(e.clientX - orig.x) > 8 ||
                            Math.abs(e.clientY - orig.y) > 8
                          ) {
                            detailDidDragRef.current = true;
                          }
                        }}
                        onPointerUp={() => {
                          detailPointerOriginRef.current = null;
                        }}
                        onPointerCancel={() => {
                          detailPointerOriginRef.current = null;
                          detailDidDragRef.current = false;
                        }}
                        onClick={() => {
                          if (detailDidDragRef.current) {
                            detailDidDragRef.current = false;
                            return;
                          }
                          setLightboxIndex(idx);
                          setIsLightboxOpen(true);
                        }}
                        aria-label={t.market.tapToZoomHint}
                        style={{ touchAction: 'pan-x pan-y' }}
                        className="w-full shrink-0 snap-center flex items-center justify-center cursor-zoom-in"
                      >
                        <ResilientImage
                          src={photoUrl}
                          alt={`${selectedProduct.title} (${idx + 1}/${selectedProductPhotos.length})`}
                          variant="full"
                          priority="high"
                          fallbackLabel={t.market.imageUnavailable}
                          className="w-full max-h-[340px] min-h-[220px] object-contain pointer-events-none select-none"
                        />
                      </button>
                    ))}
                  </div>

                  {selectedProductPhotos.length > 1 && detailSlideIndex > 0 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        const next = detailSlideIndex - 1;
                        setDetailSlideIndex(next);
                        const el = detailCarouselRef.current;
                        if (el) {
                          el.scrollTo({
                            left: next * el.clientWidth,
                            behavior: 'smooth',
                          });
                        }
                      }}
                      aria-label="Previous photo"
                      className="absolute left-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/55 hover:bg-black/80 text-white flex items-center justify-center cursor-pointer"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                  )}

                  {selectedProductPhotos.length > 1 &&
                    detailSlideIndex < selectedProductPhotos.length - 1 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          const next = detailSlideIndex + 1;
                          setDetailSlideIndex(next);
                          const el = detailCarouselRef.current;
                          if (el) {
                            el.scrollTo({
                              left: next * el.clientWidth,
                              behavior: 'smooth',
                            });
                          }
                        }}
                        aria-label="Next photo"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/55 hover:bg-black/80 text-white flex items-center justify-center cursor-pointer"
                      >
                        <ChevronRight className="w-5 h-5" />
                      </button>
                    )}

                  {selectedProductPhotos.length > 1 && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute bottom-3 left-3 flex items-center gap-1.5"
                    >
                      {selectedProductPhotos.map((_, idx) => (
                        <span
                          key={idx}
                          className={`h-1.5 rounded-full transition-all ${
                            idx === detailSlideIndex
                              ? 'w-4 bg-white'
                              : 'w-1.5 bg-white/55'
                          }`}
                        />
                      ))}
                    </div>
                  )}

                  <span className="pointer-events-none absolute bottom-3 right-3 px-2.5 py-1.5 rounded-full bg-black/65 backdrop-blur-xs text-white text-[11px] font-semibold inline-flex items-center gap-1.5 border border-white/20 shadow-sm">
                    <ZoomIn className="w-3.5 h-3.5" />
                    <span>{t.market.tapToZoomHint}</span>
                  </span>
                </div>

                <div className="p-4 sm:p-5 space-y-3">
                  <div className="flex items-baseline justify-between gap-3 flex-wrap">
                    <p className="font-display text-2xl font-extrabold text-[#1877F2] dark:text-[#60A5FA] tabular-nums">
                      {formatINR(selectedProduct.price)}
                    </p>
                    <p className="text-xs font-semibold text-slate-600 dark:text-[#B0B3B8]">
                      {[
                        selectedProduct.condition || 'Good',
                        selectedProduct.brand,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>

                  <h3 className="font-display text-lg font-bold text-slate-900 dark:text-[#E4E6EB] leading-snug">
                    {selectedProduct.title}
                  </h3>

                  {/* Full Product Details Metadata Chips */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 dark:bg-[#1B1B1F] border border-zinc-200/80 dark:border-[#242429] text-xs font-medium text-slate-700 dark:text-[#E4E6EB]">
                      <Tag className="w-3 h-3 text-[#1877F2] shrink-0" />
                      <span>{selectedProduct.category}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 dark:bg-[#1B1B1F] border border-zinc-200/80 dark:border-[#242429] text-xs font-medium text-slate-700 dark:text-[#E4E6EB]">
                      <Sparkles className="w-3 h-3 text-amber-500 shrink-0" />
                      <span>{selectedProduct.condition || 'Good'}</span>
                    </span>
                    {selectedProduct.brand && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 dark:bg-[#1B1B1F] border border-zinc-200/80 dark:border-[#242429] text-xs font-medium text-slate-700 dark:text-[#E4E6EB]">
                        <span>Brand: {selectedProduct.brand}</span>
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 dark:bg-[#1B1B1F] border border-zinc-200/80 dark:border-[#242429] text-xs font-medium text-slate-600 dark:text-[#B0B3B8]">
                      <Clock className="w-3 h-3 shrink-0" />
                      <span>{selectedProduct.time}</span>
                    </span>
                  </div>

                  <p className="text-sm text-slate-700 dark:text-[#E4E6EB] leading-relaxed whitespace-pre-line">
                    {selectedProduct.description || t.market.noDescription}
                  </p>

                  {/* Item Location & Interactive Map Preview */}
                  {selectedProduct.city && (
                    <div className="mt-3 p-3.5 rounded-2xl border border-zinc-200 dark:border-[#242429] bg-slate-50/70 dark:bg-[#1B1B1F]/60 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#B0B3B8]">
                            Item Location
                          </p>
                          <p className="mt-0.5 inline-flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-[#E4E6EB] max-w-full">
                            <MapPin className="w-4 h-4 text-[#1877F2] dark:text-[#60A5FA] shrink-0" />
                            <span className="truncate">{selectedProduct.city}</span>
                          </p>
                        </div>

                        <a
                          href={
                            selectedProduct.coords
                              ? `https://www.google.com/maps/dir/?api=1&destination=${selectedProduct.coords.lat},${selectedProduct.coords.lng}`
                              : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
                                  selectedProduct.city
                                )}`
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/40 dark:hover:bg-blue-950/60 text-blue-600 dark:text-blue-400 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors shrink-0"
                        >
                          <Navigation className="w-3.5 h-3.5 shrink-0" />
                          <span>Get Directions</span>
                        </a>
                      </div>

                      <MarketItemMapPreview
                        city={selectedProduct.city}
                        coords={selectedProduct.coords}
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Action Footer */}
              <div className="shrink-0 px-4 py-3 border-t border-slate-100 dark:border-[#242429] bg-white dark:bg-[#111113] flex items-center gap-2.5">
                {(selectedProduct.seller === currentUserName || isAdmin) && (
                  <button
                    type="button"
                    onClick={() => {
                      const targetId = selectedProduct.id;
                      setSelectedProduct(null);
                      onDeleteListing(targetId);
                    }}
                    aria-label={t.market.deleteListingAria}
                    className="min-h-[44px] min-w-[44px] px-3 rounded-xl bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-950/60 text-red-600 dark:text-red-400 flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}

                {shareSheet && (
                  <button
                    type="button"
                    onClick={() => {
                      const target = selectedProduct;
                      shareSheet.openMarketShareSheet(target);
                    }}
                    aria-label={`Share ${selectedProduct.title}`}
                    className="min-h-[44px] px-3.5 rounded-xl bg-slate-100 dark:bg-[#1B1B1F] hover:bg-slate-200 dark:hover:bg-[#242429] text-slate-700 dark:text-[#E4E6EB] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Share2 className="w-4 h-4 shrink-0" />
                    <span>{t.postCard.share}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    const target = selectedProduct;
                    setSelectedProduct(null);
                    onContactSeller(target);
                  }}
                  className="flex-1 min-h-[44px] px-5 py-2.5 rounded-xl btn-royal-glow text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" />
                  <span>Message Seller</span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Strictly Isolated Full-Screen Seller DP Lightbox (DP Photo + Name + Close Only) */}
      {sellerDpTarget &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t.market.sellerProfilePhotoAria(sellerDpTarget.name)}
            onClick={() => setSellerDpTarget(null)}
            style={{ zIndex: 10006 }}
            className="fixed inset-0 z-[10006] bg-black/95 text-white flex flex-col items-center justify-center p-4"
          >
            <button
              type="button"
              onClick={() => setSellerDpTarget(null)}
              aria-label={t.lightbox.closePhoto}
              className="fixed top-4 right-4 min-h-[44px] min-w-[44px] rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer z-10"
            >
              <X className="w-5 h-5" />
            </button>

            <div
              onClick={(e) => e.stopPropagation()}
              className="flex flex-col items-center justify-center gap-5 max-w-sm w-full text-center"
            >
              {sellerDpTarget.avatarUrl ? (
                <div className="w-64 h-64 sm:w-80 sm:h-80 rounded-full overflow-hidden border-4 border-white/20 shadow-2xl bg-[#111113]">
                  <ResilientImage
                    src={sellerDpTarget.avatarUrl}
                    alt={sellerDpTarget.name}
                    variant="full"
                    priority="high"
                    fallbackLabel={sellerDpTarget.name}
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <UserAvatar
                  name={sellerDpTarget.name}
                  avatarUrl={null}
                  sizeClass="w-48 h-48 sm:w-56 sm:h-56"
                  textClass="text-6xl"
                  className="border-4 border-white/20 shadow-2xl"
                />
              )}

              <h4 className="font-display text-xl font-bold text-white tracking-tight">
                {sellerDpTarget.name}
              </h4>
            </div>
          </div>,
          document.body
        )}

      {/* Full-Screen Swipeable Multi-Photo Zoom Gallery */}
      {isLightboxOpen &&
        selectedProduct &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={selectedProduct.title}
            onClick={() => setIsLightboxOpen(false)}
            style={{ zIndex: 10007 }}
            className="fixed inset-0 z-[10007] bg-black/95 text-white flex flex-col justify-between p-3 sm:p-5 select-none"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="max-w-5xl w-full mx-auto flex items-center justify-between gap-2 z-20"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-bold text-white truncate">
                    {selectedProduct.title}
                  </p>
                  {selectedProductPhotos.length > 1 && (
                    <span className="px-2 py-0.5 rounded-full bg-white/15 text-[11px] font-bold tabular-nums shrink-0">
                      {lightboxIndex + 1}/{selectedProductPhotos.length}
                    </span>
                  )}
                </div>
                <p className="text-xs text-white/70 tabular-nums">
                  {formatINR(selectedProduct.price)} · {selectedProduct.seller}
                </p>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    setLightboxZoom((z) => {
                      const next = Math.max(1, Number((z - 0.5).toFixed(2)));
                      if (next === 1) setLightboxPan({ x: 0, y: 0 });
                      return next;
                    })
                  }
                  disabled={lightboxZoom <= 1}
                  aria-label="Zoom out"
                  className="min-h-[40px] min-w-[40px] rounded-full bg-white/15 hover:bg-white/25 disabled:opacity-40 text-white flex items-center justify-center cursor-pointer"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>

                <span className="min-w-[44px] text-center text-xs font-bold tabular-nums text-white/90">
                  {Math.round(lightboxZoom * 100)}%
                </span>

                <button
                  type="button"
                  onClick={() =>
                    setLightboxZoom((z) => Math.min(3, Number((z + 0.5).toFixed(2))))
                  }
                  disabled={lightboxZoom >= 3}
                  aria-label="Zoom in"
                  className="min-h-[40px] min-w-[40px] rounded-full bg-white/15 hover:bg-white/25 disabled:opacity-40 text-white flex items-center justify-center cursor-pointer"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>

                {lightboxZoom > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      setLightboxZoom(1);
                      setLightboxPan({ x: 0, y: 0 });
                    }}
                    className="min-h-[40px] px-3 rounded-full bg-white/15 hover:bg-white/25 text-xs font-semibold text-white cursor-pointer"
                  >
                    {t.market.zoomResetBtn}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setIsLightboxOpen(false)}
                  aria-label={t.lightbox.closePhoto}
                  className="min-h-[44px] min-w-[44px] rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div
              onClick={(e) => e.stopPropagation()}
              onWheel={(e) => {
                e.preventDefault();
                const delta = e.deltaY < 0 ? 0.25 : -0.25;
                setLightboxZoom((z) => {
                  const next = Math.max(1, Math.min(3, Number((z + delta).toFixed(2))));
                  if (next === 1) setLightboxPan({ x: 0, y: 0 });
                  return next;
                });
              }}
              onPointerDown={(e) => {
                if (lightboxZoom <= 1) return;
                lightboxDragRef.current = {
                  startX: e.clientX,
                  startY: e.clientY,
                  origPanX: lightboxPan.x,
                  origPanY: lightboxPan.y,
                  moved: false,
                };
              }}
              onPointerMove={(e) => {
                const drag = lightboxDragRef.current;
                if (!drag) return;
                const dx = e.clientX - drag.startX;
                const dy = e.clientY - drag.startY;
                if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
                  drag.moved = true;
                }
                setLightboxPan({
                  x: Math.max(-280, Math.min(280, drag.origPanX + dx)),
                  y: Math.max(-280, Math.min(280, drag.origPanY + dy)),
                });
              }}
              onPointerUp={() => {
                lightboxDragRef.current = null;
              }}
              onTouchStart={(e) => {
                if (e.touches.length === 2) {
                  lightboxSwipeRef.current = null;
                  const d = Math.hypot(
                    e.touches[0].clientX - e.touches[1].clientX,
                    e.touches[0].clientY - e.touches[1].clientY
                  );
                  pinchStartDistRef.current = d;
                  pinchStartZoomRef.current = lightboxZoom;
                } else if (e.touches.length === 1 && lightboxZoom === 1) {
                  lightboxSwipeRef.current = {
                    startX: e.touches[0].clientX,
                    startY: e.touches[0].clientY,
                    active: true,
                  };
                }
              }}
              onTouchMove={(e) => {
                if (e.touches.length === 2 && pinchStartDistRef.current) {
                  const d = Math.hypot(
                    e.touches[0].clientX - e.touches[1].clientX,
                    e.touches[0].clientY - e.touches[1].clientY
                  );
                  const next = Math.max(
                    1,
                    Math.min(
                      3,
                      Number(
                        ((d / pinchStartDistRef.current) * pinchStartZoomRef.current).toFixed(2)
                      )
                    )
                  );
                  setLightboxZoom(next);
                  if (next === 1) setLightboxPan({ x: 0, y: 0 });
                }
              }}
              onTouchEnd={(e) => {
                pinchStartDistRef.current = null;
                const swipe = lightboxSwipeRef.current;
                lightboxSwipeRef.current = null;
                if (
                  swipe &&
                  swipe.active &&
                  lightboxZoom === 1 &&
                  selectedProductPhotos.length > 1 &&
                  e.changedTouches.length > 0
                ) {
                  const dx = e.changedTouches[0].clientX - swipe.startX;
                  const dy = e.changedTouches[0].clientY - swipe.startY;
                  if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.15) {
                    if (dx < 0) {
                      switchLightboxPhoto(lightboxIndex + 1);
                    } else {
                      switchLightboxPhoto(lightboxIndex - 1);
                    }
                  }
                }
              }}
              onDoubleClick={() => {
                if (lightboxZoom > 1) {
                  setLightboxZoom(1);
                  setLightboxPan({ x: 0, y: 0 });
                } else {
                  setLightboxZoom(2);
                }
              }}
              className="relative flex-1 min-h-0 flex items-center justify-center overflow-hidden my-3 touch-none"
            >
              {selectedProductPhotos.length > 1 && (
                <button
                  type="button"
                  onClick={() => switchLightboxPhoto(lightboxIndex - 1)}
                  aria-label="Previous photo"
                  className="hidden sm:flex absolute left-2 z-20 min-h-[44px] min-w-[44px] rounded-full bg-white/15 hover:bg-white/25 text-white items-center justify-center cursor-pointer"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
              )}

              {lightboxFailedUrls[activeLightboxUrl] || !activeLightboxUrl ? (
                <div className="flex flex-col items-center justify-center gap-2 text-white/75 p-8 rounded-2xl bg-white/5 border border-white/10">
                  <ImageOff className="w-8 h-8" />
                  <p className="text-sm font-medium">{t.market.imageUnavailable}</p>
                </div>
              ) : (
                <MarketLightboxImage
                  src={activeLightboxUrl}
                  alt={`${selectedProduct.title} (${lightboxIndex + 1}/${selectedProductPhotos.length})`}
                  zoom={lightboxZoom}
                  pan={lightboxPan}
                  isDragging={Boolean(lightboxDragRef.current)}
                  onZoomIn={() => {
                    if (lightboxZoom === 1) {
                      setLightboxZoom(2);
                    }
                  }}
                  onFailed={() =>
                    setLightboxFailedUrls((prev) => ({
                      ...prev,
                      [activeLightboxUrl]: true,
                    }))
                  }
                />
              )}

              {selectedProductPhotos.length > 1 && (
                <button
                  type="button"
                  onClick={() => switchLightboxPhoto(lightboxIndex + 1)}
                  aria-label="Next photo"
                  className="hidden sm:flex absolute right-2 z-20 min-h-[44px] min-w-[44px] rounded-full bg-white/15 hover:bg-white/25 text-white items-center justify-center cursor-pointer"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>
              )}
            </div>

            <div
              onClick={(e) => e.stopPropagation()}
              className="max-w-3xl w-full mx-auto space-y-2 pb-1"
            >
              {selectedProductPhotos.length > 1 && (
                <div className="flex items-center justify-center gap-2 overflow-x-auto py-1">
                  {selectedProductPhotos.map((url, idx) => (
                    <button
                      key={`lb-thumb-${idx}`}
                      type="button"
                      onClick={() => switchLightboxPhoto(idx)}
                      aria-label={`${idx + 1}/${selectedProductPhotos.length}`}
                      className={`w-12 h-12 rounded-xl overflow-hidden shrink-0 border-2 transition-all cursor-pointer ${
                        idx === lightboxIndex
                          ? 'border-[#1877F2] scale-105'
                          : 'border-white/25 opacity-65 hover:opacity-100'
                      }`}
                    >
                      <ResilientImage
                        src={url}
                        alt=""
                        variant="thumb"
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}

              {selectedProduct.description && (
                <p className="text-xs sm:text-sm text-white/85 text-center line-clamp-2">
                  {selectedProduct.description}
                </p>
              )}
            </div>
          </div>,
          document.body
        )}

      {/* + Sell Item Full Modal with Gallery Upload Box & Inline 3-Control Mini Photo Editor */}
      {isCreating &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t.market.modalAria}
            data-no-tab-swipe="true"
            onClick={(e) => {
              e.stopPropagation();
              handleCloseCreateModal();
            }}
            style={{ zIndex: 10005 }}
            className="fixed inset-0 z-[10005] bg-slate-950/75 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full h-[100dvh] sm:h-auto sm:max-w-lg sm:max-h-[92dvh] bg-white dark:bg-[#111113] rounded-none sm:rounded-2xl border-0 sm:border sm:border-slate-200 dark:sm:border-[#242429] shadow-2xl flex flex-col overflow-hidden"
            >
              {/* Sticky Top Header */}
              <div className="shrink-0 px-4 sm:px-5 py-3.5 border-b border-slate-100 dark:border-[#242429] flex items-center justify-between gap-2 bg-white dark:bg-[#111113]">
                <div className="min-w-0">
                  <h3 className="font-display text-lg font-bold text-slate-900 dark:text-[#E4E6EB]">
                    {t.market.modalTitle}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-[#B0B3B8] tabular-nums">
                    {t.market.photoLimitInfo(draftPhotos.length, MAX_MARKET_PHOTOS)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCloseCreateModal}
                  aria-label={t.common.close}
                  className="min-h-[44px] min-w-[44px] rounded-xl text-slate-500 dark:text-[#B0B3B8] hover:bg-slate-100 dark:hover:bg-[#1B1B1F] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form
                onSubmit={handleSubmit}
                className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-4"
              >
                {/* Hidden Native Gallery Input (Never display:none so touch & desktop browsers always open gallery) */}
                <input
                  id={galleryInputId}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => void handleFilesChange(e)}
                  style={{
                    position: 'absolute',
                    width: 1,
                    height: 1,
                    opacity: 0,
                    overflow: 'hidden',
                    pointerEvents: 'none',
                  }}
                />

                {/* Step A: Prominent Photo Upload Box at Top of Modal */}
                {draftPhotos.length === 0 ? (
                  <label
                    htmlFor={galleryInputId}
                    className="w-full min-h-[112px] p-4 rounded-2xl border-2 border-dashed border-[#1877F2]/55 bg-[#1877F2]/5 dark:bg-[#1877F2]/10 hover:bg-[#1877F2]/10 dark:hover:bg-[#1877F2]/15 text-[#1877F2] dark:text-[#60A5FA] flex flex-col items-center justify-center gap-2 cursor-pointer transition-colors select-none text-center"
                  >
                    <span className="w-11 h-11 rounded-full bg-[#1877F2] text-white flex items-center justify-center shadow-sm">
                      <Camera className="w-5 h-5" />
                    </span>
                    <span className="text-sm font-bold">{t.market.chooseGalleryBtn}</span>
                  </label>
                ) : (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-600 dark:text-[#B0B3B8] tabular-nums">
                      {t.market.photoLimitInfo(draftPhotos.length, MAX_MARKET_PHOTOS)}
                    </span>
                    {draftPhotos.length < MAX_MARKET_PHOTOS && (
                      <label
                        htmlFor={galleryInputId}
                        className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#1877F2]/10 hover:bg-[#1877F2]/15 text-[#1877F2] dark:text-[#60A5FA] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors select-none"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{t.market.addPhotoShort}</span>
                      </label>
                    )}
                  </div>
                )}

                {/* Step B: Interactive Mini Photo Editor (Appears Immediately Once a Photo is Selected) */}
                {draftPhotos.length > 0 && (
                  <div className="p-3 rounded-2xl bg-slate-50 dark:bg-[#1B1B1F] border border-slate-200/80 dark:border-[#242429] space-y-3">
                    {/* Large Live Preview OR Inline Interactive Crop & Rotation Panel */}
                    {isCropping && cropSource ? (
                      <div className="space-y-2.5 bg-slate-950 rounded-xl p-3 text-white">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-white/90">
                            {t.market.cropModalTitle}
                          </span>
                          <span className="text-[11px] font-semibold text-white/70 tabular-nums">
                            {cropTargetIndex + 1}/{draftPhotos.length}
                          </span>
                        </div>

                        <div className="flex items-center justify-center">
                          <div
                            ref={cropStageRef}
                            style={{ aspectRatio: `${cropStageAspect}` }}
                            className="relative w-full max-h-[240px] bg-black rounded-lg overflow-hidden border border-white/15 select-none touch-none"
                          >
                            <img
                              src={cropSource}
                              alt={t.market.previewAlt}
                              className="w-full h-full object-contain pointer-events-none"
                            />

                            {/* Draggable Manual Crop Box */}
                            <div
                              onPointerDown={(e: ReactPointerEvent<HTMLDivElement>) => {
                                e.stopPropagation();
                                cropDragRef.current = {
                                  handle: 'move',
                                  startX: e.clientX,
                                  startY: e.clientY,
                                  origBox: cropBox,
                                };
                              }}
                              style={{
                                left: `${cropBox.x * 100}%`,
                                top: `${cropBox.y * 100}%`,
                                width: `${cropBox.w * 100}%`,
                                height: `${cropBox.h * 100}%`,
                                boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.58)',
                              }}
                              className="absolute border-2 border-white cursor-move touch-none"
                            >
                              <div className="pointer-events-none absolute inset-y-0 left-1/3 w-px bg-white/30" />
                              <div className="pointer-events-none absolute inset-y-0 left-2/3 w-px bg-white/30" />
                              <div className="pointer-events-none absolute inset-x-0 top-1/3 h-px bg-white/30" />
                              <div className="pointer-events-none absolute inset-x-0 top-2/3 h-px bg-white/30" />

                              {(
                                [
                                  { id: 'tl', cls: '-top-2.5 -left-2.5 cursor-nwse-resize' },
                                  { id: 'tr', cls: '-top-2.5 -right-2.5 cursor-nesw-resize' },
                                  { id: 'bl', cls: '-bottom-2.5 -left-2.5 cursor-nesw-resize' },
                                  { id: 'br', cls: '-bottom-2.5 -right-2.5 cursor-nwse-resize' },
                                ] as const
                              ).map((corner) => (
                                <div
                                  key={corner.id}
                                  onPointerDown={(e: ReactPointerEvent<HTMLDivElement>) => {
                                    e.stopPropagation();
                                    cropDragRef.current = {
                                      handle: corner.id,
                                      startX: e.clientX,
                                      startY: e.clientY,
                                      origBox: cropBox,
                                    };
                                  }}
                                  className={`absolute ${corner.cls} w-5 h-5 rounded-full bg-white border-2 border-[#1877F2] shadow-md touch-none`}
                                />
                              ))}
                            </div>
                          </div>
                        </div>

                        {/* Aspect Presets (1:1, 4:3, 16:9, Free) + 90° Rotate */}
                        <div className="flex items-center justify-center gap-1.5 flex-wrap">
                          {(
                            [
                              { id: '1:1', label: t.market.aspectSquare },
                              { id: '4:3', label: t.market.aspectFourThree },
                              { id: '16:9', label: t.market.aspectSixteenNine },
                              { id: 'free', label: t.market.aspectFree },
                            ] as const
                          ).map((preset) => (
                            <button
                              key={preset.id}
                              type="button"
                              onClick={() => handleSelectAspect(preset.id)}
                              className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                                cropAspect === preset.id
                                  ? 'bg-[#1877F2] text-white'
                                  : 'bg-white/15 hover:bg-white/25 text-white/90'
                              }`}
                            >
                              {preset.label}
                            </button>
                          ))}

                          <button
                            type="button"
                            onClick={() => void handleRotateCrop()}
                            disabled={isProcessingImage}
                            className="min-h-[34px] px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <RotateCw className="w-3.5 h-3.5" />
                            <span>{t.market.rotateBtn}</span>
                          </button>
                        </div>

                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setIsCropping(false)}
                            className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-semibold cursor-pointer"
                          >
                            {t.common.cancel}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleApplyCrop()}
                            disabled={isProcessingImage}
                            className="min-h-[38px] px-4 py-1.5 rounded-lg bg-[#1877F2] hover:bg-[#1565C0] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>{t.market.applyCropBtn}</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="relative h-52 rounded-xl overflow-hidden border border-slate-200 dark:border-[#242429] bg-black/5 dark:bg-black/40 flex items-center justify-center">
                        {!activeDraftPhoto || activeDraftPhoto.hasError ? (
                          <div className="flex flex-col items-center justify-center gap-1.5 text-slate-500 dark:text-[#B0B3B8]">
                            <ImageOff className="w-6 h-6" />
                            <span className="text-xs font-medium">{t.market.imageUnavailable}</span>
                          </div>
                        ) : (
                          <img
                            src={activeDraftPhoto.displayUrl}
                            alt={t.market.previewAlt}
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setDraftPhotos((prev) =>
                                prev.map((p, idx) =>
                                  idx === activeDraftIndex ? { ...p, hasError: true } : p
                                )
                              )
                            }
                            className="w-full h-full object-contain"
                          />
                        )}

                        {isHd && activeDraftPhoto && (
                          <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-black/70 text-white text-[10px] font-extrabold tracking-wider border border-white/20">
                            {t.market.hdBadge}
                          </span>
                        )}

                        <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-black/70 text-white text-[11px] font-bold tabular-nums border border-white/20">
                          {activeDraftIndex + 1}/{draftPhotos.length}
                        </span>

                        {isProcessingImage && (
                          <div className="absolute inset-0 bg-black/35 flex items-center justify-center">
                            <span className="px-3 py-1 rounded-full bg-black/75 text-white text-xs font-semibold">
                              ...
                            </span>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Horizontal Thumbnail Strip */}
                    {draftPhotos.length > 0 && (
                      <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
                        {draftPhotos.map((photo, idx) => {
                          const isSelected = idx === activeDraftIndex;
                          return (
                            <div
                              key={photo.id}
                              className={`relative w-16 h-16 rounded-xl overflow-hidden shrink-0 border-2 transition-all ${
                                isSelected
                                  ? 'border-[#1877F2] ring-2 ring-[#1877F2]/25'
                                  : 'border-slate-200 dark:border-[#242429] opacity-80 hover:opacity-100'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveDraftIndex(idx);
                                  if (isCropping) {
                                    handleOpenCropper(idx);
                                  }
                                }}
                                aria-label={`${idx + 1}/${draftPhotos.length}`}
                                className="w-full h-full block cursor-pointer"
                              >
                                <img
                                  src={photo.displayUrl}
                                  alt=""
                                  className="w-full h-full object-cover"
                                />
                              </button>

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleRemoveDraftPhoto(idx);
                                }}
                                aria-label={t.market.removePhotoAria}
                                className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/75 hover:bg-red-600 text-white flex items-center justify-center cursor-pointer transition-colors"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          );
                        })}

                        {draftPhotos.length < MAX_MARKET_PHOTOS && (
                          <label
                            htmlFor={galleryInputId}
                            aria-label={t.market.addMorePhotosBtn}
                            className="w-16 h-16 rounded-xl shrink-0 border-2 border-dashed border-slate-300 dark:border-[#2A2A30] hover:border-[#1877F2] bg-white dark:bg-[#111113] text-slate-600 dark:text-[#B0B3B8] hover:text-[#1877F2] flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors"
                          >
                            <Plus className="w-4 h-4" />
                            <span className="text-[10px] font-bold tabular-nums">
                              {draftPhotos.length}/{MAX_MARKET_PHOTOS}
                            </span>
                          </label>
                        )}
                      </div>
                    )}

                    {/* Sleek Mini Editor Controls Bar (Crop & Rotate + HD Quality Toggle) */}
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          isCropping
                            ? setIsCropping(false)
                            : handleOpenCropper(activeDraftIndex)
                        }
                        disabled={!activeDraftPhoto || Boolean(activeDraftPhoto.hasError)}
                        className={`flex-1 min-h-[42px] px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors border ${
                          isCropping
                            ? 'bg-[#1877F2] text-white border-[#1877F2]'
                            : 'bg-white dark:bg-[#111113] hover:bg-slate-100 dark:hover:bg-[#242429] text-slate-800 dark:text-[#E4E6EB] border-slate-200 dark:border-[#2A2A30]'
                        }`}
                      >
                        <Scissors className="w-3.5 h-3.5 shrink-0" />
                        <span>{t.market.cropPhotoBtn}</span>
                      </button>

                      <button
                        type="button"
                        role="switch"
                        aria-checked={isHd}
                        aria-label={t.market.hdToggleLabel}
                        onClick={() => void handleToggleHdQuality()}
                        className={`flex-1 min-h-[42px] px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors border ${
                          isHd
                            ? 'bg-[#1877F2]/12 dark:bg-[#1877F2]/20 text-[#1877F2] dark:text-[#60A5FA] border-[#1877F2]/40'
                            : 'bg-white dark:bg-[#111113] text-slate-600 dark:text-[#B0B3B8] border-slate-200 dark:border-[#2A2A30]'
                        }`}
                      >
                        <Sparkles className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {t.market.hdToggleLabel}: {isHd ? 'ON' : 'OFF'}
                        </span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Caption / Description Box */}
                <div>
                  <label
                    htmlFor="mkDesc"
                    className="block text-xs font-semibold text-slate-700 dark:text-[#B0B3B8] mb-1"
                  >
                    {t.market.descriptionLabel}
                  </label>
                  <textarea
                    id="mkDesc"
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder={t.market.descriptionPlaceholder}
                    className="w-full px-3.5 py-2 bg-slate-50 dark:bg-[#1B1B1F] border border-slate-200 dark:border-[#242429] rounded-xl text-sm text-slate-900 dark:text-[#E4E6EB] focus:outline-none focus:ring-2 focus:ring-[#1877F2]/30 focus:border-[#1877F2] resize-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="mkTitle"
                    className="block text-xs font-semibold text-slate-700 dark:text-[#B0B3B8] mb-1"
                  >
                    {t.market.itemTitleLabel}
                  </label>
                  <input
                    id="mkTitle"
                    type="text"
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder={t.market.itemTitlePlaceholder}
                    className="w-full min-h-[44px] px-3.5 py-2 bg-slate-50 dark:bg-[#1B1B1F] border border-slate-200 dark:border-[#242429] rounded-xl text-sm text-slate-900 dark:text-[#E4E6EB] focus:outline-none focus:ring-2 focus:ring-[#1877F2]/30 focus:border-[#1877F2]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="mkPrice"
                      className="block text-xs font-semibold text-slate-700 dark:text-[#B0B3B8] mb-1"
                    >
                      {t.market.priceLabel}
                    </label>
                    <input
                      id="mkPrice"
                      type="number"
                      min="1"
                      value={price}
                      onChange={(e) => {
                        setPrice(e.target.value);
                        if (error) setError(null);
                      }}
                      placeholder={t.market.pricePlaceholder}
                      className="w-full min-h-[44px] px-3.5 py-2 bg-slate-50 dark:bg-[#1B1B1F] border border-slate-200 dark:border-[#242429] rounded-xl text-sm text-slate-900 dark:text-[#E4E6EB] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1877F2]/30 focus:border-[#1877F2]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="mkCondition"
                      className="block text-xs font-semibold text-slate-700 dark:text-[#B0B3B8] mb-1"
                    >
                      Condition
                    </label>
                    <select
                      id="mkCondition"
                      value={condition}
                      onChange={(e) => setCondition(e.target.value)}
                      className="w-full min-h-[44px] px-3 py-2 bg-slate-50 dark:bg-[#1B1B1F] border border-slate-200 dark:border-[#242429] rounded-xl text-sm text-slate-900 dark:text-[#E4E6EB] focus:outline-none focus:ring-2 focus:ring-[#1877F2]/30 focus:border-[#1877F2]"
                    >
                      {MARKET_CONDITION_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="mkBrand"
                    className="block text-xs font-semibold text-slate-700 dark:text-[#B0B3B8] mb-1"
                  >
                    Brand (Optional)
                  </label>
                  <input
                    id="mkBrand"
                    type="text"
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    placeholder="e.g. OnePlus, Hero, Sony"
                    className="w-full min-h-[44px] px-3.5 py-2 bg-slate-50 dark:bg-[#1B1B1F] border border-slate-200 dark:border-[#242429] rounded-xl text-sm text-slate-900 dark:text-[#E4E6EB] focus:outline-none focus:ring-2 focus:ring-[#1877F2]/30 focus:border-[#1877F2]"
                  />
                </div>

                {/* Clickable Category Buttons */}
                <div>
                  <span className="block text-xs font-semibold text-slate-700 dark:text-[#B0B3B8] mb-1.5">
                    {t.market.categoryLabel}
                  </span>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {MARKET_CATEGORY_KEYS.filter(
                      (c): c is Exclude<MarketCategoryKey, 'all'> => c !== 'all'
                    ).map((catKey) => {
                      const active = category === catKey;
                      return (
                        <button
                          key={catKey}
                          type="button"
                          onClick={() => setCategory(catKey)}
                          className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                            active
                              ? 'btn-royal-glow'
                              : 'bg-slate-100 dark:bg-[#1B1B1F] text-slate-700 dark:text-[#E4E6EB] hover:bg-slate-200/80 dark:hover:bg-[#2A2A30]'
                          }`}
                        >
                          {MARKET_CATEGORY_LABELS[catKey]}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Item Location Picker with Interactive Map Preview */}
                <MarketLocationPicker
                  value={city}
                  coords={itemCoords}
                  onChange={(nextCity, nextCoords) => {
                    setCity(nextCity);
                    if (nextCoords) {
                      setItemCoords(nextCoords);
                    }
                    if (error) setError(null);
                  }}
                />

                {error && (
                  <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
                    {error}
                  </p>
                )}

                <div className="flex items-center justify-end gap-2 pt-2 pb-1">
                  <button
                    type="button"
                    onClick={handleCloseCreateModal}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-100 dark:bg-[#1B1B1F] text-slate-700 dark:text-[#E4E6EB] text-sm font-semibold cursor-pointer"
                  >
                    {t.common.cancel}
                  </button>
                  <button
                    type="submit"
                    disabled={isProcessingImage}
                    className="flex-1 sm:flex-initial min-h-[44px] px-5 py-2 rounded-xl btn-royal-glow disabled:opacity-60 text-sm font-semibold cursor-pointer"
                  >
                    {t.market.publishBtn}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}
      {/* Quick Marketplace Location Filter Modal */}
      {isLocationFilterModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Filter marketplace by location"
            style={{ zIndex: 10006 }}
            className="fixed inset-0 z-[10006] flex items-end sm:items-center justify-center p-0 sm:p-4"
          >
            <div
              onClick={(e) => {
                e.stopPropagation();
                setIsLocationFilterModalOpen(false);
              }}
              aria-hidden="true"
              className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm"
            />
            <div
              onClick={(e) => e.stopPropagation()}
              style={{ zIndex: 10 }}
              className="relative z-10 w-full max-w-md max-h-[85dvh] bg-white dark:bg-[#111113] rounded-t-3xl sm:rounded-2xl border border-zinc-200 dark:border-[#242429] shadow-2xl flex flex-col overflow-hidden"
            >
              <div className="px-4 py-3.5 border-b border-zinc-200 dark:border-[#242429] flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#1877F2]" />
                  <h3 className="font-display text-base font-bold text-slate-900 dark:text-[#E4E6EB]">
                    Select Location
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsLocationFilterModalOpen(false)}
                  aria-label={t.common.close}
                  className="w-8 h-8 rounded-full hover:bg-slate-100 dark:hover:bg-[#1B1B1F] text-slate-500 dark:text-[#B0B3B8] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 space-y-3 overflow-y-auto overscroll-contain">
                {/* Search input + Find */}
                <div className="flex items-center gap-2">
                  <div className="relative flex-1 min-w-0">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={locationFilterSearch}
                      onChange={(e) => {
                        setLocationFilterSearch(e.target.value);
                        if (locationFilterError) setLocationFilterError(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          void handleSearchFilterLocations();
                        }
                      }}
                      placeholder="Search city, area, or neighborhood..."
                      className="w-full min-h-[42px] pl-9 pr-8 py-2 rounded-xl bg-slate-50 dark:bg-[#1B1B1F] border border-zinc-200 dark:border-[#242429] text-sm text-slate-900 dark:text-[#E4E6EB] focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                    />
                    {locationFilterSearch && (
                      <button
                        type="button"
                        onClick={() => {
                          setLocationFilterSearch('');
                          setLocationApiResults([]);
                        }}
                        aria-label="Clear location search"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleSearchFilterLocations()}
                    disabled={isSearchingFilterCity || !locationFilterSearch.trim()}
                    className="min-h-[42px] px-3 rounded-xl bg-zinc-100 hover:bg-zinc-200 dark:bg-[#1B1B1F] dark:hover:bg-[#2A2A30] border border-zinc-200 dark:border-[#242429] text-xs font-semibold text-zinc-800 dark:text-[#E4E6EB] cursor-pointer disabled:opacity-50"
                  >
                    {isSearchingFilterCity ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      'Search'
                    )}
                  </button>
                </div>

                {/* Use Current Location button */}
                <button
                  type="button"
                  onClick={handleFilterUseCurrentLocation}
                  disabled={isDetectingFilterGps}
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/40 dark:hover:bg-blue-950/60 text-blue-600 dark:text-blue-400 text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
                >
                  {isDetectingFilterGps ? (
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  ) : (
                    <Navigation className="w-4 h-4 shrink-0" />
                  )}
                  <span>
                    {isDetectingFilterGps ? 'Detecting location...' : 'Use Current Location'}
                  </span>
                </button>

                {locationFilterError && (
                  <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
                    {locationFilterError}
                  </p>
                )}

                {/* Search Results from Nominatim (if any) */}
                {locationApiResults.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#B0B3B8]">
                      Search Results
                    </p>
                    <div className="rounded-xl border border-zinc-200 dark:border-[#242429] divide-y divide-zinc-200/70 dark:divide-[#242429] overflow-hidden">
                      {locationApiResults.map((cityLabel) => (
                        <button
                          key={cityLabel}
                          type="button"
                          onClick={() => {
                            setSelectedLocationFilter(cityLabel);
                            setIsLocationFilterModalOpen(false);
                          }}
                          className="w-full px-3 py-2.5 text-left hover:bg-slate-50 dark:hover:bg-[#1B1B1F] flex items-center justify-between gap-2 text-xs sm:text-sm font-medium text-slate-800 dark:text-[#E4E6EB] cursor-pointer"
                        >
                          <span className="inline-flex items-center gap-2 truncate">
                            <MapPin className="w-3.5 h-3.5 text-[#1877F2] shrink-0" />
                            <span className="truncate">{cityLabel}</span>
                          </span>
                          {selectedLocationFilter === cityLabel && (
                            <Check className="w-4 h-4 text-[#1877F2] shrink-0" />
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* All Locations + Popular Cities */}
                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#B0B3B8]">
                    Popular Cities
                  </p>
                  <div className="rounded-xl border border-zinc-200 dark:border-[#242429] divide-y divide-zinc-200/70 dark:divide-[#242429] overflow-hidden">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedLocationFilter('');
                        setIsLocationFilterModalOpen(false);
                      }}
                      className="w-full px-3 py-2.5 text-left hover:bg-slate-50 dark:hover:bg-[#1B1B1F] flex items-center justify-between gap-2 text-xs sm:text-sm font-semibold text-slate-900 dark:text-[#E4E6EB] cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2">
                        <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        <span>All Locations</span>
                      </span>
                      <span className="inline-flex items-center gap-2">
                        <span className="text-[11px] text-slate-500 dark:text-[#B0B3B8] tabular-nums">
                          {items.length}
                        </span>
                        {!selectedLocationFilter && (
                          <Check className="w-4 h-4 text-[#1877F2] shrink-0" />
                        )}
                      </span>
                    </button>

                    {popularLocationChoices.map((cityLabel) => {
                      const matchCount = items.filter((it) =>
                        matchesLocationFilter(it.city, cityLabel)
                      ).length;
                      const isActive =
                        selectedLocationFilter.toLowerCase() === cityLabel.toLowerCase();
                      return (
                        <button
                          key={cityLabel}
                          type="button"
                          onClick={() => {
                            setSelectedLocationFilter(cityLabel);
                            setIsLocationFilterModalOpen(false);
                          }}
                          className="w-full px-3 py-2.5 text-left hover:bg-slate-50 dark:hover:bg-[#1B1B1F] flex items-center justify-between gap-2 text-xs sm:text-sm font-medium text-slate-800 dark:text-[#E4E6EB] cursor-pointer"
                        >
                          <span className="inline-flex items-center gap-2 min-w-0">
                            <MapPin className="w-3.5 h-3.5 text-[#1877F2] shrink-0" />
                            <span className="truncate">{cityLabel}</span>
                          </span>
                          <span className="inline-flex items-center gap-2 shrink-0">
                            {matchCount > 0 && (
                              <span className="px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-[#1B1B1F] text-[11px] font-semibold text-zinc-600 dark:text-zinc-400 tabular-nums">
                                {matchCount}
                              </span>
                            )}
                            {isActive && (
                              <Check className="w-4 h-4 text-[#1877F2] shrink-0" />
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
      {/* Seller Profile Modal Showing Seller Info & All Listings */}
      {sellerProfileTarget &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${sellerProfileTarget.name} Seller Profile`}
            style={{ zIndex: 10006 }}
            className="fixed inset-0 z-[10006] flex items-end sm:items-center justify-center p-0 sm:p-4"
          >
            <div
              onClick={(e) => {
                e.stopPropagation();
                setSellerProfileTarget(null);
              }}
              aria-hidden="true"
              className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm"
            />
            <div
              onClick={(e) => e.stopPropagation()}
              style={{ zIndex: 10 }}
              className="relative z-10 w-full max-w-lg max-h-[88dvh] bg-white dark:bg-[#111113] rounded-t-3xl sm:rounded-2xl border border-zinc-200 dark:border-[#242429] shadow-2xl flex flex-col overflow-hidden"
            >
              {/* Header */}
              <div className="px-4 py-3.5 border-b border-zinc-200 dark:border-[#242429] flex items-center justify-between gap-2 shrink-0">
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-[#E4E6EB]">
                  Seller Profile
                </h3>
                <button
                  type="button"
                  onClick={() => setSellerProfileTarget(null)}
                  aria-label={t.common.close}
                  className="w-8 h-8 rounded-full hover:bg-slate-100 dark:hover:bg-[#1B1B1F] text-slate-500 dark:text-[#B0B3B8] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 sm:p-5 overflow-y-auto overscroll-contain space-y-4">
                {/* Seller Summary Card */}
                <div className="p-3.5 rounded-2xl border border-zinc-200 dark:border-[#242429] bg-slate-50/75 dark:bg-[#1B1B1F]/60 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <UserAvatar
                      name={sellerProfileTarget.name}
                      avatarUrl={sellerProfileTarget.avatarUrl}
                      sizeClass="w-14 h-14"
                      textClass="text-lg"
                      className="ring-2 ring-white dark:ring-[#242429] shadow-sm shrink-0"
                    />
                    <div className="min-w-0">
                      <h4 className="font-display text-base font-bold text-slate-900 dark:text-[#E4E6EB] truncate">
                        {sellerProfileTarget.name}
                      </h4>
                      {sellerProfileTarget.city && (
                        <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-[#B0B3B8] max-w-full">
                          <MapPin className="w-3.5 h-3.5 text-[#1877F2] shrink-0" />
                          <span className="truncate">{sellerProfileTarget.city}</span>
                        </p>
                      )}
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-white dark:bg-[#111113] border border-zinc-200 dark:border-[#242429] text-xs font-bold text-slate-700 dark:text-[#E4E6EB] tabular-nums shrink-0">
                    {sellerProfileItems.length}{' '}
                    {sellerProfileItems.length === 1 ? 'Listing' : 'Listings'}
                  </span>
                </div>

                {/* All Listings by Seller */}
                <div className="space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-[#B0B3B8]">
                    Products by {sellerProfileTarget.name}
                  </p>
                  <div className="space-y-2.5">
                    {sellerProfileItems.map((sellerItem) => {
                      const thumbUrl = getMarketPhotoList(sellerItem)[0] || '';
                      return (
                        <div
                          key={sellerItem.id}
                          className="p-2.5 rounded-2xl border border-zinc-200 dark:border-[#242429] bg-white dark:bg-[#111113] flex items-center gap-3"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setSellerProfileTarget(null);
                              handleOpenProductModal(sellerItem, 0);
                            }}
                            className="w-16 h-16 rounded-xl overflow-hidden bg-slate-100 dark:bg-[#1B1B1F] shrink-0 cursor-pointer"
                          >
                            <ResilientImage
                              src={thumbUrl}
                              alt={sellerItem.title}
                              variant="thumb"
                              className="w-full h-full object-cover"
                            />
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setSellerProfileTarget(null);
                              handleOpenProductModal(sellerItem, 0);
                            }}
                            className="flex-1 min-w-0 text-left cursor-pointer"
                          >
                            <p className="text-sm font-bold text-slate-900 dark:text-[#E4E6EB] truncate">
                              {sellerItem.title}
                            </p>
                            <p className="text-sm font-extrabold text-[#1877F2] dark:text-[#60A5FA] tabular-nums">
                              {formatINR(sellerItem.price)}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-[#B0B3B8] truncate">
                              {[sellerItem.condition || 'Good', sellerItem.city]
                                .filter(Boolean)
                                .join(' · ')}
                            </p>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setSellerProfileTarget(null);
                              onContactSeller(sellerItem);
                            }}
                            aria-label={`Message ${sellerItem.seller} about ${sellerItem.title}`}
                            className="px-3 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>Chat</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}

      <PermissionGuideModal
        isOpen={permissionGuideReason !== null}
        permission="location"
        reason={permissionGuideReason ?? 'denied'}
        onClose={() => setPermissionGuideReason(null)}
        onRetry={handleFilterUseCurrentLocation}
      />

      {/* Fallback Local Toast when onShowToast isn't provided */}
      {localToast &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="status"
            style={{ zIndex: 10010 }}
            className="fixed bottom-20 left-1/2 -translate-x-1/2 px-4 py-2.5 rounded-full bg-slate-900 text-white text-xs font-semibold shadow-xl"
          >
            {localToast}
          </div>,
          document.body
        )}
    </>
  );
}
// === END: STORE ===

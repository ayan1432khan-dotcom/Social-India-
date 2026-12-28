import { ChangeEvent, MouseEvent, useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Grid3X3,
  ImagePlus,
  Loader2,
  Mic,
  MicOff,
  Radio,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
  SunMedium,
  Timer,
  Upload,
  Video,
  VideoOff,
  X,
  Zap,
  ZapOff,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import {
  CameraErrorCode,
  CameraFacing,
  CameraHardwareCapabilities,
  CameraInitError,
  CameraQualityPreset,
  GALLERY_ACCEPT,
  MAX_IMAGE_BYTES,
  MAX_VIDEO_BYTES,
  acquireCameraStream,
  attachStreamToVideoElement,
  captureHighQualityPhoto,
  createHighQualityRecorder,
  getCameraHardwareCapabilities,
  isSupportedImageFile,
  isSupportedVideoFile,
  setCameraExposure,
  setCameraTorch,
  setCameraZoom,
  stopMediaStream,
  triggerCameraFocusAtPoint,
} from '../utils/cameraStream';
import { MediaVisualEdits, ProEditorMediaSlot } from '../types';
import { persistMediaAsset } from '../utils/mediaPersistence';
import { MediaUploadError } from '../utils/mediaUpload';

export type CameraModalMode = 'live' | 'photo' | 'video';

interface LiveCameraModalProps {
  isOpen: boolean;
  mode: CameraModalMode;
  target?: 'post' | 'story';
  captureOnly?: boolean;
  userCity?: string;
  onClose: () => void;
  onPublishLiveSummary: (title: string) => void;
  onShowToast?: (message: string) => void;
  onOpenProEditor?: (media: ProEditorMediaSlot) => void;
  onCaptureRaw?: (payload: {
    file: File;
    mediaType: 'image' | 'video';
    previewUrl: string;
    width?: number;
    height?: number;
  }) => void;
  onCaptureMedia: (
    mediaUrl: string,
    mediaType: 'image' | 'video',
    mediaFile?: Blob | File,
    caption?: string,
    mediaMeta?: {
      localMediaId?: string;
      posterUrl?: string;
      mediaEdits?: MediaVisualEdits;
      destination?: 'post' | 'story';
    }
  ) => void;
}

interface PendingPreviewMedia {
  url: string;
  file: Blob | File;
  mediaType: 'image' | 'video';
  fromCamera: boolean;
  width?: number;
  height?: number;
}

interface FocusReticleState {
  xPct: number;
  yPct: number;
  visible: boolean;
}

type CameraViewStatus = 'idle' | 'starting' | 'ready' | 'needs_tap' | 'error';

function formatTimer(sec: number): string {
  const hours = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60)
    .toString()
    .padStart(2, '0');
  const rem = (sec % 60).toString().padStart(2, '0');
  if (hours > 0) {
    return `${hours.toString().padStart(2, '0')}:${mins}:${rem}`;
  }
  return `${mins}:${rem}`;
}

function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function formatFileSizeInMb(bytes: number): string {
  return (bytes / (1024 * 1024)).toFixed(2);
}

function formatResolutionTag(width: number, height: number): string {
  const longEdge = Math.max(width, height);
  const shortEdge = Math.min(width, height);
  if (longEdge >= 3840 || shortEdge >= 2160) return '4K';
  if (longEdge >= 2560 || shortEdge >= 1440) return '2K';
  if (longEdge >= 1920 || shortEdge >= 1080) return '1080p';
  if (longEdge >= 1280 || shortEdge >= 720) return '720p';
  return shortEdge > 0 ? `${shortEdge}p` : '';
}

export function LiveCameraModal({
  isOpen,
  mode,
  target = 'post',
  captureOnly = false,
  onClose,
  onPublishLiveSummary,
  onOpenProEditor,
  onCaptureRaw,
  onCaptureMedia,
}: LiveCameraModalProps) {
  const { t } = useLanguage();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recordedBytesRef = useRef(0);
  const discardOnStopRef = useRef(false);
  const recordIntervalRef = useRef<number | null>(null);
  const countdownIntervalRef = useRef<number | null>(null);
  const focusTimerRef = useRef<number | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const uploadAbortRef = useRef<AbortController | null>(null);
  const requestSeqRef = useRef(0);

  const wasOpenRef = useRef(false);

  const [facingMode, setFacingMode] = useState<CameraFacing>('environment');
  const [captureKind, setCaptureKind] = useState<'photo' | 'video'>('photo');
  const [qualityPreset, setQualityPreset] = useState<CameraQualityPreset>('max');
  const [cameraStatus, setCameraStatus] = useState<CameraViewStatus>('idle');
  const [cameraErrorCode, setCameraErrorCode] = useState<CameraErrorCode | null>(null);
  const [inlineNotice, setInlineNotice] = useState<string | null>(null);
  const [audioPermissionDenied, setAudioPermissionDenied] = useState(false);

  // Pro hardware states
  const [hardwareCaps, setHardwareCaps] = useState<CameraHardwareCapabilities | null>(null);
  const [flashEnabled, setFlashEnabled] = useState(false);
  const [screenFlashActive, setScreenFlashActive] = useState(false);
  const [showGrid, setShowGrid] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState<0 | 3 | 10>(0);
  const [countdownRemaining, setCountdownRemaining] = useState<number | null>(null);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [showExposureSlider, setShowExposureSlider] = useState(false);
  const [exposureValue, setExposureValue] = useState(0);
  const [focusReticle, setFocusReticle] = useState<FocusReticleState>({
    xPct: 50,
    yPct: 50,
    visible: false,
  });
  const [isCapturingPhoto, setIsCapturingPhoto] = useState(false);

  const [isRecording, setIsRecording] = useState(false);
  const [recordingSec, setRecordingSec] = useState(0);

  // Captured / selected preview before upload + optional Pro Editor edits state
  const [pendingMedia, setPendingMedia] = useState<PendingPreviewMedia | null>(null);
  const [pendingMediaEdits, setPendingMediaEdits] = useState<MediaVisualEdits | undefined>(undefined);
  const [pendingPosterUrl, setPendingPosterUrl] = useState<string | undefined>(undefined);
  const [previewCaption, setPreviewCaption] = useState('');
  const [uploadState, setUploadState] = useState<'idle' | 'uploading' | 'error' | 'success'>('idle');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Live broadcast state
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [liveTitle, setLiveTitle] = useState('');

  const clearRecordingTimer = useCallback(() => {
    if (recordIntervalRef.current !== null) {
      window.clearInterval(recordIntervalRef.current);
      recordIntervalRef.current = null;
    }
  }, []);

  const clearCountdownTimer = useCallback(() => {
    if (countdownIntervalRef.current !== null) {
      window.clearInterval(countdownIntervalRef.current);
      countdownIntervalRef.current = null;
    }
    setCountdownRemaining(null);
  }, []);

  const teardownCameraResources = useCallback(() => {
    requestSeqRef.current += 1;
    clearRecordingTimer();
    clearCountdownTimer();
    if (focusTimerRef.current !== null) {
      window.clearTimeout(focusTimerRef.current);
      focusTimerRef.current = null;
    }

    const rec = mediaRecorderRef.current;
    if (rec && rec.state !== 'inactive') {
      discardOnStopRef.current = true;
      try {
        rec.stop();
      } catch {
        // Ignore recorder stop errors
      }
    }
    mediaRecorderRef.current = null;

    stopMediaStream(streamRef.current);
    streamRef.current = null;

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, [clearCountdownTimer, clearRecordingTimer]);

  const syncHardwareCapabilities = useCallback((stream: MediaStream) => {
    const videoTrack = stream.getVideoTracks()[0];
    if (!videoTrack) {
      setHardwareCaps(null);
      return;
    }
    const caps = getCameraHardwareCapabilities(videoTrack, videoRef.current);
    setHardwareCaps(caps);
    setZoomLevel(caps.zoomRange ? Math.max(caps.zoomRange.min, 1) : 1);
    setExposureValue(0);
    setFlashEnabled(false);
  }, []);

  const startCameraSession = useCallback(
    async (
      requestedFacing: CameraFacing,
      includeAudio: boolean,
      isSwitch = false,
      requestedQuality: CameraQualityPreset = qualityPreset
    ): Promise<boolean> => {
      const seq = ++requestSeqRef.current;
      setCameraStatus('starting');
      setCameraErrorCode(null);
      if (!isSwitch) {
        setInlineNotice(null);
      }

      try {
        const result = await acquireCameraStream({
          facingMode: requestedFacing,
          includeAudio,
          isSwitch,
          previousStream: streamRef.current,
          quality: requestedQuality,
        });

        // If modal closed or a newer request superseded this one, release immediately
        if (seq !== requestSeqRef.current) {
          stopMediaStream(result.stream);
          return false;
        }

        streamRef.current = result.stream;
        setAudioPermissionDenied(result.audioPermissionDenied);

        if (result.activeFacing !== requestedFacing) {
          setFacingMode(result.activeFacing);
        }

        const videoEl = videoRef.current;
        if (!videoEl) {
          stopMediaStream(result.stream);
          streamRef.current = null;
          setCameraStatus('error');
          setCameraErrorCode('INIT_FAILED');
          return false;
        }

        const { playing } = await attachStreamToVideoElement(videoEl, result.stream);
        if (seq !== requestSeqRef.current) {
          return false;
        }

        syncHardwareCapabilities(result.stream);
        setCameraStatus(playing ? 'ready' : 'needs_tap');
        return true;
      } catch (err) {
        if (seq !== requestSeqRef.current) return false;

        if (err instanceof CameraInitError) {
          if (isSwitch && err.code === 'SWITCH_UNAVAILABLE') {
            setInlineNotice(t.cameraModal.switchUnavailableError);
            const fallbackFacing: CameraFacing =
              requestedFacing === 'user' ? 'environment' : 'user';
            setFacingMode(fallbackFacing);
            try {
              const recovered = await acquireCameraStream({
                facingMode: fallbackFacing,
                includeAudio,
                isSwitch: false,
                previousStream: null,
                quality: requestedQuality,
              });
              if (seq === requestSeqRef.current && videoRef.current) {
                streamRef.current = recovered.stream;
                const { playing } = await attachStreamToVideoElement(
                  videoRef.current,
                  recovered.stream
                );
                syncHardwareCapabilities(recovered.stream);
                setCameraStatus(playing ? 'ready' : 'needs_tap');
                return false;
              }
              stopMediaStream(recovered.stream);
            } catch {
              // Fall through to error display below
            }
          }

          setCameraErrorCode(err.code);
        } else {
          setCameraErrorCode('INIT_FAILED');
        }
        setCameraStatus('error');
        return false;
      }
    },
    [qualityPreset, syncHardwareCapabilities, t.cameraModal.switchUnavailableError]
  );

  // Initialize camera when modal opens or preview clears
  useEffect(() => {
    if (!isOpen) {
      wasOpenRef.current = false;
      teardownCameraResources();
      uploadAbortRef.current?.abort();
      uploadAbortRef.current = null;
      if (pendingMedia?.url) {
        URL.revokeObjectURL(pendingMedia.url);
      }
      setPendingMedia(null);
      setPendingMediaEdits(undefined);
      setPendingPosterUrl(undefined);
      setPreviewCaption('');
      setUploadState('idle');
      setUploadProgress(0);
      setUploadError(null);
      setFacingMode('environment');
      setCaptureKind('photo');
      setQualityPreset('max');
      setCameraStatus('idle');
      setCameraErrorCode(null);
      setInlineNotice(null);
      setAudioPermissionDenied(false);
      setHardwareCaps(null);
      setFlashEnabled(false);
      setScreenFlashActive(false);
      setShowExposureSlider(false);
      setZoomLevel(1);
      setExposureValue(0);
      setIsRecording(false);
      setRecordingSec(0);
      setIsCapturingPhoto(false);
      return;
    }

    if (!wasOpenRef.current) {
      wasOpenRef.current = true;
      if (mode === 'video' && captureKind !== 'video') {
        setCaptureKind('video');
        return;
      }
    }

    if (pendingMedia) {
      teardownCameraResources();
      return;
    }

    const needAudio = mode === 'live' || captureKind === 'video';
    const targetQuality: CameraQualityPreset = needAudio ? '720p' : qualityPreset;
    void startCameraSession(facingMode, needAudio, false, targetQuality);

    return () => {
      teardownCameraResources();
    };
  }, [
    isOpen,
    mode,
    captureKind,
    qualityPreset,
    pendingMedia,
    startCameraSession,
    teardownCameraResources,
  ]);

  // Manage body scroll lock, Escape key, and live timer while open
  useEffect(() => {
    if (!isOpen) return;

    setIsMuted(false);
    setIsVideoOff(false);
    setElapsedSec(0);
    setLiveTitle(t.cameraModal.liveTitleDefault);

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && uploadState !== 'uploading') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleEsc);

    const liveTimer =
      mode === 'live'
        ? window.setInterval(() => {
            setElapsedSec((prev) => prev + 1);
          }, 1000)
        : null;

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleEsc);
      if (liveTimer) window.clearInterval(liveTimer);
    };
  }, [isOpen, mode, onClose, t.cameraModal.liveTitleDefault, uploadState]);

  // Recover camera cleanly when returning from Android system Photo Picker / background
  useEffect(() => {
    if (!isOpen || pendingMedia) return;

    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        if (!isRecording) {
          teardownCameraResources();
        }
      } else if (document.visibilityState === 'visible') {
        const videoEl = videoRef.current;
        const activeStream = streamRef.current;
        const hasLiveTrack =
          activeStream?.getVideoTracks().some((tr) => tr.readyState === 'live') ?? false;
        if (!hasLiveTrack || !videoEl?.srcObject) {
          const needAudio = mode === 'live' || captureKind === 'video';
          const targetQuality: CameraQualityPreset = needAudio ? '720p' : qualityPreset;
          void startCameraSession(facingMode, needAudio, false, targetQuality);
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [
    isOpen,
    pendingMedia,
    isRecording,
    mode,
    captureKind,
    facingMode,
    qualityPreset,
    startCameraSession,
    teardownCameraResources,
  ]);

  if (!isOpen || typeof document === 'undefined') return null;

  const activeVideoTrack = streamRef.current?.getVideoTracks()[0] ?? null;
  const usesHardwareZoom = Boolean(hardwareCaps?.zoomRange);
  const maxAllowedZoom = hardwareCaps?.zoomRange?.max
    ? Math.min(hardwareCaps.zoomRange.max, 4)
    : 3;
  const digitalZoomFactor = usesHardwareZoom ? 1 : zoomLevel;
  const effectiveWidth = hardwareCaps?.width || videoRef.current?.videoWidth || 0;
  const effectiveHeight = hardwareCaps?.height || videoRef.current?.videoHeight || 0;
  const resolutionBadge = formatResolutionTag(effectiveWidth, effectiveHeight);
  const canToggleFlash = Boolean(hardwareCaps?.hasTorch || facingMode === 'user');

  const getCameraErrorMessage = (code: CameraErrorCode | null): string => {
    switch (code) {
      case 'PERMISSION_DENIED':
        return t.cameraModal.permissionError;
      case 'INSECURE_CONTEXT':
        return t.cameraModal.insecureContextError;
      case 'NO_CAMERA':
        return t.cameraModal.noCameraError;
      case 'HARDWARE_BUSY':
        return t.cameraModal.hardwareBusyError;
      case 'SWITCH_UNAVAILABLE':
        return t.cameraModal.switchUnavailableError;
      case 'UNSUPPORTED':
        return t.cameraModal.unavailableError;
      default:
        return t.cameraModal.initFailedError;
    }
  };

  const handleFlipCamera = () => {
    if (isRecording || cameraStatus === 'starting' || countdownRemaining !== null) return;
    const nextFacing: CameraFacing = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(nextFacing);
    setInlineNotice(null);
    const needAudio = mode === 'live' || captureKind === 'video';
    const targetQuality: CameraQualityPreset = needAudio ? '720p' : qualityPreset;
    void startCameraSession(nextFacing, needAudio, true, targetQuality);
  };

  const handleCycleQuality = () => {
    if (
      isRecording ||
      cameraStatus === 'starting' ||
      countdownRemaining !== null ||
      captureKind === 'video' ||
      mode === 'live'
    ) {
      return;
    }
    setQualityPreset((prev) =>
      prev === 'max' ? '1080p' : prev === '1080p' ? '720p' : 'max'
    );
  };

  const handleToggleFlash = async () => {
    if (!canToggleFlash || isCapturingPhoto) return;
    const next = !flashEnabled;
    if (facingMode === 'environment' && hardwareCaps?.hasTorch) {
      const ok = await setCameraTorch(activeVideoTrack, next);
      if (ok) {
        setFlashEnabled(next);
      }
    } else if (facingMode === 'user') {
      // Front selfie soft screen illumination flash
      setFlashEnabled(next);
    }
  };

  const handleCycleTimer = () => {
    if (isRecording || countdownRemaining !== null) return;
    setTimerSeconds((prev) => (prev === 0 ? 3 : prev === 3 ? 10 : 0));
  };

  const handleZoomChange = (nextZoom: number) => {
    const clamped = Math.max(1, Math.min(maxAllowedZoom, nextZoom));
    setZoomLevel(clamped);
    if (usesHardwareZoom && activeVideoTrack) {
      void setCameraZoom(activeVideoTrack, clamped);
    }
  };

  const handleExposureChange = (nextEv: number) => {
    setExposureValue(nextEv);
    if (activeVideoTrack && hardwareCaps?.exposureRange) {
      void setCameraExposure(activeVideoTrack, nextEv);
    }
  };

  const handleViewfinderTap = (e: MouseEvent<HTMLDivElement>) => {
    if (cameraStatus !== 'ready') return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const xPct = Math.max(8, Math.min(92, ((e.clientX - rect.left) / rect.width) * 100));
    const yPct = Math.max(12, Math.min(88, ((e.clientY - rect.top) / rect.height) * 100));
    const xNorm = facingMode === 'user' ? 1 - xPct / 100 : xPct / 100;
    const yNorm = yPct / 100;

    setFocusReticle({ xPct, yPct, visible: true });
    if (focusTimerRef.current !== null) {
      window.clearTimeout(focusTimerRef.current);
    }
    focusTimerRef.current = window.setTimeout(() => {
      setFocusReticle((prev) => ({ ...prev, visible: false }));
    }, 1150);

    if (hardwareCaps?.supportsFocusPoint) {
      void triggerCameraFocusAtPoint(
        activeVideoTrack,
        xNorm,
        yNorm,
        hardwareCaps.focusModes
      );
    }
  };

  const handleRetryCamera = () => {
    setInlineNotice(null);
    const needAudio = mode === 'live' || captureKind === 'video';
    const targetQuality: CameraQualityPreset = needAudio ? '720p' : qualityPreset;
    void startCameraSession(facingMode, needAudio, false, targetQuality);
  };

  const handleTapStartPreview = async () => {
    const videoEl = videoRef.current;
    if (!videoEl) return;
    try {
      await videoEl.play();
      if (streamRef.current) {
        syncHardwareCapabilities(streamRef.current);
      }
      setCameraStatus('ready');
    } catch {
      handleRetryCamera();
    }
  };

  const executePhotoCapture = async () => {
    const videoEl = videoRef.current;
    if (!videoEl || videoEl.videoWidth === 0 || videoEl.videoHeight === 0 || isCapturingPhoto) {
      setInlineNotice(t.cameraModal.captureFailedError);
      return;
    }

    setIsCapturingPhoto(true);
    try {
      // Trigger bright soft screen fill for front selfie camera if flash is toggled on
      if (facingMode === 'user' && flashEnabled) {
        setScreenFlashActive(true);
        await new Promise((r) => setTimeout(r, 220));
      }

      const result = await captureHighQualityPhoto({
        videoEl,
        videoTrack: activeVideoTrack,
        facingMode,
        digitalZoom: digitalZoomFactor,
      });

      const url = URL.createObjectURL(result.file);
      if (captureOnly && onCaptureRaw) {
        onCaptureRaw({
          file: result.file,
          mediaType: 'image',
          previewUrl: url,
          width: result.width,
          height: result.height,
        });
        onClose();
        return;
      }

      setInlineNotice(null);
      setUploadState('idle');
      setUploadProgress(0);
      setUploadError(null);
      setPreviewCaption('');
      setPendingMedia({
        url,
        file: result.file,
        mediaType: 'image',
        fromCamera: true,
        width: result.width,
        height: result.height,
      });
      setPendingMediaEdits(undefined);
      setPendingPosterUrl(undefined);
    } catch {
      setInlineNotice(t.cameraModal.captureFailedError);
    } finally {
      setScreenFlashActive(false);
      setIsCapturingPhoto(false);
    }
  };

  const handleStartVideoRecording = () => {
    const stream = streamRef.current || (videoRef.current?.srcObject as MediaStream | null);
    const hasLiveVideo = stream?.getVideoTracks().some((tr) => tr.readyState === 'live');
    if (!stream || !hasLiveVideo || typeof MediaRecorder === 'undefined') {
      setInlineNotice(t.cameraModal.recordFailedError);
      return;
    }

    try {
      const hasAudio = stream.getAudioTracks().some((tr) => tr.readyState === 'live');
      const targetHeight = effectiveHeight || videoRef.current?.videoHeight || 1080;
      const { recorder, mimeType, extension } = createHighQualityRecorder(
        stream,
        hasAudio,
        targetHeight
      );

      chunksRef.current = [];
      recordedBytesRef.current = 0;
      discardOnStopRef.current = false;

      recorder.ondataavailable = (event: BlobEvent) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
          recordedBytesRef.current += event.data.size;
          if (
            recordedBytesRef.current >= MAX_VIDEO_BYTES &&
            recorder.state === 'recording'
          ) {
            recorder.stop();
          }
        }
      };

      recorder.onerror = () => {
        clearRecordingTimer();
        setIsRecording(false);
        setRecordingSec(0);
        chunksRef.current = [];
        setInlineNotice(t.cameraModal.recordFailedError);
      };

      recorder.onstop = () => {
        clearRecordingTimer();
        setIsRecording(false);
        setRecordingSec(0);

        if (discardOnStopRef.current) {
          chunksRef.current = [];
          recordedBytesRef.current = 0;
          return;
        }

        const resolvedMime =
          recorder.mimeType || mimeType || chunksRef.current[0]?.type || 'video/mp4';
        const videoBlob = new Blob(chunksRef.current, { type: resolvedMime });
        chunksRef.current = [];
        recordedBytesRef.current = 0;

        if (videoBlob.size === 0) {
          setInlineNotice(t.cameraModal.recordFailedError);
          return;
        }

        const ext = resolvedMime.includes('webm')
          ? '.webm'
          : resolvedMime.includes('quicktime')
          ? '.mov'
          : extension || '.mp4';
        const videoFile = new File([videoBlob], `video-hd-${Date.now()}${ext}`, {
          type: resolvedMime.split(';')[0] || 'video/mp4',
        });
        const videoUrl = URL.createObjectURL(videoFile);
        if (captureOnly && onCaptureRaw) {
          onCaptureRaw({
            file: videoFile,
            mediaType: 'video',
            previewUrl: videoUrl,
            width: effectiveWidth || undefined,
            height: effectiveHeight || undefined,
          });
          onClose();
          return;
        }

        setInlineNotice(null);
        setUploadState('idle');
        setUploadProgress(0);
        setUploadError(null);
        setPreviewCaption('');
        setPendingMedia({
          url: videoUrl,
          file: videoFile,
          mediaType: 'video',
          fromCamera: true,
          width: effectiveWidth || undefined,
          height: effectiveHeight || undefined,
        });
        setPendingMediaEdits(undefined);
        setPendingPosterUrl(undefined);
      };

      mediaRecorderRef.current = recorder;
      recorder.start(1000);
      setInlineNotice(null);
      setIsRecording(true);
      setRecordingSec(0);
      clearRecordingTimer();
      recordIntervalRef.current = window.setInterval(() => {
        setRecordingSec((prev) => prev + 1);
      }, 1000);
    } catch {
      setIsRecording(false);
      setInlineNotice(t.cameraModal.recordFailedError);
    }
  };

  const handleStopVideoRecording = () => {
    clearRecordingTimer();
    const rec = mediaRecorderRef.current;
    if (rec && rec.state !== 'inactive') {
      discardOnStopRef.current = false;
      rec.stop();
    } else {
      setIsRecording(false);
      setRecordingSec(0);
    }
  };

  const handleShutterClick = () => {
    if (cameraStatus !== 'ready' && !isRecording) return;

    if (captureKind === 'video' && isRecording) {
      handleStopVideoRecording();
      return;
    }

    // Cancel running countdown if user taps shutter again
    if (countdownRemaining !== null) {
      clearCountdownTimer();
      return;
    }

    if (timerSeconds > 0) {
      let remaining: number = timerSeconds;
      setCountdownRemaining(remaining);
      countdownIntervalRef.current = window.setInterval(() => {
        remaining -= 1;
        if (remaining <= 0) {
          clearCountdownTimer();
          if (captureKind === 'photo') {
            void executePhotoCapture();
          } else {
            handleStartVideoRecording();
          }
        } else {
          setCountdownRemaining(remaining);
        }
      }, 1000);
      return;
    }

    if (captureKind === 'photo') {
      void executePhotoCapture();
    } else {
      handleStartVideoRecording();
    }
  };

  const handleGalleryChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isVideoFile = isSupportedVideoFile(file);
    const isImageFile = isSupportedImageFile(file);

    if (!isVideoFile && !isImageFile) {
      setInlineNotice(t.cameraModal.unsupportedFormatError);
      e.target.value = '';
      return;
    }

    if (isVideoFile && file.size > MAX_VIDEO_BYTES) {
      setInlineNotice(t.cameraModal.fileTooLargeError);
      e.target.value = '';
      return;
    }

    if (isImageFile && file.size > MAX_IMAGE_BYTES) {
      setInlineNotice(t.common.photoTooLarge);
      e.target.value = '';
      return;
    }

    const url = URL.createObjectURL(file);
    e.target.value = '';
    if (captureOnly && onCaptureRaw) {
      onCaptureRaw({
        file,
        mediaType: isVideoFile ? 'video' : 'image',
        previewUrl: url,
      });
      onClose();
      return;
    }

    setInlineNotice(null);
    setUploadState('idle');
    setUploadProgress(0);
    setUploadError(null);
    setPreviewCaption('');
    setPendingMedia({
      url,
      file,
      mediaType: isVideoFile ? 'video' : 'image',
      fromCamera: false,
    });
    setPendingMediaEdits(undefined);
    setPendingPosterUrl(undefined);
  };

  const handleRetake = () => {
    uploadAbortRef.current?.abort();
    uploadAbortRef.current = null;
    if (pendingMedia?.url) {
      URL.revokeObjectURL(pendingMedia.url);
    }
    setPendingMedia(null);
    setPendingMediaEdits(undefined);
    setPendingPosterUrl(undefined);
    setPreviewCaption('');
    setUploadState('idle');
    setUploadProgress(0);
    setUploadError(null);
    setInlineNotice(null);
  };

  const handleConfirmUpload = async () => {
    if (!pendingMedia || uploadState === 'uploading') return;

    // Validate file size before initiating upload
    if (!pendingMedia.file || pendingMedia.file.size <= 0) {
      setUploadState('error');
      setUploadError(t.cameraModal.emptyFileError);
      return;
    }

    const maxAllowedBytes =
      pendingMedia.mediaType === 'video' ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
    if (pendingMedia.file.size > maxAllowedBytes) {
      setUploadState('error');
      setUploadError(
        pendingMedia.mediaType === 'video'
          ? t.cameraModal.fileTooLargeError
          : t.common.photoTooLarge
      );
      return;
    }

    const controller = new AbortController();
    uploadAbortRef.current = controller;
    setUploadState('uploading');
    setUploadProgress(0);
    setUploadError(null);

    try {
      const persisted = await persistMediaAsset(
        pendingMedia.file,
        pendingMedia.mediaType,
        (pct) => setUploadProgress(pct),
        controller.signal
      );

      setUploadState('success');
      setUploadProgress(100);
      const previewUrlToRevoke = pendingMedia.url;
      onCaptureMedia(
        persisted.url,
        persisted.mediaType,
        pendingMedia.file,
        previewCaption.trim(),
        {
          localMediaId: persisted.localMediaId || undefined,
          posterUrl: persisted.posterUrl || pendingPosterUrl,
          mediaEdits: pendingMediaEdits,
        }
      );
      URL.revokeObjectURL(previewUrlToRevoke);
      setPendingMedia(null);
      setPendingMediaEdits(undefined);
      setPendingPosterUrl(undefined);
      onClose();
    } catch (err) {
      if (err instanceof MediaUploadError && err.code === 'ABORTED') {
        setUploadState('idle');
        return;
      }
      setUploadState('error');
      if (err instanceof MediaUploadError) {
        if (err.code === 'UNSUPPORTED_FORMAT') {
          setUploadError(t.cameraModal.unsupportedFormatError);
        } else if (err.code === 'FILE_TOO_LARGE') {
          setUploadError(t.cameraModal.fileTooLargeError);
        } else {
          setUploadError(err.message || t.cameraModal.uploadFailedError);
        }
      } else {
        setUploadError(t.cameraModal.uploadFailedError);
      }
    } finally {
      uploadAbortRef.current = null;
    }
  };

  const toggleAudio = () => {
    const stream = streamRef.current;
    if (stream) {
      stream.getAudioTracks().forEach((track) => {
        track.enabled = isMuted;
      });
    }
    setIsMuted((prev) => !prev);
  };

  const toggleVideo = () => {
    const stream = streamRef.current;
    if (stream) {
      stream.getVideoTracks().forEach((track) => {
        track.enabled = isVideoOff;
      });
    }
    setIsVideoOff((prev) => !prev);
  };

  const handleEndAndShare = () => {
    const cleanTitle = liveTitle.trim() || t.cameraModal.liveTitleDefault;
    onPublishLiveSummary(
      `${cleanTitle} (${formatTimer(elapsedSec)} ${t.cameraModal.liveEndedTag})`
    );
    onClose();
  };

  const activeQualityPreset: CameraQualityPreset =
    captureKind === 'video' || mode === 'live' ? '720p' : qualityPreset;
  const qualityLabel =
    activeQualityPreset === 'max'
      ? t.cameraModal.qualityMaxBtn
      : activeQualityPreset === '1080p'
      ? t.cameraModal.quality1080Btn
      : t.cameraModal.quality720Btn;

  const zoomPresets = [1, 1.5, 2, 3].filter((z) => z <= maxAllowedZoom + 0.05);

  // Preview Screen before uploading (Photo or Video with Retake, Edit Studio, & Upload)
  if (pendingMedia) {
    const fileSizeMb = formatFileSizeInMb(pendingMedia.file.size);
    const previewSizeLabel =
      pendingMedia.mediaType === 'video'
        ? pendingMedia.fromCamera
          ? t.cameraModal.compressedSizeLabel(fileSizeMb)
          : t.cameraModal.videoSizeLabel(fileSizeMb)
        : formatFileSize(pendingMedia.file.size);

    return createPortal(
      <div
        role="dialog"
        aria-modal="true"
        data-no-close-swipe="true"
        aria-label={
          pendingMedia.mediaType === 'video'
            ? t.cameraModal.videoPreviewTitle
            : t.cameraModal.photoPreviewTitle
        }
        style={{ zIndex: 10000 }}
        className="fixed inset-0 w-full h-[100dvh] z-[10000] bg-black text-white flex flex-col justify-between p-4 sm:p-6 overflow-hidden"
      >
        {/* Top Bar with quiet unboxed resolution & file size metadata */}
        <div className="relative z-10 max-w-2xl w-full mx-auto flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-bold text-white/95 truncate">
              {pendingMedia.mediaType === 'video'
                ? t.cameraModal.videoPreviewTitle
                : t.cameraModal.photoPreviewTitle}
            </p>
            <p className="text-xs text-white/75 tabular-nums flex items-center gap-1.5">
              {pendingMedia.width && pendingMedia.height ? (
                <>
                  <span>
                    {pendingMedia.width} × {pendingMedia.height}
                  </span>
                  <span aria-hidden="true">·</span>
                </>
              ) : null}
              <span>{previewSizeLabel}</span>
            </p>
          </div>
          <button
            type="button"
            disabled={uploadState === 'uploading'}
            onClick={onClose}
            aria-label={t.cameraModal.closeAria}
            className="min-h-[44px] min-w-[44px] rounded-full bg-black/55 hover:bg-black/75 disabled:opacity-45 border border-white/20 text-white flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Media Preview */}
        <div className="relative flex-1 min-h-0 flex items-center justify-center my-3">
          {pendingMedia.mediaType === 'video' ? (
            <video
              src={pendingMedia.url}
              controls
              playsInline
              autoPlay
              className="max-w-full max-h-full rounded-2xl bg-black object-contain"
            />
          ) : (
            <img
              src={pendingMedia.url}
              alt={t.cameraModal.photoPreviewTitle}
              className="max-w-full max-h-full rounded-2xl object-contain"
            />
          )}
        </div>

        {/* Caption, Upload Progress, Error, and Retake / Edit / Upload Buttons */}
        <div className="relative z-10 max-w-2xl w-full mx-auto space-y-3 pb-2">
          {target === 'post' && (
            <input
              type="text"
              value={previewCaption}
              disabled={uploadState === 'uploading'}
              onChange={(e) => setPreviewCaption(e.target.value)}
              placeholder={t.cameraModal.previewCaptionPlaceholder}
              className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-white/10 border border-white/20 text-sm text-white placeholder:text-white/60 focus:outline-none focus:border-[#1877F2]"
            />
          )}

          {uploadState === 'uploading' && (
            <div className="space-y-1.5" role="status" aria-live="polite">
              <div className="flex items-center justify-between text-xs font-semibold text-white/90 tabular-nums">
                <span className="flex items-center gap-1.5">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#1877F2]" />
                  <span>{t.cameraModal.uploadingProgress(uploadProgress)}</span>
                </span>
                <span>{uploadProgress}%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full bg-[#1877F2] transition-all duration-150"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}

          {uploadState === 'success' && (
            <div
              role="status"
              className="px-3.5 py-2.5 rounded-xl bg-emerald-600/25 border border-emerald-400/40 text-emerald-200 text-xs font-semibold flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{t.cameraModal.uploadSuccessMsg}</span>
            </div>
          )}

          {uploadState === 'error' && uploadError && (
            <div
              role="alert"
              className="px-3.5 py-2.5 rounded-xl bg-red-600/25 border border-red-400/45 text-red-100 text-xs font-semibold flex items-center gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 text-red-300" />
              <span>{uploadError}</span>
            </div>
          )}

          <div className={`grid gap-2.5 ${onOpenProEditor ? 'grid-cols-3' : 'grid-cols-2'}`}>
            <button
              type="button"
              disabled={uploadState === 'uploading'}
              onClick={handleRetake}
              className="min-h-[46px] px-3 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 disabled:opacity-50 border border-white/20 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4 shrink-0" />
              <span>{t.cameraModal.retakeBtn}</span>
            </button>

            {onOpenProEditor && (
              <button
                type="button"
                disabled={uploadState === 'uploading'}
                onClick={() =>
                  onOpenProEditor({
                    source: 'camera',
                    mediaUrl: pendingMedia.url,
                    mediaFile: pendingMedia.file,
                    mediaType: pendingMedia.mediaType,
                    caption: previewCaption,
                    mediaEdits: pendingMediaEdits,
                    onApplyEdits: (updated) => {
                      if (
                        pendingMedia.url.startsWith('blob:') &&
                        updated.mediaUrl !== pendingMedia.url
                      ) {
                        URL.revokeObjectURL(pendingMedia.url);
                      }
                      setPendingMedia((prev) =>
                        prev
                          ? {
                              ...prev,
                              url: updated.mediaUrl,
                              file: updated.mediaFile ?? prev.file,
                              mediaType: updated.mediaType ?? prev.mediaType,
                            }
                          : prev
                      );
                      if (updated.mediaEdits !== undefined) {
                        setPendingMediaEdits(updated.mediaEdits);
                      }
                      if (updated.caption !== undefined) {
                        setPreviewCaption(updated.caption);
                      }
                      if (updated.posterUrl) {
                        setPendingPosterUrl(updated.posterUrl);
                      }
                    },
                  })
                }
                className="min-h-[46px] px-3 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 disabled:opacity-50 border border-white/20 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <SlidersHorizontal className="w-4 h-4 text-[#FF9933] shrink-0" />
                <span>{t.cameraModal.editPhotoBtn}</span>
              </button>
            )}

            <button
              type="button"
              disabled={uploadState === 'uploading'}
              onClick={handleConfirmUpload}
              className="min-h-[46px] px-3 py-2.5 rounded-xl btn-royal-glow bg-[#1877F2] disabled:opacity-60 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              {uploadState === 'uploading' ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              ) : (
                <Upload className="w-4 h-4 shrink-0" />
              )}
              <span>
                {uploadState === 'uploading'
                  ? `${uploadProgress}%`
                  : t.cameraModal.uploadBtn}
              </span>
            </button>
          </div>
        </div>
      </div>,
      document.body
    );
  }

  const videoTransformParts: string[] = [];
  if (facingMode === 'user') {
    videoTransformParts.push('scaleX(-1)');
  }
  if (!usesHardwareZoom && zoomLevel > 1) {
    videoTransformParts.push(`scale(${zoomLevel})`);
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      data-no-close-swipe="true"
      aria-label={mode !== 'live' ? t.cameraModal.photoDialogLabel : t.cameraModal.liveDialogLabel}
      style={{ zIndex: 10000 }}
      className="fixed inset-0 w-full h-[100dvh] z-[10000] bg-black text-white flex flex-col justify-between p-4 sm:p-6 overflow-hidden select-none"
    >
      {/* Full-Screen Live Viewfinder (Tappable for Focus) */}
      <div
        onClick={handleViewfinderTap}
        style={{ position: 'absolute', inset: 0, zIndex: 1, background: '#000' }}
      >
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            background: '#000',
            transform: videoTransformParts.length > 0 ? videoTransformParts.join(' ') : undefined,
            transition: 'transform 160ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        />

        {/* Top & Bottom Contrast Scrims */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/75 via-black/35 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-52 bg-gradient-to-t from-black/85 via-black/40 to-transparent"
        />

        {/* Rule of Thirds Grid Overlay */}
        {showGrid && cameraStatus === 'ready' && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <div className="absolute left-1/3 top-0 bottom-0 w-px bg-white/30" />
            <div className="absolute left-2/3 top-0 bottom-0 w-px bg-white/30" />
            <div className="absolute top-1/3 left-0 right-0 h-px bg-white/30" />
            <div className="absolute top-2/3 left-0 right-0 h-px bg-white/30" />
          </div>
        )}

        {/* Tap-to-Focus Reticle */}
        {focusReticle.visible && (
          <div
            aria-hidden="true"
            style={{
              left: `${focusReticle.xPct}%`,
              top: `${focusReticle.yPct}%`,
              transform: 'translate(-50%, -50%)',
            }}
            className="pointer-events-none absolute w-14 h-14 rounded-xl border-2 border-[#FF9933] shadow-lg transition-opacity duration-200 flex items-center justify-center"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[#FF9933]" />
          </div>
        )}

        {/* Front-Camera Soft Screen Flash Burst */}
        {screenFlashActive && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-white/95 z-20"
          />
        )}

        {/* Self-Timer Countdown Overlay */}
        {countdownRemaining !== null && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/25 pointer-events-none">
            <span className="text-7xl font-extrabold text-white tabular-nums drop-shadow-2xl">
              {countdownRemaining}
            </span>
          </div>
        )}
      </div>

      {/* Camera Initialization / Permission / Autoplay Overlay */}
      {cameraStatus !== 'ready' && (
        <div
          style={{ zIndex: 5 }}
          className="absolute inset-0 flex items-center justify-center p-6 pointer-events-none"
        >
          {cameraStatus === 'starting' && (
            <div className="px-4 py-3 rounded-2xl bg-black/75 border border-white/15 flex items-center gap-2.5 text-sm font-semibold">
              <Loader2 className="w-4 h-4 animate-spin text-[#1877F2]" />
              <span>{t.cameraModal.startingCamera}</span>
            </div>
          )}

          {cameraStatus === 'needs_tap' && (
            <button
              type="button"
              onClick={handleTapStartPreview}
              className="pointer-events-auto min-h-[48px] px-5 py-3 rounded-2xl btn-royal-glow text-sm font-bold flex items-center gap-2 cursor-pointer"
            >
              <Camera className="w-4 h-4" />
              <span>{t.cameraModal.tapToStartBtn}</span>
            </button>
          )}

          {cameraStatus === 'error' && (
            <div className="pointer-events-auto max-w-sm w-full rounded-2xl bg-slate-950/90 border border-white/15 p-5 text-center space-y-3 shadow-2xl">
              <div className="w-11 h-11 rounded-full bg-red-500/20 text-red-400 flex items-center justify-center mx-auto">
                <AlertCircle className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold text-white">
                {cameraErrorCode === 'PERMISSION_DENIED'
                  ? t.cameraModal.permissionDeniedTitle
                  : t.cameraModal.cameraTemporarilyOff}
              </p>
              <p className="text-xs text-white/80 leading-relaxed">
                {getCameraErrorMessage(cameraErrorCode)}
              </p>
              <button
                type="button"
                onClick={handleRetryCamera}
                className="w-full min-h-[44px] px-4 py-2 rounded-xl btn-royal-glow text-xs sm:text-sm font-bold cursor-pointer"
              >
                {t.cameraModal.enableRetryBtn}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Top Bar */}
      {mode !== 'live' ? (
        <div
          style={{ zIndex: 10 }}
          className="relative max-w-2xl w-full mx-auto space-y-2 pointer-events-none"
        >
          <div className="flex items-center justify-between gap-2 pointer-events-auto">
            {/* Quality Preset Cycle + Live Sensor Resolution Readout */}
            <button
              type="button"
              disabled={isRecording || captureKind === 'video'}
              onClick={handleCycleQuality}
              aria-label={t.cameraModal.qualityCycleAria}
              className="min-h-[44px] px-3 py-1.5 rounded-xl bg-black/55 hover:bg-black/75 disabled:opacity-80 disabled:cursor-default border border-white/20 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap tabular-nums"
            >
              <span>{qualityLabel}</span>
              {resolutionBadge ? (
                <>
                  <span aria-hidden="true" className="text-white/40">
                    ·
                  </span>
                  <span className="text-white/80">
                    {resolutionBadge}
                    {hardwareCaps?.frameRate ? `/${hardwareCaps.frameRate}` : ''}
                  </span>
                </>
              ) : null}
            </button>

            {/* Pro Quick Toggles (Torch/Flash, Grid, Timer, Hardware EV) */}
            <div className="flex items-center gap-1.5">
              {canToggleFlash && (
                <button
                  type="button"
                  onClick={handleToggleFlash}
                  aria-label={flashEnabled ? t.cameraModal.torchOnAria : t.cameraModal.torchOffAria}
                  className={`min-h-[44px] min-w-[44px] rounded-full border flex items-center justify-center cursor-pointer transition-colors ${
                    flashEnabled
                      ? 'bg-[#FF9933] border-[#FF9933] text-slate-950'
                      : 'bg-black/55 hover:bg-black/75 border-white/20 text-white'
                  }`}
                >
                  {flashEnabled ? <Zap className="w-4 h-4" /> : <ZapOff className="w-4 h-4" />}
                </button>
              )}

              <button
                type="button"
                onClick={() => setShowGrid((prev) => !prev)}
                aria-label={showGrid ? t.cameraModal.gridOnAria : t.cameraModal.gridOffAria}
                className={`min-h-[44px] min-w-[44px] rounded-full border flex items-center justify-center cursor-pointer transition-colors ${
                  showGrid
                    ? 'bg-white text-slate-950 border-white'
                    : 'bg-black/55 hover:bg-black/75 border-white/20 text-white'
                }`}
              >
                <Grid3X3 className="w-4 h-4" />
              </button>

              <button
                type="button"
                disabled={isRecording}
                onClick={handleCycleTimer}
                aria-label={t.cameraModal.timerCycleAria}
                className={`min-h-[44px] px-2.5 rounded-full border flex items-center justify-center gap-1 text-xs font-bold cursor-pointer transition-all whitespace-nowrap tabular-nums disabled:opacity-50 ${
                  timerSeconds > 0
                    ? 'btn-royal-glow'
                    : 'bg-black/55 hover:bg-black/75 border-white/20 text-white'
                }`}
              >
                <Timer className="w-4 h-4 shrink-0" />
                {timerSeconds > 0 ? (
                  <span>{t.cameraModal.timerSecondsLabel(timerSeconds)}</span>
                ) : null}
              </button>

              {hardwareCaps?.exposureRange && (
                <button
                  type="button"
                  onClick={() => setShowExposureSlider((prev) => !prev)}
                  aria-label={t.cameraModal.exposureAria}
                  className={`min-h-[44px] min-w-[44px] rounded-full border flex items-center justify-center cursor-pointer transition-colors ${
                    showExposureSlider
                      ? 'bg-[#FF9933] border-[#FF9933] text-slate-950'
                      : 'bg-black/55 hover:bg-black/75 border-white/20 text-white'
                  }`}
                >
                  <SunMedium className="w-4 h-4" />
                </button>
              )}

              <button
                type="button"
                onClick={onClose}
                aria-label={t.cameraModal.closeAria}
                className="min-h-[44px] min-w-[44px] rounded-full bg-black/55 hover:bg-black/75 border border-white/20 text-white flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Live Recording Timer */}
          {isRecording && (
            <div className="flex justify-center">
              <div className="px-3.5 py-1.5 rounded-full bg-black/70 border border-white/15 flex items-center gap-2 tabular-nums">
                <span className="w-2.5 h-2.5 rounded-full bg-[#E41E3F] animate-pulse" />
                <span className="text-sm font-bold tracking-wider text-white">
                  {formatTimer(recordingSec)}
                </span>
              </div>
            </div>
          )}

          {/* Optional Hardware Exposure Slider */}
          {showExposureSlider && hardwareCaps?.exposureRange && (
            <div className="pointer-events-auto mx-auto max-w-sm px-4 py-2 rounded-2xl bg-black/70 border border-white/20 flex items-center gap-3">
              <span className="text-xs font-semibold text-white/85 whitespace-nowrap">
                {t.cameraModal.exposureLabel}
              </span>
              <input
                type="range"
                aria-label={t.cameraModal.exposureLabel}
                min={hardwareCaps.exposureRange.min}
                max={hardwareCaps.exposureRange.max}
                step={hardwareCaps.exposureRange.step}
                value={exposureValue}
                onChange={(e) => handleExposureChange(parseFloat(e.target.value))}
                className="flex-1 accent-[#FF9933] cursor-pointer"
              />
              <span className="text-xs font-bold tabular-nums w-10 text-right">
                {exposureValue > 0 ? `+${exposureValue.toFixed(1)}` : exposureValue.toFixed(1)}
              </span>
            </div>
          )}

          {captureKind === 'video' && audioPermissionDenied && (
            <div
              role="status"
              className="pointer-events-auto mx-auto max-w-md px-3 py-1.5 rounded-xl bg-amber-500/20 border border-amber-400/40 text-amber-100 text-xs font-medium flex items-center justify-between gap-2"
            >
              <span>{t.cameraModal.micDeniedNotice}</span>
              <button
                type="button"
                onClick={handleRetryCamera}
                className="px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 font-bold shrink-0 cursor-pointer"
              >
                {t.cameraModal.allowMicBtn}
              </button>
            </div>
          )}

          {inlineNotice && (
            <div
              role="alert"
              className="pointer-events-auto mx-auto max-w-md px-3.5 py-2 rounded-xl bg-red-600/80 border border-red-400/40 text-white text-xs font-semibold text-center"
            >
              {inlineNotice}
            </div>
          )}
        </div>
      ) : (
        <div
          style={{ zIndex: 10 }}
          className="relative max-w-2xl w-full mx-auto flex items-center justify-between gap-2.5"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="px-2.5 py-1 rounded-lg bg-[#E41E3F] text-white text-xs font-bold flex items-center gap-1.5 shrink-0">
              <Radio className="w-3.5 h-3.5" />
              <span>{t.composer.live}</span>
            </div>
            <span className="text-xs font-semibold text-white/90 tabular-nums">
              {formatTimer(elapsedSec)}
            </span>
            {resolutionBadge && (
              <span className="text-xs text-white/70 tabular-nums">· {resolutionBadge}</span>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.cameraModal.closeAria}
            className="min-h-[44px] min-w-[44px] rounded-full bg-black/55 hover:bg-black/75 border border-white/20 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* Hidden Gallery Input (JPG, JPEG, PNG, WEBP, MP4, MOV up to 1 GB) */}
      <input
        ref={galleryInputRef}
        type="file"
        accept={GALLERY_ACCEPT}
        onChange={handleGalleryChange}
        className="sr-only"
      />

      {/* Bottom Controls */}
      {mode !== 'live' ? (
        <div
          style={{ zIndex: 10 }}
          className="relative max-w-2xl w-full mx-auto flex flex-col items-center gap-3 pb-2"
        >
          {/* Optical / Digital Zoom Control */}
          {cameraStatus === 'ready' && zoomPresets.length > 1 && (
            <div
              role="group"
              aria-label={t.cameraModal.zoomLabel}
              className="inline-flex items-center gap-1 p-1 rounded-full bg-black/60 border border-white/20"
            >
              {zoomPresets.map((preset) => {
                const isSelected = Math.abs(zoomLevel - preset) < 0.15;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handleZoomChange(preset)}
                    className={`min-h-[34px] min-w-[42px] px-2.5 rounded-full text-xs font-bold tabular-nums transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#FF9933] text-slate-950'
                        : 'text-white/85 hover:text-white'
                    }`}
                  >
                    {Number.isInteger(preset) ? `${preset}x` : `${preset.toFixed(1)}x`}
                  </button>
                );
              })}
            </div>
          )}

          {/* Photo / Video Mode Toggle */}
          <div className="inline-flex items-center p-1 rounded-full bg-black/60 border border-white/20">
            <button
              type="button"
              disabled={isRecording || countdownRemaining !== null}
              onClick={() => {
                setInlineNotice(null);
                setCaptureKind('photo');
              }}
              className={`min-h-[36px] px-4 py-1 rounded-full text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 ${
                captureKind === 'photo'
                  ? 'bg-white text-slate-900'
                  : 'text-white/80 hover:text-white'
              }`}
            >
              {t.cameraModal.photoModeBtn}
            </button>
            <button
              type="button"
              disabled={isRecording || countdownRemaining !== null}
              onClick={() => {
                setInlineNotice(null);
                setCaptureKind('video');
              }}
              className={`min-h-[36px] px-4 py-1 rounded-full text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 ${
                captureKind === 'video'
                  ? 'bg-[#E41E3F] text-white'
                  : 'text-white/80 hover:text-white'
              }`}
            >
              {t.cameraModal.videoModeBtn}
            </button>
          </div>

          <div className="w-full grid grid-cols-3 items-center gap-2">
            {/* Gallery Button */}
            <div className="flex justify-start">
              <button
                type="button"
                disabled={isRecording || countdownRemaining !== null}
                onClick={() => galleryInputRef.current?.click()}
                className="min-h-[44px] px-3.5 py-2 rounded-2xl bg-black/60 hover:bg-black/80 disabled:opacity-45 border border-white/25 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <ImagePlus className="w-4 h-4 text-[#138808] shrink-0" />
                <span>{t.common.gallery}</span>
              </button>
            </div>

            {/* Shutter Button */}
            <div className="flex justify-center">
              <button
                type="button"
                disabled={(cameraStatus !== 'ready' && !isRecording) || isCapturingPhoto}
                onClick={handleShutterClick}
                aria-label={
                  captureKind === 'photo'
                    ? t.cameraModal.captureAria
                    : isRecording
                    ? t.cameraModal.stopRecordAria
                    : t.cameraModal.startRecordAria
                }
                className={`w-[74px] h-[74px] rounded-full bg-white shadow-2xl active:scale-95 transition-transform cursor-pointer disabled:opacity-45 flex items-center justify-center border-[5px] ${
                  captureKind === 'video' ? 'border-[#E41E3F]' : 'border-[#1877F2]'
                }`}
              >
                {isCapturingPhoto ? (
                  <Loader2 className="w-7 h-7 animate-spin text-[#1877F2]" />
                ) : countdownRemaining !== null ? (
                  <X className="w-7 h-7 text-slate-900" />
                ) : captureKind === 'photo' ? (
                  <span className="w-[56px] h-[56px] rounded-full border border-slate-300 bg-white block" />
                ) : isRecording ? (
                  <span className="w-7 h-7 rounded-md bg-[#E41E3F] block" />
                ) : (
                  <span className="w-[54px] h-[54px] rounded-full bg-[#E41E3F] block" />
                )}
              </button>
            </div>

            {/* Flip Camera Button */}
            <div className="flex justify-end">
              <button
                type="button"
                disabled={isRecording || countdownRemaining !== null}
                onClick={handleFlipCamera}
                aria-label={t.cameraModal.flipAria}
                className="min-h-[44px] px-3.5 py-2 rounded-2xl bg-black/60 hover:bg-black/80 disabled:opacity-45 border border-white/25 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <RefreshCw className="w-4 h-4 text-[#FF9933] shrink-0" />
                <span>{t.cameraModal.flipBtn}</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div
          style={{ zIndex: 10 }}
          className="relative max-w-2xl w-full mx-auto space-y-3"
        >
          <div>
            <label htmlFor="liveTitleInput" className="sr-only">
              {t.cameraModal.liveTitleLabel}
            </label>
            <input
              id="liveTitleInput"
              type="text"
              value={liveTitle}
              onChange={(e) => setLiveTitle(e.target.value)}
              placeholder={t.cameraModal.liveTitlePlaceholder}
              className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-black/55 border border-white/25 text-sm text-white placeholder:text-white/60 focus:outline-none focus:border-[#FF9933]"
            />
          </div>

          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleAudio}
                aria-label={isMuted ? t.cameraModal.unmuteMicAria : t.cameraModal.muteMicAria}
                className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                  isMuted
                    ? 'bg-red-600/80 text-white'
                    : 'bg-white/20 hover:bg-white/30 text-white'
                }`}
              >
                {isMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                <span>{isMuted ? t.cameraModal.micMuted : t.cameraModal.micLabel}</span>
              </button>

              <button
                type="button"
                onClick={toggleVideo}
                aria-label={isVideoOff ? t.cameraModal.turnOnCamAria : t.cameraModal.turnOffCamAria}
                className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                  isVideoOff
                    ? 'bg-red-600/80 text-white'
                    : 'bg-white/20 hover:bg-white/30 text-white'
                }`}
              >
                {isVideoOff ? <VideoOff className="w-4 h-4" /> : <Video className="w-4 h-4" />}
                <span>{isVideoOff ? t.cameraModal.camOff : t.cameraModal.camLabel}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleEndAndShare}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-[#E41E3F] hover:bg-[#c81835] text-white text-sm font-bold cursor-pointer whitespace-nowrap"
            >
              {t.cameraModal.endAndPostLive}
            </button>
          </div>
        </div>
      )}
    </div>,
    document.body
  );
}

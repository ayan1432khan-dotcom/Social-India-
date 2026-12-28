export const MAX_VIDEO_BYTES = 1024 * 1024 * 1024; // 1 GB
export const MAX_IMAGE_BYTES = 25 * 1024 * 1024; // 25 MB

export const IMAGE_ACCEPT =
  'image/jpeg,image/png,image/webp,image/gif,image/heic,image/heif,.jpg,.jpeg,.png';
export const VIDEO_ACCEPT =
  'video/mp4,video/quicktime,video/webm,video/x-matroska,.mp4,.mov,.webm';
export const GALLERY_ACCEPT = `${IMAGE_ACCEPT},${VIDEO_ACCEPT}`;

const SUPPORTED_IMAGE_MIME_PREFIXES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/heic',
  'image/heif',
];

const SUPPORTED_VIDEO_MIME_PREFIXES = [
  'video/mp4',
  'video/quicktime',
  'video/webm',
  'video/x-matroska',
  'video/3gpp',
];

export function isSupportedImageFile(file: File): boolean {
  const baseMime = (file.type || '').split(';')[0]?.trim().toLowerCase() ?? '';
  if (SUPPORTED_IMAGE_MIME_PREFIXES.includes(baseMime)) return true;
  if (!baseMime || baseMime === 'application/octet-stream') {
    return /\.(jpe?g|png|webp|gif|heic|heif)$/i.test(file.name);
  }
  return false;
}

export function isSupportedVideoFile(file: File): boolean {
  const baseMime = (file.type || '').split(';')[0]?.trim().toLowerCase() ?? '';
  if (SUPPORTED_VIDEO_MIME_PREFIXES.includes(baseMime)) return true;
  if (!baseMime || baseMime === 'application/octet-stream') {
    return /\.(mp4|mov|webm|mkv|3gp)$/i.test(file.name);
  }
  return false;
}

export type CameraFacing = 'environment' | 'user';
export type CameraQualityPreset = 'max' | '1080p' | '720p';

export type CameraErrorCode =
  | 'INSECURE_CONTEXT'
  | 'UNSUPPORTED'
  | 'PERMISSION_DENIED'
  | 'NO_CAMERA'
  | 'HARDWARE_BUSY'
  | 'SWITCH_UNAVAILABLE'
  | 'INIT_FAILED';

export interface CameraStreamAcquisitionResult {
  stream: MediaStream;
  activeFacing: CameraFacing;
  hasMultipleCameras: boolean;
  audioEnabled: boolean;
  audioPermissionDenied: boolean;
}

export interface NumericCapabilityRange {
  min: number;
  max: number;
  step: number;
}

export interface CameraHardwareCapabilities {
  width: number;
  height: number;
  frameRate: number;
  hasTorch: boolean;
  zoomRange: NumericCapabilityRange | null;
  exposureRange: NumericCapabilityRange | null;
  supportsFocusPoint: boolean;
  focusModes: string[];
}

export class CameraInitError extends Error {
  code: CameraErrorCode;

  constructor(code: CameraErrorCode, message: string) {
    super(message);
    this.name = 'CameraInitError';
    this.code = code;
  }
}

export function stopMediaStream(stream: MediaStream | null | undefined): void {
  if (!stream) return;
  stream.getTracks().forEach((track) => {
    try {
      track.stop();
    } catch {
      // Ignore track stop errors
    }
  });
}

function classifyGetUserMediaError(
  err: unknown,
  requestedSwitch: boolean
): CameraInitError {
  const name = (err as { name?: string })?.name ?? '';
  const message = (err as { message?: string })?.message ?? 'Camera failed to initialize.';

  if (
    name === 'NotAllowedError' ||
    name === 'PermissionDeniedError' ||
    name === 'SecurityError'
  ) {
    return new CameraInitError('PERMISSION_DENIED', message);
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return new CameraInitError('NO_CAMERA', message);
  }
  if (name === 'NotReadableError' || name === 'TrackStartError' || name === 'AbortError') {
    return new CameraInitError('HARDWARE_BUSY', message);
  }
  if (name === 'OverconstrainedError' || name === 'ConstraintNotSatisfiedError') {
    return new CameraInitError(
      requestedSwitch ? 'SWITCH_UNAVAILABLE' : 'INIT_FAILED',
      message
    );
  }
  return new CameraInitError('INIT_FAILED', message);
}

async function enumerateVideoInputs(): Promise<MediaDeviceInfo[]> {
  if (!navigator.mediaDevices?.enumerateDevices) return [];
  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    return devices.filter((d) => d.kind === 'videoinput');
  } catch {
    return [];
  }
}

function pickMatchingDeviceId(
  devices: MediaDeviceInfo[],
  targetFacing: CameraFacing
): string | null {
  if (devices.length === 0) return null;
  const frontRegex = /front|user|selfie|facetime|integrated/i;
  const backRegex = /back|rear|environment|world|main|wide/i;

  const matched = devices.find((d) => {
    const label = d.label || '';
    return targetFacing === 'user' ? frontRegex.test(label) : backRegex.test(label);
  });

  if (matched) return matched.deviceId;
  if (devices.length >= 2) {
    return targetFacing === 'environment'
      ? devices[devices.length - 1].deviceId
      : devices[0].deviceId;
  }
  return null;
}

function buildQualityProfiles(
  quality: CameraQualityPreset
): Array<{ width: number; height: number; frameRate: number; enforceMax?: boolean }> {
  if (quality === '720p') {
    return [
      { width: 1280, height: 720, frameRate: 30, enforceMax: true },
      { width: 1280, height: 720, frameRate: 30, enforceMax: false },
    ];
  }
  if (quality === '1080p') {
    return [
      { width: 1920, height: 1080, frameRate: 60 },
      { width: 1920, height: 1080, frameRate: 30 },
      { width: 1280, height: 720, frameRate: 30 },
    ];
  }
  // 'max': attempt 4K 60fps -> 4K 30fps -> QHD -> Full HD 60fps -> Full HD 30fps -> HD
  return [
    { width: 3840, height: 2160, frameRate: 60 },
    { width: 3840, height: 2160, frameRate: 30 },
    { width: 2560, height: 1440, frameRate: 30 },
    { width: 1920, height: 1080, frameRate: 60 },
    { width: 1920, height: 1080, frameRate: 30 },
    { width: 1280, height: 720, frameRate: 30 },
  ];
}

export async function acquireCameraStream(options: {
  facingMode: CameraFacing;
  includeAudio: boolean;
  isSwitch?: boolean;
  previousStream?: MediaStream | null;
  quality?: CameraQualityPreset;
}): Promise<CameraStreamAcquisitionResult> {
  const {
    facingMode,
    includeAudio,
    isSwitch = false,
    previousStream,
    quality = 'max',
  } = options;

  if (typeof window !== 'undefined' && window.isSecureContext === false) {
    throw new CameraInitError(
      'INSECURE_CONTEXT',
      'Camera requires HTTPS or a secure WebView context.'
    );
  }

  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    throw new CameraInitError(
      'UNSUPPORTED',
      'Camera API is not supported in this browser or WebView.'
    );
  }

  // Always release any active camera/mic stream first so Android HAL isn't locked
  if (previousStream) {
    stopMediaStream(previousStream);
    await new Promise((r) => setTimeout(r, 80));
  }

  let videoStream: MediaStream | null = null;
  let lastError: unknown = null;
  let activeFacing: CameraFacing = facingMode;

  // Enforce max 720p (1280x720) and 30fps whenever video recording / audio stream is active
  const effectiveQuality: CameraQualityPreset = includeAudio ? '720p' : quality;
  const profiles = buildQualityProfiles(effectiveQuality);
  const attempts: MediaStreamConstraints[] = [];

  for (const profile of profiles) {
    attempts.push({
      video: {
        facingMode: { exact: facingMode },
        width: profile.enforceMax
          ? { ideal: profile.width, max: profile.width }
          : { ideal: profile.width },
        height: profile.enforceMax
          ? { ideal: profile.height, max: profile.height }
          : { ideal: profile.height },
        frameRate: profile.enforceMax
          ? { ideal: profile.frameRate, max: profile.frameRate }
          : { ideal: profile.frameRate },
      },
      audio: false,
    });
  }

  // Soft facingMode fallback preserving 720p/30fps max cap when enforceMax is active
  attempts.push({
    video: {
      facingMode,
      width: profiles[0].enforceMax
        ? { ideal: profiles[0].width, max: profiles[0].width }
        : { ideal: profiles[0].width },
      height: profiles[0].enforceMax
        ? { ideal: profiles[0].height, max: profiles[0].height }
        : { ideal: profiles[0].height },
      frameRate: profiles[0].enforceMax ? { ideal: 30, max: 30 } : { ideal: 30 },
    },
    audio: false,
  });

  // Try exact/preferred facing constraints with highest supported resolution first
  for (const constraints of attempts) {
    try {
      videoStream = await navigator.mediaDevices.getUserMedia(constraints);
      break;
    } catch (err) {
      lastError = err;
      const errName = (err as { name?: string })?.name;
      if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
        throw classifyGetUserMediaError(err, isSwitch);
      }
    }
  }

  // If facingMode constraints didn't succeed, inspect device list (handles Android WebViews cleanly)
  if (!videoStream) {
    const devices = await enumerateVideoInputs();
    const targetDeviceId = pickMatchingDeviceId(devices, facingMode);
    if (targetDeviceId) {
      try {
        videoStream = await navigator.mediaDevices.getUserMedia({
          video: {
            deviceId: { exact: targetDeviceId },
            width: profiles[0].enforceMax
              ? { ideal: profiles[0].width, max: profiles[0].width }
              : { ideal: profiles[0].width },
            height: profiles[0].enforceMax
              ? { ideal: profiles[0].height, max: profiles[0].height }
              : { ideal: profiles[0].height },
            frameRate: profiles[0].enforceMax ? { ideal: 30, max: 30 } : { ideal: 30 },
          },
          audio: false,
        });
      } catch (err) {
        lastError = err;
      }
    }
  }

  // Final generic video fallback (unless user explicitly requested a camera switch on single-camera hardware)
  if (!videoStream) {
    const devices = await enumerateVideoInputs();
    if (isSwitch && devices.length <= 1) {
      throw new CameraInitError(
        'SWITCH_UNAVAILABLE',
        'Requested camera lens is unavailable on this device.'
      );
    }
    try {
      videoStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      const trackSettings = videoStream.getVideoTracks()[0]?.getSettings();
      if (trackSettings?.facingMode === 'user' || trackSettings?.facingMode === 'environment') {
        activeFacing = trackSettings.facingMode;
      }
    } catch (err) {
      throw classifyGetUserMediaError(err || lastError, isSwitch);
    }
  }

  const videoTrack = videoStream.getVideoTracks()[0];
  if (!videoTrack || videoTrack.readyState === 'ended') {
    stopMediaStream(videoStream);
    throw new CameraInitError('INIT_FAILED', 'Video track failed to start.');
  }

  // Enable continuous autofocus / exposure / white balance when supported by hardware
  try {
    const caps = videoTrack.getCapabilities?.() as
      | (MediaTrackCapabilities & {
          focusMode?: string[];
          exposureMode?: string[];
          whiteBalanceMode?: string[];
        })
      | undefined;
    const advanced: Record<string, unknown>[] = [];
    if (caps?.focusMode?.includes('continuous')) {
      advanced.push({ focusMode: 'continuous' });
    }
    if (caps?.exposureMode?.includes('continuous')) {
      advanced.push({ exposureMode: 'continuous' });
    }
    if (caps?.whiteBalanceMode?.includes('continuous')) {
      advanced.push({ whiteBalanceMode: 'continuous' });
    }
    if (advanced.length > 0) {
      await videoTrack.applyConstraints({
        advanced: advanced as MediaTrackConstraintSet[],
      });
    }
  } catch {
    // Ignore optional continuous mode constraints on unsupported drivers
  }

  const allVideoDevices = await enumerateVideoInputs();
  const hasMultipleCameras = allVideoDevices.length > 1;

  // Request high-fidelity microphone ONLY when video/live recording with audio is requested
  let audioEnabled = false;
  let audioPermissionDenied = false;

  if (includeAudio) {
    const audioAttempts: MediaTrackConstraints[] = [
      {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
        sampleRate: { ideal: 44100 },
        channelCount: { ideal: 1 },
      },
      {
        echoCancellation: true,
        noiseSuppression: true,
      },
    ];

    for (const audioConstraints of audioAttempts) {
      try {
        const audioStream = await navigator.mediaDevices.getUserMedia({
          video: false,
          audio: audioConstraints,
        });
        const audioTrack = audioStream.getAudioTracks()[0];
        if (audioTrack) {
          videoStream.addTrack(audioTrack);
          audioEnabled = true;
        } else {
          stopMediaStream(audioStream);
        }
        break;
      } catch (audioErr) {
        const errName = (audioErr as { name?: string })?.name ?? '';
        if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
          audioPermissionDenied = true;
          break;
        }
      }
    }
  }

  return {
    stream: videoStream,
    activeFacing,
    hasMultipleCameras,
    audioEnabled,
    audioPermissionDenied,
  };
}

export function getCameraHardwareCapabilities(
  videoTrack: MediaStreamTrack | null | undefined,
  videoEl?: HTMLVideoElement | null
): CameraHardwareCapabilities {
  const settings = videoTrack?.getSettings?.() ?? {};
  const rawCaps = (videoTrack?.getCapabilities?.() ?? {}) as MediaTrackCapabilities & {
    torch?: boolean;
    zoom?: { min?: number; max?: number; step?: number };
    exposureCompensation?: { min?: number; max?: number; step?: number };
    focusMode?: string[];
    pointsOfInterest?: unknown;
  };

  const width = settings.width || videoEl?.videoWidth || 0;
  const height = settings.height || videoEl?.videoHeight || 0;
  const frameRate = Math.round(settings.frameRate || 30);

  const zoomRange =
    rawCaps.zoom &&
    typeof rawCaps.zoom.min === 'number' &&
    typeof rawCaps.zoom.max === 'number' &&
    rawCaps.zoom.max > rawCaps.zoom.min
      ? {
          min: rawCaps.zoom.min,
          max: Math.min(rawCaps.zoom.max, 8),
          step: rawCaps.zoom.step && rawCaps.zoom.step > 0 ? rawCaps.zoom.step : 0.1,
        }
      : null;

  const exposureRange =
    rawCaps.exposureCompensation &&
    typeof rawCaps.exposureCompensation.min === 'number' &&
    typeof rawCaps.exposureCompensation.max === 'number' &&
    rawCaps.exposureCompensation.max > rawCaps.exposureCompensation.min
      ? {
          min: rawCaps.exposureCompensation.min,
          max: rawCaps.exposureCompensation.max,
          step:
            rawCaps.exposureCompensation.step && rawCaps.exposureCompensation.step > 0
              ? rawCaps.exposureCompensation.step
              : 0.25,
        }
      : null;

  const focusModes = Array.isArray(rawCaps.focusMode) ? rawCaps.focusMode : [];
  const supportsFocusPoint = Boolean(
    rawCaps.pointsOfInterest !== undefined ||
      focusModes.includes('single-shot') ||
      focusModes.includes('continuous')
  );

  return {
    width,
    height,
    frameRate,
    hasTorch: Boolean(rawCaps.torch),
    zoomRange,
    exposureRange,
    supportsFocusPoint,
    focusModes,
  };
}

export async function setCameraTorch(
  videoTrack: MediaStreamTrack | null | undefined,
  enabled: boolean
): Promise<boolean> {
  if (!videoTrack) return false;
  try {
    await videoTrack.applyConstraints({
      advanced: [{ torch: enabled } as MediaTrackConstraintSet],
    });
    return true;
  } catch {
    return false;
  }
}

export async function setCameraZoom(
  videoTrack: MediaStreamTrack | null | undefined,
  zoom: number
): Promise<boolean> {
  if (!videoTrack) return false;
  try {
    await videoTrack.applyConstraints({
      advanced: [{ zoom } as MediaTrackConstraintSet],
    });
    return true;
  } catch {
    return false;
  }
}

export async function setCameraExposure(
  videoTrack: MediaStreamTrack | null | undefined,
  ev: number
): Promise<boolean> {
  if (!videoTrack) return false;
  try {
    await videoTrack.applyConstraints({
      advanced: [{ exposureCompensation: ev } as MediaTrackConstraintSet],
    });
    return true;
  } catch {
    return false;
  }
}

export async function triggerCameraFocusAtPoint(
  videoTrack: MediaStreamTrack | null | undefined,
  xNorm: number,
  yNorm: number,
  focusModes: string[] = []
): Promise<void> {
  if (!videoTrack) return;
  try {
    const constraint: Record<string, unknown> = {
      pointsOfInterest: [{ x: Math.max(0, Math.min(1, xNorm)), y: Math.max(0, Math.min(1, yNorm)) }],
    };
    if (focusModes.includes('single-shot')) {
      constraint.focusMode = 'single-shot';
    } else if (focusModes.includes('continuous')) {
      constraint.focusMode = 'continuous';
    }
    await videoTrack.applyConstraints({
      advanced: [constraint as MediaTrackConstraintSet],
    });
  } catch {
    // Hardware does not support programmatic focus point; reticle remains as visual feedback
  }
}

interface ImageCapturePhotoCapabilities {
  imageHeight?: { min?: number; max?: number; step?: number };
  imageWidth?: { min?: number; max?: number; step?: number };
}

interface ImageCaptureInstance {
  takePhoto: (photoSettings?: { imageWidth?: number; imageHeight?: number }) => Promise<Blob>;
  getPhotoCapabilities: () => Promise<ImageCapturePhotoCapabilities>;
}

type ImageCaptureConstructor = new (track: MediaStreamTrack) => ImageCaptureInstance;

async function blobToImageElement(blob: Blob): Promise<HTMLImageElement> {
  const objectUrl = URL.createObjectURL(blob);
  try {
    return await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Image decode failed'));
      img.src = objectUrl;
    });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export interface CapturedPhotoResult {
  file: File;
  width: number;
  height: number;
  usedNativeSensor: boolean;
}

export async function captureHighQualityPhoto(options: {
  videoEl: HTMLVideoElement;
  videoTrack: MediaStreamTrack | null | undefined;
  facingMode: CameraFacing;
  digitalZoom: number;
}): Promise<CapturedPhotoResult> {
  const { videoEl, videoTrack, facingMode, digitalZoom } = options;

  // 1. Prefer full-sensor native hardware capture via ImageCapture API when available
  const ImageCaptureCtor =
    typeof window !== 'undefined'
      ? (window as unknown as { ImageCapture?: ImageCaptureConstructor }).ImageCapture
      : undefined;

  if (ImageCaptureCtor && videoTrack && videoTrack.readyState === 'live') {
    try {
      const capturer = new ImageCaptureCtor(videoTrack);
      let photoSettings: { imageWidth?: number; imageHeight?: number } | undefined;
      try {
        const caps = await capturer.getPhotoCapabilities();
        if (caps.imageWidth?.max && caps.imageHeight?.max) {
          photoSettings = {
            imageWidth: caps.imageWidth.max,
            imageHeight: caps.imageHeight.max,
          };
        }
      } catch {
        // Fallback to default takePhoto() without explicit dimensions
      }

      const sensorBlob = await capturer.takePhoto(photoSettings);
      if (sensorBlob && sensorBlob.size > 0) {
        const img = await blobToImageElement(sensorBlob);
        const rawW = img.naturalWidth;
        const rawH = img.naturalHeight;

        if (rawW > 0 && rawH > 0) {
          // If no mirror and no digital crop needed and JPEG already, return raw lossless sensor blob
          if (
            facingMode !== 'user' &&
            digitalZoom <= 1.01 &&
            sensorBlob.type === 'image/jpeg'
          ) {
            const file = new File([sensorBlob], `photo-hd-${Date.now()}.jpg`, {
              type: 'image/jpeg',
            });
            return { file, width: rawW, height: rawH, usedNativeSensor: true };
          }

          // Apply high-precision full-sensor crop (for digital zoom) or mirror (for selfie)
          const zoomFactor = Math.max(1, digitalZoom);
          const cropW = Math.max(1, Math.round(rawW / zoomFactor));
          const cropH = Math.max(1, Math.round(rawH / zoomFactor));
          const sx = Math.round((rawW - cropW) / 2);
          const sy = Math.round((rawH - cropH) / 2);

          const canvas = document.createElement('canvas');
          canvas.width = cropW;
          canvas.height = cropH;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            ctx.save();
            if (facingMode === 'user') {
              ctx.translate(cropW, 0);
              ctx.scale(-1, 1);
            }
            ctx.drawImage(img, sx, sy, cropW, cropH, 0, 0, cropW, cropH);
            ctx.restore();

            const processedBlob = await new Promise<Blob | null>((resolve) =>
              canvas.toBlob(resolve, 'image/jpeg', 0.97)
            );
            if (processedBlob && processedBlob.size > 0) {
              const file = new File([processedBlob], `photo-hd-${Date.now()}.jpg`, {
                type: 'image/jpeg',
              });
              return {
                file,
                width: cropW,
                height: cropH,
                usedNativeSensor: true,
              };
            }
          }
        }
      }
    } catch {
      // Fallback cleanly to high-resolution video frame canvas capture
    }
  }

  // 2. High-resolution video stream canvas capture fallback
  const rawW = videoEl.videoWidth;
  const rawH = videoEl.videoHeight;
  if (rawW === 0 || rawH === 0) {
    throw new Error('Video dimensions unavailable');
  }

  const zoomFactor = Math.max(1, digitalZoom);
  const cropW = Math.max(1, Math.round(rawW / zoomFactor));
  const cropH = Math.max(1, Math.round(rawH / zoomFactor));
  const sx = Math.round((rawW - cropW) / 2);
  const sy = Math.round((rawH - cropH) / 2);

  const canvas = document.createElement('canvas');
  canvas.width = cropW;
  canvas.height = cropH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.save();
  if (facingMode === 'user') {
    ctx.translate(cropW, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(videoEl, sx, sy, cropW, cropH, 0, 0, cropW, cropH);
  ctx.restore();

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/jpeg', 0.97)
  );
  if (!blob || blob.size === 0) {
    throw new Error('Photo encoding returned empty blob');
  }

  const file = new File([blob], `photo-hd-${Date.now()}.jpg`, {
    type: 'image/jpeg',
  });
  return { file, width: cropW, height: cropH, usedNativeSensor: false };
}

export async function attachStreamToVideoElement(
  videoEl: HTMLVideoElement,
  stream: MediaStream
): Promise<{ playing: boolean }> {
  videoEl.muted = true;
  videoEl.defaultMuted = true;
  videoEl.playsInline = true;
  videoEl.autoplay = true;
  videoEl.setAttribute('playsinline', 'true');
  videoEl.setAttribute('webkit-playsinline', 'true');
  videoEl.setAttribute('muted', 'true');
  videoEl.srcObject = stream;

  await new Promise<void>((resolve) => {
    if (videoEl.readyState >= 1 && videoEl.videoWidth > 0) {
      resolve();
      return;
    }
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      videoEl.removeEventListener('loadedmetadata', finish);
      videoEl.removeEventListener('canplay', finish);
      window.clearTimeout(timer);
      resolve();
    };
    const timer = window.setTimeout(finish, 1800);
    videoEl.addEventListener('loadedmetadata', finish);
    videoEl.addEventListener('canplay', finish);
  });

  try {
    await videoEl.play();
    return { playing: !videoEl.paused };
  } catch {
    return { playing: false };
  }
}

export const VIDEO_RECORDER_BITRATE = 1_500_000; // 1.5 Mbps
export const AUDIO_RECORDER_BITRATE = 64_000; // 64 kbps

export function pickSupportedVideoMimeType(hasAudioTrack: boolean): {
  mimeType: string;
  extension: string;
} {
  if (typeof MediaRecorder === 'undefined') {
    return { mimeType: 'video/mp4', extension: '.mp4' };
  }

  const candidates = hasAudioTrack
    ? [
        { mimeType: 'video/webm;codecs=vp8,opus', extension: '.webm' },
        { mimeType: 'video/webm;codecs=vp8', extension: '.webm' },
        { mimeType: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', extension: '.mp4' },
        { mimeType: 'video/mp4', extension: '.mp4' },
        { mimeType: 'video/webm', extension: '.webm' },
      ]
    : [
        { mimeType: 'video/webm;codecs=vp8', extension: '.webm' },
        { mimeType: 'video/mp4;codecs=avc1.42E01E', extension: '.mp4' },
        { mimeType: 'video/mp4', extension: '.mp4' },
        { mimeType: 'video/webm', extension: '.webm' },
      ];

  for (const candidate of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(candidate.mimeType)) {
        return candidate;
      }
    } catch {
      // Continue checking next candidate
    }
  }

  return { mimeType: '', extension: '.mp4' };
}

export function createHighQualityRecorder(
  stream: MediaStream,
  hasAudioTrack: boolean,
  _videoHeight?: number
): { recorder: MediaRecorder; mimeType: string; extension: string } {
  const { mimeType, extension } = pickSupportedVideoMimeType(hasAudioTrack);

  // Target 1.5 Mbps video + 64 kbps audio so 10-second compressed clips stay under 2 MB
  const videoBitsPerSecond = VIDEO_RECORDER_BITRATE;
  const audioBitsPerSecond = AUDIO_RECORDER_BITRATE;

  const optionCandidates: MediaRecorderOptions[] = [];
  if (mimeType) {
    optionCandidates.push({
      mimeType,
      videoBitsPerSecond,
      ...(hasAudioTrack ? { audioBitsPerSecond } : {}),
    });
    optionCandidates.push({ mimeType });
  } else {
    optionCandidates.push({
      videoBitsPerSecond,
      ...(hasAudioTrack ? { audioBitsPerSecond } : {}),
    });
  }

  for (const opts of optionCandidates) {
    try {
      return {
        recorder: new MediaRecorder(stream, opts),
        mimeType,
        extension,
      };
    } catch {
      // Try next less strict option set
    }
  }

  return {
    recorder: new MediaRecorder(stream),
    mimeType,
    extension,
  };
}

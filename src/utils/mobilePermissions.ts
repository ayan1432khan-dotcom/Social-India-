export type DevicePermissionKind = 'camera' | 'microphone' | 'location' | 'gallery';

export type PermissionOutcomeReason =
  | 'denied'
  | 'unavailable'
  | 'insecure'
  | 'timeout'
  | 'aborted';

export function classifyDevicePermissionError(
  err: unknown
): PermissionOutcomeReason {
  if (typeof window !== 'undefined' && !window.isSecureContext) {
    return 'insecure';
  }

  if (err && typeof err === 'object') {
    const maybeCode = (err as { code?: number }).code;
    if (typeof maybeCode === 'number') {
      if (maybeCode === 1) return 'denied';
      if (maybeCode === 3) return 'timeout';
      if (maybeCode === 2) return 'unavailable';
    }

    const name = String((err as { name?: string }).name || '');
    const msg = String((err as { message?: string }).message || '').toLowerCase();

    if (
      name === 'NotAllowedError' ||
      name === 'PermissionDeniedError' ||
      name === 'SecurityError' ||
      msg.includes('permission') ||
      msg.includes('denied') ||
      msg.includes('not allowed')
    ) {
      return 'denied';
    }
    if (name === 'AbortError') return 'aborted';
    if (
      name === 'NotFoundError' ||
      name === 'DevicesNotFoundError' ||
      name === 'NotReadableError' ||
      name === 'TrackStartError'
    ) {
      return 'unavailable';
    }
  }

  return 'unavailable';
}

export async function queryBrowserPermissionState(
  name: 'camera' | 'microphone' | 'geolocation'
): Promise<'granted' | 'denied' | 'prompt' | 'unknown'> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.permissions ||
    typeof navigator.permissions.query !== 'function'
  ) {
    return 'unknown';
  }
  try {
    const status = await navigator.permissions.query({
      name: name as PermissionName,
    });
    return status.state;
  } catch {
    return 'unknown';
  }
}

export function requestCurrentBrowserPosition(
  options: PositionOptions = {
    enableHighAccuracy: true,
    timeout: 10000,
    maximumAge: 30000,
  }
): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject({ code: 2, message: 'Geolocation unavailable' });
      return;
    }
    navigator.geolocation.getCurrentPosition(resolve, reject, options);
  });
}

export async function requestMicrophoneAccess(): Promise<MediaStream> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.mediaDevices ||
    typeof navigator.mediaDevices.getUserMedia !== 'function'
  ) {
    const err = new Error('Microphone unavailable');
    err.name = 'NotFoundError';
    throw err;
  }
  return navigator.mediaDevices.getUserMedia({ audio: true });
}

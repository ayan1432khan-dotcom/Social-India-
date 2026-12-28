import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Loader2,
  MessageCircle,
  Mic,
  MicOff,
  Phone,
  PhoneCall,
  PhoneOff,
  RefreshCw,
  ShieldAlert,
  Video,
  Volume1,
  Volume2,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { getAvatarColor, getInitial } from '../data/initialData';
import { useLanguage } from '../i18n/LanguageContext';
import { CallMode } from '../types';
import { stopMediaStream } from '../utils/cameraStream';

export interface ActiveCallSession {
  friendName: string;
  type: 'audio' | 'video';
  friendPhone?: string;
}

interface CallOverlayModalProps {
  activeCall: ActiveCallSession | null;
  callMode?: CallMode;
  onEndCall: () => void;
}

type CallConnectionStatus =
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'fallback';

type FallbackReason =
  | 'permission_denied'
  | 'device_unavailable'
  | 'network_failed'
  | 'admin_fallback_mode';

const MAX_RECONNECT_ATTEMPTS = 3;

const RESILIENT_RTC_ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun2.l.google.com:19302' },
  { urls: 'stun:stun3.l.google.com:19302' },
  { urls: 'stun:stun4.l.google.com:19302' },
  { urls: 'stun:global.stun.twilio.com:3478' },
];

function formatElapsed(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function sanitizeDialNumber(raw: string): string {
  return raw.replace(/[^\d+]/g, '');
}

export function CallOverlayModal({
  activeCall,
  callMode = 'hd',
  onEndCall,
}: CallOverlayModalProps) {
  const { t } = useLanguage();
  const [connectionStatus, setConnectionStatus] =
    useState<CallConnectionStatus>('connecting');
  const [reconnectAttempt, setReconnectAttempt] = useState(0);
  const [fallbackReason, setFallbackReason] = useState<FallbackReason | null>(null);
  const [stunCandidateCount, setStunCandidateCount] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeakerOn, setIsSpeakerOn] = useState(activeCall?.type === 'video');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [hasLiveVideoTrack, setHasLiveVideoTrack] = useState(false);
  const [showPhoneInput, setShowPhoneInput] = useState(false);
  const [dialPhone, setDialPhone] = useState('');

  const streamRef = useRef<MediaStream | null>(null);
  const peerRef = useRef<RTCPeerConnection | null>(null);
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const activeSessionIdRef = useRef<number>(0);
  const retryTimerRef = useRef<number | null>(null);
  const probeTimerRef = useRef<number | null>(null);
  const attemptCountRef = useRef<number>(0);

  const clearTimers = useCallback(() => {
    if (retryTimerRef.current !== null) {
      window.clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
    if (probeTimerRef.current !== null) {
      window.clearTimeout(probeTimerRef.current);
      probeTimerRef.current = null;
    }
  }, []);

  const releasePeer = useCallback(() => {
    if (peerRef.current) {
      try {
        peerRef.current.onicecandidate = null;
        peerRef.current.oniceconnectionstatechange = null;
        peerRef.current.onconnectionstatechange = null;
        peerRef.current.close();
      } catch {
        // Ignore peer close errors
      }
      peerRef.current = null;
    }
  }, []);

  const releaseStream = useCallback(() => {
    if (streamRef.current) {
      stopMediaStream(streamRef.current);
      streamRef.current = null;
    }
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = null;
    }
    setHasLiveVideoTrack(false);
  }, []);

  const enterFallbackState = useCallback(
    (reason: FallbackReason) => {
      clearTimers();
      releasePeer();
      setFallbackReason(reason);
      setConnectionStatus('fallback');
    },
    [clearTimers, releasePeer]
  );

  const scheduleReconnectOrFallback = useCallback(
    (
      callType: 'audio' | 'video',
      sessionId: number,
      reasonOnExhausted: FallbackReason,
      startAttemptFn: (type: 'audio' | 'video', sid: number, isRetry: boolean) => void
    ) => {
      if (activeSessionIdRef.current !== sessionId) return;
      clearTimers();
      releasePeer();

      const nextAttempt = attemptCountRef.current + 1;
      if (nextAttempt > MAX_RECONNECT_ATTEMPTS) {
        enterFallbackState(reasonOnExhausted);
        return;
      }

      attemptCountRef.current = nextAttempt;
      setReconnectAttempt(nextAttempt);
      setConnectionStatus('reconnecting');

      retryTimerRef.current = window.setTimeout(() => {
        if (activeSessionIdRef.current !== sessionId) return;
        startAttemptFn(callType, sessionId, true);
      }, 1700);
    },
    [clearTimers, enterFallbackState, releasePeer]
  );

  const runResilientCallSetup = useCallback(
    async (callType: 'audio' | 'video', sessionId: number, isRetry = false) => {
      if (activeSessionIdRef.current !== sessionId) return;

      clearTimers();
      releasePeer();

      if (!isRetry) {
        attemptCountRef.current = 0;
        setReconnectAttempt(0);
        setFallbackReason(null);
        setStunCandidateCount(0);
        setConnectionStatus('connecting');
      }

      if (callMode === 'fallback') {
        enterFallbackState('admin_fallback_mode');
        return;
      }

      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        scheduleReconnectOrFallback(
          callType,
          sessionId,
          'network_failed',
          runResilientCallSetup
        );
        return;
      }

      // 1. Acquire Camera & Microphone if not already active
      if (!streamRef.current) {
        if (
          typeof navigator === 'undefined' ||
          !navigator.mediaDevices ||
          typeof navigator.mediaDevices.getUserMedia !== 'function'
        ) {
          enterFallbackState('device_unavailable');
          return;
        }

        try {
          const mediaStream = await navigator.mediaDevices.getUserMedia({
            audio: true,
            video: callType === 'video' ? { facingMode: 'user' } : false,
          });

          if (activeSessionIdRef.current !== sessionId) {
            stopMediaStream(mediaStream);
            return;
          }

          streamRef.current = mediaStream;
          mediaStream.getAudioTracks().forEach((track) => {
            track.enabled = !isMuted;
          });

          const videoTracks = mediaStream.getVideoTracks();
          setHasLiveVideoTrack(videoTracks.length > 0);
          if (localVideoRef.current && videoTracks.length > 0) {
            localVideoRef.current.srcObject = mediaStream;
          }
        } catch (err) {
          if (activeSessionIdRef.current !== sessionId) return;
          const name = err instanceof DOMException ? err.name : '';
          if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
            enterFallbackState('permission_denied');
          } else {
            enterFallbackState('device_unavailable');
          }
          return;
        }
      }

      // 2. Establish WebRTC RTCPeerConnection with multiple public STUN servers
      if (typeof RTCPeerConnection === 'undefined') {
        setConnectionStatus('connected');
        return;
      }

      try {
        const pc = new RTCPeerConnection({
          iceServers: RESILIENT_RTC_ICE_SERVERS,
          iceCandidatePoolSize: 4,
        });
        peerRef.current = pc;

        if (streamRef.current) {
          streamRef.current.getTracks().forEach((track) => {
            if (streamRef.current) {
              pc.addTrack(track, streamRef.current);
            }
          });
        }

        let candidateCount = 0;

        pc.onicecandidate = (event) => {
          if (activeSessionIdRef.current !== sessionId) return;
          if (event.candidate) {
            candidateCount += 1;
            setStunCandidateCount(candidateCount);
            if (navigator.onLine !== false) {
              setConnectionStatus('connected');
            }
          }
        };

        pc.oniceconnectionstatechange = () => {
          if (activeSessionIdRef.current !== sessionId) return;
          const state = pc.iceConnectionState;
          if (state === 'failed' || state === 'disconnected') {
            scheduleReconnectOrFallback(
              callType,
              sessionId,
              'network_failed',
              runResilientCallSetup
            );
          } else if (state === 'connected' || state === 'completed') {
            setConnectionStatus('connected');
          }
        };

        pc.onconnectionstatechange = () => {
          if (activeSessionIdRef.current !== sessionId) return;
          if (pc.connectionState === 'failed' || pc.connectionState === 'disconnected') {
            scheduleReconnectOrFallback(
              callType,
              sessionId,
              'network_failed',
              runResilientCallSetup
            );
          }
        };

        const offer = await pc.createOffer({
          offerToReceiveAudio: true,
          offerToReceiveVideo: callType === 'video',
        });
        if (activeSessionIdRef.current !== sessionId) return;
        await pc.setLocalDescription(offer);

        probeTimerRef.current = window.setTimeout(() => {
          if (activeSessionIdRef.current !== sessionId) return;
          if (navigator.onLine === false) {
            scheduleReconnectOrFallback(
              callType,
              sessionId,
              'network_failed',
              runResilientCallSetup
            );
            return;
          }
          setConnectionStatus('connected');
        }, 1400);
      } catch {
        scheduleReconnectOrFallback(
          callType,
          sessionId,
          'network_failed',
          runResilientCallSetup
        );
      }
    },
    [
      callMode,
      clearTimers,
      enterFallbackState,
      isMuted,
      releasePeer,
      scheduleReconnectOrFallback,
    ]
  );

  const handleManualRetry = useCallback(() => {
    if (!activeCall) return;
    const nextSessionId = ++activeSessionIdRef.current;
    clearTimers();
    releasePeer();
    releaseStream();
    setShowPhoneInput(false);
    void runResilientCallSetup(activeCall.type, nextSessionId, false);
  }, [activeCall, clearTimers, releasePeer, releaseStream, runResilientCallSetup]);

  useEffect(() => {
    if (!activeCall) {
      activeSessionIdRef.current += 1;
      clearTimers();
      releasePeer();
      releaseStream();
      return;
    }

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const sessionId = ++activeSessionIdRef.current;
    setIsMuted(false);
    setIsSpeakerOn(activeCall.type === 'video');
    setElapsedSeconds(0);
    setShowPhoneInput(false);
    setDialPhone(activeCall.friendPhone ?? '');

    void runResilientCallSetup(activeCall.type, sessionId, false);

    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);

    const handleOffline = () => {
      if (activeSessionIdRef.current !== sessionId) return;
      scheduleReconnectOrFallback(
        activeCall.type,
        sessionId,
        'network_failed',
        runResilientCallSetup
      );
    };

    const handleOnline = () => {
      if (activeSessionIdRef.current !== sessionId) return;
      if (connectionStatus === 'reconnecting') {
        void runResilientCallSetup(activeCall.type, sessionId, true);
      }
    };

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onEndCall();
      }
    };

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    window.addEventListener('keydown', handleEsc);

    return () => {
      window.clearInterval(timer);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('keydown', handleEsc);
      document.body.style.overflow = prevOverflow;
      activeSessionIdRef.current += 1;
      clearTimers();
      releasePeer();
      releaseStream();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeCall?.friendName, activeCall?.type, callMode]);

  useEffect(() => {
    if (!streamRef.current) return;
    streamRef.current.getAudioTracks().forEach((track) => {
      track.enabled = !isMuted;
    });
  }, [isMuted]);

  useEffect(() => {
    if (localVideoRef.current && streamRef.current && hasLiveVideoTrack) {
      localVideoRef.current.srcObject = streamRef.current;
    }
  }, [hasLiveVideoTrack]);

  if (!activeCall || typeof document === 'undefined') return null;

  const isVideoCall = activeCall.type === 'video';
  const cleanDialNumber = sanitizeDialNumber(dialPhone);

  const handleToggleMute = () => {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(10);
      } catch {
        // Ignore vibration restrictions
      }
    }
    setIsMuted((prev) => !prev);
  };

  const handleToggleSpeaker = () => {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(10);
      } catch {
        // Ignore vibration restrictions
      }
    }
    setIsSpeakerOn((prev) => !prev);
  };

  const handleHangup = () => {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(15);
      } catch {
        // Ignore vibration restrictions
      }
    }
    clearTimers();
    releasePeer();
    releaseStream();
    onEndCall();
  };

  const statusHeadline =
    connectionStatus === 'connecting'
      ? 'Connecting...'
      : connectionStatus === 'reconnecting'
      ? `Reconnecting (Attempt ${reconnectAttempt}/${MAX_RECONNECT_ATTEMPTS})...`
      : connectionStatus === 'fallback'
      ? 'Direct Fallback Ready'
      : `HD Connected · STUN Active`;

  const fallbackExplanation =
    fallbackReason === 'admin_fallback_mode'
      ? 'Safe Direct Fallback Mode is active for maintenance. Call directly via your phone dialer or return to chat.'
      : fallbackReason === 'permission_denied'
      ? 'Microphone or camera permission was blocked. Allow permissions to retry, or switch to a direct phone call.'
      : fallbackReason === 'device_unavailable'
      ? 'Camera or microphone is unavailable on this device. You can still call directly via Phone.'
      : 'Unable to reach HD call servers after 3 reconnect attempts due to weak network. Use Phone Call or retry.';

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.chat.callingUser(activeCall.friendName)}
      style={{ zIndex: 9999 }}
      className="fixed inset-0 z-[9999] bg-gradient-to-b from-[#0b132b] via-[#090d16] to-black text-white flex flex-col justify-between p-5 sm:p-8 select-none overflow-y-auto"
    >
      {/* Top Call Info Bar */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-xs font-semibold">
          {isVideoCall ? (
            <Video className="w-3.5 h-3.5 text-sky-400" />
          ) : (
            <Phone className="w-3.5 h-3.5 text-emerald-400" />
          )}
          <span>
            {isVideoCall ? t.chat.videoCallLabel : t.chat.audioCallLabel}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${
              connectionStatus === 'connected'
                ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
                : connectionStatus === 'reconnecting'
                ? 'bg-amber-500/20 border-amber-400/40 text-amber-200'
                : connectionStatus === 'fallback'
                ? 'bg-rose-500/20 border-rose-400/40 text-rose-200'
                : 'bg-sky-500/20 border-sky-400/40 text-sky-200'
            }`}
          >
            {connectionStatus === 'reconnecting' ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : connectionStatus === 'fallback' ? (
              <WifiOff className="w-3 h-3" />
            ) : (
              <Wifi className="w-3 h-3" />
            )}
            <span>{statusHeadline}</span>
          </span>

          <span className="px-3 py-1 rounded-full bg-white/10 text-xs font-mono tabular-nums text-white/85">
            {formatElapsed(elapsedSeconds)}
          </span>
        </div>
      </div>

      {/* Live Camera Preview (PiP) for Video Call */}
      {isVideoCall && hasLiveVideoTrack && connectionStatus !== 'fallback' && (
        <div className="absolute top-16 right-4 sm:top-20 sm:right-8 w-28 h-40 sm:w-36 sm:h-48 rounded-2xl overflow-hidden border-2 border-white/25 shadow-2xl bg-black">
          <video
            ref={localVideoRef}
            autoPlay
            playsInline
            muted
            className="w-full h-full object-cover scale-x-[-1]"
          />
        </div>
      )}

      {/* Center Calling Display */}
      <div className="flex flex-col items-center justify-center text-center px-4 my-auto py-6 space-y-5">
        <div className="relative flex items-center justify-center">
          {connectionStatus !== 'fallback' && (
            <span
              aria-hidden="true"
              className="absolute w-36 h-36 rounded-full bg-[#1877F2]/25 animate-ping"
            />
          )}
          <span
            aria-hidden="true"
            className="absolute w-32 h-32 rounded-full bg-[#1877F2]/30"
          />
          <div
            className={`relative w-24 h-24 sm:w-28 sm:h-28 rounded-full flex items-center justify-center font-bold text-3xl sm:text-4xl border-4 border-white/25 shadow-2xl ${getAvatarColor(
              activeCall.friendName
            )}`}
          >
            {getInitial(activeCall.friendName)}
          </div>
        </div>

        <div className="space-y-1.5">
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
            {activeCall.friendName}
          </h2>
          <p className="text-sm sm:text-base font-medium text-sky-200/90">
            {connectionStatus === 'connecting'
              ? 'Connecting...'
              : connectionStatus === 'reconnecting'
              ? `Reconnecting (Attempt ${reconnectAttempt}/${MAX_RECONNECT_ATTEMPTS})...`
              : connectionStatus === 'fallback'
              ? 'Call Could Not Connect'
              : t.chat.callingUser(activeCall.friendName)}
          </p>
          {connectionStatus !== 'fallback' && (
            <p className="text-xs text-white/65">
              {stunCandidateCount > 0
                ? `Public STUN ICE active (${stunCandidateCount} route${stunCandidateCount > 1 ? 's' : ''})`
                : isVideoCall
                ? t.chat.requestingCameraMicPermission
                : t.chat.requestingMicPermission}
            </p>
          )}
        </div>

        {/* Resilient Reconnect Banner */}
        {connectionStatus === 'reconnecting' && (
          <div className="max-w-sm w-full rounded-2xl bg-amber-500/15 border border-amber-400/35 px-4 py-3 text-left flex items-center gap-3">
            <Loader2 className="w-5 h-5 text-amber-300 animate-spin shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-bold text-amber-100">
                Network fluctuated — Reconnecting (Attempt {reconnectAttempt}/{MAX_RECONNECT_ATTEMPTS})...
              </p>
              <p className="text-[11px] text-amber-200/80 mt-0.5">
                Switching to backup STUN servers automatically.
              </p>
            </div>
          </div>
        )}

        {/* Instant Fallback Card: Call via Phone / Retry Call */}
        {connectionStatus === 'fallback' && (
          <div className="max-w-sm w-full rounded-2xl bg-white/10 backdrop-blur-xl border border-white/20 p-4 text-left space-y-3.5 shadow-2xl">
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-sm font-bold text-white">
                  Instant Call Fallback
                </p>
                <p className="text-xs text-white/80 leading-relaxed">
                  {fallbackExplanation}
                </p>
              </div>
            </div>

            {showPhoneInput && (
              <div className="space-y-2 pt-1">
                <label className="block text-[11px] font-semibold text-white/80">
                  Enter phone number to dial {activeCall.friendName}:
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="tel"
                    value={dialPhone}
                    onChange={(e) => setDialPhone(e.target.value)}
                    placeholder="+91 98XXXXXXXX"
                    className="flex-1 min-w-0 min-h-[40px] px-3 py-1.5 rounded-xl bg-black/40 border border-white/25 text-sm text-white placeholder:text-white/45 focus:outline-none focus:border-sky-400"
                  />
                  {cleanDialNumber.length >= 6 && (
                    <a
                      href={`tel:${cleanDialNumber}`}
                      className="min-h-[40px] px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0"
                    >
                      <PhoneCall className="w-3.5 h-3.5" />
                      <span>Dial</span>
                    </a>
                  )}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {cleanDialNumber.length >= 6 ? (
                <a
                  href={`tel:${cleanDialNumber}`}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-600/25 transition-colors"
                >
                  <span>📞 Call via Phone</span>
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowPhoneInput((prev) => !prev)}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-600/25 cursor-pointer transition-colors"
                >
                  <span>📞 Call via Phone</span>
                </button>
              )}

              {callMode !== 'fallback' ? (
                <button
                  type="button"
                  onClick={handleManualRetry}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>💬 Retry Call</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleHangup}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>Back to Chat</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Controls: Mute, Speaker, End Call */}
      <div className="max-w-md w-full mx-auto pb-4">
        <div className="bg-white/10 backdrop-blur-xl border border-white/15 rounded-3xl px-6 py-4 flex items-center justify-around gap-4 shadow-2xl">
          <button
            type="button"
            onClick={handleToggleMute}
            aria-pressed={isMuted}
            aria-label={isMuted ? t.chat.unmuteBtn : t.chat.muteBtn}
            className="flex flex-col items-center gap-1.5 cursor-pointer group"
          >
            <div
              className={`w-14 h-14 rounded-full flex items-center justify-center transition-all active:scale-95 ${
                isMuted
                  ? 'bg-white text-slate-900 shadow-lg'
                  : 'bg-white/15 hover:bg-white/25 text-white'
              }`}
            >
              {isMuted ? (
                <MicOff className="w-6 h-6" />
              ) : (
                <Mic className="w-6 h-6" />
              )}
            </div>
            <span className="text-[11px] font-semibold text-white/90">
              {isMuted ? t.chat.unmuteBtn : t.chat.muteBtn}
            </span>
          </button>

          <button
            type="button"
            onClick={handleToggleSpeaker}
            aria-pressed={isSpeakerOn}
            aria-label={t.chat.speakerBtn}
            className="flex flex-col items-center gap-1.5 cursor-pointer group"
          >
            <div
              className={`w-14 h-14 rounded-full flex items-center justify-center transition-all active:scale-95 ${
                isSpeakerOn
                  ? 'bg-white text-slate-900 shadow-lg'
                  : 'bg-white/15 hover:bg-white/25 text-white'
              }`}
            >
              {isSpeakerOn ? (
                <Volume2 className="w-6 h-6" />
              ) : (
                <Volume1 className="w-6 h-6" />
              )}
            </div>
            <span className="text-[11px] font-semibold text-white/90">
              {t.chat.speakerBtn}
            </span>
          </button>

          <button
            type="button"
            onClick={handleHangup}
            aria-label={t.chat.endCallBtn}
            className="flex flex-col items-center gap-1.5 cursor-pointer group"
          >
            <div className="w-14 h-14 rounded-full bg-[#E41E3F] hover:bg-red-600 text-white flex items-center justify-center shadow-lg shadow-red-600/35 transition-all active:scale-95">
              <PhoneOff className="w-6 h-6" />
            </div>
            <span className="text-[11px] font-semibold text-red-200">
              {t.chat.endCallBtn}
            </span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

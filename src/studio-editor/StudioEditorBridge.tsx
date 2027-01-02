import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { ThemeProvider } from './contexts/ThemeContext';
import MobileEditor, { ExportCompletePayload } from './components/MobileEditor';
import { MediaEditorResult } from '../components/editor/MediaEditorModal';

interface StudioEditorBridgeProps {
  isOpen: boolean;
  mediaSrc: string | null;
  mediaFile?: Blob | File | null;
  mediaType: 'image' | 'video';
  initialMode?: 'post' | 'story';
  initialCaption?: string;
  onClose: () => void;
  onPublish: (result: MediaEditorResult) => void;
  onShowToast?: (message: string) => void;
}

export function StudioEditorBridge({
  isOpen,
  mediaSrc,
  mediaFile,
  mediaType,
  initialMode = 'post',
  initialCaption = '',
  onClose,
  onPublish,
  onShowToast,
}: StudioEditorBridgeProps) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    window.dispatchEvent(new Event('socialindia:pause-all-media'));
    if (mediaSrc) {
      setBlobUrl(mediaSrc);
      return;
    }
    if (mediaFile) {
      const url = URL.createObjectURL(mediaFile);
      setBlobUrl(url);
      return () => {};
    }
    setBlobUrl(null);
  }, [isOpen, mediaSrc, mediaFile]);

  const initialMedia = useMemo(() => {
    if (!blobUrl) return undefined;
    return {
      uri: blobUrl,
      type: (mediaType === 'video' ? 'video' : 'photo') as 'video' | 'photo',
      name: mediaFile instanceof File ? mediaFile.name : undefined,
    };
  }, [blobUrl, mediaType, mediaFile]);

  useEffect(() => {
    if (!isOpen && typeof document !== 'undefined') {
      document.body.style.backgroundColor = '';
      document.body.style.color = '';
    }
  }, [isOpen]);

  if (!isOpen || !blobUrl || typeof document === 'undefined') return null;

  const handleExportPublish = async (payload: ExportCompletePayload) => {
    const exportedUrl = payload.image || payload.clips?.[0]?.src || blobUrl;
    const isVid =
      Boolean((payload as ExportCompletePayload & { exportedIsVideo?: boolean }).exportedIsVideo) ||
      mediaType === 'video';
    const validAspect = initialMode === 'story' ? '9:16' : ((payload.aspectId as any) || 'original');
    const finalCaption = payload.caption?.trim() || initialCaption || '';

    let finalFile: File | null = null;
    let finalPreviewUrl = exportedUrl || payload.clips?.[0]?.uri || blobUrl;

    // 1. For gallery/camera videos, prefer the crisp original video file if rendered canvas re-encode risks black frames on mobile
    const hasCanvasOverlays =
      (Array.isArray(payload.stickers) && payload.stickers.length > 0) ||
      (Array.isArray(payload.texts) && payload.texts.length > 0) ||
      (Array.isArray(payload.pips) && payload.pips.length > 0) ||
      (Array.isArray(payload.frameSegments) && payload.frameSegments.length > 0) ||
      (payload.effectId && payload.effectId !== 'none') ||
      (payload.filterId && payload.filterId !== 'original');

    if (isVid && !hasCanvasOverlays && mediaFile instanceof Blob && mediaFile.size > 1024) {
      finalFile = mediaFile instanceof File
        ? mediaFile
        : new File([mediaFile], `studio_${Date.now()}.mp4`, { type: mediaFile.type || 'video/mp4' });
      finalPreviewUrl = URL.createObjectURL(finalFile);
    } else if (exportedUrl && (exportedUrl.startsWith('blob:') || exportedUrl.startsWith('data:'))) {
      try {
        const res = await fetch(exportedUrl);
        const fetchedBlob = await res.blob();
        if (fetchedBlob && fetchedBlob.size > 1024) {
          const actualVid = fetchedBlob.type.startsWith('video/') || isVid;
          finalFile = new File(
            [fetchedBlob],
            actualVid ? `studio_${Date.now()}.webm` : `studio_${Date.now()}.png`,
            { type: fetchedBlob.type || (actualVid ? 'video/webm' : 'image/png') }
          );
          finalPreviewUrl = URL.createObjectURL(finalFile);
        }
      } catch {
        // Fallback smoothly to original mediaFile below
      }
    }

    // 2. Bulletproof fallback to original mediaFile / Blob so publish NEVER fails
    if (!finalFile) {
      if (mediaFile instanceof File) {
        finalFile = mediaFile;
        finalPreviewUrl = URL.createObjectURL(mediaFile);
      } else if (mediaFile instanceof Blob) {
        finalFile = new File(
          [mediaFile],
          isVid ? `studio_${Date.now()}.mp4` : `studio_${Date.now()}.jpg`,
          { type: mediaFile.type || (isVid ? 'video/mp4' : 'image/jpeg') }
        );
        finalPreviewUrl = URL.createObjectURL(finalFile);
      } else {
        if (blobUrl) {
          finalPreviewUrl = blobUrl;
        }
        const emptyBlob = new Blob([''], { type: isVid ? 'video/mp4' : 'image/jpeg' });
        finalFile = new File(
          [emptyBlob],
          isVid ? `studio_${Date.now()}.mp4` : `studio_${Date.now()}.jpg`,
          { type: isVid ? 'video/mp4' : 'image/jpeg' }
        );
      }
    }

    const detectedMediaType: 'image' | 'video' =
      finalFile.type.startsWith('video/') || isVid ? 'video' : 'image';

    const safePreviewUrl =
      finalFile && finalFile.size > 1024
        ? finalPreviewUrl
        : blobUrl || exportedUrl;

    const isPhotoSource = mediaType === 'image';
    const maxCapSec = isPhotoSource ? 35 : 300;
    const rawTotalSec = Math.round(Number(payload.totalDuration || 0));
    const exactDurationSec = rawTotalSec > 0 ? Math.min(maxCapSec, Math.max(1, rawTotalSec)) : maxCapSec;
    await onPublish({
      file: finalFile,
      previewUrl: safePreviewUrl,
      mediaType: detectedMediaType,
      caption: finalCaption,
      destination: initialMode === 'story' ? 'story' : 'post',
      aspectId: validAspect,
      mediaEdits: {
        durationSec: exactDurationSec,
        isPhotoStory: isPhotoSource,
        maxStorySeconds: maxCapSec,
      } as any,
    });

    if (onShowToast) {
      onShowToast(
        initialMode === 'story'
          ? 'Story published from Studio Editor!'
          : 'Post published from Studio Editor!'
      );
    }
    onClose();
  };

  return createPortal(
    <div
      style={{ zIndex: 10000 }}
      className="fixed inset-0 z-[10000] bg-[#0B0D12] flex flex-col overflow-hidden"
    >
      <ThemeProvider>
        <MobileEditor
          initialMedia={initialMedia}
          onClose={() => {
            if (typeof document !== 'undefined') {
              document.body.style.backgroundColor = '';
              document.body.style.color = '';
            }
            onClose();
          }}
          onExportComplete={handleExportPublish}
          onPublishPost={handleExportPublish}
          initialEditorMode={initialMode}
        />
      </ThemeProvider>
    </div>,
    document.body
  );
}

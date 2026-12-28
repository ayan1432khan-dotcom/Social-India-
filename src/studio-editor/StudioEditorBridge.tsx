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
    if (mediaSrc) {
      setBlobUrl(mediaSrc);
      return;
    }
    if (mediaFile) {
      const url = URL.createObjectURL(mediaFile);
      setBlobUrl(url);
      return () => URL.revokeObjectURL(url);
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

  if (!isOpen || !blobUrl || typeof document === 'undefined') return null;

  const handleExportPublish = async (payload: ExportCompletePayload) => {
    try {
      const firstClip = payload.clips?.[0];
      const finalPreviewUrl = firstClip?.uri || payload.image || blobUrl;
      const isVid = firstClip?.type === 'video' || mediaType === 'video';

      let finalFile: File;
      if (mediaFile instanceof File) {
        finalFile = mediaFile;
      } else if (mediaFile instanceof Blob) {
        finalFile = new File(
          [mediaFile],
          isVid ? `studio_${Date.now()}.mp4` : `studio_${Date.now()}.jpg`,
          { type: mediaFile.type || (isVid ? 'video/mp4' : 'image/jpeg') }
        );
      } else {
        const res = await fetch(finalPreviewUrl);
        const fetchedBlob = await res.blob();
        finalFile = new File(
          [fetchedBlob],
          isVid ? `studio_${Date.now()}.mp4` : `studio_${Date.now()}.jpg`,
          { type: fetchedBlob.type || (isVid ? 'video/mp4' : 'image/jpeg') }
        );
      }

      const validAspect: MediaEditorResult['aspectId'] =
        payload.aspectId === '1:1' ||
        payload.aspectId === '4:5' ||
        payload.aspectId === '16:9' ||
        payload.aspectId === '9:16'
          ? payload.aspectId
          : initialMode === 'story'
          ? '9:16'
          : '4:5';

      onPublish({
        file: finalFile,
        previewUrl: finalPreviewUrl,
        mediaType: isVid ? 'video' : 'image',
        caption: payload.caption?.trim() || initialCaption || '',
        destination: initialMode === 'story' ? 'story' : 'post',
        aspectId: validAspect,
      });

      if (onShowToast) {
        onShowToast(
          initialMode === 'story'
            ? 'Story published from Studio Editor!'
            : 'Post published from Studio Editor!'
        );
      }
      onClose();
    } catch {
      if (onShowToast) {
        onShowToast('Could not finish publish — please retry');
      }
    }
  };

  return createPortal(
    <div
      style={{ zIndex: 10000 }}
      className="fixed inset-0 z-[10000] bg-[#0B0D12] flex flex-col overflow-hidden"
    >
      <ThemeProvider>
        <MobileEditor
          initialMedia={initialMedia}
          onClose={onClose}
          onExportComplete={handleExportPublish}
          onPublishPost={handleExportPublish}
        />
      </ThemeProvider>
    </div>,
    document.body
  );
}

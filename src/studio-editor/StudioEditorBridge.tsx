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

  useEffect(() => {
    if (!isOpen && typeof document !== 'undefined') {
      document.body.style.backgroundColor = '';
      document.body.style.color = '';
    }
  }, [isOpen]);

  if (!isOpen || !blobUrl || typeof document === 'undefined') return null;

  const handleExportPublish = async (payload: ExportCompletePayload) => {
    try {
      const exportedUrl = payload.image;
      const isVid = Boolean((payload as ExportCompletePayload & { exportedIsVideo?: boolean }).exportedIsVideo) || mediaType === 'video';
      const finalPreviewUrl = exportedUrl || payload.clips?.[0]?.uri || blobUrl;
      let finalFile: File;
      if (exportedUrl && (exportedUrl.startsWith('blob:') || exportedUrl.startsWith('data:'))) {
        const res = await fetch(exportedUrl);
        const fetchedBlob = await res.blob();
        const actualVid = fetchedBlob.type.startsWith('video/') || isVid;
        finalFile = new File([fetchedBlob], actualVid ? `studio_${Date.now()}.webm` : `studio_${Date.now()}.png`, { type: fetchedBlob.type || (actualVid ? 'video/webm' : 'image/png') });
      } else if (mediaFile instanceof File) {
        finalFile = mediaFile;
      } else if (mediaFile instanceof Blob) {
        finalFile = new File([mediaFile], isVid ? `studio_${Date.now()}.mp4` : `studio_${Date.now()}.jpg`, { type: mediaFile.type || (isVid ? 'video/mp4' : 'image/jpeg') });
      } else {
        const res = await fetch(finalPreviewUrl);
        const fetchedBlob = await res.blob();
        finalFile = new File([fetchedBlob], isVid ? `studio_${Date.now()}.mp4` : `studio_${Date.now()}.jpg`, { type: fetchedBlob.type || (isVid ? 'video/mp4' : 'image/jpeg') });
      }
        (payload.aspectId as any) || (initialMode === 'story' ? '9:16' : 'original');

      onPublish({
        file: finalFile,
        previewUrl: finalPreviewUrl,
        mediaType: finalFile.type.startsWith('video/') ? 'video' : 'image',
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
         initialEditorMode={initialMode} />
      </ThemeProvider>
    </div>,
    document.body
  );
}

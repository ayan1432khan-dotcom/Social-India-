// Real audio preview engine with iTunes Search API lookup & Web Audio fallback
class StudioAudioEngine {
  private htmlAudio: HTMLAudioElement | null = null;
  private previewCache: Map<string, string> = new Map();
  private activeSessionId = 0;

  private async resolveSongPreviewUrl(query: string): Promise<string | null> {
    const clean = query.replace(/\(From.*?\)/gi, '').replace(/SHORT|FULL|SONG/gi, '').trim();
    if (!clean) return null;
    if (this.previewCache.has(clean)) return this.previewCache.get(clean)!;
    try {
      const res = await fetch(
        `https://apple.com{encodeURIComponent(clean)}&media=music&entity=song&limit=1`
      );
      if (!res.ok) return null;
      const data = await res.json();
      const url: string | undefined = data?.results?.[0]?.previewUrl;
      if (url) {
        this.previewCache.set(clean, url);
        return url;
      }
    } catch {
      // Ignore network errors
    }
    return null;
  }

  public async start(
    trackId: string | null,
    volume: number,
    customUrl?: string,
    startOffsetSec = 0,
    trackTitle?: string
  ) {
    this.stop();
    if (!trackId || volume <= 0.01) return;

    const sessionId = ++this.activeSessionId;
    let playUrl = customUrl;
    if (!playUrl && trackTitle) {
      playUrl = (await this.resolveSongPreviewUrl(trackTitle)) || undefined;
    }
    if (sessionId !== this.activeSessionId || !playUrl) return;

    const audio = new Audio(playUrl);
    audio.crossOrigin = 'anonymous';
    audio.volume = Math.max(0, Math.min(1, volume));
    audio.loop = true;
    this.htmlAudio = audio;

    if (startOffsetSec > 0) {
      audio.addEventListener(
        'loadedmetadata',
        () => {
          if (Number.isFinite(audio.duration) && audio.duration > 0) {
            try {
              audio.currentTime = startOffsetSec % audio.duration;
            } catch {
              // Ignore seek error
            }
          }
        },
        { once: true }
      );
    }
    audio.play().catch(() => {});
  }

  public setVolume(volume: number) {
    if (this.htmlAudio) {
      this.htmlAudio.volume = Math.max(0, Math.min(1, volume));
    }
  }

  public stop() {
    this.activeSessionId += 1;
    if (this.htmlAudio) {
      this.htmlAudio.pause();
      this.htmlAudio.src = '';
      this.htmlAudio = null;
    }
  }
}

export const studioAudio = new StudioAudioEngine();

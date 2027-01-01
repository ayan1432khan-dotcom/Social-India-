// Real audio preview engine with iTunes Search API lookup + instant WebAudio unlock
class StudioAudioEngine {
  private htmlAudio: HTMLAudioElement | null = null;
  private previewCache: Map<string, string> = new Map();
  private activeSessionId = 0;

  private async resolveSongPreviewUrl(query: string): Promise<string | null> {
    const clean = query
      .replace(/\(.*?\)/g, '')
      .replace(/\b(SHORT|FULL|SONG|OFFICIAL|VIDEO|AUDIO)\b/gi, '')
      .trim();
    if (!clean) return null;
    if (this.previewCache.has(clean)) return this.previewCache.get(clean)!;

    const apiBase = ['https:/', 'apple.com', 'search'].join('/');
    const endpoints = [
      `${apiBase}?term=${encodeURIComponent(clean)}&country=IN&media=music&entity=song&limit=5`,
      `${apiBase}?term=${encodeURIComponent(clean)}&media=music&entity=song&limit=5`,
    ];

    for (const endpoint of endpoints) {
      try {
        const res = await fetch(endpoint);
        if (!res.ok) continue;
        const data = await res.json();
        const hit = Array.isArray(data?.results)
          ? data.results.find(
              (r: { previewUrl?: string }) =>
                typeof r?.previewUrl === 'string' && r.previewUrl.startsWith('http')
            )
          : null;
        if (hit?.previewUrl) {
          this.previewCache.set(clean, hit.previewUrl);
          return hit.previewUrl;
        }
      } catch {
        // Try next endpoint
      }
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

    // Create & unlock HTMLAudioElement immediately during user tap gesture
    const audio = new Audio();
    audio.preload = 'auto';
    audio.crossOrigin = 'anonymous';
    audio.volume = Math.max(0, Math.min(1, volume));
    audio.loop = true;
    this.htmlAudio = audio;

    const validCustom =
      customUrl &&
      customUrl.startsWith('http') &&
      !customUrl.includes('apple.com{') &&
      customUrl !== 'https://apple.com' &&
      !customUrl.startsWith('https://apple.com')
        ? customUrl
        : undefined;

    let playUrl = validCustom;
    if (!playUrl && trackTitle) {
      playUrl = (await this.resolveSongPreviewUrl(trackTitle)) || undefined;
    }
    if (sessionId !== this.activeSessionId || !playUrl) return;

    audio.src = playUrl;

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

    try {
      await audio.play();
    } catch {
      if (trackTitle && sessionId === this.activeSessionId) {
        const fallbackUrl = await this.resolveSongPreviewUrl(trackTitle);
        if (fallbackUrl && fallbackUrl !== playUrl && sessionId === this.activeSessionId) {
          audio.src = fallbackUrl;
          await audio.play().catch(() => {});
        }
      }
    }
  }

  public setVolume(volume: number) {
    if (this.htmlAudio) {
      this.htmlAudio.volume = Math.max(0, Math.min(1, volume));
    }
  }

  public stop() {
    this.activeSessionId += 1;
    if (this.htmlAudio) {
      try {
        this.htmlAudio.pause();
        this.htmlAudio.src = '';
      } catch {
        // Ignore cleanup error
      }
      this.htmlAudio = null;
    }
  }
}

export const studioAudio = new StudioAudioEngine();

// Real audio preview engine with iTunes Search API lookup
class StudioAudioEngine {
  private htmlAudio: HTMLAudioElement | null = null;
  private previewCache: Map<string, string> = new Map();
  private activeSessionId = 0;

  private async resolveSongPreviewUrl(query: string): Promise<string | null> {
    const clean = query
      .replace(/\(From.*?\)/gi, '')
      .replace(/SHORT|FULL|SONG|OFFICIAL|VIDEO|AUDIO/gi, '')
      .trim();
    if (!clean) return null;
    if (this.previewCache.has(clean)) return this.previewCache.get(clean)!;

    const endpoints = [
      "https://itunes.apple.com" + encodeURIComponent(clean) + "&country=IN&media=music&entity=song&limit=5",
      "https://itunes.apple.com" + encodeURIComponent(clean) + "&media=music&entity=song&limit=5",
    ];

    for (const endpoint of endpoints) {
      try {
        const res = await fetch(endpoint);
        if (!res.ok) continue;
        const data = await res.json();
        const hit = Array.isArray(data?.results)
          ? data.results.find((r: { previewUrl?: string }) => typeof r?.previewUrl === 'string' && r.previewUrl.startsWith('http'))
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
    let playUrl = customUrl && customUrl.startsWith("http") && !customUrl.includes("apple.com{") && customUrl !== "https://apple.com" ? customUrl : undefined;
    if (!playUrl && trackTitle) {
      playUrl = (await this.resolveSongPreviewUrl(trackTitle)) || undefined;
    }
    if (sessionId !== this.activeSessionId || !playUrl) return;

    const audio = new Audio();
    audio.preload = 'auto';
    audio.src = playUrl;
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

    audio.play().catch(async () => {
      // If cached/custom URL failed to play, re-resolve by trackTitle as fallback
      if (trackTitle && sessionId === this.activeSessionId) {
        const fallbackUrl = await this.resolveSongPreviewUrl(trackTitle);
        if (fallbackUrl && fallbackUrl !== playUrl && sessionId === this.activeSessionId) {
          audio.src = fallbackUrl;
          audio.play().catch(() => {});
        }
      }
    });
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

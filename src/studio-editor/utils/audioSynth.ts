// Lightweight Web Audio synth for built-in Social India ambient grooves
class StudioAudioEngine {
  private ctx: AudioContext | null = null;
  private intervalId: number | null = null;
  private gainNode: GainNode | null = null;
  private htmlAudio: HTMLAudioElement | null = null;
  private step = 0;

  private trackChords: Record<string, number[]> = {
    t1: [261.63, 329.63, 392.0, 493.88], // Cmaj7 Lo-Fi
    t2: [293.66, 369.99, 440.0, 523.25], // D7 Golden
    t3: [220.0, 261.63, 329.63, 392.0], // Am7 Ambient
    t4: [349.23, 440.0, 523.25, 659.25], // Fmaj7 Bounce
    hindi: [261.63, 329.63, 392.0, 440.0], // Bollywood Romantic
    bhojpuri: [293.66, 349.23, 440.0, 523.25], // Desi Folk Beat
    punjabi: [220.0, 293.66, 329.63, 440.0], // Bhangra Groove
    english: [261.63, 311.13, 392.0, 466.16], // Synth Pop
    dialogue: [196.0, 233.08, 293.66, 349.23], // Dramatic Minor Pad
    naat: [246.94, 293.66, 369.99, 440.0], // Serene Peaceful Chime
    qawwali: [220.0, 277.18, 329.63, 415.3], // Sufi Raag Progression
  };

  private resolveChord(trackId: string): number[] {
    if (this.trackChords[trackId]) return this.trackChords[trackId];
    if (trackId.startsWith('hindi') || trackId.startsWith('gana')) return this.trackChords.hindi;
    if (trackId.startsWith('bhojpuri')) return this.trackChords.bhojpuri;
    if (trackId.startsWith('punjabi')) return this.trackChords.punjabi;
    if (trackId.startsWith('english')) return this.trackChords.english;
    if (trackId.startsWith('dialogue')) return this.trackChords.dialogue;
    if (trackId.startsWith('naat')) return this.trackChords.naat;
    if (trackId.startsWith('qawwali')) return this.trackChords.qawwali;
    return this.trackChords.t1;
  }

  public start(trackId: string | null, volume: number, customUrl?: string, startOffsetSec = 0) {
    this.stop();
    if (!trackId || volume <= 0.01) return;

    if (customUrl) {
      this.htmlAudio = new Audio(customUrl);
      this.htmlAudio.volume = Math.max(0, Math.min(1, volume));
      this.htmlAudio.loop = true;
      if (startOffsetSec > 0) {
        const audioRef = this.htmlAudio;
        audioRef.addEventListener(
          'loadedmetadata',
          () => {
            if (Number.isFinite(audioRef.duration) && audioRef.duration > 0) {
              try {
                audioRef.currentTime = startOffsetSec % audioRef.duration;
              } catch {
                // Ignore seek error if stream metadata not ready
              }
            }
          },
          { once: true }
        );
      }
      this.htmlAudio.play().catch(() => {});
      return;
    }

    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      this.gainNode = this.ctx.createGain();
      this.gainNode.gain.value = volume * 0.12;
      this.gainNode.connect(this.ctx.destination);

      const chord = this.resolveChord(trackId);
      const playNote = () => {
        if (!this.ctx || !this.gainNode) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const noteGain = this.ctx.createGain();
        osc.type = 'triangle';
        const freq = chord[this.step % chord.length];
        this.step += 1;
        osc.frequency.setValueAtTime(freq, now);

        noteGain.gain.setValueAtTime(0.001, now);
        noteGain.gain.exponentialRampToValueAtTime(0.45, now + 0.05);
        noteGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);

        osc.connect(noteGain);
        noteGain.connect(this.gainNode);
        osc.start(now);
        osc.stop(now + 0.44);
      };

      playNote();
      this.intervalId = window.setInterval(playNote, 480);
    } catch {
      // Ignore Web Audio restrictions if blocked
    }
  }

  public setVolume(volume: number) {
    if (this.htmlAudio) {
      this.htmlAudio.volume = Math.max(0, Math.min(1, volume));
    }
    if (this.gainNode && this.ctx) {
      this.gainNode.gain.setValueAtTime(volume * 0.12, this.ctx.currentTime);
    }
  }

  public stop() {
    if (this.intervalId !== null) {
      window.clearInterval(this.intervalId);
      this.intervalId = null;
    }
    if (this.htmlAudio) {
      this.htmlAudio.pause();
      this.htmlAudio = null;
    }
  }
}

export const studioAudio = new StudioAudioEngine();

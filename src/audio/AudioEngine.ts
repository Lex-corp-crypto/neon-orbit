export type SfxName =
  | 'laser'
  | 'hit'
  | 'explosion'
  | 'dash'
  | 'nova'
  | 'pickup'
  | 'upgrade'
  | 'boss_alert'
  | 'gameover';

export class AudioEngine {
  private bgmMain: HTMLAudioElement | null = null;
  private bgmBoss: HTMLAudioElement | null = null;
  private currentTrack: 'none' | 'main' | 'boss' = 'none';
  private sfxBuffers = new Map<SfxName, HTMLAudioElement[]>();
  private lastPlayed = new Map<SfxName, number>();

  public musicEnabled = true;
  public sfxEnabled = true;

  constructor() {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return;
    this.bgmMain = this.createLoop('./audio/bgm_synthwave.wav', 0.38);
    this.bgmBoss = this.createLoop('./audio/bgm_boss.wav', 0.45);

    const names: SfxName[] = [
      'laser',
      'hit',
      'explosion',
      'dash',
      'nova',
      'pickup',
      'upgrade',
      'boss_alert',
      'gameover',
    ];
    for (const n of names) {
      const pool: HTMLAudioElement[] = [];
      for (let i = 0; i < 4; i++) {
        const a = new Audio(`./audio/sfx_${n}.wav`);
        a.preload = 'auto';
        pool.push(a);
      }
      this.sfxBuffers.set(n, pool);
    }
  }

  private createLoop(src: string, volume: number): HTMLAudioElement {
    const a = new Audio(src);
    a.loop = true;
    a.volume = volume;
    a.preload = 'auto';
    return a;
  }

  public configure(music: boolean, sfx: boolean): void {
    this.musicEnabled = music;
    this.sfxEnabled = sfx;
    if (!music) {
      this.pauseMusic();
    } else if (this.currentTrack !== 'none') {
      const t = this.currentTrack;
      this.currentTrack = 'none';
      this.playMusic(t);
    }
  }

  public playMusic(track: 'main' | 'boss'): void {
    if (this.currentTrack === track) return;
    this.stopMusic();
    this.currentTrack = track;
    if (!this.musicEnabled) return;
    const target = track === 'boss' ? this.bgmBoss : this.bgmMain;
    if (!target) return;
    target.currentTime = 0;
    target.play().catch(() => {
      // Browser autoplay policy until first pointer tap
    });
  }

  public pauseMusic(): void {
    this.bgmMain?.pause();
    this.bgmBoss?.pause();
  }

  public resumeMusic(): void {
    if (!this.musicEnabled || this.currentTrack === 'none') return;
    const target = this.currentTrack === 'boss' ? this.bgmBoss : this.bgmMain;
    target?.play().catch(() => {});
  }

  public stopMusic(): void {
    this.currentTrack = 'none';
    if (this.bgmMain) {
      this.bgmMain.pause();
      this.bgmMain.currentTime = 0;
    }
    if (this.bgmBoss) {
      this.bgmBoss.pause();
      this.bgmBoss.currentTime = 0;
    }
  }

  public playSfx(name: SfxName, volume = 0.55): void {
    if (!this.sfxEnabled) return;
    const now = performance.now();
    const minGap = name === 'laser' ? 75 : name === 'hit' ? 60 : 40;
    if (now - (this.lastPlayed.get(name) ?? 0) < minGap) return;
    this.lastPlayed.set(name, now);

    const pool = this.sfxBuffers.get(name);
    if (!pool || pool.length === 0) return;
    const audio = pool.find((a) => a.paused || a.ended) ?? pool[0];
    audio.volume = volume;
    audio.currentTime = 0;
    audio.play().catch(() => {});
  }
}

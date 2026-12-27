export type OstState = 'none' | 'menu' | 'combat' | 'tension' | 'victory' | 'defeat';

export type FightSfx =
  | 'swing_light'
  | 'swing_heavy'
  | 'clash_metal'
  | 'hit_heavy'
  | 'crit'
  | 'block'
  | 'parry'
  | 'dash'
  | 'jump'
  | 'explosion'
  | 'energy'
  | 'ringout'
  | 'ui_click'
  | 'ko_slowmo';

export class DynamicOstEngine {
  private tracks = new Map<Exclude<OstState, 'none'>, HTMLAudioElement>();
  private sfxPools = new Map<FightSfx, HTMLAudioElement[]>();
  private lastPlayed = new Map<FightSfx, number>();
  private activeState: OstState = 'none';
  private fadeIntervals = new Map<HTMLAudioElement, number>();

  public musicEnabled = true;
  public sfxEnabled = true;

  constructor() {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return;

    const defs: Array<[Exclude<OstState, 'none'>, string, boolean]> = [
      ['menu', './audio/ost_menu.wav', true],
      ['combat', './audio/ost_combat.wav', true],
      ['tension', './audio/ost_tension.wav', true],
      ['victory', './audio/ost_victory.wav', false],
      ['defeat', './audio/ost_defeat.wav', false],
    ];
    for (const [key, src, loop] of defs) {
      const a = new Audio(src);
      a.loop = loop;
      a.volume = 0;
      a.preload = 'auto';
      this.tracks.set(key, a);
    }

    const sfxList: FightSfx[] = [
      'swing_light',
      'swing_heavy',
      'clash_metal',
      'hit_heavy',
      'crit',
      'block',
      'parry',
      'dash',
      'jump',
      'explosion',
      'energy',
      'ringout',
      'ui_click',
      'ko_slowmo',
    ];
    for (const s of sfxList) {
      const pool: HTMLAudioElement[] = [];
      for (let i = 0; i < 4; i++) {
        const el = new Audio(`./audio/sfx_${s}.wav`);
        el.preload = 'auto';
        pool.push(el);
      }
      this.sfxPools.set(s, pool);
    }
  }

  public configure(music: boolean, sfx: boolean): void {
    this.musicEnabled = music;
    this.sfxEnabled = sfx;
    if (!music) {
      for (const a of this.tracks.values()) {
        this.clearFade(a);
        a.pause();
        a.volume = 0;
      }
    } else if (this.activeState !== 'none') {
      const target = this.activeState;
      this.activeState = 'none';
      this.setState(target);
    }
  }

  private clearFade(a: HTMLAudioElement): void {
    const id = this.fadeIntervals.get(a);
    if (id !== undefined) {
      window.clearInterval(id);
      this.fadeIntervals.delete(a);
    }
  }

  private fadeAudio(a: HTMLAudioElement, targetVol: number, ms: number, stopAtZero = false): void {
    this.clearFade(a);
    const steps = 12;
    const stepMs = Math.max(16, Math.round(ms / steps));
    const startVol = a.volume;
    let cur = 0;
    const id = window.setInterval(() => {
      cur++;
      const t = Math.min(1, cur / steps);
      a.volume = Math.max(0, Math.min(1, startVol + (targetVol - startVol) * t));
      if (t >= 1) {
        this.clearFade(a);
        if (stopAtZero && targetVol <= 0.001) {
          a.pause();
        }
      }
    }, stepMs);
    this.fadeIntervals.set(a, id);
  }

  public setState(next: OstState): void {
    if (this.activeState === next) return;
    const prev = this.activeState;
    this.activeState = next;

    if (prev !== 'none') {
      const oldTrack = this.tracks.get(prev);
      if (oldTrack) this.fadeAudio(oldTrack, 0, 420, true);
    }

    if (!this.musicEnabled || next === 'none') return;
    const nextTrack = this.tracks.get(next);
    if (!nextTrack) return;

    if (next === 'victory' || next === 'defeat') {
      nextTrack.currentTime = 0;
    }
    const targetVol = next === 'menu' ? 0.36 : next === 'tension' ? 0.50 : 0.44;
    nextTrack.play().catch(() => {});
    this.fadeAudio(nextTrack, targetVol, 480, false);
  }

  public pause(): void {
    for (const a of this.tracks.values()) a.pause();
  }

  public resume(): void {
    if (!this.musicEnabled || this.activeState === 'none') return;
    this.tracks.get(this.activeState)?.play().catch(() => {});
  }

  public playSfx(name: FightSfx, volume = 0.62): void {
    if (!this.sfxEnabled) return;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const minGap = name === 'swing_light' || name === 'energy' ? 65 : 35;
    if (now - (this.lastPlayed.get(name) ?? 0) < minGap) return;
    this.lastPlayed.set(name, now);

    const pool = this.sfxPools.get(name);
    if (!pool || pool.length === 0) return;
    const el = pool.find((a) => a.paused || a.ended) ?? pool[0];
    el.volume = Math.max(0, Math.min(1, volume));
    el.currentTime = 0;
    el.play().catch(() => {});
  }
}

import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { DynamicOstEngine } from '../audio/DynamicOstEngine';
import { ArenaId } from '../data/arenas';
import {
  FightMode,
  GraphicsQuality,
  MatchOutcomeInput,
  PlayerSave,
} from '../data/progression';
import { OPERATIVE_SKINS, OperativeId, getSkinById } from '../data/skins';
import {
  WEAPONS,
  WeaponDef,
  WeaponFinishId,
  WeaponId,
  getWeapon,
  getWeaponFinish,
} from '../data/weapons';
import {
  BuiltArena3D,
  buildArena3D,
  crackCollapseTileAt,
  getSupportPlatformAt,
  resetArenaHazards,
  updateArena3D,
} from './Arenas3D';
import {
  ArticulatedFighter,
  FighterPoseState,
  animateFighter3D,
  createFighter3D,
} from './HumanoidModel';

export type EngineScreenState =
  | 'showcase'
  | 'intro'
  | 'fighting'
  | 'round_over'
  | 'paused'
  | 'match_over';

export interface FighterHudInfo {
  id: string;
  name: string;
  weaponIcon: string;
  weaponName: string;
  hp: number;
  maxHp: number;
  roundsWon: number;
  combo: number;
  specialReadyRatio: number;
  dashReadyRatio: number;
  heavyReadyRatio: number;
  isBlocking: boolean;
  isShielding: boolean;
}

export interface ArenaHudSnapshot {
  screen: EngineScreenState;
  mode: FightMode;
  arenaId: ArenaId;
  roundNumber: number;
  tournamentStage: number; // 1..4
  survivalWave: number;
  timerSec: number;
  p1: FighterHudInfo | null;
  opponent: FighterHudInfo | null;
  calloutText: string | null;
  calloutColor: string;
  trainingDummyAggro: boolean;
  lastDamageDealt: number;
  winnerName: string | null;
  p1WonMatch: boolean;
  matchStats: {
    kos: number;
    ringOuts: number;
    clashes: number;
    perfectParries: number;
  };
}

export interface FighterInput {
  moveX: number;
  moveZ: number;
  blocking: boolean;
}

interface FighterActor {
  id: string;
  team: 'p1' | 'p2' | 'enemy';
  isHuman: boolean;
  isBoss: boolean;
  name: string;
  skinId: OperativeId;
  weapon: WeaponDef;
  model: ArticulatedFighter;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  grounded: boolean;
  jumpsLeft: number;
  hp: number;
  maxHp: number;
  roundsWon: number;
  radius: number;

  // Combat action states
  pose: FighterPoseState;
  actionTimer: number;
  actionDuration: number;
  actionDidHit: boolean;
  comboStep: number;
  comboWindow: number;
  hitComboCount: number;
  hitComboTimer: number;

  lightCd: number;
  heavyCd: number;
  specialCd: number;
  dashCd: number;
  dashTimer: number;
  dashDirX: number;
  dashDirZ: number;
  blockHeldTime: number;
  blocking: boolean;
  shieldTimer: number;
  stunTimer: number;
  invulnTimer: number;
  hitFlash: number;
  koTumble: number;
  aiThinkTimer: number;
  aiStrafeDir: number;
  aiDifficulty: number;
  overdriveTimer: number;
}

interface Projectile3D {
  mesh: THREE.Mesh;
  ownerId: string;
  team: FighterActor['team'];
  kind: 'bolt' | 'heavy_slug' | 'arrow' | 'javelin' | 'boomerang' | 'vortex_orb';
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  damage: number;
  knockback: number;
  radius: number;
  color: number;
  life: number;
  maxLife: number;
  hitIds: Set<string>;
}

interface VortexField {
  mesh: THREE.Mesh;
  ownerId: string;
  team: FighterActor['team'];
  x: number;
  y: number;
  z: number;
  radius: number;
  life: number;
  color: number;
}

interface ChaosPickup {
  mesh: THREE.Mesh;
  kind: 'heal' | 'overdrive' | 'meteor';
  x: number;
  y: number;
  z: number;
  life: number;
}

interface FxSpark {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

interface ShockRing {
  mesh: THREE.Mesh;
  maxScale: number;
  life: number;
  maxLife: number;
}

export function resolvePillarCollision(
  x: number,
  z: number,
  radius: number,
  pillars: Array<{ x: number; z: number; halfW: number; halfD: number }>
): { x: number; z: number; bounced: boolean } {
  let nx = x;
  let nz = z;
  let bounced = false;
  for (const p of pillars) {
    const cx = Math.max(p.x - p.halfW, Math.min(p.x + p.halfW, nx));
    const cz = Math.max(p.z - p.halfD, Math.min(p.z + p.halfD, nz));
    const dx = nx - cx;
    const dz = nz - cz;
    const d2 = dx * dx + dz * dz;
    if (d2 < radius * radius) {
      bounced = true;
      const d = Math.sqrt(d2);
      if (d > 0.0001) {
        const push = radius - d;
        nx += (dx / d) * push;
        nz += (dz / d) * push;
      } else {
        nx = p.x + p.halfW + radius;
      }
    }
  }
  return { x: nx, z: nz, bounced };
}

export function checkWeaponClashCondition(
  attackerActiveMelee: boolean,
  defenderActiveMelee: boolean,
  distance: number,
  combinedReach: number
): boolean {
  return attackerActiveMelee && defenderActiveMelee && distance <= combinedReach;
}

export class ArenaFighterEngine {
  private container: HTMLElement;
  private audio: DynamicOstEngine;
  private save: PlayerSave;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private keyLight: THREE.DirectionalLight;
  private rimCyan: THREE.PointLight;
  private rimPink: THREE.PointLight;
  private arena!: BuiltArena3D;
  private showcaseFighter: ArticulatedFighter | null = null;

  public screen: EngineScreenState = 'showcase';
  public mode: FightMode = 'duel';
  public trainingDummyAggro = false;

  private rafId = 0;
  private lastTs = 0;
  private elapsed = 0;
  private disposed = false;
  private showcaseAngle = 0.4;
  private showcaseVel = 0;

  private fighters: FighterActor[] = [];
  private projectiles: Projectile3D[] = [];
  private vortexes: VortexField[] = [];
  private chaosPickups: ChaosPickup[] = [];
  private sparks: FxSpark[] = [];
  private shockRings: ShockRing[] = [];
  private holograms: { mesh: THREE.Mesh; life: number }[] = [];

  public p1Input: FighterInput = { moveX: 0, moveZ: 0, blocking: false };
  public p2Input: FighterInput = { moveX: 0, moveZ: 0, blocking: false };

  // Match flow state
  private roundNumber = 1;
  private tournamentStage = 1;
  private survivalWave = 1;
  private matchTimer = 99;
  private introTimer = 0;
  private roundOverTimer = 0;
  private slowMoTimer = 0;
  private hitStopTimer = 0;
  private cameraShake = 0;
  private calloutText: string | null = null;
  private calloutColor = '#00F5FF';
  private calloutTimer = 0;
  private lastDamageDealt = 0;
  private winnerName: string | null = null;
  private p1WonMatch = false;
  private chaosDropTimer = 5.0;
  private hudThrottle = 0;

  private matchStats = {
    kos: 0,
    ringOuts: 0,
    clashes: 0,
    perfectParries: 0,
  };

  private sharedSparkGeo = new THREE.BoxGeometry(0.16, 0.16, 0.16);
  private sharedProjGeo = new THREE.CapsuleGeometry(0.10, 0.45, 4, 6);
  private sharedRingGeo = new THREE.RingGeometry(0.68, 1.0, 30);

  private onHud: (snap: ArenaHudSnapshot) => void;
  private onMatchComplete: (outcome: MatchOutcomeInput) => void;

  constructor(
    container: HTMLElement,
    save: PlayerSave,
    audio: DynamicOstEngine,
    onHud: (snap: ArenaHudSnapshot) => void,
    onMatchComplete: (outcome: MatchOutcomeInput) => void
  ) {
    this.container = container;
    this.save = save;
    this.audio = audio;
    this.onHud = onHud;
    this.onMatchComplete = onMatchComplete;

    this.renderer = new THREE.WebGLRenderer({
      antialias: save.quality !== 'low',
      powerPreference: 'high-performance',
    });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.24;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(
      48,
      (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight),
      0.1,
      140
    );

    const hemi = new THREE.HemisphereLight(0xbbe6ff, 0x261a44, 1.15);
    this.scene.add(hemi);

    this.keyLight = new THREE.DirectionalLight(0xffffff, 2.1);
    this.keyLight.position.set(12, 22, 16);
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 65;
    const d = 22;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.scene.add(this.keyLight);

    const fill = new THREE.DirectionalLight(0x88d8ff, 1.0);
    fill.position.set(-10, 12, -14);
    this.scene.add(fill);

    this.rimCyan = new THREE.PointLight(0x00f5ff, 5.2, 42);
    this.rimCyan.position.set(-14, 9, -10);
    this.scene.add(this.rimCyan);

    this.rimPink = new THREE.PointLight(0xff2e93, 4.4, 42);
    this.rimPink.position.set(14, 8, 12);
    this.scene.add(this.rimPink);

    this.applyQuality(save.quality);
    this.loadArena(save.selectedArena);
    this.rebuildShowcaseFighter();

    window.addEventListener('resize', this.handleResize);
    this.handleResize();
    this.lastTs = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  public applyQuality(q: GraphicsQuality): void {
    const dpr = window.devicePixelRatio || 1;
    this.renderer.setPixelRatio(q === 'low' ? 1 : q === 'medium' ? Math.min(dpr, 1.5) : Math.min(dpr, 2));
    this.renderer.shadowMap.enabled = q !== 'low';
    this.keyLight.castShadow = q !== 'low';
    const mapSize = q === 'high' ? 1024 : 512;
    this.keyLight.shadow.mapSize.set(mapSize, mapSize);
  }

  private handleResize = (): void => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  public syncSave(next: PlayerSave): void {
    const arenaChanged = next.selectedArena !== this.save.selectedArena;
    const fighterChanged =
      next.selectedSkin !== this.save.selectedSkin ||
      next.selectedWeapon !== this.save.selectedWeapon ||
      next.selectedWeaponFinish !== this.save.selectedWeaponFinish;
    const qualityChanged = next.quality !== this.save.quality;

    this.save = next;
    if (qualityChanged) this.applyQuality(next.quality);
    if (arenaChanged && this.screen === 'showcase') {
      this.loadArena(next.selectedArena);
    }
    if (fighterChanged && this.screen === 'showcase') {
      this.rebuildShowcaseFighter();
    }
  }

  public rotateShowcase(deltaX: number): void {
    this.showcaseAngle += deltaX * 0.012;
    this.showcaseVel = deltaX * 0.002;
  }

  public loadArena(arenaId: ArenaId): void {
    if (this.arena) this.scene.remove(this.arena.group);
    const budget = this.save.quality === 'low' ? 60 : this.save.quality === 'medium' ? 140 : 240;
    this.arena = buildArena3D(arenaId, budget);
    this.scene.add(this.arena.group);
    this.scene.background = new THREE.Color(this.arena.def.bgColor);
    this.scene.fog = new THREE.FogExp2(this.arena.def.fogColor, this.arena.def.fogDensity);
    this.rimCyan.color.setHex(this.arena.def.accentColor);
    this.rimPink.color.setHex(this.arena.def.secondaryColor);
  }

  private rebuildShowcaseFighter(): void {
    if (this.showcaseFighter) this.scene.remove(this.showcaseFighter.root);
    this.showcaseFighter = createFighter3D(
      getSkinById(this.save.selectedSkin),
      this.save.selectedWeapon,
      getWeaponFinish(this.save.selectedWeaponFinish),
      1.0
    );
    this.showcaseFighter.root.position.set(0, 0, 0);
    this.scene.add(this.showcaseFighter.root);
  }

  public startMode(mode: FightMode): void {
    this.mode = mode;
    this.clearCombatScene();
    if (this.showcaseFighter) {
      this.scene.remove(this.showcaseFighter.root);
      this.showcaseFighter = null;
    }

    this.loadArena(this.save.selectedArena);
    this.roundNumber = 1;
    this.tournamentStage = 1;
    this.survivalWave = 1;
    this.winnerName = null;
    this.p1WonMatch = false;
    this.matchStats = { kos: 0, ringOuts: 0, clashes: 0, perfectParries: 0 };

    this.setupRoundFighters();
    this.beginRoundIntro();
    this.audio.setState('combat');
    this.emitHud();
  }

  public switchTrainingWeapon(weaponId: WeaponId): void {
    if (this.mode !== 'training') return;
    const p1 = this.fighters.find((f) => f.id === 'p1');
    if (!p1) return;
    this.scene.remove(p1.model.root);
    p1.weapon = getWeapon(weaponId);
    p1.model = createFighter3D(
      getSkinById(p1.skinId),
      weaponId,
      getWeaponFinish(this.save.selectedWeaponFinish)
    );
    p1.model.root.position.set(p1.x, p1.y, p1.z);
    this.scene.add(p1.model.root);
    this.showCallout(`${p1.weapon.icon} ${this.save.lang === 'fr' ? p1.weapon.nameFr : p1.weapon.nameEn}`, '#00F5FF', 1.2);
    this.emitHud();
  }

  public toggleTrainingAggro(): void {
    this.trainingDummyAggro = !this.trainingDummyAggro;
    this.emitHud();
  }

  public returnToMenu(): void {
    this.clearCombatScene();
    this.screen = 'showcase';
    this.loadArena(this.save.selectedArena);
    this.rebuildShowcaseFighter();
    this.audio.setState('menu');
    this.emitHud();
  }

  public togglePause(): void {
    if (this.screen === 'fighting') {
      this.screen = 'paused';
      this.audio.pause();
      this.emitHud();
    } else if (this.screen === 'paused') {
      this.screen = 'fighting';
      this.audio.resume();
      this.emitHud();
    }
  }

  private setupRoundFighters(): void {
    for (const f of this.fighters) this.scene.remove(f.model.root);
    const prevP1Rounds = this.fighters.find((f) => f.id === 'p1')?.roundsWon ?? 0;
    const prevP2Rounds = this.fighters.find((f) => f.id === 'p2')?.roundsWon ?? 0;
    this.fighters = [];
    resetArenaHazards(this.arena);

    const p1 = this.spawnFighter({
      id: 'p1',
      team: 'p1',
      isHuman: true,
      isBoss: false,
      name: getSkinById(this.save.selectedSkin).codeName,
      skinId: this.save.selectedSkin,
      weaponId: this.save.selectedWeapon,
      finishId: this.save.selectedWeaponFinish,
      x: -5.5,
      z: 0,
      yaw: Math.PI / 2,
      maxHp: 120,
      scale: 1.0,
      aiDifficulty: 0,
    });
    p1.roundsWon = this.roundNumber === 1 ? 0 : prevP1Rounds;

    if (this.mode === 'local_2p') {
      const p2 = this.spawnFighter({
        id: 'p2',
        team: 'p2',
        isHuman: true,
        isBoss: false,
        name: `P2 • ${getSkinById(this.save.p2Skin).codeName}`,
        skinId: this.save.p2Skin,
        weaponId: this.save.p2Weapon,
        finishId: 'crimson',
        x: 5.5,
        z: 0,
        yaw: -Math.PI / 2,
        maxHp: 120,
        scale: 1.0,
        aiDifficulty: 0,
      });
      p2.roundsWon = this.roundNumber === 1 ? 0 : prevP2Rounds;
    } else if (this.mode === 'boss') {
      const bossNames = ['GENERAL VEX', 'CHRONO REAPER', 'APEX OVERLORD'];
      const bossSkins: OperativeId[] = ['ronin', 'phantom', 'omega'];
      const bossWeapons: WeaponId[] = ['gravity_hammer', 'dual_blades', 'vortex_cannon'];
      const idx = (this.roundNumber - 1) % 3;
      const boss = this.spawnFighter({
        id: 'p2',
        team: 'enemy',
        isHuman: false,
        isBoss: true,
        name: bossNames[idx],
        skinId: bossSkins[idx],
        weaponId: bossWeapons[idx],
        finishId: idx === 2 ? 'prism' : 'crimson',
        x: 6.2,
        z: 0,
        yaw: -Math.PI / 2,
        maxHp: 280 + idx * 55,
        scale: 1.55,
        aiDifficulty: 0.72 + idx * 0.1,
      });
      boss.roundsWon = prevP2Rounds;
    } else if (this.mode === 'chaos') {
      const count = 2;
      for (let i = 0; i < count; i++) {
        const skin = OPERATIVE_SKINS[(i + 1 + Math.floor(Math.random() * 4)) % OPERATIVE_SKINS.length];
        const wep = WEAPONS[Math.floor(Math.random() * WEAPONS.length)];
        this.spawnFighter({
          id: i === 0 ? 'p2' : `ai_${i}`,
          team: 'enemy',
          isHuman: false,
          isBoss: false,
          name: skin.codeName,
          skinId: skin.id,
          weaponId: wep.id,
          finishId: i === 0 ? 'crimson' : 'solar',
          x: i === 0 ? 5.5 : 0,
          z: i === 0 ? -3.5 : 6.0,
          yaw: -Math.PI / 2,
          maxHp: 95,
          scale: 1.0,
          aiDifficulty: 0.58,
        });
      }
    } else if (this.mode === 'training') {
      this.spawnFighter({
        id: 'p2',
        team: 'enemy',
        isHuman: false,
        isBoss: false,
        name: this.save.lang === 'fr' ? 'MANNEQUIN CYBER' : 'TRAINING DUMMY',
        skinId: 'valkyrie',
        weaponId: 'plasma_katana',
        finishId: 'solar',
        x: 5.0,
        z: 0,
        yaw: -Math.PI / 2,
        maxHp: 200,
        scale: 1.0,
        aiDifficulty: 0.45,
      });
    } else {
      // Duel, Tournament, or Survival
      const stageDiff =
        this.mode === 'tournament'
          ? 0.42 + (this.tournamentStage - 1) * 0.17
          : this.mode === 'survival'
            ? Math.min(0.92, 0.42 + (this.survivalWave - 1) * 0.09)
            : 0.62;
      const oppSkin =
        OPERATIVE_SKINS[
          ((this.mode === 'tournament' ? this.tournamentStage : this.survivalWave + this.roundNumber) %
            (OPERATIVE_SKINS.length - 1)) +
            1
        ];
      const oppWep =
        WEAPONS[
          (this.tournamentStage * 2 + this.survivalWave + this.roundNumber) % WEAPONS.length
        ];
      const opp = this.spawnFighter({
        id: 'p2',
        team: 'enemy',
        isHuman: false,
        isBoss: false,
        name:
          this.mode === 'tournament'
            ? `R${this.tournamentStage} • ${oppSkin.codeName}`
            : oppSkin.codeName,
        skinId: oppSkin.id,
        weaponId: oppWep.id,
        finishId: this.tournamentStage >= 3 ? 'void' : 'crimson',
        x: 5.5,
        z: 0,
        yaw: -Math.PI / 2,
        maxHp: this.mode === 'survival' ? 88 + this.survivalWave * 10 : 120,
        scale: 1.0,
        aiDifficulty: stageDiff,
      });
      opp.roundsWon = this.roundNumber === 1 ? 0 : prevP2Rounds;
    }
  }

  private spawnFighter(cfg: {
    id: string;
    team: FighterActor['team'];
    isHuman: boolean;
    isBoss: boolean;
    name: string;
    skinId: OperativeId;
    weaponId: WeaponId;
    finishId: WeaponFinishId;
    x: number;
    z: number;
    yaw: number;
    maxHp: number;
    scale: number;
    aiDifficulty: number;
  }): FighterActor {
    const skin = getSkinById(cfg.skinId);
    const weapon = getWeapon(cfg.weaponId);
    const model = createFighter3D(
      skin,
      cfg.weaponId,
      getWeaponFinish(cfg.finishId),
      cfg.scale,
      cfg.isBoss
    );
    model.root.position.set(cfg.x, 0, cfg.z);
    model.root.rotation.y = cfg.yaw;
    this.scene.add(model.root);

    const actor: FighterActor = {
      id: cfg.id,
      team: cfg.team,
      isHuman: cfg.isHuman,
      isBoss: cfg.isBoss,
      name: cfg.name,
      skinId: cfg.skinId,
      weapon,
      model,
      x: cfg.x,
      y: 0,
      z: cfg.z,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: cfg.yaw,
      grounded: true,
      jumpsLeft: 2,
      hp: cfg.maxHp,
      maxHp: cfg.maxHp,
      roundsWon: 0,
      radius: 0.65 * cfg.scale,
      pose: 'idle',
      actionTimer: 0,
      actionDuration: 0,
      actionDidHit: false,
      comboStep: 0,
      comboWindow: 0,
      hitComboCount: 0,
      hitComboTimer: 0,
      lightCd: 0,
      heavyCd: 0,
      specialCd: 0,
      dashCd: 0,
      dashTimer: 0,
      dashDirX: 0,
      dashDirZ: 1,
      blockHeldTime: 0,
      blocking: false,
      shieldTimer: 0,
      stunTimer: 0,
      invulnTimer: 0.4,
      hitFlash: 0,
      koTumble: 0,
      aiThinkTimer: 0.35,
      aiStrafeDir: 1,
      aiDifficulty: cfg.aiDifficulty,
      overdriveTimer: 0,
    };
    this.fighters.push(actor);
    return actor;
  }

  private beginRoundIntro(): void {
    this.screen = 'intro';
    this.introTimer = 1.1;
    this.matchTimer = 99;
    this.slowMoTimer = 0;
    const label =
      this.mode === 'tournament'
        ? `TOURNOI ${this.tournamentStage}/4 — ROUND ${this.roundNumber}`
        : this.mode === 'survival'
          ? `SURVIE — VAGUE ${this.survivalWave}`
          : this.mode === 'boss'
            ? `☠️ DÉFI BOSS — ROUND ${this.roundNumber}`
            : this.mode === 'training'
              ? 'ENTRAÎNEMENT LIBRE'
              : `ROUND ${this.roundNumber} — FIGHT!`;
    this.showCallout(label, '#00F5FF', 1.25);
  }

  // Public Combat Actions (for P1 or P2)
  public actionLight(fighterId: 'p1' | 'p2' = 'p1'): void {
    const f = this.fighters.find((x) => x.id === fighterId);
    if (!f || this.screen !== 'fighting' || f.hp <= 0 || f.stunTimer > 0 || f.lightCd > 0) return;
    if (f.actionTimer > 0.06 && f.pose !== 'light_1' && f.pose !== 'light_2') return;

    f.blocking = false;
    f.comboStep = f.comboWindow > 0 ? (f.comboStep % 3) + 1 : 1;
    f.comboWindow = 0.72;
    f.pose = f.comboStep === 1 ? 'light_1' : f.comboStep === 2 ? 'light_2' : 'light_3';
    f.actionDuration = f.weapon.attackCooldown * 0.92;
    f.actionTimer = f.actionDuration;
    f.actionDidHit = false;
    f.lightCd = f.weapon.attackCooldown * (f.overdriveTimer > 0 ? 0.7 : 1);
    this.faceNearestTarget(f);

    if (f.weapon.category === 'melee') {
      this.audio.playSfx('swing_light', 0.52);
      // Forward lunge impulse!
      f.vx += Math.sin(f.yaw) * 4.5;
      f.vz += Math.cos(f.yaw) * 4.5;
    } else {
      this.fireWeaponProjectile(f, false);
    }
  }

  public actionHeavy(fighterId: 'p1' | 'p2' = 'p1'): void {
    const f = this.fighters.find((x) => x.id === fighterId);
    if (!f || this.screen !== 'fighting' || f.hp <= 0 || f.stunTimer > 0 || f.heavyCd > 0) return;
    f.blocking = false;
    f.pose = 'heavy';
    f.actionDuration = f.weapon.category === 'melee' ? 0.44 : 0.34;
    f.actionTimer = f.actionDuration;
    f.actionDidHit = false;
    f.heavyCd = f.weapon.heavyCooldown * (f.overdriveTimer > 0 ? 0.72 : 1);
    this.faceNearestTarget(f);

    if (f.weapon.category === 'melee') {
      this.audio.playSfx('swing_heavy', 0.65);
      f.vx += Math.sin(f.yaw) * 6.5;
      f.vz += Math.cos(f.yaw) * 6.5;
    } else {
      this.fireWeaponProjectile(f, true);
    }
  }

  public actionJump(fighterId: 'p1' | 'p2' = 'p1'): void {
    const f = this.fighters.find((x) => x.id === fighterId);
    if (!f || this.screen !== 'fighting' || f.hp <= 0 || f.stunTimer > 0 || f.jumpsLeft <= 0) return;
    f.vy = f.grounded ? 12.2 : 10.6;
    f.grounded = false;
    f.jumpsLeft -= 1;
    this.audio.playSfx('jump', 0.5);
    this.spawnShockRing(f.x, f.y + 0.08, f.z, 1.5, 0x00f5ff);
  }

  public actionDash(fighterId: 'p1' | 'p2' = 'p1'): void {
    const f = this.fighters.find((x) => x.id === fighterId);
    if (!f || this.screen !== 'fighting' || f.hp <= 0 || f.stunTimer > 0 || f.dashCd > 0) return;
    const inp = fighterId === 'p1' ? this.p1Input : this.p2Input;
    const len = Math.hypot(inp.moveX, inp.moveZ);
    if (len > 0.1) {
      f.dashDirX = inp.moveX / len;
      f.dashDirZ = inp.moveZ / len;
    } else {
      f.dashDirX = Math.sin(f.yaw);
      f.dashDirZ = Math.cos(f.yaw);
    }
    f.dashTimer = 0.20;
    f.dashCd = 2.0;
    f.invulnTimer = Math.max(f.invulnTimer, 0.30);
    this.audio.playSfx('dash', 0.6);
    this.spawnHologram(f);
    this.spawnShockRing(f.x, f.y + 0.2, f.z, 2.2, getSkinById(f.skinId).glowColor);
  }

  public actionSpecial(fighterId: 'p1' | 'p2' = 'p1'): void {
    const f = this.fighters.find((x) => x.id === fighterId);
    if (!f || this.screen !== 'fighting' || f.hp <= 0 || f.stunTimer > 0 || f.specialCd > 0) return;

    f.blocking = false;
    f.specialCd = f.weapon.specialCooldown;
    f.pose = 'special';
    f.actionDuration = 0.42;
    f.actionTimer = 0.42;
    f.actionDidHit = true;
    this.faceNearestTarget(f);

    const glow = f.weapon.defaultColor;
    switch (f.weapon.id) {
      case 'plasma_katana': {
        // Flash Iaido: blinding dash-slash through everything ahead!
        this.audio.playSfx('dash', 0.72);
        f.invulnTimer = Math.max(f.invulnTimer, 0.32);
        this.spawnHologram(f);
        const fx = Math.sin(f.yaw);
        const fz = Math.cos(f.yaw);
        f.vx = fx * 28;
        f.vz = fz * 28;
        this.spawnShockRing(f.x, f.y + 0.5, f.z, 4.2, glow);
        for (const t of this.getOpponentsOf(f)) {
          if (Math.hypot(t.x - f.x, t.z - f.z) < 5.5) {
            this.applyHit(f, t, 30, 14, true, false);
          }
        }
        break;
      }
      case 'dual_blades': {
        // Razor Cyclone: 360° whirlwind slicing foes & enemy projectiles!
        this.audio.playSfx('swing_heavy', 0.75);
        this.spawnShockRing(f.x, f.y + 0.8, f.z, 4.5, glow);
        this.spawnSparks(f.x, f.y + 1.1, f.z, glow, 18);
        for (let i = this.projectiles.length - 1; i >= 0; i--) {
          if (this.projectiles[i].team !== f.team && Math.hypot(this.projectiles[i].x - f.x, this.projectiles[i].z - f.z) < 4.5) {
            this.scene.remove(this.projectiles[i].mesh);
            this.projectiles.splice(i, 1);
          }
        }
        for (const t of this.getOpponentsOf(f)) {
          if (Math.hypot(t.x - f.x, t.z - f.z) < 4.4) {
            this.applyHit(f, t, 28, 13, false, false);
          }
        }
        break;
      }
      case 'gravity_hammer': {
        // Seismic Slam: massive ground shockwave launching enemies skyward & cracking Collapse tiles!
        this.audio.playSfx('explosion', 0.85);
        this.cameraShake = 0.55;
        this.spawnShockRing(f.x, f.y + 0.15, f.z, 6.2, glow);
        this.spawnSparks(f.x, f.y + 0.4, f.z, glow, 22);
        crackCollapseTileAt(this.arena, f.x, f.z);
        for (const t of this.getOpponentsOf(f)) {
          if (Math.hypot(t.x - f.x, t.z - f.z) < 5.8) {
            this.applyHit(f, t, 36, 20, true, true);
            t.vy = 13.5;
            t.grounded = false;
          }
        }
        break;
      }
      case 'volt_spear': {
        // Thunder Javelin: blazing electric spear projectile!
        this.audio.playSfx('energy', 0.75);
        this.spawnProjectile(f, 'javelin', f.yaw, 28, 30, 17, 0.35, glow);
        break;
      }
      case 'chrono_rifle': {
        // Cable Kinesis Reflector Shield!
        this.audio.playSfx('parry', 0.65);
        f.shieldTimer = 2.8;
        this.spawnShockRing(f.x, f.y + 1.0, f.z, 3.2, glow);
        break;
      }
      case 'nova_bow': {
        // Starfall 5-arrow fan!
        this.audio.playSfx('energy', 0.72);
        for (let i = -2; i <= 2; i++) {
          this.spawnProjectile(f, 'arrow', f.yaw + i * 0.14, 29, 15, 9.5, 0.22, glow);
        }
        break;
      }
      case 'quantum_boomerang': {
        // 3 Giant returning boomerangs!
        this.audio.playSfx('swing_heavy', 0.72);
        for (let i = -1; i <= 1; i++) {
          this.spawnProjectile(f, 'boomerang', f.yaw + i * 0.35, 19, 18, 12, 0.55, glow);
        }
        break;
      }
      case 'vortex_cannon': {
        // 3D Singularity Black Hole! Pulls enemies in then blasts them flying!
        this.audio.playSfx('explosion', 0.7);
        const vx = f.x + Math.sin(f.yaw) * 6.0;
        const vz = f.z + Math.cos(f.yaw) * 6.0;
        const mesh = new THREE.Mesh(
          new THREE.IcosahedronGeometry(0.95, 1),
          new THREE.MeshStandardMaterial({
            color: 0xc084fc,
            emissive: 0x9333ea,
            emissiveIntensity: 3.0,
            wireframe: true,
          })
        );
        mesh.position.set(vx, 1.4, vz);
        this.scene.add(mesh);
        this.vortexes.push({
          mesh,
          ownerId: f.id,
          team: f.team,
          x: vx,
          y: 1.4,
          z: vz,
          radius: 7.2,
          life: 2.3,
          color: 0xc084fc,
        });
        break;
      }
    }
  }

  private fireWeaponProjectile(f: FighterActor, isHeavy: boolean): void {
    const col = f.weapon.defaultColor;
    if (f.weapon.id === 'chrono_rifle') {
      this.audio.playSfx(isHeavy ? 'explosion' : 'energy', isHeavy ? 0.65 : 0.45);
      this.spawnProjectile(
        f,
        isHeavy ? 'heavy_slug' : 'bolt',
        f.yaw,
        isHeavy ? 25 : 30,
        isHeavy ? f.weapon.damageHeavy : f.weapon.damageLight,
        isHeavy ? f.weapon.knockbackHeavy : f.weapon.knockbackLight,
        isHeavy ? 0.34 : 0.20,
        col
      );
    } else if (f.weapon.id === 'nova_bow') {
      this.audio.playSfx('energy', 0.55);
      if (isHeavy) {
        for (let i = -1; i <= 1; i++) {
          this.spawnProjectile(f, 'arrow', f.yaw + i * 0.14, 31, f.weapon.damageLight * 0.9, 10, 0.22, col);
        }
      } else {
        this.spawnProjectile(f, 'arrow', f.yaw, 32, f.weapon.damageLight, f.weapon.knockbackLight, 0.22, col);
      }
    } else if (f.weapon.id === 'quantum_boomerang') {
      this.audio.playSfx('swing_light', 0.6);
      this.spawnProjectile(
        f,
        'boomerang',
        f.yaw,
        isHeavy ? 22 : 18,
        isHeavy ? f.weapon.damageHeavy : f.weapon.damageLight,
        isHeavy ? f.weapon.knockbackHeavy : f.weapon.knockbackLight,
        isHeavy ? 0.52 : 0.40,
        col
      );
    } else if (f.weapon.id === 'vortex_cannon') {
      this.audio.playSfx(isHeavy ? 'explosion' : 'energy', 0.6);
      this.spawnProjectile(
        f,
        'vortex_orb',
        f.yaw,
        isHeavy ? 17 : 21,
        isHeavy ? f.weapon.damageHeavy : f.weapon.damageLight,
        isHeavy ? f.weapon.knockbackHeavy : f.weapon.knockbackLight,
        isHeavy ? 0.48 : 0.32,
        col
      );
    }
  }

  private spawnProjectile(
    owner: FighterActor,
    kind: Projectile3D['kind'],
    yaw: number,
    speed: number,
    damage: number,
    knockback: number,
    radius: number,
    color: number
  ): void {
    const geo =
      kind === 'boomerang'
        ? new THREE.TorusGeometry(radius, 0.08, 6, 14)
        : kind === 'vortex_orb' || kind === 'heavy_slug'
          ? new THREE.SphereGeometry(radius, 10, 10)
          : this.sharedProjGeo;
    const mesh = new THREE.Mesh(
      geo,
      new THREE.MeshBasicMaterial({ color })
    );
    const sx = owner.x + Math.sin(yaw) * 1.1;
    const sy = owner.y + 1.25;
    const sz = owner.z + Math.cos(yaw) * 1.1;
    mesh.position.set(sx, sy, sz);
    if (kind === 'boomerang') {
      mesh.rotation.x = Math.PI / 2;
    } else if (kind === 'bolt' || kind === 'arrow' || kind === 'javelin') {
      mesh.rotation.x = Math.PI / 2;
      mesh.rotation.z = -yaw;
    }
    this.scene.add(mesh);

    this.projectiles.push({
      mesh,
      ownerId: owner.id,
      team: owner.team,
      kind,
      x: sx,
      y: sy,
      z: sz,
      vx: Math.sin(yaw) * speed,
      vy: 0,
      vz: Math.cos(yaw) * speed,
      damage,
      knockback,
      radius,
      color,
      life: kind === 'boomerang' ? 1.85 : 2.1,
      maxLife: kind === 'boomerang' ? 1.85 : 2.1,
      hitIds: new Set(),
    });
  }

  private loop = (ts: number): void => {
    if (this.disposed) return;
    const rawDt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
    this.lastTs = ts;

    let simDt = rawDt;
    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - rawDt);
      simDt = 0;
    } else if (this.slowMoTimer > 0) {
      this.slowMoTimer = Math.max(0, this.slowMoTimer - rawDt);
      simDt = rawDt * 0.28;
    }

    this.elapsed += simDt;
    if (this.calloutTimer > 0) {
      this.calloutTimer = Math.max(0, this.calloutTimer - rawDt);
      if (this.calloutTimer === 0) this.calloutText = null;
    }
    if (this.cameraShake > 0) this.cameraShake = Math.max(0, this.cameraShake - rawDt * 2.4);

    if (this.screen === 'showcase') {
      updateArena3D(this.arena, rawDt, this.elapsed, 0.5);
      this.updateShowcase(rawDt);
    } else if (this.screen === 'intro') {
      updateArena3D(this.arena, simDt, this.elapsed, 0.6);
      this.introTimer -= rawDt;
      for (const f of this.fighters) {
        animateFighter3D(f.model, rawDt, this.elapsed, {
          pose: 'idle',
          poseProgress: 0,
          speedRatio: 0,
          shieldActive: false,
          hitFlash: 0,
        });
      }
      this.updateFightCamera(rawDt);
      if (this.introTimer <= 0) {
        this.screen = 'fighting';
        this.emitHud();
      }
    } else if (this.screen === 'fighting') {
      const chaosMult = this.mode === 'chaos' ? 1.55 : 1.0;
      updateArena3D(this.arena, simDt, this.elapsed, chaosMult);
      if (simDt > 0) {
        this.updateFightSimulation(simDt);
      }
      this.updateFightCamera(rawDt);
    } else if (this.screen === 'round_over') {
      updateArena3D(this.arena, simDt, this.elapsed, 0.5);
      if (simDt > 0) this.updateFx(simDt);
      for (const f of this.fighters) {
        if (f.hp <= 0) {
          f.koTumble += simDt * 5.2;
          f.vy -= 28 * simDt;
          f.x += f.vx * simDt;
          f.y = Math.max(f.y + f.vy * simDt, this.arena.def.hasRingOut ? -15 : 0);
          f.z += f.vz * simDt;
          f.model.root.position.set(f.x, f.y, f.z);
        }
        animateFighter3D(f.model, rawDt, this.elapsed, {
          pose: f.hp <= 0 ? 'ko' : 'victory',
          poseProgress: 0,
          speedRatio: 0,
          shieldActive: false,
          hitFlash: 0,
          tumbleAngle: f.koTumble,
        });
      }
      this.updateFightCamera(rawDt);
      this.roundOverTimer -= rawDt;
      if (this.roundOverTimer <= 0) {
        this.advanceAfterRound();
      }
    } else {
      this.updateFightCamera(rawDt);
    }

    this.renderer.render(this.scene, this.camera);

    this.hudThrottle += rawDt;
    if (this.hudThrottle >= 0.06) {
      this.hudThrottle = 0;
      this.emitHud();
    }

    this.rafId = requestAnimationFrame(this.loop);
  };

  private updateShowcase(dt: number): void {
    this.showcaseAngle += dt * 0.45 + this.showcaseVel;
    this.showcaseVel *= 0.92;
    if (this.showcaseFighter) {
      animateFighter3D(this.showcaseFighter, dt, this.elapsed, {
        pose: 'idle',
        poseProgress: 0,
        speedRatio: 0,
        shieldActive: false,
        hitFlash: 0,
      });
    }
    const r = 3.9;
    this.camera.position.set(
      Math.sin(this.showcaseAngle) * r,
      1.85 + Math.sin(this.elapsed * 0.9) * 0.08,
      Math.cos(this.showcaseAngle) * r
    );
    this.camera.lookAt(0, 1.25, 0);
  }

  private updateFightSimulation(dt: number): void {
    if (this.mode !== 'training' && this.mode !== 'survival') {
      this.matchTimer = Math.max(0, this.matchTimer - dt);
    }

    // Dynamic OST tension shift on Low HP or Final Round!
    const p1 = this.fighters.find((f) => f.id === 'p1');
    const opp = this.fighters.find((f) => f.id !== 'p1' && f.hp > 0);
    const highTension =
      (p1 && p1.hp / p1.maxHp < 0.32) ||
      (opp && opp.hp / opp.maxHp < 0.35) ||
      (this.roundNumber >= 3);
    this.audio.setState(highTension ? 'tension' : 'combat');

    // Chaos Arena sky drops!
    if (this.mode === 'chaos') {
      this.chaosDropTimer -= dt;
      if (this.chaosDropTimer <= 0 && this.chaosPickups.length < 3) {
        this.chaosDropTimer = 5.2;
        this.spawnChaosDrop();
      }
    }

    // Update Fighters (Inputs, AI, 3D Physics, Hazards, Melee Hits & Clashes)
    for (const f of this.fighters) {
      if (f.hp <= 0) {
        f.koTumble += dt * 6;
        f.vy -= 28 * dt;
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        f.z += f.vz * dt;
        f.model.root.position.set(f.x, f.y, f.z);
        animateFighter3D(f.model, dt, this.elapsed, {
          pose: 'ko',
          poseProgress: 0,
          speedRatio: 0,
          shieldActive: false,
          hitFlash: 0,
          tumbleAngle: f.koTumble,
        });
        continue;
      }

      if (f.lightCd > 0) f.lightCd = Math.max(0, f.lightCd - dt);
      if (f.heavyCd > 0) f.heavyCd = Math.max(0, f.heavyCd - dt);
      if (f.specialCd > 0) f.specialCd = Math.max(0, f.specialCd - dt);
      if (f.dashCd > 0) f.dashCd = Math.max(0, f.dashCd - dt);
      if (f.shieldTimer > 0) f.shieldTimer = Math.max(0, f.shieldTimer - dt);
      if (f.stunTimer > 0) f.stunTimer = Math.max(0, f.stunTimer - dt);
      if (f.invulnTimer > 0) f.invulnTimer = Math.max(0, f.invulnTimer - dt);
      if (f.hitFlash > 0) f.hitFlash = Math.max(0, f.hitFlash - dt * 5);
      if (f.comboWindow > 0) f.comboWindow = Math.max(0, f.comboWindow - dt);
      if (f.overdriveTimer > 0) f.overdriveTimer = Math.max(0, f.overdriveTimer - dt);
      if (f.hitComboTimer > 0) {
        f.hitComboTimer -= dt;
        if (f.hitComboTimer <= 0) f.hitComboCount = 0;
      }

      let moveX = 0;
      let moveZ = 0;
      if (f.isHuman) {
        const inp = f.id === 'p1' ? this.p1Input : this.p2Input;
        moveX = inp.moveX;
        moveZ = inp.moveZ;
        f.blocking = inp.blocking && f.actionTimer <= 0 && f.stunTimer <= 0;
      } else {
        const ai = this.updateAiController(f, dt);
        moveX = ai.mx;
        moveZ = ai.mz;
      }

      if (f.blocking) f.blockHeldTime += dt;
      else f.blockHeldTime = 0;

      // Active attack hit window & WEAPON CLASH CHECK!
      if (f.actionTimer > 0) {
        f.actionTimer = Math.max(0, f.actionTimer - dt);
        const progress = 1 - f.actionTimer / Math.max(0.01, f.actionDuration);
        const isMeleeSwing =
          f.weapon.category === 'melee' &&
          (f.pose === 'light_1' || f.pose === 'light_2' || f.pose === 'light_3' || f.pose === 'heavy');
        const hitFrame = f.pose === 'heavy' ? progress >= 0.42 : progress >= 0.28;

        if (isMeleeSwing && hitFrame && !f.actionDidHit) {
          f.actionDidHit = true;
          this.resolveMeleeHit(f, f.pose === 'heavy');
        }
        if (f.actionTimer === 0) {
          f.pose = 'idle';
        }
      }

      // 3D Physics Movement + Gravity + Platforms + Ring-Out
      const moveSpeed = 9.0 * f.weapon.weight * (f.blocking ? 0.35 : 1.0) * (f.overdriveTimer > 0 ? 1.25 : 1.0);
      let speedRatio = 0;

      if (f.dashTimer > 0) {
        f.dashTimer = Math.max(0, f.dashTimer - dt);
        f.vx = f.dashDirX * 22;
        f.vz = f.dashDirZ * 22;
        speedRatio = 1.4;
      } else if (f.stunTimer <= 0) {
        const len = Math.hypot(moveX, moveZ);
        if (len > 0.06) {
          const clamped = Math.min(1, len);
          const nx = (moveX / len) * clamped;
          const nz = (moveZ / len) * clamped;
          const accel = f.grounded ? 14 : 6;
          f.vx = THREE.MathUtils.lerp(f.vx, nx * moveSpeed, Math.min(1, dt * accel));
          f.vz = THREE.MathUtils.lerp(f.vz, nz * moveSpeed, Math.min(1, dt * accel));
          speedRatio = clamped;
          if (f.actionTimer <= 0) {
            const targetYaw = Math.atan2(nx, nz);
            f.yaw = this.lerpAngle(f.yaw, targetYaw, dt * 12);
          }
        } else {
          const drag = f.grounded ? 10 : 2.2;
          f.vx = THREE.MathUtils.lerp(f.vx, 0, Math.min(1, dt * drag));
          f.vz = THREE.MathUtils.lerp(f.vz, 0, Math.min(1, dt * drag));
        }
      } else {
        f.vx *= 0.94;
        f.vz *= 0.94;
      }

      // Gravity & vertical position
      f.vy -= 28 * dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.z += f.vz * dt;

      // Support platform landing & moving platform carry!
      const support = getSupportPlatformAt(this.arena, f.x, f.y, f.z, f.radius);
      if (support && f.vy <= 0 && f.y <= support.y + 0.08) {
        f.y = support.y;
        f.vy = 0;
        f.grounded = true;
        f.jumpsLeft = 2;
        if (support.moving) {
          f.x += support.moving.vx * dt;
          f.z += support.moving.vz * dt;
        }
      } else {
        f.grounded = false;
      }

      // Walls & Pillar Collisions (with wall-bounce on heavy knockback!)
      const col = resolvePillarCollision(f.x, f.z, f.radius, this.arena.pillars);
      f.x = col.x;
      f.z = col.z;
      if (this.arena.hasWalls) {
        const lim = this.arena.boundHalfSize - f.radius - 0.5;
        if (Math.abs(f.x) > lim) {
          f.x = Math.sign(f.x) * lim;
          if (Math.abs(f.vx) > 10) {
            f.vx = -f.vx * 0.55;
            this.spawnSparks(f.x, f.y + 1.0, f.z, 0x00f5ff, 8);
          } else {
            f.vx = 0;
          }
        }
        if (Math.abs(f.z) > lim) {
          f.z = Math.sign(f.z) * lim;
          if (Math.abs(f.vz) > 10) {
            f.vz = -f.vz * 0.55;
            this.spawnSparks(f.x, f.y + 1.0, f.z, 0x00f5ff, 8);
          } else {
            f.vz = 0;
          }
        }
      }

      // Arena Hazard Collisions (Reactor Shockwaves & Abyss Geysers!)
      for (const h of this.arena.hazards) {
        if (!h.active) continue;
        const d = Math.hypot(f.x - h.x, f.z - h.z);
        if (h.type === 'reactor_wave' && f.y < 1.1 && Math.abs(d - h.radius) < 0.85 && f.invulnTimer <= 0) {
          f.hp = Math.max(0, f.hp - 16);
          f.invulnTimer = 0.7;
          f.vy = 8.5;
          f.vx += (f.x / Math.max(0.1, d)) * 12;
          f.vz += (f.z / Math.max(0.1, d)) * 12;
          f.hitFlash = 1.0;
          this.audio.playSfx('explosion', 0.6);
          this.cameraShake = 0.35;
          if (f.hp <= 0) this.handleFighterKO(f, false);
        } else if (h.type === 'abyss_geyser' && d < h.radius && f.y < 4.5 && f.vy < 10) {
          f.vy = 16.5;
          f.grounded = false;
          f.vx += (Math.random() - 0.5) * 9;
          f.vz += (Math.random() - 0.5) * 9;
          this.audio.playSfx('energy', 0.55);
          this.spawnSparks(f.x, f.y + 0.5, f.z, 0xc77dff, 10);
        }
      }

      // RING-OUT CHECK!!
      if (f.y < -5.8) {
        f.hp = 0;
        this.handleFighterKO(f, true);
        continue;
      }

      // Sync 3D model transform & animation
      f.model.root.position.set(f.x, f.y, f.z);
      f.model.root.rotation.y = f.yaw;
      const pose: FighterPoseState =
        f.stunTimer > 0
          ? 'stun'
          : f.actionTimer > 0
            ? f.pose
            : f.blocking
              ? 'block'
              : !f.grounded
                ? 'air'
                : speedRatio > 0.1
                  ? 'run'
                  : 'idle';
      animateFighter3D(f.model, dt, this.elapsed, {
        pose,
        poseProgress: f.actionDuration > 0 ? 1 - f.actionTimer / f.actionDuration : 0,
        speedRatio,
        shieldActive: f.shieldTimer > 0,
        hitFlash: f.hitFlash,
      });
    }

    this.updateProjectiles(dt);
    this.updateVortexes(dt);
    this.updateChaosPickups(dt);
    this.updateFx(dt);
  }

  private resolveMeleeHit(attacker: FighterActor, isHeavy: boolean): void {
    const reach = attacker.weapon.reach * (attacker.isBoss ? 1.35 : 1.0);
    if (isHeavy) {
      crackCollapseTileAt(
        this.arena,
        attacker.x + Math.sin(attacker.yaw) * 1.8,
        attacker.z + Math.cos(attacker.yaw) * 1.8
      );
    }

    for (const target of this.getOpponentsOf(attacker)) {
      const dist = Math.hypot(target.x - attacker.x, target.z - attacker.z);
      const dy = Math.abs(target.y - attacker.y);
      if (dist > reach + target.radius || dy > 2.4) continue;

      // CHECK FOR EPIC WEAPON CLASH!!
      const targetSwinging =
        target.weapon.category === 'melee' &&
        target.actionTimer > 0 &&
        (target.pose === 'light_1' || target.pose === 'light_2' || target.pose === 'light_3' || target.pose === 'heavy');
      if (checkWeaponClashCondition(true, targetSwinging, dist, reach + target.weapon.reach * 0.5)) {
        this.triggerWeaponClash(attacker, target);
        return;
      }

      const dmg = isHeavy ? attacker.weapon.damageHeavy : attacker.weapon.damageLight;
      const kb = isHeavy ? attacker.weapon.knockbackHeavy : attacker.weapon.knockbackLight;
      this.applyHit(attacker, target, dmg, kb, isHeavy, !attacker.grounded);
    }
  }

  private triggerWeaponClash(a: FighterActor, b: FighterActor): void {
    this.matchStats.clashes += 1;
    this.hitStopTimer = 0.12;
    this.cameraShake = 0.42;
    this.audio.playSfx('clash_metal', 0.85);
    const mx = (a.x + b.x) * 0.5;
    const my = (a.y + b.y) * 0.5 + 1.25;
    const mz = (a.z + b.z) * 0.5;
    this.spawnSparks(mx, my, mz, 0xffd60a, 24);
    this.spawnShockRing(mx, my, mz, 3.8, 0xffffff);
    this.showCallout('⚔️ CLASH!', '#FFD60A', 0.9);

    const dx = b.x - a.x || 1;
    const dz = b.z - a.z;
    const d = Math.hypot(dx, dz) || 1;
    a.vx = -(dx / d) * 11;
    a.vz = -(dz / d) * 11;
    b.vx = (dx / d) * 11;
    b.vz = (dz / d) * 11;
    a.actionDidHit = true;
    b.actionDidHit = true;
  }

  private applyHit(
    attacker: FighterActor,
    target: FighterActor,
    baseDamage: number,
    baseKnockback: number,
    isHeavy: boolean,
    isAerial: boolean
  ): void {
    if (target.hp <= 0 || target.invulnTimer > 0) return;

    // Check Block & PERFECT PARRY!
    if (target.blocking) {
      if (target.blockHeldTime <= 0.26) {
        // PERFECT PARRY!!
        if (target.id === 'p1') this.matchStats.perfectParries += 1;
        attacker.stunTimer = 1.15;
        attacker.actionTimer = 0;
        this.hitStopTimer = 0.11;
        this.cameraShake = 0.35;
        this.audio.playSfx('parry', 0.85);
        this.spawnShockRing(target.x, target.y + 1.1, target.z, 3.6, 0x00f5ff);
        this.spawnSparks(target.x, target.y + 1.2, target.z, 0x00f5ff, 18);
        this.showCallout('🛡️ PARADE PARFAITE!', '#00F5FF', 1.0);
        return;
      }
      if (isHeavy) {
        // Heavy breaks guard!
        target.blocking = false;
        target.stunTimer = 0.75;
        this.showCallout('💥 GARDE BRISÉE!', '#FF7A00', 0.9);
      } else {
        baseDamage *= 0.25;
        baseKnockback *= 0.30;
        this.audio.playSfx('block', 0.65);
        this.spawnSparks(target.x, target.y + 1.2, target.z, 0x38bdf8, 8);
      }
    }

    const isCrit = Math.random() < attacker.weapon.critChance || isAerial;
    const aiBalance = !attacker.isHuman && !attacker.isBoss && attacker.weapon.category !== 'melee' ? 0.68 : 1.0;
    const dmg = Math.round(
      baseDamage * aiBalance * (isCrit ? 1.5 : 1.0) * (attacker.overdriveTimer > 0 ? 1.3 : 1.0)
    );
    const kb = baseKnockback * (isCrit ? 1.28 : 1.0) * (target.isBoss ? 0.55 : 1.0);

    target.hp = Math.max(0, target.hp - dmg);
    target.hitFlash = 1.0;
    attacker.hitComboCount += 1;
    attacker.hitComboTimer = 2.6;
    if (attacker.id === 'p1') this.lastDamageDealt = dmg;

    // Knockback momentum physics!
    const dx = target.x - attacker.x;
    const dz = target.z - attacker.z;
    const dist = Math.hypot(dx, dz) || 0.01;
    target.vx = (dx / dist) * kb;
    target.vz = (dz / dist) * kb;
    if (isHeavy || isCrit) {
      target.vy = Math.max(target.vy, 7.2);
      target.grounded = false;
      this.hitStopTimer = 0.06;
      this.cameraShake = Math.max(this.cameraShake, 0.32);
      this.audio.playSfx(isCrit ? 'crit' : 'hit_heavy', 0.75);
      if (isCrit) this.showCallout(`⚡ CRITIQUE -${dmg}!`, '#FFD60A', 0.7);
    } else {
      this.cameraShake = Math.max(this.cameraShake, 0.12);
      this.audio.playSfx('hit_heavy', 0.48);
    }

    this.spawnSparks(target.x, target.y + 1.2, target.z, isCrit ? 0xffd60a : attacker.weapon.defaultColor, isHeavy ? 18 : 10);

    if (target.hp <= 0) {
      this.handleFighterKO(target, false);
    }
  }

  private handleFighterKO(victim: FighterActor, isRingOut: boolean): void {
    // Training dummy auto-respawns!
    if (this.mode === 'training') {
      victim.hp = victim.maxHp;
      victim.x = victim.id === 'p1' ? -5 : 5;
      victim.y = 1.5;
      victim.z = 0;
      victim.vx = victim.vy = victim.vz = 0;
      this.showCallout(isRingOut ? '🌌 RING-OUT! (RESET)' : '💥 K.O.! (RESET)', '#00FF88', 1.1);
      return;
    }

    if (victim.team !== 'p1') {
      this.matchStats.kos += 1;
      if (isRingOut) this.matchStats.ringOuts += 1;
    }

    this.slowMoTimer = 0.78;
    this.cameraShake = 0.65;
    this.audio.playSfx(isRingOut ? 'ringout' : 'ko_slowmo', 0.85);
    this.spawnShockRing(victim.x, Math.max(0.2, victim.y + 0.5), victim.z, 6.0, 0xff2a54);
    this.spawnSparks(victim.x, Math.max(0.5, victim.y + 1.0), victim.z, 0xff2a54, 28);

    // Check if round/match ended!
    const p1 = this.fighters.find((f) => f.id === 'p1')!;
    const aliveEnemies = this.fighters.filter((f) => f.team !== 'p1' && f.hp > 0);

    if (p1.hp <= 0) {
      const opp = this.fighters.find((f) => f.id === 'p2');
      if (opp) opp.roundsWon += 1;
      this.screen = 'round_over';
      this.roundOverTimer = 2.0;
      this.showCallout(isRingOut ? '🌌 RING-OUT!' : '☠️ K.O.!', '#FF2A54', 1.8);
    } else if (aliveEnemies.length === 0) {
      p1.roundsWon += 1;
      this.screen = 'round_over';
      this.roundOverTimer = 2.0;
      this.showCallout(isRingOut ? '🌌 RING-OUT K.O.!' : '🏆 K.O.!', '#FFD60A', 1.8);
    }
  }

  private advanceAfterRound(): void {
    const p1 = this.fighters.find((f) => f.id === 'p1')!;
    const opp = this.fighters.find((f) => f.id === 'p2');

    if (this.mode === 'survival') {
      if (p1.hp <= 0) {
        this.finishMatch(false, opp?.name ?? 'ARENA');
      } else {
        this.survivalWave += 1;
        this.roundNumber += 1;
        const carryHp = Math.min(p1.maxHp, p1.hp + Math.round(p1.maxHp * 0.35));
        this.setupRoundFighters();
        const newP1 = this.fighters.find((f) => f.id === 'p1')!;
        newP1.hp = carryHp;
        this.beginRoundIntro();
      }
      return;
    }

    if (this.mode === 'chaos' || this.mode === 'boss') {
      if (p1.hp <= 0) {
        this.finishMatch(false, opp?.name ?? 'WARLORD');
      } else {
        this.finishMatch(true, p1.name);
      }
      return;
    }

    if (this.mode === 'tournament') {
      if (p1.hp <= 0) {
        this.finishMatch(false, opp?.name ?? 'CHALLENGER');
      } else if (this.tournamentStage >= 4) {
        this.finishMatch(true, p1.name);
      } else {
        this.tournamentStage += 1;
        this.roundNumber = 1;
        this.setupRoundFighters();
        this.beginRoundIntro();
      }
      return;
    }

    // DUEL & LOCAL 2P: Best of 3 (first to 2 rounds!)
    if (p1.roundsWon >= 2) {
      this.finishMatch(true, p1.name);
    } else if ((opp?.roundsWon ?? 0) >= 2) {
      this.finishMatch(false, opp?.name ?? 'OPPONENT');
    } else {
      this.roundNumber += 1;
      this.setupRoundFighters();
      this.beginRoundIntro();
    }
  }

  private finishMatch(p1Won: boolean, winnerName: string): void {
    this.screen = 'match_over';
    this.p1WonMatch = p1Won;
    this.winnerName = winnerName;
    this.audio.setState(p1Won ? 'victory' : 'defeat');
    this.onMatchComplete({
      mode: this.mode,
      won: p1Won,
      kos: this.matchStats.kos,
      ringOuts: this.matchStats.ringOuts,
      clashes: this.matchStats.clashes,
      perfectParries: this.matchStats.perfectParries,
      survivalWave: this.mode === 'survival' ? this.survivalWave : undefined,
      tournamentCompleted: this.mode === 'tournament' && p1Won,
      bossDefeated: this.mode === 'boss' && p1Won,
    });
    this.emitHud();
  }

  private updateAiController(ai: FighterActor, dt: number): { mx: number; mz: number } {
    if (this.mode === 'training' && !this.trainingDummyAggro) {
      ai.blocking = false;
      return { mx: 0, mz: 0 };
    }
    const target = this.getOpponentsOf(ai)[0];
    if (!target) return { mx: 0, mz: 0 };

    const dx = target.x - ai.x;
    const dz = target.z - ai.z;
    const dist = Math.hypot(dx, dz) || 0.01;
    ai.yaw = this.lerpAngle(ai.yaw, Math.atan2(dx, dz), dt * 9);

    // Smart edge awareness (avoid walking off void edge!)
    if (this.arena.def.hasRingOut) {
      const edgeDist = Math.hypot(ai.x, ai.z);
      if (edgeDist > this.arena.boundHalfSize - 2.6) {
        return { mx: -ai.x / edgeDist, mz: -ai.z / edgeDist };
      }
    }

    // Jump over reactor waves!
    for (const h of this.arena.hazards) {
      if (h.type === 'reactor_wave' && h.active && ai.grounded) {
        const hd = Math.hypot(ai.x - h.x, ai.z - h.z);
        if (Math.abs(hd - h.radius) < 2.2) {
          this.actionJumpForActor(ai);
        }
      }
    }

    ai.aiThinkTimer -= dt;
    if (ai.aiThinkTimer <= 0) {
      ai.aiThinkTimer = 0.42 + (1 - ai.aiDifficulty) * 0.55;
      ai.aiStrafeDir = Math.random() < 0.5 ? 1 : -1;
      ai.blocking = false;

      // React to incoming attacks by blocking or dashing!
      if (target.actionTimer > 0 && dist < 4.5 && Math.random() < ai.aiDifficulty * 0.55) {
        if (Math.random() < 0.55) ai.blocking = true;
        else this.actionDashForActor(ai, -dx / dist, -dz / dist);
      } else if (ai.specialCd <= 0 && dist < ai.weapon.reach + 2.5 && Math.random() < ai.aiDifficulty * 0.45) {
        this.actionSpecialForActor(ai);
      } else if (dist <= ai.weapon.reach + 0.5) {
        if (Math.random() < 0.35 && ai.heavyCd <= 0) this.actionHeavyForActor(ai);
        else if (ai.lightCd <= 0) this.actionLightForActor(ai);
      }
    }

    const desiredRange = ai.weapon.category === 'ranged' ? 8.5 : ai.weapon.reach * 0.78;
    if (dist > desiredRange + 0.6) {
      return { mx: dx / dist, mz: dz / dist };
    }
    if (dist < desiredRange - 1.5 && ai.weapon.category === 'ranged') {
      return { mx: -dx / dist, mz: -dz / dist };
    }
    return {
      mx: (-dz / dist) * ai.aiStrafeDir * 0.65,
      mz: (dx / dist) * ai.aiStrafeDir * 0.65,
    };
  }

  // Helpers so AI & P1/P2 share the exact same combat verbs!
  private actionLightForActor(f: FighterActor) {
    if (f.id === 'p1' || f.id === 'p2') {
      this.actionLight(f.id);
      return;
    }
    f.pose = 'light_1';
    f.actionDuration = f.weapon.attackCooldown * 0.92;
    f.actionTimer = f.actionDuration;
    f.actionDidHit = false;
    f.lightCd = f.weapon.attackCooldown;
    if (f.weapon.category === 'melee') this.audio.playSfx('swing_light', 0.4);
    else this.fireWeaponProjectile(f, false);
  }
  private actionHeavyForActor(f: FighterActor) {
    if (f.id === 'p1' || f.id === 'p2') {
      this.actionHeavy(f.id);
      return;
    }
    f.pose = 'heavy';
    f.actionDuration = 0.44;
    f.actionTimer = 0.44;
    f.actionDidHit = false;
    f.heavyCd = f.weapon.heavyCooldown;
    if (f.weapon.category === 'melee') this.audio.playSfx('swing_heavy', 0.5);
    else this.fireWeaponProjectile(f, true);
  }
  private actionSpecialForActor(f: FighterActor) {
    if (f.id === 'p1' || f.id === 'p2') {
      this.actionSpecial(f.id);
      return;
    }
    f.specialCd = f.weapon.specialCooldown;
    this.fireWeaponProjectile(f, true);
  }
  private actionJumpForActor(f: FighterActor) {
    if (f.jumpsLeft <= 0) return;
    f.vy = 11.8;
    f.grounded = false;
    f.jumpsLeft -= 1;
  }
  private actionDashForActor(f: FighterActor, dx: number, dz: number) {
    if (f.dashCd > 0) return;
    f.dashDirX = dx;
    f.dashDirZ = dz;
    f.dashTimer = 0.18;
    f.dashCd = 2.4;
    f.invulnTimer = 0.25;
  }

  private updateProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;

      // Returning Quantum Boomerang physics!!
      if (p.kind === 'boomerang') {
        p.mesh.rotation.z += dt * 18;
        if (p.life < p.maxLife * 0.55) {
          const owner = this.fighters.find((f) => f.id === p.ownerId);
          if (owner) {
            const dx = owner.x - p.x;
            const dz = owner.z - p.z;
            const d = Math.hypot(dx, dz) || 1;
            p.vx = THREE.MathUtils.lerp(p.vx, (dx / d) * 24, dt * 5.5);
            p.vz = THREE.MathUtils.lerp(p.vz, (dz / d) * 24, dt * 5.5);
            if (p.hitIds.size > 0 && p.life < p.maxLife * 0.45) {
              p.hitIds.clear(); // Hits AGAIN on the return path!
            }
            if (d < 1.1 && p.life < p.maxLife * 0.45) {
              this.scene.remove(p.mesh);
              this.projectiles.splice(i, 1);
              continue;
            }
          }
        }
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.mesh.position.set(p.x, p.y, p.z);

      // Pillar ricochet / block
      let expired = p.life <= 0 || Math.hypot(p.x, p.z) > 26;
      for (const pil of this.arena.pillars) {
        if (Math.abs(p.x - pil.x) <= pil.halfW + p.radius && Math.abs(p.z - pil.z) <= pil.halfD + p.radius) {
          if (p.kind === 'boomerang') {
            p.vx = -p.vx;
            p.vz = -p.vz;
            this.spawnSparks(p.x, p.y, p.z, p.color, 6);
          } else {
            expired = true;
            this.spawnSparks(p.x, p.y, p.z, p.color, 6);
          }
          break;
        }
      }

      if (expired) {
        this.scene.remove(p.mesh);
        this.projectiles.splice(i, 1);
        continue;
      }

      // Hit fighter check
      for (const target of this.fighters) {
        if (target.hp <= 0 || target.team === p.team || p.hitIds.has(target.id)) continue;
        const d = Math.hypot(target.x - p.x, target.z - p.z);
        if (d > target.radius + p.radius + 0.25 || Math.abs(target.y + 1.1 - p.y) > 1.7) continue;

        // Cable Kinesis Shield Deflection!!
        if (target.shieldTimer > 0) {
          p.team = target.team;
          p.ownerId = target.id;
          p.vx = -p.vx * 1.65;
          p.vz = -p.vz * 1.65;
          p.damage *= 2.0;
          p.hitIds.clear();
          this.audio.playSfx('parry', 0.7);
          this.spawnSparks(p.x, p.y, p.z, 0x00f5ff, 12);
          this.showCallout('🛡️ RENVOI KINÉSIS ×2!', '#00F5FF', 0.85);
          break;
        }

        const owner = this.fighters.find((f) => f.id === p.ownerId) ?? target;
        this.applyHit(owner, target, p.damage, p.knockback, p.kind === 'heavy_slug' || p.kind === 'javelin', false);
        p.hitIds.add(target.id);

        if (p.kind === 'javelin' || p.kind === 'vortex_orb') {
          this.spawnShockRing(p.x, p.y, p.z, 3.6, p.color);
          this.audio.playSfx('explosion', 0.6);
        }
        if (p.kind !== 'boomerang') {
          this.scene.remove(p.mesh);
          this.projectiles.splice(i, 1);
        }
        break;
      }
    }
  }

  private updateVortexes(dt: number): void {
    for (let i = this.vortexes.length - 1; i >= 0; i--) {
      const v = this.vortexes[i];
      v.life -= dt;
      v.mesh.rotation.y += dt * 7;
      v.mesh.rotation.x += dt * 4;
      const pulse = 1 + Math.sin(this.elapsed * 16) * 0.14;
      v.mesh.scale.setScalar(pulse);

      // Physically pull enemy fighters toward the singularity!
      for (const f of this.fighters) {
        if (f.hp <= 0 || f.team === v.team) continue;
        const dx = v.x - f.x;
        const dz = v.z - f.z;
        const d = Math.hypot(dx, dz) || 0.01;
        if (d < v.radius) {
          f.vx += (dx / d) * 28 * dt;
          f.vz += (dz / d) * 28 * dt;
        }
      }

      if (v.life <= 0) {
        // Final Singularity Detonation!!
        this.audio.playSfx('explosion', 0.85);
        this.cameraShake = 0.52;
        this.spawnShockRing(v.x, 0.3, v.z, 7.0, v.color);
        this.spawnSparks(v.x, 1.4, v.z, v.color, 26);
        const owner = this.fighters.find((f) => f.id === v.ownerId);
        for (const f of this.fighters) {
          if (f.hp <= 0 || f.team === v.team) continue;
          if (Math.hypot(f.x - v.x, f.z - v.z) < v.radius * 0.85 && owner) {
            this.applyHit(owner, f, 32, 22, true, true);
            f.vy = 11.5;
          }
        }
        this.scene.remove(v.mesh);
        this.vortexes.splice(i, 1);
      }
    }
  }

  private spawnChaosDrop(): void {
    const kinds: ChaosPickup['kind'][] = ['heal', 'overdrive', 'meteor'];
    const kind = kinds[Math.floor(Math.random() * kinds.length)];
    const col = kind === 'heal' ? 0x00ff88 : kind === 'overdrive' ? 0xffd60a : 0xff2a54;
    const mesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.45, 0),
      new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 2.2 })
    );
    const x = (Math.random() - 0.5) * 14;
    const z = (Math.random() - 0.5) * 14;
    mesh.position.set(x, 10, z);
    this.scene.add(mesh);
    this.chaosPickups.push({ mesh, kind, x, y: 10, z, life: 12 });
  }

  private updateChaosPickups(dt: number): void {
    for (let i = this.chaosPickups.length - 1; i >= 0; i--) {
      const c = this.chaosPickups[i];
      c.life -= dt;
      c.y = Math.max(0.85, c.y - dt * 11);
      c.mesh.position.set(c.x, c.y + Math.sin(this.elapsed * 5) * 0.15, c.z);
      c.mesh.rotation.y += dt * 3;
      if (c.life <= 0) {
        this.scene.remove(c.mesh);
        this.chaosPickups.splice(i, 1);
        continue;
      }
      for (const f of this.fighters) {
        if (f.hp <= 0) continue;
        if (Math.hypot(f.x - c.x, f.z - c.z) < 1.3 && Math.abs(f.y - c.y) < 2) {
          if (c.kind === 'heal') {
            f.hp = Math.min(f.maxHp, f.hp + 35);
            this.showCallout('💚 +35 PV!', '#00FF88', 0.9);
          } else if (c.kind === 'overdrive') {
            f.overdriveTimer = 7.0;
            this.showCallout('⚡ OVERDRIVE CHAOS!', '#FFD60A', 1.0);
          } else {
            this.audio.playSfx('explosion', 0.8);
            this.spawnShockRing(c.x, 0.2, c.z, 7.5, 0xff2a54);
            for (const opp of this.getOpponentsOf(f)) {
              this.applyHit(f, opp, 26, 18, true, true);
            }
            this.showCallout('☄️ FRAPPE MÉTÉORE!', '#FF2A54', 1.0);
          }
          this.audio.playSfx('energy', 0.6);
          this.scene.remove(c.mesh);
          this.chaosPickups.splice(i, 1);
          break;
        }
      }
    }
  }

  private updateFightCamera(dt: number): void {
    const p1 = this.fighters.find((f) => f.id === 'p1');
    const opp = this.fighters.find((f) => f.id !== 'p1' && f.hp > 0) ?? this.fighters[1];
    if (!p1) return;

    let midX = p1.x;
    let midY = Math.max(0.5, p1.y + 1.1);
    let midZ = p1.z;
    let span = 6;

    if (opp) {
      midX = (p1.x + opp.x) * 0.5;
      midY = (Math.max(0, p1.y) + Math.max(0, opp.y)) * 0.5 + 1.1;
      midZ = (p1.z + opp.z) * 0.5;
      span = Math.hypot(p1.x - opp.x, p1.z - opp.z);
    }

    const zoomOut = Math.max(9.8, Math.min(20.5, 8.2 + span * 0.72)) * (this.slowMoTimer > 0 ? 0.78 : 1.0);
    const camHeight = Math.max(5.8, Math.min(12.2, 4.8 + span * 0.36));

    const sx = (Math.random() - 0.5) * this.cameraShake;
    const sy = (Math.random() - 0.5) * this.cameraShake;
    const desired = new THREE.Vector3(midX + sx, midY + camHeight + sy, midZ + zoomOut);
    this.camera.position.lerp(desired, Math.min(1, dt * 6.5));
    this.camera.lookAt(midX, midY, midZ);
  }

  private spawnSparks(x: number, y: number, z: number, color: number, count: number): void {
    const cap = this.save.quality === 'low' ? 6 : this.save.quality === 'medium' ? 12 : count;
    const mat = new THREE.MeshBasicMaterial({ color });
    for (let i = 0; i < cap; i++) {
      const mesh = new THREE.Mesh(this.sharedSparkGeo, mat);
      mesh.position.set(x, y, z);
      this.scene.add(mesh);
      const a = Math.random() * Math.PI * 2;
      const sp = 3 + Math.random() * 9;
      this.sparks.push({
        mesh,
        vx: Math.cos(a) * sp,
        vy: 2 + Math.random() * 7,
        vz: Math.sin(a) * sp,
        life: 0.32 + Math.random() * 0.25,
        maxLife: 0.57,
      });
    }
  }

  private spawnShockRing(x: number, y: number, z: number, maxScale: number, color: number): void {
    const mesh = new THREE.Mesh(
      this.sharedRingGeo,
      new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, y, z);
    mesh.scale.setScalar(0.35);
    this.scene.add(mesh);
    this.shockRings.push({ mesh, maxScale, life: 0.35, maxLife: 0.35 });
  }

  private spawnHologram(f: FighterActor): void {
    const mesh = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.32, 1.0, 4, 8),
      new THREE.MeshBasicMaterial({
        color: getSkinById(f.skinId).glowColor,
        wireframe: true,
        transparent: true,
        opacity: 0.48,
      })
    );
    mesh.position.set(f.x, f.y + 1.0, f.z);
    this.scene.add(mesh);
    this.holograms.push({ mesh, life: 0.28 });
  }

  private updateFx(dt: number): void {
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.life -= dt;
      if (s.life <= 0) {
        this.scene.remove(s.mesh);
        this.sparks.splice(i, 1);
      } else {
        s.vy -= 20 * dt;
        s.mesh.position.x += s.vx * dt;
        s.mesh.position.y = Math.max(0.05, s.mesh.position.y + s.vy * dt);
        s.mesh.position.z += s.vz * dt;
        s.mesh.scale.setScalar(Math.max(0.05, s.life / s.maxLife));
      }
    }
    for (let i = this.shockRings.length - 1; i >= 0; i--) {
      const r = this.shockRings[i];
      r.life -= dt;
      if (r.life <= 0) {
        this.scene.remove(r.mesh);
        this.shockRings.splice(i, 1);
      } else {
        const prog = 1 - r.life / r.maxLife;
        r.mesh.scale.setScalar(0.4 + prog * r.maxScale);
        (r.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - prog) * 0.85;
      }
    }
    for (let i = this.holograms.length - 1; i >= 0; i--) {
      this.holograms[i].life -= dt;
      if (this.holograms[i].life <= 0) {
        this.scene.remove(this.holograms[i].mesh);
        this.holograms.splice(i, 1);
      }
    }
  }

  private getOpponentsOf(f: FighterActor): FighterActor[] {
    return this.fighters.filter((o) => o.id !== f.id && o.team !== f.team && o.hp > 0);
  }

  private faceNearestTarget(f: FighterActor): void {
    const opps = this.getOpponentsOf(f);
    if (opps.length === 0) return;
    let best = opps[0];
    let bestD = Infinity;
    for (const o of opps) {
      const d = Math.hypot(o.x - f.x, o.z - f.z);
      if (d < bestD) {
        bestD = d;
        best = o;
      }
    }
    f.yaw = Math.atan2(best.x - f.x, best.z - f.z);
  }

  private lerpAngle(a: number, b: number, t: number): number {
    let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (diff < -Math.PI) diff += Math.PI * 2;
    return a + diff * Math.min(1, t);
  }

  private showCallout(text: string, color: string, duration: number): void {
    this.calloutText = text;
    this.calloutColor = color;
    this.calloutTimer = duration;
  }

  private clearCombatScene(): void {
    for (const f of this.fighters) this.scene.remove(f.model.root);
    for (const p of this.projectiles) this.scene.remove(p.mesh);
    for (const v of this.vortexes) this.scene.remove(v.mesh);
    for (const c of this.chaosPickups) this.scene.remove(c.mesh);
    for (const s of this.sparks) this.scene.remove(s.mesh);
    for (const r of this.shockRings) this.scene.remove(r.mesh);
    for (const h of this.holograms) this.scene.remove(h.mesh);
    this.fighters = [];
    this.projectiles = [];
    this.vortexes = [];
    this.chaosPickups = [];
    this.sparks = [];
    this.shockRings = [];
    this.holograms = [];
  }

  private toHudInfo(f: FighterActor | undefined): FighterHudInfo | null {
    if (!f) return null;
    return {
      id: f.id,
      name: f.name,
      weaponIcon: f.weapon.icon,
      weaponName: this.save.lang === 'fr' ? f.weapon.nameFr : f.weapon.nameEn,
      hp: Math.max(0, Math.round(f.hp)),
      maxHp: f.maxHp,
      roundsWon: f.roundsWon,
      combo: f.hitComboCount,
      specialReadyRatio: f.specialCd <= 0 ? 1 : Math.max(0, 1 - f.specialCd / f.weapon.specialCooldown),
      dashReadyRatio: f.dashCd <= 0 ? 1 : Math.max(0, 1 - f.dashCd / 2.0),
      heavyReadyRatio: f.heavyCd <= 0 ? 1 : Math.max(0, 1 - f.heavyCd / f.weapon.heavyCooldown),
      isBlocking: f.blocking,
      isShielding: f.shieldTimer > 0,
    };
  }

  private emitHud(): void {
    const p1 = this.fighters.find((f) => f.id === 'p1');
    const opp = this.fighters.find((f) => f.id === 'p2') ?? this.fighters.find((f) => f.id !== 'p1' && f.hp > 0);
    this.onHud({
      screen: this.screen,
      mode: this.mode,
      arenaId: this.arena.def.id,
      roundNumber: this.roundNumber,
      tournamentStage: this.tournamentStage,
      survivalWave: this.survivalWave,
      timerSec: Math.ceil(this.matchTimer),
      p1: this.toHudInfo(p1),
      opponent: this.toHudInfo(opp),
      calloutText: this.calloutText,
      calloutColor: this.calloutColor,
      trainingDummyAggro: this.trainingDummyAggro,
      lastDamageDealt: this.lastDamageDealt,
      winnerName: this.winnerName,
      p1WonMatch: this.p1WonMatch,
      matchStats: { ...this.matchStats },
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    this.audio.setState('none');
    this.renderer.dispose();
  }
}

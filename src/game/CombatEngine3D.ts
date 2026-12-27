import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { AudioEngine } from '../audio/AudioEngine';
import { GameMode, OperativeSkin, getSkinById } from '../data/skins';
import { SaveProfile } from '../data/storage';
import { ArenaHandles, CoverBox, buildCyberpunkArena } from './Arena3D';
import {
  ArticulatedHumanoid,
  EnemyArchetype,
  animateHumanoid,
  createEnemyHumanoid,
  createHeroHumanoid,
} from './HumanoidModel';

export type EnginePhase = 'showcase' | 'playing' | 'upgrade' | 'paused' | 'gameover';

export type RogueliteUpgradeId =
  | 'twin_pulse'
  | 'overclock'
  | 'bionic_cleave'
  | 'kinesis_boost'
  | 'nano_heal'
  | 'cryo_rounds'
  | 'chain_arc'
  | 'emp_overdrive';

export interface RogueliteCard {
  id: RogueliteUpgradeId;
  icon: string;
  titleFr: string;
  titleEn: string;
  descFr: string;
  descEn: string;
  color: string;
}

export const ROGUELITE_CARDS: RogueliteCard[] = [
  {
    id: 'twin_pulse',
    icon: '⚡',
    titleFr: 'Double Canon Pulse',
    titleEn: 'Twin Pulse Barrels',
    descFr: '+1 rayon plasma supplémentaire par rafale.',
    descEn: '+1 extra plasma bolt per rifle shot.',
    color: '#00F5FF',
  },
  {
    id: 'overclock',
    icon: '🔥',
    titleFr: 'Overclock Balistique',
    titleEn: 'Ballistic Overclock',
    descFr: '+20 % cadence de tir et +15 % dégâts.',
    descEn: '+20% fire rate and +15% weapon damage.',
    color: '#FF7A00',
  },
  {
    id: 'bionic_cleave',
    icon: '⚔️',
    titleFr: 'Lame Bionique Surchargée',
    titleEn: 'Overcharged Cyber-Blade',
    descFr: '+45 % dégâts et portée de la Lame Bionique.',
    descEn: '+45% Cyber-Blade cleave damage & reach.',
    color: '#FF2E93',
  },
  {
    id: 'kinesis_boost',
    icon: '🛡️',
    titleFr: 'Kinésis Réflecteur',
    titleEn: 'Kinesis Reflector',
    descFr: 'Bouclier Kinésis +35 % durée & recharge rapide.',
    descEn: '+35% Kinesis Shield duration & faster cooldown.',
    color: '#38BDF8',
  },
  {
    id: 'nano_heal',
    icon: '❤️',
    titleFr: 'Nano-Régénération',
    titleEn: 'Nano-Repair Core',
    descFr: '+25 PV Max et restaure 50 % de tes PV.',
    descEn: '+25 Max HP and restores 50% HP immediately.',
    color: '#00FF88',
  },
  {
    id: 'cryo_rounds',
    icon: '❄️',
    titleFr: 'Munitions Cryo',
    titleEn: 'Cryo Rounds',
    descFr: 'Tes tirs ralentissent les ennemis de 35 %.',
    descEn: 'Shots slow enemy soldiers by 35%.',
    color: '#67E8F9',
  },
  {
    id: 'chain_arc',
    icon: '🌩️',
    titleFr: 'Bobine Tesla',
    titleEn: 'Tesla Arc Coils',
    descFr: 'Les impacts électrocutent les ennemis proches.',
    descEn: 'Hits arc lightning damage to nearby enemies.',
    color: '#C084FC',
  },
  {
    id: 'emp_overdrive',
    icon: '💥',
    titleFr: 'Nova Chrono-EMP',
    titleEn: 'Chrono-EMP Overdrive',
    descFr: 'Charge ultime +40 % plus rapide & onde géante.',
    descEn: '+40% faster EMP Ultimate charge & wider blast.',
    color: '#FFD60A',
  },
];

export interface HudSnapshot {
  phase: EnginePhase;
  score: number;
  wave: number;
  kills: number;
  combo: number;
  maxCombo: number;
  fever: boolean;
  hp: number;
  maxHp: number;
  dashReadyRatio: number;
  shieldReadyRatio: number;
  shieldActive: boolean;
  bladeReadyRatio: number;
  empCharge: number;
  bossName: string | null;
  bossHpRatio: number;
  bannerText: string | null;
  creditsEarned: number;
  pendingUpgrades: RogueliteCard[];
}

interface EnemyActor {
  id: number;
  archetype: EnemyArchetype;
  isBoss: boolean;
  name: string;
  model: ArticulatedHumanoid;
  x: number;
  z: number;
  yaw: number;
  radius: number;
  hp: number;
  maxHp: number;
  speed: number;
  fireCd: number;
  stateTime: number;
  hitFlash: number;
  slowTimer: number;
  scoreValue: number;
  color: number;
}

interface Bullet3D {
  mesh: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  damage: number;
  fromPlayer: boolean;
  life: number;
  radius: number;
  color: number;
}

interface Pickup3D {
  mesh: THREE.Mesh;
  type: 'credit' | 'heal' | 'overdrive';
  x: number;
  z: number;
  life: number;
  value: number;
}

interface FxParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

interface ShockRing3D {
  mesh: THREE.Mesh;
  maxScale: number;
  life: number;
  maxLife: number;
}

export function resolveCircleCoverCollision(
  x: number,
  z: number,
  radius: number,
  covers: CoverBox[],
  arenaHalf: number
): { x: number; z: number } {
  let nx = Math.max(-arenaHalf + radius + 0.6, Math.min(arenaHalf - radius - 0.6, x));
  let nz = Math.max(-arenaHalf + radius + 0.6, Math.min(arenaHalf - radius - 0.6, z));

  for (const c of covers) {
    const closestX = Math.max(c.x - c.halfW, Math.min(c.x + c.halfW, nx));
    const closestZ = Math.max(c.z - c.halfD, Math.min(c.z + c.halfD, nz));
    const dx = nx - closestX;
    const dz = nz - closestZ;
    const distSq = dx * dx + dz * dz;
    if (distSq < radius * radius) {
      const dist = Math.sqrt(distSq);
      if (dist > 0.0001) {
        const push = radius - dist;
        nx += (dx / dist) * push;
        nz += (dz / dist) * push;
      } else {
        const penLeft = Math.abs(nx - (c.x - c.halfW));
        const penRight = Math.abs(c.x + c.halfW - nx);
        const penTop = Math.abs(nz - (c.z - c.halfD));
        const penBottom = Math.abs(c.z + c.halfD - nz);
        const minPen = Math.min(penLeft, penRight, penTop, penBottom);
        if (minPen === penRight) nx = c.x + c.halfW + radius;
        else if (minPen === penLeft) nx = c.x - c.halfW - radius;
        else if (minPen === penBottom) nz = c.z + c.halfD + radius;
        else nz = c.z - c.halfD - radius;
      }
    }
  }
  return { x: nx, z: nz };
}

export function computeMissionCredits(
  score: number,
  kills: number,
  bosses: number,
  pickedCredits: number,
  multiplier: number
): number {
  const base = pickedCredits + Math.floor(score / 30) + kills * 3 + bosses * 120;
  return Math.max(15, Math.round(base * multiplier));
}

export class CombatEngine3D {
  private container: HTMLElement;
  private audio: AudioEngine;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private arena: ArenaHandles;
  private hero!: ArticulatedHumanoid;
  private targetRing: THREE.Mesh;

  private profile: SaveProfile;
  private skin: OperativeSkin;
  private mode: GameMode = 'arcade';
  public phase: EnginePhase = 'showcase';

  private rafId = 0;
  private lastTs = 0;
  private elapsed = 0;
  private showcaseAngle = 0.45;
  private showcaseDragVel = 0;

  // Player state
  private px = 0;
  private pz = 0;
  private pyaw = 0;
  private hp = 120;
  private maxHp = 120;
  private invulnTimer = 0;
  private fireCd = 0;
  private recoil = 0;
  private muzzleTimer = 0;
  private dashTimer = 0;
  private dashCd = 0;
  private maxDashCd = 2.6;
  private dashDirX = 0;
  private dashDirZ = 1;
  private shieldActiveTimer = 0;
  private shieldDuration = 2.4;
  private shieldCd = 0;
  private maxShieldCd = 6.5;
  private bladeAnim = 0;
  private bladeCd = 0;
  private maxBladeCd = 2.2;
  private empCharge = 0.4;
  private empChargeRate = 1.0;
  private overdriveTimer = 0;

  // Upgraded combat stats
  private weaponDamage = 28;
  private fireInterval = 0.19;
  private bulletStreams = 1;
  private moveSpeed = 9.2;
  private bladeDamage = 75;
  private bladeReach = 3.6;
  private cryoLevel = 0;
  private chainLevel = 0;
  private creditMultiplier = 1.0;

  // Wave & Score
  private score = 0;
  private wave = 1;
  private kills = 0;
  private bossesDefeated = 0;
  private pickedCredits = 0;
  private combo = 1;
  private maxCombo = 1;
  private comboTimer = 0;
  private remainingToSpawn = 0;
  private spawnTimer = 0;
  private nextEnemyId = 1;
  private cameraShake = 0;
  private hitStop = 0;
  private bannerText: string | null = null;
  private bannerTimer = 0;
  private pendingUpgrades: RogueliteCard[] = [];

  // Input state
  public moveInputX = 0;
  public moveInputZ = 0;
  public firingHeld = false;
  public autoFireEnabled = true;

  // 3D Pools
  private enemies: EnemyActor[] = [];
  private bullets: Bullet3D[] = [];
  private pickups: Pickup3D[] = [];
  private particles: FxParticle[] = [];
  private shockRings: ShockRing3D[] = [];
  private holograms: { group: THREE.Group; life: number }[] = [];

  private sharedBulletGeo = new THREE.CapsuleGeometry(0.08, 0.42, 4, 6);
  private sharedSparkGeo = new THREE.BoxGeometry(0.14, 0.14, 0.14);
  private sharedCreditGeo = new THREE.OctahedronGeometry(0.32, 0);

  private onHudUpdate: (snap: HudSnapshot) => void;
  private onRunEnd: (snap: HudSnapshot) => void;
  private hudThrottle = 0;
  private disposed = false;

  constructor(
    container: HTMLElement,
    profile: SaveProfile,
    audio: AudioEngine,
    onHudUpdate: (snap: HudSnapshot) => void,
    onRunEnd: (snap: HudSnapshot) => void
  ) {
    this.container = container;
    this.profile = profile;
    this.skin = getSkinById(profile.selectedSkin);
    this.audio = audio;
    this.onHudUpdate = onHudUpdate;
    this.onRunEnd = onRunEnd;

    // WebGL Renderer
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.25;
    container.innerHTML = '';
    container.appendChild(this.renderer.domElement);

    // Scene + Cyber Fog + Real PBR Chrome Reflection Environment!
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x070d1f);
    this.scene.fog = new THREE.FogExp2(0x070d1f, 0.017);
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // Camera
    this.camera = new THREE.PerspectiveCamera(
      52,
      (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight),
      0.1,
      140
    );

    // Dramatic 3-Point Studio + Cyberpunk Lighting
    const hemi = new THREE.HemisphereLight(0xbbe6ff, 0x2a1d4d, 1.25);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.15);
    keyLight.position.set(12, 22, 16);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 65;
    const d = 24;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    this.scene.add(keyLight);

    // Back-fill light so hero cape, armor & bionic arm always pop in 3rd-person!
    const fillLight = new THREE.DirectionalLight(0x88d8ff, 1.15);
    fillLight.position.set(-10, 12, -14);
    this.scene.add(fillLight);

    // Cyan & Magenta Cyberpunk Rim Lights (makes Cable's chrome arm gleam!)
    const rimCyan = new THREE.PointLight(0x00f5ff, 5.5, 42);
    rimCyan.position.set(-14, 9, -10);
    this.scene.add(rimCyan);

    const rimPink = new THREE.PointLight(0xff2e93, 4.6, 42);
    rimPink.position.set(14, 8, 12);
    this.scene.add(rimPink);

    // Arena 3D
    this.arena = buildCyberpunkArena();
    this.scene.add(this.arena.group);

    // Enemy lock-on target indicator ring
    this.targetRing = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 1.02, 24),
      new THREE.MeshBasicMaterial({
        color: 0xff2e93,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
      })
    );
    this.targetRing.rotation.x = -Math.PI / 2;
    this.targetRing.position.y = 0.05;
    this.targetRing.visible = false;
    this.scene.add(this.targetRing);

    this.rebuildHeroMesh();

    window.addEventListener('resize', this.handleResize);
    this.lastTs = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  private handleResize = (): void => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  public updateProfile(profile: SaveProfile): void {
    const skinChanged = profile.selectedSkin !== this.profile.selectedSkin;
    this.profile = profile;
    this.skin = getSkinById(profile.selectedSkin);
    if (skinChanged) {
      this.rebuildHeroMesh();
    }
  }

  public rotateShowcase(deltaX: number): void {
    this.showcaseAngle += deltaX * 0.012;
    this.showcaseDragVel = deltaX * 0.002;
  }

  private rebuildHeroMesh(): void {
    if (this.hero) {
      this.scene.remove(this.hero.root);
    }
    this.hero = createHeroHumanoid(this.skin, true);
    this.hero.root.position.set(this.px, 0, this.pz);
    this.hero.root.rotation.y = this.pyaw;
    this.scene.add(this.hero.root);
  }

  public startMission(mode: GameMode): void {
    this.mode = mode;
    this.clearCombatEntities();

    const s = this.skin.stats;
    const lab = this.profile.labLevels;

    this.px = 0;
    this.pz = 4;
    this.pyaw = Math.PI;
    this.maxHp = 120 + s.bonusHp + lab.armor * 20;
    this.hp = this.maxHp;
    this.invulnTimer = 0.8;
    this.weaponDamage = 28 * s.damageMult * (1 + lab.rifle * 0.12);
    this.fireInterval = 0.19 / s.fireRateMult;
    this.bulletStreams = mode === 'boss_rush' ? 2 : 1;
    this.moveSpeed = 9.4 * s.speedMult;
    this.maxDashCd = 2.5 * s.dashCdMult * Math.pow(0.9, lab.chrono);
    this.dashCd = 0;
    this.dashTimer = 0;
    this.shieldDuration = 2.4 * s.shieldDurMult * (1 + lab.kinesis * 0.2);
    this.maxShieldCd = 6.2 * Math.pow(0.92, lab.kinesis);
    this.shieldCd = 0;
    this.shieldActiveTimer = 0;
    this.bladeDamage = 82 * s.damageMult * (1 + lab.rifle * 0.12);
    this.bladeReach = 3.7;
    this.bladeCd = 0;
    this.bladeAnim = 0;
    this.empCharge = mode === 'boss_rush' ? 0.65 : 0.35;
    this.empChargeRate = 1.0;
    this.overdriveTimer = 0;
    this.cryoLevel = 0;
    this.chainLevel = 0;
    this.creditMultiplier = s.creditMult * (1 + lab.credits * 0.15);

    this.score = 0;
    this.wave = 1;
    this.kills = 0;
    this.bossesDefeated = 0;
    this.pickedCredits = 0;
    this.combo = 1;
    this.maxCombo = 1;
    this.comboTimer = 0;
    this.pendingUpgrades = [];
    this.phase = 'playing';

    this.hero.root.position.set(this.px, 0, this.pz);
    this.hero.root.rotation.y = this.pyaw;

    this.startWave(1);
    this.emitHud();
  }

  public returnToShowcase(): void {
    this.clearCombatEntities();
    this.audio.stopMusic();
    this.phase = 'showcase';
    this.px = 0;
    this.pz = 0;
    this.pyaw = 0;
    this.hero.root.position.set(0, 0, 0);
    this.hero.root.rotation.y = 0;
    this.targetRing.visible = false;
    this.emitHud();
  }

  public togglePause(): void {
    if (this.phase === 'playing') {
      this.phase = 'paused';
      this.audio.pauseMusic();
      this.emitHud();
    } else if (this.phase === 'paused') {
      this.phase = 'playing';
      this.audio.resumeMusic();
      this.emitHud();
    }
  }

  public triggerDash(): void {
    if (this.phase !== 'playing' || this.dashCd > 0) return;
    const len = Math.hypot(this.moveInputX, this.moveInputZ);
    if (len > 0.1) {
      this.dashDirX = this.moveInputX / len;
      this.dashDirZ = this.moveInputZ / len;
    } else {
      this.dashDirX = Math.sin(this.pyaw);
      this.dashDirZ = Math.cos(this.pyaw);
    }
    this.dashTimer = 0.24;
    this.dashCd = this.maxDashCd;
    this.invulnTimer = Math.max(this.invulnTimer, 0.35);
    this.cameraShake = Math.max(this.cameraShake, 0.22);
    this.audio.playSfx('dash', 0.55);
    this.spawnShockRing(this.px, this.pz, 3.6, this.skin.glowColor);
    this.spawnHeroHologram();
  }

  public triggerKinesisShield(): void {
    if (this.phase !== 'playing' || this.shieldCd > 0 || this.shieldActiveTimer > 0) return;
    this.shieldActiveTimer = this.shieldDuration;
    this.shieldCd = this.maxShieldCd + this.shieldDuration;
    this.audio.playSfx('upgrade', 0.5);
    this.spawnShockRing(this.px, this.pz, 3.2, this.skin.glowColor);
  }

  public triggerCyberBlade(): void {
    if (this.phase !== 'playing' || this.bladeCd > 0) return;
    this.bladeAnim = 1.0;
    this.bladeCd = this.maxBladeCd;
    this.audio.playSfx('dash', 0.65);
    this.cameraShake = Math.max(this.cameraShake, 0.28);
    this.spawnShockRing(this.px, this.pz, this.bladeReach, this.skin.accentColor);

    // Cleave nearby enemies & slice enemy projectiles!
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      if (!b.fromPlayer && Math.hypot(b.x - this.px, b.z - this.pz) <= this.bladeReach + 0.6) {
        this.scene.remove(b.mesh);
        this.bullets.splice(i, 1);
      }
    }
    for (const e of [...this.enemies]) {
      const d = Math.hypot(e.x - this.px, e.z - this.pz);
      if (d <= this.bladeReach + e.radius) {
        this.damageEnemy(e, this.bladeDamage, true);
        // Knockback!
        if (d > 0.01 && !e.isBoss) {
          const push = resolveCircleCoverCollision(
            e.x + ((e.x - this.px) / d) * 2.4,
            e.z + ((e.z - this.pz) / d) * 2.4,
            e.radius,
            this.arena.covers,
            this.arena.arenaHalfSize
          );
          e.x = push.x;
          e.z = push.z;
        }
      }
    }
  }

  public triggerEmpUltimate(): void {
    if (this.phase !== 'playing' || this.empCharge < 1.0) return;
    this.empCharge = 0;
    this.invulnTimer = Math.max(this.invulnTimer, 1.1);
    this.cameraShake = 0.65;
    this.hitStop = 0.06;
    this.audio.playSfx('nova', 0.8);

    const blastRadius = 14 + (this.empChargeRate - 1) * 5;
    this.spawnShockRing(this.px, this.pz, blastRadius, this.skin.glowColor);
    this.spawnShockRing(this.px, this.pz, blastRadius * 0.65, this.skin.accentColor);
    this.spawnSparkBurst(this.px, 1.2, this.pz, this.skin.glowColor, 28);

    // Vaporize all enemy projectiles
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      if (!this.bullets[i].fromPlayer) {
        this.scene.remove(this.bullets[i].mesh);
        this.bullets.splice(i, 1);
      }
    }

    // Massive AoE blast
    const dmg = 160 + this.wave * 32;
    for (const e of [...this.enemies]) {
      if (Math.hypot(e.x - this.px, e.z - this.pz) <= blastRadius) {
        this.damageEnemy(e, dmg, false);
      }
    }
    this.showBanner('💥 CHRONO-EMP NOVA!', 1.3);
  }

  public chooseUpgrade(id: RogueliteUpgradeId): void {
    if (this.phase !== 'upgrade') return;
    switch (id) {
      case 'twin_pulse':
        this.bulletStreams = Math.min(4, this.bulletStreams + 1);
        break;
      case 'overclock':
        this.fireInterval = Math.max(0.075, this.fireInterval * 0.82);
        this.weaponDamage *= 1.15;
        break;
      case 'bionic_cleave':
        this.bladeDamage *= 1.45;
        this.bladeReach = Math.min(5.8, this.bladeReach + 0.65);
        this.maxBladeCd = Math.max(1.1, this.maxBladeCd * 0.85);
        break;
      case 'kinesis_boost':
        this.shieldDuration *= 1.35;
        this.maxShieldCd = Math.max(3.0, this.maxShieldCd * 0.8);
        break;
      case 'nano_heal':
        this.maxHp += 25;
        this.hp = Math.min(this.maxHp, this.hp + Math.round(this.maxHp * 0.5));
        break;
      case 'cryo_rounds':
        this.cryoLevel += 1;
        break;
      case 'chain_arc':
        this.chainLevel += 1;
        break;
      case 'emp_overdrive':
        this.empChargeRate += 0.4;
        this.empCharge = Math.min(1, this.empCharge + 0.4);
        break;
    }

    this.audio.playSfx('upgrade', 0.6);
    this.pendingUpgrades = [];
    this.phase = 'playing';
    this.startWave(this.wave + 1);
    this.emitHud();
  }

  private startWave(w: number): void {
    this.wave = w;
    const isBossWave = this.mode === 'boss_rush' || w % 3 === 0;
    if (isBossWave) {
      this.remainingToSpawn = this.mode === 'boss_rush' ? 2 : 3 + Math.floor(w / 2);
      this.spawnBoss(w);
      this.showBanner(`⚠️ WARLORD WAVE ${w}`, 2.2);
      this.audio.playSfx('boss_alert', 0.65);
      this.audio.playMusic('boss');
    } else {
      this.remainingToSpawn = 5 + w * 2;
      this.showBanner(`WAVE ${w}`, 1.5);
      this.audio.playMusic('main');
    }
    this.spawnTimer = 0.5;
  }

  private spawnBoss(w: number): void {
    const idx = ((this.mode === 'boss_rush' ? w : Math.floor(w / 3)) - 1) % 3;
    const archetype: EnemyArchetype =
      idx === 0 ? 'boss_vex' : idx === 1 ? 'boss_reaper' : 'boss_overlord';
    const name =
      idx === 0
        ? 'GENERAL VEX'
        : idx === 1
          ? 'CHRONO REAPER'
          : 'APEX OVERLORD';
    const color = idx === 0 ? 0xff2a54 : idx === 1 ? 0xc77dff : 0x00f5ff;
    const model = createEnemyHumanoid(archetype);
    const sx = 0;
    const sz = -13.5;
    model.root.position.set(sx, 0, sz);
    this.scene.add(model.root);

    const maxHp = 620 + w * 230;
    this.enemies.push({
      id: this.nextEnemyId++,
      archetype,
      isBoss: true,
      name,
      model,
      x: sx,
      z: sz,
      yaw: 0,
      radius: 1.35,
      hp: maxHp,
      maxHp,
      speed: idx === 1 ? 6.2 : 4.2,
      fireCd: 1.2,
      stateTime: 0,
      hitFlash: 0,
      slowTimer: 0,
      scoreValue: 950 + w * 220,
      color,
    });
  }

  private spawnRegularEnemy(): void {
    const angle = Math.random() * Math.PI * 2;
    const dist = 14.5;
    let sx = Math.cos(angle) * dist;
    let sz = Math.sin(angle) * dist;
    const resolved = resolveCircleCoverCollision(sx, sz, 0.7, this.arena.covers, this.arena.arenaHalfSize);
    sx = resolved.x;
    sz = resolved.z;

    const r = Math.random();
    let archetype: EnemyArchetype = 'trooper';
    if (this.wave >= 3 && r < 0.22) archetype = 'enforcer';
    else if (r < 0.55) archetype = 'striker';

    const model = createEnemyHumanoid(archetype);
    model.root.position.set(sx, 0, sz);
    this.scene.add(model.root);

    const hpScale = 1 + (this.wave - 1) * 0.24;
    const cfg = {
      trooper: { hp: 62, speed: 4.5, radius: 0.65, score: 80, color: 0xff6b00 },
      striker: { hp: 50, speed: 6.7, radius: 0.62, score: 95, color: 0xff1e42 },
      enforcer: { hp: 165, speed: 3.4, radius: 0.85, score: 170, color: 0xb5179e },
    }[archetype];

    this.enemies.push({
      id: this.nextEnemyId++,
      archetype,
      isBoss: false,
      name: archetype.toUpperCase(),
      model,
      x: sx,
      z: sz,
      yaw: 0,
      radius: cfg.radius,
      hp: cfg.hp * hpScale,
      maxHp: cfg.hp * hpScale,
      speed: cfg.speed,
      fireCd: 1.0 + Math.random() * 0.9,
      stateTime: 0,
      hitFlash: 0,
      slowTimer: 0,
      scoreValue: cfg.score,
      color: cfg.color,
    });
  }

  private loop = (ts: number): void => {
    if (this.disposed) return;
    const rawDt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
    this.lastTs = ts;
    this.elapsed += rawDt;

    this.updateArenaAmbience(rawDt);

    if (this.phase === 'showcase') {
      this.updateShowcase(rawDt);
    } else if (this.phase === 'playing') {
      if (this.hitStop > 0) {
        this.hitStop = Math.max(0, this.hitStop - rawDt);
      } else {
        this.updateCombat(rawDt);
      }
      this.updateCombatCamera(rawDt);
    } else {
      this.updateCombatCamera(rawDt);
    }

    this.renderer.render(this.scene, this.camera);

    this.hudThrottle += rawDt;
    if (this.hudThrottle >= 0.06) {
      this.hudThrottle = 0;
      this.emitHud();
    }

    this.rafId = requestAnimationFrame(this.loop);
  };

  private updateArenaAmbience(dt: number): void {
    const posAttr = this.arena.rainPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < posAttr.count; i++) {
      let y = posAttr.getY(i) - dt * 11;
      if (y < 0) y = 20;
      posAttr.setY(i, y);
    }
    posAttr.needsUpdate = true;

    for (let i = 0; i < this.arena.beaconRings.length; i++) {
      this.arena.beaconRings[i].rotation.z += dt * (i === 0 ? 0.35 : -0.2);
    }
  }

  private updateShowcase(dt: number): void {
    this.showcaseAngle += dt * 0.42 + this.showcaseDragVel;
    this.showcaseDragVel *= 0.92;

    this.hero.root.position.set(0, 0, 0);
    this.hero.root.rotation.y = 0;
    animateHumanoid(this.hero, dt, 0, this.elapsed, {
      shieldActive: Math.sin(this.elapsed * 0.7) > 0.72,
    });

    const camRadius = 3.7;
    const cx = Math.sin(this.showcaseAngle) * camRadius;
    const cz = Math.cos(this.showcaseAngle) * camRadius;
    this.camera.position.set(cx, 1.85 + Math.sin(this.elapsed * 0.8) * 0.08, cz);
    this.camera.lookAt(0, 1.25, 0);
  }

  private updateCombat(dt: number): void {
    if (this.bannerTimer > 0) {
      this.bannerTimer = Math.max(0, this.bannerTimer - dt);
      if (this.bannerTimer === 0) this.bannerText = null;
    }
    if (this.cameraShake > 0) this.cameraShake = Math.max(0, this.cameraShake - dt * 2.2);
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.recoil > 0) this.recoil = Math.max(0, this.recoil - dt * 6.5);
    if (this.dashCd > 0) this.dashCd = Math.max(0, this.dashCd - dt);
    if (this.shieldCd > 0) this.shieldCd = Math.max(0, this.shieldCd - dt);
    if (this.shieldActiveTimer > 0) this.shieldActiveTimer = Math.max(0, this.shieldActiveTimer - dt);
    if (this.bladeCd > 0) this.bladeCd = Math.max(0, this.bladeCd - dt);
    if (this.bladeAnim > 0) this.bladeAnim = Math.max(0, this.bladeAnim - dt * 4.2);
    if (this.overdriveTimer > 0) this.overdriveTimer = Math.max(0, this.overdriveTimer - dt);

    if (this.muzzleTimer > 0) {
      this.muzzleTimer = Math.max(0, this.muzzleTimer - dt);
      const on = this.muzzleTimer > 0;
      this.hero.muzzleFlash.visible = on;
      if (this.hero.muzzleLight) this.hero.muzzleLight.intensity = on ? 6.5 : 0;
    }

    if (this.combo > 1) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 1;
    }

    // Player 3D Movement
    let speedRatio = 0;
    if (this.dashTimer > 0) {
      this.dashTimer = Math.max(0, this.dashTimer - dt);
      const dashSpeed = 24;
      const next = resolveCircleCoverCollision(
        this.px + this.dashDirX * dashSpeed * dt,
        this.pz + this.dashDirZ * dashSpeed * dt,
        0.65,
        this.arena.covers,
        this.arena.arenaHalfSize
      );
      this.px = next.x;
      this.pz = next.z;
      speedRatio = 1.4;
      if (Math.random() < 0.45) this.spawnHeroHologram();
    } else {
      const mag = Math.hypot(this.moveInputX, this.moveInputZ);
      if (mag > 0.05) {
        const clamped = Math.min(1, mag);
        const nx = (this.moveInputX / mag) * clamped;
        const nz = (this.moveInputZ / mag) * clamped;
        const next = resolveCircleCoverCollision(
          this.px + nx * this.moveSpeed * dt,
          this.pz + nz * this.moveSpeed * dt,
          0.65,
          this.arena.covers,
          this.arena.arenaHalfSize
        );
        this.px = next.x;
        this.pz = next.z;
        speedRatio = clamped;
      }
    }

    // Target Lock-on & Facing Yaw
    const nearest = this.findNearestEnemy(this.px, this.pz);
    if (nearest) {
      const targetYaw = Math.atan2(nearest.x - this.px, nearest.z - this.pz);
      this.pyaw = this.lerpAngle(this.pyaw, targetYaw, dt * 14);
      this.targetRing.visible = true;
      this.targetRing.position.set(nearest.x, 0.06, nearest.z);
      this.targetRing.rotation.z = this.elapsed * 3;
      const s = nearest.isBoss ? 1.85 : 1.0;
      this.targetRing.scale.set(s, s, 1);
    } else {
      this.targetRing.visible = false;
      if (Math.hypot(this.moveInputX, this.moveInputZ) > 0.1) {
        const moveYaw = Math.atan2(this.moveInputX, this.moveInputZ);
        this.pyaw = this.lerpAngle(this.pyaw, moveYaw, dt * 11);
      }
    }

    this.hero.root.position.set(this.px, 0, this.pz);
    this.hero.root.rotation.y = this.pyaw;

    animateHumanoid(this.hero, dt, speedRatio, this.elapsed, {
      recoil: this.recoil,
      slashProgress: this.bladeAnim > 0 ? 1 - this.bladeAnim : 0,
      shieldActive: this.shieldActiveTimer > 0,
      isDashing: this.dashTimer > 0,
      hitFlash: this.invulnTimer > 0.55 ? 0.7 : 0,
    });

    // Chrono-Pulse Rifle Firing
    this.fireCd -= dt;
    const wantsFire = (this.autoFireEnabled && nearest !== null) || this.firingHeld;
    if (wantsFire && this.fireCd <= 0 && this.bladeAnim <= 0.1) {
      const feverMult = this.combo >= 6 ? 0.8 : 1.0;
      const odMult = this.overdriveTimer > 0 ? 0.6 : 1.0;
      this.fireCd = Math.max(0.065, this.fireInterval * feverMult * odMult);
      this.fireHeroRifle();
    }

    // Enemy spawning
    if (this.remainingToSpawn > 0) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0 && this.enemies.length < 11) {
        this.spawnRegularEnemy();
        this.remainingToSpawn--;
        this.spawnTimer = Math.max(0.55, 1.45 - this.wave * 0.06);
      }
    }

    this.updateEnemies(dt);
    this.updateBullets(dt);
    this.updatePickups(dt);
    this.updateFx(dt);

    // Wave completion check
    if (this.remainingToSpawn === 0 && this.enemies.length === 0) {
      const shuffled = [...ROGUELITE_CARDS].sort(() => Math.random() - 0.5);
      this.pendingUpgrades = shuffled.slice(0, 3);
      this.phase = 'upgrade';
      this.audio.playSfx('upgrade', 0.65);
      this.emitHud();
    }
  }

  private fireHeroRifle(): void {
    this.recoil = 1.0;
    this.muzzleTimer = 0.055;
    this.hero.muzzleFlash.rotation.z = Math.random() * Math.PI;
    this.audio.playSfx('laser', 0.34);

    const muzzlePos = new THREE.Vector3();
    this.hero.muzzlePoint.getWorldPosition(muzzlePos);

    const streams = this.bulletStreams;
    const spread = 0.095;
    const col = this.overdriveTimer > 0 ? 0xffd60a : this.skin.weaponGlow;
    const dmg = this.weaponDamage * (this.combo >= 6 ? 1.2 : 1.0);

    for (let i = 0; i < streams; i++) {
      const yaw = this.pyaw + (i - (streams - 1) / 2) * spread;
      this.spawnBullet(muzzlePos.x, muzzlePos.y, muzzlePos.z, Math.sin(yaw) * 32, Math.cos(yaw) * 32, dmg, true, col);
    }
  }

  private spawnBullet(
    x: number,
    y: number,
    z: number,
    vx: number,
    vz: number,
    damage: number,
    fromPlayer: boolean,
    color: number
  ): void {
    const mat = new THREE.MeshBasicMaterial({ color });
    const mesh = new THREE.Mesh(this.sharedBulletGeo, mat);
    mesh.position.set(x, y, z);
    mesh.rotation.x = Math.PI / 2;
    mesh.rotation.z = -Math.atan2(vx, vz);
    this.scene.add(mesh);

    this.bullets.push({
      mesh,
      x,
      y,
      z,
      vx,
      vz,
      damage,
      fromPlayer,
      life: 2.2,
      radius: fromPlayer ? 0.25 : 0.28,
      color,
    });
  }

  private updateEnemies(dt: number): void {
    for (const e of [...this.enemies]) {
      e.stateTime += dt;
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt * 5);
      if (e.slowTimer > 0) e.slowTimer = Math.max(0, e.slowTimer - dt);

      const dx = this.px - e.x;
      const dz = this.pz - e.z;
      const dist = Math.hypot(dx, dz) || 0.001;
      const desiredYaw = Math.atan2(dx, dz);
      e.yaw = this.lerpAngle(e.yaw, desiredYaw, dt * 8);

      const speedMult = e.slowTimer > 0 ? 0.62 : 1.0;
      const desiredRange =
        e.archetype === 'striker'
          ? 1.4
          : e.archetype === 'boss_reaper'
            ? 2.2
            : e.isBoss
              ? 8.0
              : 7.2;

      let moveRatio = 0;
      if (dist > desiredRange) {
        const step = e.speed * speedMult * dt;
        const next = resolveCircleCoverCollision(
          e.x + (dx / dist) * step,
          e.z + (dz / dist) * step,
          e.radius,
          this.arena.covers,
          this.arena.arenaHalfSize
        );
        e.x = next.x;
        e.z = next.z;
        moveRatio = 1.0 * speedMult;
      } else if (e.archetype === 'trooper' || e.isBoss) {
        // Tactical strafe around hero
        const strafeDir = e.id % 2 === 0 ? 1 : -1;
        const step = e.speed * 0.55 * speedMult * dt;
        const next = resolveCircleCoverCollision(
          e.x + (-dz / dist) * strafeDir * step,
          e.z + (dx / dist) * strafeDir * step,
          e.radius,
          this.arena.covers,
          this.arena.arenaHalfSize
        );
        e.x = next.x;
        e.z = next.z;
        moveRatio = 0.6;
      }

      e.model.root.position.set(e.x, 0, e.z);
      e.model.root.rotation.y = e.yaw;
      animateHumanoid(e.model, dt, moveRatio, this.elapsed + e.id, {
        hitFlash: e.hitFlash,
      });

      // Attacks
      e.fireCd -= dt * speedMult;
      if (e.archetype === 'striker' || e.archetype === 'boss_reaper') {
        if (dist < e.radius + 1.2 && e.fireCd <= 0) {
          e.fireCd = e.isBoss ? 0.95 : 1.15;
          this.damagePlayer(e.isBoss ? 22 : 12);
        }
        if (e.archetype === 'boss_reaper' && e.fireCd <= 0 && dist >= 3.2) {
          e.fireCd = 1.7;
          // Radial slash wave
          for (let k = 0; k < 8; k++) {
            const a = e.yaw + (k * Math.PI * 2) / 8;
            this.spawnBullet(e.x, 1.25, e.z, Math.sin(a) * 14, Math.cos(a) * 14, 14, false, e.color);
          }
        }
      } else if (e.fireCd <= 0) {
        if (e.isBoss) {
          e.fireCd = e.hp < e.maxHp * 0.5 ? 1.05 : 1.45;
          const fan = e.archetype === 'boss_overlord' ? 7 : 5;
          for (let i = 0; i < fan; i++) {
            const a = e.yaw + (i - (fan - 1) / 2) * 0.22;
            this.spawnBullet(e.x, 1.9, e.z, Math.sin(a) * 15.5, Math.cos(a) * 15.5, 16, false, e.color);
          }
        } else {
          e.fireCd = e.archetype === 'enforcer' ? 1.55 : 1.9;
          const shots = e.archetype === 'enforcer' ? 3 : 1;
          for (let i = 0; i < shots; i++) {
            const a = e.yaw + (i - (shots - 1) / 2) * 0.16;
            this.spawnBullet(e.x, 1.25, e.z, Math.sin(a) * 14, Math.cos(a) * 14, 11, false, e.color);
          }
        }
      }
    }
  }

  private updateBullets(dt: number): void {
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      b.x += b.vx * dt;
      b.z += b.vz * dt;
      b.life -= dt;
      b.mesh.position.set(b.x, b.y, b.z);

      // Arena bounds & 3D Cover pillar blocking!
      let blocked =
        b.life <= 0 ||
        Math.abs(b.x) > this.arena.arenaHalfSize ||
        Math.abs(b.z) > this.arena.arenaHalfSize;

      if (!blocked) {
        for (const c of this.arena.covers) {
          if (
            b.y <= c.height &&
            Math.abs(b.x - c.x) <= c.halfW + 0.15 &&
            Math.abs(b.z - c.z) <= c.halfD + 0.15
          ) {
            blocked = true;
            this.spawnSparkBurst(b.x, b.y, b.z, b.color, 4);
            break;
          }
        }
      }

      if (blocked) {
        this.scene.remove(b.mesh);
        this.bullets.splice(i, 1);
        continue;
      }

      if (b.fromPlayer) {
        let hit = false;
        for (const e of [...this.enemies]) {
          if (Math.hypot(b.x - e.x, b.z - e.z) <= e.radius + b.radius) {
            this.damageEnemy(e, b.damage, false);
            if (this.cryoLevel > 0) e.slowTimer = 2.5;
            if (this.chainLevel > 0) this.triggerChainArc(e, b.damage * 0.5);
            this.spawnSparkBurst(b.x, b.y, b.z, b.color, 5);
            hit = true;
            break;
          }
        }
        if (hit) {
          this.scene.remove(b.mesh);
          this.bullets.splice(i, 1);
        }
      } else {
        const distHero = Math.hypot(b.x - this.px, b.z - this.pz);
        // CABLE KINESIS SHIELD DEFLECTION!!
        if (this.shieldActiveTimer > 0 && distHero < 1.55) {
          b.fromPlayer = true;
          b.vx = -b.vx * 1.9;
          b.vz = -b.vz * 1.9;
          b.damage = this.weaponDamage * 2.2;
          b.color = this.skin.glowColor;
          (b.mesh.material as THREE.MeshBasicMaterial).color.setHex(this.skin.glowColor);
          b.life = 2.0;
          this.audio.playSfx('pickup', 0.45);
          this.spawnSparkBurst(b.x, b.y, b.z, this.skin.glowColor, 6);
          continue;
        }
        if (distHero < 0.72) {
          this.scene.remove(b.mesh);
          this.bullets.splice(i, 1);
          this.damagePlayer(b.damage);
        }
      }
    }
  }

  private triggerChainArc(source: EnemyActor, arcDmg: number): void {
    let jumps = 0;
    for (const other of [...this.enemies]) {
      if (other.id === source.id) continue;
      if (Math.hypot(other.x - source.x, other.z - source.z) <= 5.5) {
        this.damageEnemy(other, arcDmg, false);
        this.spawnSparkBurst(other.x, 1.3, other.z, 0x00f5ff, 4);
        jumps++;
        if (jumps >= this.chainLevel) break;
      }
    }
  }

  private damageEnemy(e: EnemyActor, amount: number, isMelee: boolean): void {
    if (!this.enemies.includes(e)) return;
    e.hp -= amount;
    e.hitFlash = 1.0;

    if (e.hp > 0) {
      this.audio.playSfx('hit', 0.35);
      return;
    }

    const idx = this.enemies.indexOf(e);
    if (idx >= 0) this.enemies.splice(idx, 1);
    this.scene.remove(e.model.root);

    this.kills++;
    this.combo = Math.min(15, this.combo + (isMelee ? 2 : 1));
    if (this.combo > this.maxCombo) this.maxCombo = this.combo;
    this.comboTimer = 3.8;
    const feverMult = this.combo >= 6 ? 2 : 1;
    this.score += Math.round(e.scoreValue * this.combo * feverMult * (isMelee ? 1.4 : 1.0));
    this.empCharge = Math.min(1, this.empCharge + (e.isBoss ? 0.5 : 0.09) * this.empChargeRate);

    this.audio.playSfx('explosion', e.isBoss ? 0.8 : 0.5);
    this.spawnSparkBurst(e.x, 1.2, e.z, e.color, e.isBoss ? 34 : 14);
    this.spawnShockRing(e.x, e.z, e.isBoss ? 7.5 : 2.5, e.color);

    if (e.isBoss) {
      this.bossesDefeated++;
      this.hitStop = 0.08;
      this.cameraShake = 0.7;
      this.showBanner(`🏆 ${e.name} ELIMINATED!`, 2.0);
      this.audio.playMusic('main');
      for (let k = 0; k < 5; k++) {
        const a = (k * Math.PI * 2) / 5;
        this.spawnPickup('credit', e.x + Math.cos(a) * 1.4, e.z + Math.sin(a) * 1.4, 30);
      }
      this.spawnPickup('heal', e.x, e.z, 35);
    } else {
      this.cameraShake = Math.max(this.cameraShake, 0.14);
      const drop = Math.random();
      if (drop < 0.45) this.spawnPickup('credit', e.x, e.z, 12);
      else if (drop < 0.58) this.spawnPickup('heal', e.x, e.z, 22);
      else if (drop < 0.66) this.spawnPickup('overdrive', e.x, e.z, 1);
    }
  }

  private damagePlayer(amount: number): void {
    if (this.invulnTimer > 0) return;
    this.hp = Math.max(0, this.hp - Math.round(amount));
    this.invulnTimer = 0.65;
    this.combo = 1;
    this.cameraShake = Math.max(this.cameraShake, 0.42);
    this.audio.playSfx('explosion', 0.6);
    this.spawnSparkBurst(this.px, 1.2, this.pz, 0xff2a54, 12);

    if (this.hp <= 0) {
      this.phase = 'gameover';
      this.audio.stopMusic();
      this.audio.playSfx('gameover', 0.7);
      const snap = this.buildHudSnapshot();
      this.onRunEnd(snap);
      this.emitHud();
    }
  }

  private spawnPickup(type: Pickup3D['type'], x: number, z: number, value: number): void {
    const color = type === 'credit' ? 0xffd60a : type === 'heal' ? 0x00ff88 : 0x00f5ff;
    const mesh = new THREE.Mesh(
      this.sharedCreditGeo,
      new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 2.0,
        roughness: 0.2,
      })
    );
    mesh.position.set(x, 0.7, z);
    this.scene.add(mesh);
    this.pickups.push({ mesh, type, x, z, life: 12, value });
  }

  private updatePickups(dt: number): void {
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const p = this.pickups[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.pickups.splice(i, 1);
        continue;
      }
      p.mesh.rotation.y += dt * 3.4;
      p.mesh.position.y = 0.65 + Math.sin(this.elapsed * 5 + i) * 0.16;

      const dx = this.px - p.x;
      const dz = this.pz - p.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 4.5 && dist > 0.01) {
        p.x += (dx / dist) * 11 * dt;
        p.z += (dz / dist) * 11 * dt;
        p.mesh.position.x = p.x;
        p.mesh.position.z = p.z;
      }

      if (dist < 1.1) {
        this.audio.playSfx('pickup', 0.5);
        if (p.type === 'credit') {
          this.pickedCredits += p.value;
          this.empCharge = Math.min(1, this.empCharge + 0.06);
        } else if (p.type === 'heal') {
          this.hp = Math.min(this.maxHp, this.hp + p.value);
        } else {
          this.overdriveTimer = 6.0;
          this.showBanner('⚡ OVERDRIVE ACTIVE!', 1.2);
        }
        this.scene.remove(p.mesh);
        this.pickups.splice(i, 1);
      }
    }
  }

  private spawnSparkBurst(x: number, y: number, z: number, color: number, count: number): void {
    const mat = new THREE.MeshBasicMaterial({ color });
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(this.sharedSparkGeo, mat);
      mesh.position.set(x, y, z);
      this.scene.add(mesh);
      const a = Math.random() * Math.PI * 2;
      const sp = 3 + Math.random() * 8;
      this.particles.push({
        mesh,
        vx: Math.cos(a) * sp,
        vy: 2 + Math.random() * 6,
        vz: Math.sin(a) * sp,
        life: 0.35 + Math.random() * 0.3,
        maxLife: 0.65,
      });
    }
  }

  private spawnShockRing(x: number, z: number, maxScale: number, color: number): void {
    const mesh = new THREE.Mesh(
      new THREE.RingGeometry(0.65, 1.0, 32),
      new THREE.MeshBasicMaterial({
        color,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
      })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0.08, z);
    mesh.scale.setScalar(0.3);
    this.scene.add(mesh);
    this.shockRings.push({ mesh, maxScale, life: 0.38, maxLife: 0.38 });
  }

  private spawnHeroHologram(): void {
    const holoMat = new THREE.MeshBasicMaterial({
      color: this.skin.glowColor,
      transparent: true,
      opacity: 0.42,
      wireframe: true,
    });
    const ghost = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 1.0, 4, 8), holoMat);
    body.position.y = 1.0;
    ghost.add(body);
    ghost.position.set(this.px, 0, this.pz);
    ghost.rotation.y = this.pyaw;
    this.scene.add(ghost);
    this.holograms.push({ group: ghost, life: 0.28 });
  }

  private updateFx(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
      } else {
        p.vy -= 18 * dt;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y = Math.max(0.05, p.mesh.position.y + p.vy * dt);
        p.mesh.position.z += p.vz * dt;
        const sc = Math.max(0.05, p.life / p.maxLife);
        p.mesh.scale.setScalar(sc);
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
      const h = this.holograms[i];
      h.life -= dt;
      if (h.life <= 0) {
        this.scene.remove(h.group);
        this.holograms.splice(i, 1);
      }
    }
  }

  private updateCombatCamera(dt: number): void {
    const isShoulder = this.profile.cameraMode === 'shoulder';
    const targetPos = isShoulder
      ? new THREE.Vector3(
          this.px - Math.sin(this.pyaw) * 5.6 - Math.cos(this.pyaw) * 1.1,
          4.1,
          this.pz - Math.cos(this.pyaw) * 5.6 + Math.sin(this.pyaw) * 1.1
        )
      : new THREE.Vector3(this.px, 11.5, this.pz + 10.5);

    const shakeX = (Math.random() - 0.5) * this.cameraShake;
    const shakeY = (Math.random() - 0.5) * this.cameraShake;
    targetPos.x += shakeX;
    targetPos.y += shakeY;

    this.camera.position.lerp(targetPos, Math.min(1, dt * 7.5));
    const lookTarget = isShoulder
      ? new THREE.Vector3(
          this.px + Math.sin(this.pyaw) * 4.5,
          1.45,
          this.pz + Math.cos(this.pyaw) * 4.5
        )
      : new THREE.Vector3(this.px, 1.0, this.pz - 1.2);
    this.camera.lookAt(lookTarget);
  }

  private findNearestEnemy(x: number, z: number): EnemyActor | null {
    let best: EnemyActor | null = null;
    let bestDist = Infinity;
    for (const e of this.enemies) {
      const d = Math.hypot(e.x - x, e.z - z);
      if (d < bestDist) {
        bestDist = d;
        best = e;
      }
    }
    return best;
  }

  private lerpAngle(a: number, b: number, t: number): number {
    let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (diff < -Math.PI) diff += Math.PI * 2;
    return a + diff * Math.min(1, t);
  }

  private showBanner(text: string, duration: number): void {
    this.bannerText = text;
    this.bannerTimer = duration;
  }

  private clearCombatEntities(): void {
    for (const e of this.enemies) this.scene.remove(e.model.root);
    for (const b of this.bullets) this.scene.remove(b.mesh);
    for (const p of this.pickups) this.scene.remove(p.mesh);
    for (const f of this.particles) this.scene.remove(f.mesh);
    for (const r of this.shockRings) this.scene.remove(r.mesh);
    for (const h of this.holograms) this.scene.remove(h.group);
    this.enemies = [];
    this.bullets = [];
    this.pickups = [];
    this.particles = [];
    this.shockRings = [];
    this.holograms = [];
  }

  private buildHudSnapshot(): HudSnapshot {
    const boss = this.enemies.find((e) => e.isBoss) ?? null;
    return {
      phase: this.phase,
      score: this.score,
      wave: this.wave,
      kills: this.kills,
      combo: this.combo,
      maxCombo: this.maxCombo,
      fever: this.combo >= 6,
      hp: this.hp,
      maxHp: this.maxHp,
      dashReadyRatio: this.dashCd <= 0 ? 1 : Math.max(0, 1 - this.dashCd / this.maxDashCd),
      shieldReadyRatio:
        this.shieldCd <= 0
          ? 1
          : Math.max(0, 1 - this.shieldCd / (this.maxShieldCd + this.shieldDuration)),
      shieldActive: this.shieldActiveTimer > 0,
      bladeReadyRatio: this.bladeCd <= 0 ? 1 : Math.max(0, 1 - this.bladeCd / this.maxBladeCd),
      empCharge: this.empCharge,
      bossName: boss ? boss.name : null,
      bossHpRatio: boss ? Math.max(0, boss.hp / boss.maxHp) : 0,
      bannerText: this.bannerText,
      creditsEarned: computeMissionCredits(
        this.score,
        this.kills,
        this.bossesDefeated,
        this.pickedCredits,
        this.creditMultiplier
      ),
      pendingUpgrades: this.pendingUpgrades,
    };
  }

  private emitHud(): void {
    this.onHudUpdate(this.buildHudSnapshot());
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    this.audio.stopMusic();
    this.renderer.dispose();
  }
}

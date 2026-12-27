import 'dart:math';
import 'dart:ui';

enum GameMode { endless, daily, bossRush }

enum AppLanguage { fr, en }

enum ShipSkinId {
  cyberCyan,
  crimsonAkatsuki,
  emeraldMatrix,
  solarGold,
  voidPhantom,
  cobaltTitan,
  sapphireDragon,
  omegaPrism,
}

enum ShipHullStyle {
  viper,
  crimson,
  quantum,
  delta,
  scythe,
  heavy,
  dragon,
  prism,
}

class ShipSkin {
  final ShipSkinId id;
  final ShipHullStyle hullStyle;
  final String nameFr;
  final String nameEn;
  final String descFr;
  final String descEn;
  final String perkFr;
  final String perkEn;
  final Color primary;
  final Color secondary;
  final Color accent;
  final Color bgTop;
  final Color bgBottom;
  final int unlockScore;
  final int creditCost;
  final bool isChromatic;

  const ShipSkin({
    required this.id,
    required this.hullStyle,
    required this.nameFr,
    required this.nameEn,
    required this.descFr,
    required this.descEn,
    required this.perkFr,
    required this.perkEn,
    required this.primary,
    required this.secondary,
    required this.accent,
    required this.bgTop,
    required this.bgBottom,
    required this.unlockScore,
    required this.creditCost,
    this.isChromatic = false,
  });

  String name(AppLanguage lang) => lang == AppLanguage.fr ? nameFr : nameEn;
  String desc(AppLanguage lang) => lang == AppLanguage.fr ? descFr : descEn;
  String perk(AppLanguage lang) => lang == AppLanguage.fr ? perkFr : perkEn;

  Color dynamicPrimary(double time) {
    if (!isChromatic) return primary;
    return _hsvColor((time * 120) % 360, 0.9, 1.0);
  }

  Color dynamicAccent(double time) {
    if (!isChromatic) return accent;
    return _hsvColor(((time * 120) + 140) % 360, 0.95, 1.0);
  }

  static Color _hsvColor(double hueDeg, double sat, double val) {
    final c = val * sat;
    final x = c * (1 - ((hueDeg / 60) % 2 - 1).abs());
    final m = val - c;
    double r = 0, g = 0, b = 0;
    if (hueDeg < 60) {
      r = c;
      g = x;
    } else if (hueDeg < 120) {
      r = x;
      g = c;
    } else if (hueDeg < 180) {
      g = c;
      b = x;
    } else if (hueDeg < 240) {
      g = x;
      b = c;
    } else if (hueDeg < 300) {
      r = x;
      b = c;
    } else {
      r = c;
      b = x;
    }
    return Color.fromARGB(
      255,
      ((r + m) * 255).round().clamp(0, 255),
      ((g + m) * 255).round().clamp(0, 255),
      ((b + m) * 255).round().clamp(0, 255),
    );
  }

  static const List<ShipSkin> all = [
    ShipSkin(
      id: ShipSkinId.cyberCyan,
      hullStyle: ShipHullStyle.viper,
      nameFr: 'Cyber Cyan',
      nameEn: 'Cyber Cyan',
      descFr: 'Chasseur orbital standard haute précision.',
      descEn: 'Standard high-precision orbital fighter.',
      perkFr: 'Équilibré • +5% Vitesse',
      perkEn: 'Balanced • +5% Agility',
      primary: Color(0xFF00F5FF),
      secondary: Color(0xFF7B2CBF),
      accent: Color(0xFFFF2E93),
      bgTop: Color(0xFF060918),
      bgBottom: Color(0xFF0D1330),
      unlockScore: 0,
      creditCost: 0,
    ),
    ShipSkin(
      id: ShipSkinId.crimsonAkatsuki,
      hullStyle: ShipHullStyle.crimson,
      nameFr: 'Aube Écarlate',
      nameEn: 'Crimson Dawn',
      descFr: 'Ailes inversées acérées & plasma carmin surchargé.',
      descEn: 'Forward-swept obsidian blades & crimson plasma.',
      perkFr: '+12% Dégâts Plasma',
      perkEn: '+12% Plasma Damage',
      primary: Color(0xFFFF2A54),
      secondary: Color(0xFFFF7A00),
      accent: Color(0xFFFFD166),
      bgTop: Color(0xFF14050B),
      bgBottom: Color(0xFF230A14),
      unlockScore: 1500,
      creditCost: 450,
    ),
    ShipSkin(
      id: ShipSkinId.emeraldMatrix,
      hullStyle: ShipHullStyle.quantum,
      nameFr: 'Matrice Émeraude',
      nameEn: 'Emerald Matrix',
      descFr: 'Double coque quantique inspirée de Pop!_OS.',
      descEn: 'Twin-prong quantum hull inspired by Pop!_OS.',
      perkFr: '-15% Recharge Hyper-Dash',
      perkEn: '-15% Hyper-Dash Cooldown',
      primary: Color(0xFF00FF88),
      secondary: Color(0xFF00C2FF),
      accent: Color(0xFFB8FF00),
      bgTop: Color(0xFF04120C),
      bgBottom: Color(0xFF082218),
      unlockScore: 3500,
      creditCost: 950,
    ),
    ShipSkin(
      id: ShipSkinId.solarGold,
      hullStyle: ShipHullStyle.delta,
      nameFr: 'Souverain Solaire',
      nameEn: 'Solar Sovereign',
      descFr: 'Ailes delta royales forgées dans une supernova.',
      descEn: 'Royal delta wings forged inside a supernova.',
      perkFr: '+20% Gain de Q-Crédits',
      perkEn: '+20% Q-Credits Gain',
      primary: Color(0xFFFFD60A),
      secondary: Color(0xFFFF6B00),
      accent: Color(0xFF00F5FF),
      bgTop: Color(0xFF140F04),
      bgBottom: Color(0xFF241B08),
      unlockScore: 6500,
      creditCost: 1600,
    ),
    ShipSkin(
      id: ShipSkinId.voidPhantom,
      hullStyle: ShipHullStyle.scythe,
      nameFr: 'Spectre Néon',
      nameEn: 'Void Phantom',
      descFr: 'Intercepteur furtif à ailes en faux spectrales.',
      descEn: 'Stealth interceptor with curved void-scythe wings.',
      perkFr: '+1 Bouclier de départ',
      perkEn: '+1 Starting Phase Shield',
      primary: Color(0xFFC77DFF),
      secondary: Color(0xFF5A189A),
      accent: Color(0xFF00F5FF),
      bgTop: Color(0xFF0D051A),
      bgBottom: Color(0xFF1B0B33),
      unlockScore: 10000,
      creditCost: 2400,
    ),
    ShipSkin(
      id: ShipSkinId.cobaltTitan,
      hullStyle: ShipHullStyle.heavy,
      nameFr: 'Titan Cobalt',
      nameEn: 'Cobalt Valkyrie',
      descFr: 'Blindage lourd électrique à doubles réacteurs.',
      descEn: 'Heavy electric armor with twin plasma thrusters.',
      perkFr: '+1 PV Max de départ',
      perkEn: '+1 Max Starting HP',
      primary: Color(0xFF3A86FF),
      secondary: Color(0xFF00BBF9),
      accent: Color(0xFFFFBE0B),
      bgTop: Color(0xFF050D1E),
      bgBottom: Color(0xFF0C1E42),
      unlockScore: 13000,
      creditCost: 3200,
    ),
    ShipSkin(
      id: ShipSkinId.sapphireDragon,
      hullStyle: ShipHullStyle.dragon,
      nameFr: 'Dragon Saphir',
      nameEn: 'Koryu Blade',
      descFr: 'Lames cyber-katana aérodynamiques inspirées anime.',
      descEn: 'Razor cyber-katana wings built for pure speed.',
      perkFr: '+12% Cadence de tir',
      perkEn: '+12% Fire Rate',
      primary: Color(0xFF00BBF9),
      secondary: Color(0xFFF15BB5),
      accent: Color(0xFFFEE440),
      bgTop: Color(0xFF051320),
      bgBottom: Color(0xFF11263C),
      unlockScore: 17000,
      creditCost: 4200,
    ),
    ShipSkin(
      id: ShipSkinId.omegaPrism,
      hullStyle: ShipHullStyle.prism,
      nameFr: 'Oméga Prisme',
      nameEn: 'Chromatic Apex',
      descFr: 'LÉGENDAIRE : coque chromatique arc-en-ciel vivante.',
      descEn: 'LEGENDARY: live shifting rainbow chromatic hull.',
      perkFr: '+10% Dégâts, Cadence & Crédits',
      perkEn: '+10% Damage, Fire Rate & Credits',
      primary: Color(0xFF00F5FF),
      secondary: Color(0xFFFF2E93),
      accent: Color(0xFFFFD60A),
      bgTop: Color(0xFF09061A),
      bgBottom: Color(0xFF160E36),
      unlockScore: 22000,
      creditCost: 6000,
      isChromatic: true,
    ),
  ];

  static ShipSkin byId(ShipSkinId id) {
    return all.firstWhere((s) => s.id == id, orElse: () => all.first);
  }
}

enum LabUpgradeType {
  hullArmor,
  plasmaCore,
  empCapacitor,
  hyperThrusters,
  quantumCollector,
}

class LabUpgradeDef {
  final LabUpgradeType type;
  final String titleFr;
  final String titleEn;
  final String descFr;
  final String descEn;
  final String icon;
  final int maxLevel;
  final int baseCost;
  final Color color;

  const LabUpgradeDef({
    required this.type,
    required this.titleFr,
    required this.titleEn,
    required this.descFr,
    required this.descEn,
    required this.icon,
    required this.maxLevel,
    required this.baseCost,
    required this.color,
  });

  String title(AppLanguage lang) => lang == AppLanguage.fr ? titleFr : titleEn;
  String desc(AppLanguage lang) => lang == AppLanguage.fr ? descFr : descEn;

  int costForNextLevel(int currentLevel) =>
      (baseCost * pow(1.65, currentLevel)).round();

  static const List<LabUpgradeDef> all = [
    LabUpgradeDef(
      type: LabUpgradeType.hullArmor,
      titleFr: 'Coque Renforcée',
      titleEn: 'Reinforced Hull',
      descFr: '+1 PV max de départ par niveau.',
      descEn: '+1 max starting HP per level.',
      icon: '❤️',
      maxLevel: 3,
      baseCost: 220,
      color: Color(0xFFFF2A54),
    ),
    LabUpgradeDef(
      type: LabUpgradeType.plasmaCore,
      titleFr: 'Réacteur Plasma',
      titleEn: 'Plasma Core',
      descFr: '+10% dégâts de base permanents.',
      descEn: '+10% permanent base weapon damage.',
      icon: '⚡',
      maxLevel: 5,
      baseCost: 180,
      color: Color(0xFF00F5FF),
    ),
    LabUpgradeDef(
      type: LabUpgradeType.empCapacitor,
      titleFr: 'Condensateur EMP',
      titleEn: 'EMP Capacitor',
      descFr: '+12% vitesse & charge initiale EMP Nova.',
      descEn: '+12% faster & higher starting EMP charge.',
      icon: '💥',
      maxLevel: 4,
      baseCost: 200,
      color: Color(0xFF9D4EDD),
    ),
    LabUpgradeDef(
      type: LabUpgradeType.hyperThrusters,
      titleFr: 'Propulseurs Hyper',
      titleEn: 'Hyper Thrusters',
      descFr: '-8% recharge Hyper-Dash permanente.',
      descEn: '-8% permanent Hyper-Dash cooldown.',
      icon: '💨',
      maxLevel: 4,
      baseCost: 190,
      color: Color(0xFFFF2E93),
    ),
    LabUpgradeDef(
      type: LabUpgradeType.quantumCollector,
      titleFr: 'Collecteur Quantique',
      titleEn: 'Quantum Collector',
      descFr: '+15% Q-Crédits gagnés après chaque partie.',
      descEn: '+15% bonus Q-Credits earned every run.',
      icon: '💎',
      maxLevel: 4,
      baseCost: 240,
      color: Color(0xFFFFD60A),
    ),
  ];
}

enum UpgradeType {
  twinPlasma,
  overclock,
  phaseShield,
  hyperDash,
  orbitalDrone,
  chainLightning,
  magnetCore,
  novaOverdrive,
  homingMissiles,
  plasmaBlades,
}

class UpgradeOption {
  final UpgradeType type;
  final String titleFr;
  final String titleEn;
  final String descFr;
  final String descEn;
  final Color color;
  final String iconGlyph;

  const UpgradeOption({
    required this.type,
    required this.titleFr,
    required this.titleEn,
    required this.descFr,
    required this.descEn,
    required this.color,
    required this.iconGlyph,
  });

  String title(AppLanguage lang) => lang == AppLanguage.fr ? titleFr : titleEn;
  String desc(AppLanguage lang) => lang == AppLanguage.fr ? descFr : descEn;

  static const List<UpgradeOption> catalog = [
    UpgradeOption(
      type: UpgradeType.twinPlasma,
      titleFr: 'Double Plasma',
      titleEn: 'Twin Plasma',
      descFr: '+1 rayon plasma supplémentaire par tir.',
      descEn: '+1 extra plasma bolt per volley.',
      color: Color(0xFF00F5FF),
      iconGlyph: '⚡',
    ),
    UpgradeOption(
      type: UpgradeType.overclock,
      titleFr: 'Overclock Cadence',
      titleEn: 'Fire Overclock',
      descFr: '+22% cadence de tir et +15% dégâts.',
      descEn: '+22% fire rate and +15% bolt damage.',
      color: Color(0xFFFF7A00),
      iconGlyph: '🔥',
    ),
    UpgradeOption(
      type: UpgradeType.phaseShield,
      titleFr: 'Bouclier de Phase',
      titleEn: 'Phase Shield',
      descFr: '+1 bouclier max et restaure 1 PV.',
      descEn: '+1 max shield charge and restores 1 HP.',
      color: Color(0xFF4CC9F0),
      iconGlyph: '🛡️',
    ),
    UpgradeOption(
      type: UpgradeType.hyperDash,
      titleFr: 'Hyper-Dash',
      titleEn: 'Hyper Dash',
      descFr: 'Recharge Dash -25% & onde de choc amplifiée.',
      descEn: '-25% dash cooldown & larger shockwave.',
      color: Color(0xFFFF2E93),
      iconGlyph: '💨',
    ),
    UpgradeOption(
      type: UpgradeType.orbitalDrone,
      titleFr: 'Drone Orbital',
      titleEn: 'Orbital Drone',
      descFr: 'Déploie un drone autonome qui tire en orbite.',
      descEn: 'Deploys an autonomous orbiting turret drone.',
      color: Color(0xFF00FF88),
      iconGlyph: '🛰️',
    ),
    UpgradeOption(
      type: UpgradeType.chainLightning,
      titleFr: 'Arc Électrique',
      titleEn: 'Chain Lightning',
      descFr: 'Tes tirs ricochent en éclairs vers les ennemis proches.',
      descEn: 'Shots arc lightning to nearby enemies.',
      color: Color(0xFFB5179E),
      iconGlyph: '🌩️',
    ),
    UpgradeOption(
      type: UpgradeType.homingMissiles,
      titleFr: 'Missiles Téléguidés',
      titleEn: 'Homing Missiles',
      descFr: 'Lance des salves de micro-missiles à tête chercheuse.',
      descEn: 'Launches periodic heat-seeking micro-missile salvos.',
      color: Color(0xFFFF4D6D),
      iconGlyph: '🚀',
    ),
    UpgradeOption(
      type: UpgradeType.plasmaBlades,
      titleFr: 'Lames Orbitales',
      titleEn: 'Plasma Sawblades',
      descFr: 'Lames rotatives qui découpent ennemis et tirs ennemis.',
      descEn: 'Spinning energy blades slice enemies & enemy bullets.',
      color: Color(0xFF06D6A0),
      iconGlyph: '🌀',
    ),
    UpgradeOption(
      type: UpgradeType.magnetCore,
      titleFr: 'Cœur Magnétique',
      titleEn: 'Magnet Core',
      descFr: 'Attire les orbes à grande distance +20% score.',
      descEn: 'Pulls orbs from afar & +20% score gain.',
      color: Color(0xFFFFD60A),
      iconGlyph: '🧲',
    ),
    UpgradeOption(
      type: UpgradeType.novaOverdrive,
      titleFr: 'Nova Surchargée',
      titleEn: 'Nova Overdrive',
      descFr: 'Charge EMP +35% plus vite & explosion massive.',
      descEn: '+35% faster EMP charge & massive blast.',
      color: Color(0xFF9D4EDD),
      iconGlyph: '💥',
    ),
  ];

  static UpgradeOption byType(UpgradeType type) {
    return catalog.firstWhere((u) => u.type == type);
  }
}

enum EnemyType {
  drifter,
  sniper,
  splitter,
  miniSwarmer,
  orbiter,
  juggernaut,
  pulseBomber,
  bossSentinel,
  bossHydra,
  bossOmega,
  bossEmperor,
}

enum PickupType { orb, credit, heal, overdrive, slowMo, shield }

class Vec2 {
  double x;
  double y;

  Vec2(this.x, this.y);

  Vec2 copy() => Vec2(x, y);

  double get length => sqrt(x * x + y * y);
  double get lengthSq => x * x + y * y;

  Vec2 normalized() {
    final len = length;
    if (len < 1e-6) return Vec2(0, -1);
    return Vec2(x / len, y / len);
  }

  double distanceTo(Vec2 other) {
    final dx = x - other.x;
    final dy = y - other.y;
    return sqrt(dx * dx + dy * dy);
  }

  Offset toOffset() => Offset(x, y);
}

class PlayerEntity {
  Vec2 pos;
  Vec2 vel;
  double angle;
  double radius;
  int hp;
  int maxHp;
  int shield;
  int maxShield;
  double shieldRegenTimer;
  double invulnTimer;
  double dashTimer;
  double dashCooldown;
  double maxDashCooldown;
  double fireCooldown;
  double baseFireInterval;
  double bulletDamage;
  int bulletStreams;
  int droneCount;
  int chainLightningLevel;
  int missileLevel;
  int bladeCount;
  double magnetRadius;
  double scoreMultiplierBonus;
  double creditBonusMultiplier;
  double novaCharge;
  double novaChargeRate;
  double overdriveTimer;
  double slowMoTimer;
  final List<Vec2> trail;

  PlayerEntity({
    required this.pos,
  })  : vel = Vec2(0, 0),
        angle = -pi / 2,
        radius = 16,
        hp = 5,
        maxHp = 5,
        shield = 1,
        maxShield = 1,
        shieldRegenTimer = 0,
        invulnTimer = 0,
        dashTimer = 0,
        dashCooldown = 0,
        maxDashCooldown = 2.5,
        fireCooldown = 0,
        baseFireInterval = 0.21,
        bulletDamage = 23,
        bulletStreams = 1,
        droneCount = 0,
        chainLightningLevel = 0,
        missileLevel = 0,
        bladeCount = 0,
        magnetRadius = 120,
        scoreMultiplierBonus = 1.0,
        creditBonusMultiplier = 1.0,
        novaCharge = 0.35,
        novaChargeRate = 1.0,
        overdriveTimer = 0,
        slowMoTimer = 0,
        trail = [];

  bool get isDashing => dashTimer > 0;
  bool get isInvulnerable => invulnTimer > 0 || dashTimer > 0;
  bool get canDash => dashCooldown <= 0;
  bool get canNova => novaCharge >= 1.0;
}

class EnemyEntity {
  final int id;
  final EnemyType type;
  Vec2 pos;
  Vec2 vel;
  double angle;
  double radius;
  double hp;
  double maxHp;
  double speed;
  double fireTimer;
  double stateTimer;
  double hitFlash;
  int scoreValue;
  Color color;
  Vec2? aimTarget;

  EnemyEntity({
    required this.id,
    required this.type,
    required this.pos,
    required this.radius,
    required this.hp,
    required this.speed,
    required this.scoreValue,
    required this.color,
    this.fireTimer = 1.4,
  })  : vel = Vec2(0, 0),
        angle = 0,
        maxHp = hp,
        stateTimer = 0,
        hitFlash = 0;

  bool get isBoss =>
      type == EnemyType.bossSentinel ||
      type == EnemyType.bossHydra ||
      type == EnemyType.bossOmega ||
      type == EnemyType.bossEmperor;
}

class ProjectileEntity {
  Vec2 pos;
  Vec2 vel;
  double radius;
  double damage;
  bool fromPlayer;
  Color color;
  double life;
  bool piercing;
  bool homing;

  ProjectileEntity({
    required this.pos,
    required this.vel,
    required this.radius,
    required this.damage,
    required this.fromPlayer,
    required this.color,
    this.life = 3.0,
    this.piercing = false,
    this.homing = false,
  });
}

class PickupEntity {
  final PickupType type;
  Vec2 pos;
  Vec2 vel;
  double life;
  double value;

  PickupEntity({
    required this.type,
    required this.pos,
    required this.vel,
    this.life = 11.0,
    this.value = 10,
  });
}

class ParticleEntity {
  Vec2 pos;
  Vec2 vel;
  double size;
  Color color;
  double life;
  double maxLife;

  ParticleEntity({
    required this.pos,
    required this.vel,
    required this.size,
    required this.color,
    required this.life,
  }) : maxLife = life;

  double get alpha => (life / maxLife).clamp(0.0, 1.0);
}

class ShockwaveEntity {
  Vec2 pos;
  double radius;
  double maxRadius;
  Color color;
  double life;
  double maxLife;

  ShockwaveEntity({
    required this.pos,
    required this.maxRadius,
    required this.color,
    this.life = 0.45,
  })  : radius = 8,
        maxLife = life;

  double get progress => 1.0 - (life / maxLife).clamp(0.0, 1.0);
}

class LightningArc {
  final Vec2 from;
  final Vec2 to;
  double life;
  final Color color;

  LightningArc({
    required this.from,
    required this.to,
    required this.color,
    this.life = 0.16,
  });
}

class FloatingTextEntity {
  Vec2 pos;
  final String text;
  final Color color;
  double life;
  final double maxLife;
  final double fontSize;

  FloatingTextEntity({
    required this.pos,
    required this.text,
    required this.color,
    this.life = 0.75,
    this.fontSize = 14,
  }) : maxLife = life;

  double get alpha => (life / maxLife).clamp(0.0, 1.0);
}

class StarDot {
  double x;
  double y;
  double speed;
  double size;
  double brightness;

  StarDot({
    required this.x,
    required this.y,
    required this.speed,
    required this.size,
    required this.brightness,
  });
}

class AchievementDef {
  final String id;
  final String titleFr;
  final String titleEn;
  final String descFr;
  final String descEn;
  final String emoji;
  final int rewardCredits;

  const AchievementDef({
    required this.id,
    required this.titleFr,
    required this.titleEn,
    required this.descFr,
    required this.descEn,
    required this.emoji,
    this.rewardCredits = 150,
  });

  String title(AppLanguage lang) => lang == AppLanguage.fr ? titleFr : titleEn;
  String desc(AppLanguage lang) => lang == AppLanguage.fr ? descFr : descEn;

  static const List<AchievementDef> all = [
    AchievementDef(
      id: 'first_blood',
      titleFr: 'Premier Impact',
      titleEn: 'First Contact',
      descFr: 'Élimine 25 ennemis au total.',
      descEn: 'Eliminate 25 enemies in total.',
      emoji: '🎯',
      rewardCredits: 120,
    ),
    AchievementDef(
      id: 'fever_mode',
      titleFr: 'Mode Hyper Fever',
      titleEn: 'Hyper Fever',
      descFr: 'Active le mode Hyper Fever (combo x6).',
      descEn: 'Trigger Hyper Fever Mode (x6 combo).',
      emoji: '🔥',
      rewardCredits: 180,
    ),
    AchievementDef(
      id: 'combo_master',
      titleFr: 'Maître du Combo',
      titleEn: 'Combo Master',
      descFr: 'Atteins un multiplicateur x10 en une partie.',
      descEn: 'Reach an x10 combo multiplier in a run.',
      emoji: '⚡',
      rewardCredits: 250,
    ),
    AchievementDef(
      id: 'wave_5',
      titleFr: 'Tueur de Sentinelle',
      titleEn: 'Sentinel Slayer',
      descFr: 'Vaincs ton premier Titan Boss.',
      descEn: 'Defeat your first Titan Boss.',
      emoji: '👑',
      rewardCredits: 300,
    ),
    AchievementDef(
      id: 'score_3000',
      titleFr: 'Pilote d’Élite',
      titleEn: 'Ace Pilot',
      descFr: 'Atteins un score de 3 000 points.',
      descEn: 'Reach a score of 3,000 points.',
      emoji: '🚀',
      rewardCredits: 220,
    ),
    AchievementDef(
      id: 'score_10000',
      titleFr: 'Légende Orbitale',
      titleEn: 'Orbital Legend',
      descFr: 'Atteins un score de 10 000 points.',
      descEn: 'Reach a score of 10,000 points.',
      emoji: '🌟',
      rewardCredits: 450,
    ),
    AchievementDef(
      id: 'nova_blast',
      titleFr: 'Onde EMP',
      titleEn: 'EMP Unleashed',
      descFr: 'Déclenche une EMP Nova en combat.',
      descEn: 'Trigger an EMP Nova in combat.',
      emoji: '💥',
      rewardCredits: 150,
    ),
    AchievementDef(
      id: 'daily_runner',
      titleFr: 'Challenger du Jour',
      titleEn: 'Daily Challenger',
      descFr: 'Termine une tentative en Défi Quotidien.',
      descEn: 'Complete a Daily Challenge run.',
      emoji: '📅',
      rewardCredits: 180,
    ),
    AchievementDef(
      id: 'boss_rush_clear',
      titleFr: 'Chasseur de Titans',
      titleEn: 'Titan Hunter',
      descFr: 'Élimine un Boss en mode Boss Rush.',
      descEn: 'Defeat a Boss in Boss Rush mode.',
      emoji: '🛡️',
      rewardCredits: 350,
    ),
    AchievementDef(
      id: 'skin_collector',
      titleFr: 'Collectionneur Néon',
      titleEn: 'Neon Collector',
      descFr: 'Débloque 3 skins de vaisseaux différents.',
      descEn: 'Unlock 3 different ship skins.',
      emoji: '🎨',
      rewardCredits: 300,
    ),
    AchievementDef(
      id: 'lab_engineer',
      titleFr: 'Ingénieur Quantique',
      titleEn: 'Quantum Engineer',
      descFr: 'Achète 3 améliorations permanentes au Labo.',
      descEn: 'Purchase 3 permanent Lab upgrades.',
      emoji: '🔬',
      rewardCredits: 300,
    ),
    AchievementDef(
      id: 'score_25000',
      titleFr: 'Empereur de l’Orbite',
      titleEn: 'Orbit Emperor',
      descFr: 'Atteins un score légendaire de 25 000 points.',
      descEn: 'Reach a legendary score of 25,000 points.',
      emoji: '🏆',
      rewardCredits: 800,
    ),
  ];
}

class PlayerProfileData {
  final int bestScoreEndless;
  final int bestScoreDaily;
  final int bestScoreBossRush;
  final int bestWave;
  final int totalKills;
  final int gamesPlayed;
  final int credits;
  final ShipSkinId selectedSkin;
  final Set<ShipSkinId> purchasedSkins;
  final Map<LabUpgradeType, int> labLevels;
  final AppLanguage language;
  final bool musicEnabled;
  final bool sfxEnabled;
  final bool hapticsEnabled;
  final bool reducedMotion;
  final Set<String> unlockedAchievements;

  const PlayerProfileData({
    this.bestScoreEndless = 0,
    this.bestScoreDaily = 0,
    this.bestScoreBossRush = 0,
    this.bestWave = 0,
    this.totalKills = 0,
    this.gamesPlayed = 0,
    this.credits = 250, // Starter welcome Q-Credits!
    this.selectedSkin = ShipSkinId.cyberCyan,
    this.purchasedSkins = const {ShipSkinId.cyberCyan},
    this.labLevels = const {},
    this.language = AppLanguage.fr,
    this.musicEnabled = true,
    this.sfxEnabled = true,
    this.hapticsEnabled = true,
    this.reducedMotion = false,
    this.unlockedAchievements = const {},
  });

  int get highestScore => max(
        bestScoreEndless,
        max(bestScoreDaily, bestScoreBossRush),
      );

  int labLevel(LabUpgradeType type) => labLevels[type] ?? 0;

  int get totalLabUpgrades =>
      labLevels.values.fold(0, (sum, lvl) => sum + lvl);

  bool isSkinUnlocked(ShipSkin skin) =>
      skin.id == ShipSkinId.cyberCyan ||
      purchasedSkins.contains(skin.id) ||
      highestScore >= skin.unlockScore;

  int get unlockedSkinsCount =>
      ShipSkin.all.where((s) => isSkinUnlocked(s)).length;

  int bestScoreForMode(GameMode mode) {
    switch (mode) {
      case GameMode.endless:
        return bestScoreEndless;
      case GameMode.daily:
        return bestScoreDaily;
      case GameMode.bossRush:
        return bestScoreBossRush;
    }
  }

  PlayerProfileData copyWith({
    int? bestScoreEndless,
    int? bestScoreDaily,
    int? bestScoreBossRush,
    int? bestWave,
    int? totalKills,
    int? gamesPlayed,
    int? credits,
    ShipSkinId? selectedSkin,
    Set<ShipSkinId>? purchasedSkins,
    Map<LabUpgradeType, int>? labLevels,
    AppLanguage? language,
    bool? musicEnabled,
    bool? sfxEnabled,
    bool? hapticsEnabled,
    bool? reducedMotion,
    Set<String>? unlockedAchievements,
  }) {
    return PlayerProfileData(
      bestScoreEndless: bestScoreEndless ?? this.bestScoreEndless,
      bestScoreDaily: bestScoreDaily ?? this.bestScoreDaily,
      bestScoreBossRush: bestScoreBossRush ?? this.bestScoreBossRush,
      bestWave: bestWave ?? this.bestWave,
      totalKills: totalKills ?? this.totalKills,
      gamesPlayed: gamesPlayed ?? this.gamesPlayed,
      credits: credits ?? this.credits,
      selectedSkin: selectedSkin ?? this.selectedSkin,
      purchasedSkins: purchasedSkins ?? this.purchasedSkins,
      labLevels: labLevels ?? this.labLevels,
      language: language ?? this.language,
      musicEnabled: musicEnabled ?? this.musicEnabled,
      sfxEnabled: sfxEnabled ?? this.sfxEnabled,
      hapticsEnabled: hapticsEnabled ?? this.hapticsEnabled,
      reducedMotion: reducedMotion ?? this.reducedMotion,
      unlockedAchievements: unlockedAchievements ?? this.unlockedAchievements,
    );
  }
}

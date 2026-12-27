import 'dart:math';
import 'dart:ui';

enum GameMode { endless, daily, bossRush }

enum AppLanguage { fr, en }

enum ShipSkinId { cyberCyan, crimsonAkatsuki, solarGold, emeraldMatrix }

class ShipSkin {
  final ShipSkinId id;
  final String nameFr;
  final String nameEn;
  final String descFr;
  final String descEn;
  final Color primary;
  final Color secondary;
  final Color accent;
  final Color bgTop;
  final Color bgBottom;
  final int unlockScore;

  const ShipSkin({
    required this.id,
    required this.nameFr,
    required this.nameEn,
    required this.descFr,
    required this.descEn,
    required this.primary,
    required this.secondary,
    required this.accent,
    required this.bgTop,
    required this.bgBottom,
    required this.unlockScore,
  });

  String name(AppLanguage lang) => lang == AppLanguage.fr ? nameFr : nameEn;
  String desc(AppLanguage lang) => lang == AppLanguage.fr ? descFr : descEn;

  static const List<ShipSkin> all = [
    ShipSkin(
      id: ShipSkinId.cyberCyan,
      nameFr: 'Cyber Cyan',
      nameEn: 'Cyber Cyan',
      descFr: 'Chasseur orbital standard haute précision.',
      descEn: 'Standard high-precision orbital fighter.',
      primary: Color(0xFF00F5FF),
      secondary: Color(0xFF7B2CBF),
      accent: Color(0xFFFF2E93),
      bgTop: Color(0xFF060918),
      bgBottom: Color(0xFF0D1330),
      unlockScore: 0,
    ),
    ShipSkin(
      id: ShipSkinId.crimsonAkatsuki,
      nameFr: 'Aube Écarlate',
      nameEn: 'Crimson Dawn',
      descFr: 'Ailes obsidienne & plasma carmin surchargé.',
      descEn: 'Obsidian wings & overcharged crimson plasma.',
      primary: Color(0xFFFF2A54),
      secondary: Color(0xFFFF7A00),
      accent: Color(0xFFFFD166),
      bgTop: Color(0xFF14050B),
      bgBottom: Color(0xFF230A14),
      unlockScore: 1500,
    ),
    ShipSkin(
      id: ShipSkinId.emeraldMatrix,
      nameFr: 'Matrice Émeraude',
      nameEn: 'Emerald Matrix',
      descFr: 'Architecture quantique inspirée du terminal Linux.',
      descEn: 'Quantum hull inspired by Linux neural terminals.',
      primary: Color(0xFF00FF88),
      secondary: Color(0xFF00C2FF),
      accent: Color(0xFFB8FF00),
      bgTop: Color(0xFF04120C),
      bgBottom: Color(0xFF082218),
      unlockScore: 4000,
    ),
    ShipSkin(
      id: ShipSkinId.solarGold,
      nameFr: 'Souverain Solaire',
      nameEn: 'Solar Sovereign',
      descFr: 'Prototype légendaire forgé au cœur d’une supernova.',
      descEn: 'Legendary prototype forged inside a supernova.',
      primary: Color(0xFFFFD60A),
      secondary: Color(0xFFFF6B00),
      accent: Color(0xFF00F5FF),
      bgTop: Color(0xFF140F04),
      bgBottom: Color(0xFF241B08),
      unlockScore: 8000,
    ),
  ];

  static ShipSkin byId(ShipSkinId id) {
    return all.firstWhere((s) => s.id == id, orElse: () => all.first);
  }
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
      descFr: 'Ajoute un drone autonome qui tire en orbite.',
      descEn: 'Deploys an autonomous orbiting turret drone.',
      color: Color(0xFF00FF88),
      iconGlyph: '🛰️',
    ),
    UpgradeOption(
      type: UpgradeType.chainLightning,
      titleFr: 'Arc Électrique',
      titleEn: 'Chain Lightning',
      descFr: 'Tes tirs ricochent vers les ennemis proches.',
      descEn: 'Shots arc lightning to nearby enemies.',
      color: Color(0xFFB5179E),
      iconGlyph: '🌩️',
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
  bossSentinel,
  bossHydra,
  bossOmega,
}

enum PickupType { orb, heal, overdrive, slowMo, shield }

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
  double magnetRadius;
  double scoreMultiplierBonus;
  double novaCharge; // 0.0 to 1.0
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
        maxDashCooldown = 2.6,
        fireCooldown = 0,
        baseFireInterval = 0.22,
        bulletDamage = 22,
        bulletStreams = 1,
        droneCount = 0,
        chainLightningLevel = 0,
        magnetRadius = 115,
        scoreMultiplierBonus = 1.0,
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
      type == EnemyType.bossOmega;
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

  ProjectileEntity({
    required this.pos,
    required this.vel,
    required this.radius,
    required this.damage,
    required this.fromPlayer,
    required this.color,
    this.life = 3.0,
    this.piercing = false,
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

  const AchievementDef({
    required this.id,
    required this.titleFr,
    required this.titleEn,
    required this.descFr,
    required this.descEn,
    required this.emoji,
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
    ),
    AchievementDef(
      id: 'combo_master',
      titleFr: 'Maître du Combo',
      titleEn: 'Combo Master',
      descFr: 'Atteins un multiplicateur x8 en une partie.',
      descEn: 'Reach an x8 combo multiplier in a run.',
      emoji: '⚡',
    ),
    AchievementDef(
      id: 'wave_5',
      titleFr: 'Tueur de Sentinelle',
      titleEn: 'Sentinel Slayer',
      descFr: 'Vaincs le premier Boss (Vague 5).',
      descEn: 'Defeat the first Boss (Wave 5).',
      emoji: '👑',
    ),
    AchievementDef(
      id: 'score_3000',
      titleFr: 'Pilote d’Élite',
      titleEn: 'Ace Pilot',
      descFr: 'Atteins un score de 3 000 points.',
      descEn: 'Reach a score of 3,000 points.',
      emoji: '🚀',
    ),
    AchievementDef(
      id: 'score_10000',
      titleFr: 'Légende Orbitale',
      titleEn: 'Orbital Legend',
      descFr: 'Atteins un score de 10 000 points.',
      descEn: 'Reach a score of 10,000 points.',
      emoji: '🌟',
    ),
    AchievementDef(
      id: 'nova_blast',
      titleFr: 'Onde EMP',
      titleEn: 'EMP Unleashed',
      descFr: 'Déclenche une EMP Nova en combat.',
      descEn: 'Trigger an EMP Nova in combat.',
      emoji: '💥',
    ),
    AchievementDef(
      id: 'daily_runner',
      titleFr: 'Challenger du Jour',
      titleEn: 'Daily Challenger',
      descFr: 'Termine une tentative en Défi Quotidien.',
      descEn: 'Complete a Daily Challenge run.',
      emoji: '📅',
    ),
    AchievementDef(
      id: 'boss_rush_clear',
      titleFr: 'Chasseur de Titans',
      titleEn: 'Titan Hunter',
      descFr: 'Élimine un Boss en mode Boss Rush.',
      descEn: 'Defeat a Boss in Boss Rush mode.',
      emoji: '🛡️',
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
  final ShipSkinId selectedSkin;
  final AppLanguage language;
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
    this.selectedSkin = ShipSkinId.cyberCyan,
    this.language = AppLanguage.fr,
    this.hapticsEnabled = true,
    this.reducedMotion = false,
    this.unlockedAchievements = const {},
  });

  int get highestScore => max(
        bestScoreEndless,
        max(bestScoreDaily, bestScoreBossRush),
      );

  bool isSkinUnlocked(ShipSkin skin) => highestScore >= skin.unlockScore;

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
    ShipSkinId? selectedSkin,
    AppLanguage? language,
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
      selectedSkin: selectedSkin ?? this.selectedSkin,
      language: language ?? this.language,
      hapticsEnabled: hapticsEnabled ?? this.hapticsEnabled,
      reducedMotion: reducedMotion ?? this.reducedMotion,
      unlockedAchievements: unlockedAchievements ?? this.unlockedAchievements,
    );
  }
}

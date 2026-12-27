import 'dart:math';
import 'dart:ui';
import '../models/game_models.dart';

enum HapticCue { light, medium, heavy, victory }

enum EngineStatus { playing, choosingUpgrade, paused, gameOver }

class RunSummary {
  final int score;
  final int wave;
  final int kills;
  final int maxCombo;
  final int bossesDefeated;
  final bool usedNova;
  final GameMode mode;

  const RunSummary({
    required this.score,
    required this.wave,
    required this.kills,
    required this.maxCombo,
    required this.bossesDefeated,
    required this.usedNova,
    required this.mode,
  });
}

class GameEngine {
  final GameMode mode;
  final ShipSkin skin;
  final bool reducedMotion;
  final void Function(HapticCue cue)? onHaptic;

  late Random _rng;
  Size arenaSize;
  late PlayerEntity player;

  final List<EnemyEntity> enemies = [];
  final List<ProjectileEntity> projectiles = [];
  final List<PickupEntity> pickups = [];
  final List<ParticleEntity> particles = [];
  final List<ShockwaveEntity> shockwaves = [];
  final List<LightningArc> lightningArcs = [];
  final List<FloatingTextEntity> floatingTexts = [];
  final List<StarDot> stars = [];

  EngineStatus status = EngineStatus.playing;
  int score = 0;
  int wave = 1;
  int kills = 0;
  int bossesDefeated = 0;
  int combo = 1;
  int maxCombo = 1;
  double comboTimer = 0;
  double elapsedTime = 0;
  double screenShake = 0;
  double hitStop = 0;
  double bannerTimer = 0;
  String bannerText = '';
  Color bannerColor = const Color(0xFF00F5FF);

  bool usedNova = false;
  int _nextEnemyId = 1;
  int _enemiesRemainingToSpawn = 0;
  double _spawnTimer = 0;
  double _droneOrbitAngle = 0;
  double _droneFireTimer = 0;
  List<UpgradeOption> pendingUpgrades = [];
  final Map<UpgradeType, int> upgradeLevels = {};

  // Keyboard movement vector (for Web/Desktop controls)
  double keyMoveX = 0;
  double keyMoveY = 0;

  GameEngine({
    required this.mode,
    required this.skin,
    required this.arenaSize,
    this.reducedMotion = false,
    this.onHaptic,
    int? customSeed,
  }) {
    final seed = customSeed ??
        (mode == GameMode.daily ? dailySeedForDate(DateTime.now()) : null);
    _rng = seed != null ? Random(seed) : Random();
    _initStars();
    reset();
  }

  static int dailySeedForDate(DateTime date) {
    return date.year * 10000 + date.month * 100 + date.day;
  }

  void _initStars() {
    stars.clear();
    final starRng = Random(42);
    for (int i = 0; i < 65; i++) {
      stars.add(
        StarDot(
          x: starRng.nextDouble(),
          y: starRng.nextDouble(),
          speed: 0.03 + starRng.nextDouble() * 0.14,
          size: 0.8 + starRng.nextDouble() * 2.1,
          brightness: 0.25 + starRng.nextDouble() * 0.75,
        ),
      );
    }
  }

  void resize(Size newSize) {
    if (newSize.width <= 0 || newSize.height <= 0) return;
    final oldSize = arenaSize;
    arenaSize = newSize;
    if (oldSize.width > 0 && oldSize.height > 0) {
      player.pos.x =
          (player.pos.x / oldSize.width * newSize.width).clamp(24.0, newSize.width - 24.0);
      player.pos.y =
          (player.pos.y / oldSize.height * newSize.height).clamp(80.0, newSize.height - 40.0);
    }
  }

  void reset() {
    if (mode == GameMode.daily) {
      _rng = Random(dailySeedForDate(DateTime.now()));
    }
    enemies.clear();
    projectiles.clear();
    pickups.clear();
    particles.clear();
    shockwaves.clear();
    lightningArcs.clear();
    floatingTexts.clear();
    upgradeLevels.clear();
    pendingUpgrades = [];

    player = PlayerEntity(
      pos: Vec2(arenaSize.width * 0.5, arenaSize.height * 0.72),
    );
    if (mode == GameMode.bossRush) {
      player.bulletStreams = 2;
      player.maxShield = 2;
      player.shield = 2;
      player.novaCharge = 0.6;
    }

    status = EngineStatus.playing;
    score = 0;
    wave = 1;
    kills = 0;
    bossesDefeated = 0;
    combo = 1;
    maxCombo = 1;
    comboTimer = 0;
    elapsedTime = 0;
    screenShake = 0;
    hitStop = 0;
    usedNova = false;
    _nextEnemyId = 1;

    _startWave(1);
  }

  EnemyEntity? get activeBoss {
    for (final e in enemies) {
      if (e.isBoss) return e;
    }
    return null;
  }

  RunSummary buildSummary() {
    return RunSummary(
      score: score,
      wave: wave,
      kills: kills,
      maxCombo: maxCombo,
      bossesDefeated: bossesDefeated,
      usedNova: usedNova,
      mode: mode,
    );
  }

  void moveByDelta(Offset delta) {
    if (status != EngineStatus.playing) return;
    player.pos.x = (player.pos.x + delta.dx).clamp(22.0, arenaSize.width - 22.0);
    player.pos.y = (player.pos.y + delta.dy).clamp(72.0, arenaSize.height - 34.0);
    if (delta.distanceSquared > 0.5) {
      player.vel = Vec2(delta.dx * 16, delta.dy * 16);
    }
  }

  bool triggerDash() {
    if (status != EngineStatus.playing || !player.canDash) return false;

    Vec2 dir;
    if (keyMoveX.abs() > 0.1 || keyMoveY.abs() > 0.1) {
      dir = Vec2(keyMoveX, keyMoveY).normalized();
    } else if (player.vel.length > 20) {
      dir = player.vel.normalized();
    } else {
      dir = Vec2(cos(player.angle), sin(player.angle)).normalized();
    }

    player.dashTimer = 0.22;
    player.dashCooldown = player.maxDashCooldown;
    player.vel = Vec2(dir.x * 840, dir.y * 840);
    final dashLevel = upgradeLevels[UpgradeType.hyperDash] ?? 0;
    final shockRadius = 115.0 + dashLevel * 28.0;

    shockwaves.add(
      ShockwaveEntity(
        pos: player.pos.copy(),
        maxRadius: shockRadius,
        color: skin.accent,
        life: 0.32,
      ),
    );
    _spawnBurst(player.pos, skin.accent, 18, speed: 240);
    _addShake(6.5);
    onHaptic?.call(HapticCue.medium);

    // Slice damage to nearby enemies on dash start
    for (final enemy in List<EnemyEntity>.from(enemies)) {
      if (enemy.pos.distanceTo(player.pos) <= shockRadius + enemy.radius) {
        _damageEnemy(enemy, player.bulletDamage * (1.8 + dashLevel * 0.45),
            isDashHit: true);
      }
    }
    return true;
  }

  bool triggerNova() {
    if (status != EngineStatus.playing || !player.canNova) return false;

    usedNova = true;
    player.novaCharge = 0.0;
    player.invulnTimer = max(player.invulnTimer, 0.9);
    final novaLevel = upgradeLevels[UpgradeType.novaOverdrive] ?? 0;
    final blastRadius = max(arenaSize.width, arenaSize.height) * (0.75 + novaLevel * 0.15);

    shockwaves.add(
      ShockwaveEntity(
        pos: player.pos.copy(),
        maxRadius: blastRadius,
        color: skin.primary,
        life: 0.65,
      ),
    );
    shockwaves.add(
      ShockwaveEntity(
        pos: player.pos.copy(),
        maxRadius: blastRadius * 0.72,
        color: skin.accent,
        life: 0.5,
      ),
    );
    _spawnBurst(player.pos, skin.primary, 42, speed: 380);
    _addShake(15.0);
    hitStop = 0.05;
    onHaptic?.call(HapticCue.heavy);

    // Clear all enemy projectiles!
    for (final p in projectiles.where((p) => !p.fromPlayer)) {
      _spawnBurst(p.pos, skin.primary, 3, speed: 90);
    }
    projectiles.removeWhere((p) => !p.fromPlayer);

    // Massive AoE damage to all enemies
    final novaDmg = 95.0 + wave * 18.0 + novaLevel * 55.0;
    for (final enemy in List<EnemyEntity>.from(enemies)) {
      if (enemy.pos.distanceTo(player.pos) <= blastRadius) {
        _damageEnemy(enemy, novaDmg);
      }
    }

    floatingTexts.add(
      FloatingTextEntity(
        pos: Vec2(player.pos.x, player.pos.y - 36),
        text: 'EMP NOVA!',
        color: skin.primary,
        fontSize: 20,
        life: 1.0,
      ),
    );
    return true;
  }

  void applyUpgrade(UpgradeType type) {
    if (status != EngineStatus.choosingUpgrade) return;
    upgradeLevels[type] = (upgradeLevels[type] ?? 0) + 1;

    switch (type) {
      case UpgradeType.twinPlasma:
        player.bulletStreams = min(5, player.bulletStreams + 1);
        break;
      case UpgradeType.overclock:
        player.baseFireInterval = max(0.08, player.baseFireInterval * 0.80);
        player.bulletDamage *= 1.15;
        break;
      case UpgradeType.phaseShield:
        player.maxShield = min(5, player.maxShield + 1);
        player.shield = player.maxShield;
        player.hp = min(player.maxHp, player.hp + 1);
        break;
      case UpgradeType.hyperDash:
        player.maxDashCooldown = max(0.85, player.maxDashCooldown * 0.75);
        player.dashCooldown = 0;
        break;
      case UpgradeType.orbitalDrone:
        player.droneCount = min(4, player.droneCount + 1);
        break;
      case UpgradeType.chainLightning:
        player.chainLightningLevel += 1;
        break;
      case UpgradeType.magnetCore:
        player.magnetRadius += 75;
        player.scoreMultiplierBonus += 0.20;
        break;
      case UpgradeType.novaOverdrive:
        player.novaChargeRate += 0.35;
        player.novaCharge = min(1.0, player.novaCharge + 0.35);
        break;
    }

    pendingUpgrades = [];
    status = EngineStatus.playing;
    onHaptic?.call(HapticCue.medium);
    _startWave(wave + 1);
  }

  void _startWave(int waveNum) {
    wave = waveNum;
    final isBossWave = mode == GameMode.bossRush || (waveNum % 5 == 0);
    if (isBossWave) {
      _enemiesRemainingToSpawn = mode == GameMode.bossRush ? 2 : 3 + waveNum ~/ 2;
      _spawnBoss(waveNum);
      bannerText = 'TITAN WAVE $waveNum';
      bannerColor = const Color(0xFFFF2A54);
      bannerTimer = 2.2;
      _addShake(10);
      onHaptic?.call(HapticCue.heavy);
    } else {
      _enemiesRemainingToSpawn = 7 + waveNum * 3;
      bannerText = 'WAVE $waveNum';
      bannerColor = skin.primary;
      bannerTimer = 1.6;
    }
    _spawnTimer = 0.45;
  }

  void _spawnBoss(int waveNum) {
    final bossIndex = ((mode == GameMode.bossRush ? waveNum : waveNum ~/ 5) - 1) % 3;
    final bossType = bossIndex == 0
        ? EnemyType.bossSentinel
        : bossIndex == 1
            ? EnemyType.bossHydra
            : EnemyType.bossOmega;

    final baseHp = mode == GameMode.bossRush
        ? 520.0 + waveNum * 240.0
        : 460.0 + waveNum * 135.0;

    final bossColor = bossType == EnemyType.bossSentinel
        ? const Color(0xFFFF2A54)
        : bossType == EnemyType.bossHydra
            ? const Color(0xFFFF9F1C)
            : const Color(0xFFB5179E);

    enemies.add(
      EnemyEntity(
        id: _nextEnemyId++,
        type: bossType,
        pos: Vec2(arenaSize.width * 0.5, -55),
        radius: 40,
        hp: baseHp,
        speed: 68 + waveNum * 4.0,
        scoreValue: 850 + waveNum * 180,
        color: bossColor,
        fireTimer: 1.3,
      ),
    );
  }

  void _spawnRegularEnemy() {
    // Spawn around top & side edges safely away from player
    final edge = _rng.nextInt(4);
    late Vec2 pos;
    if (edge == 0) {
      pos = Vec2(28 + _rng.nextDouble() * (arenaSize.width - 56), -24);
    } else if (edge == 1) {
      pos = Vec2(-24, 60 + _rng.nextDouble() * (arenaSize.height * 0.55));
    } else if (edge == 2) {
      pos = Vec2(
        arenaSize.width + 24,
        60 + _rng.nextDouble() * (arenaSize.height * 0.55),
      );
    } else {
      pos = Vec2(
        28 + _rng.nextDouble() * (arenaSize.width - 56),
        arenaSize.height + 24,
      );
    }

    final roll = _rng.nextDouble();
    EnemyType type;
    if (wave >= 4 && roll < 0.14) {
      type = EnemyType.juggernaut;
    } else if (wave >= 3 && roll < 0.32) {
      type = EnemyType.orbiter;
    } else if (wave >= 2 && roll < 0.52) {
      type = EnemyType.splitter;
    } else if (roll < 0.72) {
      type = EnemyType.sniper;
    } else {
      type = EnemyType.drifter;
    }

    final hpScale = 1.0 + (wave - 1) * 0.22;
    final spdScale = 1.0 + min(0.8, (wave - 1) * 0.05);

    switch (type) {
      case EnemyType.drifter:
        enemies.add(EnemyEntity(
          id: _nextEnemyId++,
          type: type,
          pos: pos,
          radius: 15,
          hp: 34 * hpScale,
          speed: 112 * spdScale,
          scoreValue: 50,
          color: const Color(0xFF00E5FF),
        ));
        break;
      case EnemyType.sniper:
        enemies.add(EnemyEntity(
          id: _nextEnemyId++,
          type: type,
          pos: pos,
          radius: 16,
          hp: 42 * hpScale,
          speed: 82 * spdScale,
          scoreValue: 75,
          color: const Color(0xFFFFB703),
          fireTimer: 1.7,
        ));
        break;
      case EnemyType.splitter:
        enemies.add(EnemyEntity(
          id: _nextEnemyId++,
          type: type,
          pos: pos,
          radius: 19,
          hp: 62 * hpScale,
          speed: 88 * spdScale,
          scoreValue: 90,
          color: const Color(0xFFFF2E93),
        ));
        break;
      case EnemyType.orbiter:
        enemies.add(EnemyEntity(
          id: _nextEnemyId++,
          type: type,
          pos: pos,
          radius: 15,
          hp: 48 * hpScale,
          speed: 132 * spdScale,
          scoreValue: 85,
          color: const Color(0xFF00FF88),
          fireTimer: 1.5,
        ));
        break;
      case EnemyType.juggernaut:
        enemies.add(EnemyEntity(
          id: _nextEnemyId++,
          type: type,
          pos: pos,
          radius: 25,
          hp: 155 * hpScale,
          speed: 58 * spdScale,
          scoreValue: 180,
          color: const Color(0xFF9D4EDD),
          fireTimer: 1.9,
        ));
        break;
      default:
        break;
    }
  }

  void update(double rawDt) {
    final dt = rawDt.clamp(0.0, 0.05);
    _updateStars(dt);

    if (status != EngineStatus.playing) return;

    if (hitStop > 0) {
      hitStop = max(0, hitStop - dt);
      return;
    }

    elapsedTime += dt;
    if (bannerTimer > 0) bannerTimer = max(0, bannerTimer - dt);
    if (screenShake > 0) screenShake = max(0, screenShake - dt * 28);

    // Slow-mo affects enemy motion & enemy bullets
    final worldDt = player.slowMoTimer > 0 ? dt * 0.45 : dt;

    _updatePlayer(dt);
    _updateSpawning(worldDt);
    _updateEnemies(worldDt);
    _updateProjectiles(dt, worldDt);
    _updatePickups(dt);
    _updateEffects(dt);
    _checkWaveCompletion();
  }

  void _updateStars(double dt) {
    final boost = player.isDashing ? 3.5 : 1.0;
    for (final s in stars) {
      s.y += s.speed * dt * boost;
      if (s.y > 1.05) {
        s.y = -0.05;
        s.x = (s.x + 0.37) % 1.0;
      }
    }
  }

  void _updatePlayer(double dt) {
    // Keyboard movement support (Web/Desktop)
    if (keyMoveX.abs() > 0.01 || keyMoveY.abs() > 0.01) {
      final dir = Vec2(keyMoveX, keyMoveY).normalized();
      const speed = 340.0;
      player.pos.x =
          (player.pos.x + dir.x * speed * dt).clamp(22.0, arenaSize.width - 22.0);
      player.pos.y =
          (player.pos.y + dir.y * speed * dt).clamp(72.0, arenaSize.height - 34.0);
      player.vel = Vec2(dir.x * speed, dir.y * speed);
    }

    if (player.invulnTimer > 0) {
      player.invulnTimer = max(0, player.invulnTimer - dt);
    }
    if (player.overdriveTimer > 0) {
      player.overdriveTimer = max(0, player.overdriveTimer - dt);
    }
    if (player.slowMoTimer > 0) {
      player.slowMoTimer = max(0, player.slowMoTimer - dt);
    }
    if (player.dashCooldown > 0) {
      player.dashCooldown = max(0, player.dashCooldown - dt);
    }

    // Shield passive regen
    if (player.shield < player.maxShield) {
      player.shieldRegenTimer += dt;
      if (player.shieldRegenTimer >= 12.0) {
        player.shieldRegenTimer = 0;
        player.shield += 1;
        shockwaves.add(ShockwaveEntity(
          pos: player.pos.copy(),
          maxRadius: 48,
          color: const Color(0xFF4CC9F0),
          life: 0.25,
        ));
      }
    }

    // Combo decay
    if (combo > 1) {
      comboTimer -= dt;
      if (comboTimer <= 0) {
        combo = 1;
      }
    }

    // Dash motion & slicing
    if (player.dashTimer > 0) {
      player.dashTimer = max(0, player.dashTimer - dt);
      player.pos.x =
          (player.pos.x + player.vel.x * dt).clamp(22.0, arenaSize.width - 22.0);
      player.pos.y =
          (player.pos.y + player.vel.y * dt).clamp(72.0, arenaSize.height - 34.0);
      player.trail.add(player.pos.copy());
      if (player.trail.length > 10) player.trail.removeAt(0);

      for (final enemy in List<EnemyEntity>.from(enemies)) {
        if (enemy.pos.distanceTo(player.pos) < player.radius + enemy.radius + 14) {
          _damageEnemy(enemy, player.bulletDamage * 1.15, isDashHit: true);
        }
      }
    } else {
      player.vel.x *= 0.86;
      player.vel.y *= 0.86;
      player.trail.add(player.pos.copy());
      if (player.trail.length > 6) player.trail.removeAt(0);
    }

    // Auto-aim nearest enemy
    EnemyEntity? target = _findNearestEnemy(player.pos);
    if (target != null) {
      player.angle = atan2(target.pos.y - player.pos.y, target.pos.x - player.pos.x);
    } else {
      player.angle = -pi / 2;
    }

    // Auto-fire plasma bolts
    player.fireCooldown -= dt;
    if (target != null && player.fireCooldown <= 0) {
      final fireInterval = player.overdriveTimer > 0
          ? player.baseFireInterval * 0.55
          : player.baseFireInterval;
      player.fireCooldown = fireInterval;
      _firePlayerVolley(player.angle);
    }

    // Orbital drones
    if (player.droneCount > 0) {
      _droneOrbitAngle += dt * 2.8;
      _droneFireTimer -= dt;
      if (_droneFireTimer <= 0 && enemies.isNotEmpty) {
        _droneFireTimer = 0.42;
        for (int i = 0; i < player.droneCount; i++) {
          final theta = _droneOrbitAngle + (2 * pi * i / player.droneCount);
          final dronePos = Vec2(
            player.pos.x + cos(theta) * 44,
            player.pos.y + sin(theta) * 44,
          );
          final droneTarget = _findNearestEnemy(dronePos);
          if (droneTarget != null) {
            final dir = Vec2(
              droneTarget.pos.x - dronePos.x,
              droneTarget.pos.y - dronePos.y,
            ).normalized();
            projectiles.add(ProjectileEntity(
              pos: dronePos,
              vel: Vec2(dir.x * 560, dir.y * 560),
              radius: 4.5,
              damage: player.bulletDamage * 0.65,
              fromPlayer: true,
              color: const Color(0xFF00FF88),
            ));
          }
        }
      }
    }
  }

  void _firePlayerVolley(double aimAngle) {
    final streams = player.bulletStreams;
    const spreadStep = 0.12;
    final startAngle = aimAngle - spreadStep * (streams - 1) / 2;
    final bulletColor =
        player.overdriveTimer > 0 ? const Color(0xFFFFD60A) : skin.primary;

    for (int i = 0; i < streams; i++) {
      final a = startAngle + i * spreadStep;
      final dir = Vec2(cos(a), sin(a));
      projectiles.add(
        ProjectileEntity(
          pos: Vec2(
            player.pos.x + dir.x * (player.radius + 6),
            player.pos.y + dir.y * (player.radius + 6),
          ),
          vel: Vec2(dir.x * 650, dir.y * 650),
          radius: 5.2,
          damage: player.bulletDamage,
          fromPlayer: true,
          color: bulletColor,
        ),
      );
    }
  }

  void _updateSpawning(double dt) {
    if (_enemiesRemainingToSpawn <= 0) return;
    _spawnTimer -= dt;
    final maxConcurrent = min(18, 7 + wave * 2);
    if (_spawnTimer <= 0 && enemies.length < maxConcurrent) {
      _spawnRegularEnemy();
      _enemiesRemainingToSpawn--;
      _spawnTimer = max(0.32, 1.15 - wave * 0.055);
    }
  }

  void _updateEnemies(double dt) {
    for (final enemy in List<EnemyEntity>.from(enemies)) {
      enemy.stateTimer += dt;
      if (enemy.hitFlash > 0) enemy.hitFlash = max(0, enemy.hitFlash - dt * 5);

      final toPlayer = Vec2(
        player.pos.x - enemy.pos.x,
        player.pos.y - enemy.pos.y,
      );
      final dist = toPlayer.length;
      final dir = toPlayer.normalized();
      enemy.angle = atan2(dir.y, dir.x);

      switch (enemy.type) {
        case EnemyType.drifter:
        case EnemyType.splitter:
        case EnemyType.miniSwarmer:
          enemy.pos.x += dir.x * enemy.speed * dt;
          enemy.pos.y += dir.y * enemy.speed * dt;
          break;

        case EnemyType.sniper:
          if (dist > 220) {
            enemy.pos.x += dir.x * enemy.speed * dt;
            enemy.pos.y += dir.y * enemy.speed * dt;
          } else if (dist < 140) {
            enemy.pos.x -= dir.x * enemy.speed * 0.6 * dt;
            enemy.pos.y -= dir.y * enemy.speed * 0.6 * dt;
          }
          enemy.fireTimer -= dt;
          if (enemy.fireTimer <= 0.55) {
            enemy.aimTarget = player.pos.copy();
          }
          if (enemy.fireTimer <= 0) {
            enemy.fireTimer = max(1.4, 2.3 - wave * 0.06);
            enemy.aimTarget = null;
            projectiles.add(ProjectileEntity(
              pos: enemy.pos.copy(),
              vel: Vec2(dir.x * 340, dir.y * 340),
              radius: 5.5,
              damage: 1,
              fromPlayer: false,
              color: const Color(0xFFFFB703),
            ));
          }
          break;

        case EnemyType.orbiter:
          final tangent = Vec2(-dir.y, dir.x);
          final radialWeight = dist > 160 ? 0.65 : (dist < 110 ? -0.5 : 0.0);
          final moveDir = Vec2(
            tangent.x + dir.x * radialWeight,
            tangent.y + dir.y * radialWeight,
          ).normalized();
          enemy.pos.x += moveDir.x * enemy.speed * dt;
          enemy.pos.y += moveDir.y * enemy.speed * dt;
          enemy.fireTimer -= dt;
          if (enemy.fireTimer <= 0) {
            enemy.fireTimer = 1.65;
            projectiles.add(ProjectileEntity(
              pos: enemy.pos.copy(),
              vel: Vec2(dir.x * 260, dir.y * 260),
              radius: 5,
              damage: 1,
              fromPlayer: false,
              color: const Color(0xFF00FF88),
            ));
          }
          break;

        case EnemyType.juggernaut:
          enemy.pos.x += dir.x * enemy.speed * dt;
          enemy.pos.y += dir.y * enemy.speed * dt;
          enemy.fireTimer -= dt;
          if (enemy.fireTimer <= 0) {
            enemy.fireTimer = 2.1;
            for (int k = 0; k < 6; k++) {
              final a = enemy.stateTimer + (2 * pi * k / 6);
              projectiles.add(ProjectileEntity(
                pos: enemy.pos.copy(),
                vel: Vec2(cos(a) * 210, sin(a) * 210),
                radius: 6,
                damage: 1,
                fromPlayer: false,
                color: const Color(0xFF9D4EDD),
              ));
            }
          }
          break;

        case EnemyType.bossSentinel:
        case EnemyType.bossHydra:
        case EnemyType.bossOmega:
          _updateBossBehavior(enemy, dt, dir);
          break;
      }

      // Clamp bosses gently inside arena
      if (enemy.isBoss) {
        enemy.pos.x = enemy.pos.x.clamp(52.0, arenaSize.width - 52.0);
        if (enemy.pos.y > 140) {
          enemy.pos.y = enemy.pos.y.clamp(110.0, arenaSize.height * 0.42);
        }
      }

      // Check collision with player
      if (enemy.pos.distanceTo(player.pos) < enemy.radius + player.radius - 4) {
        if (!player.isInvulnerable) {
          _damagePlayer();
          if (!enemy.isBoss) {
            _damageEnemy(enemy, 999);
          }
        }
      }
    }
  }

  void _updateBossBehavior(EnemyEntity boss, double dt, Vec2 dirToPlayer) {
    const targetY = 148.0;
    if (boss.pos.y < targetY) {
      boss.pos.y += 95 * dt;
    } else {
      final swaySpeed = boss.hp < boss.maxHp * 0.5 ? 1.7 : 1.05;
      final desiredX = arenaSize.width * 0.5 +
          sin(boss.stateTimer * swaySpeed) * (arenaSize.width * 0.30);
      boss.pos.x += (desiredX - boss.pos.x) * min(1.0, dt * 2.5);
    }

    final enraged = boss.hp < boss.maxHp * 0.5;
    boss.fireTimer -= dt;
    if (boss.fireTimer <= 0) {
      boss.fireTimer = enraged ? 0.95 : 1.35;
      final pattern = (boss.stateTimer ~/ 3) % 3;

      if (pattern == 0) {
        // Radial neon curtain
        final count = enraged ? 14 : 10;
        for (int i = 0; i < count; i++) {
          final a = boss.stateTimer * 0.9 + (2 * pi * i / count);
          projectiles.add(ProjectileEntity(
            pos: boss.pos.copy(),
            vel: Vec2(cos(a) * 230, sin(a) * 230),
            radius: 6.2,
            damage: 1,
            fromPlayer: false,
            color: boss.color,
          ));
        }
      } else if (pattern == 1) {
        // Aimed fan volley
        final baseAngle = atan2(dirToPlayer.y, dirToPlayer.x);
        final shots = enraged ? 7 : 5;
        for (int i = 0; i < shots; i++) {
          final offset = (i - (shots - 1) / 2) * 0.18;
          final a = baseAngle + offset;
          projectiles.add(ProjectileEntity(
            pos: boss.pos.copy(),
            vel: Vec2(cos(a) * 290, sin(a) * 290),
            radius: 6.0,
            damage: 1,
            fromPlayer: false,
            color: const Color(0xFFFFD60A),
          ));
        }
      } else {
        // Dual spiral burst
        for (int i = 0; i < 8; i++) {
          final a = boss.stateTimer * 2.2 + (2 * pi * i / 8);
          projectiles.add(ProjectileEntity(
            pos: boss.pos.copy(),
            vel: Vec2(cos(a) * 255, sin(a) * 255),
            radius: 5.5,
            damage: 1,
            fromPlayer: false,
            color: const Color(0xFFFF2E93),
          ));
        }
      }
    }
  }

  void _updateProjectiles(double dt, double worldDt) {
    for (int i = projectiles.length - 1; i >= 0; i--) {
      final p = projectiles[i];
      final stepDt = p.fromPlayer ? dt : worldDt;
      p.pos.x += p.vel.x * stepDt;
      p.pos.y += p.vel.y * stepDt;
      p.life -= stepDt;

      final outOfBounds = p.pos.x < -40 ||
          p.pos.x > arenaSize.width + 40 ||
          p.pos.y < -40 ||
          p.pos.y > arenaSize.height + 40;
      if (p.life <= 0 || outOfBounds) {
        projectiles.removeAt(i);
        continue;
      }

      if (p.fromPlayer) {
        bool hit = false;
        for (final enemy in List<EnemyEntity>.from(enemies)) {
          if (p.pos.distanceTo(enemy.pos) < p.radius + enemy.radius) {
            _damageEnemy(enemy, p.damage);
            if (player.chainLightningLevel > 0) {
              _triggerChainLightning(enemy, p.damage * 0.55);
            }
            hit = true;
            break;
          }
        }
        if (hit && !p.piercing) {
          projectiles.removeAt(i);
        }
      } else {
        if (p.pos.distanceTo(player.pos) < p.radius + player.radius - 3) {
          projectiles.removeAt(i);
          if (!player.isInvulnerable) {
            _damagePlayer();
          }
        }
      }
    }
  }

  void _triggerChainLightning(EnemyEntity source, double arcDamage) {
    final maxJumps = min(3, player.chainLightningLevel);
    int jumped = 0;
    for (final other in List<EnemyEntity>.from(enemies)) {
      if (other.id == source.id) continue;
      if (other.pos.distanceTo(source.pos) <= 135) {
        lightningArcs.add(LightningArc(
          from: source.pos.copy(),
          to: other.pos.copy(),
          color: const Color(0xFF00F5FF),
        ));
        _damageEnemy(other, arcDamage, allowChain: false);
        jumped++;
        if (jumped >= maxJumps) break;
      }
    }
  }

  void _damageEnemy(
    EnemyEntity enemy,
    double amount, {
    bool isDashHit = false,
    bool allowChain = true,
  }) {
    if (!enemies.contains(enemy)) return;
    enemy.hp -= amount;
    enemy.hitFlash = 1.0;

    if (enemy.hp <= 0) {
      enemies.remove(enemy);
      kills++;
      combo = min(12, combo + (isDashHit ? 2 : 1));
      if (combo > maxCombo) maxCombo = combo;
      comboTimer = 3.2;

      final gained =
          (enemy.scoreValue * combo * player.scoreMultiplierBonus * (isDashHit ? 1.5 : 1.0))
              .round();
      score += gained;

      _spawnBurst(enemy.pos, enemy.color, enemy.isBoss ? 48 : 14,
          speed: enemy.isBoss ? 320 : 190);
      floatingTexts.add(FloatingTextEntity(
        pos: enemy.pos.copy(),
        text: isDashHit ? '+$gained SLASH!' : '+$gained',
        color: isDashHit ? skin.accent : enemy.color,
        fontSize: enemy.isBoss ? 22 : 13,
      ));

      if (enemy.isBoss) {
        bossesDefeated++;
        hitStop = 0.08;
        _addShake(18);
        shockwaves.add(ShockwaveEntity(
          pos: enemy.pos.copy(),
          maxRadius: 260,
          color: enemy.color,
          life: 0.65,
        ));
        onHaptic?.call(HapticCue.victory);
        // Boss shower of orbs + heal
        for (int i = 0; i < 8; i++) {
          final a = 2 * pi * i / 8;
          pickups.add(PickupEntity(
            type: PickupType.orb,
            pos: enemy.pos.copy(),
            vel: Vec2(cos(a) * 110, sin(a) * 110),
            value: 35,
          ));
        }
        pickups.add(PickupEntity(
          type: PickupType.heal,
          pos: enemy.pos.copy(),
          vel: Vec2(0, 40),
        ));
      } else {
        onHaptic?.call(HapticCue.light);
        _addShake(2.4);

        // Splitter spawns 3 mini swarmers
        if (enemy.type == EnemyType.splitter) {
          for (int k = 0; k < 3; k++) {
            final a = 2 * pi * k / 3;
            enemies.add(EnemyEntity(
              id: _nextEnemyId++,
              type: EnemyType.miniSwarmer,
              pos: Vec2(enemy.pos.x + cos(a) * 14, enemy.pos.y + sin(a) * 14),
              radius: 10,
              hp: 18 + wave * 3.0,
              speed: 145,
              scoreValue: 25,
              color: const Color(0xFFFF70A6),
            ));
          }
        }

        // Drop quantum orb + occasional power-up
        pickups.add(PickupEntity(
          type: PickupType.orb,
          pos: enemy.pos.copy(),
          vel: Vec2((_rng.nextDouble() - 0.5) * 60, (_rng.nextDouble() - 0.5) * 60),
        ));

        final dropRoll = _rng.nextDouble();
        if (enemy.type == EnemyType.juggernaut || dropRoll < 0.08) {
          final pRoll = _rng.nextDouble();
          final pType = pRoll < 0.30
              ? PickupType.heal
              : pRoll < 0.58
                  ? PickupType.overdrive
                  : pRoll < 0.80
                      ? PickupType.slowMo
                      : PickupType.shield;
          pickups.add(PickupEntity(
            type: pType,
            pos: enemy.pos.copy(),
            vel: Vec2(0, 35),
          ));
        }
      }
    }
  }

  void _damagePlayer() {
    if (player.isInvulnerable) return;
    player.invulnTimer = 1.15;
    combo = 1;
    _addShake(11);
    onHaptic?.call(HapticCue.heavy);

    if (player.shield > 0) {
      player.shield -= 1;
      player.shieldRegenTimer = 0;
      shockwaves.add(ShockwaveEntity(
        pos: player.pos.copy(),
        maxRadius: 90,
        color: const Color(0xFF4CC9F0),
        life: 0.32,
      ));
      floatingTexts.add(FloatingTextEntity(
        pos: Vec2(player.pos.x, player.pos.y - 24),
        text: 'SHIELD!',
        color: const Color(0xFF4CC9F0),
        fontSize: 15,
      ));
      return;
    }

    player.hp -= 1;
    _spawnBurst(player.pos, const Color(0xFFFF2A54), 22, speed: 240);
    if (player.hp <= 0) {
      status = EngineStatus.gameOver;
      _spawnBurst(player.pos, skin.primary, 52, speed: 340);
    }
  }

  void _updatePickups(double dt) {
    for (int i = pickups.length - 1; i >= 0; i--) {
      final item = pickups[i];
      item.life -= dt;
      if (item.life <= 0) {
        pickups.removeAt(i);
        continue;
      }

      final toPlayer = Vec2(player.pos.x - item.pos.x, player.pos.y - item.pos.y);
      final dist = toPlayer.length;

      if (dist < player.magnetRadius) {
        final pull = toPlayer.normalized();
        final strength = 440.0 * (1.2 - dist / player.magnetRadius);
        item.vel.x = pull.x * strength;
        item.vel.y = pull.y * strength;
      } else {
        item.vel.x *= 0.94;
        item.vel.y *= 0.94;
      }

      item.pos.x += item.vel.x * dt;
      item.pos.y += item.vel.y * dt;

      if (dist < player.radius + 16) {
        pickups.removeAt(i);
        switch (item.type) {
          case PickupType.orb:
            score += (item.value * player.scoreMultiplierBonus).round();
            player.novaCharge =
                min(1.0, player.novaCharge + 0.065 * player.novaChargeRate);
            break;
          case PickupType.heal:
            player.hp = min(player.maxHp, player.hp + 1);
            floatingTexts.add(FloatingTextEntity(
              pos: player.pos.copy(),
              text: '+1 HP',
              color: const Color(0xFF00FF88),
            ));
            onHaptic?.call(HapticCue.medium);
            break;
          case PickupType.overdrive:
            player.overdriveTimer = 6.0;
            floatingTexts.add(FloatingTextEntity(
              pos: player.pos.copy(),
              text: 'OVERDRIVE!',
              color: const Color(0xFFFFD60A),
              fontSize: 16,
            ));
            onHaptic?.call(HapticCue.medium);
            break;
          case PickupType.slowMo:
            player.slowMoTimer = 5.5;
            floatingTexts.add(FloatingTextEntity(
              pos: player.pos.copy(),
              text: 'TIME WARP!',
              color: const Color(0xFF00F5FF),
              fontSize: 16,
            ));
            onHaptic?.call(HapticCue.medium);
            break;
          case PickupType.shield:
            player.shield = min(player.maxShield, player.shield + 1);
            floatingTexts.add(FloatingTextEntity(
              pos: player.pos.copy(),
              text: '+SHIELD',
              color: const Color(0xFF4CC9F0),
            ));
            onHaptic?.call(HapticCue.medium);
            break;
        }
      }
    }
  }

  void _updateEffects(double dt) {
    for (int i = particles.length - 1; i >= 0; i--) {
      final pt = particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        particles.removeAt(i);
      } else {
        pt.pos.x += pt.vel.x * dt;
        pt.pos.y += pt.vel.y * dt;
        pt.vel.x *= 0.94;
        pt.vel.y *= 0.94;
      }
    }

    for (int i = shockwaves.length - 1; i >= 0; i--) {
      final sw = shockwaves[i];
      sw.life -= dt;
      if (sw.life <= 0) {
        shockwaves.removeAt(i);
      } else {
        sw.radius = sw.maxRadius * sw.progress;
      }
    }

    for (int i = lightningArcs.length - 1; i >= 0; i--) {
      lightningArcs[i].life -= dt;
      if (lightningArcs[i].life <= 0) lightningArcs.removeAt(i);
    }

    for (int i = floatingTexts.length - 1; i >= 0; i--) {
      final ft = floatingTexts[i];
      ft.life -= dt;
      if (ft.life <= 0) {
        floatingTexts.removeAt(i);
      } else {
        ft.pos.y -= 34 * dt;
      }
    }
  }

  void _checkWaveCompletion() {
    if (_enemiesRemainingToSpawn == 0 && enemies.isEmpty) {
      // Offer 3 roguelite upgrades!
      final pool = List<UpgradeOption>.from(UpgradeOption.catalog);
      pool.shuffle(_rng);
      pendingUpgrades = pool.take(3).toList();
      status = EngineStatus.choosingUpgrade;
      onHaptic?.call(HapticCue.victory);
    }
  }

  EnemyEntity? _findNearestEnemy(Vec2 from) {
    EnemyEntity? best;
    double bestDist = double.infinity;
    for (final e in enemies) {
      final d = from.distanceTo(e.pos);
      if (d < bestDist) {
        bestDist = d;
        best = e;
      }
    }
    return best;
  }

  void _spawnBurst(Vec2 center, Color color, int count, {double speed = 180}) {
    for (int i = 0; i < count; i++) {
      final angle = _rng.nextDouble() * 2 * pi;
      final mag = speed * (0.3 + _rng.nextDouble() * 0.7);
      particles.add(
        ParticleEntity(
          pos: center.copy(),
          vel: Vec2(cos(angle) * mag, sin(angle) * mag),
          size: 2.0 + _rng.nextDouble() * 3.5,
          color: color,
          life: 0.25 + _rng.nextDouble() * 0.35,
        ),
      );
    }
  }

  void _addShake(double amount) {
    if (reducedMotion) return;
    screenShake = min(18.0, screenShake + amount);
  }
}

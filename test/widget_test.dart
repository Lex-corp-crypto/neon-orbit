import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:neon_orbit/game/game_engine.dart';
import 'package:neon_orbit/main.dart';
import 'package:neon_orbit/models/game_models.dart';

void main() {
  group('GameEngine v2.0 Hyperdrive simulation', () {
    test('initializes player inside arena and applies Lab + Skin perks', () {
      final titanSkin = ShipSkin.byId(ShipSkinId.cobaltTitan);
      final engine = GameEngine(
        mode: GameMode.endless,
        skin: titanSkin,
        labLevels: const {
          LabUpgradeType.hullArmor: 2,
          LabUpgradeType.plasmaCore: 2,
        },
        arenaSize: const Size(400, 800),
        customSeed: 123,
      );

      expect(engine.wave, 1);
      // Base 5 + Lab 2 + Cobalt Titan perk 1 = 8 HP
      expect(engine.player.maxHp, 8);
      expect(engine.player.hp, 8);
      expect(engine.player.bulletDamage, greaterThan(26));
    });

    test('spawns enemies and fires player projectiles over time', () {
      final engine = GameEngine(
        mode: GameMode.endless,
        skin: ShipSkin.all.first,
        arenaSize: const Size(400, 800),
        customSeed: 99,
      );

      for (int i = 0; i < 60; i++) {
        engine.update(1 / 60);
      }

      expect(engine.enemies.isNotEmpty, isTrue);
      expect(engine.projectiles.where((p) => p.fromPlayer).isNotEmpty, isTrue);
    });

    test('Hyper-Dash activates dash timer, cooldown, and shockwave', () {
      final engine = GameEngine(
        mode: GameMode.endless,
        skin: ShipSkin.all.first,
        arenaSize: const Size(400, 800),
        customSeed: 42,
      );

      expect(engine.player.canDash, isTrue);
      expect(engine.triggerDash(), isTrue);
      expect(engine.player.isDashing, isTrue);
      expect(engine.player.canDash, isFalse);
      expect(engine.shockwaves.isNotEmpty, isTrue);
    });

    test('EMP Nova clears enemy projectiles and marks usedNova', () {
      final engine = GameEngine(
        mode: GameMode.endless,
        skin: ShipSkin.all.first,
        arenaSize: const Size(400, 800),
        customSeed: 7,
      );

      engine.player.novaCharge = 1.0;
      engine.projectiles.add(ProjectileEntity(
        pos: Vec2(200, 200),
        vel: Vec2(0, 100),
        radius: 5,
        damage: 1,
        fromPlayer: false,
        color: Colors.red,
      ));

      expect(engine.triggerNova(), isTrue);
      expect(engine.usedNova, isTrue);
      expect(engine.player.novaCharge, 0.0);
      expect(engine.projectiles.where((p) => !p.fromPlayer), isEmpty);
    });

    test('Homing Missiles and Plasma Blades upgrades work cleanly', () {
      final engine = GameEngine(
        mode: GameMode.endless,
        skin: ShipSkin.all.first,
        arenaSize: const Size(400, 800),
        customSeed: 15,
      );

      engine.status = EngineStatus.choosingUpgrade;
      engine.applyUpgrade(UpgradeType.homingMissiles);
      expect(engine.player.missileLevel, 1);

      engine.status = EngineStatus.choosingUpgrade;
      engine.applyUpgrade(UpgradeType.plasmaBlades);
      expect(engine.player.bladeCount, 1);
    });

    test('Hyper Fever activates at combo >= 6 and computes Q-Credits', () {
      final engine = GameEngine(
        mode: GameMode.endless,
        skin: ShipSkin.byId(ShipSkinId.solarGold),
        arenaSize: const Size(400, 800),
        customSeed: 5,
      );

      engine.combo = 6;
      expect(engine.isFeverActive, isTrue);
      engine.score = 3500;
      engine.kills = 40;
      expect(engine.computeTotalCreditsEarned(), greaterThan(150));
    });

    test('All 8 skins exist and Omega Prism dynamically shifts colors', () {
      expect(ShipSkin.all.length, 8);
      final prism = ShipSkin.byId(ShipSkinId.omegaPrism);
      expect(prism.isChromatic, isTrue);
      expect(prism.dynamicPrimary(0.0), isNot(equals(prism.dynamicPrimary(1.5))));
    });

    test('Boss Rush spawns a Titan boss immediately and Daily seed is deterministic', () {
      final bossEngine = GameEngine(
        mode: GameMode.bossRush,
        skin: ShipSkin.all.first,
        arenaSize: const Size(400, 800),
        customSeed: 12,
      );
      expect(bossEngine.activeBoss, isNotNull);
      expect(bossEngine.activeBoss!.isBoss, isTrue);

      final d1 = DateTime(2026, 12, 27);
      final d2 = DateTime(2026, 12, 28);
      expect(
        GameEngine.dailySeedForDate(d1),
        isNot(equals(GameEngine.dailySeedForDate(d2))),
      );
    });
  });

  testWidgets('NeonOrbitApp v2.0 renders HomeScreen with Hangar, Lab and modes',
      (WidgetTester tester) async {
    await tester.pumpWidget(const NeonOrbitApp());
    await tester.pump(const Duration(milliseconds: 100));

    expect(find.text('NEON ORBIT'), findsOneWidget);
    expect(find.text('Arcade Infini'), findsOneWidget);
    expect(find.text('Hangar (8)'), findsOneWidget);
    expect(find.text('Labo'), findsOneWidget);
  });
}

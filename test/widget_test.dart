import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:neon_orbit/game/game_engine.dart';
import 'package:neon_orbit/main.dart';
import 'package:neon_orbit/models/game_models.dart';

void main() {
  group('GameEngine core simulation', () {
    test('initializes player inside arena and starts wave 1', () {
      final engine = GameEngine(
        mode: GameMode.endless,
        skin: ShipSkin.all.first,
        arenaSize: const Size(400, 800),
        customSeed: 123,
      );

      expect(engine.wave, 1);
      expect(engine.score, 0);
      expect(engine.status, EngineStatus.playing);
      expect(engine.player.hp, engine.player.maxHp);
      expect(engine.player.pos.x, closeTo(200, 1));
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
      final fired = engine.triggerDash();
      expect(fired, isTrue);
      expect(engine.player.isDashing, isTrue);
      expect(engine.player.canDash, isFalse);
      expect(engine.shockwaves.isNotEmpty, isTrue);
    });

    test('EMP Nova clears enemy projectiles and damages enemies when charged', () {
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

      final used = engine.triggerNova();
      expect(used, isTrue);
      expect(engine.usedNova, isTrue);
      expect(engine.player.novaCharge, 0.0);
      expect(engine.projectiles.where((p) => !p.fromPlayer), isEmpty);
    });

    test('Boss Rush spawns a Titan boss immediately on wave 1', () {
      final engine = GameEngine(
        mode: GameMode.bossRush,
        skin: ShipSkin.all.first,
        arenaSize: const Size(400, 800),
        customSeed: 12,
      );

      expect(engine.activeBoss, isNotNull);
      expect(engine.activeBoss!.isBoss, isTrue);
    });

    test('Daily Challenge seed is deterministic per calendar date', () {
      final d1 = DateTime(2026, 12, 27);
      final d2 = DateTime(2026, 12, 27);
      final d3 = DateTime(2026, 12, 28);
      expect(
        GameEngine.dailySeedForDate(d1),
        equals(GameEngine.dailySeedForDate(d2)),
      );
      expect(
        GameEngine.dailySeedForDate(d1),
        isNot(equals(GameEngine.dailySeedForDate(d3))),
      );
    });

    test('Applying roguelite upgrades enhances player stats', () {
      final engine = GameEngine(
        mode: GameMode.endless,
        skin: ShipSkin.all.first,
        arenaSize: const Size(400, 800),
        customSeed: 5,
      );

      engine.status = EngineStatus.choosingUpgrade;
      final beforeStreams = engine.player.bulletStreams;
      engine.applyUpgrade(UpgradeType.twinPlasma);

      expect(engine.player.bulletStreams, beforeStreams + 1);
      expect(engine.wave, 2);
      expect(engine.status, EngineStatus.playing);
    });
  });

  testWidgets('NeonOrbitApp renders HomeScreen title and mode cards',
      (WidgetTester tester) async {
    await tester.pumpWidget(const NeonOrbitApp());
    await tester.pump(const Duration(milliseconds: 100));

    expect(find.text('NEON ORBIT'), findsOneWidget);
    expect(find.text('Arcade Infini'), findsOneWidget);
    expect(find.text('Défi Quotidien'), findsOneWidget);
    expect(find.text('Boss Rush'), findsOneWidget);
  });
}

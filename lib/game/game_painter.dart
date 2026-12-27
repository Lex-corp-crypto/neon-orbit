import 'dart:math';
import 'package:flutter/material.dart';
import '../models/game_models.dart';
import 'game_engine.dart';

Color _alpha(Color c, double opacity) {
  final a = (opacity.clamp(0.0, 1.0) * 255).round();
  return c.withAlpha(a);
}

class ShipPreviewPainter extends CustomPainter {
  final ShipSkin skin;
  final double time;

  const ShipPreviewPainter({required this.skin, required this.time});

  @override
  void paint(Canvas canvas, Size size) {
    canvas.save();
    canvas.translate(size.width / 2, size.height / 2 + sin(time * 4) * 3);
    GamePainter.drawShipHull(
      canvas,
      skin: skin,
      time: time,
      isDashing: false,
      scale: 1.05,
    );
    canvas.restore();
  }

  @override
  bool shouldRepaint(covariant ShipPreviewPainter oldDelegate) =>
      oldDelegate.time != time || oldDelegate.skin.id != skin.id;
}

class GamePainter extends CustomPainter {
  final GameEngine engine;

  GamePainter(this.engine);

  @override
  void paint(Canvas canvas, Size size) {
    final skin = engine.skin;
    final prim = skin.dynamicPrimary(engine.elapsedTime);
    final acc = skin.dynamicAccent(engine.elapsedTime);

    // Background deep-space gradient
    final bgPaint = Paint()
      ..shader = LinearGradient(
        begin: Alignment.topCenter,
        end: Alignment.bottomCenter,
        colors: [skin.bgTop, skin.bgBottom],
      ).createShader(Offset.zero & size);
    canvas.drawRect(Offset.zero & size, bgPaint);

    if (engine.player.slowMoTimer > 0) {
      canvas.drawRect(
        Offset.zero & size,
        Paint()..color = _alpha(const Color(0xFF00F5FF), 0.08),
      );
    }

    canvas.save();
    if (engine.screenShake > 0.2) {
      final sx = sin(engine.elapsedTime * 95) * engine.screenShake;
      final sy = cos(engine.elapsedTime * 110) * engine.screenShake;
      canvas.translate(sx, sy);
    }

    _drawCyberGrid(canvas, size, prim, acc);
    _drawStars(canvas, size, prim);
    _drawShockwaves(canvas);
    _drawPickups(canvas, prim);
    _drawLightningArcs(canvas);
    _drawProjectiles(canvas);
    _drawEnemies(canvas);
    _drawPlayer(canvas, skin, prim, acc);
    _drawParticles(canvas);
    _drawFloatingTexts(canvas);

    canvas.restore();

    // Hyper Fever neon pulsing frame glow!
    if (engine.isFeverActive) {
      final pulse = 0.22 + sin(engine.elapsedTime * 12).abs() * 0.28;
      canvas.drawRect(
        Rect.fromLTWH(2, 2, size.width - 4, size.height - 4),
        Paint()
          ..style = PaintingStyle.stroke
          ..strokeWidth = 5
          ..color = _alpha(acc, pulse),
      );
    }
  }

  void _drawCyberGrid(Canvas canvas, Size size, Color prim, Color acc) {
    final beatPulse = 0.055 + sin(engine.elapsedTime * 8.2).abs() * 0.03;
    final gridColor = engine.isFeverActive ? acc : prim;
    final gridPaint = Paint()
      ..color = _alpha(gridColor, beatPulse)
      ..strokeWidth = 1.0;

    const spacing = 44.0;
    final scrollSpeed = engine.isFeverActive ? 68.0 : 34.0;
    final yOffset = (engine.elapsedTime * scrollSpeed) % spacing;

    for (double x = 0; x <= size.width; x += spacing) {
      canvas.drawLine(Offset(x, 0), Offset(x, size.height), gridPaint);
    }
    for (double y = yOffset; y <= size.height; y += spacing) {
      canvas.drawLine(Offset(0, y), Offset(size.width, y), gridPaint);
    }
  }

  void _drawStars(Canvas canvas, Size size, Color prim) {
    for (final s in engine.stars) {
      final p = Paint()
        ..color = _alpha(
          s.brightness > 0.7 ? prim : Colors.white,
          s.brightness * 0.68,
        );
      canvas.drawCircle(
        Offset(s.x * size.width, s.y * size.height),
        s.size,
        p,
      );
    }
  }

  void _drawShockwaves(Canvas canvas) {
    for (final sw in engine.shockwaves) {
      final fade = (1.0 - sw.progress).clamp(0.0, 1.0);
      final paint = Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = 3.6 * fade + 1.0
        ..color = _alpha(sw.color, fade * 0.85);
      canvas.drawCircle(sw.pos.toOffset(), sw.radius, paint);
    }
  }

  void _drawPickups(Canvas canvas, Color prim) {
    for (final item in engine.pickups) {
      final pulse = 1.0 + sin(engine.elapsedTime * 8) * 0.16;

      if (item.type == PickupType.credit) {
        canvas.save();
        canvas.translate(item.pos.x, item.pos.y);
        canvas.rotate(engine.elapsedTime * 3.0);
        const r = 7.5;
        canvas.drawCircle(
          Offset.zero,
          r * 1.9,
          Paint()..color = _alpha(const Color(0xFFFFD60A), 0.25),
        );
        _drawPolygon(canvas, 4, r * pulse, Paint()..color = const Color(0xFFFFD60A));
        _drawPolygon(
          canvas,
          4,
          r * pulse * 0.5,
          Paint()..color = Colors.white,
        );
        canvas.restore();
        continue;
      }

      Color color;
      double r;
      switch (item.type) {
        case PickupType.orb:
          color = prim;
          r = 5.5;
          break;
        case PickupType.heal:
          color = const Color(0xFF00FF88);
          r = 9.5;
          break;
        case PickupType.overdrive:
          color = const Color(0xFFFFD60A);
          r = 9.5;
          break;
        case PickupType.slowMo:
          color = const Color(0xFF00F5FF);
          r = 9.5;
          break;
        case PickupType.shield:
          color = const Color(0xFF4CC9F0);
          r = 9.5;
          break;
        case PickupType.credit:
          color = const Color(0xFFFFD60A);
          r = 7.5;
          break;
      }

      canvas.drawCircle(
        item.pos.toOffset(),
        r * pulse * 1.9,
        Paint()..color = _alpha(color, 0.22),
      );
      canvas.drawCircle(
        item.pos.toOffset(),
        r * pulse,
        Paint()..color = color,
      );
      if (item.type != PickupType.orb) {
        canvas.drawCircle(
          item.pos.toOffset(),
          r * 0.45,
          Paint()..color = Colors.white,
        );
      }
    }
  }

  void _drawLightningArcs(Canvas canvas) {
    for (final arc in engine.lightningArcs) {
      final paint = Paint()
        ..color = _alpha(arc.color, (arc.life / 0.16).clamp(0.0, 1.0))
        ..strokeWidth = 2.6
        ..style = PaintingStyle.stroke;

      final path = Path()..moveTo(arc.from.x, arc.from.y);
      final midX = (arc.from.x + arc.to.x) * 0.5 +
          sin(engine.elapsedTime * 80) * 14;
      final midY = (arc.from.y + arc.to.y) * 0.5 +
          cos(engine.elapsedTime * 80) * 14;
      path.lineTo(midX, midY);
      path.lineTo(arc.to.x, arc.to.y);
      canvas.drawPath(path, paint);
    }
  }

  void _drawProjectiles(Canvas canvas) {
    for (final p in engine.projectiles) {
      if (p.homing) {
        final angle = atan2(p.vel.y, p.vel.x) + pi / 2;
        canvas.save();
        canvas.translate(p.pos.x, p.pos.y);
        canvas.rotate(angle);
        canvas.drawCircle(Offset.zero, 11, Paint()..color = _alpha(p.color, 0.28));
        final missile = Path()
          ..moveTo(0, -9)
          ..lineTo(4.5, 5)
          ..lineTo(0, 2.5)
          ..lineTo(-4.5, 5)
          ..close();
        canvas.drawPath(missile, Paint()..color = p.color);
        canvas.drawCircle(const Offset(0, -3), 2, Paint()..color = Colors.white);
        canvas.restore();
        continue;
      }

      final glow = Paint()..color = _alpha(p.color, 0.30);
      final core = Paint()..color = p.color;
      canvas.drawCircle(p.pos.toOffset(), p.radius * 2.1, glow);
      canvas.drawCircle(p.pos.toOffset(), p.radius, core);
      canvas.drawCircle(
        p.pos.toOffset(),
        p.radius * 0.45,
        Paint()..color = Colors.white,
      );
    }
  }

  void _drawEnemies(Canvas canvas) {
    for (final e in engine.enemies) {
      if (e.type == EnemyType.sniper && e.aimTarget != null) {
        canvas.drawLine(
          e.pos.toOffset(),
          e.aimTarget!.toOffset(),
          Paint()
            ..color = _alpha(const Color(0xFFFFB703), 0.45)
            ..strokeWidth = 1.6,
        );
      }

      final displayColor = e.hitFlash > 0.25 ? Colors.white : e.color;
      final glowPaint = Paint()..color = _alpha(displayColor, 0.24);
      final fillPaint = Paint()..color = _alpha(displayColor, 0.90);
      final strokePaint = Paint()
        ..color = Colors.white
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1.8;

      canvas.save();
      canvas.translate(e.pos.x, e.pos.y);

      if (e.isBoss) {
        canvas.drawCircle(Offset.zero, e.radius * 1.5, glowPaint);
        canvas.save();
        canvas.rotate(engine.elapsedTime * 1.5);
        _drawPolygon(
          canvas,
          e.type == EnemyType.bossEmperor ? 10 : 8,
          e.radius * 1.2,
          Paint()
            ..color = _alpha(displayColor, 0.58)
            ..style = PaintingStyle.stroke
            ..strokeWidth = 2.6,
        );
        canvas.restore();

        canvas.rotate(-engine.elapsedTime * 0.95);
        _drawPolygon(canvas, 6, e.radius, fillPaint);
        _drawPolygon(canvas, 6, e.radius, strokePaint);
        canvas.drawCircle(
          Offset.zero,
          e.radius * 0.36,
          Paint()..color = const Color(0xFFFFD60A),
        );
      } else {
        canvas.drawCircle(Offset.zero, e.radius * 1.5, glowPaint);
        canvas.rotate(e.angle);

        switch (e.type) {
          case EnemyType.drifter:
            _drawPolygon(canvas, 4, e.radius, fillPaint);
            _drawPolygon(canvas, 4, e.radius, strokePaint);
            break;
          case EnemyType.sniper:
            _drawPolygon(canvas, 3, e.radius * 1.15, fillPaint);
            _drawPolygon(canvas, 3, e.radius * 1.15, strokePaint);
            break;
          case EnemyType.splitter:
          case EnemyType.miniSwarmer:
            _drawPolygon(canvas, 6, e.radius, fillPaint);
            _drawPolygon(canvas, 6, e.radius, strokePaint);
            break;
          case EnemyType.pulseBomber:
            final blink = sin(engine.elapsedTime * 22) > 0;
            canvas.drawCircle(
              Offset.zero,
              e.radius * (blink ? 1.35 : 1.05),
              Paint()
                ..color = _alpha(const Color(0xFFFF5400), 0.35)
                ..style = PaintingStyle.stroke
                ..strokeWidth = 2,
            );
            _drawPolygon(
              canvas,
              8,
              e.radius,
              Paint()..color = blink ? const Color(0xFFFFD60A) : displayColor,
            );
            _drawPolygon(canvas, 8, e.radius, strokePaint);
            break;
          case EnemyType.orbiter:
            canvas.drawCircle(
              Offset.zero,
              e.radius,
              Paint()
                ..color = displayColor
                ..style = PaintingStyle.stroke
                ..strokeWidth = 3.5,
            );
            canvas.drawCircle(Offset.zero, e.radius * 0.4, fillPaint);
            break;
          case EnemyType.juggernaut:
            _drawPolygon(canvas, 5, e.radius, fillPaint);
            _drawPolygon(canvas, 5, e.radius, strokePaint);
            break;
          default:
            break;
        }
      }
      canvas.restore();

      if (!e.isBoss && e.hp < e.maxHp) {
        final w = e.radius * 2.0;
        final ratio = (e.hp / e.maxHp).clamp(0.0, 1.0);
        final topLeft = Offset(e.pos.x - w / 2, e.pos.y - e.radius - 10);
        canvas.drawRect(
          Rect.fromLTWH(topLeft.dx, topLeft.dy, w, 3.5),
          Paint()..color = _alpha(Colors.black, 0.6),
        );
        canvas.drawRect(
          Rect.fromLTWH(topLeft.dx, topLeft.dy, w * ratio, 3.5),
          Paint()..color = e.color,
        );
      }
    }
  }

  void _drawPlayer(Canvas canvas, ShipSkin skin, Color prim, Color acc) {
    final player = engine.player;

    // Afterimage trail
    for (int i = 0; i < player.trail.length; i++) {
      final frac = (i + 1) / player.trail.length;
      final trailColor =
          (player.isDashing || engine.isFeverActive) ? acc : prim;
      canvas.drawCircle(
        player.trail[i].toOffset(),
        player.radius * 0.65 * frac,
        Paint()
          ..color = _alpha(
            trailColor,
            frac * (player.isDashing ? 0.38 : 0.18),
          ),
      );
    }

    // Orbiting drones
    if (player.droneCount > 0) {
      for (int i = 0; i < player.droneCount; i++) {
        final theta =
            engine.droneOrbitAngle + (2 * pi * i / player.droneCount);
        final pos = Offset(
          player.pos.x + cos(theta) * 44,
          player.pos.y + sin(theta) * 44,
        );
        canvas.drawCircle(
          pos,
          10,
          Paint()..color = _alpha(const Color(0xFF00FF88), 0.25),
        );
        canvas.drawCircle(
          pos,
          5.5,
          Paint()..color = const Color(0xFF00FF88),
        );
      }
    }

    // Orbiting Plasma Sawblades
    if (player.bladeCount > 0) {
      for (int i = 0; i < player.bladeCount; i++) {
        final theta =
            engine.bladeOrbitAngle + (2 * pi * i / player.bladeCount);
        final pos = Offset(
          player.pos.x + cos(theta) * 62,
          player.pos.y + sin(theta) * 62,
        );
        canvas.save();
        canvas.translate(pos.dx, pos.dy);
        canvas.rotate(engine.elapsedTime * 14);
        canvas.drawCircle(
          Offset.zero,
          13,
          Paint()..color = _alpha(const Color(0xFF06D6A0), 0.28),
        );
        _drawPolygon(
          canvas,
          3,
          10.5,
          Paint()..color = const Color(0xFF06D6A0),
        );
        canvas.rotate(pi / 3);
        _drawPolygon(
          canvas,
          3,
          10.5,
          Paint()
            ..color = Colors.white
            ..style = PaintingStyle.stroke
            ..strokeWidth = 1.6,
        );
        canvas.restore();
      }
    }

    // Shield ring
    if (player.shield > 0) {
      canvas.drawCircle(
        player.pos.toOffset(),
        player.radius + 9,
        Paint()
          ..color = _alpha(const Color(0xFF4CC9F0), 0.58)
          ..style = PaintingStyle.stroke
          ..strokeWidth = 2.2,
      );
    }

    if (player.invulnTimer > 0 &&
        !player.isDashing &&
        ((engine.elapsedTime * 18).floor() % 2 == 0)) {
      return;
    }

    canvas.save();
    canvas.translate(player.pos.x, player.pos.y);
    canvas.rotate(player.angle + pi / 2);

    drawShipHull(
      canvas,
      skin: skin,
      time: engine.elapsedTime,
      isDashing: player.isDashing,
    );

    canvas.restore();
  }

  static void drawShipHull(
    Canvas canvas, {
    required ShipSkin skin,
    required double time,
    required bool isDashing,
    double scale = 1.0,
  }) {
    final prim = skin.dynamicPrimary(time);
    final acc = skin.dynamicAccent(time);
    final sec = skin.secondary;

    canvas.save();
    canvas.scale(scale);

    // Outer neon halo
    canvas.drawCircle(
      Offset.zero,
      28,
      Paint()..color = _alpha(prim, 0.22),
    );

    // Thruster flame(s)
    final flameLen = 11.0 + sin(time * 40) * 4.0 + (isDashing ? 14 : 0);
    if (skin.hullStyle == ShipHullStyle.heavy ||
        skin.hullStyle == ShipHullStyle.quantum) {
      for (final xOff in const [-7.5, 7.5]) {
        final f = Path()
          ..moveTo(xOff - 3.2, 11)
          ..lineTo(xOff, 12 + flameLen)
          ..lineTo(xOff + 3.2, 11)
          ..close();
        canvas.drawPath(f, Paint()..color = acc);
      }
    } else {
      final flamePath = Path()
        ..moveTo(-5.2, 11)
        ..lineTo(0, 12 + flameLen)
        ..lineTo(5.2, 11)
        ..close();
      canvas.drawPath(flamePath, Paint()..color = acc);
    }

    late Path hull;
    switch (skin.hullStyle) {
      case ShipHullStyle.viper:
        hull = Path()
          ..moveTo(0, -21)
          ..lineTo(15, 12)
          ..lineTo(5, 8)
          ..lineTo(0, 14)
          ..lineTo(-5, 8)
          ..lineTo(-15, 12)
          ..close();
        break;
      case ShipHullStyle.crimson:
        // Swept-forward aggressive Akatsuki blades
        hull = Path()
          ..moveTo(0, -22)
          ..lineTo(6, -5)
          ..lineTo(18, -11)
          ..lineTo(14, 12)
          ..lineTo(5, 7)
          ..lineTo(0, 14)
          ..lineTo(-5, 7)
          ..lineTo(-14, 12)
          ..lineTo(-18, -11)
          ..lineTo(-6, -5)
          ..close();
        break;
      case ShipHullStyle.quantum:
        // Twin-prong cyber quantum hull
        hull = Path()
          ..moveTo(-9, -20)
          ..lineTo(-4, -8)
          ..lineTo(4, -8)
          ..lineTo(9, -20)
          ..lineTo(16, 12)
          ..lineTo(7, 13)
          ..lineTo(4, 6)
          ..lineTo(-4, 6)
          ..lineTo(-7, 13)
          ..lineTo(-16, 12)
          ..close();
        break;
      case ShipHullStyle.delta:
        // Royal winged solar delta
        hull = Path()
          ..moveTo(0, -23)
          ..lineTo(20, 9)
          ..lineTo(10, 14)
          ..lineTo(5, 9)
          ..lineTo(0, 16)
          ..lineTo(-5, 9)
          ..lineTo(-10, 14)
          ..lineTo(-20, 9)
          ..close();
        break;
      case ShipHullStyle.scythe:
        // Curved stealth void phantom
        hull = Path()
          ..moveTo(0, -22)
          ..lineTo(8, -2)
          ..lineTo(21, 3)
          ..lineTo(12, 15)
          ..lineTo(6, 6)
          ..lineTo(0, 12)
          ..lineTo(-6, 6)
          ..lineTo(-12, 15)
          ..lineTo(-21, 3)
          ..lineTo(-8, -2)
          ..close();
        break;
      case ShipHullStyle.heavy:
        // Armored twin-reactor Valkyrie
        hull = Path()
          ..moveTo(0, -19)
          ..lineTo(10, -10)
          ..lineTo(18, 4)
          ..lineTo(15, 13)
          ..lineTo(6, 13)
          ..lineTo(3, 9)
          ..lineTo(-3, 9)
          ..lineTo(-6, 13)
          ..lineTo(-15, 13)
          ..lineTo(-18, 4)
          ..lineTo(-10, -10)
          ..close();
        break;
      case ShipHullStyle.dragon:
        // Razor anime katana-wings
        hull = Path()
          ..moveTo(0, -24)
          ..lineTo(5, -8)
          ..lineTo(21, -2)
          ..lineTo(9, 6)
          ..lineTo(14, 15)
          ..lineTo(0, 10)
          ..lineTo(-14, 15)
          ..lineTo(-9, 6)
          ..lineTo(-21, -2)
          ..lineTo(-5, -8)
          ..close();
        break;
      case ShipHullStyle.prism:
        // Legendary tri-wing chromatic apex
        hull = Path()
          ..moveTo(0, -24)
          ..lineTo(8, -6)
          ..lineTo(21, -8)
          ..lineTo(13, 6)
          ..lineTo(17, 14)
          ..lineTo(5, 10)
          ..lineTo(0, 17)
          ..lineTo(-5, 10)
          ..lineTo(-17, 14)
          ..lineTo(-13, 6)
          ..lineTo(-21, -8)
          ..lineTo(-8, -6)
          ..close();
        break;
    }

    canvas.drawPath(
      hull,
      Paint()
        ..shader = LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          colors: [prim, sec],
        ).createShader(const Rect.fromLTWH(-22, -24, 44, 42)),
    );
    canvas.drawPath(
      hull,
      Paint()
        ..color = Colors.white
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1.6,
    );

    // Glowing cockpit crystal
    final cockpit = Path()
      ..moveTo(0, -10)
      ..lineTo(4.5, 2)
      ..lineTo(0, 5)
      ..lineTo(-4.5, 2)
      ..close();
    canvas.drawPath(cockpit, Paint()..color = Colors.white);

    if (skin.isChromatic) {
      canvas.drawCircle(
        Offset.zero,
        24,
        Paint()
          ..color = _alpha(acc, 0.55)
          ..style = PaintingStyle.stroke
          ..strokeWidth = 1.4,
      );
    }

    canvas.restore();
  }

  void _drawParticles(Canvas canvas) {
    for (final pt in engine.particles) {
      canvas.drawCircle(
        pt.pos.toOffset(),
        pt.size * pt.alpha,
        Paint()..color = _alpha(pt.color, pt.alpha),
      );
    }
  }

  void _drawFloatingTexts(Canvas canvas) {
    for (final ft in engine.floatingTexts) {
      final tp = TextPainter(
        text: TextSpan(
          text: ft.text,
          style: TextStyle(
            color: _alpha(ft.color, ft.alpha),
            fontSize: ft.fontSize,
            fontWeight: FontWeight.w900,
            letterSpacing: 0.8,
          ),
        ),
        textDirection: TextDirection.ltr,
      )..layout();
      tp.paint(canvas, Offset(ft.pos.x - tp.width / 2, ft.pos.y - tp.height / 2));
    }
  }

  static void _drawPolygon(Canvas canvas, int sides, double radius, Paint paint) {
    final path = Path();
    for (int i = 0; i < sides; i++) {
      final a = (2 * pi * i / sides) - pi / 2;
      final x = cos(a) * radius;
      final y = sin(a) * radius;
      if (i == 0) {
        path.moveTo(x, y);
      } else {
        path.lineTo(x, y);
      }
    }
    path.close();
    canvas.drawPath(path, paint);
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => true;
}

import 'dart:math';
import 'package:flutter/material.dart';
import '../models/game_models.dart';
import 'game_engine.dart';

Color _alpha(Color c, double opacity) {
  final a = (opacity.clamp(0.0, 1.0) * 255).round();
  return c.withAlpha(a);
}

class GamePainter extends CustomPainter {
  final GameEngine engine;

  GamePainter(this.engine);

  @override
  void paint(Canvas canvas, Size size) {
    final skin = engine.skin;

    // Background deep-space gradient
    final bgPaint = Paint()
      ..shader = LinearGradient(
        begin: Alignment.topCenter,
        end: Alignment.bottomCenter,
        colors: [skin.bgTop, skin.bgBottom],
      ).createShader(Offset.zero & size);
    canvas.drawRect(Offset.zero & size, bgPaint);

    // Subtle slow-mo tint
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

    _drawCyberGrid(canvas, size, skin);
    _drawStars(canvas, size, skin);
    _drawShockwaves(canvas);
    _drawPickups(canvas);
    _drawLightningArcs(canvas);
    _drawProjectiles(canvas);
    _drawEnemies(canvas);
    _drawPlayer(canvas, skin);
    _drawParticles(canvas);
    _drawFloatingTexts(canvas);

    canvas.restore();
  }

  void _drawCyberGrid(Canvas canvas, Size size, ShipSkin skin) {
    final gridPaint = Paint()
      ..color = _alpha(skin.primary, 0.065)
      ..strokeWidth = 1.0;

    const spacing = 44.0;
    final yOffset = (engine.elapsedTime * 32) % spacing;

    for (double x = 0; x <= size.width; x += spacing) {
      canvas.drawLine(Offset(x, 0), Offset(x, size.height), gridPaint);
    }
    for (double y = yOffset; y <= size.height; y += spacing) {
      canvas.drawLine(Offset(0, y), Offset(size.width, y), gridPaint);
    }
  }

  void _drawStars(Canvas canvas, Size size, ShipSkin skin) {
    for (final s in engine.stars) {
      final p = Paint()
        ..color = _alpha(
          s.brightness > 0.7 ? skin.primary : Colors.white,
          s.brightness * 0.65,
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
        ..strokeWidth = 3.5 * fade + 1.0
        ..color = _alpha(sw.color, fade * 0.85);
      canvas.drawCircle(sw.pos.toOffset(), sw.radius, paint);
    }
  }

  void _drawPickups(Canvas canvas) {
    for (final item in engine.pickups) {
      final pulse = 1.0 + sin(engine.elapsedTime * 8) * 0.16;
      Color color;
      double r;
      switch (item.type) {
        case PickupType.orb:
          color = engine.skin.primary;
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
      // Sniper laser telegraph line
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
        // Boss outer rotating aura
        canvas.drawCircle(Offset.zero, e.radius * 1.45, glowPaint);
        canvas.save();
        canvas.rotate(engine.elapsedTime * 1.4);
        _drawPolygon(canvas, 8, e.radius * 1.15,
            Paint()
              ..color = _alpha(displayColor, 0.55)
              ..style = PaintingStyle.stroke
              ..strokeWidth = 2.5);
        canvas.restore();

        canvas.rotate(-engine.elapsedTime * 0.9);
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

      // Mini HP bar for injured tougher enemies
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

  void _drawPlayer(Canvas canvas, ShipSkin skin) {
    final player = engine.player;

    // Afterimage trail
    for (int i = 0; i < player.trail.length; i++) {
      final frac = (i + 1) / player.trail.length;
      final trailColor = player.isDashing ? skin.accent : skin.primary;
      canvas.drawCircle(
        player.trail[i].toOffset(),
        player.radius * 0.65 * frac,
        Paint()..color = _alpha(trailColor, frac * (player.isDashing ? 0.35 : 0.16)),
      );
    }

    // Orbiting drones
    if (player.droneCount > 0) {
      for (int i = 0; i < player.droneCount; i++) {
        final theta =
            engine.elapsedTime * 2.8 + (2 * pi * i / player.droneCount);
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

    // Shield ring
    if (player.shield > 0) {
      canvas.drawCircle(
        player.pos.toOffset(),
        player.radius + 9,
        Paint()
          ..color = _alpha(const Color(0xFF4CC9F0), 0.55)
          ..style = PaintingStyle.stroke
          ..strokeWidth = 2.2,
      );
    }

    // Blink on invulnerability
    if (player.invulnTimer > 0 &&
        !player.isDashing &&
        ((engine.elapsedTime * 18).floor() % 2 == 0)) {
      return;
    }

    canvas.save();
    canvas.translate(player.pos.x, player.pos.y);
    canvas.rotate(player.angle + pi / 2);

    // Outer neon halo
    canvas.drawCircle(
      Offset.zero,
      player.radius * 1.75,
      Paint()..color = _alpha(skin.primary, 0.22),
    );

    // Thruster flame
    final flameLen = 11.0 + sin(engine.elapsedTime * 40) * 4.0 + (player.isDashing ? 14 : 0);
    final flamePath = Path()
      ..moveTo(-5, 11)
      ..lineTo(0, 12 + flameLen)
      ..lineTo(5, 11)
      ..close();
    canvas.drawPath(flamePath, Paint()..color = skin.accent);

    // Sleek starfighter hull
    final hull = Path()
      ..moveTo(0, -20)
      ..lineTo(15, 12)
      ..lineTo(5, 8)
      ..lineTo(0, 14)
      ..lineTo(-5, 8)
      ..lineTo(-15, 12)
      ..close();

    canvas.drawPath(hull, Paint()..color = skin.primary);
    canvas.drawPath(
      hull,
      Paint()
        ..color = Colors.white
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1.6,
    );

    // Cockpit crystal
    final cockpit = Path()
      ..moveTo(0, -10)
      ..lineTo(4.5, 2)
      ..lineTo(0, 5)
      ..lineTo(-4.5, 2)
      ..close();
    canvas.drawPath(cockpit, Paint()..color = Colors.white);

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

  void _drawPolygon(Canvas canvas, int sides, double radius, Paint paint) {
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

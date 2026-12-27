import 'dart:math';
import 'package:flutter/material.dart';
import '../game/game_engine.dart';
import '../i18n/strings.dart';
import '../models/game_models.dart';
import 'game_screen.dart';

class HomeScreen extends StatefulWidget {
  final PlayerProfileData profile;
  final Future<void> Function(PlayerProfileData updated) onUpdateProfile;
  final Future<bool> Function(RunSummary summary) onRunComplete;

  const HomeScreen({
    super.key,
    required this.profile,
    required this.onUpdateProfile,
    required this.onRunComplete,
  });

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen>
    with SingleTickerProviderStateMixin {
  GameMode _selectedMode = GameMode.endless;
  late AnimationController _bgAnim;

  AppStrings get _str => AppStrings(widget.profile.language);
  ShipSkin get _skin => ShipSkin.byId(widget.profile.selectedSkin);

  @override
  void initState() {
    super.initState();
    _bgAnim = AnimationController(
      vsync: this,
      duration: const Duration(seconds: 12),
    )..repeat();
  }

  @override
  void dispose() {
    _bgAnim.dispose();
    super.dispose();
  }

  void _launchGame() {
    Navigator.of(context).push(
      MaterialPageRoute(
        builder: (_) => GameScreen(
          mode: _selectedMode,
          profile: widget.profile,
          onRunComplete: widget.onRunComplete,
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final profile = widget.profile;
    return Scaffold(
      backgroundColor: _skin.bgTop,
      body: Stack(
        children: [
          // Animated orbital backdrop
          AnimatedBuilder(
            animation: _bgAnim,
            builder: (_, __) => CustomPaint(
              painter: _HomeBackdropPainter(
                progress: _bgAnim.value,
                skin: _skin,
              ),
              size: MediaQuery.of(context).size,
            ),
          ),

          SafeArea(
            child: LayoutBuilder(
              builder: (context, constraints) => SingleChildScrollView(
                padding: const EdgeInsets.symmetric(
                  horizontal: 20,
                  vertical: 14,
                ),
                child: ConstrainedBox(
                  constraints: BoxConstraints(
                    minHeight: constraints.maxHeight - 28,
                  ),
                  child: Center(
                    child: ConstrainedBox(
                      constraints: const BoxConstraints(maxWidth: 460),
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          // Top Bar (Lang + Settings)
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              _miniPill(
                                'LEX-CORP • v1.0',
                                _skin.primary,
                              ),
                              Row(
                                children: [
                                  _iconAction(
                                    Icons.translate_rounded,
                                    () {
                                      final nextLang =
                                          profile.language == AppLanguage.fr
                                              ? AppLanguage.en
                                              : AppLanguage.fr;
                                      widget.onUpdateProfile(
                                        profile.copyWith(language: nextLang),
                                      );
                                    },
                                  ),
                                  const SizedBox(width: 8),
                                  _iconAction(
                                    Icons.tune_rounded,
                                    _showSettingsSheet,
                                  ),
                                ],
                              ),
                            ],
                          ),

                          const SizedBox(height: 18),

                          // Hero Title Emblem
                          Container(
                            width: 72,
                            height: 72,
                            decoration: BoxDecoration(
                              shape: BoxShape.circle,
                              gradient: RadialGradient(
                                colors: [
                                  _skin.primary.withAlpha(110),
                                  _skin.secondary.withAlpha(30),
                                ],
                              ),
                              border: Border.all(color: _skin.primary, width: 2),
                            ),
                            child: Icon(
                              Icons.rocket_launch_rounded,
                              color: _skin.primary,
                              size: 34,
                            ),
                          ),
                          const SizedBox(height: 14),
                          ShaderMask(
                            shaderCallback: (bounds) => LinearGradient(
                              colors: [_skin.primary, Colors.white, _skin.accent],
                            ).createShader(bounds),
                            child: const Text(
                              'NEON ORBIT',
                              style: TextStyle(
                                color: Colors.white,
                                fontSize: 38,
                                fontWeight: FontWeight.w900,
                                letterSpacing: 5,
                              ),
                            ),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            _str.appSubtitle,
                            style: const TextStyle(
                              color: Colors.white60,
                              fontSize: 11,
                              fontWeight: FontWeight.w700,
                              letterSpacing: 2.2,
                            ),
                          ),

                          const SizedBox(height: 20),

                          // Compact Stats Strip
                          Row(
                            children: [
                              _statBox(
                                _str.bestScore,
                                '${profile.bestScoreForMode(_selectedMode)}',
                                _skin.primary,
                              ),
                              const SizedBox(width: 10),
                              _statBox(
                                _str.bestWave,
                                '${profile.bestWave}',
                                _skin.accent,
                              ),
                              const SizedBox(width: 10),
                              _statBox(
                                _str.totalKills,
                                '${profile.totalKills}',
                                const Color(0xFF00FF88),
                              ),
                            ],
                          ),

                          const SizedBox(height: 18),

                          // Mode Selector Cards
                          _modeCard(
                            mode: GameMode.endless,
                            icon: Icons.all_inclusive_rounded,
                            title: _str.endlessTitle,
                            subtitle: _str.endlessSub,
                            accent: _skin.primary,
                          ),
                          const SizedBox(height: 10),
                          _modeCard(
                            mode: GameMode.daily,
                            icon: Icons.calendar_today_rounded,
                            title: _str.dailyTitle,
                            subtitle: _str.dailySub,
                            accent: const Color(0xFFFFD60A),
                          ),
                          const SizedBox(height: 10),
                          _modeCard(
                            mode: GameMode.bossRush,
                            icon: Icons.whatshot_rounded,
                            title: _str.bossRushTitle,
                            subtitle: _str.bossRushSub,
                            accent: const Color(0xFFFF2A54),
                          ),

                          const SizedBox(height: 20),

                          // Play CTA Button
                          SizedBox(
                            width: double.infinity,
                            child: ElevatedButton(
                              onPressed: _launchGame,
                              style: ElevatedButton.styleFrom(
                                backgroundColor: _skin.primary,
                                foregroundColor: const Color(0xFF060918),
                                padding: const EdgeInsets.symmetric(vertical: 17),
                                shape: RoundedRectangleBorder(
                                  borderRadius: BorderRadius.circular(16),
                                ),
                                elevation: 8,
                                shadowColor: _skin.primary.withAlpha(140),
                              ),
                              child: Text(
                                _str.play,
                                style: const TextStyle(
                                  fontSize: 16,
                                  fontWeight: FontWeight.w900,
                                  letterSpacing: 2.2,
                                ),
                              ),
                            ),
                          ),

                          const SizedBox(height: 12),

                          // Bottom Secondary Buttons (Hangar & Medals)
                          Row(
                            children: [
                              Expanded(
                                child: _secondaryButton(
                                  Icons.palette_rounded,
                                  _str.hangar,
                                  _showHangarSheet,
                                ),
                              ),
                              const SizedBox(width: 12),
                              Expanded(
                                child: _secondaryButton(
                                  Icons.emoji_events_rounded,
                                  '${_str.medals} (${profile.unlockedAchievements.length}/${AchievementDef.all.length})',
                                  _showAchievementsSheet,
                                ),
                              ),
                            ],
                          ),

                          const SizedBox(height: 10),
                          Text(
                            _str.controlsTip,
                            textAlign: TextAlign.center,
                            style: const TextStyle(
                              color: Colors.white38,
                              fontSize: 11,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _miniPill(String text, Color color) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
      decoration: BoxDecoration(
        color: color.withAlpha(24),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: color.withAlpha(110)),
      ),
      child: Text(
        text,
        style: TextStyle(
          color: color,
          fontSize: 10,
          fontWeight: FontWeight.w800,
          letterSpacing: 1.5,
        ),
      ),
    );
  }

  Widget _iconAction(IconData icon, VoidCallback onTap) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(12),
      child: Container(
        padding: const EdgeInsets.all(9),
        decoration: BoxDecoration(
          color: const Color(0x550E1533),
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: const Color(0x33FFFFFF)),
        ),
        child: Icon(icon, color: Colors.white, size: 19),
      ),
    );
  }

  Widget _statBox(String label, String value, Color color) {
    return Expanded(
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 8),
        decoration: BoxDecoration(
          color: const Color(0xAA0E1533),
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: color.withAlpha(90)),
        ),
        child: Column(
          children: [
            Text(
              value,
              style: TextStyle(
                color: color,
                fontSize: 19,
                fontWeight: FontWeight.w900,
              ),
            ),
            const SizedBox(height: 2),
            Text(
              label,
              style: const TextStyle(
                color: Colors.white54,
                fontSize: 9.5,
                fontWeight: FontWeight.w700,
                letterSpacing: 1.2,
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _modeCard({
    required GameMode mode,
    required IconData icon,
    required String title,
    required String subtitle,
    required Color accent,
  }) {
    final selected = _selectedMode == mode;
    return InkWell(
      onTap: () => setState(() => _selectedMode = mode),
      borderRadius: BorderRadius.circular(16),
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 180),
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
        decoration: BoxDecoration(
          color: selected ? accent.withAlpha(32) : const Color(0xAA0E1533),
          borderRadius: BorderRadius.circular(16),
          border: Border.all(
            color: selected ? accent : const Color(0x28FFFFFF),
            width: selected ? 1.8 : 1.0,
          ),
        ),
        child: Row(
          children: [
            Container(
              width: 40,
              height: 40,
              decoration: BoxDecoration(
                color: accent.withAlpha(42),
                borderRadius: BorderRadius.circular(12),
              ),
              child: Icon(icon, color: accent, size: 22),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title,
                    style: const TextStyle(
                      color: Colors.white,
                      fontSize: 15,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    subtitle,
                    style: const TextStyle(
                      color: Colors.white60,
                      fontSize: 11.5,
                    ),
                  ),
                ],
              ),
            ),
            if (selected)
              Icon(Icons.check_circle_rounded, color: accent, size: 22),
          ],
        ),
      ),
    );
  }

  Widget _secondaryButton(IconData icon, String label, VoidCallback onTap) {
    return OutlinedButton.icon(
      onPressed: onTap,
      icon: Icon(icon, size: 18, color: Colors.white),
      label: Text(
        label,
        overflow: TextOverflow.ellipsis,
        style: const TextStyle(
          color: Colors.white,
          fontSize: 12.5,
          fontWeight: FontWeight.w700,
        ),
      ),
      style: OutlinedButton.styleFrom(
        padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 10),
        side: const BorderSide(color: Color(0x44FFFFFF)),
        backgroundColor: const Color(0x660E1533),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
      ),
    );
  }

  void _showHangarSheet() {
    showModalBottomSheet<void>(
      context: context,
      backgroundColor: const Color(0xFF0A0F24),
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (_) {
        return Padding(
          padding: const EdgeInsets.all(20),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                _str.hangar.toUpperCase(),
                style: TextStyle(
                  color: _skin.primary,
                  fontSize: 16,
                  fontWeight: FontWeight.w900,
                  letterSpacing: 2,
                ),
              ),
              const SizedBox(height: 14),
              ...ShipSkin.all.map((skin) {
                final unlocked = widget.profile.isSkinUnlocked(skin);
                final equipped = widget.profile.selectedSkin == skin.id;
                return Padding(
                  padding: const EdgeInsets.only(bottom: 10),
                  child: Container(
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: const Color(0xFF121A3A),
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(
                        color: equipped
                            ? skin.primary
                            : const Color(0x28FFFFFF),
                      ),
                    ),
                    child: Row(
                      children: [
                        Container(
                          width: 36,
                          height: 36,
                          decoration: BoxDecoration(
                            shape: BoxShape.circle,
                            gradient: LinearGradient(
                              colors: [skin.primary, skin.accent],
                            ),
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                skin.name(widget.profile.language),
                                style: const TextStyle(
                                  color: Colors.white,
                                  fontWeight: FontWeight.w800,
                                ),
                              ),
                              Text(
                                unlocked
                                    ? skin.desc(widget.profile.language)
                                    : _str.unlockAt(skin.unlockScore),
                                style: const TextStyle(
                                  color: Colors.white60,
                                  fontSize: 11.5,
                                ),
                              ),
                            ],
                          ),
                        ),
                        ElevatedButton(
                          onPressed: unlocked && !equipped
                              ? () {
                                  widget.onUpdateProfile(
                                    widget.profile
                                        .copyWith(selectedSkin: skin.id),
                                  );
                                  Navigator.pop(context);
                                }
                              : null,
                          style: ElevatedButton.styleFrom(
                            backgroundColor: skin.primary,
                            foregroundColor: const Color(0xFF060918),
                            padding: const EdgeInsets.symmetric(
                              horizontal: 12,
                              vertical: 8,
                            ),
                          ),
                          child: Text(
                            equipped
                                ? _str.equipped
                                : unlocked
                                    ? _str.equip
                                    : '🔒',
                            style: const TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w900,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                );
              }),
            ],
          ),
        );
      },
    );
  }

  void _showAchievementsSheet() {
    showModalBottomSheet<void>(
      context: context,
      backgroundColor: const Color(0xFF0A0F24),
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (_) {
        return DraggableScrollableSheet(
          expand: false,
          initialChildSize: 0.65,
          maxChildSize: 0.85,
          builder: (_, controller) => Padding(
            padding: const EdgeInsets.all(20),
            child: ListView(
              controller: controller,
              children: [
                Text(
                  _str.medals.toUpperCase(),
                  style: TextStyle(
                    color: _skin.primary,
                    fontSize: 16,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 2,
                  ),
                ),
                const SizedBox(height: 14),
                ...AchievementDef.all.map((a) {
                  final unlocked =
                      widget.profile.unlockedAchievements.contains(a.id);
                  return Container(
                    margin: const EdgeInsets.only(bottom: 10),
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: unlocked
                          ? _skin.primary.withAlpha(24)
                          : const Color(0xFF121A3A),
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(
                        color: unlocked
                            ? _skin.primary.withAlpha(150)
                            : const Color(0x22FFFFFF),
                      ),
                    ),
                    child: Row(
                      children: [
                        Text(
                          unlocked ? a.emoji : '🔒',
                          style: const TextStyle(fontSize: 24),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                a.title(widget.profile.language),
                                style: TextStyle(
                                  color:
                                      unlocked ? Colors.white : Colors.white54,
                                  fontWeight: FontWeight.w800,
                                ),
                              ),
                              Text(
                                a.desc(widget.profile.language),
                                style: const TextStyle(
                                  color: Colors.white54,
                                  fontSize: 12,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  );
                }),
              ],
            ),
          ),
        );
      },
    );
  }

  void _showSettingsSheet() {
    showModalBottomSheet<void>(
      context: context,
      backgroundColor: const Color(0xFF0A0F24),
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (_) {
        var haptics = widget.profile.hapticsEnabled;
        var reduced = widget.profile.reducedMotion;
        return StatefulBuilder(
          builder: (ctx, setModalState) => Padding(
            padding: const EdgeInsets.all(20),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  _str.settings.toUpperCase(),
                  style: TextStyle(
                    color: _skin.primary,
                    fontSize: 16,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 2,
                  ),
                ),
                const SizedBox(height: 12),
                SwitchListTile(
                  value: haptics,
                  activeColor: _skin.primary,
                  title: Text(
                    _str.hapticsLabel,
                    style: const TextStyle(color: Colors.white),
                  ),
                  onChanged: (val) {
                    setModalState(() => haptics = val);
                    widget.onUpdateProfile(
                      widget.profile.copyWith(hapticsEnabled: val),
                    );
                  },
                ),
                SwitchListTile(
                  value: reduced,
                  activeColor: _skin.primary,
                  title: Text(
                    _str.reducedMotionLabel,
                    style: const TextStyle(color: Colors.white),
                  ),
                  onChanged: (val) {
                    setModalState(() => reduced = val);
                    widget.onUpdateProfile(
                      widget.profile.copyWith(reducedMotion: val),
                    );
                  },
                ),
              ],
            ),
          ),
        );
      },
    );
  }
}

class _HomeBackdropPainter extends CustomPainter {
  final double progress;
  final ShipSkin skin;

  _HomeBackdropPainter({required this.progress, required this.skin});

  @override
  void paint(Canvas canvas, Size size) {
    final bg = Paint()
      ..shader = LinearGradient(
        begin: Alignment.topCenter,
        end: Alignment.bottomCenter,
        colors: [skin.bgTop, skin.bgBottom],
      ).createShader(Offset.zero & size);
    canvas.drawRect(Offset.zero & size, bg);

    // Subtle rotating orbital rings
    final center = Offset(size.width * 0.5, size.height * 0.25);
    for (int i = 1; i <= 3; i++) {
      final r = 70.0 * i + sin(progress * 2 * pi + i) * 8;
      canvas.drawCircle(
        center,
        r,
        Paint()
          ..color = skin.primary.withAlpha(32 - i * 6)
          ..style = PaintingStyle.stroke
          ..strokeWidth = 1.4,
      );
      final dotAngle = progress * 2 * pi * (i.isEven ? -1 : 1) + i;
      canvas.drawCircle(
        Offset(center.dx + cos(dotAngle) * r, center.dy + sin(dotAngle) * r),
        3.2,
        Paint()..color = i == 2 ? skin.accent : skin.primary,
      );
    }

    // Starfield
    final rng = Random(7);
    for (int i = 0; i < 45; i++) {
      final x = rng.nextDouble() * size.width;
      final baseY = rng.nextDouble();
      final y = ((baseY + progress * (0.2 + rng.nextDouble() * 0.5)) % 1.0) *
          size.height;
      canvas.drawCircle(
        Offset(x, y),
        0.8 + rng.nextDouble() * 1.6,
        Paint()..color = Colors.white.withAlpha(90),
      );
    }
  }

  @override
  bool shouldRepaint(covariant _HomeBackdropPainter oldDelegate) =>
      oldDelegate.progress != progress || oldDelegate.skin.id != skin.id;
}

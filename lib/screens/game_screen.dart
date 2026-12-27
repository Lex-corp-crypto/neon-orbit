import 'package:flutter/material.dart';
import 'package:flutter/scheduler.dart';
import 'package:flutter/services.dart';
import '../game/game_engine.dart';
import '../game/game_painter.dart';
import '../i18n/strings.dart';
import '../models/game_models.dart';

class GameScreen extends StatefulWidget {
  final GameMode mode;
  final PlayerProfileData profile;
  final Future<bool> Function(RunSummary summary) onRunComplete;

  const GameScreen({
    super.key,
    required this.mode,
    required this.profile,
    required this.onRunComplete,
  });

  @override
  State<GameScreen> createState() => _GameScreenState();
}

class _GameScreenState extends State<GameScreen>
    with SingleTickerProviderStateMixin {
  late GameEngine _engine;
  late Ticker _ticker;
  Duration _lastTick = Duration.zero;
  bool _reportedGameOver = false;
  bool _isNewRecord = false;
  final FocusNode _focusNode = FocusNode();
  final Set<LogicalKeyboardKey> _pressedKeys = {};

  AppStrings get _str => AppStrings(widget.profile.language);
  ShipSkin get _skin => ShipSkin.byId(widget.profile.selectedSkin);

  @override
  void initState() {
    super.initState();
    _engine = GameEngine(
      mode: widget.mode,
      skin: _skin,
      arenaSize: const Size(400, 800),
      reducedMotion: widget.profile.reducedMotion,
      onHaptic: _handleHaptic,
    );

    _ticker = createTicker(_onTick)..start();
  }

  void _handleHaptic(HapticCue cue) {
    if (!widget.profile.hapticsEnabled) return;
    switch (cue) {
      case HapticCue.light:
        HapticFeedback.selectionClick();
        break;
      case HapticCue.medium:
        HapticFeedback.mediumImpact();
        break;
      case HapticCue.heavy:
      case HapticCue.victory:
        HapticFeedback.heavyImpact();
        break;
    }
  }

  void _onTick(Duration elapsed) {
    if (_lastTick == Duration.zero) {
      _lastTick = elapsed;
      return;
    }
    final dt = (elapsed - _lastTick).inMicroseconds / 1e6;
    _lastTick = elapsed;

    _syncKeyboardMovement();
    _engine.update(dt);

    if (_engine.status == EngineStatus.gameOver && !_reportedGameOver) {
      _reportedGameOver = true;
      widget.onRunComplete(_engine.buildSummary()).then((isRecord) {
        if (mounted) {
          setState(() => _isNewRecord = isRecord);
        }
      });
    }

    if (mounted) setState(() {});
  }

  void _syncKeyboardMovement() {
    double dx = 0;
    double dy = 0;
    if (_pressedKeys.contains(LogicalKeyboardKey.arrowLeft) ||
        _pressedKeys.contains(LogicalKeyboardKey.keyA)) {
      dx -= 1;
    }
    if (_pressedKeys.contains(LogicalKeyboardKey.arrowRight) ||
        _pressedKeys.contains(LogicalKeyboardKey.keyD)) {
      dx += 1;
    }
    if (_pressedKeys.contains(LogicalKeyboardKey.arrowUp) ||
        _pressedKeys.contains(LogicalKeyboardKey.keyW)) {
      dy -= 1;
    }
    if (_pressedKeys.contains(LogicalKeyboardKey.arrowDown) ||
        _pressedKeys.contains(LogicalKeyboardKey.keyS)) {
      dy += 1;
    }
    _engine.keyMoveX = dx;
    _engine.keyMoveY = dy;
  }

  void _restart() {
    setState(() {
      _reportedGameOver = false;
      _isNewRecord = false;
      _engine.reset();
    });
  }

  void _togglePause() {
    if (_engine.status == EngineStatus.playing) {
      setState(() => _engine.status = EngineStatus.paused);
    } else if (_engine.status == EngineStatus.paused) {
      setState(() => _engine.status = EngineStatus.playing);
    }
  }

  @override
  void dispose() {
    _ticker.dispose();
    _focusNode.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: _skin.bgTop,
      body: KeyboardListener(
        focusNode: _focusNode,
        autofocus: true,
        onKeyEvent: (event) {
          if (event is KeyDownEvent) {
            _pressedKeys.add(event.logicalKey);
            if (event.logicalKey == LogicalKeyboardKey.space) {
              _engine.triggerDash();
            } else if (event.logicalKey == LogicalKeyboardKey.keyE ||
                event.logicalKey == LogicalKeyboardKey.shiftLeft) {
              _engine.triggerNova();
            } else if (event.logicalKey == LogicalKeyboardKey.escape) {
              _togglePause();
            }
          } else if (event is KeyUpEvent) {
            _pressedKeys.remove(event.logicalKey);
          }
        },
        child: LayoutBuilder(
          builder: (context, constraints) {
            _engine.resize(Size(constraints.maxWidth, constraints.maxHeight));
            return Stack(
              children: [
                // Full-screen 60 FPS Game Canvas + Touch Controls
                GestureDetector(
                  behavior: HitTestBehavior.opaque,
                  onPanUpdate: (details) => _engine.moveByDelta(details.delta),
                  onDoubleTap: () => _engine.triggerDash(),
                  child: CustomPaint(
                    painter: GamePainter(_engine),
                    size: Size(constraints.maxWidth, constraints.maxHeight),
                  ),
                ),

                // Top HUD
                SafeArea(
                  child: Padding(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 14,
                      vertical: 8,
                    ),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        _buildTopHud(),
                        if (_engine.activeBoss != null) ...[
                          const SizedBox(height: 10),
                          _buildBossBar(_engine.activeBoss!),
                        ],
                      ],
                    ),
                  ),
                ),

                // Center Wave Banner
                if (_engine.bannerTimer > 0 &&
                    _engine.status == EngineStatus.playing)
                  IgnorePointer(
                    child: Center(
                      child: AnimatedOpacity(
                        duration: const Duration(milliseconds: 200),
                        opacity: (_engine.bannerTimer).clamp(0.0, 1.0),
                        child: Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 24,
                            vertical: 10,
                          ),
                          decoration: BoxDecoration(
                            color: const Color(0xCC060918),
                            borderRadius: BorderRadius.circular(14),
                            border: Border.all(
                              color: _engine.bannerColor,
                              width: 1.8,
                            ),
                          ),
                          child: Text(
                            _engine.bannerText,
                            style: TextStyle(
                              color: _engine.bannerColor,
                              fontSize: 22,
                              fontWeight: FontWeight.w900,
                              letterSpacing: 3,
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),

                // Bottom Tactical Ability Controls (Thumb-Friendly)
                if (_engine.status == EngineStatus.playing)
                  Positioned(
                    right: 16,
                    bottom: 24,
                    child: SafeArea(
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          _buildNovaButton(),
                          const SizedBox(height: 14),
                          _buildDashButton(),
                        ],
                      ),
                    ),
                  ),

                // Roguelite 3-Card Upgrade Overlay
                if (_engine.status == EngineStatus.choosingUpgrade)
                  _buildUpgradeOverlay(),

                // Pause Overlay
                if (_engine.status == EngineStatus.paused) _buildPauseOverlay(),

                // Game Over Overlay
                if (_engine.status == EngineStatus.gameOver)
                  _buildGameOverOverlay(),
              ],
            );
          },
        ),
      ),
    );
  }

  Widget _buildTopHud() {
    final p = _engine.player;
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        // Score & Combo
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                '${_engine.score}',
                style: TextStyle(
                  color: _skin.primary,
                  fontSize: 26,
                  fontWeight: FontWeight.w900,
                  letterSpacing: 1.2,
                ),
              ),
              Row(
                children: [
                  _hudChip(
                    '${_str.waveLabel} ${_engine.wave}',
                    const Color(0xFF94A3B8),
                  ),
                  if (_engine.combo > 1) ...[
                    const SizedBox(width: 6),
                    _hudChip('x${_engine.combo}', _skin.accent),
                  ],
                ],
              ),
            ],
          ),
        ),

        // HP & Shield pips
        Column(
          crossAxisAlignment: CrossAxisAlignment.end,
          children: [
            Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                ...List.generate(
                  p.maxHp,
                  (i) => Padding(
                    padding: const EdgeInsets.only(left: 4),
                    child: Icon(
                      Icons.favorite,
                      size: 18,
                      color: i < p.hp
                          ? const Color(0xFFFF2A54)
                          : const Color(0x33FFFFFF),
                    ),
                  ),
                ),
                const SizedBox(width: 10),
                InkWell(
                  onTap: _togglePause,
                  borderRadius: BorderRadius.circular(10),
                  child: Container(
                    padding: const EdgeInsets.all(6),
                    decoration: BoxDecoration(
                      color: const Color(0x66000000),
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(color: const Color(0x44FFFFFF)),
                    ),
                    child: const Icon(
                      Icons.pause_rounded,
                      color: Colors.white,
                      size: 20,
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 6),
            Row(
              mainAxisSize: MainAxisSize.min,
              children: List.generate(
                p.maxShield,
                (i) => Container(
                  width: 18,
                  height: 5,
                  margin: const EdgeInsets.only(left: 4),
                  decoration: BoxDecoration(
                    borderRadius: BorderRadius.circular(4),
                    color: i < p.shield
                        ? const Color(0xFF4CC9F0)
                        : const Color(0x28FFFFFF),
                  ),
                ),
              ),
            ),
          ],
        ),
      ],
    );
  }

  Widget _hudChip(String text, Color color) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
      decoration: BoxDecoration(
        color: const Color(0x88000000),
        borderRadius: BorderRadius.circular(8),
        border: Border.all(color: color.withAlpha(150)),
      ),
      child: Text(
        text,
        style: TextStyle(
          color: color,
          fontSize: 11,
          fontWeight: FontWeight.w800,
          letterSpacing: 1,
        ),
      ),
    );
  }

  Widget _buildBossBar(EnemyEntity boss) {
    final ratio = (boss.hp / boss.maxHp).clamp(0.0, 1.0);
    final bossName = boss.type == EnemyType.bossSentinel
        ? 'APEX SENTINEL'
        : boss.type == EnemyType.bossHydra
            ? 'CHRONO HYDRA'
            : 'OMEGA CORE';

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
      decoration: BoxDecoration(
        color: const Color(0xAA060918),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: boss.color.withAlpha(180)),
      ),
      child: Column(
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                bossName,
                style: TextStyle(
                  color: boss.color,
                  fontSize: 11,
                  fontWeight: FontWeight.w900,
                  letterSpacing: 2,
                ),
              ),
              Text(
                '${(ratio * 100).round()}%',
                style: const TextStyle(
                  color: Colors.white70,
                  fontSize: 11,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ],
          ),
          const SizedBox(height: 5),
          ClipRRect(
            borderRadius: BorderRadius.circular(6),
            child: LinearProgressIndicator(
              value: ratio,
              minHeight: 7,
              backgroundColor: const Color(0x33FFFFFF),
              valueColor: AlwaysStoppedAnimation<Color>(boss.color),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildDashButton() {
    final ready = _engine.player.canDash;
    final progress = ready
        ? 1.0
        : (1.0 - _engine.player.dashCooldown / _engine.player.maxDashCooldown)
            .clamp(0.0, 1.0);

    return GestureDetector(
      onTap: () => _engine.triggerDash(),
      child: SizedBox(
        width: 68,
        height: 68,
        child: Stack(
          alignment: Alignment.center,
          children: [
            CircularProgressIndicator(
              value: progress,
              strokeWidth: 4,
              backgroundColor: const Color(0x33FFFFFF),
              valueColor: AlwaysStoppedAnimation<Color>(_skin.accent),
            ),
            Container(
              width: 58,
              height: 58,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: ready
                    ? _skin.accent.withAlpha(65)
                    : const Color(0x88060918),
                border: Border.all(
                  color: ready ? _skin.accent : const Color(0x44FFFFFF),
                  width: 1.6,
                ),
              ),
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(
                    Icons.bolt_rounded,
                    color: ready ? Colors.white : Colors.white38,
                    size: 22,
                  ),
                  Text(
                    _str.dashLabel,
                    style: TextStyle(
                      color: ready ? Colors.white : Colors.white38,
                      fontSize: 9,
                      fontWeight: FontWeight.w900,
                      letterSpacing: 1,
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildNovaButton() {
    final ready = _engine.player.canNova;
    final charge = _engine.player.novaCharge.clamp(0.0, 1.0);

    return GestureDetector(
      onTap: () => _engine.triggerNova(),
      child: SizedBox(
        width: 68,
        height: 68,
        child: Stack(
          alignment: Alignment.center,
          children: [
            CircularProgressIndicator(
              value: charge,
              strokeWidth: 4,
              backgroundColor: const Color(0x33FFFFFF),
              valueColor: AlwaysStoppedAnimation<Color>(_skin.primary),
            ),
            Container(
              width: 58,
              height: 58,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: ready
                    ? _skin.primary.withAlpha(80)
                    : const Color(0x88060918),
                border: Border.all(
                  color: ready ? _skin.primary : const Color(0x44FFFFFF),
                  width: ready ? 2.2 : 1.4,
                ),
              ),
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(
                    Icons.flare_rounded,
                    color: ready ? Colors.white : Colors.white38,
                    size: 22,
                  ),
                  Text(
                    ready ? _str.novaLabel : '${(charge * 100).round()}%',
                    style: TextStyle(
                      color: ready ? Colors.white : Colors.white54,
                      fontSize: 9,
                      fontWeight: FontWeight.w900,
                      letterSpacing: 0.8,
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildUpgradeOverlay() {
    return Container(
      color: const Color(0xCC040714),
      padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 32),
      child: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 420),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(
                _str.waveCleared,
                style: TextStyle(
                  color: _skin.primary,
                  fontSize: 13,
                  fontWeight: FontWeight.w800,
                  letterSpacing: 3,
                ),
              ),
              const SizedBox(height: 6),
              Text(
                _str.chooseUpgrade,
                textAlign: TextAlign.center,
                style: const TextStyle(
                  color: Colors.white,
                  fontSize: 22,
                  fontWeight: FontWeight.w900,
                  letterSpacing: 1.2,
                ),
              ),
              const SizedBox(height: 22),
              ..._engine.pendingUpgrades.map((opt) {
                final lvl = _engine.upgradeLevels[opt.type] ?? 0;
                return Padding(
                  padding: const EdgeInsets.only(bottom: 12),
                  child: InkWell(
                    onTap: () => setState(() => _engine.applyUpgrade(opt.type)),
                    borderRadius: BorderRadius.circular(16),
                    child: Container(
                      padding: const EdgeInsets.all(16),
                      decoration: BoxDecoration(
                        color: const Color(0xFF0E1533),
                        borderRadius: BorderRadius.circular(16),
                        border: Border.all(
                          color: opt.color.withAlpha(190),
                          width: 1.6,
                        ),
                      ),
                      child: Row(
                        children: [
                          Container(
                            width: 48,
                            height: 48,
                            alignment: Alignment.center,
                            decoration: BoxDecoration(
                              color: opt.color.withAlpha(40),
                              borderRadius: BorderRadius.circular(12),
                            ),
                            child: Text(
                              opt.iconGlyph,
                              style: const TextStyle(fontSize: 24),
                            ),
                          ),
                          const SizedBox(width: 14),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  children: [
                                    Expanded(
                                      child: Text(
                                        opt.title(widget.profile.language),
                                        style: TextStyle(
                                          color: opt.color,
                                          fontSize: 16,
                                          fontWeight: FontWeight.w900,
                                        ),
                                      ),
                                    ),
                                    if (lvl > 0)
                                      Text(
                                        'LV ${lvl + 1}',
                                        style: const TextStyle(
                                          color: Colors.white70,
                                          fontSize: 11,
                                          fontWeight: FontWeight.w800,
                                        ),
                                      ),
                                  ],
                                ),
                                const SizedBox(height: 4),
                                Text(
                                  opt.desc(widget.profile.language),
                                  style: const TextStyle(
                                    color: Colors.white70,
                                    fontSize: 12.5,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                );
              }),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildPauseOverlay() {
    return Container(
      color: const Color(0xCC040714),
      child: Center(
        child: Container(
          width: 300,
          padding: const EdgeInsets.all(24),
          decoration: BoxDecoration(
            color: const Color(0xFF0E1533),
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: _skin.primary.withAlpha(170)),
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(
                _str.paused,
                style: const TextStyle(
                  color: Colors.white,
                  fontSize: 20,
                  fontWeight: FontWeight.w900,
                  letterSpacing: 2,
                ),
              ),
              const SizedBox(height: 22),
              _overlayButton(_str.resume, _skin.primary, _togglePause),
              const SizedBox(height: 10),
              _overlayButton(_str.restart, _skin.accent, _restart),
              const SizedBox(height: 10),
              _overlayButton(
                _str.quit,
                Colors.white54,
                () => Navigator.of(context).pop(),
                outlined: true,
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildGameOverOverlay() {
    return Container(
      color: const Color(0xD8040714),
      child: Center(
        child: Container(
          width: 330,
          padding: const EdgeInsets.all(24),
          decoration: BoxDecoration(
            color: const Color(0xFF0E1533),
            borderRadius: BorderRadius.circular(22),
            border: Border.all(
              color: _isNewRecord
                  ? const Color(0xFFFFD60A)
                  : const Color(0xFFFF2A54),
              width: 1.8,
            ),
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              if (_isNewRecord)
                Container(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
                  margin: const EdgeInsets.only(bottom: 10),
                  decoration: BoxDecoration(
                    color: const Color(0x33FFD60A),
                    borderRadius: BorderRadius.circular(20),
                    border: Border.all(color: const Color(0xFFFFD60A)),
                  ),
                  child: Text(
                    '🏆 ${_str.newRecord}',
                    style: const TextStyle(
                      color: Color(0xFFFFD60A),
                      fontSize: 12,
                      fontWeight: FontWeight.w900,
                      letterSpacing: 1.4,
                    ),
                  ),
                ),
              Text(
                _str.gameOver,
                style: const TextStyle(
                  color: Colors.white,
                  fontSize: 22,
                  fontWeight: FontWeight.w900,
                  letterSpacing: 2,
                ),
              ),
              const SizedBox(height: 14),
              Text(
                '${_engine.score}',
                style: TextStyle(
                  color: _skin.primary,
                  fontSize: 42,
                  fontWeight: FontWeight.w900,
                ),
              ),
              const SizedBox(height: 16),
              _statRow(_str.runWave, '${_engine.wave}'),
              _statRow(_str.runKills, '${_engine.kills}'),
              _statRow(_str.runMaxCombo, 'x${_engine.maxCombo}'),
              const SizedBox(height: 22),
              _overlayButton(_str.restart, _skin.primary, _restart),
              const SizedBox(height: 10),
              _overlayButton(
                _str.quit,
                Colors.white60,
                () => Navigator.of(context).pop(),
                outlined: true,
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _statRow(String label, String value) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 5),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(label, style: const TextStyle(color: Colors.white70)),
          Text(
            value,
            style: const TextStyle(
              color: Colors.white,
              fontWeight: FontWeight.w800,
            ),
          ),
        ],
      ),
    );
  }

  Widget _overlayButton(
    String label,
    Color color,
    VoidCallback onTap, {
    bool outlined = false,
  }) {
    return SizedBox(
      width: double.infinity,
      child: ElevatedButton(
        onPressed: onTap,
        style: ElevatedButton.styleFrom(
          backgroundColor: outlined ? Colors.transparent : color,
          foregroundColor: outlined ? Colors.white : const Color(0xFF060918),
          padding: const EdgeInsets.symmetric(vertical: 14),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(14),
            side: outlined ? BorderSide(color: color) : BorderSide.none,
          ),
        ),
        child: Text(
          label,
          style: const TextStyle(
            fontWeight: FontWeight.w900,
            letterSpacing: 1.4,
          ),
        ),
      ),
    );
  }
}

import 'package:flutter/material.dart';
import 'package:flutter/scheduler.dart';
import 'package:flutter/services.dart';
import '../game/game_engine.dart';
import '../game/game_painter.dart';
import '../i18n/strings.dart';
import '../models/game_models.dart';
import '../services/audio_service.dart';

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
  int _lastRunCredits = 0;
  final FocusNode _focusNode = FocusNode();
  final Set<LogicalKeyboardKey> _pressedKeys = {};

  AppStrings get _str => AppStrings(widget.profile.language);
  ShipSkin get _skin => ShipSkin.byId(widget.profile.selectedSkin);

  @override
  void initState() {
    super.initState();
    AudioService.instance.configure(
      music: widget.profile.musicEnabled,
      sfx: widget.profile.sfxEnabled,
    );

    _engine = GameEngine(
      mode: widget.mode,
      skin: _skin,
      labLevels: widget.profile.labLevels,
      arenaSize: const Size(400, 800),
      reducedMotion: widget.profile.reducedMotion,
      onHaptic: _handleHaptic,
      onSfx: (sfx) => AudioService.instance.playSfx(sfx),
      onBossMusicChanged: (bossActive) {
        AudioService.instance.playMusic(
          bossActive ? MusicTrack.boss : MusicTrack.synthwave,
        );
      },
    );

    AudioService.instance.playMusic(
      _engine.activeBoss != null ? MusicTrack.boss : MusicTrack.synthwave,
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
      AudioService.instance.stopMusic();
      final summary = _engine.buildSummary();
      _lastRunCredits = summary.creditsEarned;
      widget.onRunComplete(summary).then((isRecord) {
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
      _lastRunCredits = 0;
      _engine.reset();
    });
    AudioService.instance.playMusic(
      _engine.activeBoss != null ? MusicTrack.boss : MusicTrack.synthwave,
    );
  }

  void _togglePause() {
    if (_engine.status == EngineStatus.playing) {
      AudioService.instance.pauseMusic();
      setState(() => _engine.status = EngineStatus.paused);
    } else if (_engine.status == EngineStatus.paused) {
      AudioService.instance.resumeMusic();
      setState(() => _engine.status = EngineStatus.playing);
    }
  }

  @override
  void dispose() {
    AudioService.instance.stopMusic();
    _ticker.dispose();
    _focusNode.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final prim = _skin.dynamicPrimary(_engine.elapsedTime);
    final acc = _skin.dynamicAccent(_engine.elapsedTime);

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
                GestureDetector(
                  behavior: HitTestBehavior.opaque,
                  onPanUpdate: (details) => _engine.moveByDelta(details.delta),
                  onDoubleTap: () => _engine.triggerDash(),
                  child: CustomPaint(
                    painter: GamePainter(_engine),
                    size: Size(constraints.maxWidth, constraints.maxHeight),
                  ),
                ),

                SafeArea(
                  child: Padding(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 14,
                      vertical: 8,
                    ),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        _buildTopHud(prim, acc),
                        if (_engine.activeBoss != null) ...[
                          const SizedBox(height: 10),
                          _buildBossBar(_engine.activeBoss!),
                        ],
                      ],
                    ),
                  ),
                ),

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
                              letterSpacing: 2.5,
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),

                if (_engine.status == EngineStatus.playing)
                  Positioned(
                    right: 16,
                    bottom: 24,
                    child: SafeArea(
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          _buildNovaButton(prim),
                          const SizedBox(height: 14),
                          _buildDashButton(acc),
                        ],
                      ),
                    ),
                  ),

                if (_engine.status == EngineStatus.choosingUpgrade)
                  _buildUpgradeOverlay(prim),

                if (_engine.status == EngineStatus.paused)
                  _buildPauseOverlay(prim, acc),

                if (_engine.status == EngineStatus.gameOver)
                  _buildGameOverOverlay(prim),
              ],
            );
          },
        ),
      ),
    );
  }

  Widget _buildTopHud(Color prim, Color acc) {
    final p = _engine.player;
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                '${_engine.score}',
                style: TextStyle(
                  color: prim,
                  fontSize: 26,
                  fontWeight: FontWeight.w900,
                  letterSpacing: 1.2,
                ),
              ),
              Wrap(
                spacing: 6,
                runSpacing: 4,
                children: [
                  _hudChip(
                    '${_str.waveLabel} ${_engine.wave}',
                    const Color(0xFF94A3B8),
                  ),
                  if (_engine.combo > 1)
                    _hudChip('x${_engine.combo}', acc),
                  if (_engine.isFeverActive)
                    _hudChip('🔥 ${_str.feverLabel}', const Color(0xFFFFD60A)),
                  if (p.overdriveTimer > 0)
                    _hudChip('⚡ OVERDRIVE', const Color(0xFFFFD60A)),
                  if (p.slowMoTimer > 0)
                    _hudChip('⏱️ TIME WARP', const Color(0xFF00F5FF)),
                ],
              ),
            ],
          ),
        ),
        Column(
          crossAxisAlignment: CrossAxisAlignment.end,
          children: [
            Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                ...List.generate(
                  p.maxHp,
                  (i) => Padding(
                    padding: const EdgeInsets.only(left: 3),
                    child: Icon(
                      Icons.favorite,
                      size: 16,
                      color: i < p.hp
                          ? const Color(0xFFFF2A54)
                          : const Color(0x33FFFFFF),
                    ),
                  ),
                ),
                const SizedBox(width: 8),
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
                  width: 17,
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
      padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
      decoration: BoxDecoration(
        color: const Color(0x99000000),
        borderRadius: BorderRadius.circular(8),
        border: Border.all(color: color.withAlpha(165)),
      ),
      child: Text(
        text,
        style: TextStyle(
          color: color,
          fontSize: 10.5,
          fontWeight: FontWeight.w800,
          letterSpacing: 0.8,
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
            : boss.type == EnemyType.bossOmega
                ? 'OMEGA CORE'
                : 'NEBULA EMPEROR';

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

  Widget _buildDashButton(Color acc) {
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
              valueColor: AlwaysStoppedAnimation<Color>(acc),
            ),
            Container(
              width: 58,
              height: 58,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: ready ? acc.withAlpha(68) : const Color(0x88060918),
                border: Border.all(
                  color: ready ? acc : const Color(0x44FFFFFF),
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

  Widget _buildNovaButton(Color prim) {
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
              valueColor: AlwaysStoppedAnimation<Color>(prim),
            ),
            Container(
              width: 58,
              height: 58,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: ready ? prim.withAlpha(82) : const Color(0x88060918),
                border: Border.all(
                  color: ready ? prim : const Color(0x44FFFFFF),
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

  Widget _buildUpgradeOverlay(Color prim) {
    return Container(
      color: const Color(0xCC040714),
      padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 32),
      child: Center(
        child: SingleChildScrollView(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 420),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  _str.waveCleared,
                  style: TextStyle(
                    color: prim,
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
      ),
    );
  }

  Widget _buildPauseOverlay(Color prim, Color acc) {
    return Container(
      color: const Color(0xCC040714),
      child: Center(
        child: Container(
          width: 300,
          padding: const EdgeInsets.all(24),
          decoration: BoxDecoration(
            color: const Color(0xFF0E1533),
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: prim.withAlpha(170)),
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
              _overlayButton(_str.resume, prim, _togglePause),
              const SizedBox(height: 10),
              _overlayButton(_str.restart, acc, _restart),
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

  Widget _buildGameOverOverlay(Color prim) {
    return Container(
      color: const Color(0xD8040714),
      child: Center(
        child: Container(
          width: 335,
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
              const SizedBox(height: 12),
              Text(
                '${_engine.score}',
                style: TextStyle(
                  color: prim,
                  fontSize: 42,
                  fontWeight: FontWeight.w900,
                ),
              ),
              const SizedBox(height: 14),
              _statRow(_str.runWave, '${_engine.wave}'),
              _statRow(_str.runKills, '${_engine.kills}'),
              _statRow(_str.runMaxCombo, 'x${_engine.maxCombo}'),
              _statRow(
                _str.creditsEarned,
                '+$_lastRunCredits 💎',
                highlight: const Color(0xFFFFD60A),
              ),
              const SizedBox(height: 20),
              _overlayButton(_str.restart, prim, _restart),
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

  Widget _statRow(String label, String value, {Color? highlight}) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 5),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(label, style: const TextStyle(color: Colors.white70)),
          Text(
            value,
            style: TextStyle(
              color: highlight ?? Colors.white,
              fontWeight: FontWeight.w900,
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

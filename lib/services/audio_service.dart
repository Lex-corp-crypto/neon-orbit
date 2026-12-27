import 'package:audioplayers/audioplayers.dart';

enum SfxType {
  laser,
  hit,
  explosion,
  dash,
  nova,
  pickup,
  upgrade,
  bossAlert,
  gameOver,
}

enum MusicTrack { none, synthwave, boss }

class AudioService {
  static final AudioService instance = AudioService._();
  AudioService._();

  AudioPlayer? _bgmPlayer;
  final List<AudioPlayer> _sfxPool = [];
  int _sfxCursor = 0;

  bool musicEnabled = true;
  bool sfxEnabled = true;
  MusicTrack _currentTrack = MusicTrack.none;
  DateTime _lastLaserAt = DateTime.fromMillisecondsSinceEpoch(0);
  DateTime _lastHitAt = DateTime.fromMillisecondsSinceEpoch(0);
  DateTime _lastPickupAt = DateTime.fromMillisecondsSinceEpoch(0);

  void configure({required bool music, required bool sfx}) {
    final prevMusic = musicEnabled;
    musicEnabled = music;
    sfxEnabled = sfx;
    if (!musicEnabled && prevMusic) {
      stopMusic();
    } else if (musicEnabled && !prevMusic && _currentTrack != MusicTrack.none) {
      final track = _currentTrack;
      _currentTrack = MusicTrack.none;
      playMusic(track);
    }
  }

  AudioPlayer _ensureBgmPlayer() {
    _bgmPlayer ??= AudioPlayer();
    return _bgmPlayer!;
  }

  AudioPlayer _nextSfxPlayer() {
    if (_sfxPool.length < 6) {
      final p = AudioPlayer();
      _sfxPool.add(p);
      return p;
    }
    _sfxCursor = (_sfxCursor + 1) % _sfxPool.length;
    return _sfxPool[_sfxCursor];
  }

  Future<void> playMusic(MusicTrack track) async {
    if (track == MusicTrack.none) {
      await stopMusic();
      return;
    }
    if (_currentTrack == track && musicEnabled) return;
    _currentTrack = track;
    if (!musicEnabled) return;

    final file = track == MusicTrack.boss
        ? 'audio/bgm_boss.wav'
        : 'audio/bgm_synthwave.wav';
    try {
      final player = _ensureBgmPlayer();
      await player.stop();
      await player.setReleaseMode(ReleaseMode.loop);
      await player.setVolume(track == MusicTrack.boss ? 0.50 : 0.42);
      await player.play(AssetSource(file));
    } catch (_) {
      // Ignore in headless test environments or before first browser gesture
    }
  }

  Future<void> pauseMusic() async {
    try {
      await _bgmPlayer?.pause();
    } catch (_) {}
  }

  Future<void> resumeMusic() async {
    if (!musicEnabled) return;
    try {
      await _bgmPlayer?.resume();
    } catch (_) {}
  }

  Future<void> stopMusic() async {
    _currentTrack = MusicTrack.none;
    try {
      await _bgmPlayer?.stop();
    } catch (_) {}
  }

  void playSfx(SfxType type) {
    if (!sfxEnabled) return;
    final now = DateTime.now();

    // Throttle high-frequency sounds so the mix stays crisp
    if (type == SfxType.laser) {
      if (now.difference(_lastLaserAt).inMilliseconds < 85) return;
      _lastLaserAt = now;
    } else if (type == SfxType.hit) {
      if (now.difference(_lastHitAt).inMilliseconds < 65) return;
      _lastHitAt = now;
    } else if (type == SfxType.pickup) {
      if (now.difference(_lastPickupAt).inMilliseconds < 60) return;
      _lastPickupAt = now;
    }

    late final String asset;
    late final double volume;
    switch (type) {
      case SfxType.laser:
        asset = 'audio/sfx_laser.wav';
        volume = 0.28;
        break;
      case SfxType.hit:
        asset = 'audio/sfx_hit.wav';
        volume = 0.34;
        break;
      case SfxType.explosion:
        asset = 'audio/sfx_explosion.wav';
        volume = 0.52;
        break;
      case SfxType.dash:
        asset = 'audio/sfx_dash.wav';
        volume = 0.50;
        break;
      case SfxType.nova:
        asset = 'audio/sfx_nova.wav';
        volume = 0.72;
        break;
      case SfxType.pickup:
        asset = 'audio/sfx_pickup.wav';
        volume = 0.40;
        break;
      case SfxType.upgrade:
        asset = 'audio/sfx_upgrade.wav';
        volume = 0.62;
        break;
      case SfxType.bossAlert:
        asset = 'audio/sfx_boss_alert.wav';
        volume = 0.58;
        break;
      case SfxType.gameOver:
        asset = 'audio/sfx_gameover.wav';
        volume = 0.55;
        break;
    }

    Future<void>(() async {
      try {
        final player = _nextSfxPlayer();
        await player.stop();
        await player.setReleaseMode(ReleaseMode.stop);
        await player.setVolume(volume);
        await player.play(AssetSource(asset));
      } catch (_) {}
    });
  }
}

import '../models/game_models.dart';

class AppStrings {
  final AppLanguage lang;

  const AppStrings(this.lang);

  bool get isFr => lang == AppLanguage.fr;

  String get appSubtitle => isFr
      ? 'ARCADE CYBERPUNK ROGUELITE • 60 FPS'
      : 'CYBERPUNK ARCADE ROGUELITE • 60 FPS';

  String get play => isFr ? 'LANCER LA MISSION' : 'LAUNCH MISSION';
  String get endlessTitle => isFr ? 'Arcade Infini' : 'Endless Arcade';
  String get endlessSub => isFr
      ? 'Vagues infinies, améliorations roguelite & boss tous les 5 niveaux.'
      : 'Infinite waves, roguelite upgrades & bosses every 5 waves.';

  String get dailyTitle => isFr ? 'Défi Quotidien' : 'Daily Challenge';
  String get dailySub => isFr
      ? 'Même seed mondiale aujourd’hui : prouve ta maîtrise.'
      : 'Same global seed today: prove your mastery.';

  String get bossRushTitle => isFr ? 'Boss Rush' : 'Boss Rush';
  String get bossRushSub => isFr
      ? 'Enchaîne les Titans sans répit avec équipement accéléré.'
      : 'Back-to-back Titan bosses with accelerated upgrades.';

  String get hangar => isFr ? 'Hangar' : 'Hangar';
  String get medals => isFr ? 'Succès' : 'Medals';
  String get settings => isFr ? 'Options' : 'Settings';

  String get bestScore => isFr ? 'RECORD' : 'BEST';
  String get bestWave => isFr ? 'VAGUE MAX' : 'MAX WAVE';
  String get totalKills => isFr ? 'ÉLIMINATIONS' : 'KILLS';

  String get controlsTip => isFr
      ? 'Glisse ton doigt pour piloter • Tir auto • Boutons DASH & EMP NOVA'
      : 'Drag anywhere to fly • Auto-fire • Tap DASH & EMP NOVA';

  String get waveLabel => isFr ? 'VAGUE' : 'WAVE';
  String get scoreLabel => isFr ? 'SCORE' : 'SCORE';
  String get chooseUpgrade =>
      isFr ? 'CHOISIS UNE AMÉLIORATION' : 'CHOOSE AN UPGRADE';
  String get waveCleared => isFr ? 'VAGUE NETTOYÉE !' : 'WAVE CLEARED!';

  String get paused => isFr ? 'MISSION EN PAUSE' : 'MISSION PAUSED';
  String get resume => isFr ? 'REPRENDRE' : 'RESUME';
  String get restart => isFr ? 'REJOUER' : 'RESTART';
  String get quit => isFr ? 'MENU PRINCIPAL' : 'MAIN MENU';

  String get gameOver => isFr ? 'VAISSEAU DÉTRUIT' : 'HULL BREACHED';
  String get newRecord => isFr ? 'NOUVEAU RECORD !' : 'NEW HIGH SCORE!';
  String get runKills => isFr ? 'Ennemis détruits' : 'Enemies destroyed';
  String get runMaxCombo => isFr ? 'Meilleur combo' : 'Peak combo';
  String get runWave => isFr ? 'Vague atteinte' : 'Wave reached';

  String get unlocked => isFr ? 'DÉBLOQUÉ' : 'UNLOCKED';
  String get equipped => isFr ? 'ÉQUIPÉ' : 'EQUIPPED';
  String get equip => isFr ? 'ÉQUIPER' : 'EQUIP';
  String unlockAt(int score) =>
      isFr ? 'Score requis : $score' : 'Requires score: $score';

  String get hapticsLabel => isFr ? 'Vibrations tactiles' : 'Haptic Feedback';
  String get reducedMotionLabel =>
      isFr ? 'Réduire les secousses' : 'Reduced Screen Shake';
  String get languageLabel => isFr ? 'Langue' : 'Language';
  String get close => isFr ? 'Fermer' : 'Close';

  String get bossIncoming => isFr ? 'ALERTE TITAN !' : 'TITAN ALERT!';
  String get novaReady => isFr ? 'NOVA PRÊTE' : 'NOVA READY';
  String get dashLabel => 'DASH';
  String get novaLabel => 'NOVA';
}

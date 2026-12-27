import '../models/game_models.dart';

class AppStrings {
  final AppLanguage lang;

  const AppStrings(this.lang);

  bool get isFr => lang == AppLanguage.fr;

  String get appSubtitle => isFr
      ? 'HYPERDRIVE v2.0 • SYNTHWAVE ROGUELITE 60 FPS'
      : 'HYPERDRIVE v2.0 • SYNTHWAVE ROGUELITE 60 FPS';

  String get play => isFr ? 'LANCER LA MISSION' : 'LAUNCH MISSION';
  String get endlessTitle => isFr ? 'Arcade Infini' : 'Endless Arcade';
  String get endlessSub => isFr
      ? 'Vagues infinies, 10 améliorations roguelite & Titans Boss.'
      : 'Infinite waves, 10 roguelite upgrades & Titan Bosses.';

  String get dailyTitle => isFr ? 'Défi Quotidien' : 'Daily Challenge';
  String get dailySub => isFr
      ? 'Même seed mondiale aujourd’hui : prouve ta maîtrise.'
      : 'Same global seed today: prove your mastery.';

  String get bossRushTitle => isFr ? 'Boss Rush' : 'Boss Rush';
  String get bossRushSub => isFr
      ? 'Enchaîne les 4 Titans sans répit avec équipement accéléré.'
      : 'Back-to-back 4 Titan bosses with accelerated gear.';

  String get hangar => isFr ? 'Hangar (8)' : 'Hangar (8)';
  String get lab => isFr ? 'Labo' : 'Tech Lab';
  String get medals => isFr ? 'Succès' : 'Medals';
  String get settings => isFr ? 'Options Audio & Jeu' : 'Audio & Settings';

  String get bestScore => isFr ? 'RECORD' : 'BEST';
  String get bestWave => isFr ? 'VAGUE MAX' : 'MAX WAVE';
  String get totalKills => isFr ? 'ÉLIMINATIONS' : 'KILLS';

  String get controlsTip => isFr
      ? 'Glisse pour piloter • Tir auto • Double-tap / Boutons DASH & NOVA'
      : 'Drag to fly • Auto-fire • Double-tap / DASH & NOVA buttons';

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
  String get creditsEarned => isFr ? 'Q-Crédits gagnés' : 'Q-Credits earned';

  String get equipped => isFr ? 'ÉQUIPÉ' : 'EQUIPPED';
  String get equip => isFr ? 'ÉQUIPER' : 'EQUIP';
  String get maxed => isFr ? 'MAX' : 'MAXED';
  String buyCredits(int cost) => '💎 $cost';
  String unlockOrBuy(int score, int cost) => isFr
      ? 'Score $score ou 💎 $cost'
      : 'Score $score or 💎 $cost';

  String get musicLabel => isFr ? 'Musique Synthwave' : 'Synthwave Music';
  String get sfxLabel => isFr ? 'Effets sonores (SFX)' : 'Arcade SFX';
  String get hapticsLabel => isFr ? 'Vibrations tactiles' : 'Haptic Feedback';
  String get reducedMotionLabel =>
      isFr ? 'Réduire les secousses' : 'Reduced Screen Shake';

  String get dashLabel => 'DASH';
  String get novaLabel => 'NOVA';
  String get feverLabel => 'HYPER FEVER x2';
}

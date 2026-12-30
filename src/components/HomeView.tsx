import {
  Award,
  BookOpen,
  CalendarDays,
  ChevronRight,
  Coins,
  Flame,
  Gift,
  Grid,
  Heart,
  Play,
  Send,
  Settings,
  Swords,
  Timer,
  Trophy,
  User,
  Zap,
} from 'lucide-react';
import {
  AppScreen,
  CategoryDoc,
  GameMode,
  UserProfile,
} from '../types/quizverse';
import { QUIZVERSE_IMAGES } from '../data/catalog';
import { getDayKey, xpBoundsForLevel } from '../utils/gameMath';
import { DynamicIcon } from './AvatarBadge';

interface HomeViewProps {
  profile: UserProfile;
  categories: CategoryDoc[];
  questionCount: number;
  isSignedIn: boolean;
  onPlayNow: () => void;
  onQuickQuiz: () => void;
  onStartMode: (mode: GameMode) => void;
  onSelectCategoryQuick: (categoryName: string) => void;
  onNavigate: (screen: AppScreen) => void;
  onClaimLoginReward: () => void;
  onOpenSendPrompt: () => void;
}

export function HomeView({
  profile,
  categories,
  questionCount,
  isSignedIn,
  onPlayNow,
  onQuickQuiz,
  onStartMode,
  onSelectCategoryQuick,
  onNavigate,
  onClaimLoginReward,
  onOpenSendPrompt,
}: HomeViewProps) {
  const todayKey = getDayKey();
  const canClaimReward = profile.lastLoginRewardDate !== todayKey;
  const dailyDoneToday = profile.lastDailyDate === todayKey;

  const { currentMin, nextMin } = xpBoundsForLevel(profile.level);
  const xpProgress = Math.max(
    0,
    Math.min(1, (profile.xp - currentMin) / Math.max(1, nextMin - currentMin))
  );

  const modeCards: {
    mode: GameMode;
    title: string;
    detail: string;
    icon: typeof Play;
    accent: string;
  }[] = [
    {
      mode: 'Classic',
      title: 'Classic Mode',
      detail: '10 questions · Balanced pace · Lifelines',
      icon: Play,
      accent: 'from-blue-500 to-indigo-600',
    },
    {
      mode: 'Time Attack',
      title: 'Time Attack',
      detail: '15s speed timer · High combo bonus',
      icon: Timer,
      accent: 'from-sky-400 to-blue-600',
    },
    {
      mode: 'Survival',
      title: 'Survival Mode',
      detail: '3 lives · Endless streak challenge',
      icon: Heart,
      accent: 'from-rose-500 to-purple-600',
    },
    {
      mode: 'Daily Challenge',
      title: 'Daily Challenge',
      detail: dailyDoneToday ? 'Completed today · Replay anytime' : 'Fresh 7-question set · +50% XP',
      icon: CalendarDays,
      accent: 'from-indigo-500 to-purple-600',
    },
    {
      mode: 'Practice',
      title: 'Practice Mode',
      detail: 'Untimed calm run · Learn every answer',
      icon: BookOpen,
      accent: 'from-emerald-500 to-teal-600',
    },
    {
      mode: 'Multiplayer',
      title: 'Multiplayer',
      detail: 'Live room codes · Real player duels',
      icon: Swords,
      accent: 'from-violet-500 to-fuchsia-600',
    },
  ];

  const quickDestinations: {
    screen: AppScreen;
    label: string;
    sub: string;
    icon: typeof Trophy;
  }[] = [
    { screen: 'categories', label: 'Categories', sub: `${categories.length} topics`, icon: Grid },
    { screen: 'leaderboard', label: 'Leaderboard', sub: 'Daily & all-time', icon: Trophy },
    {
      screen: 'achievements',
      label: 'Achievements',
      sub: `${profile.unlockedBadges.length}/12 unlocked`,
      icon: Award,
    },
    { screen: 'profile', label: 'Player Profile', sub: `Level ${profile.level}`, icon: User },
    { screen: 'settings', label: 'Settings', sub: 'Audio & account', icon: Settings },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-28 lg:pb-16 space-y-8 animate-fade-in-up">
      {/* Hero Arena Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-white/12 bg-[#080d1e]">
        <img
          src={QUIZVERSE_IMAGES.heroArena}
          alt="QUIZVERSE neon crystalline arena"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover opacity-70"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#060914] via-[#060914]/88 to-[#060914]/35"
        />

        <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-8 p-6 sm:p-10 lg:p-12 items-center">
          <div className="lg:col-span-7">
            <p className="text-xs sm:text-sm font-semibold text-sky-300">
              {categories.length} categories · {questionCount} questions · 6 game modes
            </p>
            <h1 className="mt-2 font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.06] text-white">
              Enter the <span className="qv-glow-text">QuizVerse</span>
            </h1>
            <p className="mt-3.5 text-sm sm:text-lg text-slate-300 max-w-xl leading-relaxed">
              Race the clock, chain massive combo streaks, unlock badges, duel friends live, and climb real player leaderboards.
            </p>

            <div className="mt-7 flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={onPlayNow}
                className="qv-cta inline-flex min-h-[54px] items-center justify-center gap-2.5 rounded-2xl px-8 py-3.5 text-base font-bold text-white transition-all duration-150 active:scale-[0.98] whitespace-nowrap"
              >
                <Play className="h-5 w-5 fill-current" />
                Play Now
              </button>

              <button
                type="button"
                onClick={onQuickQuiz}
                className="inline-flex min-h-[54px] items-center justify-center gap-2 rounded-2xl border border-white/18 bg-white/[0.06] backdrop-blur-sm px-6 py-3.5 text-base font-semibold text-white transition-colors hover:bg-white/[0.12] whitespace-nowrap"
              >
                <Zap className="h-4 w-4 text-sky-300" />
                Quick Quiz
              </button>

              <button
                type="button"
                onClick={onOpenSendPrompt}
                className="inline-flex min-h-[54px] items-center justify-center gap-2 rounded-2xl border border-purple-400/35 bg-purple-500/12 backdrop-blur-sm px-5 py-3.5 text-base font-semibold text-purple-100 transition-colors hover:bg-purple-500/22 whitespace-nowrap"
              >
                <Send className="h-4 w-4 text-purple-300" />
                Send Prompt
              </button>
            </div>
          </div>

          {/* Player Snapshot Panel inside Hero */}
          <div className="lg:col-span-5 lg:justify-self-end w-full max-w-md rounded-2xl border border-white/12 bg-[#0a1024]/82 backdrop-blur-md p-5 sm:p-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs text-slate-400">
                  {isSignedIn ? 'Synced Player' : 'Guest Mode'}
                </p>
                <p className="font-display text-xl font-bold text-white truncate">
                  {profile.displayName}
                </p>
              </div>
              <div className="text-right tabular-nums">
                <p className="text-xs text-indigo-300 font-semibold">Level {profile.level}</p>
                <p className="text-xs text-slate-400">{profile.xp} XP</p>
              </div>
            </div>

            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full origin-left rounded-full bg-gradient-to-r from-sky-400 via-indigo-400 to-purple-500 transition-transform duration-500"
                style={{ transform: `scaleX(${Math.max(0.04, xpProgress)})` }}
              />
            </div>

            <div className="mt-5 grid grid-cols-3 gap-3 text-center">
              <div className="rounded-xl bg-white/[0.04] py-2.5 px-2">
                <p className="font-display text-lg font-bold text-white tabular-nums">
                  {profile.bestScore}
                </p>
                <p className="text-[11px] text-slate-400">Best Score</p>
              </div>
              <div className="rounded-xl bg-white/[0.04] py-2.5 px-2">
                <p className="font-display text-lg font-bold text-amber-300 tabular-nums">
                  {profile.coins}
                </p>
                <p className="text-[11px] text-slate-400">Coins</p>
              </div>
              <div className="rounded-xl bg-white/[0.04] py-2.5 px-2">
                <p className="font-display text-lg font-bold text-sky-300 tabular-nums">
                  {profile.currentStreak}d
                </p>
                <p className="text-[11px] text-slate-400">Streak</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Daily Login Reward Vault Banner */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 qv-card rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row items-center gap-5">
          <img
            src={QUIZVERSE_IMAGES.dailyChest}
            alt="Daily reward vault cube"
            referrerPolicy="no-referrer"
            className="h-24 w-24 sm:h-28 sm:w-28 rounded-2xl object-cover border border-white/10 shrink-0"
          />
          <div className="flex-1 text-center sm:text-left">
            <p className="text-xs font-semibold text-sky-300">Daily Challenge</p>
            <h2 className="mt-0.5 font-display text-2xl font-bold text-white">
              {dailyDoneToday ? 'Daily run complete' : 'Today’s bonus match awaits'}
            </h2>
            <p className="mt-1 text-sm text-slate-300">
              {dailyDoneToday
                ? `Current streak: ${profile.currentStreak} ${profile.currentStreak === 1 ? 'day' : 'days'}. Replay to sharpen your score.`
                : 'Seven fresh mixed questions with +50% XP and bonus coin rewards.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onStartMode('Daily Challenge')}
            className="qv-cta min-h-[48px] rounded-xl px-5 py-2.5 text-sm font-bold text-white whitespace-nowrap shrink-0 w-full sm:w-auto"
          >
            {dailyDoneToday ? 'Replay Daily' : 'Start Daily'}
          </button>
        </div>

        <div className="lg:col-span-5 qv-card rounded-3xl p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-purple-300">Daily Login Reward</p>
              <h2 className="mt-0.5 font-display text-xl font-bold text-white">
                {canClaimReward ? 'Claim +60 Coins & +40 XP' : 'Reward claimed for today'}
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                {canClaimReward
                  ? 'Tap below to collect your free daily check-in bundle.'
                  : 'Come back tomorrow to claim your next login bonus.'}
              </p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-500/15 text-purple-300 shrink-0">
              <Gift className="h-6 w-6" />
            </div>
          </div>

          <button
            type="button"
            disabled={!canClaimReward}
            onClick={onClaimLoginReward}
            className={`min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition-all ${
              canClaimReward
                ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 hover:from-amber-400 hover:to-orange-400 active:scale-[0.98]'
                : 'bg-white/[0.05] text-slate-400 cursor-default'
            }`}
          >
            <Coins className="h-4 w-4" />
            {canClaimReward ? 'Claim Daily Bonus' : 'Claimed Today'}
          </button>
        </div>
      </section>

      {/* Game Modes Grid */}
      <section>
        <div className="flex items-end justify-between gap-4 mb-5">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Game modes
            </h2>
            <p className="text-sm text-slate-400 mt-0.5">
              Choose your pace, rules, and multiplier.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('categories')}
            className="text-sm font-semibold text-sky-400 hover:text-sky-300 inline-flex items-center gap-1 whitespace-nowrap"
          >
            Custom Setup
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {modeCards.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.mode}
                type="button"
                onClick={() =>
                  item.mode === 'Multiplayer'
                    ? onNavigate('multiplayer')
                    : onStartMode(item.mode)
                }
                className="qv-card group flex items-center gap-4 rounded-2xl p-5 text-left transition-all duration-150 hover:-translate-y-0.5"
              >
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${item.accent} text-white shadow-lg`}
                >
                  <Icon className="h-6 w-6" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-display text-lg font-bold text-white group-hover:text-sky-200 transition-colors">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-400 mt-0.5 truncate">
                    {item.detail}
                  </p>
                </div>
                <ChevronRight className="h-5 w-5 text-slate-500 group-hover:text-sky-300 transition-colors shrink-0" />
              </button>
            );
          })}
        </div>
      </section>

      {/* Featured Categories Strip */}
      <section>
        <div className="flex items-end justify-between gap-4 mb-5">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Categories
            </h2>
            <p className="text-sm text-slate-400 mt-0.5">
              Tap any category to jump straight into a themed round.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('categories')}
            className="text-sm font-semibold text-sky-400 hover:text-sky-300 inline-flex items-center gap-1 whitespace-nowrap"
          >
            View All 10
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
          {categories.slice(0, 10).map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectCategoryQuick(cat.name)}
              className="qv-card group flex flex-col items-start rounded-2xl p-4 text-left transition-all duration-150 hover:-translate-y-0.5"
            >
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${cat.accent} text-white`}
              >
                <DynamicIcon name={cat.icon} className="h-5 w-5" />
              </div>
              <p className="mt-3 font-display text-sm sm:text-[15px] font-bold text-white group-hover:text-sky-200 transition-colors line-clamp-1">
                {cat.name}
              </p>
              <p className="mt-0.5 text-xs text-slate-400 line-clamp-1">
                Play now
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* Quick Destinations Bar */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        {quickDestinations.map((dest) => {
          const Icon = dest.icon;
          return (
            <button
              key={dest.screen}
              type="button"
              onClick={() => onNavigate(dest.screen)}
              className="qv-card flex items-center gap-3 rounded-2xl px-4 py-3.5 text-left transition-colors hover:bg-white/[0.04]"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-300">
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white truncate">{dest.label}</p>
                <p className="text-[11px] text-slate-400 truncate">{dest.sub}</p>
              </div>
            </button>
          );
        })}
      </section>

      {profile.bestCombo >= 3 && (
        <div className="flex items-center justify-center gap-2 text-xs text-slate-400">
          <Flame className="h-4 w-4 text-amber-400" />
          Personal best combo streak: <span className="font-semibold text-white tabular-nums">{profile.bestCombo}x</span>
        </div>
      )}
    </div>
  );
}

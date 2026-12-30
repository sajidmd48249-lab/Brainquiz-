import { Coins, Lock, Sparkles } from 'lucide-react';
import { ACHIEVEMENTS } from '../data/catalog';
import { UserProfile } from '../types/quizverse';
import { DynamicIcon } from './AvatarBadge';

interface AchievementsViewProps {
  profile: UserProfile;
}

export function AchievementsView({ profile }: AchievementsViewProps) {
  const unlockedSet = new Set(profile.unlockedBadges);
  const unlockedCount = unlockedSet.size;

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-28 lg:pb-16 space-y-7 animate-fade-in-up">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            Achievements &amp; badges
          </h1>
          <p className="mt-1 text-sm sm:text-base text-slate-400">
            Hit combo streaks, conquer Expert rounds, and unlock bonus XP &amp; coins.
          </p>
        </div>

        <div className="text-left sm:text-right">
          <p className="font-display text-2xl font-extrabold text-white tabular-nums">
            {unlockedCount} / {ACHIEVEMENTS.length}
          </p>
          <p className="text-xs text-sky-300">Unlocked</p>
        </div>
      </div>

      <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full origin-left rounded-full bg-gradient-to-r from-sky-400 via-indigo-500 to-purple-500 transition-transform duration-500"
          style={{ transform: `scaleX(${unlockedCount / ACHIEVEMENTS.length})` }}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {ACHIEVEMENTS.map((badge) => {
          const isUnlocked = unlockedSet.has(badge.id);
          return (
            <article
              key={badge.id}
              className={`rounded-2xl border p-5 transition-all ${
                isUnlocked
                  ? 'border-indigo-400/45 bg-gradient-to-b from-[#172144] to-[#0f1630]'
                  : 'border-white/8 bg-[#0b1122] opacity-75'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div
                  className={`flex h-12 w-12 items-center justify-center rounded-2xl ${
                    isUnlocked
                      ? 'bg-gradient-to-br from-sky-400 to-purple-600 text-white shadow-lg shadow-indigo-950/60'
                      : 'bg-white/[0.06] text-slate-500'
                  }`}
                >
                  {isUnlocked ? (
                    <DynamicIcon name={badge.icon} className="h-6 w-6" />
                  ) : (
                    <Lock className="h-5 w-5" />
                  )}
                </div>

                <span
                  className={`text-xs font-semibold ${
                    isUnlocked ? 'text-emerald-300' : 'text-slate-500'
                  }`}
                >
                  {isUnlocked ? 'Unlocked' : 'Locked'}
                </span>
              </div>

              <h2 className="mt-4 font-display text-lg font-bold text-white">
                {badge.title}
              </h2>
              <p className="mt-1 text-sm text-slate-400 leading-relaxed">
                {badge.description}
              </p>

              <div className="mt-4 pt-3 border-t border-white/8 flex items-center gap-4 text-xs font-semibold tabular-nums">
                <span className="inline-flex items-center gap-1 text-purple-300">
                  <Sparkles className="h-3.5 w-3.5" />+{badge.rewardXp} XP
                </span>
                <span className="inline-flex items-center gap-1 text-amber-300">
                  <Coins className="h-3.5 w-3.5" />+{badge.rewardCoins}
                </span>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

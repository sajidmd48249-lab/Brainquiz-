import { useState } from 'react';
import { Check, Coins, Flame, Gift, LogIn, Trophy } from 'lucide-react';
import { QuizHistoryItem, UserProfile } from '../types/quizverse';
import { AVATAR_OPTIONS } from '../data/catalog';
import { getDayKey, xpBoundsForLevel } from '../utils/gameMath';
import { AvatarBadge } from './AvatarBadge';

interface ProfileViewProps {
  profile: UserProfile;
  history: QuizHistoryItem[];
  isSignedIn: boolean;
  onSignIn: () => void;
  onSaveProfile: (name: string, avatar: string) => Promise<void>;
  onClaimLoginReward: () => void;
}

export function ProfileView({
  profile,
  history,
  isSignedIn,
  onSignIn,
  onSaveProfile,
  onClaimLoginReward,
}: ProfileViewProps) {
  const [nameInput, setNameInput] = useState(profile.displayName);
  const [selectedAvatar, setSelectedAvatar] = useState(profile.avatar);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const { currentMin, nextMin } = xpBoundsForLevel(profile.level);
  const xpIntoLevel = Math.max(0, profile.xp - currentMin);
  const xpNeeded = Math.max(1, nextMin - currentMin);
  const pct = Math.min(1, xpIntoLevel / xpNeeded);

  const accuracy =
    profile.totalQuestions > 0
      ? Math.round((profile.totalCorrect / profile.totalQuestions) * 100)
      : 0;
  const canClaim = profile.lastLoginRewardDate !== getDayKey();

  const handleSave = async () => {
    const clean = nameInput.trim().slice(0, 40);
    if (!clean) return;
    setSaving(true);
    try {
      await onSaveProfile(clean, selectedAvatar);
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 1800);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-28 lg:pb-16 space-y-6 animate-fade-in-up">
      {/* Player Banner */}
      <section className="qv-card rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <AvatarBadge avatarId={selectedAvatar} size="xl" />
            <div>
              <p className="text-xs font-semibold text-sky-300">
                {isSignedIn ? 'Cloud Synced Profile' : 'Guest Profile (Local)'}
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
                {profile.displayName}
              </h1>
              <p className="mt-0.5 text-sm text-indigo-300 font-semibold tabular-nums">
                Level {profile.level} · {profile.xp} XP
              </p>
            </div>
          </div>

          {!isSignedIn && (
            <button
              type="button"
              onClick={onSignIn}
              className="qv-cta inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold text-white whitespace-nowrap self-start sm:self-auto"
            >
              <LogIn className="h-4 w-4" />
              Sync with Google
            </button>
          )}
        </div>

        {/* XP Bar */}
        <div className="mt-6">
          <div className="flex justify-between text-xs text-slate-400 tabular-nums mb-1.5">
            <span>Progress to Level {profile.level + 1}</span>
            <span>
              {xpIntoLevel} / {xpNeeded} XP
            </span>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full origin-left rounded-full bg-gradient-to-r from-sky-400 via-indigo-500 to-purple-500 transition-transform duration-500"
              style={{ transform: `scaleX(${Math.max(0.03, pct)})` }}
            />
          </div>
        </div>

        {/* Key Stats */}
        <div className="mt-7 pt-6 border-t border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <p className="text-xs text-slate-400">Personal Best</p>
            <p className="mt-1 font-display text-2xl font-bold text-white tabular-nums inline-flex items-center gap-1.5">
              <Trophy className="h-4 w-4 text-amber-300" />
              {profile.bestScore.toLocaleString()}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Coins</p>
            <p className="mt-1 font-display text-2xl font-bold text-amber-300 tabular-nums inline-flex items-center gap-1.5">
              <Coins className="h-4 w-4" />
              {profile.coins}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Accuracy</p>
            <p className="mt-1 font-display text-2xl font-bold text-emerald-300 tabular-nums">
              {accuracy}%
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Best Streak</p>
            <p className="mt-1 font-display text-2xl font-bold text-sky-300 tabular-nums inline-flex items-center gap-1.5">
              <Flame className="h-4 w-4 text-orange-400" />
              {profile.bestStreak}d
            </p>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Customize Identity */}
        <section className="lg:col-span-7 qv-card rounded-3xl p-6 sm:p-8 space-y-5">
          <h2 className="font-display text-xl font-bold text-white">
            Customize player
          </h2>

          <label className="block">
            <span className="text-xs font-semibold text-slate-300">Player Name</span>
            <input
              type="text"
              maxLength={40}
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#0b1228] px-4 py-2.5 text-sm font-medium text-white"
            />
          </label>

          <div>
            <span className="text-xs font-semibold text-slate-300">Select Avatar</span>
            <div className="mt-2.5 grid grid-cols-4 gap-3">
              {AVATAR_OPTIONS.map((av) => (
                <button
                  key={av.id}
                  type="button"
                  onClick={() => setSelectedAvatar(av.id)}
                  className={`flex flex-col items-center gap-1.5 rounded-2xl border p-3 transition-all ${
                    selectedAvatar === av.id
                      ? 'border-sky-400 bg-sky-500/12'
                      : 'border-white/8 bg-white/[0.02] hover:border-white/20'
                  }`}
                >
                  <AvatarBadge avatarId={av.id} size="md" />
                  <span className="text-[11px] font-medium text-slate-300">{av.label}</span>
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            disabled={saving || !nameInput.trim()}
            onClick={handleSave}
            className="qv-cta inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl px-6 py-2.5 text-sm font-bold text-white disabled:opacity-50"
          >
            {savedNotice ? (
              <>
                <Check className="h-4 w-4" />
                Saved
              </>
            ) : saving ? (
              'Saving…'
            ) : (
              'Save Profile'
            )}
          </button>
        </section>

        {/* Daily Login Reward Card */}
        <section className="lg:col-span-5 qv-card rounded-3xl p-6 sm:p-8 flex flex-col justify-between gap-5">
          <div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-300">
              <Gift className="h-6 w-6" />
            </div>
            <h2 className="mt-4 font-display text-xl font-bold text-white">
              Daily Login Reward
            </h2>
            <p className="mt-1.5 text-sm text-slate-300">
              Check in every day for a free stash of 60 coins and 40 bonus XP.
            </p>
          </div>

          <button
            type="button"
            disabled={!canClaim}
            onClick={onClaimLoginReward}
            className={`min-h-[48px] rounded-xl px-5 py-3 text-sm font-bold transition-all ${
              canClaim
                ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 hover:from-amber-400 hover:to-orange-400'
                : 'bg-white/[0.05] text-slate-400 cursor-default'
            }`}
          >
            {canClaim ? 'Claim +60 Coins & +40 XP' : 'Already Claimed Today'}
          </button>
        </section>
      </div>

      {/* Match History */}
      <section className="qv-card rounded-3xl p-6 sm:p-8">
        <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
          Quiz history
        </h2>
        {history.length === 0 ? (
          <p className="mt-3 text-sm text-slate-400">
            Finish your first match to build your history log.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-white/8">
            {history.map((h) => (
              <div key={h.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-white">
                    {h.mode} · {h.category}
                  </p>
                  <p className="text-xs text-slate-400">
                    {h.difficulty} · +{h.xpEarned} XP · +{h.coinsEarned} coins
                  </p>
                </div>
                <div className="text-right tabular-nums">
                  <p className="text-sm font-bold text-sky-300">
                    {h.score.toLocaleString()} pts
                  </p>
                  <p className="text-xs text-slate-400">
                    {h.correctCount} right · {h.accuracy}%
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

import {
  Award,
  CheckCircle2,
  Clock,
  Coins,
  Home,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { QuizResultData } from '../types/quizverse';
import { ACHIEVEMENTS } from '../data/catalog';
import { getPerformanceSummary } from '../utils/gameMath';

interface ResultsViewProps {
  result: QuizResultData;
  onPlayAgain: () => void;
  onGoHome: () => void;
}

export function ResultsView({ result, onPlayAgain, onGoHome }: ResultsViewProps) {
  const summary = getPerformanceSummary(result.accuracy);
  const r = 56;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - result.accuracy / 100);
  const stroke =
    result.accuracy >= 80
      ? '#34d399'
      : result.accuracy >= 50
      ? '#38bdf8'
      : '#fbbf24';

  const unlockedDefs = ACHIEVEMENTS.filter((a) => result.newBadges.includes(a.id));

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 pt-6 sm:pt-10 pb-28 lg:pb-16 space-y-6 animate-fade-in-up">
      <section className="qv-card rounded-3xl p-6 sm:p-10">
        {result.leveledUp && (
          <div className="mb-6 flex items-center justify-center gap-2 rounded-2xl border border-purple-400/40 bg-purple-500/15 py-3 px-4 text-sm font-bold text-purple-100 animate-combo-burst">
            <Sparkles className="h-5 w-5 text-purple-300" />
            Level Up! You reached Level {result.newLevel}
          </div>
        )}

        <div className="flex flex-col md:flex-row items-center gap-8">
          <div className="relative flex h-36 w-36 items-center justify-center shrink-0">
            <svg className="h-36 w-36 -rotate-90" viewBox="0 0 132 132">
              <circle
                cx="66"
                cy="66"
                r={r}
                fill="none"
                stroke="rgba(255,255,255,0.08)"
                strokeWidth="10"
              />
              <circle
                cx="66"
                cy="66"
                r={r}
                fill="none"
                stroke={stroke}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={c}
                strokeDashoffset={offset}
                className="transition-[stroke-dashoffset] duration-700"
              />
            </svg>
            <div className="absolute text-center">
              <p className="font-display text-3xl font-extrabold text-white tabular-nums">
                {result.accuracy}%
              </p>
              <p className="text-[11px] text-slate-400">Accuracy</p>
            </div>
          </div>

          <div className="flex-1 text-center md:text-left">
            <p className="text-xs sm:text-sm font-semibold text-sky-300">
              {result.mode} · {result.category} · {result.difficulty}
            </p>
            <h1 className="mt-1 font-display text-3xl sm:text-4xl font-extrabold text-white">
              {summary.title}
            </h1>
            <p className="mt-1.5 text-sm sm:text-base text-slate-300">
              {summary.tagline}
            </p>
            <div className="mt-4 flex flex-wrap items-baseline justify-center md:justify-start gap-2">
              <span className="font-display text-4xl font-extrabold qv-glow-text tabular-nums">
                {result.score.toLocaleString()}
              </span>
              <span className="text-sm text-slate-400">Total Score</span>
            </div>
          </div>
        </div>

        {/* Result Metrics Grid */}
        <div className="mt-8 pt-7 border-t border-white/10 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          <div>
            <p className="text-xs text-slate-400">Correct</p>
            <p className="mt-1 font-display text-2xl font-bold text-emerald-300 tabular-nums">
              {result.correctCount}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Wrong</p>
            <p className="mt-1 font-display text-2xl font-bold text-rose-300 tabular-nums">
              {result.wrongCount}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Time</p>
            <p className="mt-1 font-display text-2xl font-bold text-white tabular-nums">
              {result.timeTakenSec}s
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Max Combo</p>
            <p className="mt-1 font-display text-2xl font-bold text-sky-300 tabular-nums">
              {result.maxCombo}x
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">XP Earned</p>
            <p className="mt-1 font-display text-2xl font-bold text-purple-300 tabular-nums">
              +{result.xpEarned}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Coins</p>
            <p className="mt-1 font-display text-2xl font-bold text-amber-300 tabular-nums inline-flex items-center gap-1">
              <Coins className="h-4 w-4" />+{result.coinsEarned}
            </p>
          </div>
        </div>

        {unlockedDefs.length > 0 && (
          <div className="mt-6 rounded-2xl border border-amber-400/25 bg-amber-500/10 p-4">
            <p className="text-xs font-bold text-amber-300 mb-2 inline-flex items-center gap-1.5">
              <Award className="h-4 w-4" />
              New Achievements Unlocked
            </p>
            <div className="flex flex-wrap gap-2">
              {unlockedDefs.map((b) => (
                <span
                  key={b.id}
                  className="text-sm font-semibold text-white bg-white/[0.08] rounded-xl px-3 py-1"
                >
                  {b.title}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="mt-8 flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={onPlayAgain}
            className="qv-cta inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl px-7 py-3 text-base font-bold text-white"
          >
            <RotateCcw className="h-4 w-4" />
            Play Again
          </button>
          <button
            type="button"
            onClick={onGoHome}
            className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-7 py-3 text-base font-semibold text-slate-100 hover:bg-white/[0.08]"
          >
            <Home className="h-4 w-4" />
            Return to Home
          </button>
        </div>
      </section>

      {/* Answer Breakdown */}
      <section className="qv-card rounded-3xl p-6 sm:p-8">
        <h2 className="font-display text-2xl font-bold text-white mb-4">
          Match breakdown
        </h2>
        <div className="divide-y divide-white/8">
          {result.answers.map((ans, idx) => (
            <article key={`${ans.question.id}-${idx}`} className="py-4">
              <div className="flex items-start gap-3">
                {ans.isCorrect ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
                ) : ans.timedOut ? (
                  <Clock className="h-5 w-5 text-amber-300 shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="h-5 w-5 text-rose-400 shrink-0 mt-0.5" />
                )}
                <div className="flex-1">
                  <p className="text-xs text-slate-400">
                    Q{idx + 1} · {ans.question.category} · {ans.question.difficulty}
                  </p>
                  <p className="mt-0.5 text-sm sm:text-base font-semibold text-white">
                    {ans.question.prompt}
                  </p>
                  {!ans.isCorrect && (
                    <p className="mt-1 text-xs sm:text-sm text-rose-300">
                      {ans.skipped
                        ? 'Skipped'
                        : ans.timedOut
                        ? 'Timed out'
                        : `Your pick: ${ans.question.options[ans.selectedIndex ?? 0]}`}
                    </p>
                  )}
                  <p className="mt-0.5 text-xs sm:text-sm text-emerald-300 font-medium">
                    Correct: {ans.question.options[ans.question.correctIndex]}
                  </p>
                  <p className="mt-1 text-xs sm:text-sm text-slate-400 leading-relaxed">
                    {ans.question.explanation}
                  </p>
                </div>
                <span className="text-xs font-bold text-slate-300 tabular-nums shrink-0">
                  +{ans.pointsEarned}
                </span>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

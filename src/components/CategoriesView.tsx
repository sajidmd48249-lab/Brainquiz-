import { useState } from 'react';
import { ArrowRight, Clock, Layers } from 'lucide-react';
import {
  ALL_DIFFICULTIES,
  CategoryDoc,
  DifficultyFilter,
  GameMode,
  QuestionDoc,
} from '../types/quizverse';
import { DynamicIcon } from './AvatarBadge';

interface CategoriesViewProps {
  categories: CategoryDoc[];
  questions: QuestionDoc[];
  defaultTimer: 15 | 30;
  onLaunchCustom: (params: {
    category: string;
    difficulty: DifficultyFilter;
    mode: GameMode;
    timerSeconds: 15 | 30;
  }) => void;
}

export function CategoriesView({
  categories,
  questions,
  defaultTimer,
  onLaunchCustom,
}: CategoriesViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [difficulty, setDifficulty] = useState<DifficultyFilter>('Mixed');
  const [mode, setMode] = useState<GameMode>('Classic');
  const [timerSeconds, setTimerSeconds] = useState<15 | 30>(defaultTimer);

  const countFor = (catName: string) =>
    questions.filter((q) => {
      const catOk = catName === 'All' || q.category === catName;
      const diffOk = difficulty === 'Mixed' || q.difficulty === difficulty;
      return catOk && diffOk;
    }).length;

  const selectedCount = countFor(selectedCategory);
  const modes: GameMode[] = ['Classic', 'Time Attack', 'Survival', 'Practice'];
  const difficulties: DifficultyFilter[] = ['Mixed', ...ALL_DIFFICULTIES];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-28 lg:pb-16 space-y-7 animate-fade-in-up">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            Categories &amp; setup
          </h1>
          <p className="mt-1 text-sm sm:text-base text-slate-400">
            Pick a topic, difficulty tier, game mode, and question timer.
          </p>
        </div>

        {/* Difficulty Filter Tabs */}
        <div
          role="group"
          aria-label="Difficulty filter"
          className="inline-flex flex-wrap items-center gap-1 rounded-2xl border border-white/10 bg-[#0d142a] p-1"
        >
          {difficulties.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDifficulty(d)}
              className={`min-h-[38px] rounded-xl px-3.5 py-1.5 text-xs sm:text-sm font-semibold whitespace-nowrap transition-all ${
                difficulty === d
                  ? 'bg-indigo-500 text-white shadow'
                  : 'text-slate-300 hover:text-white hover:bg-white/[0.05]'
              }`}
            >
              {d}
            </button>
          ))}
        </div>
      </div>

      {/* Mode + Timer Controls */}
      <div className="qv-card rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-400 mr-1">Mode</span>
          {modes.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setMode(m);
                if (m === 'Time Attack') setTimerSeconds(15);
              }}
              className={`min-h-[38px] rounded-xl px-3.5 py-1.5 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                mode === m
                  ? 'bg-sky-500/20 border border-sky-400/50 text-sky-200'
                  : 'border border-white/8 bg-white/[0.03] text-slate-300 hover:text-white'
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        {mode !== 'Practice' && mode !== 'Time Attack' && (
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-slate-400" />
            <span className="text-xs font-semibold text-slate-400">Timer</span>
            {([15, 30] as const).map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => setTimerSeconds(sec)}
                className={`min-h-[36px] rounded-lg px-3 py-1 text-xs font-bold tabular-nums transition-colors ${
                  timerSeconds === sec
                    ? 'bg-purple-500 text-white'
                    : 'bg-white/[0.05] text-slate-300 hover:bg-white/[0.1]'
                }`}
              >
                {sec}s
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Category Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => setSelectedCategory('All')}
          className={`flex flex-col text-left rounded-2xl p-5 border transition-all duration-150 ${
            selectedCategory === 'All'
              ? 'border-sky-400/70 bg-[#142044] shadow-lg shadow-sky-950/40'
              : 'border-white/10 bg-[#0d142a] hover:border-white/25'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-purple-600 text-white">
              <Layers className="h-5 w-5" />
            </div>
            <span className="text-xs font-semibold text-slate-300 tabular-nums">
              {countFor('All')} Qs
            </span>
          </div>
          <h2 className="mt-4 font-display text-lg font-bold text-white">
            All Categories Mix
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-slate-400">
            Ultimate blend drawing from every active quiz topic.
          </p>
        </button>

        {categories.map((cat) => {
          const isSelected = selectedCategory === cat.name;
          const cnt = countFor(cat.name);
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.name)}
              className={`flex flex-col text-left rounded-2xl p-5 border transition-all duration-150 ${
                isSelected
                  ? 'border-sky-400/70 bg-[#142044] shadow-lg shadow-sky-950/40'
                  : 'border-white/10 bg-[#0d142a] hover:border-white/25'
              }`}
            >
              <div className="flex items-center justify-between">
                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${cat.accent} text-white`}
                >
                  <DynamicIcon name={cat.icon} className="h-5 w-5" />
                </div>
                <span className="text-xs font-semibold text-slate-300 tabular-nums">
                  {cnt} {cnt === 1 ? 'Q' : 'Qs'}
                </span>
              </div>
              <h2 className="mt-4 font-display text-lg font-bold text-white">
                {cat.name}
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-slate-400 line-clamp-2">
                {cat.description}
              </p>
            </button>
          );
        })}
      </div>

      {/* Bottom Launch Bar */}
      <div className="qv-card rounded-2xl px-5 py-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="text-sm text-slate-300">
          <span className="font-bold text-white">{selectedCategory === 'All' ? 'All Categories' : selectedCategory}</span>
          <span className="mx-2 text-slate-600" aria-hidden="true">·</span>
          <span>{difficulty}</span>
          <span className="mx-2 text-slate-600" aria-hidden="true">·</span>
          <span>{mode}</span>
          <span className="mx-2 text-slate-600" aria-hidden="true">·</span>
          <span className="tabular-nums text-sky-300 font-semibold">{selectedCount} available</span>
        </div>

        <button
          type="button"
          disabled={selectedCount === 0}
          onClick={() =>
            onLaunchCustom({
              category: selectedCategory,
              difficulty,
              mode,
              timerSeconds: mode === 'Time Attack' ? 15 : timerSeconds,
            })
          }
          className="qv-cta inline-flex min-h-[50px] items-center justify-center gap-2 rounded-xl px-7 py-3 text-sm sm:text-base font-bold text-white disabled:opacity-40 whitespace-nowrap"
        >
          Start Match
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

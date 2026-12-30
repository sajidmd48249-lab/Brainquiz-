import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Flame,
  Heart,
  SkipForward,
  Sparkles,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import {
  AnswerSummary,
  QuizConfig,
} from '../types/quizverse';
import { calculateAnswerScore } from '../utils/gameMath';
import {
  playCorrect,
  playLifeline,
  playTick,
  playWrong,
} from '../services/sound';

const LETTERS = ['A', 'B', 'C', 'D'] as const;

interface QuizEngineViewProps {
  config: QuizConfig;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onExit: () => void;
  onFinish: (answers: AnswerSummary[], maxCombo: number, score: number, totalTimeSec: number) => void;
}

export function QuizEngineView({
  config,
  soundEnabled,
  onToggleSound,
  onExit,
  onFinish,
}: QuizEngineViewProps) {
  const { mode, questions, timerSeconds } = config;
  const isPractice = mode === 'Practice';
  const isSurvival = mode === 'Survival';

  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<AnswerSummary[]>([]);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [locked, setLocked] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [lives, setLives] = useState(3);
  const [lastEarned, setLastEarned] = useState(0);
  const [timeLeft, setTimeLeft] = useState<number>(timerSeconds);
  const [totalTimeSec, setTotalTimeSec] = useState(0);
  const [hiddenOptions, setHiddenOptions] = useState<number[]>([]);
  const [fiftyFiftyUsed, setFiftyFiftyUsed] = useState(false);
  const [skipUsed, setSkipUsed] = useState(false);
  const [showExitModal, setShowExitModal] = useState(false);

  const lockRef = useRef(false);
  const soundRef = useRef(soundEnabled);
  soundRef.current = soundEnabled;
  const startTimeRef = useRef(Date.now());

  const currentQuestion = questions[index];

  useEffect(() => {
    setSelectedIndex(null);
    setLocked(false);
    setTimedOut(false);
    setLastEarned(0);
    setHiddenOptions([]);
    setTimeLeft(timerSeconds);
    lockRef.current = false;
    startTimeRef.current = Date.now();
  }, [index, timerSeconds]);

  const finishRound = useCallback(
    (finalAnswers: AnswerSummary[], finalMaxCombo: number, finalScore: number, addedTime: number) => {
      onFinish(finalAnswers, finalMaxCombo, finalScore, totalTimeSec + addedTime);
    },
    [onFinish, totalTimeSec]
  );

  const handleSelectOption = useCallback(
    (optionIdx: number) => {
      if (lockRef.current || showExitModal || hiddenOptions.includes(optionIdx)) return;
      lockRef.current = true;

      const isCorrect = optionIdx === currentQuestion.correctIndex;
      const elapsed = isPractice
        ? Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000))
        : Math.max(1, timerSeconds - timeLeft);

      const nextCombo = isCorrect ? combo + 1 : 0;
      const nextMaxCombo = Math.max(maxCombo, nextCombo);
      const earned = calculateAnswerScore({
        difficulty: currentQuestion.difficulty,
        isCorrect,
        timeRemaining: timeLeft,
        timeLimit: timerSeconds,
        comboAfterAnswer: nextCombo,
        mode,
      });

      setSelectedIndex(optionIdx);
      setLocked(true);
      setTimedOut(false);
      setCombo(nextCombo);
      setMaxCombo(nextMaxCombo);
      setLastEarned(earned);
      setScore((s) => s + earned);
      setTotalTimeSec((t) => t + elapsed);

      if (isCorrect) {
        playCorrect(soundRef.current, nextCombo);
      } else {
        playWrong(soundRef.current);
        if (isSurvival) {
          setLives((l) => Math.max(0, l - 1));
        }
      }

      const record: AnswerSummary = {
        question: currentQuestion,
        selectedIndex: optionIdx,
        isCorrect,
        timedOut: false,
        skipped: false,
        timeTakenSec: elapsed,
        pointsEarned: earned,
      };
      setAnswers((prev) => [...prev, record]);
    },
    [combo, currentQuestion, hiddenOptions, isPractice, isSurvival, maxCombo, mode, showExitModal, timeLeft, timerSeconds]
  );

  const handleTimeout = useCallback(() => {
    if (lockRef.current) return;
    lockRef.current = true;
    setLocked(true);
    setTimedOut(true);
    setSelectedIndex(null);
    setCombo(0);
    setLastEarned(0);
    setTotalTimeSec((t) => t + timerSeconds);
    playWrong(soundRef.current);

    if (isSurvival) {
      setLives((l) => Math.max(0, l - 1));
    }

    const record: AnswerSummary = {
      question: currentQuestion,
      selectedIndex: null,
      isCorrect: false,
      timedOut: true,
      skipped: false,
      timeTakenSec: timerSeconds,
      pointsEarned: 0,
    };
    setAnswers((prev) => [...prev, record]);
  }, [currentQuestion, isSurvival, timerSeconds]);

  // Countdown timer
  useEffect(() => {
    if (isPractice || locked || showExitModal) return;
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          window.setTimeout(() => handleTimeout(), 0);
          return 0;
        }
        const next = prev - 1;
        if (next <= 5 && next > 0) {
          playTick(soundRef.current);
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [handleTimeout, index, isPractice, locked, showExitModal]);

  const handleUseFiftyFifty = () => {
    if (locked || fiftyFiftyUsed) return;
    const wrongIndices = [0, 1, 2, 3].filter(
      (i) => i !== currentQuestion.correctIndex
    );
    const shuffled = [...wrongIndices].sort(() => Math.random() - 0.5);
    setHiddenOptions(shuffled.slice(0, 2));
    setFiftyFiftyUsed(true);
    playLifeline(soundEnabled);
  };

  const handleUseSkip = () => {
    if (locked || skipUsed) return;
    lockRef.current = true;
    setSkipUsed(true);
    playLifeline(soundEnabled);

    const elapsed = isPractice
      ? Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000))
      : Math.max(1, timerSeconds - timeLeft);

    const record: AnswerSummary = {
      question: currentQuestion,
      selectedIndex: null,
      isCorrect: false,
      timedOut: false,
      skipped: true,
      timeTakenSec: elapsed,
      pointsEarned: 0,
    };
    const nextAnswers = [...answers, record];
    if (index + 1 >= questions.length) {
      finishRound(nextAnswers, maxCombo, score, elapsed);
    } else {
      setTotalTimeSec((t) => t + elapsed);
      setAnswers(nextAnswers);
      setIndex((i) => i + 1);
    }
  };

  const handleNext = useCallback(() => {
    if (!locked) return;
    const survivalOver = isSurvival && lives <= 0;
    if (survivalOver || index + 1 >= questions.length) {
      onFinish(answers, maxCombo, score, totalTimeSec);
    } else {
      setIndex((i) => i + 1);
    }
  }, [answers, index, isSurvival, lives, locked, maxCombo, onFinish, questions.length, score, totalTimeSec]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (showExitModal) {
        if (e.key === 'Escape') setShowExitModal(false);
        return;
      }
      if (!locked) {
        const map: Record<string, number> = {
          '1': 0, '2': 1, '3': 2, '4': 3,
          a: 0, b: 1, c: 2, d: 3,
        };
        const hit = map[e.key.toLowerCase()];
        if (hit !== undefined) {
          e.preventDefault();
          handleSelectOption(hit);
        }
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleNext, handleSelectOption, locked, showExitModal]);

  const progressRatio = (index + (locked ? 1 : 0)) / Math.max(1, questions.length);
  const isRight = locked && selectedIndex === currentQuestion.correctIndex;
  const ringR = 22;
  const ringC = 2 * Math.PI * ringR;
  const ringOffset = ringC * (1 - Math.max(0, timeLeft / timerSeconds));
  const timerColor =
    locked
      ? isRight
        ? '#34d399'
        : '#fb7185'
      : timeLeft <= 4
      ? '#fb7185'
      : timeLeft <= 8
      ? '#fbbf24'
      : '#38bdf8';

  const survivalEnded = isSurvival && lives <= 0;
  const isLast = survivalEnded || index + 1 >= questions.length;

  return (
    <div className="min-h-[100dvh] flex flex-col qv-canvas">
      {/* Focused Arena Top HUD */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#060914]/92 backdrop-blur-md pt-safe">
        <div className="mx-auto flex h-14 sm:h-16 max-w-4xl items-center justify-between gap-3 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => setShowExitModal(true)}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-2.5 text-sm font-semibold text-slate-300 hover:bg-white/[0.06] hover:text-white transition-colors whitespace-nowrap"
          >
            <ArrowLeft className="h-4 w-4" />
            Exit
          </button>

          <div className="flex items-center gap-4 text-center">
            <div>
              <p className="text-xs sm:text-sm font-bold text-white tabular-nums">
                {index + 1} / {questions.length}
              </p>
              <p className="text-[11px] text-sky-300 font-medium">{mode}</p>
            </div>
            <div className="h-6 w-px bg-white/10" aria-hidden="true" />
            <div>
              <p className="text-xs sm:text-sm font-bold text-amber-300 tabular-nums">
                {score.toLocaleString()}
              </p>
              <p className="text-[11px] text-slate-400">Score</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isSurvival && (
              <div className="flex items-center gap-1 mr-1" aria-label={`${lives} lives left`}>
                {[0, 1, 2].map((h) => (
                  <Heart
                    key={h}
                    className={`h-4 w-4 transition-all ${
                      h < lives ? 'text-rose-400 fill-rose-400' : 'text-slate-600'
                    }`}
                  />
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={onToggleSound}
              aria-label={soundEnabled ? 'Mute sound' : 'Unmute sound'}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-300 hover:bg-white/[0.08] hover:text-white"
            >
              {soundEnabled ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
            </button>
          </div>
        </div>

        <div className="h-[3px] w-full bg-white/10 overflow-hidden">
          <div
            className="h-full origin-left bg-gradient-to-r from-sky-400 via-indigo-500 to-purple-500 transition-transform duration-300"
            style={{ transform: `scaleX(${progressRatio})` }}
          />
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 sm:px-6 pt-5 sm:pt-8 pb-12">
        {/* Combo & Lifelines Strip */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {combo >= 2 ? (
              <div
                key={combo}
                className="animate-combo-burst inline-flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/15 px-3 py-1.5 text-xs sm:text-sm font-bold text-amber-200 tabular-nums"
              >
                <Flame className="h-4 w-4 text-amber-300" />
                {combo}x Combo
                <span className="text-amber-300/90">
                  ({combo >= 5 ? '2x' : combo >= 3 ? '1.5x' : '1.25x'})
                </span>
              </div>
            ) : (
              <span className="text-xs sm:text-sm font-medium text-slate-400">
                {currentQuestion.category}
                <span className="mx-1.5 text-slate-600" aria-hidden="true">·</span>
                {currentQuestion.difficulty}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={locked || fiftyFiftyUsed}
              onClick={handleUseFiftyFifty}
              className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-all ${
                fiftyFiftyUsed || locked
                  ? 'border-white/6 bg-white/[0.02] text-slate-500 cursor-not-allowed'
                  : 'border-sky-400/35 bg-sky-500/10 text-sky-200 hover:bg-sky-500/20'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              50:50
            </button>
            <button
              type="button"
              disabled={locked || skipUsed}
              onClick={handleUseSkip}
              className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-all ${
                skipUsed || locked
                  ? 'border-white/6 bg-white/[0.02] text-slate-500 cursor-not-allowed'
                  : 'border-purple-400/35 bg-purple-500/10 text-purple-200 hover:bg-purple-500/20'
              }`}
            >
              <SkipForward className="h-3.5 w-3.5" />
              Skip
            </button>
          </div>
        </div>

        {/* Question Card */}
        <section
          key={currentQuestion.id}
          className="qv-card rounded-3xl p-5 sm:p-8 lg:p-10 animate-fade-in-up"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              {combo >= 2 && (
                <p className="text-xs font-semibold text-sky-300 mb-2">
                  {currentQuestion.category} · {currentQuestion.difficulty}
                </p>
              )}
              <h1 className="font-display text-xl sm:text-2xl lg:text-[28px] font-bold leading-snug text-white">
                {currentQuestion.prompt}
              </h1>
            </div>

            {!isPractice && (
              <div className="relative flex h-14 w-14 items-center justify-center shrink-0">
                <svg className="h-14 w-14 -rotate-90" viewBox="0 0 56 56">
                  <circle
                    cx="28"
                    cy="28"
                    r={ringR}
                    fill="none"
                    stroke="rgba(255,255,255,0.1)"
                    strokeWidth="4.5"
                  />
                  <circle
                    cx="28"
                    cy="28"
                    r={ringR}
                    fill="none"
                    stroke={timerColor}
                    strokeWidth="4.5"
                    strokeLinecap="round"
                    strokeDasharray={ringC}
                    strokeDashoffset={ringOffset}
                    className="transition-[stroke-dashoffset,stroke] duration-500 linear"
                  />
                </svg>
                <span
                  className={`absolute font-display text-base font-extrabold tabular-nums ${
                    !locked && timeLeft <= 4
                      ? 'text-rose-400'
                      : !locked && timeLeft <= 8
                      ? 'text-amber-300'
                      : 'text-white'
                  }`}
                >
                  {timeLeft}
                </span>
              </div>
            )}
          </div>

          {currentQuestion.imageUrl && (
            <div className="mt-5 overflow-hidden rounded-2xl border border-white/10 bg-[#060914] max-h-64">
              <img
                src={currentQuestion.imageUrl}
                alt="Question visual"
                referrerPolicy="no-referrer"
                className="w-full max-h-64 object-contain"
              />
            </div>
          )}

          {/* 4 Answer Options */}
          <div className="mt-6 sm:mt-8 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {currentQuestion.options.map((opt, idx) => {
              const hidden = hiddenOptions.includes(idx);
              const isSelected = selectedIndex === idx;
              const isAnswer = idx === currentQuestion.correctIndex;

              let style =
                'border-white/12 bg-[#121a35] text-slate-100 hover:border-sky-400/60 hover:bg-[#182348] active:scale-[0.98]';
              let badge = 'bg-white/[0.08] text-slate-200';

              if (hidden && !locked) {
                style = 'border-white/5 bg-white/[0.015] text-slate-600 opacity-35 pointer-events-none';
                badge = 'bg-white/[0.03] text-slate-600';
              } else if (locked) {
                if (isAnswer) {
                  style = 'border-emerald-400 bg-emerald-500/18 text-emerald-50 shadow-lg shadow-emerald-950/50';
                  badge = 'bg-emerald-400 text-slate-950';
                } else if (isSelected && !isAnswer) {
                  style = 'border-rose-400 bg-rose-500/18 text-rose-50 animate-shake-hard';
                  badge = 'bg-rose-500 text-white';
                } else {
                  style = 'border-white/6 bg-white/[0.02] text-slate-500 opacity-60';
                  badge = 'bg-white/[0.04] text-slate-500';
                }
              }

              return (
                <button
                  key={`${currentQuestion.id}-opt-${idx}`}
                  type="button"
                  disabled={locked || hidden}
                  onClick={() => handleSelectOption(idx)}
                  className={`flex min-h-[62px] items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 text-left transition-all duration-150 ${style}`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-extrabold ${badge}`}>
                      {LETTERS[idx]}
                    </span>
                    <span className="text-sm sm:text-[15px] font-semibold leading-snug">
                      {opt}
                    </span>
                  </div>

                  {locked && isAnswer && <CheckCircle2 className="h-5 w-5 text-emerald-300 shrink-0" />}
                  {locked && isSelected && !isAnswer && <XCircle className="h-5 w-5 text-rose-300 shrink-0" />}
                </button>
              );
            })}
          </div>

          {/* Feedback & Explanation Drawer */}
          {locked && (
            <div
              role="status"
              className={`mt-6 rounded-2xl border p-5 animate-pop-in ${
                isRight
                  ? 'border-emerald-400/35 bg-emerald-500/10'
                  : timedOut
                  ? 'border-amber-400/35 bg-amber-500/10'
                  : 'border-rose-400/35 bg-rose-500/10'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {isRight ? (
                    <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                  ) : timedOut ? (
                    <Clock className="h-5 w-5 text-amber-300" />
                  ) : (
                    <XCircle className="h-5 w-5 text-rose-400" />
                  )}
                  <span className="font-display text-lg font-bold text-white">
                    {isRight
                      ? combo >= 3
                        ? 'Streak locked!'
                        : 'Nice hit!'
                      : timedOut
                      ? 'Out of time'
                      : 'Incorrect'}
                  </span>
                </div>
                {isRight && (
                  <span className="font-display text-sm font-bold text-emerald-300 tabular-nums">
                    +{lastEarned} pts
                  </span>
                )}
              </div>

              <p className="mt-2 text-sm sm:text-[15px] text-slate-200 leading-relaxed">
                {currentQuestion.explanation}
              </p>

              <div className="mt-5 flex items-center justify-between gap-3">
                <span className="hidden sm:inline text-xs text-slate-400">
                  Press Enter for next
                </span>
                <button
                  type="button"
                  onClick={handleNext}
                  className="qv-cta ml-auto inline-flex min-h-[48px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl px-6 py-2.5 text-sm sm:text-base font-bold text-white"
                >
                  {survivalEnded ? 'See Final Score' : isLast ? 'Finish Match' : 'Next Question'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </section>
      </main>

      {showExitModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
        >
          <div className="qv-card w-full max-w-sm rounded-3xl p-6 animate-pop-in">
            <h2 className="font-display text-xl font-bold text-white">Leave match?</h2>
            <p className="mt-2 text-sm text-slate-300">
              Your timer is paused. Leaving now cancels this run without saving XP or score.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowExitModal(false)}
                className="min-h-[44px] rounded-xl border border-white/15 px-4 py-2 text-sm font-semibold text-white hover:bg-white/[0.06]"
              >
                Keep Playing
              </button>
              <button
                type="button"
                onClick={onExit}
                className="min-h-[44px] rounded-xl bg-rose-500 px-4 py-2 text-sm font-bold text-white hover:bg-rose-400"
              >
                Leave Match
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

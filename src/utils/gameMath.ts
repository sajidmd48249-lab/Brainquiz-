import {
  Difficulty,
  DifficultyFilter,
  GameMode,
  QuestionDoc,
  QuizResultData,
  UserProfile,
} from '../types/quizverse';

export function getDayKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getYesterdayKey(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return getDayKey(d);
}

/** ISO week key strictly matching YYYY-W## format for Firestore rules. */
export function getWeekKey(date: Date = new Date()): string {
  const temp = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = temp.getUTCDay() || 7;
  temp.setUTCDate(temp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(temp.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((temp.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${temp.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function levelFromXp(xp: number): number {
  return Math.max(1, Math.floor(Math.sqrt(xp / 100)) + 1);
}

export function xpBoundsForLevel(level: number): { currentMin: number; nextMin: number } {
  const currentMin = (level - 1) * (level - 1) * 100;
  const nextMin = level * level * 100;
  return { currentMin, nextMin };
}

export function basePointsForDifficulty(difficulty: Difficulty): number {
  switch (difficulty) {
    case 'Easy':
      return 100;
    case 'Medium':
      return 150;
    case 'Hard':
      return 200;
    case 'Expert':
      return 280;
  }
}

export function calculateAnswerScore(params: {
  difficulty: Difficulty;
  isCorrect: boolean;
  timeRemaining: number;
  timeLimit: number;
  comboAfterAnswer: number;
  mode: GameMode;
}): number {
  if (!params.isCorrect) return 0;
  const base = basePointsForDifficulty(params.difficulty);
  const speedRatio =
    params.mode === 'Practice' || params.timeLimit <= 0
      ? 0.4
      : Math.max(0, Math.min(1, params.timeRemaining / params.timeLimit));
  const speedBonus = Math.round(speedRatio * 60);
  const comboMultiplier =
    params.comboAfterAnswer >= 5
      ? 2
      : params.comboAfterAnswer >= 3
      ? 1.5
      : params.comboAfterAnswer >= 2
      ? 1.25
      : 1;
  return Math.round((base + speedBonus) * comboMultiplier);
}

export function calculateRewards(params: {
  mode: GameMode;
  correctCount: number;
  accuracy: number;
  maxCombo: number;
  difficulty: DifficultyFilter;
}): { xpEarned: number; coinsEarned: number } {
  const diffBonus =
    params.difficulty === 'Expert'
      ? 1.4
      : params.difficulty === 'Hard'
      ? 1.25
      : params.difficulty === 'Medium'
      ? 1.1
      : 1;

  const modeBonus =
    params.mode === 'Daily Challenge'
      ? 1.5
      : params.mode === 'Time Attack'
      ? 1.2
      : params.mode === 'Survival'
      ? 1.3
      : params.mode === 'Multiplayer'
      ? 1.35
      : params.mode === 'Practice'
      ? 0.7
      : 1;

  const xpEarned = Math.round(
    (params.correctCount * 22 + params.maxCombo * 12 + (params.accuracy === 100 ? 45 : 0)) *
      diffBonus *
      modeBonus
  );
  const coinsEarned = Math.round(
    (params.correctCount * 8 + (params.accuracy >= 80 ? 25 : 10) + params.maxCombo * 4) *
      modeBonus
  );
  return { xpEarned, coinsEarned };
}

export function evaluateNewBadges(
  profile: UserProfile,
  result: Omit<QuizResultData, 'newBadges' | 'leveledUp' | 'newLevel'>,
  nextTotalQuizzes: number,
  nextTotalCorrect: number,
  nextLevel: number,
  nextStreak: number
): string[] {
  const already = new Set(profile.unlockedBadges);
  const unlocked: string[] = [];

  const grant = (id: string, condition: boolean) => {
    if (condition && !already.has(id)) {
      unlocked.push(id);
      already.add(id);
    }
  };

  grant('first_win', nextTotalQuizzes >= 1);
  grant('streak_3', result.maxCombo >= 3);
  grant('streak_7', result.maxCombo >= 7);
  grant('perfect_round', result.totalQuestions >= 5 && result.accuracy === 100);
  grant('speed_demon', result.mode === 'Time Attack' && result.accuracy >= 70);
  grant('survivor', result.mode === 'Survival' && result.correctCount >= 8);
  grant('daily_regular', nextStreak >= 3);
  grant('expert_clear', result.difficulty === 'Expert' && result.accuracy >= 70);
  grant('multiplayer_ace', result.mode === 'Multiplayer');
  grant('quiz_veteran', nextTotalQuizzes >= 10);
  grant('century_club', nextTotalCorrect >= 100);
  grant('level_five', nextLevel >= 5);

  return unlocked;
}

export function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function seededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function pickDailyQuestions(
  pool: QuestionDoc[],
  dayKey: string = getDayKey()
): QuestionDoc[] {
  if (pool.length === 0) return [];
  const rng = seededRng(hashString(`quizverse-daily-${dayKey}`));
  const copy = [...pool];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, Math.min(7, copy.length));
}

export function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export function getPerformanceSummary(accuracy: number): {
  title: string;
  tagline: string;
} {
  if (accuracy === 100) {
    return {
      title: 'Grandmaster Run',
      tagline: 'Absolute perfection. Every single answer locked in.',
    };
  }
  if (accuracy >= 85) {
    return {
      title: 'Arena Dominator',
      tagline: 'Blazing instincts and razor-sharp knowledge.',
    };
  }
  if (accuracy >= 65) {
    return {
      title: 'Strong Contender',
      tagline: 'Great momentum — push for a higher combo next run.',
    };
  }
  if (accuracy >= 45) {
    return {
      title: 'Warming Up',
      tagline: 'Solid effort. Review the missed rounds to level up faster.',
    };
  }
  return {
    title: 'Challenger Rising',
    tagline: 'Every match earns XP. Try Practice Mode or a lower tier.',
  };
}

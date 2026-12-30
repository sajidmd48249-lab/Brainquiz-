export type Difficulty = 'Easy' | 'Medium' | 'Hard' | 'Expert';
export type DifficultyFilter = Difficulty | 'Mixed';

export type GameMode =
  | 'Classic'
  | 'Time Attack'
  | 'Survival'
  | 'Daily Challenge'
  | 'Practice'
  | 'Multiplayer';

export type AppScreen =
  | 'home'
  | 'categories'
  | 'quiz'
  | 'results'
  | 'multiplayer'
  | 'leaderboard'
  | 'achievements'
  | 'profile'
  | 'settings'
  | 'admin';

export interface CategoryDoc {
  id: string;
  name: string;
  description: string;
  icon: string;
  accent: string;
  isActive: boolean;
}

export interface QuestionDoc {
  id: string;
  category: string;
  difficulty: Difficulty;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
  imageUrl: string;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  avatar: string;
  xp: number;
  level: number;
  coins: number;
  totalQuizzes: number;
  totalCorrect: number;
  totalQuestions: number;
  bestScore: number;
  bestCombo: number;
  currentStreak: number;
  bestStreak: number;
  lastDailyDate: string;
  lastLoginRewardDate: string;
  unlockedBadges: string[];
  isBanned: boolean;
}

export interface QuizHistoryItem {
  id: string;
  uid: string;
  mode: GameMode;
  category: string;
  difficulty: DifficultyFilter;
  score: number;
  correctCount: number;
  wrongCount: number;
  accuracy: number;
  timeTakenSec: number;
  xpEarned: number;
  coinsEarned: number;
  maxCombo: number;
  dateISO: string;
}

export interface LeaderboardEntry {
  id: string;
  uid: string;
  displayName: string;
  avatar: string;
  mode: GameMode;
  category: string;
  score: number;
  accuracy: number;
  dayKey: string;
  weekKey: string;
  dateISO: string;
}

export interface AnswerSummary {
  question: QuestionDoc;
  selectedIndex: number | null;
  isCorrect: boolean;
  timedOut: boolean;
  skipped: boolean;
  timeTakenSec: number;
  pointsEarned: number;
}

export interface QuizResultData {
  mode: GameMode;
  category: string;
  difficulty: DifficultyFilter;
  score: number;
  correctCount: number;
  wrongCount: number;
  skippedCount: number;
  totalQuestions: number;
  accuracy: number;
  timeTakenSec: number;
  maxCombo: number;
  xpEarned: number;
  coinsEarned: number;
  leveledUp: boolean;
  newLevel: number;
  newBadges: string[];
  answers: AnswerSummary[];
}

export interface MultiplayerRoom {
  roomId: string;
  hostUid: string;
  category: string;
  difficulty: DifficultyFilter;
  status: 'waiting' | 'playing' | 'finished';
  questionIds: string[];
  currentIndex: number;
  playerCount: number;
}

export interface RoomPlayer {
  uid: string;
  displayName: string;
  avatar: string;
  score: number;
  correctCount: number;
  answeredIndex: number;
  isReady: boolean;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  icon: string;
  rewardXp: number;
  rewardCoins: number;
}

export interface AvatarOption {
  id: string;
  label: string;
  gradient: string;
  symbol: string;
}

export interface QuizConfig {
  mode: GameMode;
  category: string;
  difficulty: DifficultyFilter;
  timerSeconds: 15 | 30;
  questions: QuestionDoc[];
}

export interface PromptSubmission {
  id: string;
  uid: string;
  senderName: string;
  category: string;
  promptText: string;
  status: 'pending' | 'reviewed';
  dateISO: string;
}

export const BOOTSTRAPPED_ADMIN_EMAIL = 'sajidmd48249@gmail.com';
export const ALL_DIFFICULTIES: Difficulty[] = ['Easy', 'Medium', 'Hard', 'Expert'];

import {
  Award,
  Coins,
  Grid,
  Home,
  LogIn,
  ShieldCheck,
  Swords,
  Trophy,
  User as UserIcon,
} from 'lucide-react';
import { AppScreen, UserProfile } from '../types/quizverse';
import { QUIZVERSE_IMAGES } from '../data/catalog';
import { AvatarBadge } from './AvatarBadge';

interface NavbarProps {
  screen: AppScreen;
  onNavigate: (s: AppScreen) => void;
  profile: UserProfile;
  isSignedIn: boolean;
  isAdmin: boolean;
  onSignIn: () => void;
}

export function Navbar({
  screen,
  onNavigate,
  profile,
  isSignedIn,
  isAdmin,
  onSignIn,
}: NavbarProps) {
  const desktopLinks: { id: AppScreen; label: string }[] = [
    { id: 'home', label: 'Arena' },
    { id: 'categories', label: 'Categories' },
    { id: 'multiplayer', label: 'Multiplayer' },
    { id: 'leaderboard', label: 'Ranks' },
    { id: 'achievements', label: 'Badges' },
  ];

  const mobileTabs: { id: AppScreen; label: string; icon: typeof Home }[] = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'categories', label: 'Topics', icon: Grid },
    { id: 'multiplayer', label: 'Duel', icon: Swords },
    { id: 'leaderboard', label: 'Ranks', icon: Trophy },
    { id: 'profile', label: 'Profile', icon: UserIcon },
  ];

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#060914]/88 backdrop-blur-md pt-safe">
        <div className="mx-auto flex h-14 sm:h-16 max-w-7xl items-center justify-between gap-4 sm:gap-8 px-4 sm:px-6 lg:px-8">
          {/* Brand Wordmark */}
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 group"
          >
            <img
              src={QUIZVERSE_IMAGES.logoCrest}
              alt="QUIZVERSE"
              referrerPolicy="no-referrer"
              className="h-8 w-8 rounded-lg object-cover border border-white/15"
            />
            <span className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-white">
              QUIZ<span className="qv-glow-text">VERSE</span>
            </span>
          </button>

          {/* Desktop Nav Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-7 text-sm font-medium"
          >
            {desktopLinks.map((link) => {
              const active = screen === link.id;
              return (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => onNavigate(link.id)}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors ${
                    active ? 'text-white' : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  {link.label}
                  {active && (
                    <span className="absolute inset-x-0 -bottom-[21px] h-[2px] rounded-full bg-gradient-to-r from-sky-400 to-purple-500" />
                  )}
                </button>
              );
            })}
            {isAdmin && (
              <button
                type="button"
                onClick={() => onNavigate('admin')}
                className={`relative py-1 whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors ${
                  screen === 'admin'
                    ? 'text-sky-300'
                    : 'text-sky-400/80 hover:text-sky-300'
                }`}
              >
                <ShieldCheck className="h-4 w-4" />
                Admin
              </button>
            )}
          </nav>

          {/* Right HUD: Coins + Profile / Sign In */}
          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('achievements')}
              aria-label="Coins and achievements"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-amber-400/20 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-200 tabular-nums hover:bg-amber-500/15 transition-colors"
            >
              <Coins className="h-3.5 w-3.5 text-amber-300" />
              {profile.coins}
            </button>

            {isAdmin && (
              <button
                type="button"
                onClick={() => onNavigate('admin')}
                aria-label="Admin Dashboard"
                className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-xl border border-sky-400/25 bg-sky-500/10 text-sky-300"
              >
                <ShieldCheck className="h-4 w-4" />
              </button>
            )}

            {isSignedIn ? (
              <button
                type="button"
                onClick={() => onNavigate('profile')}
                className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] pl-1.5 pr-3 py-1 hover:border-indigo-400/40 transition-colors shrink-0"
              >
                <AvatarBadge avatarId={profile.avatar} size="sm" />
                <div className="hidden sm:block text-left leading-tight">
                  <p className="text-xs font-semibold text-white max-w-[100px] truncate">
                    {profile.displayName}
                  </p>
                  <p className="text-[11px] text-indigo-300 tabular-nums">
                    Lv. {profile.level}
                  </p>
                </div>
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-white/[0.08] border border-white/15 px-3.5 py-1.5 text-xs sm:text-sm font-semibold text-white hover:bg-white/[0.14] transition-colors whitespace-nowrap shrink-0"
              >
                <LogIn className="h-4 w-4" />
                Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-white/10 bg-[#060914]/95 backdrop-blur-md pb-safe"
      >
        <div className="grid grid-cols-5 h-16 items-center">
          {mobileTabs.map((tab) => {
            const Icon = tab.icon;
            const active = screen === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onNavigate(tab.id)}
                className={`flex min-h-[44px] flex-col items-center justify-center gap-1 transition-colors ${
                  active ? 'text-sky-400' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="h-5 w-5" strokeWidth={active ? 2.25 : 1.75} />
                <span className="text-[10px] font-medium leading-none">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}

// Re-export Award for quick checks
export { Award };

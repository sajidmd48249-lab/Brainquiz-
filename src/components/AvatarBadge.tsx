import {
  Award,
  Brain,
  Calculator,
  CalendarDays,
  Clapperboard,
  Compass,
  Cpu,
  Crown,
  Flame,
  FlaskConical,
  Globe2,
  Hexagon,
  Landmark,
  Monitor,
  Moon,
  Orbit,
  Play,
  Shield,
  Sparkles,
  Star,
  Swords,
  Target,
  Timer,
  Trophy,
  Zap,
} from 'lucide-react';
import { AVATAR_OPTIONS } from '../data/catalog';

const ICON_MAP: Record<string, typeof Zap> = {
  Award,
  Brain,
  Calculator,
  CalendarDays,
  Clapperboard,
  Compass,
  Cpu,
  Crown,
  Flame,
  FlaskConical,
  Globe2,
  Hexagon,
  Landmark,
  Monitor,
  Moon,
  Orbit,
  Play,
  Shield,
  Sparkles,
  Star,
  Swords,
  Target,
  Timer,
  Trophy,
  Zap,
};

export function DynamicIcon({
  name,
  className = 'h-5 w-5',
}: {
  name: string;
  className?: string;
}) {
  const Icon = ICON_MAP[name] || Compass;
  return <Icon className={className} />;
}

export function AvatarBadge({
  avatarId,
  size = 'md',
}: {
  avatarId: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}) {
  const preset = AVATAR_OPTIONS.find((a) => a.id === avatarId) || AVATAR_OPTIONS[0];
  const dims =
    size === 'sm'
      ? 'h-8 w-8 rounded-lg'
      : size === 'lg'
      ? 'h-14 w-14 rounded-2xl'
      : size === 'xl'
      ? 'h-20 w-20 rounded-3xl'
      : 'h-10 w-10 rounded-xl';
  const iconSize =
    size === 'sm'
      ? 'h-4 w-4'
      : size === 'lg'
      ? 'h-7 w-7'
      : size === 'xl'
      ? 'h-10 w-10'
      : 'h-5 w-5';

  return (
    <div
      className={`flex ${dims} shrink-0 items-center justify-center bg-gradient-to-br ${preset.gradient} text-white shadow-lg shadow-indigo-950/50`}
    >
      <DynamicIcon name={preset.symbol} className={iconSize} />
    </div>
  );
}

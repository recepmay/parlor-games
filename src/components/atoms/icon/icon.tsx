import {
  Anchor,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpDown,
  Bell,
  Bomb,
  Brain,
  BrickWall,
  Car,
  Check,
  ChevronDown,
  CircleDot,
  Clapperboard,
  Cloud,
  Crosshair,
  Crown,
  Eye,
  Flag,
  Flame,
  Frown,
  Gavel,
  Gem,
  Goal,
  Grid3x3,
  Hand,
  Heart,
  Key,
  Keyboard,
  Landmark,
  Layers,
  Leaf,
  LetterText,
  Lightbulb,
  type LucideIcon,
  Map,
  MapPin,
  MessagesSquare,
  Minus,
  Moon,
  Music,
  PenLine,
  PersonStanding,
  Play,
  Plus,
  Puzzle,
  Rocket,
  RotateCcw,
  Scale,
  ScanSearch,
  Scissors,
  Ship,
  Shovel,
  Shuffle,
  Snowflake,
  Spade,
  Star,
  Store,
  Sun,
  Swords,
  Target,
  Timer,
  Trophy,
  Umbrella,
  Worm,
  X,
  Zap,
} from 'lucide-react';

/** One registry so every icon in the app is named, searchable and swappable. */
export const ICONS = {
  // interface
  back: ArrowLeft,
  ballpark: Target,
  'brand-quiz': Store,
  bullseye: Crosshair,
  capitals: Landmark,
  catapult: Rocket,
  check: Check,
  chevron: ChevronDown,
  'clean-cut': Scissors,
  close: X,
  crown: Crown,
  'dead-stop': Crosshair,
  down: ArrowDown,
  'emoji-cinema': Clapperboard,
  'fill-the-word': PenLine,
  'five-letters': LetterText,
  'flag-quiz': Flag,
  'four-in-a-row': CircleDot,
  'game-2048': Grid3x3,
  hangman: PersonStanding,
  'high-card': Spade,
  hint: Lightbulb,
  'inner-clock': Timer,
  'landmark-pin': MapPin,
  'line-up': ArrowUpDown,
  'map-hunt': Map,
  'memory-grid': Brain,
  minesweeper: Bomb,
  minus: Minus,
  'mole-hole': Shovel,
  next: ArrowRight,
  'owl-run': Eye,
  'penalty-shootout': Goal,
  'pic-anchor': Anchor,
  'pic-bell': Bell,
  'pic-bolt': Zap,
  'pic-cloud': Cloud,
  'pic-crown': Crown,
  'pic-flame': Flame,
  'pic-gem': Gem,
  'pic-heart': Heart,
  'pic-key': Key,
  'pic-leaf': Leaf,
  'pic-moon': Moon,
  'pic-music': Music,
  'pic-snow': Snowflake,
  // memory-grid pictograms
  'pic-star': Star,
  'pic-sun': Sun,
  'pic-umbrella': Umbrella,
  'plate-code': Car,
  play: Play,
  plus: Plus,
  'quick-type': Keyboard,
  restart: RotateCcw,
  'ring-push': Swords,
  'rock-paper-scissors': Hand,
  sad: Frown,
  scramble: Puzzle,
  'sealed-bids': Gavel,
  shuffle: Shuffle,
  'sink-the-fleet': Ship,
  'snake-run': Worm,
  // game tiles
  'tic-tac-toe': Grid3x3,
  'top-answer': MessagesSquare,
  'tower-stack': Layers,
  trophy: Trophy,
  up: ArrowUp,
  'wall-race': BrickWall,
  'which-is-more': Scale,
  'word-hunt': ScanSearch,
} as const satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof ICONS;

export interface IconProps {
  className?: string;
  name: IconName;
  size?: number;
  strokeWidth?: number;
}

/** Decorative by default. Wrap in a labelled control when it carries meaning. */
function Icon({ className, name, size = 20, strokeWidth = 2.25 }: IconProps) {
  const Component = ICONS[name];
  return (
    <Component
      aria-hidden="true"
      className={className}
      focusable="false"
      size={size}
      strokeWidth={strokeWidth}
    />
  );
}

Icon.displayName = 'Icon';

export default Icon;

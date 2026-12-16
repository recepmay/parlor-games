import type { Move } from '@/components/modules/rock-paper-scissors/rock-paper-scissors.logic';

/** Flat, original pictograms for the three throws. */
function Hand({ className, move }: { className?: string; move: Move }) {
  return (
    <svg aria-hidden="true" className={className} focusable="false" viewBox="0 0 120 120">
      {move === 'rock' && (
        <g>
          <path
            d="M26 76 C14 52 28 30 50 26 C72 20 98 32 100 58 C102 84 82 102 56 100 C42 99 32 90 26 76 Z"
            fill="var(--ink-300)"
            stroke="var(--ink-900)"
            strokeLinejoin="round"
            strokeWidth="6"
          />
          <path
            d="M44 40 C54 36 64 38 70 44 M38 62 C46 58 56 60 60 66 M70 70 C78 68 84 72 86 78"
            fill="none"
            stroke="var(--ink-900)"
            strokeLinecap="round"
            strokeWidth="5"
          />
        </g>
      )}
      {move === 'paper' && (
        <g>
          <path
            d="M30 16 H72 L94 38 V100 a6 6 0 0 1 -6 6 H30 a6 6 0 0 1 -6 -6 V22 a6 6 0 0 1 6 -6 Z"
            fill="var(--mist-0)"
            stroke="var(--ink-900)"
            strokeLinejoin="round"
            strokeWidth="6"
          />
          <path
            d="M72 16 V38 H94"
            fill="var(--sun-300)"
            stroke="var(--ink-900)"
            strokeLinejoin="round"
            strokeWidth="6"
          />
          <path
            d="M38 58 H80 M38 74 H80 M38 90 H64"
            fill="none"
            stroke="var(--ink-900)"
            strokeLinecap="round"
            strokeWidth="5"
          />
        </g>
      )}
      {move === 'scissors' && (
        <g>
          <path
            d="M46 62 L78 16"
            fill="none"
            stroke="var(--ink-900)"
            strokeLinecap="round"
            strokeWidth="12"
          />
          <path
            d="M74 62 L42 16"
            fill="none"
            stroke="var(--ink-900)"
            strokeLinecap="round"
            strokeWidth="12"
          />
          <path
            d="M46 62 L78 16"
            fill="none"
            stroke="var(--ink-200)"
            strokeLinecap="round"
            strokeWidth="5"
          />
          <path
            d="M74 62 L42 16"
            fill="none"
            stroke="var(--mist-0)"
            strokeLinecap="round"
            strokeWidth="5"
          />
          <circle
            cx="42"
            cy="86"
            fill="var(--flame-500)"
            r="15"
            stroke="var(--ink-900)"
            strokeWidth="6"
          />
          <circle
            cx="78"
            cy="86"
            fill="var(--flame-500)"
            r="15"
            stroke="var(--ink-900)"
            strokeWidth="6"
          />
          <circle cx="60" cy="58" fill="var(--ink-900)" r="4" />
        </g>
      )}
    </svg>
  );
}

Hand.displayName = 'Hand';

export default Hand;

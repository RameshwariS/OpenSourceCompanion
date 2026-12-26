import { DIFFICULTY_LABEL } from '../constants/difficulty';

// Trail signs use a shape next to the colour, so the level is clear without seeing the colour
const LEVELS = {
  beginner: { style: 'bg-easy-soft text-easy', shape: <circle cx="5" cy="5" r="4" /> },
  intermediate: { style: 'bg-medium-soft text-medium', shape: <rect x="1.5" y="1.5" width="7" height="7" /> },
  advanced: { style: 'bg-hard-soft text-hard', shape: <path d="M5 0 10 5 5 10 0 5Z" /> },
};

export default function DifficultyBadge({ difficulty }) {
  // Anything we don't recognise is unknown. It must never look like a rating.
  const level = LEVELS[difficulty];
  return (
    <span
      title="Estimated from issue labels. Not an official GitHub rating."
      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${level?.style ?? 'bg-sunken text-ink'}`}
    >
      {level && (
        <svg viewBox="0 0 10 10" fill="currentColor" aria-hidden="true" focusable="false" className="h-2 w-2">
          {level.shape}
        </svg>
      )}
      {level ? `${DIFFICULTY_LABEL[difficulty]} trail` : 'Difficulty unknown'}
    </span>
  );
}

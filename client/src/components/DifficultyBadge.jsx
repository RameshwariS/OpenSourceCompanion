import { DIFFICULTY_LABEL } from '../constants/difficulty';

const STYLES = {
  beginner: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
  intermediate: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
  advanced: 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300',
  unknown: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
};

export default function DifficultyBadge({ difficulty }) {
  // Anything we don't recognise is unknown. It must never look like a rating.
  const level = STYLES[difficulty] ? difficulty : 'unknown';
  return (
    <span
      title="Estimated from issue labels. Not an official GitHub rating."
      className={`shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${STYLES[level]}`}
    >
      {level === 'unknown' ? 'Difficulty unknown' : DIFFICULTY_LABEL[level]}
    </span>
  );
}

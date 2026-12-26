import { TRAIL_STEPS } from '../constants/contribution';
import { CheckIcon } from './icons';

/**
 * Trailhead > Base camp > Summit. `reached` is the number of steps done, from trailStepsReached().
 * `detailed` also shows what each step means, for places with more room than a card.
 */
export default function TrailProgress({ reached, detailed = false }) {
  if (reached === null) return null;

  return (
    <ol aria-label="Progress" className="flex">
      {TRAIL_STEPS.map((step, i) => {
        const done = i < reached;
        return (
          <li key={step.name} aria-current={i === reached - 1 ? 'step' : undefined} className="relative flex-1 text-center text-xs">
            {/* From the previous circle to this one, without running over them */}
            {i > 0 && (
              <span aria-hidden="true" className={`absolute right-[calc(50%+0.625rem)] top-2 h-1 w-[calc(100%-1.25rem)] ${done ? 'bg-accent-strong' : 'bg-line'}`} />
            )}
            <span
              aria-hidden="true"
              className={`relative mx-auto flex h-5 w-5 items-center justify-center rounded-full border-2 ${
                done ? 'border-accent-strong bg-accent-strong text-on-accent-strong' : 'border-line-strong bg-surface'
              }`}
            >
              {done && <CheckIcon className="h-3 w-3" />}
            </span>
            <span className={`mt-1 block ${done ? 'font-semibold' : 'text-ink-muted'}`}>{step.name}</span>
            {detailed && <span className="block text-ink-muted">{done ? step.reached : step.meaning}</span>}
            <span className="sr-only">{done ? 'Done' : 'Not yet'}</span>
          </li>
        );
      })}
    </ol>
  );
}

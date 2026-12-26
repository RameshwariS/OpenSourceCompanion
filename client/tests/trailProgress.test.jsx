import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import TrailProgress from '../src/components/TrailProgress';
import { STATUSES, trailStepsReached } from '../src/constants/contribution';

const steps = () =>
  screen.getAllByRole('listitem').map((li) => ({
    name: ['Trailhead', 'Base camp', 'Summit'].find((name) => within(li).queryByText(name)),
    done: Boolean(within(li).queryByText('Done')),
    current: li.getAttribute('aria-current') === 'step',
  }));

describe('trailStepsReached', () => {
  it('knows every status the board uses', () => {
    expect(Object.fromEntries(STATUSES.map((s) => [s.value, trailStepsReached(s.value)]))).toEqual({
      interested: 1,
      planning: 1,
      working: 1,
      pr_opened: 2,
      changes_requested: 2,
      merged: 3,
      closed: null,
    });
  });
});

describe('TrailProgress', () => {
  it('marks the steps that are done and the one someone is at', () => {
    render(<TrailProgress reached={2} />);
    expect(steps()).toEqual([
      { name: 'Trailhead', done: true, current: false },
      { name: 'Base camp', done: true, current: true },
      { name: 'Summit', done: false, current: false },
    ]);
  });

  it('explains the way in plain terms before anything is done', () => {
    render(<TrailProgress reached={0} detailed />);
    expect(steps().every((s) => !s.done && !s.current)).toBe(true);
    for (const text of ['Pick an issue', 'Open a PR', 'Get it merged']) expect(screen.getByText(text)).toBeTruthy();
  });

  it('draws nothing when the progress is not known', () => {
    expect(render(<TrailProgress reached={null} />).container.innerHTML).toBe('');
  });
});

import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import EmptyState from '../src/components/EmptyState';
import PullRequestsPage from '../src/pages/PullRequestsPage';
import { fail, fakeServer, renderApp, USER } from './helpers';

describe('EmptyState', () => {
  it('hides the picture from screen readers and keeps the lines away from the text', () => {
    const { container } = render(<EmptyState title="Nothing here" description="Try again later." />);
    const pictures = [...container.querySelectorAll('svg')];
    expect(pictures).toHaveLength(2); // contour lines and red panda
    expect(pictures.every((svg) => svg.getAttribute('aria-hidden') === 'true')).toBe(true);
    // The lines fill their parent, so the text must not be inside it
    expect(container.querySelector('.stroke-contour').parentElement.textContent).toBe('');
  });

  it('is the main heading where it is the whole page', async () => {
    fakeServer({
      'GET /users/me': { user: USER },
      'GET /pull-requests': fail(400, 'Connect GitHub first', 'GITHUB_NOT_CONNECTED'),
    });
    renderApp(<PullRequestsPage />);
    expect(await screen.findByRole('heading', { level: 1, name: 'Connect GitHub to track your pull requests' })).toBeTruthy();
  });
});

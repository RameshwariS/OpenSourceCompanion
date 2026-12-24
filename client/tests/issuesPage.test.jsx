import { describe, expect, it } from 'vitest';
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import IssuesPage from '../src/pages/IssuesPage';
import { fail, fakeServer, makeIssue, renderApp } from './helpers';

const page = (count, overrides = {}) => {
  const items = Array.from({ length: count }, (_, i) => makeIssue({ number: i + 1 }));
  return {
    items,
    stale: false,
    incomplete: false,
    ...overrides,
    pagination: { page: 1, perPage: 20, totalCount: count, totalAvailable: count, totalPages: 1, totalIsUpperBound: false, ...overrides.pagination },
    pageFilter: { receivedCount: count, hiddenCount: 0, starsUnavailableCount: 0, ...overrides.pageFilter },
  };
};
const open = (url, answer) => {
  const server = fakeServer({ 'GET /users/me': fail(401, 'Please log in'), 'GET /issues': answer });
  return { server, ...renderApp(<IssuesPage />, { path: '/issues', url }) };
};
const query = (router) => Object.fromEntries(new URLSearchParams(router.state.location.search));

describe('IssuesPage: what the counts mean', () => {
  it('shows an exact count when GitHub applied every filter', async () => {
    open('/issues?language=Go', page(2, { pagination: { totalCount: 1234, totalAvailable: 1000, totalPages: 50 } }));
    expect(await screen.findByText('1,234 open issues')).toBeTruthy();
    expect(screen.getByText(/only lets us page through the first 1,000/)).toBeTruthy();
  });

  it('never presents GitHub’s number as the result when we filtered the page ourselves', async () => {
    open(
      '/issues?minStars=1000',
      page(3, {
        pagination: { totalCount: 900, totalAvailable: 900, totalPages: 45, totalIsUpperBound: true },
        pageFilter: { receivedCount: 20, hiddenCount: 17, starsUnavailableCount: 2 },
      }),
    );
    expect(await screen.findByText('Showing 3 of the 20 issues on this page')).toBeTruthy();
    expect(screen.getByText(/GitHub matched 900 issues before the star filter/)).toBeTruthy();
    expect(screen.getByText(/2 issues hidden here because GitHub did not tell us/)).toBeTruthy();
    expect(screen.queryByText('900 open issues')).toBeNull();
    expect(screen.getByText(/GitHub’s pages from before the star filter/)).toBeTruthy();
  });

  it('says when GitHub’s search was incomplete', async () => {
    open('/issues?q=x', page(1, { incomplete: true }));
    expect(await screen.findByText(/some matches may be missing/)).toBeTruthy();
    expect(screen.getByText('1 open issue')).toBeTruthy();
  });
});

describe('IssuesPage: filters live in the URL', () => {
  it('starts with beginner issues, and clearing the filters does not bring them back', async () => {
    const { router, server } = open('/issues', page(1));
    await waitFor(() => expect(query(router)).toEqual({ difficulty: 'beginner' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Clear all' }));
    expect(query(router)).toEqual({});
    expect(await screen.findByText(/No filters: showing all open public issues/)).toBeTruthy();
    await waitFor(() => expect(server.to('GET /issues').at(-1).params).toEqual({}));
  });

  it('removes one filter, goes back to page 1 and keeps the rest', async () => {
    const { router } = open('/issues?difficulty=beginner&language=Go&sort=created&page=3', page(1));
    await userEvent.click(await screen.findByRole('button', { name: 'Remove filter Language: Go' }));
    expect(query(router)).toEqual({ difficulty: 'beginner', sort: 'created' });
  });

  it('works with the browser’s back button, and the form follows', async () => {
    const user = userEvent.setup();
    const { router } = open('/issues?difficulty=beginner', page(1));
    await user.selectOptions(await screen.findByLabelText('Difficulty (estimated)'), 'unknown');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    expect(query(router)).toEqual({ difficulty: 'unknown' });
    expect(screen.getByRole('button', { name: 'Remove filter Difficulty: Unknown' })).toBeTruthy();

    await act(() => router.navigate(-1));
    expect(query(router)).toEqual({ difficulty: 'beginner' });
    expect(screen.getByLabelText('Difficulty (estimated)').value).toBe('beginner');
  });

  it('sorts at once, and a new search keeps the sorting', async () => {
    const user = userEvent.setup();
    const { router, server } = open('/issues?difficulty=beginner&page=4', page(1));
    await user.selectOptions(await screen.findByLabelText('Sort by'), 'comments');
    expect(query(router)).toEqual({ difficulty: 'beginner', sort: 'comments' });
    await waitFor(() => expect(server.to('GET /issues').at(-1).params.sort).toBe('comments'));

    await user.type(screen.getByLabelText('Search issues'), 'typo');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    expect(query(router)).toEqual({ q: 'typo', difficulty: 'beginner', sort: 'comments' });
  });

  it('treats a minimum of 0 stars as no filter', async () => {
    const user = userEvent.setup();
    const { router } = open('/issues?q=x', page(1));
    await user.type(await screen.findByLabelText('Minimum repository stars'), '0');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    expect(query(router)).toEqual({ q: 'x' });
  });

  it('opens “More filters” when one of them is active', async () => {
    open('/issues?org=kubernetes', page(1));
    expect((await screen.findByLabelText('Organization')).closest('details').open).toBe(true);
  });
});

describe('IssuesPage: empty and failed results', () => {
  it('offers the next page when our own filter hid this one', async () => {
    const { router } = open(
      '/issues?minStars=50000',
      page(0, { pagination: { totalCount: 300, totalAvailable: 300, totalPages: 15, totalIsUpperBound: true }, pageFilter: { receivedCount: 20, hiddenCount: 20 } }),
    );
    expect(await screen.findByText('Nothing on this page passed your filters')).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Check the next page' }));
    expect(query(router)).toEqual({ minStars: '50000', page: '2' });
    await userEvent.click(await screen.findByRole('button', { name: 'Remove the star filter' }));
    expect(query(router)).toEqual({});
  });

  it('suggests how to widen a search without matches', async () => {
    const { router } = open('/issues?q=zzz&difficulty=advanced', page(0));
    expect(await screen.findByText('No open issues match these filters')).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Show any difficulty' }));
    expect(query(router)).toEqual({ q: 'zzz' });
  });

  it('shows an error and can try again', async () => {
    let answer = fail(429, 'GitHub rate limit reached');
    open('/issues?q=x', () => answer);
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('GitHub rate limit reached');
    answer = page(1);
    await userEvent.click(within(alert).getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('1 open issue')).toBeTruthy();
  });
});

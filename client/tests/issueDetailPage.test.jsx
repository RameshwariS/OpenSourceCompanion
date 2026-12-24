import { describe, expect, it } from 'vitest';
import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import IssueDetailPage from '../src/pages/IssueDetailPage';
import { fail, fakeServer, makeIssue, renderApp, USER } from './helpers';

const ISSUE = 'GET /issues/acme/rocket/1';
const comment = (id, body) => ({ id, body, author: { login: 'li' }, createdAt: new Date().toISOString() });
const open = (issue, comments = [], more = {}) => {
  const server = fakeServer({ 'GET /users/me': fail(401, 'Please log in'), [ISSUE]: { issue, comments, stale: false }, ...more });
  return { server, ...renderApp(<IssueDetailPage />, { path: '/issues/:owner/:repo/:number', url: '/issues/acme/rocket/1' }) };
};
const readiness = async () => within(await screen.findByRole('region', { name: 'Before you start' }));

describe('IssueDetailPage: before you start', () => {
  it('lists the facts and does not call an unassigned issue available', async () => {
    open(makeIssue());
    const panel = await readiness();
    const facts = Object.fromEntries(panel.getAllByRole('term').map((dt) => [dt.textContent, dt.nextElementSibling.textContent]));
    expect(facts).toMatchObject({ Status: 'Open', 'Assigned to': 'No assignee', 'Repository language': 'Go', Comments: '2' });
    expect(facts['Repository stars']).toMatch(/1\.5k/i);
    expect(panel.getByText(/A missing assignee does not mean nobody is working on it/)).toBeTruthy();
    expect(panel.getByText(/ask the maintainers before you start/)).toBeTruthy();
    expect(panel.getByText('Difficulty unknown')).toBeTruthy();
    expect(panel.getByText(/It has no labels\. This is our estimate/)).toBeTruthy();
  });

  it('names the people who are assigned', async () => {
    open(makeIssue({ assigneesCount: 2, assignees: [{ login: 'li' }, { login: 'sam' }] }));
    const panel = await readiness();
    expect(panel.getByText('@li, @sam')).toBeTruthy();
    expect(panel.getByText(/Someone is already assigned/)).toBeTruthy();
  });

  it('warns about a closed issue', async () => {
    open(makeIssue({ state: 'closed' }));
    expect((await readiness()).getByText(/This issue is closed/)).toBeTruthy();
  });
});

describe('IssueDetailPage: content from GitHub', () => {
  it('renders the description and the comments as safe Markdown', async () => {
    open(makeIssue({ body: '## Steps\n\n<script>window.hacked = true</script>' }), [comment(1, 'Try `npm ci` <img src=x onerror=alert(1)>')]);
    expect(await screen.findByRole('heading', { name: 'Steps', level: 4 })).toBeTruthy();
    expect(screen.getByText('npm ci').tagName).toBe('CODE');
    expect(document.querySelector('article script, article [onerror]')).toBeNull();
  });

  it('folds a very long description until it is wanted', async () => {
    const user = userEvent.setup();
    open(makeIssue({ body: 'log line\n\n'.repeat(1000) }));
    const button = await screen.findByRole('button', { name: 'Show the full description' });
    expect(button.getAttribute('aria-expanded')).toBe('false');
    await user.click(button);
    expect(screen.getByRole('button', { name: 'Show less' }).getAttribute('aria-expanded')).toBe('true');
  });

  it('unfolds it when keyboard focus moves inside', async () => {
    open(makeIssue({ body: `${'text '.repeat(1000)}\n\n[hidden link](https://example.com)` }));
    const link = await screen.findByRole('link', { name: 'hidden link' });
    act(() => link.focus());
    expect(screen.getByRole('button', { name: 'Show less' })).toBeTruthy();
  });

  it('tells apart “no comments” and “could not load them”', async () => {
    open(makeIssue({ commentsCount: 4 }));
    expect(await screen.findByText('We could not load the comments right now.')).toBeTruthy();
  });
});

it('does not carry an AI summary over to the next issue', async () => {
  const { router } = open(makeIssue(), [], {
    'GET /users/me': { user: USER },
    'GET /issues/acme/rocket/2': { issue: makeIssue({ number: 2 }), comments: [], stale: false },
    'GET /ai/status': {
      ready: true,
      key: { configured: true, provider: 'openai', model: 'm', maskedKey: 'sk-…' },
      github: { connected: true, username: 'asha-gh', canConnect: true },
      providers: [],
    },
    'GET /ai/chat': { conversationId: null, messages: [] },
    'POST /ai/issues/acme/rocket/1/summary': { summary: 'Summary of the first issue' },
  });
  const goTo = async (number) => {
    await act(() => router.navigate(`/issues/acme/rocket/${number}`));
    await screen.findByRole('heading', { name: new RegExp(`Issue ${number}`), level: 1 });
  };
  // Visit both first. A cached issue shows up without a loading state, so nothing resets the page in between.
  await screen.findByRole('heading', { name: /Issue 1/, level: 1 });
  await goTo(2);
  await goTo(1);
  await userEvent.click(await screen.findByRole('button', { name: 'Summarize this issue' }));
  expect(await screen.findByText('Summary of the first issue')).toBeTruthy();

  await goTo(2);
  expect(screen.queryByText('Summary of the first issue')).toBeNull();
});

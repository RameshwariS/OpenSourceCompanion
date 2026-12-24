import { describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import IssueAssistant from '../src/components/IssueAssistant';
import { deferred, fail, fakeServer, makeIssue, NETWORK_ERROR, renderApp, USER } from './helpers';

const KEY = { configured: true, provider: 'openai', model: 'gpt-6-luna', maskedKey: 'sk-…abcd' };
const NO_KEY = { configured: false, provider: null, model: null, maskedKey: null };
const GITHUB = { connected: true, username: 'asha-gh', canConnect: true };
const NO_GITHUB = { connected: false, username: null, canConnect: true };
const status = (key, github) => ({ ready: key.configured && github.connected, key, github, providers: [] });

const READY = {
  'GET /users/me': { user: USER },
  'GET /ai/status': status(KEY, GITHUB),
  'GET /ai/chat': { conversationId: null, messages: [] },
};
const SUMMARY = 'POST /ai/issues/acme/rocket/1/summary';
const issue = makeIssue();
const open = (routes) => {
  const server = fakeServer(routes);
  renderApp(<IssueAssistant issue={issue} />);
  return server;
};
const ask = async (user, question) => {
  await user.type(await screen.findByRole('textbox', { name: 'Your question' }), question);
  await waitFor(() => expect(screen.getByRole('button', { name: 'Ask' }).disabled).toBe(false));
  await user.click(screen.getByRole('button', { name: 'Ask' }));
};

describe('IssueAssistant: requirements', () => {
  it('asks guests to sign in and sends no AI request', async () => {
    const server = open({ 'GET /users/me': fail(401, 'Please log in') });
    expect(await screen.findByRole('link', { name: 'Sign in' })).toBeTruthy();
    await waitFor(() => expect(server.to('GET /users/me')).toHaveLength(1));
    expect(server.all.filter((r) => r.endpoint.includes('/ai/'))).toEqual([]);
  });

  it.each([
    ['the provider key', status(NO_KEY, GITHUB), ['Missing', 'Ready'], 'Add a key', '/settings#ai'],
    ['the GitHub account', status(KEY, NO_GITHUB), ['Ready', 'Missing'], 'Connect GitHub', '/api/auth/github/link'],
  ])('when only %s is missing it says so, links to the fix and offers nothing that would fail', async (_, state, expected, link, href) => {
    const server = open({ ...READY, 'GET /ai/status': state });
    const items = within(await screen.findByRole('list', { name: 'AI requirements' })).getAllByRole('listitem');
    expect(items.map((item) => /Missing|Ready/.exec(item.textContent)[0])).toEqual(expected);

    const links = within(screen.getByRole('list', { name: 'AI requirements' })).getAllByRole('link');
    expect(links.map((a) => [a.textContent, a.getAttribute('href')])).toEqual([[link, href]]);
    expect(screen.queryByRole('button', { name: /Summarize|Ask/ })).toBeNull();
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(server.all.filter((r) => r.endpoint.startsWith('POST'))).toEqual([]);
  });

  it('shows both when both are missing', async () => {
    open({ ...READY, 'GET /ai/status': status(NO_KEY, NO_GITHUB) });
    expect(await screen.findByRole('link', { name: 'Add a key' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Connect GitHub' })).toBeTruthy();
  });

  it('does not offer to connect GitHub on a server where that is impossible', async () => {
    open({ ...READY, 'GET /ai/status': status(KEY, { ...NO_GITHUB, canConnect: false }) });
    expect(await screen.findByText(/GitHub sign-in is not set up on this server/)).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Connect GitHub' })).toBeNull();
  });

  it('still shows an earlier conversation after the key was removed', async () => {
    open({
      ...READY,
      'GET /ai/status': status(NO_KEY, GITHUB),
      'GET /ai/chat': { conversationId: 'c1', messages: [{ role: 'user', content: 'Old question' }, { role: 'assistant', content: 'Old answer' }] },
    });
    expect(await screen.findByText('Old answer')).toBeTruthy();
    expect(screen.queryByRole('textbox')).toBeNull();
  });

  it('shows the setup steps again when the server says the key is gone', async () => {
    let current = status(KEY, GITHUB);
    open({
      ...READY,
      'GET /ai/status': () => current,
      [SUMMARY]: () => {
        current = status(NO_KEY, GITHUB);
        return fail(409, 'Add an AI provider key first', 'AI_KEY_MISSING');
      },
    });
    await userEvent.click(await screen.findByRole('button', { name: 'Summarize this issue' }));
    expect(await screen.findByRole('link', { name: 'Add a key' })).toBeTruthy();
  });
});

describe('IssueAssistant: chat', () => {
  it('shows the question and a loading state, then the answer, and keeps the conversation going', async () => {
    const user = userEvent.setup();
    const answer = deferred();
    let reply = () => answer.promise;
    const server = open({ ...READY, 'POST /ai/chat': (request) => reply(request) });

    await ask(user, 'Where do I start?');
    expect((await screen.findByRole('status')).textContent).toContain('Thinking');
    expect(within(screen.getByRole('log')).getByText('Where do I start?')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Asking…' }).disabled).toBe(true);

    answer.resolve({ conversationId: 'c1', answer: 'Read `CONTRIBUTING.md`' });
    expect((await screen.findByText('CONTRIBUTING.md')).tagName).toBe('CODE');
    expect(screen.queryByText(/Thinking/)).toBeNull();
    expect(screen.getByRole('textbox').value).toBe('');

    reply = () => ({ conversationId: 'c1', answer: 'Run the tests' });
    await ask(user, 'And then?');
    expect(await screen.findByText('Run the tests')).toBeTruthy();
    expect(within(screen.getByRole('log')).getAllByRole('listitem')).toHaveLength(4);
    expect(server.to('POST /ai/chat').map((r) => r.body)).toEqual([
      { repoFullName: 'acme/rocket', issueNumber: 1, question: 'Where do I start?' },
      { repoFullName: 'acme/rocket', issueNumber: 1, question: 'And then?', conversationId: 'c1' },
    ]);
  });

  it('continues an earlier conversation', async () => {
    const server = open({
      ...READY,
      'GET /ai/chat': { conversationId: 'c9', messages: [{ role: 'user', content: 'Before' }, { role: 'assistant', content: 'Earlier answer' }] },
      'POST /ai/chat': { conversationId: 'c9', answer: 'New answer' },
    });
    expect(await screen.findByText('Earlier answer')).toBeTruthy();
    expect(server.to('GET /ai/chat')[0].params).toEqual({ repoFullName: 'acme/rocket', issueNumber: 1 });
    await ask(userEvent.setup(), 'More');
    expect(await screen.findByText('New answer')).toBeTruthy();
    expect(screen.getByText('Earlier answer')).toBeTruthy();
    expect(server.to('POST /ai/chat')[0].body.conversationId).toBe('c9');
  });

  it('sends one request for a double Enter', async () => {
    const answer = deferred();
    const server = open({ ...READY, 'POST /ai/chat': () => answer.promise });
    const box = await screen.findByRole('textbox', { name: 'Your question' });
    await userEvent.type(box, 'Hello');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Ask' }).disabled).toBe(false));

    // Two submits in the same tick: React has not disabled the button yet
    box.form.requestSubmit();
    box.form.requestSubmit();
    await screen.findByRole('status');
    answer.resolve({ conversationId: 'c1', answer: 'Hi' });
    await screen.findByText('Hi');
    expect(server.to('POST /ai/chat')).toHaveLength(1);
  });

  it.each([
    ['a provider rate limit', fail(429, 'Quota used up', 'AI_QUOTA'), /rate limit or quota is used up/, null],
    ['a slow provider', fail(504, 'Something went wrong', 'AI_TIMEOUT'), /took too long to answer/, null],
    ['a broken provider', fail(502, 'Something went wrong', 'AI_PROVIDER_DOWN'), /having problems right now/, null],
    ['a rejected key', fail(400, 'Your key was rejected', 'AI_INVALID_KEY'), /Your key was rejected/, 'Open AI settings'],
    ['a retired model', fail(400, 'This model does not exist', 'AI_INVALID_MODEL'), /This model does not exist/, 'Open AI settings'],
    ['an expired GitHub login', fail(409, 'Connect GitHub again', 'GITHUB_RECONNECT'), /Connect GitHub again/, 'Connect GitHub'],
    ['our own rate limit', fail(429, 'Too many AI requests'), /Too many AI requests/, null],
    ['no network', NETWORK_ERROR, /Cannot reach the server/, null],
  ])('after %s it explains the problem and keeps the question and the history', async (_, failure, message, fix) => {
    const user = userEvent.setup();
    let result = failure;
    open({
      ...READY,
      'GET /ai/chat': { conversationId: 'c1', messages: [{ role: 'user', content: 'Before' }, { role: 'assistant', content: 'Earlier answer' }] },
      'POST /ai/chat': () => result,
    });
    await ask(user, 'My question');

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toMatch(message);
    expect(within(alert).queryByRole('link')?.textContent ?? null).toBe(fix);
    expect(screen.getByRole('textbox').value).toBe('My question');
    expect(screen.getByText('Earlier answer')).toBeTruthy();
    expect(within(screen.getByRole('log')).queryByText('My question')).toBeNull(); // not shown as if it had been answered

    result = { conversationId: 'c1', answer: 'Second try worked' };
    await user.click(screen.getByRole('button', { name: 'Ask' }));
    expect(await screen.findByText('Second try worked')).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('clears the error as soon as the question is edited', async () => {
    const user = userEvent.setup();
    open({ ...READY, 'POST /ai/chat': NETWORK_ERROR });
    await ask(user, 'Hi');
    await screen.findByRole('alert');
    await user.type(screen.getByRole('textbox'), '!');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('says so when earlier messages can not be loaded', async () => {
    open({ ...READY, 'GET /ai/chat': fail(500, 'Something went wrong') });
    expect((await screen.findByRole('alert')).textContent).toMatch(/could not load your earlier messages/);
  });
});

describe('IssueAssistant: summary', () => {
  it('sends one request for a double click and renders the answer as Markdown', async () => {
    const answer = deferred();
    const server = open({ ...READY, [SUMMARY]: () => answer.promise });
    const button = await screen.findByRole('button', { name: 'Summarize this issue' });
    button.click();
    button.click();
    expect((await screen.findByRole('button', { name: 'Summarizing…' })).disabled).toBe(true);
    answer.resolve({ summary: '**Fix** the parser <script>window.hacked = true</script>' });
    expect((await screen.findByText('Fix')).tagName).toBe('STRONG');
    expect(document.querySelector('script')).toBeNull();
    expect(server.to(SUMMARY)).toHaveLength(1);
  });

  it('shows a failure and can be tried again', async () => {
    let result = fail(504, 'Something went wrong', 'AI_TIMEOUT');
    open({ ...READY, [SUMMARY]: () => result });
    await userEvent.click(await screen.findByRole('button', { name: 'Summarize this issue' }));
    expect((await screen.findByRole('alert')).textContent).toMatch(/took too long/);
    result = { summary: 'All good' };
    await userEvent.click(screen.getByRole('button', { name: 'Summarize this issue' }));
    expect(await screen.findByText('All good')).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });
});

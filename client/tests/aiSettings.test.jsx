import { describe, expect, it } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AISettings from '../src/components/AISettings';
import { fail, fakeServer, renderApp, USER } from './helpers';

const PROVIDERS = [
  { id: 'openai', defaultModel: 'default-openai' },
  { id: 'gemini', defaultModel: 'default-gemini' },
  { id: 'anthropic', defaultModel: 'default-anthropic' },
];
const state = (configured, connected) => ({
  ready: configured && connected,
  key: configured
    ? { configured, provider: 'gemini', model: 'default-gemini', maskedKey: 'AI…wxyz' }
    : { configured, provider: null, model: null, maskedKey: null },
  github: { connected, username: connected ? 'asha-gh' : null, canConnect: true },
  providers: PROVIDERS,
});
const open = (routes) => {
  const server = fakeServer({ 'GET /users/me': { user: USER }, ...routes });
  renderApp(<AISettings />);
  return server;
};

describe('AISettings', () => {
  it('saves a key, forgets it in the form, and shows what is still missing', async () => {
    const user = userEvent.setup();
    let current = state(false, false);
    const server = open({
      'GET /ai/status': () => current,
      'PUT /ai/key': () => {
        current = state(true, false);
        return current.key;
      },
    });
    await screen.findByRole('list', { name: 'AI requirements' });
    await user.selectOptions(screen.getByLabelText('Provider'), 'gemini');
    expect(screen.getByLabelText('Model (optional)').placeholder).toBe('Default: default-gemini');
    await user.type(screen.getByLabelText('API key'), 'test-key-not-real');
    await user.click(screen.getByRole('button', { name: 'Validate and save' }));

    expect(await screen.findByText('Key checked and saved.')).toBeTruthy();
    expect(server.to('PUT /ai/key')[0].body).toEqual({ provider: 'gemini', apiKey: 'test-key-not-real' });
    expect(screen.getByLabelText('API key').value).toBe('');
    expect(await screen.findByText(/AI…wxyz/)).toBeTruthy();
    const items = within(screen.getByRole('list', { name: 'AI requirements' })).getAllByRole('listitem');
    expect(items.map((item) => /Missing|Ready/.exec(item.textContent)[0])).toEqual(['Ready', 'Missing']);
    expect(screen.queryByText(/You are all set/)).toBeNull();
  });

  it('shows why a key was refused and keeps it in the form', async () => {
    open({ 'GET /ai/status': state(false, true), 'PUT /ai/key': fail(400, 'OpenAI rejected this API key', 'AI_INVALID_KEY') });
    await userEvent.type(await screen.findByLabelText('API key'), 'wrong-key');
    await userEvent.click(screen.getByRole('button', { name: 'Validate and save' }));
    expect((await screen.findByRole('alert')).textContent).toBe('OpenAI rejected this API key');
    expect(screen.getByLabelText('API key').value).toBe('wrong-key');
  });

  it('removes the key', async () => {
    let current = state(true, true);
    const server = open({
      'GET /ai/status': () => current,
      'DELETE /ai/key': () => {
        current = state(false, true);
        return { configured: false };
      },
    });
    expect(await screen.findByText(/You are all set/)).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Remove key' }));
    expect(await screen.findByText('Key removed.')).toBeTruthy();
    expect(server.to('DELETE /ai/key')).toHaveLength(1);
    expect(screen.queryByText(/You are all set/)).toBeNull();
  });
});

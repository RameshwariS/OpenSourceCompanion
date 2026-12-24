import { AxiosError } from 'axios';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { api } from '../src/api/client';
import { AuthProvider } from '../src/context/AuthContext';
import { ToastProvider } from '../src/context/ToastContext';

export const USER = { id: 'u1', name: 'Asha', username: 'asha', skills: ['Go'], role: 'contributor' };

/** What an endpoint answers when it fails the way our server does. */
export const fail = (status, message, code) => ({ status, error: { success: false, message, ...(code && { code }) } });
export const NETWORK_ERROR = Symbol('network error');

/** A promise the test settles itself, to look at the page while a request is still running. */
export function deferred() {
  let resolve;
  const promise = new Promise((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

/**
 * Replaces the network, and nothing else: API functions, hooks and components are the real ones.
 * `routes` maps "METHOD /path" to the `data` to answer with, or to a function of the request.
 * Every request is recorded. One without a route fails the way an unreachable server does.
 */
export function fakeServer(routes) {
  const requests = [];
  api.defaults.adapter = async (config) => {
    const request = {
      endpoint: `${config.method.toUpperCase()} ${config.url}`,
      params: config.params,
      body: config.data ? JSON.parse(config.data) : undefined,
    };
    requests.push(request);
    const route = routes[request.endpoint];
    const result = await (typeof route === 'function' ? route(request) : route);
    if (result === undefined || result === NETWORK_ERROR) throw new AxiosError('Network Error', 'ERR_NETWORK', config, {});

    const status = result?.error ? result.status : 200;
    const response = { status, data: result?.error ?? { success: true, data: result }, headers: {}, config };
    if (status >= 400) throw new AxiosError('Request failed', 'ERR_BAD_REQUEST', config, {}, response);
    return response;
  };
  return {
    to: (endpoint) => requests.filter((r) => r.endpoint === endpoint),
    all: requests,
  };
}

/** Renders inside the app's providers. Returns the router too, to check the URL or go back. */
export function renderApp(element, { path = '*', url = '/' } = {}) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const router = createMemoryRouter([{ path, element }], { initialEntries: [url] });
  const view = render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AuthProvider>
          <RouterProvider router={router} />
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>,
  );
  return { ...view, router, queryClient };
}

export function makeIssue(overrides = {}) {
  const number = overrides.number ?? 1;
  return {
    githubId: 1000 + number,
    number,
    title: `Issue ${number}`,
    body: 'Something is wrong',
    owner: 'acme',
    repoName: 'rocket',
    repoFullName: 'acme/rocket',
    htmlUrl: `https://github.com/acme/rocket/issues/${number}`,
    state: 'open',
    labels: [],
    author: { login: 'maria', avatarUrl: null },
    assignees: [],
    assigneesCount: 0,
    commentsCount: 2,
    language: 'Go',
    stars: 1500,
    difficulty: 'unknown',
    difficultyReason: 'It has no labels',
    createdAt: new Date(Date.now() - 5 * 86_400_000).toISOString(),
    updatedAt: new Date(Date.now() - 86_400_000).toISOString(),
    bookmarkId: null,
    contribution: null,
    ...overrides,
  };
}

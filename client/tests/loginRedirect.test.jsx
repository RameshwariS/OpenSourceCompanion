import { describe, expect, it } from 'vitest';
import { Link, Route, Routes, useLocation } from 'react-router-dom';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import GuestRoute from '../src/components/GuestRoute';
import ProtectedRoute from '../src/components/ProtectedRoute';
import LoginPage from '../src/pages/LoginPage';
import RegisterPage from '../src/pages/RegisterPage';
import { fail, fakeServer, renderApp, USER } from './helpers';

function IssuePage() {
  return <Link to="/login" state={{ from: useLocation() }}>Sign in</Link>;
}

const open = (url) => {
  fakeServer({
    'GET /users/me': fail(401, 'Please log in'),
    'POST /auth/login': { user: USER },
    'POST /auth/register': { user: USER },
  });
  return renderApp(
    <Routes>
      <Route path="/issues/:owner/:repo/:number" element={<IssuePage />} />
      <Route element={<GuestRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>
      <Route element={<ProtectedRoute />}>
        <Route path="*" element={<p>Private page</p>} />
      </Route>
    </Routes>,
    { url },
  ).router;
};
const logIn = async () => {
  await userEvent.type(await screen.findByLabelText('Email'), 'test@example.com');
  await userEvent.type(screen.getByLabelText('Password'), 'local-check-Pass1');
  await userEvent.click(screen.getByRole('button', { name: 'Log in' }));
};
const address = (router) => router.state.location.pathname + router.state.location.search;

describe('after signing in', () => {
  it('returns to the issue the person came from', async () => {
    const router = open('/issues/acme/rocket/1');
    await userEvent.click(await screen.findByRole('link', { name: 'Sign in' }));
    await logIn();
    await waitFor(() => expect(address(router)).toBe('/issues/acme/rocket/1'));
  });

  it('returns to a private page with its filters', async () => {
    const router = open('/bookmarks?difficulty=unknown');
    await logIn();
    expect(await screen.findByText('Private page')).toBeTruthy();
    expect(address(router)).toBe('/bookmarks?difficulty=unknown');
  });

  it('also returns there when a new account is created instead', async () => {
    const router = open('/issues/acme/rocket/1');
    await userEvent.click(await screen.findByRole('link', { name: 'Sign in' }));
    await userEvent.click(await screen.findByRole('link', { name: 'Create an account' }));
    await userEvent.type(await screen.findByLabelText('Full name'), 'Asha');
    await userEvent.type(screen.getByLabelText('Username'), 'asha');
    await userEvent.type(screen.getByLabelText('Email'), 'test@example.com');
    await userEvent.type(screen.getByLabelText(/^Password/), 'local-check-Pass1');
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));
    await waitFor(() => expect(address(router)).toBe('/issues/acme/rocket/1'));
  });

  it('goes to the dashboard when there is no earlier page', async () => {
    const router = open('/login');
    await logIn();
    await waitFor(() => expect(address(router)).toBe('/dashboard'));
  });
});

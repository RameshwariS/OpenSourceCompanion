import { beforeEach, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AppLayout from '../src/layouts/AppLayout';
import { PRODUCT_NAME } from '../src/config/brand';
import { ThemeProvider } from '../src/context/ThemeContext';
import { fail, fakeServer, renderApp } from './helpers';

beforeEach(() => {
  localStorage.setItem('theme', 'light');
  fakeServer({ 'GET /users/me': fail(401, 'Please log in') });
});

const open = () => renderApp(<ThemeProvider><AppLayout /></ThemeProvider>, { url: '/issues?q=docs' });

it('lets keyboard users skip the navigation without changing the URL', async () => {
  const { router } = open();
  await userEvent.tab();
  expect(document.activeElement.textContent).toBe('Skip to content');
  await userEvent.keyboard('{Enter}');
  expect(document.activeElement).toBe(screen.getByRole('main'));
  expect(router.state.location).toMatchObject({ pathname: '/issues', search: '?q=docs', hash: '' });
});

it('shows the product name from the config as the way home', () => {
  open();
  expect(screen.getByRole('link', { name: PRODUCT_NAME }).getAttribute('href')).toBe('/');
});

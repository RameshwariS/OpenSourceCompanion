import { describe, expect, it } from 'vitest';
import { screen, within } from '@testing-library/react';
import RecommendedIssues from '../src/components/RecommendedIssues';
import { fakeServer, makeIssue, renderApp, USER } from './helpers';

const scored = (number, overrides) => ({ ...makeIssue({ number }), score: 5, reasons: ['Uses Go'], cautions: [], matchesProfile: true, ...overrides });
const open = (data) => {
  fakeServer({
    'GET /users/me': { user: USER },
    'GET /issues/recommended': { items: [], basedOn: ['Go'], searchedFor: ['Go'], hasSkills: true, fallback: false, fallbackReason: null, partial: false, stale: false, weights: {}, ...data },
  });
  renderApp(<RecommendedIssues />);
};

describe('RecommendedIssues', () => {
  it('separates real matches from general issues and shows reasons and cautions', async () => {
    open({ items: [scored(1, { cautions: ['Already has an assignee'] }), scored(2, { matchesProfile: false, reasons: ['Good first issue'] })] });
    const matching = within(await screen.findByRole('region', { name: 'Matches your profile' }));
    expect(matching.getByText(/Issue 1/)).toBeTruthy();
    expect(matching.getByText(/Why: Uses Go/)).toBeTruthy();
    expect(matching.getByText('Check first: Already has an assignee')).toBeTruthy();
    expect(within(screen.getByRole('region', { name: 'Other beginner issues' })).getByText(/Issue 2/)).toBeTruthy();
  });

  it('says that general results are not personal when there is no profile yet', async () => {
    open({ items: [scored(1, { matchesProfile: false })], fallback: true, fallbackReason: 'no_profile', basedOn: [], searchedFor: [], hasSkills: false });
    expect(await screen.findByText(/general beginner issues, not matched to you/)).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Add your skills' }).getAttribute('href')).toBe('/settings');
    expect(screen.queryByText('Based on:')).toBeNull();
  });

  it('does not tell someone to add skills they already have', async () => {
    open({ items: [scored(1, { matchesProfile: false })], fallback: true, fallbackReason: 'no_matches', basedOn: [], searchedFor: ['Zig', 'Nim'] });
    expect(await screen.findByText(/found nothing new for Zig, Nim right now/)).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Add your skills' })).toBeNull();
  });

  it('explains an empty list', async () => {
    open({});
    expect(await screen.findByText('No recommendations right now')).toBeTruthy();
  });
});

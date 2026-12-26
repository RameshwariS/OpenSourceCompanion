import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import DifficultyBadge from '../src/components/DifficultyBadge';
import IssueCard from '../src/components/IssueCard';
import { makeIssue } from './helpers';

const show = (overrides) => render(<IssueCard issue={makeIssue(overrides)} />, { wrapper: MemoryRouter }).container.textContent;

describe('DifficultyBadge', () => {
  it.each([
    ['beginner', 'Easy trail'],
    ['intermediate', 'Medium trail'],
    ['advanced', 'Hard trail'],
    ['unknown', 'Difficulty unknown'],
    ['something-new', 'Difficulty unknown'],
    [undefined, 'Difficulty unknown'],
  ])('shows %s as “%s”', (difficulty, text) => {
    render(<DifficultyBadge difficulty={difficulty} />);
    expect(screen.getByText(text).title).toMatch(/Not an official GitHub rating/);
  });
});

describe('IssueCard', () => {
  it('shows the facts that help someone decide', () => {
    const text = show({ difficulty: 'beginner', difficultyReason: 'Labelled “easy”, which we read as beginner-friendly' });
    for (const part of ['acme / rocket', 'Go · 1.5k stars', 'Open', 'No assignee', '2 comments', 'Difficulty estimate: Labelled “easy”']) {
      expect(text.toLowerCase()).toContain(part.toLowerCase());
    }
  });

  it.each([
    [{ assigneesCount: 0 }, 'No assignee'],
    [{ assigneesCount: 1 }, '1 assignee'],
    [{ assigneesCount: 3 }, '3 assignees'],
    [{ assigneesCount: null, assignees: null }, 'Assignment unknown'],
  ])('describes the assignment of %o', (overrides, expected) => {
    expect(show(overrides)).toContain(expected);
  });

  it('never calls an issue available', () => {
    expect(show({ assigneesCount: 0 })).not.toMatch(/available|free|unclaimed/i);
  });

  it('points out closed and forgotten issues', () => {
    const text = show({ state: 'closed', updatedAt: new Date(Date.now() - 400 * 86_400_000).toISOString() });
    expect(text).toContain('Closed');
    expect(text).toContain('Quiet: Updated');
  });

  it('admits missing repository data instead of showing 0 stars', () => {
    expect(show({ language: null, stars: null })).toContain('Language unknown · stars unknown');
  });
});

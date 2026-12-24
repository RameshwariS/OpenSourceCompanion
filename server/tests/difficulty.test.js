import { describe, it, expect } from 'vitest';
import {
  assessDifficulty,
  classifyDifficulty,
  DIFFICULTIES,
  difficultyQualifiers,
  SEARCH_LABELS,
} from '../src/services/difficulty.service.js';

describe('classifyDifficulty', () => {
  it.each([
    [['good first issue'], 'beginner'],
    [['good-first-issue'], 'beginner'],
    [['Good First Issue 🌱'], 'beginner'],
    [['first-timers-only'], 'beginner'],
    [['help wanted'], 'intermediate'],
    [['bug', 'Medium'], 'intermediate'],
    [['bug', 'hard'], 'advanced'],
    [['Expert'], 'advanced'],
  ])('%j -> %s', (labels, expected) => {
    expect(classifyDifficulty(labels)).toBe(expected);
  });

  it.each([
    ['no labels', []],
    ['no argument', undefined],
    ['labels that say nothing about difficulty', ['bug', 'refactor']],
    ['words that only contain a known one', ['hardware', 'uneasy', 'mediumwave']],
    ['an emoji-only label', ['🌱']],
    ['names GitHub left empty', [null, undefined]],
  ])('is unknown, not advanced, for %s', (_name, labels) => {
    expect(classifyDifficulty(labels)).toBe('unknown');
  });

  it('prefers beginner over intermediate when both are present', () => {
    expect(classifyDifficulty(['help wanted', 'good first issue'])).toBe('beginner');
  });

  it('lets a complexity label override a beginner label', () => {
    expect(classifyDifficulty(['good first issue', 'hard'])).toBe('advanced');
  });
});

describe('assessDifficulty reasons', () => {
  it('names the label it used, exactly as written on GitHub', () => {
    expect(assessDifficulty(['bug', 'Good-First-Issue']).reason).toBe(
      'Labelled “Good-First-Issue”, which we read as beginner-friendly',
    );
  });

  it('mentions the labels that were overruled when they conflict', () => {
    const { difficulty, reason } = assessDifficulty(['good first issue', 'hard']);
    expect(difficulty).toBe('advanced');
    expect(reason).toMatch(/“hard”.*more than “good first issue”/);
  });

  it('distinguishes "no labels" from "no useful labels"', () => {
    expect(assessDifficulty([]).reason).toBe('It has no labels');
    expect(assessDifficulty(['bug']).reason).toBe('None of its labels say how hard it is');
  });
});

describe('search and classifier stay in agreement', () => {
  it.each(Object.entries(SEARCH_LABELS))('every label searched for as %s is classified as %s', (level, names) => {
    for (const name of names) expect(classifyDifficulty([name])).toBe(level);
  });

  // A tiny model of GitHub's label search: "label:a,b" = has any of them, "-label:a,b" = has none of them
  const matches = (labels, qualifiers) =>
    qualifiers.every((q) => {
      const names = [...q.matchAll(/"([^"]+)"/g)].map((m) => m[1]);
      return names.some((n) => labels.includes(n)) !== q.startsWith('-');
    });

  it.each([
    [[]],
    [['bug']],
    [['easy']],
    [['help wanted', 'good first issue']],
    [['medium']],
    [['good first issue', 'hard']],
    [['help wanted', 'expert']],
  ])('%j is returned by exactly one difficulty search: the one matching its badge', (labels) => {
    const found = DIFFICULTIES.filter((level) => matches(labels, difficultyQualifiers(level)));
    expect(found).toEqual([classifyDifficulty(labels)]);
  });

  it('adds nothing when no difficulty is chosen', () => {
    expect(difficultyQualifiers(undefined)).toEqual([]);
  });
});

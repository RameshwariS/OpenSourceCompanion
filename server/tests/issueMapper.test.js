import { describe, it, expect } from 'vitest';
import { fromGithub, fromSnapshot, toSnapshotFields } from '../src/utils/issueMapper.js';
import { searchItem } from './helpers/github.js';

const person = (login) => ({ login, avatar_url: `https://avatars.githubusercontent.com/${login}`, id: 1, site_admin: false });

describe('assignment in the issue shape', () => {
  it('keeps who is assigned and how many, and nothing else about them', () => {
    const dto = fromGithub(searchItem({ assignees: [person('bob'), person('eve')] }));
    expect(dto.assigneesCount).toBe(2);
    expect(dto.assignees).toEqual([
      { login: 'bob', avatarUrl: 'https://avatars.githubusercontent.com/bob' },
      { login: 'eve', avatarUrl: 'https://avatars.githubusercontent.com/eve' },
    ]);
  });

  it('reports zero when GitHub says nobody is assigned', () => {
    expect(fromGithub(searchItem({ assignees: [] }))).toMatchObject({ assignees: [], assigneesCount: 0 });
  });

  it('falls back to the single assignee field', () => {
    expect(fromGithub(searchItem({ assignee: person('bob') })).assigneesCount).toBe(1);
  });

  it('says unknown, not zero, when GitHub sent no assignment data', () => {
    expect(fromGithub(searchItem())).toMatchObject({ assignees: null, assigneesCount: null });
  });

  it('survives being stored as a snapshot and read back', () => {
    const dto = fromGithub(searchItem({ assignees: [person('bob')] }));
    expect(fromSnapshot(toSnapshotFields(dto))).toMatchObject({
      assignees: dto.assignees,
      assigneesCount: 1,
      difficulty: 'beginner',
      difficultyReason: dto.difficultyReason,
    });
  });

  it('reads a snapshot saved before assignments were stored as unknown', () => {
    const old = toSnapshotFields(fromGithub(searchItem()));
    delete old.assignees;
    expect(fromSnapshot(old).assigneesCount).toBeNull();
  });
});

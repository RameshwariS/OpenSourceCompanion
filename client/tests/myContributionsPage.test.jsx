import { describe, expect, it } from 'vitest';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import MyContributionsPage from '../src/pages/MyContributionsPage';
import { deferred, fail, fakeServer, makeIssue, renderApp, USER } from './helpers';

const PATCH = 'PATCH /contributions/c1';
const REMOVE = 'DELETE /contributions/c1';
const column = (name) => within(screen.getByRole('region', { name: `${name} column` }));

/** A tiny board: the server keeps the list, like the real one. */
function open(routes = {}) {
  let items = [{ id: 'c1', status: 'interested', notes: '', issue: makeIssue(), updatedAt: new Date().toISOString() }];
  const server = fakeServer({
    'GET /users/me': { user: USER },
    'GET /contributions': () => ({ contributions: items }),
    'GET /contributions/stats': () => ({ stats: { total: items.length, byStatus: { merged: 0 }, repositories: items.length } }),
    [PATCH]: ({ body }) => {
      items = items.map((c) => ({ ...c, ...body }));
      return { contribution: items[0] };
    },
    [REMOVE]: () => {
      items = [];
      return null;
    },
    ...routes,
  });
  renderApp(<MyContributionsPage />);
  return server;
}

describe('MyContributionsPage', () => {
  it('moves a card at once, before the server answers', async () => {
    const answer = deferred();
    const server = open({ [PATCH]: () => answer.promise });
    await userEvent.selectOptions(await screen.findByLabelText('Move to'), 'working');
    await waitFor(() => expect(column('Working').getByText(/Issue 1/)).toBeTruthy());
    expect(column('Interested').queryByText(/Issue 1/)).toBeNull();
    expect(server.to(PATCH)[0].body).toEqual({ status: 'working' });
    answer.resolve({ contribution: {} });
  });

  it('puts the card back and explains when the server refuses', async () => {
    let loaded = false;
    open({
      [PATCH]: fail(500, 'Something went wrong'),
      // The list is requested again after a change. That answer never comes, so it can't hide a missing rollback.
      'GET /contributions': () => {
        if (loaded) return new Promise(() => {});
        loaded = true;
        return { contributions: [{ id: 'c1', status: 'interested', notes: '', issue: makeIssue(), updatedAt: new Date().toISOString() }] };
      },
    });
    await userEvent.selectOptions(await screen.findByLabelText('Move to'), 'merged');
    expect(await screen.findByText('Something went wrong')).toBeTruthy();
    expect(column('Interested').getByText(/Issue 1/)).toBeTruthy();
    expect(column('Merged').queryByText(/Issue 1/)).toBeNull();
  });

  it('moves a card with drag and drop, and ignores a drop on its own column', async () => {
    const server = open();
    await screen.findByLabelText('Move to');
    const data = {};
    const dataTransfer = { setData: (type, value) => { data[type] = value; }, getData: (type) => data[type] };
    fireEvent.dragStart(screen.getByRole('article'), { dataTransfer });
    fireEvent.drop(screen.getByRole('region', { name: 'Interested column' }), { dataTransfer });
    expect(server.to(PATCH)).toEqual([]);
    fireEvent.drop(screen.getByRole('region', { name: 'Planning column' }), { dataTransfer });
    await waitFor(() => expect(column('Planning').getByText(/Issue 1/)).toBeTruthy());
    expect(server.to(PATCH).map((r) => r.body)).toEqual([{ status: 'planning' }]);
  });

  it('saves notes, and Cancel throws the edit away', async () => {
    const user = userEvent.setup();
    const server = open();
    await user.click(await screen.findByRole('button', { name: 'Add notes' }));
    await user.type(screen.getByLabelText('Notes'), 'Asked in the thread');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Asked in the thread')).toBeTruthy();
    expect(server.to(PATCH)[0].body).toEqual({ notes: 'Asked in the thread' });

    await user.click(screen.getByRole('button', { name: 'Edit notes' }));
    await user.type(screen.getByLabelText('Notes'), ' and more');
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.getByText('Asked in the thread')).toBeTruthy();
    expect(server.to(PATCH)).toHaveLength(1);
  });

  it('removes a card once, also after a double click', async () => {
    const answer = deferred();
    const server = open({ [REMOVE]: () => answer.promise });
    await userEvent.dblClick(await screen.findByRole('button', { name: 'Remove' }));
    expect((await screen.findByRole('button', { name: 'Removing…' })).disabled).toBe(true);
    answer.resolve(null);
    expect(await screen.findByText('Stopped tracking this issue')).toBeTruthy();
    expect(server.to(REMOVE)).toHaveLength(1);
  });

  it('shows an empty board after the last card is gone', async () => {
    open();
    await userEvent.click(await screen.findByRole('button', { name: 'Remove' }));
    expect(await screen.findByText('You are not tracking any issues yet')).toBeTruthy();
  });
});

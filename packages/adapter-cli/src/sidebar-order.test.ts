import { mkdtemp, mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { CliAdapter } from './index.ts';
import { projectOrder, readProjectGroups, sidebarWorktreeOrder } from './sidebar-order.ts';

// The layout seen in Orca: groups `orca-plugins` (tab 0) and `infrastructure` (tab 3), then `recovio` in no group.
const repos = [
  { id: 'recovio' },
  { id: 'orcabox', projectGroupId: 'plugins', projectGroupOrder: 0 },
  { id: 'infra', projectGroupId: 'infrastructure', projectGroupOrder: 1 },
  { id: 'adrs', projectGroupId: 'infrastructure', projectGroupOrder: 0 },
  { id: 'logideck', projectGroupId: 'plugins', projectGroupOrder: 1 },
];
const groups = [
  { id: 'infrastructure', name: 'infrastructure', tabOrder: 3 },
  { id: 'plugins', name: 'orca-plugins', tabOrder: 0 },
];

it('lists groups by tab order, their projects by group order, then the projects in no group', () => {
  expect(projectOrder(repos, groups)).toEqual(['orcabox', 'logideck', 'adrs', 'infra', 'recovio']);
});

it('without the groups, a group sits where its first project is listed', () => {
  expect(projectOrder(repos, null)).toEqual(['orcabox', 'logideck', 'adrs', 'infra', 'recovio']);
});

it('puts a sub-group after the projects of its group, and a project of a lost group at the top level', () => {
  const order = projectOrder(
    [
      { id: 'top' },
      { id: 'inner', projectGroupId: 'child' },
      { id: 'outer', projectGroupId: 'parent' },
      { id: 'lost', projectGroupId: 'gone' },
    ],
    [
      { id: 'child', tabOrder: 0, parentGroupId: 'parent' },
      { id: 'parent', tabOrder: 1 },
    ],
  );
  expect(order).toEqual(['outer', 'inner', 'top', 'lost']);
});

it('orders worktrees by project, then highest sortOrder first; unknown projects last', () => {
  const w = (worktreeId: string, repoId: string, sortOrder: number) => ({
    worktreeId,
    repoId,
    sortOrder,
    hostId: 'local',
  });
  const out = sidebarWorktreeOrder(
    [
      w('r-main', 'recovio', 1),
      w('other', 'elsewhere', 9),
      w('r-slack', 'recovio', 5),
      w('ld', 'logideck', 2),
    ],
    ['logideck', 'recovio'],
  );
  expect(out.map((x) => x.worktreeId)).toEqual(['ld', 'r-slack', 'r-main', 'other']);
});

it('reads the groups from the newest Orca profile, null without one', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'orca-groups-'));
  expect(await readProjectGroups(dir)).toBeNull();
  await mkdir(join(dir, 'profiles', 'p'), { recursive: true });
  await writeFile(join(dir, 'profiles', 'p', 'profile-state.db'), 'not a database');
  expect(await readProjectGroups(dir)).toBeNull();
});

it('the adapter answers with the sidebar order of this machine, then each paired server', async () => {
  const calls: string[][] = [];
  const ps = (worktrees: unknown[]) => JSON.stringify({ ok: true, result: { worktrees } });
  const exec = async (args: string[]) => {
    calls.push(args);
    if (args[0] === 'repo') return JSON.stringify({ ok: true, result: { repos } });
    if (args.includes('--environment'))
      return ps([
        { worktreeId: 's1', repoId: 'x', sortOrder: 1 },
        { worktreeId: 's2', repoId: 'x', sortOrder: 2 },
      ]);
    if (args[0] === 'host')
      return JSON.stringify({
        ok: true,
        result: { hosts: [{ id: 'srv', kind: 'environment', name: 'srv', connected: true }] },
      });
    return ps([
      { worktreeId: 'rec', repoId: 'recovio', sortOrder: 5 },
      { worktreeId: 'ld', repoId: 'logideck', sortOrder: 1 },
    ]);
  };
  const a = new CliAdapter(exec);
  a.readGroups = async () => groups;
  expect(await a.sidebarOrder()).toEqual([
    { hostId: 'local', worktreeId: 'ld' },
    { hostId: 'local', worktreeId: 'rec' },
    { hostId: 'env:srv', worktreeId: 's2' },
    { hostId: 'env:srv', worktreeId: 's1' },
  ]);
});

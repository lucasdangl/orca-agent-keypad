import { execFile } from 'node:child_process';
import { readdir, stat } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';

/**
 * The order of Orca's left sidebar (grouped by project), rebuilt from what Orca reports, so Sort can put the chats
 * on the keys in the order the user sees them in Orca. Mirrors Orca's own rules (1.4.27x, "group by project",
 * "project order: manual"):
 * - top level: the folder groups (by their tab order), then the projects in no group;
 * - inside a group: its projects by `projectGroupOrder`, then its sub-groups;
 * - inside a project: the worktrees by `sortOrder`, highest first. Orca writes the order it shows back into
 *   `sortOrder` (also for "smart" sorting), so this follows the sidebar as it was last settled.
 */

export interface SidebarRepo {
  id: string;
  projectGroupId?: string | null;
  projectGroupOrder?: number | null;
  rootProjectOrder?: number | null;
}

export interface SidebarGroup {
  id: string;
  name?: string;
  tabOrder?: number | null;
  parentGroupId?: string | null;
  rootProjectOrder?: number | null;
}

export interface SidebarWorktree {
  worktreeId: string;
  hostId: string;
  repoId?: string | null;
  sortOrder?: number | null;
}

/** Project ids in sidebar order. `groups` null: unknown, then a group sits where its first project is listed. */
export function projectOrder(repos: SidebarRepo[], groups: SidebarGroup[] | null): string[] {
  const index = new Map(repos.map((r, i) => [r.id, i]));
  // Orca: a project's place in its group, else its place in the project list.
  const inGroup = (r: SidebarRepo) => r.projectGroupOrder ?? index.get(r.id)! * 1000;
  const known: SidebarGroup[] =
    groups ??
    [...new Set(repos.flatMap((r) => (r.projectGroupId ? [r.projectGroupId] : [])))].map((id) => ({
      id,
      tabOrder: Math.min(
        ...repos.filter((r) => r.projectGroupId === id).map((r) => index.get(r.id)!),
      ),
    }));
  const byId = new Map(known.map((g) => [g.id, g]));
  const reposOf = new Map<string | null, SidebarRepo[]>();
  for (const r of repos) {
    // A project whose group Orca no longer has is listed at the top level.
    const g = r.projectGroupId && byId.has(r.projectGroupId) ? r.projectGroupId : null;
    reposOf.set(g, [...(reposOf.get(g) ?? []), r]);
  }
  const childrenOf = new Map<string | null, SidebarGroup[]>();
  for (const g of known) {
    const p = g.parentGroupId && byId.has(g.parentGroupId) ? g.parentGroupId : null;
    childrenOf.set(p, [...(childrenOf.get(p) ?? []), g]);
  }
  const byTab = (a: SidebarGroup, b: SidebarGroup) =>
    (a.tabOrder ?? 0) - (b.tabOrder ?? 0) ||
    (a.name ?? '').localeCompare(b.name ?? '') ||
    a.id.localeCompare(b.id);
  for (const list of childrenOf.values()) list.sort(byTab);
  const sortRepos = (list: SidebarRepo[]) => [...list].sort((a, b) => inGroup(a) - inGroup(b));

  const out: string[] = [];
  const emitGroup = (g: SidebarGroup) => {
    out.push(...sortRepos(reposOf.get(g.id) ?? []).map((r) => r.id));
    for (const c of childrenOf.get(g.id) ?? []) emitGroup(c);
  };
  // Top level: groups without their own place go first; projects by their root place, else their list place.
  type Item = { key: number; group?: SidebarGroup; repo?: SidebarRepo };
  const top: Item[] = [
    ...(childrenOf.get(null) ?? []).map((g) => ({
      key: g.rootProjectOrder ?? -Infinity,
      group: g,
    })),
    ...sortRepos(reposOf.get(null) ?? []).map((r) => ({
      key: r.rootProjectOrder ?? index.get(r.id)! * 1000,
      repo: r,
    })),
  ];
  top.sort((a, b) =>
    a.key !== b.key ? (a.key < b.key ? -1 : 1) : a.group && b.group ? byTab(a.group, b.group) : 0,
  );
  for (const t of top) {
    if (t.group) emitGroup(t.group);
    else if (t.repo) out.push(t.repo.id);
  }
  return out;
}

/** Worktrees in sidebar order: by project, then `sortOrder` (highest first). Unknown projects come last. */
export function sidebarWorktreeOrder(
  worktrees: SidebarWorktree[],
  projects: string[],
): SidebarWorktree[] {
  const rank = new Map(projects.map((id, i) => [id, i]));
  // Projects Orca did not list (a paired server's): in the order their worktrees first appear.
  for (const w of worktrees) {
    const id = w.repoId ?? '';
    if (!rank.has(id)) rank.set(id, rank.size);
  }
  return worktrees
    .map((w, i) => ({ w, i }))
    .sort(
      (a, b) =>
        rank.get(a.w.repoId ?? '')! - rank.get(b.w.repoId ?? '')! ||
        (b.w.sortOrder ?? 0) - (a.w.sortOrder ?? 0) ||
        a.i - b.i,
    )
    .map(({ w }) => w);
}

/** Orca's user data folder on this machine. */
function orcaDataDir(): string {
  const home = homedir();
  if (process.platform === 'darwin') return join(home, 'Library', 'Application Support', 'orca');
  if (process.platform === 'win32')
    return join(process.env['APPDATA'] ?? join(home, 'AppData', 'Roaming'), 'orca');
  return join(process.env['XDG_CONFIG_HOME'] ?? join(home, '.config'), 'orca');
}

/**
 * Orca's folder groups with their tab order. The CLI does not report them: they are read from Orca's profile
 * database (the most recently written profile) with the `sqlite3` tool. Null when that is not possible; the
 * order then falls back to where each group's first project is listed.
 */
export async function readProjectGroups(dataDir = orcaDataDir()): Promise<SidebarGroup[] | null> {
  try {
    const profiles = join(dataDir, 'profiles');
    let best: { path: string; at: number } | null = null;
    for (const name of await readdir(profiles)) {
      const path = join(profiles, name, 'profile-state.db');
      // The write-ahead log holds the latest writes; the database file itself can be hours older.
      const times = await Promise.all(
        [`${path}-wal`, path].map((p) =>
          stat(p).then(
            (s) => s.mtimeMs,
            () => -1,
          ),
        ),
      );
      if (times[1]! < 0) continue; // no database in this folder
      const at = Math.max(...times);
      if (!best || at > best.at) best = { path, at };
    }
    if (!best) return null;
    const out = await new Promise<string>((resolve, reject) =>
      execFile(
        'sqlite3',
        [
          '-readonly',
          best.path,
          "select payload from profile_state_documents where domain = 'projectGroups'",
        ],
        { timeout: 3000, maxBuffer: 4 * 1024 * 1024 },
        (err, stdout) => (err ? reject(err) : resolve(stdout)),
      ),
    );
    const parsed: unknown = JSON.parse(out.trim() || '[]');
    if (!Array.isArray(parsed)) return null;
    return parsed.flatMap((g: Record<string, unknown>) =>
      typeof g?.['id'] === 'string'
        ? [
            {
              id: g['id'],
              name: typeof g['name'] === 'string' ? g['name'] : '',
              tabOrder: typeof g['tabOrder'] === 'number' ? g['tabOrder'] : null,
              parentGroupId: typeof g['parentGroupId'] === 'string' ? g['parentGroupId'] : null,
              rootProjectOrder:
                typeof g['rootProjectOrder'] === 'number' ? g['rootProjectOrder'] : null,
            },
          ]
        : [],
    );
  } catch {
    return null;
  }
}

import { simpleGit } from 'simple-git';
import { type Commit, isNoise, categorize } from './noise-filter.js';

export async function getCommits(dir: string, limit = 15): Promise<Commit[]> {
  try {
    const git = simpleGit(dir);
    if (!(await git.checkIsRepo())) return [];

    const log = await git.log({ maxCount: 50 });
    const commits: Commit[] = log.all.map(e => ({
      hash: e.hash.slice(0, 8),
      date: e.date,
      message: e.message,
      author: e.author_name,
    }));

    return commits.filter(c => !isNoise(c.message)).slice(0, limit);
  } catch {
    return [];
  }
}

export function formatCommits(commits: Commit[]): string {
  if (!commits.length) return '';

  const lines = [
    '## Recent Changes', '',
    '| Date | Type | Description |',
    '|------|------|-------------|',
  ];

  for (const c of commits) {
    const date = c.date.split('T')[0];
    const type = categorize(c.message);
    let msg = c.message.replace(/^[a-z]+(\([^)]+\))?:\s*/i, '').trim();
    if (msg.length > 70) msg = msg.slice(0, 67) + '...';
    lines.push(`| ${date} | ${type} | ${msg} |`);
  }

  return lines.join('\n');
}

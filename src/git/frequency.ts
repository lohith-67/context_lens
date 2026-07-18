import { simpleGit } from 'simple-git';

// returns map of file path -> commit count
export async function getFileFrequency(dir: string, limit = 200): Promise<Map<string, number>> {
  const freqs = new Map<string, number>();
  try {
    const git = simpleGit(dir);
    if (!(await git.checkIsRepo())) return freqs;

    const raw = await git.raw(['log', `--max-count=${limit}`, '--name-only', '--format=']);
    for (const file of raw.split('\n')) {
      const f = file.trim();
      if (f) freqs.set(f, (freqs.get(f) ?? 0) + 1);
    }
  } catch { /* ignore */ }
  return freqs;
}

import type { FileEntry, Detection } from '../config/types.js';

export interface Prioritized {
  file: FileEntry;
  score: number;
  reasons: string[];
  summary?: string;
}

export function prioritize(
  file: FileEntry,
  det: Detection,
  gitFreq?: Map<string, number>,
  summary?: string,
): Prioritized {
  let score = 60; // baseline
  const reasons: string[] = [];
  const p = file.path.replace(/\\/g, '/');

  // critical files
  if (det.entryPoints.includes(file.path)) { score = 100; reasons.push('entry point'); }
  if (/^README/i.test(p)) { score = Math.max(score, 100); reasons.push('readme'); }

  // high-value files
  if (det.configFiles.includes(file.path)) { score = Math.max(score, 80); reasons.push('config'); }
  if (/^(package\.json|Cargo\.toml|go\.mod|requirements\.txt|pyproject\.toml|Gemfile|composer\.json)$/.test(p)) {
    score = Math.max(score, 80); reasons.push('manifest');
  }

  // demotions
  if (/\.(test|spec)\.(ts|js|tsx|jsx)$/i.test(p) || /__tests__\//i.test(p)) { score = Math.min(score, 40); reasons.push('test'); }
  if (/\.d\.ts$/i.test(p)) { score = Math.min(score, 40); reasons.push('typedefs'); }
  if (/\-lock\.(json|yaml)$/.test(p) || p === 'yarn.lock') { score = 20; reasons.push('lockfile'); }

  // git signal
  const commits = gitFreq?.get(file.path) ?? 0;
  if (commits > 20) { score += 20; reasons.push(`${commits} commits`); }
  else if (commits > 10) { score += 10; reasons.push(`${commits} commits`); }

  // size penalty
  if (file.size > 500_000) { score -= 30; reasons.push('huge file'); }
  else if (file.size > 100_000) { score -= 15; reasons.push('large file'); }

  if (summary) score += 5;

  return { file, score: Math.max(0, Math.min(150, score)), reasons, summary };
}

export function sortByPriority(files: Prioritized[]): Prioritized[] {
  return [...files].sort((a, b) => b.score - a.score);
}

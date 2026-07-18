export interface Commit {
  hash: string;
  date: string;
  message: string;
  author: string;
}

const NOISE = [
  /^Merge /i, /^Auto-merge/i, /^Automatic merge/i,
  /^chore\(deps\)/i, /^bump\s/i, /^Update\s+[\w@/.-]+\s+to\s+v?\d/i,
  /^Update dependency/i, /^(style|format|prettier|lint):/i,
  /^Fix lint/i, /^(wip|fixup!|squash!)/i, /^Initial commit$/i,
  /^v?\d+\.\d+\.\d+$/, /^Release v?\d/i, /^chore: release/i,
];

export const isNoise = (msg: string) => NOISE.some(rx => rx.test(msg.trim()));

export const categorize = (msg: string): string => {
  const t = msg.trim();
  if (/^feat[:(]/i.test(t) || /\b(add|implement)\b/i.test(t)) return 'feature';
  if (/^fix[:(]/i.test(t) || /\b(fix|resolve|patch)\b/i.test(t)) return 'fix';
  if (/^refactor[:(]/i.test(t) || /\b(refactor|clean)\b/i.test(t)) return 'refactor';
  if (/^docs?[:(]/i.test(t)) return 'docs';
  if (/^chore[:(]/i.test(t)) return 'chore';
  if (/\b(remove|delete)\b/i.test(t)) return 'removal';
  return 'change';
};

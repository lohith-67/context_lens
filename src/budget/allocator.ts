import { readFile } from 'node:fs/promises';
import { countTokens } from './counter.js';
import type { Prioritized } from './prioritizer.js';

export interface Allocation {
  included: Prioritized[];
  excluded: Prioritized[];
  tokensUsed: number;
  tokenBudget: number;
  tokenCounts: Map<string, number>;
}

// greedy: include files in priority order until budget runs out
export async function allocate(sorted: Prioritized[], budget: number): Promise<Allocation> {
  const available = budget - 2000; // reserve for headers/tree/metadata
  const included: Prioritized[] = [];
  const excluded: Prioritized[] = [];
  const tokenCounts = new Map<string, number>();
  let used = 0;

  for (const pf of sorted) {
    try {
      const content = await readFile(pf.file.absolutePath, 'utf-8');
      const tokens = countTokens(content);
      tokenCounts.set(pf.file.path, tokens);

      if (used + tokens <= available) {
        included.push(pf);
        used += tokens;
      } else {
        excluded.push(pf);
      }
    } catch {
      excluded.push(pf);
    }
  }

  return { included, excluded, tokensUsed: used, tokenBudget: budget, tokenCounts };
}

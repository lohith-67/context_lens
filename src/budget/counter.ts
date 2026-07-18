import { getEncoding } from 'js-tiktoken';

let enc: ReturnType<typeof getEncoding> | null = null;

export function countTokens(text: string): number {
  try {
    if (!enc) enc = getEncoding('cl100k_base');
    return enc.encode(text).length;
  } catch {
    return Math.ceil(text.length / 4); // rough fallback
  }
}

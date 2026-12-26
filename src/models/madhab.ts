// Madhab definitions and Asr shadow-length factors

import type { ValueOf } from '../utils/typeUtils.js';

export const Madhab = {
  Shafi: 'shafi',
  Hanafi: 'hanafi',
} as const;

// Shadow factors follow classical fiqh rulings for Asr - Ref: docs/knowledge/asr.md:12
export function shadowLength(madhab: ValueOf<typeof Madhab>) {
  switch (madhab) {
    case Madhab.Shafi:
      return 1;
    case Madhab.Hanafi:
      return 2;
    default:
      throw new Error('Invalid Madhab');
  }
}

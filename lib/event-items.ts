import { difficultyTier } from '@/lib/data-colours';

/**
 * Formatting shared by the game-event panels (Item health, Play friction;
 * App#3180).
 */

/** The event record's difficulty 1 (easy) … 4 (extreme), on the surface's names and colours. */
const TIER_KEYS: Record<number, string> = { 1: 'EASY', 2: 'NORMAL', 3: 'HARD', 4: 'EXTREME' };

export function tierOf(difficulty: number | null) {
  return difficulty === null ? null : difficultyTier(TIER_KEYS[difficulty] ?? String(difficulty));
}

/** A 0–1 rate as a percentage; one decimal under 10% so a 1.7% broken item doesn't read as 2%. */
export function pct(rate: number | null) {
  return rate === null ? '—' : `${(rate * 100).toFixed(rate < 0.1 ? 1 : 0)}%`;
}

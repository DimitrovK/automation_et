import type { ItemHealthResponse, PlayFrictionResponse } from '@/types/reports';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ItemHealth } from '@/components/reports/panels/ItemHealth';
import { PlayFriction } from '@/components/reports/panels/PlayFriction';

const range = { start: '2026-11-26', end: '2026-12-25', days: 30, window: 30, game_type: 'quiz', include_bots: false };
const item = { item_kind: 'QUESTION', subject_id: null, people: 60, gave_up: 2, guesses_per_attempt: 1.2 };

const health: ItemHealthResponse = {
  ...range,
  people_only: true,
  broken: [{ ...item, item_id: 16, difficulty: 2, attempts: 60, solved: 1, solve_rate: 0.0167 }],
  suspicious_wrong: [{ item_kind: 'QUESTION', item_id: 16, subject_id: null, guess_ref: 3, people: 30, times: 31, item_people: 60, share: 0.5 }],
  mislabelled: [{ ...item, item_id: 6, difficulty: 1, attempts: 40, solved: 19, solve_rate: 0.475, plays_like: 2, tier_median: 0.9 }],
  tiers_in_order: true,
  curve: [{ difficulty: 1, items: 6, attempts: 240, solved: 199, solve_rate: 0.8292, median_solve_s: null }],
  thresholds: { broken_min_attempts: 30, broken_max_solve_rate: 0.05, min_item_attempts: 20, min_tier_items: 5, suspect_min_people: 5, suspect_min_share: 0.3 },
};

const friction: PlayFrictionResponse = {
  ...range,
  people_only: true,
  sessions: 1578,
  abandons_tracked: true,
  judged_sessions: 1578,
  abandons: 311,
  abandon_rate: 0.1971,
  quit_points: [{ position: null, reached: 17048, quit: 791, gave_up: 0, quit_rate: 0.0464 }],
  hints: [{ kind: 'NONE', items: 15796, solved: 9895, solve_rate: 0.6264 }, { kind: 'HELPER FIFTY_FIFTY', items: 437, solved: 279, solve_rate: 0.6384 }],
  first_guess: [{ client: null, device: null, fe_release: null, items: 70079, median_s: 3.23, p90_s: 7.18 }],
};

describe('item health and play friction', () => {
  it('lists the flagged items with their tiers and says when client and release are not recorded', () => {
    render(<ItemHealth data={health} />);

    expect(screen.getByText('1.7%')).toBeInTheDocument();
    expect(screen.getByText('30 of 60')).toBeInTheDocument();
    expect(screen.getAllByText('Question #16')).toHaveLength(2);
    expect(screen.getByText(/At least 30 attempts .* solved under 5.0%/)).toBeInTheDocument();

    render(<PlayFriction data={friction} />);

    expect(screen.getByText('Helper: fifty fifty')).toBeInTheDocument();
    expect(screen.getByText('No position')).toBeInTheDocument();
    expect(screen.getByText(/don.t carry the client, device or release yet/)).toBeInTheDocument();
  });
});

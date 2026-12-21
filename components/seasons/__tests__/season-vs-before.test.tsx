import type { SeasonComparison } from '@/types/reports';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SeasonVsBefore } from '@/components/seasons/SeasonVsBefore';

const metric = (current: number, previous: number) => ({ current, previous, change: current - previous, change_pct: Math.round(((current - previous) / previous) * 1000) / 10 });
const comparison: SeasonComparison = {
  season: { number: 1, name: 'Season 1' },
  upcoming: false,
  current: { start: '2026-12-01', end: '2026-12-21', days: 21 },
  previous: { start: '2026-11-10', end: '2026-11-30', days: 21 },
  coverage: { complete: true, missing_current_days: [], missing_previous_days: [] },
  totals: { games_started: metric(11661, 11626), games_finished: metric(8682, 8758), distinct_players: metric(342, 332), mp_player_sessions: metric(734, 781) },
  games: [{ game_type: 'quiz', games_started: 1030, games_finished: 743, distinct_players: 125, mp_player_sessions: 123, previous_games_started: 611, previous_games_finished: 364, previous_distinct_players: 91, previous_mp_player_sessions: 69 }],
  fair_play: [{ key: 'focus', label: 'Tab focus', first_week: '2026-11-16', current: { rows: 674, flagged: 8, players: 7 }, previous: null }],
  season_actions: { counted_games: 4019, board_reviews: 0, removals: 0, voided_games: 0 },
};

vi.mock('@/hooks/use-season-comparison', () => ({ useSeasonComparison: () => ({ data: comparison, error: null, notDeployed: false, refetch: vi.fn() }) }));
vi.mock('@/hooks/use-game-meta', () => ({ useGameMeta: () => ({ meta: { quiz: { key: 'quiz', label: 'Quizzes Played', display_name: 'Quiz' } } }) }));

describe('season vs the days before it', () => {
  it('compares each game and says when a review list holds nothing that old', () => {
    render(<SeasonVsBefore season={1} enabled />);

    expect(screen.getByText('+3% · before: 332')).toBeInTheDocument();
    expect(screen.getByRole('row', { name: /Quiz 1,030 611 \+69%/ })).toBeInTheDocument();
    expect(screen.getByRole('row', { name: /Tab focus · season 674 8 7/ })).toBeInTheDocument();
    expect(screen.getByText('no data before 2026-11-16')).toBeInTheDocument();
  });
});

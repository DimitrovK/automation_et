import type { LapsedResponse } from '@/types/reports';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import LapsedPlayersPage from '@/app/reports/lapsed/page';

const report: LapsedResponse = {
  min_games: 5,
  recent_days: 14,
  previous_days: 28,
  previous_start: '2026-11-11',
  recent_start: '2026-12-09',
  end: '2026-12-22',
  total: 1,
  limit: 200,
  winback_campaign: 'winback',
  season: { number: 1, name: 'Season 1' },
  players: [{
    user_id: 42,
    username: 'quietfan',
    main_game: 'quiz',
    previous_games: 31,
    last_played: '2026-12-07T18:00:00Z',
    season_places: [{ game_key: 'line-up', rank: 3, size: 46 }],
    marketing_emails: true,
    winback_sent_at: '2026-12-20T15:00:00Z',
  }],
};

vi.mock('@/lib/auth', () => ({ useAuth: () => ({ isAuthenticated: true, user: { is_staff: true } }) }));
vi.mock('@/hooks/use-report', () => ({ useReport: () => ({ data: report, error: null, isLoading: false, notDeployed: false, refetch: vi.fn() }) }));
vi.mock('@/hooks/use-game-meta', async importOriginal => ({
  ...(await importOriginal<typeof import('@/hooks/use-game-meta')>()),
  useGameMeta: () => ({ meta: { quiz: { key: 'quiz', label: 'Quizzes Played', display_name: 'Quiz' } } }),
  useGameColor: () => () => '#000',
}));
vi.mock('@/components/insights/InsightsShell', () => ({ InsightsShell: ({ children }: { children: React.ReactNode }) => <div>{children}</div> }));

describe('lapsed regulars', () => {
  it('links each player to their report and says what a win-back needs', () => {
    render(<LapsedPlayersPage />);

    expect(screen.getByRole('link', { name: 'quietfan' })).toHaveAttribute('href', '/reports/players/42');
    expect(screen.getByText('Line Up #3 of 46')).toBeInTheDocument();
    expect(screen.getByText('Sent 20 Dec')).toBeInTheDocument();
  });
});

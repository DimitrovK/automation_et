import type { BotUsageResponse } from '@/types/bots';
import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BotsUsage } from '@/components/bots/BotsUsage';
import { BotsAPI } from '@/lib/bots-api';

vi.mock('@/lib/bots-api', () => ({ BotsAPI: { getUsage: vi.fn() } }));

const mix = (rounds: number[]) => ({
  rounds: rounds.reduce((a, b) => a + b, 0),
  drawn: (['EASY', 'NORMAL', 'HARD', 'EXTREME'] as const).map((difficulty, i) => ({ difficulty, rounds: rounds[i], pct: rounds[i] ? 25 : 0 })),
});

const USAGE: BotUsageResponse = {
  since: '2026-12-27',
  today: '2026-12-28',
  totals: { games: 40, rated: 10, casual: 30, players: 12 },
  days: [
    { date: '2026-12-27', games: 15, rated: 3, casual: 12, new_players: 8, returning_players: 0 },
    { date: '2026-12-28', games: 25, rated: 7, casual: 18, new_players: 4, returning_players: 6 },
  ],
  by_game: [{
    game_type: 'CAREER_PATH',
    label: 'Career Path',
    games: 40,
    rated: 10,
    casual: 30,
    players: 12,
    modes: [{ mode: 'HEAD_TO_HEAD', label: 'Head to Head', games: 31, rated: 8, casual: 23, players: 11 }],
  }],
  follow_up: { players: 12, came_back: 6, came_back_pct: 50, within_days: 7, measurable: 0, came_back_within: 0, came_back_within_pct: null },
  random_mix: {
    rooms: 30,
    all: mix([40, 30, 20, 10]),
    rated: mix([10, 10, 5, 5]),
    casual: mix([30, 20, 15, 5]),
    expected: { flat: { EASY: 25, NORMAL: 25, HARD: 25, EXTREME: 25 }, newcomer: { EASY: 45, NORMAL: 40, HARD: 10, EXTREME: 5 } },
  },
};

describe('botsUsage', () => {
  beforeEach(() => {
    vi.mocked(BotsAPI.getUsage).mockResolvedValue(USAGE);
  });

  it('shows the totals, the follow-up, the game and mode rows and the Random mix', async () => {
    render(<BotsUsage />);

    expect(await screen.findByText('Games against bots')).toBeInTheDocument();
    expect(screen.getByText('25%')).toBeInTheDocument(); // 10 of 40 rated
    // Nobody's first game is a week old yet: said, not shown as 0%.
    expect(screen.getByText(/within 7 days: nobody is that old yet/)).toBeInTheDocument();

    const mode = screen.getByText('Head to Head').closest('tr')!;

    expect(within(mode).getByText('31')).toBeInTheDocument();

    const all = screen.getByText('All').closest('tr')!;

    expect(within(all).getByText('100')).toBeInTheDocument();
  });

  it('says so before anyone played', async () => {
    vi.mocked(BotsAPI.getUsage).mockResolvedValue({ ...USAGE, since: null, days: [], by_game: [] });
    render(<BotsUsage />);

    expect(await screen.findByText('Nobody has played a game against bots yet.')).toBeInTheDocument();
  });
});

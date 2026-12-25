import type { BotFeedbackResponse } from '@/types/bots';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BotsFeedback } from '@/components/bots/BotsFeedback';
import { BotsAPI } from '@/lib/bots-api';

vi.mock('@/lib/bots-api', () => ({ BotsAPI: { getFeedback: vi.fn() } }));

const comments = Array.from({ length: 7 }, (_, i) => ({
  after_games: i % 2 ? 5 : 1,
  score: 4,
  comment: `comment ${i + 1}`,
  at: `2026-12-${String(24 - i).padStart(2, '0')}T10:00:00Z`,
}));

const FEEDBACK: BotFeedbackResponse = {
  game: 'CAREER_PATH',
  days: 90,
  feature: {
    by_survey: { 1: { answers: 12, avg_score: 3.75 }, 5: { answers: 0, avg_score: null } },
    improve: { too_easy: 4, too_hard: 1, too_slow: 0, too_fast: 0, more_bots: 2, want_rated: 0, other: 0 },
    comments,
  },
  verdicts: [{ persona_key: 'sunday-sid', name: 'Sunday Sid', level: 'EASY', mode: 'RACE', too_easy: 3, about_right: 1, too_hard: 0 }],
};

describe('botsFeedback', () => {
  beforeEach(() => {
    vi.mocked(BotsAPI.getFeedback).mockResolvedValue(FEEDBACK);
  });

  it('shows the surveys, choices, verdicts and pages the comments', async () => {
    const user = userEvent.setup();
    render(<BotsFeedback game="CAREER_PATH" />);

    expect(await screen.findByText('3.75 / 5')).toBeInTheDocument();
    expect(BotsAPI.getFeedback).toHaveBeenCalledWith('CAREER_PATH', 90);
    // A survey nobody answered reads as no score, not 0.
    expect(screen.getByText('0 answers')).toBeInTheDocument();
    expect(screen.queryByText('0.00 / 5')).not.toBeInTheDocument();
    expect(screen.getByText('Bots too easy')).toBeInTheDocument();

    const row = screen.getByText('Sunday Sid').closest('tr')!;

    expect(within(row).getByText('Race')).toBeInTheDocument();
    expect(within(row).getByRole('img')).toHaveAccessibleName('3 too easy, 1 about right, 0 too hard');

    // Newest first, five per page.
    expect(screen.getByText('comment 1')).toBeInTheDocument();
    expect(screen.queryByText('comment 6')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Older' }));

    expect(screen.getByText('comment 6')).toBeInTheDocument();
    expect(screen.queryByText('comment 1')).not.toBeInTheDocument();
  });
});

import type { GuestsResponse } from '@/types/reports';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { GuestsPanel } from '@/components/reports/panels/GuestsPanel';

const play = { guest_browsers: 0, sessions: 0, guest_sessions: 0, guest_share_pct: null };

const data: GuestsResponse = {
  days: 28,
  start: '2026-11-25',
  end: '2026-12-22',
  tracking_since: '2026-12-22T22:30:00Z',
  separate_identity_games: ['read_the_room'],
  totals: { guest_browsers: 40, sessions: 400, guest_sessions: 100, guest_share_pct: 25 },
  daily: [{ ...play, date: '2026-12-22' }],
  by_game: [
    { game: 'grid', guest_browsers: 30, sessions: 300, guest_sessions: 90, guest_share_pct: 30, open_sessions: 2 },
    { game: 'quiz', ...play, open_sessions: 0 },
  ],
  conversion: {
    signups: 10,
    guest_signups: 4,
    guest_signup_share_pct: 40,
    converted_browsers: 3,
    conversion_rate_pct: 7.5,
    games_before_signup: { median: 2, groups: [{ games: '0', people: 1 }, { games: '1', people: 0 }, { games: '2', people: 3 }] },
    last_game_before_signup: [{ game: 'grid', people: 3 }],
  },
};

const meta = {
  grid: { key: 'grid', label: 'Grid', display_name: 'Grid', color: '#059669' },
  read_the_room: { key: 'read_the_room', label: 'RtR', display_name: 'Read the Room', color: '#c026d3' },
} as never;

describe('guests panel', () => {
  it('shows conversion, says when tracking starts, and leaves out games nobody played', () => {
    render(<GuestsPanel data={data} meta={meta} />);

    expect(screen.getByText('7.5%')).toBeInTheDocument();
    expect(screen.getByText('4 of 10 signups')).toBeInTheDocument();
    // 22:30 UTC is already the 23rd in Sofia.
    expect(screen.getByText(/recorded since 23 Dec 2026/)).toBeInTheDocument();
    expect(screen.getByText(/Read the Room keeps its own guest identity/)).toBeInTheDocument();
    expect(screen.queryByText('quiz')).not.toBeInTheDocument();
  });

  it('shows no conversion figure before the first guest is recorded becoming an account', () => {
    render(<GuestsPanel data={{ ...data, tracking_since: null }} meta={meta} />);

    expect(screen.queryByText('7.5%')).not.toBeInTheDocument();
    expect(screen.getByText(/recorded from this report's release on/)).toBeInTheDocument();
  });
});

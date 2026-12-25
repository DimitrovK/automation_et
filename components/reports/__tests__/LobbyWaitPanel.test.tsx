import type { MultiplayerLobbyRow } from '@/types/reports';
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LobbyWaitPanel } from '@/components/reports/panels/LobbyWaitPanel';

const META = { grid: { key: 'grid', label: 'Grid', color: '#f97316', color_dark: '#fdba74' } };

const ROWS: MultiplayerLobbyRow[] = [
  { game_type: 'grid', lobby_rooms: 40, wait_rooms: 25, wait_p50_seconds: 110, wait_p90_seconds: 3725, left_before_start_rooms: 6, left_before_start_pct: 15 },
  { game_type: 'quiz', lobby_rooms: 3, wait_rooms: 0, wait_p50_seconds: null, wait_p90_seconds: null, left_before_start_rooms: 0, left_before_start_pct: 0 },
];

describe('lobbyWaitPanel', () => {
  it('reads waits in their own unit and shows no wait when nothing started', () => {
    render(<LobbyWaitPanel rows={ROWS} meta={META} />);

    const grid = screen.getByText('Grid').closest('tr')!;

    expect(within(grid).getByText('1 m 50 s')).toBeInTheDocument();
    expect(within(grid).getByText('1 h 02 m')).toBeInTheDocument();
    expect(within(grid).getByText('15% (6)')).toBeInTheDocument();

    // Nothing started is no wait, never "0 s".
    const quiz = screen.getByText('Quiz').closest('tr')!;

    expect(within(quiz).getAllByText('—')).toHaveLength(2);
  });
});

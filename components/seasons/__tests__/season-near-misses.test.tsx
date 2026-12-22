import type { SeasonNearMissBoard } from '@/types/reports';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SeasonNearMisses } from '@/components/seasons/SeasonNearMisses';

function board(label: string, main: boolean, minimum: number, games: number[]): SeasonNearMissBoard {
  const histogram = Array.from({ length: 10 }, (_, index) => ({ games: index + 1, players: games.filter(g => g === index + 1).length }));
  const atLeast = (m: number) => games.filter(g => g >= m).length;
  return {
    game_key: 'grid',
    board: main ? '' : '3x3',
    board_key: main ? 'grid' : 'grid:3x3',
    label,
    main,
    min_games: minimum,
    players: games.length,
    ranked: atLeast(minimum),
    short: games.length - atLeast(minimum),
    histogram,
    more: 0,
    ranked_at: histogram.map(bucket => ({ min_games: bucket.games, ranked: atLeast(bucket.games) })),
  };
}

describe('season near misses', () => {
  it('shows who is short of the minimum and who would rank at another one, main boards first', () => {
    render(<SeasonNearMisses nearMisses={{ boards: [board('Grid', true, 3, [1, 2, 2, 3, 5]), board('Grid · 3x3', false, 3, [2])], not_covered: [] }} />);

    expect(screen.getByRole('row', { name: /^Grid 3 2 3 5\(\+3\)/ })).toBeInTheDocument(); // at 1: everyone, three more
    expect(screen.queryByText('Grid · 3x3')).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('If the minimum were'), { target: { value: '2' } });
    fireEvent.click(screen.getByRole('checkbox'));

    expect(screen.getByRole('row', { name: /^Grid 3 2 3 4\(\+2\)/ })).toBeInTheDocument();
    expect(screen.getByRole('row', { name: /^Grid · 3x3 3 0 1 1\(\+1\)/ })).toBeInTheDocument();
  });
});

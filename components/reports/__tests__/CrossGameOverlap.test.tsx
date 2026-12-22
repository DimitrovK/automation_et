import type { OverlapResponse } from '@/types/reports';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { CoPlayHeatmap, RetentionByBreadth } from '@/components/reports/panels/CrossGameOverlap';

vi.mock('next-themes', () => ({ useTheme: () => ({ resolvedTheme: 'light' }) }));

const data: OverlapResponse = {
  days: 28,
  start: '2026-11-25',
  second_half_start: '2026-12-09',
  end: '2026-12-22',
  games: ['grid', 'quiz', 'scout'],
  players: 130,
  matrix: [[100, 25, 0], [25, 50, 0], [0, 0, 0]],
  breadth: [
    { group: '1', games: 1, players: 90, retained: 30, retained_pct: 33.3 },
    { group: '2', games: 2, players: 25, retained: 20, retained_pct: 80 },
    { group: '3', games: 3, players: 0, retained: 0, retained_pct: null },
    { group: '4+', games: 4, players: 0, retained: 0, retained_pct: null },
  ],
};

const meta = {
  grid: { key: 'grid', label: 'Grid', display_name: 'Grid', color: '#059669' },
  quiz: { key: 'quiz', label: 'Quiz', display_name: 'Quiz', color: '#0284c7' },
  scout: { key: 'scout', label: 'Scout', display_name: 'Scout', color: '#d97706' },
} as never;

describe('cross-game overlap', () => {
  it('reads each row as a share of that game\'s players and leaves out games nobody played', () => {
    render(<CoPlayHeatmap data={data} meta={meta} />);

    expect(screen.getByLabelText('25 of 100 Grid players also played Quiz (25%)')).toHaveTextContent('25%');
    expect(screen.getByLabelText('25 of 50 Quiz players also played Grid (50%)')).toHaveTextContent('50%');
    expect(screen.queryByText('Scout')).not.toBeInTheDocument();
  });

  it('shows retention per breadth group, a dash for an empty one', () => {
    render(<RetentionByBreadth data={data} />);

    expect(screen.getByText('80%')).toBeInTheDocument();
    expect(screen.getAllByText('—')).toHaveLength(2);
  });
});

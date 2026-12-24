import type { FeaturesResponse } from '@/types/reports';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import FeaturesPage from '@/app/reports/features/page';

const week = (week_start: string, complete: boolean) => ({
  week_start,
  complete,
  active_players: 120,
  made_friend: 7,
  read_notification: 31,
  unlocked_title: 4,
  opened_title_picker: 2,
  unlocked_achievement: 55,
  played_vs_bots: 3,
});

const report: FeaturesResponse = {
  weeks: 2,
  start: '2026-12-14',
  end: '2026-12-22',
  steps: ['made_friend', 'read_notification', 'unlocked_title', 'opened_title_picker', 'unlocked_achievement', 'played_vs_bots'],
  cohorts: [week('2026-12-14', true), week('2026-12-21', false)],
  notification_kinds: [
    { kind: 'friends_accepted', sent: 40, seen: 30, read: 20, read_pct: 50, followed_measured: 18, followed_by_game: 9, followed_pct: 50 },
  ],
  followed_within_hours: 24,
  titles_now: { holding: 200, displaying: 50 },
  friend_retention: {
    days: 28,
    start: '2026-11-25',
    second_half_start: '2026-12-09',
    end: '2026-12-22',
    groups: [
      { group: 'with_friend', players: 10, retained: 8, retained_pct: 80 },
      { group: 'without_friend', players: 300, retained: 120, retained_pct: 40 },
    ],
  },
};

vi.mock('@/lib/auth', () => ({ useAuth: () => ({ isAuthenticated: true, user: { is_staff: true } }) }));
vi.mock('@/hooks/use-report', () => ({ useReport: () => ({ data: report, error: null, isLoading: false, notDeployed: false, refetch: vi.fn() }) }));
vi.mock('@/components/insights/InsightsShell', () => ({ InsightsShell: ({ children }: { children: React.ReactNode }) => <div>{children}</div> }));

describe('features page', () => {
  it('shows weekly adoption, retention with and without a friend, titles now and notification kinds', () => {
    render(<FeaturesPage />);

    expect(screen.getByText('Opened the title picker')).toBeInTheDocument();
    expect(screen.getByText('(so far)')).toBeInTheDocument();
    expect(screen.getByText('With a friend')).toBeInTheDocument();
    expect(screen.getByText('80%')).toBeInTheDocument();
    expect(screen.getByText('25% of holders')).toBeInTheDocument();
    expect(screen.getByText('50% (9 of 18)')).toBeInTheDocument();
  });
});

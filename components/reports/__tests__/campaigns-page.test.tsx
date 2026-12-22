import type { CampaignsResponse } from '@/types/reports';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import CampaignsPage from '@/app/reports/campaigns/page';

const returned = (measured: number, played: number) => [3, 7, 14].map(days => ({ days, measured, played, pct: measured ? Math.round((played / measured) * 1000) / 10 : null }));

const report: CampaignsResponse = {
  days: 90,
  start: '2026-09-24',
  end: '2026-12-22',
  windows: [3, 7, 14],
  winback_campaign: 'winback',
  campaigns: [
    { campaign: 'winback', kind: 'winback', sent: 106, first_sent: '2026-10-11T13:01:45Z', last_sent: '2026-12-21T15:00:01Z', returned: returned(40, 10), games_14d: 30, games_per_person_14d: 0.75 },
    { campaign: 'grid-final-whistle', kind: 'broadcast', sent: 2146, first_sent: '2026-10-16T08:21:37Z', last_sent: '2026-10-16T08:21:37Z', returned: returned(2146, 0), games_14d: 0, games_per_person_14d: 0 },
  ],
  control: { campaign: 'winback', runs: 2, people: 300, excluded_later_sent: 4, winback_after_days: 60, returned: returned(300, 15), games_14d: 20, games_per_person_14d: 0.07, by_run: [
    { day: '2026-12-21', source: 'rebuilt', sent: 100, people: 250 },
    { day: '2026-12-22', source: 'recorded', sent: 50, people: 50 },
  ] },
};

vi.mock('@/lib/auth', () => ({ useAuth: () => ({ isAuthenticated: true, user: { is_staff: true } }) }));
vi.mock('@/hooks/use-report', () => ({ useReport: () => ({ data: report, error: null, isLoading: false, notDeployed: false, refetch: vi.fn() }) }));
vi.mock('@/components/insights/InsightsShell', () => ({ InsightsShell: ({ children }: { children: React.ReactNode }) => <div>{children}</div> }));

describe('campaigns page', () => {
  it('puts the win-back beside the people the cap left out and says why it is not a random split', () => {
    render(<CampaignsPage />);

    expect(screen.getByText('Left out by the cap')).toBeInTheDocument();
    expect(screen.getAllByText('25% (10 of 40)').length).toBeGreaterThan(0);
    expect(screen.getAllByText('5% (15 of 300)')).toHaveLength(3);
    expect(screen.getByText(/the people left out are older accounts/)).toBeInTheDocument();
    // App#3148: which days use the people the run recorded, which are rebuilt.
    expect(screen.getByText(/1 of 2 days use the people the daily run recorded as held back, as they were that day; the other 1, from before the run recorded them, are rebuilt/)).toBeInTheDocument();
    expect(screen.getByText('Newsletter')).toBeInTheDocument();
  });
});

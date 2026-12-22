import type { AcquisitionResponse } from '@/types/reports';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import AcquisitionPage from '@/app/reports/acquisition/page';

const counts = (signups: number, extra: Partial<AcquisitionResponse['channels'][number]> = {}) => ({
  signups,
  played_measured: signups,
  played: 0,
  played_pct: null,
  day_7_measured: 0,
  day_7_retained: 0,
  day_7_pct: null,
  day_28_measured: 0,
  day_28_retained: 0,
  day_28_pct: null,
  ...extra,
});

const report: AcquisitionResponse = {
  days: 90,
  start: '2026-09-24',
  end: '2026-12-22',
  tracking_since: null,
  played_within_days: 7,
  bands: [{ key: 'day_7', from_day: 7, to_day: 13 }, { key: 'day_28', from_day: 28, to_day: 34 }],
  signups: 12,
  channels: [
    { channel: 'share', ...counts(2, { day_7_measured: 2, day_7_retained: 1, day_7_pct: 50 }) },
    { channel: 'search', ...counts(0) },
    { channel: 'not_recorded', ...counts(10) },
  ],
  sources: [{ source: 'award', channel: 'share', ...counts(2) }],
  share_loop: { weeks: [{ week_start: '2026-12-14', shared: 4, opened: 2, opens: 6, completions: 3 }], totals: { shared: 4, opened: 2, opens: 6, completions: 3, opens_per_share: 1.5, completion_pct: 50 } },
};

vi.mock('@/lib/auth', () => ({ useAuth: () => ({ isAuthenticated: true, user: { is_staff: true } }) }));
vi.mock('@/hooks/use-report', () => ({ useReport: () => ({ data: report, error: null, isLoading: false, notDeployed: false, refetch: vi.fn() }) }));
vi.mock('@/components/insights/InsightsShell', () => ({ InsightsShell: ({ children }: { children: React.ReactNode }) => <div>{children}</div> }));

describe('acquisition page', () => {
  it('shows channels with retention over the people measured, leaves out empty ones, and the share loop', () => {
    render(<AcquisitionPage />);

    expect(screen.getByText('50% (of 2)')).toBeInTheDocument();
    expect(screen.queryByText('Search')).not.toBeInTheDocument();
    expect(screen.getByText(/Nothing recorded yet/)).toBeInTheDocument();
    expect(screen.getByText('1.5 per shared run')).toBeInTheDocument();
    expect(screen.getByText('50% of those who started')).toBeInTheDocument();
  });
});

import type { SignupCohort, SignupsResponse, SignupSteps } from '@/types/reports';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SignupFunnel } from '@/components/reports/panels/SignupFunnel';

const ZERO: SignupSteps = { signed_up: 0, verified: 0, first_game: 0, three_games: 0, week_two: 0 };
const DONE: SignupSteps = { signed_up: 10, verified: 8, first_game: 6, three_games: 4, week_two: 2 };

function cohort(week_start: string, complete: boolean, steps: SignupSteps): SignupCohort {
  return { week_start, complete, ...steps, by_provider: { google: steps, discord: ZERO, email: ZERO } };
}

function report(overrides: Partial<SignupsResponse> = {}): SignupsResponse {
  return {
    weeks: 2,
    start: '2026-12-14',
    end: '2026-12-22',
    horizon_days: 14,
    week_two_from_day: 7,
    min_games: 3,
    steps: ['signed_up', 'verified', 'first_game', 'three_games', 'week_two'],
    providers: ['google', 'discord', 'email'],
    email_verification_enabled: true,
    cohorts: [cohort('2026-11-30', true, DONE), cohort('2026-12-21', false, { ...ZERO, signed_up: 3 })],
    totals: { ...DONE, by_provider: { google: DONE, discord: ZERO, email: ZERO } },
    ...overrides,
  };
}

describe('signupFunnel', () => {
  it('reads each step as a share of signups and marks the week still in progress', () => {
    render(<SignupFunnel data={report()} />);

    expect(screen.getAllByText('60% played · 20% back in week 2')).toHaveLength(2);
    expect(screen.getByRole('img', { name: 'Everyone, Back in week 2: 2' })).toBeInTheDocument();
    expect(screen.getByText('21 Dec (in progress)')).toBeInTheDocument();
    expect(screen.getByText('6 (60%)')).toBeInTheDocument();
  });

  it('says the verified step means nothing while email verification is off', () => {
    render(<SignupFunnel data={report({ email_verification_enabled: false })} />);

    expect(screen.getByText(/password signups are marked verified without a check/)).toBeInTheDocument();
  });
});

'use client';

import type { SignupProvider, SignupsResponse, SignupSteps } from '@/types/reports';
import { useTheme } from 'next-themes';
import { EmptyState } from '@/components/reports/primitives/EmptyState';
import { ReportHead, ReportRow, ReportTable, Td, Th } from '@/components/reports/primitives/ReportTable';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { chartTheme } from '@/lib/chart-theme';

const PROVIDER_LABEL: Record<SignupProvider, string> = { google: 'Google', discord: 'Discord', email: 'Email and password' };

function stepLabels(data: SignupsResponse): Record<keyof SignupSteps, string> {
  return {
    signed_up: 'Signed up',
    verified: 'Verified email',
    first_game: 'First game',
    three_games: `${data.min_games}+ games`,
    week_two: 'Back in week 2',
  };
}

/** Null, never 0, when there is nothing to divide by. */
function share(value: number, total: number): number | null {
  return total > 0 ? Math.round((value / total) * 1000) / 10 : null;
}

function week(value: string): string {
  return new Date(`${value}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

/** One group's steps as bars scaled to its own signups (the `MultiplayerFunnel` shape). */
function Funnel({ title, steps, labels, colours }: { title: string; steps: SignupSteps; labels: Record<keyof SignupSteps, string>; colours: string[] }) {
  const order = Object.keys(labels) as (keyof SignupSteps)[];
  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium">{title}</span>
        <span className="text-xs text-muted-foreground">
          {steps.signed_up === 0
            ? 'no signups'
            : `${share(steps.first_game, steps.signed_up)}% played · ${share(steps.week_two, steps.signed_up)}% back in week 2`}
        </span>
      </div>
      {order.map((step, index) => {
        const width = steps.signed_up > 0 ? (steps[step] / steps.signed_up) * 100 : 0;
        return (
          <div key={step} className="flex items-center gap-2">
            <span className="w-28 shrink-0 text-right text-xs text-muted-foreground">{labels[step]}</span>
            <div className="h-4 flex-1 rounded-sm bg-muted">
              <div
                className="h-4 rounded-sm"
                style={{ width: `${width}%`, backgroundColor: colours[index] }}
                role="img"
                aria-label={`${title}, ${labels[step]}: ${steps[step]}`}
              />
            </div>
            <span className="w-14 shrink-0 text-xs text-foreground/80 tabular-nums">{steps[step].toLocaleString()}</span>
          </div>
        );
      })}
    </div>
  );
}

/**
 * From signup to week two (App#3112): of the people who signed up, how many
 * verified, played, reached three games and came back in their second week,
 * split by how they signed up. Every step is a share of signups, counted in
 * each person's first 14 days, so old weeks are not flattered by more time.
 */
export function SignupFunnel({ data }: { data: SignupsResponse }) {
  const { resolvedTheme } = useTheme();
  const colours = chartTheme(resolvedTheme === 'dark').series.slice(0, 5);
  const labels = stepLabels(data);
  const order = Object.keys(labels) as (keyof SignupSteps)[];
  const complete = data.cohorts.filter(cohort => cohort.complete).length;

  return (
    <Card>
      <CardHeader>
        <CardTitle>From signup to week two</CardTitle>
        <CardDescription>
          {`Weeks of signups (Sofia, Monday first) with each step counted in the person's first ${data.horizon_days} days. `}
          {`Back in week 2: played in days 1–7 and again in days ${data.week_two_from_day + 1}–${data.horizon_days}. `}
          {`The funnels add up the ${complete} weeks that have had their ${data.horizon_days} days; newer weeks are in the table, marked in progress. `}
          Bots, the guest account and inactive accounts are left out.
          {data.email_verification_enabled
            ? ''
            : ' Email verification is switched off, so password signups are marked verified without a check: their verified step says nothing.'}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {data.totals.signed_up === 0
          ? <EmptyState>No complete week of signups yet.</EmptyState>
          : (
              <div className="grid gap-5 md:grid-cols-2">
                <Funnel title="Everyone" steps={data.totals} labels={labels} colours={colours} />
                {data.providers.map(provider => (
                  <Funnel key={provider} title={PROVIDER_LABEL[provider]} steps={data.totals.by_provider[provider]} labels={labels} colours={colours} />
                ))}
              </div>
            )}

        <div className="overflow-x-auto">
          <ReportTable>
            <ReportHead>
              <Th>Week of</Th>
              {order.map(step => <Th key={step} align="right">{labels[step]}</Th>)}
              <Th align="right">Google / Discord / Email</Th>
            </ReportHead>
            <tbody>
              {[...data.cohorts].reverse().map(cohort => (
                <ReportRow key={cohort.week_start} className={cohort.complete ? undefined : 'text-muted-foreground'}>
                  <Td strong>{cohort.complete ? week(cohort.week_start) : `${week(cohort.week_start)} (in progress)`}</Td>
                  {order.map(step => (
                    <Td key={step} align="right">
                      {step === 'signed_up' || cohort.signed_up === 0
                        ? cohort[step].toLocaleString()
                        : `${cohort[step].toLocaleString()} (${share(cohort[step], cohort.signed_up)}%)`}
                    </Td>
                  ))}
                  <Td align="right">{data.providers.map(provider => cohort.by_provider[provider].signed_up).join(' / ')}</Td>
                </ReportRow>
              ))}
            </tbody>
          </ReportTable>
        </div>
      </CardContent>
    </Card>
  );
}

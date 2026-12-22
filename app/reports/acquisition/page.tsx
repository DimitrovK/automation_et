'use client';

import type { AcquisitionChannel, AcquisitionCounts, AcquisitionResponse } from '@/types/reports';
import { useState } from 'react';
import { InsightsShell } from '@/components/insights/InsightsShell';
import { FilterBar, FilterGroup } from '@/components/reports/filters/FilterBar';
import { EmptyState } from '@/components/reports/primitives/EmptyState';
import { ReportPanel } from '@/components/reports/primitives/ReportPanel';
import { ReportHead, ReportRow, ReportTable, Td, Th } from '@/components/reports/primitives/ReportTable';
import { StatFigure } from '@/components/reports/primitives/StatTile';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useReport } from '@/hooks/use-report';
import { useAuth } from '@/lib/auth';
import { ReportsAPI } from '@/lib/reports-api';

/** Days of signups shown. 90 is the backend's default. */
const DAYS = [28, 90, 180, 365];

const CHANNEL_LABEL: Record<AcquisitionChannel, { label: string; hint: string }> = {
  share: { label: 'Share links', hint: 'A shared award or story, a friend link, a Read the Room shared run, or another share code ("other")' },
  campaign: { label: 'Campaigns', hint: 'A link tagged with utm_source: newsletters, posts and ads that tag their links' },
  search: { label: 'Search', hint: 'Google, Bing, DuckDuckGo and other search engines' },
  social: { label: 'Social', hint: 'Facebook, X, Instagram, Reddit, YouTube, TikTok, Discord and others' },
  referral: { label: 'Other sites', hint: 'Any other site that linked here' },
  direct: { label: 'Direct', hint: 'Typed in, a bookmark, or an app that sends no referrer' },
  not_recorded: { label: 'Not recorded', hint: 'Signed up before this was recorded, or from a browser that keeps no site data' },
};

function percent(value: number | null): string {
  return value === null ? '—' : `${value}%`;
}

function rate(value: number | null, measured: number): string {
  return value === null ? '—' : `${value}% (of ${measured.toLocaleString()})`;
}

function day(value: string): string {
  return new Date(`${value}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

function Counts({ row }: { row: AcquisitionCounts }) {
  return (
    <>
      <Td align="right">{row.signups.toLocaleString()}</Td>
      <Td align="right">{rate(row.played_pct, row.played_measured)}</Td>
      <Td align="right">{rate(row.day_7_pct, row.day_7_measured)}</Td>
      <Td align="right">{rate(row.day_28_pct, row.day_28_measured)}</Td>
    </>
  );
}

function CountsHead({ data, first }: { data: AcquisitionResponse; first: string }) {
  const band = (key: 'day_7' | 'day_28') => data.bands.find(item => item.key === key);
  const label = (key: 'day_7' | 'day_28') => {
    const found = band(key);
    return found ? `Back on days ${found.from_day}–${found.to_day}` : key;
  };
  return (
    <ReportHead>
      <Th>{first}</Th>
      <Th align="right">Signups</Th>
      <Th align="right">{`Played in days 0–${data.played_within_days - 1}`}</Th>
      <Th align="right">{label('day_7')}</Th>
      <Th align="right">{label('day_28')}</Th>
    </ReportHead>
  );
}

/**
 * Where new players come from, and whether they stay (App#3111): every signup
 * in one channel by its browser's first visit, with retention measured from
 * the day they joined; and the Read the Room share loop.
 */
export default function AcquisitionPage() {
  const { isAuthenticated, user } = useAuth();
  const enabled = isAuthenticated && !!(user?.is_staff || user?.is_superuser);
  const [days, setDays] = useState(90);
  const state = useReport(
    () => ReportsAPI.getAcquisition(days),
    {},
    enabled,
    'The acquisition endpoint',
    String(days),
  );

  return (
    <InsightsShell
      title="Where players come from"
      description="Signups by the first visit of the browser they signed up on, and how many of them stay. Bots, the guest account and inactive accounts are left out."
    >
      <FilterBar>
        <FilterGroup label="Signups" hint="Sofia days ending today.">
          <Select value={String(days)} onValueChange={next => setDays(Number(next))}>
            <SelectTrigger id="acquisition-days" aria-label="Days" className="h-8 w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {DAYS.map(value => <SelectItem key={value} value={String(value)}>{`Last ${value} days`}</SelectItem>)}
            </SelectContent>
          </Select>
        </FilterGroup>
      </FilterBar>

      <ReportPanel state={state} skeletonClassName="h-96 w-full">
        {(data) => {
          const loop = data.share_loop.totals;
          return (
            <>
              <Card>
                <CardHeader>
                  <CardTitle>Signups by channel</CardTitle>
                  <CardDescription>
                    {`Each signup counts once, by the first visit of the browser it signed up on (first match: a share link, a campaign tag, a search engine, a social site, any other site, else direct). Played in days 0–${data.played_within_days - 1}: a game in the first ${data.played_within_days} days. Back on days N–M: a game in that span after signing up. Each rate counts only people who have passed its days. `}
                    {data.tracking_since
                      ? `Recorded since ${new Date(data.tracking_since).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Europe/Sofia' })}; earlier signups are "not recorded".`
                      : 'Nothing recorded yet: every signup reads "not recorded" until the first new account arrives with its first visit.'}
                  </CardDescription>
                </CardHeader>
                <CardContent className="overflow-x-auto">
                  {data.signups === 0
                    ? <EmptyState>No signups in this window.</EmptyState>
                    : (
                        <ReportTable>
                          <CountsHead data={data} first="Channel" />
                          <tbody>
                            {data.channels.filter(row => row.signups > 0).map(row => (
                              <ReportRow key={row.channel}>
                                <Td strong>
                                  <span title={CHANNEL_LABEL[row.channel]?.hint}>{CHANNEL_LABEL[row.channel]?.label ?? row.channel}</span>
                                </Td>
                                <Counts row={row} />
                              </ReportRow>
                            ))}
                          </tbody>
                        </ReportTable>
                      )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Top sources</CardTitle>
                  <CardDescription>The share code, campaign (source / medium) or referring site behind each channel, most signups first.</CardDescription>
                </CardHeader>
                <CardContent className="overflow-x-auto">
                  {data.sources.length === 0
                    ? <EmptyState>No signups in this window.</EmptyState>
                    : (
                        <ReportTable>
                          <CountsHead data={data} first="Source" />
                          <tbody>
                            {data.sources.map(row => (
                              <ReportRow key={`${row.channel}:${row.source}`}>
                                <Td strong>
                                  {row.source}
                                  <span className="ml-2 text-xs text-muted-foreground">{CHANNEL_LABEL[row.channel]?.label ?? row.channel}</span>
                                </Td>
                                <Counts row={row} />
                              </ReportRow>
                            ))}
                          </tbody>
                        </ReportTable>
                      )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Read the Room share loop</CardTitle>
                  <CardDescription>Runs players shared in this window, and the friends who started and finished them. Counted when a friend starts or finishes a run, never on a page view.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid gap-4 sm:grid-cols-4">
                    <StatFigure label="Runs shared" value={loop.shared.toLocaleString()} />
                    <StatFigure label="Started by a friend" value={loop.opened.toLocaleString()} hint={`${percent(loop.shared ? Math.round((1000 * loop.opened) / loop.shared) / 10 : null)} of shared runs`} />
                    <StatFigure label="Friends who started" value={loop.opens.toLocaleString()} hint={loop.opens_per_share === null ? undefined : `${loop.opens_per_share} per shared run`} />
                    <StatFigure label="Friends who finished" value={loop.completions.toLocaleString()} hint={`${percent(loop.completion_pct)} of those who started`} />
                  </div>
                  {data.share_loop.weeks.length > 0 && (
                    <div className="overflow-x-auto">
                      <ReportTable>
                        <ReportHead>
                          <Th>Week of</Th>
                          <Th align="right">Shared</Th>
                          <Th align="right">Started by a friend</Th>
                          <Th align="right">Friends who started</Th>
                          <Th align="right">Friends who finished</Th>
                        </ReportHead>
                        <tbody>
                          {[...data.share_loop.weeks].reverse().map(row => (
                            <ReportRow key={row.week_start}>
                              <Td strong>{day(row.week_start)}</Td>
                              <Td align="right">{row.shared.toLocaleString()}</Td>
                              <Td align="right">{row.opened.toLocaleString()}</Td>
                              <Td align="right">{row.opens.toLocaleString()}</Td>
                              <Td align="right">{row.completions.toLocaleString()}</Td>
                            </ReportRow>
                          ))}
                        </tbody>
                      </ReportTable>
                    </div>
                  )}
                </CardContent>
              </Card>
            </>
          );
        }}
      </ReportPanel>
    </InsightsShell>
  );
}

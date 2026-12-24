'use client';

import type { FeatureStep } from '@/types/reports';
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

/** Sofia weeks shown. 12 is the backend's default. */
const WEEKS = [4, 12, 26, 52];

const STEP_LABEL: Record<FeatureStep, { label: string; hint: string }> = {
  made_friend: { label: 'Made a friend', hint: 'A friend request accepted, or a friend link used; both people count' },
  read_notification: { label: 'Read a notification', hint: 'Opened one, or cleared them with "mark all read"' },
  unlocked_title: { label: 'Unlocked a title', hint: 'Earned by playing or by completing a profile, so it follows play more than interest' },
  opened_title_picker: { label: 'Opened the title picker', hint: 'Opened the picker with a new title in it' },
  unlocked_achievement: { label: 'Unlocked an achievement', hint: 'Earned by playing, so it follows play more than interest' },
  played_vs_bots: { label: 'Played vs bots', hint: 'Sat in a multiplayer room that started with a bot, by the week it started' },
};

/** A step the backend added before this page knew it still gets a column, under its key. */
function stepLabel(step: string): { label: string; hint?: string } {
  return STEP_LABEL[step as FeatureStep] ?? { label: step };
}

const GROUP_LABEL: Record<string, string> = { with_friend: 'With a friend', without_friend: 'Without a friend' };

function day(value: string): string {
  return new Date(`${value}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

function percent(value: number | null): string {
  return value === null ? '—' : `${value}%`;
}

/**
 * Who uses friends, notifications, titles and achievements, and whether
 * friends go with staying (App#3117). Several epics shipped without a way to
 * judge them; this is that way.
 */
export default function FeaturesPage() {
  const { isAuthenticated, user } = useAuth();
  const enabled = isAuthenticated && !!(user?.is_staff || user?.is_superuser);
  const [weeks, setWeeks] = useState(12);
  const state = useReport(
    () => ReportsAPI.getFeatures(weeks),
    {},
    enabled,
    'The feature adoption endpoint',
    String(weeks),
  );

  return (
    <InsightsShell
      title="Features"
      description="How many players use friends, notifications, titles and achievements each week, and whether players with a friend stay longer. Bots, the guest account and inactive accounts are left out."
    >
      <FilterBar>
        <FilterGroup label="Weeks" hint="Sofia weeks, Monday first, this one included.">
          <Select value={String(weeks)} onValueChange={next => setWeeks(Number(next))}>
            <SelectTrigger id="features-weeks" aria-label="Weeks" className="h-8 w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {WEEKS.map(value => <SelectItem key={value} value={String(value)}>{`Last ${value} weeks`}</SelectItem>)}
            </SelectContent>
          </Select>
        </FilterGroup>
      </FilterBar>

      <ReportPanel state={state} skeletonClassName="h-96 w-full">
        {(data) => {
          const retention = data.friend_retention;
          return (
            <>
              <Card>
                <CardHeader>
                  <CardTitle>Players who used each feature, by week</CardTitle>
                  <CardDescription>
                    {`${day(data.start)} to ${day(data.end)}. Each figure is the people who did it that week, beside the people who played any game. Which title someone displays has no history, so titles are counted as unlocked and as the picker opened; who displays one now is below. Room invites are kept only while they are open, so they cannot be counted.`}
                  </CardDescription>
                </CardHeader>
                <CardContent className="overflow-x-auto">
                  <ReportTable>
                    <ReportHead>
                      <Th>Week of</Th>
                      <Th align="right" title="People who played any game that week">Played</Th>
                      {data.steps.map(step => <Th key={step} align="right" title={stepLabel(step).hint}>{stepLabel(step).label}</Th>)}
                    </ReportHead>
                    <tbody>
                      {[...data.cohorts].reverse().map(week => (
                        <ReportRow key={week.week_start}>
                          <Td strong>
                            {day(week.week_start)}
                            {!week.complete && <span className="ml-1 text-xs font-normal text-muted-foreground">(so far)</span>}
                          </Td>
                          <Td align="right">{week.active_players.toLocaleString()}</Td>
                          {data.steps.map(step => <Td key={step} align="right">{week[step].toLocaleString()}</Td>)}
                        </ReportRow>
                      ))}
                    </tbody>
                  </ReportTable>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Do players with a friend stay longer?</CardTitle>
                  <CardDescription>
                    {`People who played between ${day(retention.start)} and the day before ${day(retention.second_half_start)}, by whether they had an accepted friend before ${day(retention.second_half_start)}. Stayed means they played any game from then to ${day(retention.end)}. It shows who stays, not why: keen players are also the ones who add friends.`}
                  </CardDescription>
                </CardHeader>
                <CardContent className="overflow-x-auto">
                  <ReportTable>
                    <ReportHead>
                      <Th>Group</Th>
                      <Th align="right">People</Th>
                      <Th align="right">Played again</Th>
                      <Th align="right">Stayed</Th>
                    </ReportHead>
                    <tbody>
                      {retention.groups.map(row => (
                        <ReportRow key={row.group}>
                          <Td strong>{GROUP_LABEL[row.group] ?? row.group}</Td>
                          <Td align="right">{row.players.toLocaleString()}</Td>
                          <Td align="right">{row.retained.toLocaleString()}</Td>
                          <Td align="right">{percent(row.retained_pct)}</Td>
                        </ReportRow>
                      ))}
                    </tbody>
                  </ReportTable>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Titles now</CardTitle>
                  <CardDescription>A snapshot of today, whatever weeks are picked: people holding at least one title, and people displaying one on their profile.</CardDescription>
                </CardHeader>
                <CardContent className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                  <StatFigure label="Holding a title" value={data.titles_now.holding.toLocaleString()} />
                  <StatFigure
                    label="Displaying one"
                    value={data.titles_now.displaying.toLocaleString()}
                    hint={data.titles_now.holding > 0 ? `${Math.round((data.titles_now.displaying / data.titles_now.holding) * 100)}% of holders` : undefined}
                  />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Notifications by kind</CardTitle>
                  <CardDescription>
                    {`Notifications sent in these weeks. Read counts a notification opened or cleared with "mark all read", so it is an upper bound. Then a game means the player started any game within ${data.followed_within_hours} hours of reading it, counted on reads at least that old; regulars play daily anyway, so compare kinds with each other rather than read it as cause.`}
                  </CardDescription>
                </CardHeader>
                <CardContent className="overflow-x-auto">
                  {data.notification_kinds.length === 0
                    ? <EmptyState hint="A longer window may reach the last one.">No notifications went out in these weeks.</EmptyState>
                    : (
                        <ReportTable>
                          <ReportHead>
                            <Th>Kind</Th>
                            <Th align="right">Sent</Th>
                            <Th align="right" title="The inbox was opened with it in">Seen</Th>
                            <Th align="right">Read</Th>
                            <Th align="right">Read rate</Th>
                            <Th align="right">Then a game</Th>
                          </ReportHead>
                          <tbody>
                            {data.notification_kinds.map(row => (
                              <ReportRow key={row.kind}>
                                <Td strong>{row.kind}</Td>
                                <Td align="right">{row.sent.toLocaleString()}</Td>
                                <Td align="right">{row.seen.toLocaleString()}</Td>
                                <Td align="right">{row.read.toLocaleString()}</Td>
                                <Td align="right">{percent(row.read_pct)}</Td>
                                <Td align="right">{row.followed_pct === null ? '—' : `${row.followed_pct}% (${row.followed_by_game} of ${row.followed_measured})`}</Td>
                              </ReportRow>
                            ))}
                          </tbody>
                        </ReportTable>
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

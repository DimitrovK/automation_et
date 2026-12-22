'use client';

import type { CampaignControlRun, CampaignOutcome, CampaignReturn } from '@/types/reports';
import { useState } from 'react';
import { InsightsShell } from '@/components/insights/InsightsShell';
import { FilterBar, FilterGroup } from '@/components/reports/filters/FilterBar';
import { EmptyState } from '@/components/reports/primitives/EmptyState';
import { ReportPanel } from '@/components/reports/primitives/ReportPanel';
import { ReportHead, ReportRow, ReportTable, Td, Th } from '@/components/reports/primitives/ReportTable';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useReport } from '@/hooks/use-report';
import { useAuth } from '@/lib/auth';
import { ReportsAPI } from '@/lib/reports-api';

/** Days back a campaign's sends may start. 90 is the backend's default. */
const DAYS = [30, 90, 180, 366];

const KIND_LABEL = { winback: 'Win-back', welcome: 'Welcome', broadcast: 'Newsletter' } as const;

function day(value: string): string {
  return new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Europe/Sofia' });
}

/** "42% (21 of 50)", or a dash until the window has passed anyone. */
function returned(window: CampaignReturn | undefined): string {
  if (!window || window.pct === null) {
    return '—';
  }
  return `${window.pct}% (${window.played} of ${window.measured})`;
}

/**
 * Where the left-out people come from. Since App#3148 each daily run records
 * who the cap held back; days before that are rebuilt from today's settings.
 */
function controlSource(runs: CampaignControlRun[]): string {
  const rebuilt = runs.filter(run => run.source === 'rebuilt').length;
  const recorded = runs.length - rebuilt;
  const asRecorded = 'the people the daily run recorded as held back, as they were that day';
  const asRebuilt = 'rebuilt from today\'s settings and today\'s email consent, since neither was logged then: someone who has opted out since is missing, someone who opted in since counts as left out, and a run stopped by a provider error leaves its unsent people here';
  if (!rebuilt) {
    return `Every day uses ${asRecorded}.`;
  }
  if (!recorded) {
    return `Every day is ${asRebuilt}.`;
  }
  return `${recorded} of ${runs.length} days use ${asRecorded}; the other ${rebuilt}, from before the run recorded them, are ${asRebuilt}.`;
}

function ReturnCells({ outcome }: { outcome: CampaignOutcome }) {
  return (
    <>
      {outcome.returned.map(window => <Td key={window.days} align="right">{returned(window)}</Td>)}
      <Td align="right">{outcome.games_per_person_14d === null ? '—' : outcome.games_per_person_14d}</Td>
    </>
  );
}

/**
 * Do the emails bring players back (App#3113)? Per campaign, the share of
 * recipients who played any game within 3, 7 and 14 days, against the people
 * the win-back's daily cap left out. Decides whether the cap goes back up.
 */
export default function CampaignsPage() {
  const { isAuthenticated, user } = useAuth();
  const enabled = isAuthenticated && !!(user?.is_staff || user?.is_superuser);
  const [days, setDays] = useState(90);
  const state = useReport(
    () => ReportsAPI.getCampaigns(days),
    {},
    enabled,
    'The campaigns reporting endpoint',
    String(days),
  );

  return (
    <InsightsShell
      title="Emails"
      description="Who played after each email: the win-back, the welcome and every newsletter. A window counts only the people it has fully passed, so a send from yesterday never reads as 'did not come back'."
    >
      <FilterBar>
        <FilterGroup label="Sent in" hint="Campaigns with a send in these days.">
          <Select value={String(days)} onValueChange={next => setDays(Number(next))}>
            <SelectTrigger id="campaigns-days" aria-label="Sent in" className="h-8 w-32">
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
          const winback = data.campaigns.find(row => row.campaign === data.winback_campaign);
          return (
            <>
              <Card>
                <CardHeader>
                  <CardTitle>Win-back against the people the cap left out</CardTitle>
                  <CardDescription>
                    {data.control
                      ? `On each of the ${data.control.runs} win-back days, the people the rule picked (no game for ${data.control.winback_after_days} days, said yes to emails) whom the daily cap did not reach, each counted on the first day it left them out. `
                      : 'The win-back did not run in these days, so there is nothing to compare. '}
                    Not a random split: the cap sends to the newest accounts first, so the people left out are older accounts.
                    {data.control ? ` ${controlSource(data.control.by_run)}` : ''}
                    {data.control && data.control.excluded_later_sent > 0
                      ? ` ${data.control.excluded_later_sent} left out and sent the win-back within 14 days are not counted.`
                      : ''}
                  </CardDescription>
                </CardHeader>
                <CardContent className="overflow-x-auto">
                  {data.control
                    ? (
                        <ReportTable>
                          <ReportHead>
                            <Th>Group</Th>
                            <Th align="right">People</Th>
                            {data.windows.map(window => <Th key={window} align="right">{`Played within ${window} days`}</Th>)}
                            <Th align="right" title="Games in the 14 days after, per person 14 days have passed for">Games per person, 14 days</Th>
                          </ReportHead>
                          <tbody>
                            {winback && (
                              <ReportRow>
                                <Td strong>Sent the win-back</Td>
                                <Td align="right">{winback.sent.toLocaleString()}</Td>
                                <ReturnCells outcome={winback} />
                              </ReportRow>
                            )}
                            <ReportRow>
                              <Td strong>Left out by the cap</Td>
                              <Td align="right">{data.control.people.toLocaleString()}</Td>
                              <ReturnCells outcome={data.control} />
                            </ReportRow>
                          </tbody>
                        </ReportTable>
                      )
                    : <EmptyState>No win-back days in this window.</EmptyState>}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Every campaign</CardTitle>
                  <CardDescription>
                    {`Sends from ${day(data.start)} to ${day(data.end)}, newest campaign first. Played means any game, solo or multiplayer.`}
                  </CardDescription>
                </CardHeader>
                <CardContent className="overflow-x-auto">
                  {data.campaigns.length === 0
                    ? <EmptyState hint="A longer window may reach the last one.">No emails went out in these days.</EmptyState>
                    : (
                        <ReportTable>
                          <ReportHead>
                            <Th>Campaign</Th>
                            <Th>Kind</Th>
                            <Th align="right">Sent</Th>
                            <Th align="right">Last sent</Th>
                            {data.windows.map(window => <Th key={window} align="right">{`Played within ${window} days`}</Th>)}
                            <Th align="right" title="Games in the 14 days after, per person 14 days have passed for">Games per person, 14 days</Th>
                          </ReportHead>
                          <tbody>
                            {data.campaigns.map(row => (
                              <ReportRow key={row.campaign}>
                                <Td strong>{row.campaign}</Td>
                                <Td>{KIND_LABEL[row.kind]}</Td>
                                <Td align="right">{row.sent.toLocaleString()}</Td>
                                <Td align="right">{day(row.last_sent)}</Td>
                                <ReturnCells outcome={row} />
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

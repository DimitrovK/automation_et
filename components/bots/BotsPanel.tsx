'use client';

import type { BotPolicy, BotsPanelEmpty, BotsPanelResponse } from '@/types/bots';
import { useState } from 'react';
import { BotsFeedback } from '@/components/bots/BotsFeedback';
import { FilterBar, FilterGroup } from '@/components/reports/filters/FilterBar';
import { EmptyState } from '@/components/reports/primitives/EmptyState';
import { ReportPanel } from '@/components/reports/primitives/ReportPanel';
import { ReportHead, ReportRow, ReportTable, Td, Th } from '@/components/reports/primitives/ReportTable';
import { StatTile } from '@/components/reports/primitives/StatTile';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useReport } from '@/hooks/use-report';
import { BotsAPI } from '@/lib/bots-api';

const DAYS = [7, 28, 90];
const LEVEL_LABEL: Record<string, string> = { EASY: 'Easy', NORMAL: 'Normal', HARD: 'Hard', EXTREME: 'Extreme' };

function dash(value: number | null | undefined, digits = 0): string {
  return value === null || value === undefined ? '—' : value.toFixed(digits);
}

function share(value: number | null): string {
  return value === null ? '—' : `${(value * 100).toFixed(1)}%`;
}

function when(value: string | null): string {
  // A bare YYYY-MM-DD is a calendar day: read and shown in UTC so it never slips a day.
  return value ? new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: value.length === 10 ? 'UTC' : undefined }) : '—';
}

function hasGame(data: BotsPanelResponse | BotsPanelEmpty): data is BotsPanelResponse {
  return data.games.length > 0;
}

function gameLabel(game: string): string {
  return game.toLowerCase().split('_').map(word => word[0].toUpperCase() + word.slice(1)).join(' ');
}

function ApproveButton({ policy, active, onApproved }: { policy: BotPolicy; active?: string; onApproved: () => void }) {
  const stale = policy.based_on !== null && policy.based_on !== active;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const approve = async () => {
    setBusy(true);
    setError(null);
    try {
      await BotsAPI.approve(policy.version);
      onApproved();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Approve failed');
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex flex-col items-end gap-1">
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button size="sm" disabled={busy}>{busy ? 'Approving…' : 'Approve'}</Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{`Make ${policy.version} ACTIVE?`}</AlertDialogTitle>
            <AlertDialogDescription>
              {`New bot seats play with ${policy.version} from now on${active ? `; ${active} is retired` : ''}. Rooms already playing keep their version. Anchors and ratings don't change.`}
              {stale && ` Careful: it was built on ${policy.based_on}, not on ${active ?? 'the active version'}, so it would drop whatever changed since.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={approve}>Approve</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

function Policies({ data, onApproved }: { data: BotsPanelResponse; onApproved: () => void }) {
  const active = data.policies.find(policy => policy.status === 'ACTIVE')?.version;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Policy versions</CardTitle>
        <CardDescription>
          The bots' numbers. Calibration only proposes; a version plays only once someone approves it here (or in Django admin). The game offset moves every level's skill by the same amount; a weekly proposal names the version it was built on.
        </CardDescription>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        <ReportTable>
          <ReportHead>
            <Th>Version</Th>
            <Th>Status</Th>
            <Th>Proposed by</Th>
            <Th align="right">Game offset</Th>
            <Th>Unrated levels</Th>
            <Th>Created</Th>
            <Th>Approved</Th>
            <Th align="right">Evidence</Th>
            <Th align="right"><span className="sr-only">Action</span></Th>
          </ReportHead>
          <tbody>
            {data.policies.map(policy => (
              <ReportRow key={policy.version}>
                <Td strong>{policy.version}</Td>
                <Td>
                  <Badge variant={policy.status === 'ACTIVE' ? 'default' : policy.status === 'PROPOSED' ? 'secondary' : 'outline'}>{policy.status}</Badge>
                </Td>
                <Td>{policy.based_on ? `${policy.proposed_by}, on ${policy.based_on}` : policy.proposed_by}</Td>
                <Td align="right">{dash(policy.game_offset, 2)}</Td>
                <Td>
                  {Object.keys(policy.unrated_levels).length === 0
                    ? '—'
                    : Object.entries(policy.unrated_levels).map(([level, reason]) => (
                        <span key={level} title={reason} className="mr-1">{LEVEL_LABEL[level] ?? level}</span>
                      ))}
                </Td>
                <Td>{when(policy.created_at)}</Td>
                <Td>{policy.approved_at ? `${when(policy.approved_at)} · ${policy.approved_by ?? '—'}` : '—'}</Td>
                <Td align="right">
                  {Object.keys(policy.evidence).length === 0
                    ? '—'
                    : (
                        <details className="text-left">
                          <summary className="cursor-pointer text-xs text-muted-foreground">Show</summary>
                          <pre className="mt-2 max-h-64 max-w-md overflow-auto rounded bg-muted p-2 text-xs">{JSON.stringify(policy.evidence, null, 2)}</pre>
                        </details>
                      )}
                </Td>
                <Td align="right">
                  {policy.status === 'PROPOSED' && data.can_approve && <ApproveButton policy={policy} active={active} onApproved={onApproved} />}
                </Td>
              </ReportRow>
            ))}
          </tbody>
        </ReportTable>
      </CardContent>
    </Card>
  );
}

function Body({ data, onApproved }: { data: BotsPanelResponse; onApproved: () => void }) {
  const { ratings, actions } = data;
  return (
    <>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatTile label="Rated people" value={ratings.people.toLocaleString()} hint={`${ratings.provisional} provisional (under 10 rated games)`} />
        <StatTile label="Rating spread" value={`${dash(ratings.p10)} · ${dash(ratings.p50)} · ${dash(ratings.p90)}`} hint={`10th · median · 90th percentile; range ${dash(ratings.min)}–${dash(ratings.max)}`} />
        <StatTile label={`Bot actions, last ${actions.days} days`} value={actions.total.toLocaleString()} hint={`Errors ${share(actions.error_share)}`} />
        <StatTile label="Action lag" value={`${dash(actions.lag_p50_s, 2)} s`} hint={`Median after the planned time; 95th percentile ${dash(actions.lag_p95_s, 2)} s`} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Games per level and people's score</CardTitle>
          <CardDescription>
            {`Rooms that started in the last ${data.days} days. People's score is their average against the level (win 1, draw ½) in rated rooms, beside what their ratings expected. Ratings are earned against these bots, so settled players sit near it by design; whether a level is off is the weekly check's job (below), which reads people's first rated games.`}
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <ReportTable>
            <ReportHead>
              <Th>Level</Th>
              <Th align="right">Rooms</Th>
              <Th align="right">Rated</Th>
              <Th align="right" title="Person-bot pairs in rated rooms">Pairs</Th>
              <Th align="right">People's score</Th>
              <Th align="right">Ratings expected</Th>
              <Th align="right">Won · drew · lost</Th>
            </ReportHead>
            <tbody>
              {data.levels.map(row => (
                <ReportRow key={row.level}>
                  <Td strong>{LEVEL_LABEL[row.level] ?? row.level}</Td>
                  <Td align="right">{row.matches}</Td>
                  <Td align="right">{row.rated_matches}</Td>
                  <Td align="right">{row.pairs}</Td>
                  <Td align="right">{dash(row.people_score, 3)}</Td>
                  <Td align="right">{dash(row.rating_expected, 3)}</Td>
                  <Td align="right">{`${row.wins} · ${row.draws} · ${row.losses}`}</Td>
                </ReportRow>
              ))}
            </tbody>
          </ReportTable>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Bot action results</CardTitle>
          <CardDescription>{`Every planned bot move due in the last ${actions.days} days, by what came of it.`}</CardDescription>
        </CardHeader>
        <CardContent>
          {actions.total === 0
            ? <EmptyState>No bot actions in this window.</EmptyState>
            : (
                <ul className="flex flex-wrap gap-2 text-sm">
                  {Object.entries(actions.results).sort((a, b) => b[1] - a[1]).map(([result, count]) => (
                    <li key={result}><Badge variant={result === 'error' ? 'destructive' : 'outline'}>{`${result} ${count.toLocaleString()}`}</Badge></li>
                  ))}
                </ul>
              )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Weekly calibration checks</CardTitle>
          <CardDescription>
            Once a week: people's score minus what their ratings expected, in their first 10 rated games against the active version (one value per room, that week's rooms only), pooled across levels with each level's offset. Two weeks in a row with the 95% interval clear of zero (30+ rooms, 8+ people) write a proposal below.
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {data.weeks.length === 0
            ? <EmptyState>No weekly check has run yet.</EmptyState>
            : (
                <ReportTable>
                  <ReportHead>
                    <Th>Week of</Th>
                    <Th>Version</Th>
                    <Th align="right">Rooms</Th>
                    <Th align="right">People</Th>
                    <Th align="right" title="Mean of score minus expected, ± the 95% interval">Residual</Th>
                    <Th>Per level (offset)</Th>
                    <Th>Clear of zero</Th>
                    <Th>Outcome</Th>
                  </ReportHead>
                  <tbody>
                    {data.weeks.map(week => (
                      <ReportRow key={`${week.week_start}-${week.policy_version}`}>
                        <Td strong>{when(week.week_start)}</Td>
                        <Td>{week.policy_version}</Td>
                        <Td align="right">{week.n}</Td>
                        <Td align="right">{week.people}</Td>
                        <Td align="right">{week.residual === null ? '—' : `${week.residual.toFixed(3)} ± ${dash(week.ci95, 3)}`}</Td>
                        <Td>
                          {Object.entries(week.levels).map(([level, cell]) => (
                            <span key={level} className="mr-2 whitespace-nowrap">{`${LEVEL_LABEL[level] ?? level} ${cell.offset >= 0 ? '+' : ''}${cell.offset.toFixed(3)} (n ${cell.n}, ${cell.residual.toFixed(3)})`}</span>
                          ))}
                        </Td>
                        <Td>{week.excludes_zero ? 'Yes' : 'No'}</Td>
                        <Td>{week.proposed_version ? `Proposed ${week.proposed_version}` : week.note}</Td>
                      </ReportRow>
                    ))}
                  </tbody>
                </ReportTable>
              )}
        </CardContent>
      </Card>

      <Policies data={data} onApproved={onApproved} />
      <BotsFeedback game={data.game_type} />
      <p className="text-xs text-muted-foreground">{`Read ${new Date(data.generated_at).toLocaleString('en-GB')}. People only; voided rooms left out.`}</p>
    </>
  );
}

/** The staff Bots panel (App#3206): how each level plays against people, and the calibration proposals to approve. */
export function BotsPanel() {
  const [game, setGame] = useState<string | undefined>(undefined);
  const [days, setDays] = useState(28);
  const state = useReport(() => BotsAPI.getPanel(game, days), {}, true, 'The bots panel endpoint', `${game ?? ''}:${days}`);
  const games = state.data?.games ?? [];
  const selected = game ?? (state.data && hasGame(state.data) ? state.data.game_type : undefined);

  return (
    <div className="space-y-6">
      <FilterBar>
        <FilterGroup label="Game">
          <Select value={selected ?? ''} onValueChange={setGame} disabled={games.length === 0}>
            <SelectTrigger id="bots-game" aria-label="Game" className="h-8 w-44">
              <SelectValue placeholder="Game" />
            </SelectTrigger>
            <SelectContent>
              {games.map(value => <SelectItem key={value} value={value}>{gameLabel(value)}</SelectItem>)}
            </SelectContent>
          </Select>
        </FilterGroup>
        <FilterGroup label="Window" hint="For rooms and scores; actions always cover the last 7 days.">
          <Select value={String(days)} onValueChange={next => setDays(Number(next))}>
            <SelectTrigger id="bots-days" aria-label="Window" className="h-8 w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {DAYS.map(value => <SelectItem key={value} value={String(value)}>{`Last ${value} days`}</SelectItem>)}
            </SelectContent>
          </Select>
        </FilterGroup>
      </FilterBar>
      <ReportPanel state={state} skeletonClassName="h-96 w-full">
        {data => hasGame(data)
          ? <Body data={data} onApproved={state.refetch} />
          : <EmptyState>No game has bots yet.</EmptyState>}
      </ReportPanel>
    </div>
  );
}

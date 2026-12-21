'use client';

import type { SeasonComparison, SeasonComparisonMetric, SeasonReviewWindow } from '@/types/reports';
import { ReportError } from '@/components/reports/primitives/ReportError';
import { ReportHead, ReportRow, ReportTable, Td, Th } from '@/components/reports/primitives/ReportTable';
import { SectionHeader } from '@/components/reports/primitives/SectionHeader';
import { StatTile } from '@/components/reports/primitives/StatTile';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useGameMeta } from '@/hooks/use-game-meta';
import { useSeasonComparison } from '@/hooks/use-season-comparison';

const TOTALS: { key: keyof NonNullable<SeasonComparison['totals']>; label: string }[] = [
  { key: 'games_started', label: 'Games started' },
  { key: 'games_finished', label: 'Games finished' },
  { key: 'distinct_players', label: 'Players' },
  { key: 'mp_player_sessions', label: 'Multiplayer plays' },
];

function pct(now: number, before: number): string {
  if (!before) {
    return now ? 'new' : '—';
  }
  const change = Math.round(((now - before) / before) * 100);
  return `${change > 0 ? '+' : ''}${change}%`;
}

function Change({ metric }: { metric: SeasonComparisonMetric }) {
  const tone = metric.change > 0 ? 'text-emerald-600' : metric.change < 0 ? 'text-rose-600' : 'text-muted-foreground';
  return (
    <p className={`text-sm ${tone}`}>
      {metric.change_pct === null ? '' : `${metric.change_pct > 0 ? '+' : ''}${metric.change_pct}% · `}
      {`before: ${metric.previous.toLocaleString()}`}
    </p>
  );
}

function ReviewCells({ window: w, firstWeek }: { window: SeasonReviewWindow; firstWeek: string | null }) {
  if (w === null) {
    return (
      <>
        <Td align="right"><span className="text-muted-foreground">{firstWeek ? `no data before ${firstWeek}` : 'no data yet'}</span></Td>
        <Td align="right">—</Td>
        <Td align="right">—</Td>
      </>
    );
  }
  return (
    <>
      <Td align="right">{w.rows.toLocaleString()}</Td>
      <Td align="right">{w.flagged.toLocaleString()}</Td>
      <Td align="right">{w.players.toLocaleString()}</Td>
    </>
  );
}

/**
 * The season against the same number of days just before it: games from the reporting rollup,
 * fair play from the weekly review lists. Read only, like the rest of the Season page.
 */
export function SeasonVsBefore({ season, enabled }: { season: number | null; enabled: boolean }) {
  const report = useSeasonComparison(season, enabled);
  const { meta } = useGameMeta(enabled);
  const data = report.data;

  if (report.error) {
    return <ReportError error={report.error} notDeployed={report.notDeployed} onRetry={report.refetch} />;
  }
  if (!data) {
    return <Skeleton className="h-64 w-full" />;
  }
  if (data.upcoming || !data.current || !data.previous || !data.totals) {
    return null;
  }
  const { current, previous } = data;

  return (
    <>
      <SectionHeader
        title="This season vs the same days before it"
        description={`${current.start} → ${current.end} (${current.days} days) against ${previous.start} → ${previous.end}.${data.coverage?.complete ? '' : ' Some days are missing from the rollup, so changes are not shown.'}`}
      />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {TOTALS.map(({ key, label }) => (
          <StatTile key={key} label={label} value={data.totals![key].current.toLocaleString()} delta={<Change metric={data.totals![key]} />} />
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="min-w-0 lg:col-span-3">
          <CardHeader><CardTitle>Games vs before</CardTitle></CardHeader>
          <CardContent className="overflow-x-auto">
            <ReportTable>
              <ReportHead>
                <Th>Game</Th>
                <Th align="right">Started</Th>
                <Th align="right">Before</Th>
                <Th align="right">Change</Th>
                <Th align="right">Players</Th>
                <Th align="right">Before</Th>
              </ReportHead>
              <tbody>
                {(data.games ?? []).map(game => (
                  <ReportRow key={game.game_type}>
                    <Td strong>{meta[game.game_type]?.display_name ?? meta[game.game_type]?.label ?? game.game_type}</Td>
                    <Td align="right">{game.games_started.toLocaleString()}</Td>
                    <Td align="right">{game.previous_games_started.toLocaleString()}</Td>
                    <Td align="right">{pct(game.games_started, game.previous_games_started)}</Td>
                    <Td align="right">{game.distinct_players.toLocaleString()}</Td>
                    <Td align="right">{game.previous_distinct_players.toLocaleString()}</Td>
                  </ReportRow>
                ))}
              </tbody>
            </ReportTable>
          </CardContent>
        </Card>

        <Card className="min-w-0 lg:col-span-2">
          <CardHeader><CardTitle>Fair play vs before</CardTitle></CardHeader>
          <CardContent className="space-y-4 overflow-x-auto">
            <ReportTable>
              <ReportHead>
                <Th>Review list</Th>
                <Th align="right">Weeks read</Th>
                <Th align="right">Flagged</Th>
                <Th align="right">Players</Th>
              </ReportHead>
              <tbody>
                {(data.fair_play ?? []).flatMap(list => [
                  <ReportRow key={`${list.key}-now`}>
                    <Td strong>{`${list.label} · season`}</Td>
                    <ReviewCells window={list.current} firstWeek={list.first_week} />
                  </ReportRow>,
                  <ReportRow key={`${list.key}-before`}>
                    <Td>{`${list.label} · before`}</Td>
                    <ReviewCells window={list.previous} firstWeek={list.first_week} />
                  </ReportRow>,
                ])}
              </tbody>
            </ReportTable>
            {data.season_actions && (
              <p className="text-sm text-muted-foreground">
                {`This season: ${data.season_actions.counted_games.toLocaleString()} counted games, ${data.season_actions.board_reviews} board reviews, ${data.season_actions.removals} removals, ${data.season_actions.voided_games} voided games. Weeks are player-weeks per game; tab-focus and room readings are kept about 30 days, so older weeks are gone.`}
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}

'use client';

import type { BotUsageDifficulty, BotUsageMix, BotUsageResponse } from '@/types/bots';
import { useTheme } from 'next-themes';
import { Fragment } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ChartTooltip } from '@/components/reports/charts/ChartTooltip';
import { ChartLegend } from '@/components/reports/primitives/ChartLegend';
import { Distribution } from '@/components/reports/primitives/Distribution';
import { EmptyState } from '@/components/reports/primitives/EmptyState';
import { ReportPanel } from '@/components/reports/primitives/ReportPanel';
import { ReportHead, ReportRow, ReportTable, Td, Th } from '@/components/reports/primitives/ReportTable';
import { StatTile } from '@/components/reports/primitives/StatTile';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useReport } from '@/hooks/use-report';
import { BotsAPI } from '@/lib/bots-api';
import { chartTheme } from '@/lib/chart-theme';
import { difficultyTier } from '@/lib/data-colours';

const DIFFICULTIES: BotUsageDifficulty[] = ['EASY', 'NORMAL', 'HARD', 'EXTREME'];

function pct(value: number | null): string {
  return value === null ? '—' : `${value}%`;
}

function day(value: string): string {
  // A bare YYYY-MM-DD is a calendar day: read at noon UTC so it never slips a day.
  return new Date(`${value}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
}

function share(part: number, whole: number): string {
  return whole ? `${Math.round((100 * part) / whole)}%` : '—';
}

/** One stacked bar per day: the two series of `keys`, bottom first. */
function DailyBars({ rows, keys }: { rows: BotUsageResponse['days']; keys: [string, string][] }) {
  const { resolvedTheme } = useTheme();
  const theme = chartTheme(resolvedTheme === 'dark');
  const data = rows.map(row => ({ ...row, label: day(row.date) }));
  return (
    <div className="flex h-72 flex-col gap-3">
      <ResponsiveContainer width="100%" height="100%" className="min-h-0 flex-1">
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 8, left: -12 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={theme.grid.stroke} vertical={false} />
          <XAxis dataKey="label" tick={theme.tick} interval="preserveStartEnd" minTickGap={24} />
          <YAxis tick={theme.tick} allowDecimals={false} width={44} />
          <Tooltip content={<ChartTooltip />} cursor={theme.tooltip.cursor} />
          {keys.map(([key, name], index) => (
            <Bar key={key} dataKey={key} name={name} stackId="day" fill={theme.series[index]} maxBarSize={48} />
          ))}
        </BarChart>
      </ResponsiveContainer>
      <ChartLegend series={keys.map(([, name], index) => ({ label: name, colour: theme.series[index] }))} />
    </div>
  );
}

function MixRow({ label, mix }: { label: string; mix: BotUsageMix }) {
  return (
    <ReportRow>
      <Td strong>{label}</Td>
      <Td align="right">{mix.rounds.toLocaleString()}</Td>
      <Td>
        <Distribution
          bands={mix.drawn.map(row => ({ label: difficultyTier(row.difficulty).label, count: row.rounds, pct: row.pct ?? 0 }))}
          bandColours={mix.drawn.map(row => difficultyTier(row.difficulty).dot)}
        />
      </Td>
    </ReportRow>
  );
}

function Body({ data }: { data: BotUsageResponse }) {
  const { totals, follow_up: follow, random_mix: mix } = data;
  const expected = (draw: Record<BotUsageDifficulty, number>) => DIFFICULTIES.map(d => `${difficultyTier(d).label} ${draw[d]}%`).join(' · ');
  return (
    <>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile label="Games against bots" value={totals.games.toLocaleString()} hint={`Since ${day(data.since!)} · ${data.days.at(-1)?.games.toLocaleString() ?? 0} today`} />
        <StatTile label="Players" value={totals.players.toLocaleString()} hint={`${data.days.at(-1)?.new_players ?? 0} new today`} />
        <StatTile label="Rated" value={share(totals.rated, totals.games)} hint={`${totals.rated.toLocaleString()} rated · ${totals.casual.toLocaleString()} casual`} />
        <StatTile
          label="Came back for a 2nd game"
          value={pct(follow.came_back_pct)}
          hint={`${follow.came_back} of ${follow.players} so far · within ${follow.within_days} days: ${follow.measurable ? `${pct(follow.came_back_within_pct)} (${follow.came_back_within} of ${follow.measurable})` : 'nobody is that old yet'}`}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Games against bots per day</CardTitle>
            <CardDescription>Finished rooms with a bot, each once however many people it had.</CardDescription>
          </CardHeader>
          <CardContent>
            <DailyBars rows={data.days} keys={[['casual', 'Casual'], ['rated', 'Rated']]} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Players per day</CardTitle>
            <CardDescription>"New" played their first game against bots that day; "returning" had played one before.</CardDescription>
          </CardHeader>
          <CardContent>
            <DailyBars rows={data.days} keys={[['returning_players', 'Returning'], ['new_players', 'New']]} />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>By game and way to play</CardTitle>
          <CardDescription>Since the first game. A player counts once per row.</CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <ReportTable>
            <ReportHead>
              <Th>Game</Th>
              <Th align="right">Games</Th>
              <Th align="right">Rated</Th>
              <Th align="right">Casual</Th>
              <Th align="right">Players</Th>
            </ReportHead>
            <tbody>
              {data.by_game.map(game => (
                <Fragment key={game.game_type}>
                  <ReportRow>
                    <Td strong>{game.label}</Td>
                    <Td align="right" strong>{game.games.toLocaleString()}</Td>
                    <Td align="right">{game.rated.toLocaleString()}</Td>
                    <Td align="right">{game.casual.toLocaleString()}</Td>
                    <Td align="right">{game.players.toLocaleString()}</Td>
                  </ReportRow>
                  {game.modes.map(mode => (
                    <ReportRow key={mode.mode}>
                      <Td><span className="pl-4 text-muted-foreground">{mode.label}</span></Td>
                      <Td align="right">{mode.games.toLocaleString()}</Td>
                      <Td align="right">{mode.rated.toLocaleString()}</Td>
                      <Td align="right">{mode.casual.toLocaleString()}</Td>
                      <Td align="right">{mode.players.toLocaleString()}</Td>
                    </ReportRow>
                  ))}
                </Fragment>
              ))}
            </tbody>
          </ReportTable>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Random difficulty: what was drawn</CardTitle>
          <CardDescription>
            {`Rounds of the ${mix.rooms.toLocaleString()} rooms set to Random footballer difficulty, by the difficulty each round really drew. Random is the flat draw (${expected(mix.expected.flat)}) except for newcomers, who get ${expected(mix.expected.newcomer)}: casual players under 1200 and rated players in their first 10 rated games.`}
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {mix.all.rounds === 0
            ? <EmptyState>No rounds at Random difficulty yet.</EmptyState>
            : (
                <ReportTable>
                  <ReportHead>
                    <Th>Rooms</Th>
                    <Th align="right">Rounds</Th>
                    <Th>Drawn</Th>
                  </ReportHead>
                  <tbody>
                    <MixRow label="All" mix={mix.all} />
                    <MixRow label="Casual" mix={mix.casual} />
                    <MixRow label="Rated" mix={mix.rated} />
                  </tbody>
                </ReportTable>
              )}
        </CardContent>
      </Card>
      <p className="text-xs text-muted-foreground">People only: staff accounts, bots and retired simulators left out. Days are the server's days. Casual is every room that was not rated, lobbies a host filled included.</p>
    </>
  );
}

/** The bots Usage tab (App#3511): how people use games against bots since the first one. */
export function BotsUsage() {
  const state = useReport(() => BotsAPI.getUsage(), {}, true, 'The bots usage endpoint');
  return (
    <ReportPanel state={state} skeletonClassName="h-96 w-full">
      {data => data.since
        ? <div className="space-y-6"><Body data={data} /></div>
        : <EmptyState>Nobody has played a game against bots yet.</EmptyState>}
    </ReportPanel>
  );
}

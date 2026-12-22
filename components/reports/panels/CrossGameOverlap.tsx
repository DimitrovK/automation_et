'use client';

import type { GameMetaMap } from '@/hooks/use-game-meta';
import type { OverlapResponse } from '@/types/reports';
import { useTheme } from 'next-themes';
import { EmptyState } from '@/components/reports/primitives/EmptyState';
import { GameBadge } from '@/components/reports/primitives/GameBadge';
import { ReportHead, ReportRow, ReportTable, Td, Th } from '@/components/reports/primitives/ReportTable';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { gameName } from '@/hooks/use-game-meta';
import { chartTheme } from '@/lib/chart-theme';

function day(value: string): string {
  return new Date(`${value}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

/** Whole percent of `part` in `whole`; null when there is nothing to divide by. */
function pct(part: number, whole: number): number | null {
  return whole > 0 ? Math.round((part / whole) * 100) : null;
}

/**
 * The ramp step for a share: four bands of 25 points. Text is white on the
 * three darker steps in light mode and the two darker ones in dark mode, dark
 * elsewhere, so it stays readable on the fill.
 */
function cellStyle(share: number, ramp: string[], isDark: boolean): React.CSSProperties {
  const step = Math.min(ramp.length - 1, Math.floor(share / 25));
  const light = isDark ? step < 2 : step >= 1;
  return { backgroundColor: ramp[step], color: light ? '#ffffff' : '#1f2328' };
}

/**
 * Which games the same people play (App#3116). Each row is a game's players;
 * a cell is the share of them who also played the column's game in the same
 * window, so a row reads "Grid players also play …" — where to cross-promote.
 * The diagonal is the game's own players.
 */
export function CoPlayHeatmap({ data, meta }: { data: OverlapResponse; meta: GameMetaMap }) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';
  const { ramp } = chartTheme(isDark);
  // Busiest game first; games nobody played in the window are left out rather than drawn as an empty row.
  const order = data.games
    .map((key, index) => ({ key, index, players: data.matrix[index][index] }))
    .filter(game => game.players > 0)
    .sort((a, b) => b.players - a.players);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Who also plays what</CardTitle>
        <CardDescription>
          {`${day(data.start)} to ${day(data.end)} (the last ${data.days} days, whatever range is picked above). Each row is one game's players; a cell is the share of them who also played the column's game. The diagonal is the game's own players. ${data.players.toLocaleString()} people played anything; bots, the guest account and inactive accounts are left out.`}
        </CardDescription>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        {order.length === 0
          ? <EmptyState hint="A longer window may reach the last games played.">Nobody played in these days.</EmptyState>
          : (
              <ReportTable>
                <ReportHead>
                  <Th>Players of</Th>
                  {order.map(column => (
                    <Th key={column.key} align="right" title={gameName(meta[column.key], column.key)}>
                      <span className="inline-block max-w-20 truncate align-bottom">{gameName(meta[column.key], column.key)}</span>
                    </Th>
                  ))}
                </ReportHead>
                <tbody>
                  {order.map(row => (
                    <ReportRow key={row.key}>
                      <Td><GameBadge gameKey={row.key} meta={meta} href={`/games/${row.key}`} /></Td>
                      {order.map((column) => {
                        const both = data.matrix[row.index][column.index];
                        const rowName = gameName(meta[row.key], row.key);
                        if (row.key === column.key) {
                          return <Td key={column.key} align="right" strong>{row.players.toLocaleString()}</Td>;
                        }
                        const share = pct(both, row.players) ?? 0;
                        const label = `${both.toLocaleString()} of ${row.players.toLocaleString()} ${rowName} players also played ${gameName(meta[column.key], column.key)} (${share}%)`;
                        return (
                          <Td key={column.key} align="right">
                            {both === 0
                              ? <span className="text-muted-foreground/70" title={label} aria-label={label}>—</span>
                              : (
                                  <span
                                    className="inline-block min-w-10 rounded-sm px-1.5 py-0.5 tabular-nums"
                                    style={cellStyle(share, ramp, isDark)}
                                    title={label}
                                    aria-label={label}
                                  >
                                    {share === 0 ? '<1%' : `${share}%`}
                                  </span>
                                )}
                          </Td>
                        );
                      })}
                    </ReportRow>
                  ))}
                </tbody>
              </ReportTable>
            )}
      </CardContent>
    </Card>
  );
}

/**
 * Do people who play several games stay longer (App#3116)? A split window:
 * the first half sorts people by how many games they played in it, and
 * retained means any game in the second half.
 */
export function RetentionByBreadth({ data }: { data: OverlapResponse }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Do multi-game players stay longer?</CardTitle>
        <CardDescription>
          {`People who played between ${day(data.start)} and the day before ${day(data.second_half_start)}, by how many different games they played then. Stayed means they played any game from ${day(data.second_half_start)} to ${day(data.end)}. Measured before it is tested, so playing more games later cannot move anyone into a wider group. It shows who stays, not why: people who try several games also tend to play more.`}
        </CardDescription>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        <ReportTable>
          <ReportHead>
            <Th>Games played</Th>
            <Th align="right">People</Th>
            <Th align="right">Played again</Th>
            <Th align="right">Stayed</Th>
          </ReportHead>
          <tbody>
            {data.breadth.map(row => (
              <ReportRow key={row.games}>
                <Td strong>{row.group}</Td>
                <Td align="right">{row.players.toLocaleString()}</Td>
                <Td align="right">{row.retained.toLocaleString()}</Td>
                <Td align="right">{row.retained_pct === null ? '—' : `${row.retained_pct}%`}</Td>
              </ReportRow>
            ))}
          </tbody>
        </ReportTable>
      </CardContent>
    </Card>
  );
}

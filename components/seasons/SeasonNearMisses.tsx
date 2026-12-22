'use client';

import type { SeasonNearMisses as NearMisses, SeasonNearMissBoard } from '@/types/reports';
import { useState } from 'react';
import { EmptyState } from '@/components/reports/primitives/EmptyState';
import { ReportHead, ReportRow, ReportTable, Td, Th } from '@/components/reports/primitives/ReportTable';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

/** The minimums the "what if" picker offers: every board's list covers at least 1 to 10. */
const MINIMUMS = Array.from({ length: 10 }, (_, index) => index + 1);

function rankedAt(board: SeasonNearMissBoard, minimum: number): number | null {
  return board.ranked_at.find(row => row.min_games === minimum)?.ranked ?? null;
}

/** Players by games played as small bars; the ones short of the minimum in amber. */
function GamesBars({ board }: { board: SeasonNearMissBoard }) {
  const tallest = Math.max(1, ...board.histogram.map(bucket => bucket.players), board.more);
  const bars = [...board.histogram.map(bucket => ({ key: String(bucket.games), ...bucket })), { key: `${board.histogram.length + 1}+`, games: board.histogram.length + 1, players: board.more }];
  return (
    <div className="flex h-8 items-end gap-px" aria-hidden>
      {bars.map(bar => (
        <div
          key={bar.key}
          title={`${bar.key} game${bar.key === '1' ? '' : 's'}: ${bar.players.toLocaleString()} player${bar.players === 1 ? '' : 's'}`}
          className={cn('w-1.5 rounded-t-sm', bar.games < board.min_games ? 'bg-amber-500' : 'bg-emerald-600', bar.players === 0 && 'opacity-20')}
          style={{ height: `${Math.max(8, Math.round((bar.players / tallest) * 100))}%` }}
        />
      ))}
    </div>
  );
}

/**
 * Players short of each board's minimum games (App#3114), and how many would
 * rank at another minimum: what the next season's minimums are set from.
 */
export function SeasonNearMisses({ nearMisses }: { nearMisses: NearMisses }) {
  const [minimum, setMinimum] = useState(1);
  const [everyBoard, setEveryBoard] = useState(false);
  const boards = nearMisses.boards.filter(board => everyBoard || board.main);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Near misses</CardTitle>
        <CardDescription>
          Players in each board&apos;s pool by counted games: amber bars are short of the minimum. Bots, the guest account,
          opted-out, inactive and removed players are never counted, as on the boards. The overall board is not listed.
        </CardDescription>
        <div className="flex flex-wrap items-center gap-4 pt-2 text-sm">
          <label className="flex items-center gap-2">
            If the minimum were
            <select
              aria-label="If the minimum were"
              value={minimum}
              onChange={event => setMinimum(Number(event.target.value))}
              className="h-8 rounded-md border bg-background px-2 font-medium"
            >
              {MINIMUMS.map(value => <option key={value} value={value}>{value}</option>)}
            </select>
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={everyBoard} onChange={event => setEveryBoard(event.target.checked)} />
            Every board (modes, sizes, countries, categories)
          </label>
        </div>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        {boards.length === 0
          ? <EmptyState hint="It fills in once players finish counted games.">No one has played a counted game yet.</EmptyState>
          : (
              <ReportTable>
                <ReportHead>
                  <Th>Board</Th>
                  <Th align="right">Min games</Th>
                  <Th align="right">Ranked</Th>
                  <Th align="right" title="Played, but fewer games than the minimum">Short</Th>
                  <Th title="Players by games played, 1 game on the left">Games played</Th>
                  <Th align="right">{`Ranked at ${minimum}`}</Th>
                </ReportHead>
                <tbody>
                  {boards.map((board) => {
                    const then = rankedAt(board, minimum);
                    const change = then === null ? null : then - board.ranked;
                    return (
                      <ReportRow key={board.board_key}>
                        <Td strong>{board.label}</Td>
                        <Td align="right">{board.min_games}</Td>
                        <Td align="right">{board.ranked.toLocaleString()}</Td>
                        <Td align="right" className={board.short ? 'text-amber-600' : undefined}>{board.short.toLocaleString()}</Td>
                        <Td><GamesBars board={board} /></Td>
                        <Td align="right">
                          {then === null ? '—' : then.toLocaleString()}
                          {change ? <span className="ml-1 text-xs text-muted-foreground">{`(${change > 0 ? '+' : ''}${change.toLocaleString()})`}</span> : null}
                        </Td>
                      </ReportRow>
                    );
                  })}
                </tbody>
              </ReportTable>
            )}
        {nearMisses.not_covered.length > 0 && (
          <p className="mt-2 text-xs text-muted-foreground">{`Not counted yet: ${nearMisses.not_covered.join(', ')}.`}</p>
        )}
      </CardContent>
    </Card>
  );
}

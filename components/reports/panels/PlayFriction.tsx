'use client';

import type { HintUse, PlayFrictionResponse } from '@/types/reports';
import { BarRows } from '@/components/reports/primitives/BarRows';
import { EmptyState } from '@/components/reports/primitives/EmptyState';
import { ReportHead, ReportRow, ReportTable, Td, Th } from '@/components/reports/primitives/ReportTable';
import { StatTile } from '@/components/reports/primitives/StatTile';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { MAGNITUDE_BAR, MAGNITUDE_TRACK } from '@/lib/data-colours';
import { pct } from '@/lib/event-items';

/**
 * Where one game loses people, from the game-event record (App#3180): the item
 * a session was on when it was abandoned, whether a hint or helper turned an
 * item into a solve, and how long the first guess takes per client, device and
 * release. People only.
 */

function hintLabel(kind: string) {
  if (kind === 'NONE') {
    return 'No hint or helper';
  }
  const [type, ...detail] = kind.split(' ');
  const name = type === 'HINT' ? 'Hint' : 'Helper';
  return detail.length ? `${name}: ${detail.join(' ').toLowerCase().replaceAll('_', ' ')}` : name;
}

function hintRows(hints: HintUse[]) {
  return hints.map(hint => ({
    label: hintLabel(hint.kind),
    value: (hint.solve_rate ?? 0) * 100,
    display: pct(hint.solve_rate),
    hint: `of ${hint.items.toLocaleString()} items`,
  }));
}

export function PlayFriction({ data }: { data: PlayFrictionResponse }) {
  const recorded = data.first_guess.some(row => row.client || row.device || row.fe_release);
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile label="Sessions" value={data.sessions.toLocaleString()} hint="Started by people in the window" />
        <StatTile
          label="Abandoned"
          value={data.abandons_tracked && data.abandons !== null ? data.abandons.toLocaleString() : '—'}
          hint={data.abandons_tracked
            ? `${pct(data.abandon_rate)} of ${(data.judged_sessions ?? 0).toLocaleString()} sessions started over a day ago (dailies left out)`
            : 'Not tracked: every session is a daily puzzle'}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Quit points</CardTitle>
          <CardDescription>
            Each place in a session: how many items were played there, and how many abandoned sessions got no
            further. A jump at one position is where people give up on the game, not just on an item. Most solo
            games don&apos;t number their items, so they show one row.
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {data.quit_points.length === 0
            ? <EmptyState hint="Try a wider date range.">No item was played in this window.</EmptyState>
            : (
                <ReportTable>
                  <ReportHead>
                    <Th>Position</Th>
                    <Th align="right">Reached</Th>
                    <Th align="right" title="Abandoned sessions whose furthest item was at this position">Quit here</Th>
                    <Th align="right">Quit rate</Th>
                    <Th align="right" title="Gave up or revealed the answer, then went on">Gave up</Th>
                  </ReportHead>
                  <tbody>
                    {data.quit_points.map(row => (
                      <ReportRow key={row.position ?? 'none'}>
                        <Td strong>{row.position === null ? 'No position' : `#${row.position}`}</Td>
                        <Td align="right">{row.reached.toLocaleString()}</Td>
                        <Td align="right">{row.quit.toLocaleString()}</Td>
                        <Td align="right" strong>{pct(row.quit_rate)}</Td>
                        <Td align="right">{row.gave_up.toLocaleString()}</Td>
                      </ReportRow>
                    ))}
                  </tbody>
                </ReportTable>
              )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Hint usefulness</CardTitle>
          <CardDescription>
            Solve rate of items a hint or helper was used on, next to items with none. People reach for help on
            harder items, and some games only create an item once it is guessed or hinted, so read the rows
            against each other, not as cause and effect.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <BarRows
            rows={hintRows(data.hints)}
            max={100}
            colour={MAGNITUDE_BAR}
            track={MAGNITUDE_TRACK}
            emptyLabel="No item was played in this window."
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Time to first guess</CardTitle>
          <CardDescription>
            From the item appearing to the first guess at it, by client, device and frontend release. Only games
            that record when an item appeared (not Quiz, Line-Up, TenaGoal or Scout).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 overflow-x-auto">
          {!recorded && data.first_guess.length > 0 && (
            <p className="text-sm text-muted-foreground">
              Game events don&apos;t carry the client, device or release yet, so every guess is in one row.
            </p>
          )}
          {data.first_guess.length === 0
            ? <EmptyState>No timed guesses in this window.</EmptyState>
            : (
                <ReportTable>
                  <ReportHead>
                    <Th>Client</Th>
                    <Th>Device</Th>
                    <Th>Release</Th>
                    <Th align="right">Items</Th>
                    <Th align="right">Median</Th>
                    <Th align="right">Slowest 10%</Th>
                  </ReportHead>
                  <tbody>
                    {data.first_guess.map(row => (
                      <ReportRow key={`${row.client}-${row.device}-${row.fe_release}`}>
                        <Td>{row.client ?? 'Not recorded'}</Td>
                        <Td>{row.device ?? 'Not recorded'}</Td>
                        <Td>{row.fe_release ?? 'Not recorded'}</Td>
                        <Td align="right">{row.items.toLocaleString()}</Td>
                        <Td align="right" strong>{row.median_s === null ? '—' : `${row.median_s} s`}</Td>
                        <Td align="right">{row.p90_s === null ? '—' : `over ${row.p90_s} s`}</Td>
                      </ReportRow>
                    ))}
                  </tbody>
                </ReportTable>
              )}
        </CardContent>
      </Card>
    </div>
  );
}

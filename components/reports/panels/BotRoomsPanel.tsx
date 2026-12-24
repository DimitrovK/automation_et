'use client';

import type { BotRoomsReport } from '@/types/reports';
import { ReportHead, ReportRow, ReportTable, Td, Th } from '@/components/reports/primitives/ReportTable';
import { StatTile } from '@/components/reports/primitives/StatTile';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const ORIGIN_LABEL: Record<string, string> = {
  HOST: 'Added to a lobby ("+ Add bot")',
  VS_BOT: '"Play vs bot"',
  QUICK_PLAY: 'Quick Play',
};

function pct(value: number | null): string {
  return value === null ? '—' : `${value}%`;
}

function plural(n: number, one: string, many: string): string {
  return `${n.toLocaleString()} ${n === 1 ? one : many}`;
}

function week(value: string): string {
  return new Date(`${value}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

/**
 * Bots could take people away from playing each other (App#3207). This sets the
 * rooms people play each other in beside the rooms they play bots in, so the
 * trade shows: lonely cancels should fall, human rooms must not.
 */
export function BotRoomsPanel({ report }: { report: BotRoomsReport }) {
  const { public_rooms: open, first_rooms: first } = report;
  const vsBotTotal = report.vs_bot_rooms.reduce((sum, row) => sum + row.solo + row.mixed, 0);
  const peak = Math.max(1, ...report.weekly_human_rooms.map(row => row.rooms));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Bots and the rooms people play each other in</CardTitle>
        <CardDescription>
          Public rooms a person opened, rooms that started with two or more people, and rooms that started with a bot. If bots work, lonely cancels fall and rooms with two or more people hold.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatTile label="Lonely cancels" value={pct(open.lonely_cancel_pct)} hint={`${open.lonely_cancelled.toLocaleString()} of ${open.created.toLocaleString()} public rooms cancelled with nobody else`} />
          <StatTile label="Reached 2+ people" value={pct(open.two_people_pct)} hint={`${open.two_people.toLocaleString()} of ${open.created.toLocaleString()} public rooms`} />
          <StatTile label="First room finished" value={pct(first.finished_first_pct)} hint={`${first.finished_first.toLocaleString()} of ${first.people.toLocaleString()} people whose first multiplayer room was in this window`} />
          <StatTile label="2nd room within 30 days" value={pct(first.second_room_pct)} hint={`${first.second_room_within_30d.toLocaleString()} of ${first.second_room_measurable.toLocaleString()} whose first room is 30+ days old`} />
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-2">
            <h3 className="text-sm font-medium">Rooms that started with two or more people, by week</h3>
            {report.weekly_human_rooms.length === 0
              ? <p className="text-sm text-muted-foreground">None in this window.</p>
              : (
                  <ul className="space-y-1">
                    {report.weekly_human_rooms.map(row => (
                      <li key={row.week_start} className="flex items-center gap-2 text-sm" title={row.partial ? 'Part of a week: the window or today cuts it' : undefined}>
                        <span className="w-16 shrink-0 text-muted-foreground">{week(row.week_start)}</span>
                        <span className={row.partial ? 'h-3 rounded-sm bg-emerald-600/40' : 'h-3 rounded-sm bg-emerald-600'} style={{ width: `${(row.rooms / peak) * 70}%` }} />
                        <span className="tabular-nums">{row.rooms.toLocaleString()}</span>
                        {row.partial && <span className="text-xs text-muted-foreground">(part week)</span>}
                      </li>
                    ))}
                  </ul>
                )}
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-medium">{`Rooms that started with a bot (${vsBotTotal.toLocaleString()})`}</h3>
            <ReportTable>
              <ReportHead>
                <Th>How</Th>
                <Th align="right" title="One person and bots">Solo</Th>
                <Th align="right" title="Two or more people and bots">Mixed</Th>
              </ReportHead>
              <tbody>
                {report.vs_bot_rooms.map(row => (
                  <ReportRow key={row.origin}>
                    <Td>{ORIGIN_LABEL[row.origin] ?? row.origin}</Td>
                    <Td align="right">{row.solo.toLocaleString()}</Td>
                    <Td align="right">{row.mixed.toLocaleString()}</Td>
                  </ReportRow>
                ))}
              </tbody>
            </ReportTable>
            <p className="text-xs text-muted-foreground">
              {`Late joins: ${plural(report.late_join_attempts, 'person', 'people')} tried to join ${plural(report.late_join_rooms, 'room', 'rooms')} that had already started solo against a bot — people who could have played a person. Each person counts once per room.`}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

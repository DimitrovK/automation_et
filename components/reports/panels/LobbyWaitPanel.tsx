'use client';

import type { GameMetaMap } from '@/hooks/use-game-meta';
import type { MultiplayerLobbyRow } from '@/types/reports';
import { EmptyState } from '@/components/reports/primitives/EmptyState';
import { MetricInfo } from '@/components/reports/primitives/MetricInfo';
import { ReportHead, ReportRow, ReportTable, Td, Th } from '@/components/reports/primitives/ReportTable';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { gameName } from '@/hooks/use-game-meta';

/**
 * How long people wait in a lobby before their game starts, and how many lobbies
 * never started with someone's seat left (App#3166, backend App#3364). People's
 * own lobby rooms only, so the base is not the funnel's "rooms created".
 */

/** "45 s", "2 m 05 s", "1 h 03 m": a wait reads in the unit it is long in. */
function duration(seconds: number | null): string {
  if (seconds === null) {
    return '—';
  }
  const total = Math.round(seconds);
  if (total < 60) {
    return `${total} s`;
  }
  if (total < 3600) {
    return `${Math.floor(total / 60)} m ${String(total % 60).padStart(2, '0')} s`;
  }
  return `${Math.floor(total / 3600)} h ${String(Math.floor((total % 3600) / 60)).padStart(2, '0')} m`;
}

export function LobbyWaitPanel({ rows, meta }: { rows: MultiplayerLobbyRow[]; meta: GameMetaMap }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Lobby wait and leaving before the start</CardTitle>
        <CardDescription>
          Lobby rooms people opened in this window (not “Play vs bot” or Quick Play, not bot-hosted; the bots switch doesn't apply). The wait runs from opening the room to the game starting, over the rooms that started. “Left before start” is a room that never started with a person's seat marked left — the hourly sweep of old lobbies marks seats left too, so it runs close to “never started”.
        </CardDescription>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        {rows.length === 0
          ? <EmptyState>No lobby rooms in this window.</EmptyState>
          : (
              <ReportTable>
                <ReportHead>
                  <Th>Game</Th>
                  <Th align="right">
                    Lobby rooms
                    <MetricInfo metric="lobby_rooms" />
                  </Th>
                  <Th align="right" title="Lobby rooms that started: the ones timed">Started</Th>
                  <Th align="right">
                    Wait, median
                    <MetricInfo metric="wait_p50_seconds" />
                  </Th>
                  <Th align="right">Wait, 90th pct</Th>
                  <Th align="right">
                    Left before start
                    <MetricInfo metric="left_before_start_pct" />
                  </Th>
                </ReportHead>
                <tbody>
                  {rows.map(row => (
                    <ReportRow key={row.game_type}>
                      <Td strong>{gameName(meta[row.game_type], row.game_type)}</Td>
                      <Td align="right">{row.lobby_rooms.toLocaleString()}</Td>
                      <Td align="right">{row.wait_rooms.toLocaleString()}</Td>
                      <Td align="right">{duration(row.wait_p50_seconds)}</Td>
                      <Td align="right">{duration(row.wait_p90_seconds)}</Td>
                      <Td align="right">{`${row.left_before_start_pct}% (${row.left_before_start_rooms.toLocaleString()})`}</Td>
                    </ReportRow>
                  ))}
                </tbody>
              </ReportTable>
            )}
      </CardContent>
    </Card>
  );
}

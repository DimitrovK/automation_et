'use client';

import type { LapsedPlayer } from '@/types/reports';
import Link from 'next/link';
import { useState } from 'react';
import { InsightsShell } from '@/components/insights/InsightsShell';
import { FilterBar, FilterGroup } from '@/components/reports/filters/FilterBar';
import { EmptyState } from '@/components/reports/primitives/EmptyState';
import { GameBadge } from '@/components/reports/primitives/GameBadge';
import { ReportPanel } from '@/components/reports/primitives/ReportPanel';
import { ReportHead, ReportRow, ReportTable, Td, Th } from '@/components/reports/primitives/ReportTable';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useGameMeta } from '@/hooks/use-game-meta';
import { useReport } from '@/hooks/use-report';
import { useAuth } from '@/lib/auth';
import { ReportsAPI } from '@/lib/reports-api';

/** How many games before the quiet days make someone a regular. 5 is the backend's default. */
const MIN_GAMES = [3, 5, 10, 20];

function day(value: string): string {
  return new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Europe/Sofia' });
}

/** "Line-Up #3 of 46": a season board key read as a name. */
function place({ game_key: key, rank, size }: LapsedPlayer['season_places'][number]): string {
  const name = key.replace(/^the-/, '').split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
  return `${name} #${rank} of ${size}`;
}

/**
 * Regulars who went quiet (App#3115): played at least N games in the 28 days
 * before the last 14 and nothing since, busiest first. Each name opens the
 * player's own report; the last columns say whether a win-back can still reach
 * them.
 */
export default function LapsedPlayersPage() {
  const { isAuthenticated, user } = useAuth();
  const enabled = isAuthenticated && !!(user?.is_staff || user?.is_superuser);
  const [minGames, setMinGames] = useState(5);
  const { meta } = useGameMeta(enabled);
  const state = useReport(
    () => ReportsAPI.getLapsed(minGames),
    {},
    enabled,
    'The lapsed-players reporting endpoint',
    String(minGames),
  );

  return (
    <InsightsShell
      title="Lapsed regulars"
      description="Players who were regulars and have not played for two weeks: who to reach before they are lost. Bots, the guest account and inactive accounts are left out."
    >
      <FilterBar>
        <FilterGroup label="Regular from" hint="Games in the 28 days before the last 14.">
          <Select value={String(minGames)} onValueChange={next => setMinGames(Number(next))}>
            <SelectTrigger id="lapsed-min-games" aria-label="Regular from" className="h-8 w-28">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MIN_GAMES.map(value => <SelectItem key={value} value={String(value)}>{`${value} games`}</SelectItem>)}
            </SelectContent>
          </Select>
        </FilterGroup>
      </FilterBar>

      <ReportPanel state={state} skeletonClassName="h-96 w-full">
        {data => (
          <Card>
            <CardHeader>
              <CardTitle>{`${data.total.toLocaleString()} lapsed`}</CardTitle>
              <CardDescription>
                {`At least ${data.min_games} games in the ${data.previous_days} days from ${day(data.previous_start)}, none in the last ${data.recent_days} (since ${day(data.recent_start)}).`}
                {data.total > data.players.length ? ` The busiest ${data.players.length} are listed.` : ''}
                {data.season ? ` Season places are ${data.season.name}'s main boards.` : ' No season is live, so no season places.'}
              </CardDescription>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              {data.players.length === 0
                ? <EmptyState hint="A lower number counts more people as regulars.">Nobody who played that much has gone quiet.</EmptyState>
                : (
                    <ReportTable>
                      <ReportHead>
                        <Th>Player</Th>
                        <Th>Main game</Th>
                        <Th align="right">Games before</Th>
                        <Th align="right">Last played</Th>
                        <Th>Season places</Th>
                        <Th title="Agreed to product and win-back emails">Emails</Th>
                        <Th title={`The "${data.winback_campaign}" email, sent once per player`}>Win-back</Th>
                      </ReportHead>
                      <tbody>
                        {data.players.map(player => (
                          <ReportRow key={player.user_id}>
                            <Td strong>
                              <Link href={`/reports/players/${player.user_id}`} className="text-primary hover:underline">{player.username}</Link>
                            </Td>
                            <Td><GameBadge gameKey={player.main_game} meta={meta} /></Td>
                            <Td align="right">{player.previous_games.toLocaleString()}</Td>
                            <Td align="right">{day(player.last_played)}</Td>
                            <Td className="text-muted-foreground">{player.season_places.map(place).join(' · ') || '—'}</Td>
                            <Td>{player.marketing_emails ? 'Yes' : 'No'}</Td>
                            <Td className="text-muted-foreground">{player.winback_sent_at ? `Sent ${day(player.winback_sent_at)}` : '—'}</Td>
                          </ReportRow>
                        ))}
                      </tbody>
                    </ReportTable>
                  )}
            </CardContent>
          </Card>
        )}
      </ReportPanel>
    </InsightsShell>
  );
}

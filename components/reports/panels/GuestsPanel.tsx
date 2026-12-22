'use client';

import type { GameMetaMap } from '@/hooks/use-game-meta';
import type { GuestsResponse } from '@/types/reports';
import { BarRows } from '@/components/reports/primitives/BarRows';
import { ReportHead, ReportRow, ReportTable, Td, Th } from '@/components/reports/primitives/ReportTable';
import { StatTile } from '@/components/reports/primitives/StatTile';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { MAGNITUDE_BAR } from '@/lib/data-colours';

function pct(value: number | null): string {
  return value === null ? '—' : `${value}%`;
}

function day(value: string): string {
  return new Date(`${value}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

function gameName(meta: GameMetaMap, key: string): string {
  return meta[key]?.display_name ?? key;
}

/**
 * Guests (App#3110): every people count elsewhere leaves them out, because all
 * guests share one account. Their browsers still tell them apart, so this
 * counts browsers (a person on two devices counts twice), what share of play
 * they are, and how many became accounts, after how many guest games.
 */
export function GuestsPanel({ data, meta }: { data: GuestsResponse; meta: GameMetaMap }) {
  const { totals, conversion } = data;
  // Before the first recorded link a 0% would read as a finding, not as "not measured yet".
  const tracking = data.tracking_since !== null;
  const separate = data.separate_identity_games.map(key => gameName(meta, key)).join(', ');
  const games = data.by_game.filter(row => row.sessions > 0).sort((a, b) => b.guest_sessions - a.guest_sessions);
  const topGroup = Math.max(1, ...conversion.games_before_signup.groups.map(group => group.people));
  const topLast = Math.max(1, ...conversion.last_game_before_signup.map(row => row.people));

  return (
    <Card>
      <CardHeader>
        <CardTitle>{`Guests — last ${data.days} days`}</CardTitle>
        <CardDescription>
          A guest browser is one browser playing logged out: the same person on two devices, or after clearing site data, counts twice.
          {separate && ` ${separate} keeps its own guest identity, so its guests are left out of the all-games browser counts (their games still count) and never followed to an account.`}
          {' Bots are left out. '}
          {data.tracking_since
            ? `Guests becoming accounts are recorded since ${new Date(data.tracking_since).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Europe/Sofia' })}; nothing older exists.`
            : 'Guests becoming accounts are recorded from this report\'s release on; none yet.'}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatTile label="Guest browsers" value={totals.guest_browsers.toLocaleString()} hint="Distinct browsers that played logged out" />
          <StatTile label="Guest share of games" value={pct(totals.guest_share_pct)} hint={`${totals.guest_sessions.toLocaleString()} of ${totals.sessions.toLocaleString()} games`} />
          <StatTile label="Guests who signed up" value={tracking ? pct(conversion.conversion_rate_pct) : '—'} hint={`${conversion.converted_browsers.toLocaleString()} of the guest browsers that played signed up in this window`} />
          <StatTile label="Signups that were guests first" value={tracking ? pct(conversion.guest_signup_share_pct) : '—'} hint={`${conversion.guest_signups.toLocaleString()} of ${conversion.signups.toLocaleString()} signups`} />
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-2">
            <p className="text-sm font-medium">
              Guest games before signing up
              {conversion.games_before_signup.median !== null && (
                <span className="text-muted-foreground">{` · median ${conversion.games_before_signup.median}`}</span>
              )}
            </p>
            <BarRows
              rows={conversion.guest_signups === 0
                ? []
                : conversion.games_before_signup.groups.map(group => ({ label: `${group.games} ${group.games === '1' ? 'game' : 'games'}`, value: group.people, display: group.people.toLocaleString() }))}
              max={topGroup}
              colour={MAGNITUDE_BAR}
              emptyLabel="No signups from a guest browser in this window."
            />
          </div>
          <div className="space-y-2">
            <p className="text-sm font-medium">Last game played as a guest</p>
            <BarRows
              rows={conversion.last_game_before_signup.map(row => ({ label: gameName(meta, row.game), value: row.people, display: row.people.toLocaleString() }))}
              max={topLast}
              colour={MAGNITUDE_BAR}
              emptyLabel="No signup played as a guest first in this window."
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <ReportTable>
            <ReportHead>
              <Th>Game</Th>
              <Th align="right">Guest browsers</Th>
              <Th align="right">Guest games</Th>
              <Th align="right">Share of the game</Th>
              <Th align="right">Without a browser id</Th>
            </ReportHead>
            <tbody>
              {games.map(row => (
                <ReportRow key={row.game}>
                  <Td strong>{gameName(meta, row.game)}</Td>
                  <Td align="right">{row.guest_browsers.toLocaleString()}</Td>
                  <Td align="right">{row.guest_sessions.toLocaleString()}</Td>
                  <Td align="right">{pct(row.guest_share_pct)}</Td>
                  <Td align="right">{row.open_sessions.toLocaleString()}</Td>
                </ReportRow>
              ))}
            </tbody>
          </ReportTable>
        </div>

        <div className="overflow-x-auto">
          <ReportTable>
            <ReportHead>
              <Th>Day</Th>
              <Th align="right">Guest browsers</Th>
              <Th align="right">Guest games</Th>
              <Th align="right">Share of games</Th>
            </ReportHead>
            <tbody>
              {[...data.daily].reverse().map(row => (
                <ReportRow key={row.date}>
                  <Td strong>{day(row.date)}</Td>
                  <Td align="right">{row.guest_browsers.toLocaleString()}</Td>
                  <Td align="right">{row.guest_sessions.toLocaleString()}</Td>
                  <Td align="right">{pct(row.guest_share_pct)}</Td>
                </ReportRow>
              ))}
            </tbody>
          </ReportTable>
        </div>
      </CardContent>
    </Card>
  );
}

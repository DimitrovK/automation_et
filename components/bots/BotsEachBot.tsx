'use client';

import type { BotPersonaDetail, BotPersonaReportRow, BotVerdictCounts } from '@/types/bots';
import { Bot, Star } from 'lucide-react';
import { useState } from 'react';
import { Distribution } from '@/components/reports/primitives/Distribution';
import { EmptyState } from '@/components/reports/primitives/EmptyState';
import { ReportPanel } from '@/components/reports/primitives/ReportPanel';
import { ReportHead, ReportRow, ReportTable, Td, Th } from '@/components/reports/primitives/ReportTable';
import { StatTile } from '@/components/reports/primitives/StatTile';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { useReport } from '@/hooks/use-report';
import { BotsAPI } from '@/lib/bots-api';
import { difficultyTier } from '@/lib/data-colours';
import { cn } from '@/lib/utils';

/** "How was this bot?" as bands: easy reads green, right blue, hard orange (the level palette's first three). */
const VERDICT_BANDS: [keyof Omit<BotVerdictCounts, 'total'>, string, string][] = [
  ['too_easy', 'Too easy', 'EASY'],
  ['about_right', 'About right', 'NORMAL'],
  ['too_hard', 'Too hard', 'HARD'],
];

function pct(value: number | null): string {
  return value === null ? '—' : `${Math.round(value)}%`;
}

function monthName(month: string): string {
  return new Date(`${month}-15T12:00:00Z`).toLocaleDateString('en-GB', { month: 'long', timeZone: 'UTC' });
}

function Face({ row, size = 'size-8' }: { row: Pick<BotPersonaReportRow, 'avatar_url' | 'name'>; size?: string }) {
  if (!row.avatar_url) {
    return <span className={cn('flex shrink-0 items-center justify-center rounded-full bg-muted', size)}><Bot className="size-1/2 text-muted-foreground" /></span>;
  }
  return (
    // eslint-disable-next-line next/no-img-element -- the site's own drawing, like NationFlag
    <img src={row.avatar_url} alt="" className={cn('shrink-0 rounded-full bg-muted object-cover', size)} />
  );
}

function LevelChip({ level }: { level: string }) {
  const tier = difficultyTier(level);
  return <span className={cn('rounded px-1.5 py-0.5 text-xs font-medium', tier.chip)}>{tier.label}</span>;
}

function Verdicts({ counts }: { counts: BotVerdictCounts }) {
  if (!counts.total) {
    return <span className="text-muted-foreground">—</span>;
  }
  return (
    <Distribution
      bands={VERDICT_BANDS.map(([key, label]) => ({ label, count: counts[key], pct: Math.round((100 * counts[key]) / counts.total) }))}
      bandColours={VERDICT_BANDS.map(([, , tier]) => difficultyTier(tier).dot)}
    />
  );
}

function Stars({ stars }: { stars: BotPersonaReportRow['stars'] }) {
  const items: [string, number | null, string][] = [['Win', stars.win, 'People who beat it'], ['Margin', stars.margin, 'People who beat it by the margin'], ['Clean', stars.clean, 'People who beat it with no wrong guess']];
  return (
    <span className="inline-flex gap-2 whitespace-nowrap">
      {items.map(([label, value, title]) => (
        <span key={label} title={`${title}: ${value ?? 'not measured in this game'}`} className="inline-flex items-center gap-0.5">
          <Star className="size-3 fill-amber-400 text-amber-400" />
          <span className="tabular-nums">{value ?? '—'}</span>
        </span>
      ))}
    </span>
  );
}

function Detail({ data }: { data: BotPersonaDetail }) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3">
        <StatTile label={`Games in ${monthName(data.month)}`} value={data.games_this_month.toLocaleString()} hint={`${data.games.toLocaleString()} all time · ${data.players.toLocaleString()} players`} />
        <StatTile label="People's win %" value={pct(data.people_win_pct)} hint={`${data.record.wins} won · ${data.record.draws} drawn · ${data.record.losses} lost`} />
        <StatTile label="In their collection" value={pct(data.collection.pct)} hint={`${data.collection.beaten_by} of ${data.collection.players} players beat it at least once`} />
        <StatTile label="Rated" value={pct(data.rated_share)} hint={`${data.lines_said.toLocaleString()} lines said`} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Stars people earned</CardTitle>
          <CardDescription>{`People who earned each star against it at least once: a win, a win by ${data.margin} or more (lives in Elimination), a win with no wrong guess.`}</CardDescription>
        </CardHeader>
        <CardContent className="flex gap-6 text-sm">
          {([['Win', data.stars.win], [`By ${data.margin}+`, data.stars.margin], ['No wrong guess', data.stars.clean]] as const).map(([label, value]) => (
            <div key={label} className="flex items-center gap-1.5">
              <Star className="size-4 fill-amber-400 text-amber-400" />
              <span className="font-semibold tabular-nums">{value ?? '—'}</span>
              <span className="text-muted-foreground">{label}</span>
            </div>
          ))}
        </CardContent>
      </Card>

      {data.by_mode.length > 0 && (
        <Card>
          <CardHeader><CardTitle>By way to play</CardTitle></CardHeader>
          <CardContent>
            <ReportTable>
              <ReportHead>
                <Th>Mode</Th>
                <Th align="right">Games</Th>
                <Th align="right">People's win %</Th>
              </ReportHead>
              <tbody>
                {data.by_mode.map(mode => (
                  <ReportRow key={mode.mode}>
                    <Td strong>{mode.label}</Td>
                    <Td align="right">{mode.games.toLocaleString()}</Td>
                    <Td align="right">{pct(mode.people_win_pct)}</Td>
                  </ReportRow>
                ))}
              </tbody>
            </ReportTable>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>How was this bot?</CardTitle>
          <CardDescription>{`${data.verdicts.total.toLocaleString()} answers from people, all time.`}</CardDescription>
        </CardHeader>
        <CardContent>
          {data.verdicts.total === 0
            ? <EmptyState>Nobody has rated this bot yet.</EmptyState>
            : (
                <ReportTable>
                  <ReportHead>
                    <Th>Mode</Th>
                    <Th align="right">Answers</Th>
                    <Th>Verdict</Th>
                  </ReportHead>
                  <tbody>
                    <ReportRow>
                      <Td strong>All</Td>
                      <Td align="right">{data.verdicts.total}</Td>
                      <Td><Verdicts counts={data.verdicts} /></Td>
                    </ReportRow>
                    {data.verdicts_by_mode.map(mode => (
                      <ReportRow key={mode.mode}>
                        <Td><span className="pl-4 text-muted-foreground">{mode.label}</span></Td>
                        <Td align="right">{mode.total}</Td>
                        <Td><Verdicts counts={mode} /></Td>
                      </ReportRow>
                    ))}
                  </tbody>
                </ReportTable>
              )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Lines said</CardTitle>
          <CardDescription>Every line it has, by moment, most said first. Lines never said show 0; a line that is switched off says so.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {data.lines.length === 0 && <EmptyState>This bot has no lines.</EmptyState>}
          {data.lines.map(block => (
            <div key={block.moment}>
              <div className="mb-1 flex items-baseline justify-between text-sm">
                <span className="font-medium">{block.label}</span>
                <span className="text-muted-foreground tabular-nums">{`${block.said.toLocaleString()} said`}</span>
              </div>
              <ReportTable>
                <tbody>
                  {block.lines.map(line => (
                    <ReportRow key={line.line_id ?? `said:${line.text}`}>
                      <Td className={cn(line.said === 0 && 'text-muted-foreground')}>
                        {`“${line.text}”`}
                        {line.enabled === false && <span className="ml-2 text-xs text-muted-foreground">(off)</span>}
                        {line.line_id === null && <span className="ml-2 text-xs text-muted-foreground">(greeting field or a deleted line)</span>}
                      </Td>
                      <Td align="right" className={cn('w-16 tabular-nums', line.said === 0 && 'text-muted-foreground')}>{line.said.toLocaleString()}</Td>
                    </ReportRow>
                  ))}
                </tbody>
              </ReportTable>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

function BotSheet({ row, onClose }: { row: BotPersonaReportRow | null; onClose: () => void }) {
  const state = useReport(() => BotsAPI.getPersona(row!.key), {}, row !== null, 'The per-bot endpoint', row?.key ?? '');
  return (
    <Sheet open={row !== null} onOpenChange={open => !open && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-2xl">
        {row && (
          <>
            <SheetHeader className="mb-4">
              <div className="flex items-center gap-3">
                <Face row={row} size="size-14" />
                <div className="space-y-1">
                  <SheetTitle>{row.name}</SheetTitle>
                  <SheetDescription className="flex items-center gap-2">
                    <LevelChip level={row.level} />
                    <span>{`Rating ${row.rating}`}</span>
                    {!row.enabled && <span className="text-xs">· switched off</span>}
                  </SheetDescription>
                </div>
              </div>
            </SheetHeader>
            <ReportPanel state={state} skeletonClassName="h-96 w-full">
              {data => <Detail data={data} />}
            </ReportPanel>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

function Tiles({ rows }: { rows: BotPersonaReportRow[] }) {
  const played = rows.filter(row => row.games > 0);
  const most = [...played].sort((a, b) => b.games - a.games)[0];
  const toughest = [...played].sort((a, b) => (a.people_win_pct ?? 0) - (b.people_win_pct ?? 0))[0];
  const verdicts = rows.reduce((sum, row) => sum + row.verdicts.total, 0);
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      <StatTile label="Bots" value={rows.filter(row => row.enabled).length.toLocaleString()} hint={`${played.length} have played people`} />
      <StatTile label="Most played" value={most?.name ?? '—'} hint={most ? `${most.games.toLocaleString()} games` : 'No games yet'} />
      <StatTile label="Toughest for people" value={toughest?.name ?? '—'} hint={toughest ? `People win ${pct(toughest.people_win_pct)} of ${toughest.record.wins + toughest.record.draws + toughest.record.losses} games` : 'No games yet'} />
      <StatTile label="Verdicts" value={verdicts.toLocaleString()} hint={'"How was this bot?" answers'} />
    </div>
  );
}

/** The bots "Each bot" tab (App#3512): every bot's numbers against people, weakest first; a row opens that bot. */
export function BotsEachBot() {
  const state = useReport(() => BotsAPI.getPersonas(), {}, true, 'The bots personas endpoint');
  const [open, setOpen] = useState<BotPersonaReportRow | null>(null);
  return (
    <ReportPanel state={state} skeletonClassName="h-96 w-full">
      {data => (
        <div className="space-y-6">
          <Tiles rows={data.personas} />
          <Card>
            <CardHeader>
              <CardTitle>Every bot, weakest first</CardTitle>
              <CardDescription>{`Games are rooms (${monthName(data.month)} and all time). People's win % is each person against this bot, a draw no win. Collection: players who beat it at least once. Stars: people who earned a win, a win by ${data.margin}+, a win with no wrong guess. Click a bot for its lines and verdicts.`}</CardDescription>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <ReportTable>
                <ReportHead>
                  <Th>Bot</Th>
                  <Th>Level</Th>
                  <Th align="right">Rating</Th>
                  <Th align="right" title={`Games in ${monthName(data.month)} / all time`}>Games</Th>
                  <Th align="right">Players</Th>
                  <Th align="right">People win</Th>
                  <Th align="right">Rated</Th>
                  <Th align="right" title="Players who beat it at least once, of the players who played it">Collection</Th>
                  <Th title="People who earned a win / margin / clean star">Stars</Th>
                  <Th align="right">Lines</Th>
                  <Th className="min-w-40">How was this bot?</Th>
                </ReportHead>
                <tbody>
                  {data.personas.map(row => (
                    <tr key={row.key} className="cursor-pointer border-b last:border-0 hover:bg-muted/40" onClick={() => setOpen(row)}>
                      <Td strong>
                        {/* The row opens it; the button gives it a keyboard stop (its click bubbles to the row). */}
                        <button type="button" className="flex items-center gap-2 text-left hover:underline">
                          <Face row={row} />
                          <span>{row.name}</span>
                          {!row.enabled && <span className="text-xs font-normal text-muted-foreground">off</span>}
                        </button>
                      </Td>
                      <Td><LevelChip level={row.level} /></Td>
                      <Td align="right" className="tabular-nums">{row.rating}</Td>
                      <Td align="right" className="whitespace-nowrap tabular-nums">
                        <span className="font-medium text-foreground">{row.games_this_month.toLocaleString()}</span>
                        <span className="text-muted-foreground">{` / ${row.games.toLocaleString()}`}</span>
                      </Td>
                      <Td align="right" className="tabular-nums">{row.players.toLocaleString()}</Td>
                      <Td align="right" className="tabular-nums">{pct(row.people_win_pct)}</Td>
                      <Td align="right" className="tabular-nums">{pct(row.rated_share)}</Td>
                      <Td align="right" className="whitespace-nowrap tabular-nums">{row.players ? `${row.collection.beaten_by} of ${row.collection.players}` : '—'}</Td>
                      <Td><Stars stars={row.stars} /></Td>
                      <Td align="right" className="tabular-nums">{row.lines_said.toLocaleString()}</Td>
                      <Td><Verdicts counts={row.verdicts} /></Td>
                    </tr>
                  ))}
                </tbody>
              </ReportTable>
            </CardContent>
          </Card>
          <p className="text-xs text-muted-foreground">People only: staff accounts, bots and retired simulators left out, and rooms not really played (a bot switched off, at fault, or the room ended early). Every game against bots counts.</p>
          <BotSheet row={open} onClose={() => setOpen(null)} />
        </div>
      )}
    </ReportPanel>
  );
}

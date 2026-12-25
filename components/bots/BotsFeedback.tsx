'use client';

import type { BotFeedbackResponse, BotVerdictRow } from '@/types/bots';
import { useState } from 'react';
import { BarRows } from '@/components/reports/primitives/BarRows';
import { PanelCard } from '@/components/reports/primitives/PanelCard';
import { ReportPanel } from '@/components/reports/primitives/ReportPanel';
import { ReportHead, ReportRow, ReportTable, Td, Th } from '@/components/reports/primitives/ReportTable';
import { StatTile } from '@/components/reports/primitives/StatTile';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useReport } from '@/hooks/use-report';
import { BotsAPI } from '@/lib/bots-api';
import { MAGNITUDE_BAR, MAGNITUDE_TRACK } from '@/lib/data-colours';

/**
 * What people said about playing against bots (App#3355), from the staff read of
 * App#3354: the survey after a person's 1st and 5th game against bots, what they
 * want improved, their comments, and "How was this bot?" per bot and way to play.
 * The Release 2 decision (App#3213) is written from this panel.
 */

/** The feedback store started with App#3354 (Dec 2026), so the backend's longest window holds all of Release 1 for now. */
const DAYS = [7, 14, 28, 90];
const DEFAULT_DAYS = 90;
const COMMENTS_PER_PAGE = 5;
const LEVEL_LABEL: Record<string, string> = { EASY: 'Easy', NORMAL: 'Normal', HARD: 'Hard', EXTREME: 'Extreme' };
/** The survey's fixed choices (bots.models.ImproveChoice), in its order; an unknown one shows its key. */
const IMPROVE_LABEL: Record<string, string> = {
  too_easy: 'Bots too easy',
  too_hard: 'Bots too hard',
  too_slow: 'Too slow',
  too_fast: 'Too fast',
  more_bots: 'Want more bots',
  want_rated: 'Want rated games',
  other: 'Other',
};

/** HEAD_TO_HEAD → "Head to head". */
function modeLabel(value: string): string {
  const words = value.toLowerCase().replaceAll('_', ' ');
  return words ? words[0].toUpperCase() + words.slice(1) : '—';
}

function score(value: number | null): string {
  return value === null ? '—' : `${value.toFixed(2)} / 5`;
}

function answers(n: number): string {
  return `${n.toLocaleString()} ${n === 1 ? 'answer' : 'answers'}`;
}

function Survey({ data }: { data: BotFeedbackResponse }) {
  const surveys = Object.entries(data.feature.by_survey).sort((a, b) => Number(a[0]) - Number(b[0]));
  return (
    <div className="grid grid-cols-2 gap-4">
      {surveys.map(([after, row]) => (
        <StatTile key={after} label={`After game ${after}`} value={score(row.avg_score)} hint={answers(row.answers)} />
      ))}
    </div>
  );
}

function Improve({ improve }: { improve: Record<string, number> }) {
  const rows = Object.entries(improve).map(([choice, count]) => ({ label: IMPROVE_LABEL[choice] ?? choice, value: count, display: count.toLocaleString() }));
  const peak = Math.max(1, ...rows.map(row => row.value));
  const picked = rows.some(row => row.value > 0);
  return (
    <div className="space-y-2">
      <h3 className="text-sm font-medium">What should we improve?</h3>
      {picked
        ? <BarRows rows={rows} max={peak} colour={MAGNITUDE_BAR} track={MAGNITUDE_TRACK} emptyLabel="No choices." />
        : <p className="text-sm text-muted-foreground">Nobody picked anything yet.</p>}
      <p className="text-xs text-muted-foreground">People can pick several (or none), so the counts don't add up to the answers.</p>
    </div>
  );
}

function Comments({ comments }: { comments: BotFeedbackResponse['feature']['comments'] }) {
  const [page, setPage] = useState(0);
  const pages = Math.max(1, Math.ceil(comments.length / COMMENTS_PER_PAGE));
  const current = Math.min(page, pages - 1);
  const shown = comments.slice(current * COMMENTS_PER_PAGE, (current + 1) * COMMENTS_PER_PAGE);
  return (
    <div className="space-y-2">
      <h3 className="text-sm font-medium">Latest comments</h3>
      {comments.length === 0
        ? <p className="text-sm text-muted-foreground">No comments in this window.</p>
        : (
            <>
              <ul className="divide-y rounded-md border">
                {shown.map(item => (
                  <li key={`${item.at}-${item.comment}`} className="space-y-1 px-3 py-2">
                    <p className="text-sm whitespace-pre-wrap">{item.comment}</p>
                    <p className="text-xs text-muted-foreground">
                      {`${new Date(item.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} · after game ${item.after_games} · ${item.score} / 5`}
                    </p>
                  </li>
                ))}
              </ul>
              {pages > 1 && (
                <div className="flex items-center justify-end gap-2 text-xs text-muted-foreground">
                  <span>{`Page ${current + 1} of ${pages}`}</span>
                  <Button size="sm" variant="outline" disabled={current === 0} onClick={() => setPage(current - 1)}>Newer</Button>
                  <Button size="sm" variant="outline" disabled={current === pages - 1} onClick={() => setPage(current + 1)}>Older</Button>
                </div>
              )}
            </>
          )}
    </div>
  );
}

function VerdictSplit({ row }: { row: BotVerdictRow }) {
  const total = row.too_easy + row.about_right + row.too_hard;
  const parts = [
    { key: 'easy', n: row.too_easy, className: 'bg-sky-500/70', name: 'too easy' },
    { key: 'right', n: row.about_right, className: 'bg-emerald-500/70', name: 'about right' },
    { key: 'hard', n: row.too_hard, className: 'bg-rose-500/70', name: 'too hard' },
  ];
  return (
    <div className="flex h-2 w-32 overflow-hidden rounded-full bg-muted" role="img" aria-label={parts.map(part => `${part.n} ${part.name}`).join(', ')}>
      {total > 0 && parts.map(part => <span key={part.key} aria-hidden className={part.className} style={{ width: `${(part.n / total) * 100}%` }} />)}
    </div>
  );
}

function Verdicts({ verdicts }: { verdicts: BotVerdictRow[] }) {
  return (
    <div className="space-y-2">
      <h3 className="text-sm font-medium">How was this bot?</h3>
      {verdicts.length === 0
        ? <p className="text-sm text-muted-foreground">No verdicts in this window.</p>
        : (
            <div className="overflow-x-auto">
              <ReportTable>
                <ReportHead>
                  <Th>Bot</Th>
                  <Th>Level</Th>
                  <Th>Way to play</Th>
                  <Th align="right">Too easy</Th>
                  <Th align="right">About right</Th>
                  <Th align="right">Too hard</Th>
                  <Th><span className="sr-only">Split</span></Th>
                </ReportHead>
                <tbody>
                  {verdicts.map(row => (
                    <ReportRow key={`${row.persona_key}-${row.mode}`}>
                      <Td strong>{row.name}</Td>
                      <Td>{LEVEL_LABEL[row.level] ?? row.level}</Td>
                      <Td>{modeLabel(row.mode)}</Td>
                      <Td align="right">{row.too_easy}</Td>
                      <Td align="right">{row.about_right}</Td>
                      <Td align="right">{row.too_hard}</Td>
                      <Td><VerdictSplit row={row} /></Td>
                    </ReportRow>
                  ))}
                </tbody>
              </ReportTable>
            </div>
          )}
    </div>
  );
}

function Body({ data }: { data: BotFeedbackResponse }) {
  return (
    <div className="space-y-6">
      <Survey data={data} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Improve improve={data.feature.improve} />
        <Comments key={`${data.game}:${data.days}`} comments={data.feature.comments} />
      </div>
      <Verdicts verdicts={data.verdicts} />
    </div>
  );
}

function headline(data: BotFeedbackResponse | null): string | undefined {
  if (!data) {
    return undefined;
  }
  const total = Object.values(data.feature.by_survey).reduce((sum, row) => sum + row.answers, 0);
  const verdicts = data.verdicts.reduce((sum, row) => sum + row.too_easy + row.about_right + row.too_hard, 0);
  return `${answers(total)} · ${verdicts.toLocaleString()} bot ${verdicts === 1 ? 'verdict' : 'verdicts'}`;
}

/** The Feedback panel of the staff Bots page, for the game picked above it. */
export function BotsFeedback({ game }: { game: string }) {
  const [days, setDays] = useState(DEFAULT_DAYS);
  const state = useReport(() => BotsAPI.getFeedback(game, days), {}, true, 'The bots feedback endpoint', `${game}:${days}`);

  return (
    <PanelCard
      id="bots-feedback"
      title="Feedback"
      defaultOpen
      summary={headline(state.data)}
      description="The survey after a person's 1st and 5th finished game against bots (“How do you like playing against bots?”, 1–5), what they want improved, their comments, and “How was this bot?”. Answers are dated when first given; no names."
      actions={(
        <Select value={String(days)} onValueChange={next => setDays(Number(next))}>
          <SelectTrigger id="bots-feedback-days" aria-label="Feedback window" className="h-8 w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {DAYS.map(value => <SelectItem key={value} value={String(value)}>{`Last ${value} days`}</SelectItem>)}
          </SelectContent>
        </Select>
      )}
    >
      <ReportPanel state={state} skeletonClassName="h-64 w-full">
        {data => <Body data={data} />}
      </ReportPanel>
    </PanelCard>
  );
}

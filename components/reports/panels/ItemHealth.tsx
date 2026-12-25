'use client';

import type { ReactNode } from 'react';
import type { DifficultyCurveRow, ItemHealthResponse, ItemRef } from '@/types/reports';
import { EmptyState } from '@/components/reports/primitives/EmptyState';
import { ReportHead, ReportRow, ReportTable, Td, Th } from '@/components/reports/primitives/ReportTable';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { pct, tierOf } from '@/lib/event-items';
import { cn } from '@/lib/utils';

/**
 * One game's items, read from the game-event record (App#3180): which ones
 * nobody solves, which "wrong" answer suspiciously many people give, which play
 * like another difficulty, and the curve the tiers make.
 *
 * People only. An attempt is one session's go at one item, so a game with no
 * right answer (Read the Room) has nothing here. Items are shown by their own
 * ids (the game's row and the footballer or team it is about): names differ by
 * game, and the ids are what the game's admin page searches by.
 */

export function TierChip({ difficulty }: { difficulty: number | null }) {
  const tier = tierOf(difficulty);
  if (!tier) {
    return <span className="text-xs text-muted-foreground">No tier</span>;
  }
  return <span className={cn('rounded px-1.5 py-0.5 text-xs font-medium', tier.chip)}>{tier.label}</span>;
}

function kindLabel(kind: string) {
  const words = kind.toLowerCase().replaceAll('_', ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export function ItemCell({ item }: { item: ItemRef }) {
  return (
    <>
      <span className="font-medium text-foreground">{`${kindLabel(item.item_kind)} #${item.item_id}`}</span>
      {item.subject_id !== null && (
        <span className="mt-0.5 block text-xs text-muted-foreground">{`about #${item.subject_id}`}</span>
      )}
    </>
  );
}

function Section({ title, description, children }: { title: string; description: ReactNode; children: ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="overflow-x-auto">{children}</CardContent>
    </Card>
  );
}

function Curve({ rows }: { rows: DifficultyCurveRow[] }) {
  if (rows.length === 0) {
    return <EmptyState hint="Try a wider date range.">No item was played to the end in this window.</EmptyState>;
  }
  return (
    <ReportTable>
      <ReportHead>
        <Th>Labelled</Th>
        <Th align="right">Items</Th>
        <Th align="right">Attempts</Th>
        <Th align="right">Solved</Th>
        <Th align="right" title="Median time from the item appearing to the right answer. Only games that record when an item appeared.">
          Time to solve
        </Th>
      </ReportHead>
      <tbody>
        {rows.map(row => (
          <ReportRow key={row.difficulty ?? 'none'}>
            <Td><TierChip difficulty={row.difficulty} /></Td>
            <Td align="right">{row.items.toLocaleString()}</Td>
            <Td align="right">{row.attempts.toLocaleString()}</Td>
            <Td align="right" strong>{pct(row.solve_rate)}</Td>
            <Td align="right">{row.median_solve_s === null ? '—' : `${row.median_solve_s} s`}</Td>
          </ReportRow>
        ))}
      </tbody>
    </ReportTable>
  );
}

export function ItemHealth({ data }: { data: ItemHealthResponse }) {
  const t = data.thresholds;
  return (
    <div className="space-y-4">
      <Section
        title="Difficulty curve"
        description="Solve rate per labelled difficulty. Each tier should be harder than the one above it; a flat or inverted step means the labels are off."
      >
        <Curve rows={data.curve} />
      </Section>

      <Section
        title="Broken items"
        description={`At least ${t.broken_min_attempts} attempts (a guess, a give-up or a reveal; skipped cards don't count) and solved under ${pct(t.broken_max_solve_rate)} of the time: usually a wrong answer, a bad picture or a clue that points elsewhere.`}
      >
        {data.broken.length === 0
          ? <EmptyState>No broken items in this window.</EmptyState>
          : (
              <ReportTable>
                <ReportHead>
                  <Th>Item</Th>
                  <Th>Labelled</Th>
                  <Th align="right">Attempts</Th>
                  <Th align="right">People</Th>
                  <Th align="right">Solved</Th>
                  <Th align="right" title="Gave up or revealed the answer">Gave up</Th>
                </ReportHead>
                <tbody>
                  {data.broken.map(item => (
                    <ReportRow key={`${item.item_kind}-${item.item_id}`}>
                      <Td><ItemCell item={item} /></Td>
                      <Td><TierChip difficulty={item.difficulty} /></Td>
                      <Td align="right">{item.attempts.toLocaleString()}</Td>
                      <Td align="right">{item.people.toLocaleString()}</Td>
                      <Td align="right" strong>{pct(item.solve_rate)}</Td>
                      <Td align="right">{item.gave_up.toLocaleString()}</Td>
                    </ReportRow>
                  ))}
                </tbody>
              </ReportTable>
            )}
      </Section>

      <Section
        title="Suspicious wrong answers"
        description={`One wrong answer given by at least ${t.suspect_min_people} people and ${pct(t.suspect_min_share)} of everyone who guessed at the item. When that many agree, check the stored answer.`}
      >
        {data.suspicious_wrong.length === 0
          ? <EmptyState>No wrong answer stands out in this window.</EmptyState>
          : (
              <ReportTable>
                <ReportHead>
                  <Th>Item</Th>
                  <Th title="The id of what people guessed: a footballer or team in most games, the option number in Quiz, the cell in Grid">
                    Wrong answer
                  </Th>
                  <Th align="right">People</Th>
                  <Th align="right" title="Of the people who guessed at the item">Share</Th>
                  <Th align="right">Times</Th>
                </ReportHead>
                <tbody>
                  {data.suspicious_wrong.map(row => (
                    <ReportRow key={`${row.item_kind}-${row.item_id}-${row.guess_ref}`}>
                      <Td><ItemCell item={row} /></Td>
                      <Td>{`#${row.guess_ref}`}</Td>
                      <Td align="right">{`${row.people.toLocaleString()} of ${row.item_people.toLocaleString()}`}</Td>
                      <Td align="right" strong>{pct(row.share)}</Td>
                      <Td align="right">{row.times.toLocaleString()}</Td>
                    </ReportRow>
                  ))}
                </tbody>
              </ReportTable>
            )}
      </Section>

      <Section
        title="Mislabelled difficulty"
        description={`Items with at least ${t.min_item_attempts} attempts whose solve rate is past the typical item of the next tier. "Plays like" is the tier whose typical solve rate is closest. Tiers need ${t.min_tier_items} such items to count.`}
      >
        {data.mislabelled.length === 0
          ? (data.tiers_in_order
              ? <EmptyState hint="Needs enough played items in at least two tiers.">No item plays like another tier in this window.</EmptyState>
              : <EmptyState hint="See the difficulty curve above.">The tiers' typical items aren't in order of difficulty, so single items aren't judged against them.</EmptyState>)
          : (
              <ReportTable>
                <ReportHead>
                  <Th>Item</Th>
                  <Th>Labelled</Th>
                  <Th>Plays like</Th>
                  <Th align="right">Solved</Th>
                  <Th align="right" title="The labelled tier's typical (median) item">Tier typical</Th>
                  <Th align="right">Attempts</Th>
                </ReportHead>
                <tbody>
                  {data.mislabelled.map(item => (
                    <ReportRow key={`${item.item_kind}-${item.item_id}`}>
                      <Td><ItemCell item={item} /></Td>
                      <Td><TierChip difficulty={item.difficulty} /></Td>
                      <Td><TierChip difficulty={item.plays_like} /></Td>
                      <Td align="right" strong>{pct(item.solve_rate)}</Td>
                      <Td align="right">{pct(item.tier_median)}</Td>
                      <Td align="right">{item.attempts.toLocaleString()}</Td>
                    </ReportRow>
                  ))}
                </tbody>
              </ReportTable>
            )}
      </Section>
    </div>
  );
}

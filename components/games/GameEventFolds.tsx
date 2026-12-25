'use client';

import type { ReportParams } from '@/types/reports';
import { useMemo } from 'react';
import { ItemHealth } from '@/components/reports/panels/ItemHealth';
import { PlayFriction } from '@/components/reports/panels/PlayFriction';
import { Fold } from '@/components/reports/primitives/PanelCard';
import { ReportPanel } from '@/components/reports/primitives/ReportPanel';
import { useReport } from '@/hooks/use-report';
import { ReportsAPI } from '@/lib/reports-api';

/**
 * One game's "Item health" and "Play friction" folds, from the game-event
 * record (App#3180). Shared by /games/[key] and Grid's own page. People only,
 * and every board and mode of the game (solo and rooms together): only the
 * date range is sent, so the bots toggle or Grid's board filter don't refetch
 * seven ClickHouse reads for the same answer.
 */
export function GameEventFolds({ gameKey, range, enabled }: {
  gameKey: string;
  /** The page's date range (window or start/end). */
  range: ReportParams;
  enabled: boolean;
}) {
  const { window, start, end } = range;
  const params = useMemo(() => ({ window, start, end, game_type: gameKey }), [window, start, end, gameKey]);
  const itemHealth = useReport(ReportsAPI.getItemHealth, params, enabled, 'The item-health endpoint');
  const playFriction = useReport(ReportsAPI.getPlayFriction, params, enabled, 'The play-friction endpoint');

  return (
    <>
      <Fold id={`game-${gameKey}-item-health`} title="Item health" summary="Broken items, suspicious wrong answers, mislabelled difficulty, difficulty curve · people only, all modes">
        <ReportPanel state={itemHealth} skeletonClassName="h-64 w-full">
          {data => <ItemHealth data={data} />}
        </ReportPanel>
      </Fold>
      <Fold id={`game-${gameKey}-friction`} title="Play friction" summary="Quit points, hint usefulness, time to first guess · people only, all modes">
        <ReportPanel state={playFriction} skeletonClassName="h-64 w-full">
          {data => <PlayFriction data={data} />}
        </ReportPanel>
      </Fold>
    </>
  );
}

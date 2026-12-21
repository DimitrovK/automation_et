import type { UseReport } from '@/hooks/use-report';
import type { SeasonComparison } from '@/types/reports';
import { useReport } from '@/hooks/use-report';
import { ReportsAPI } from '@/lib/reports-api';

/** One season against the same number of days just before it (`core/reporting/season/compare/`). */
export function useSeasonComparison(season: number | null, enabled: boolean): UseReport<SeasonComparison> {
  return useReport(
    () => ReportsAPI.getSeasonComparison(season ?? 0),
    {},
    enabled && season !== null,
    'The season comparison endpoint',
    String(season),
  );
}

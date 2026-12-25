import type {
  AcquisitionResponse,
  ActivityResponse,
  AttemptsResponse,
  CampaignsResponse,
  CareerPathAnalyticsResponse,
  CareerPathFootballerDetail,
  CareerPathOrdering,
  ContentResponse,
  CoverageResponse,
  DifficultyMatrixResponse,
  DifficultyResponse,
  DurationResponse,
  FallbacksResponse,
  FeaturesResponse,
  FirstSessionResponse,
  GamesResponse,
  GlossaryResponse,
  GridAnalyticsResponse,
  GridParams,
  GridSessionsResponse,
  GrowthResponse,
  GuestsResponse,
  ItemHealthResponse,
  LapsedResponse,
  LineupsAnalyticsResponse,
  MultiplayerResponse,
  NationGapsResponse,
  NationOrdering,
  OverlapResponse,
  PatternsResponse,
  PlayerDetailResponse,
  PlayFrictionResponse,
  ProgressResponse,
  QuestionBankResponse,
  QuestionsAnalyticsResponse,
  ReportParams,
  RetentionResponse,
  RollupHealth,
  SeasonComparison,
  SeasonReport,
  SignupsResponse,
  SummaryResponse,
  TeamGapsResponse,
  TeamOrdering,
  TopPlayersResponse,
  UnfinishedResponse,
} from '@/types/reports';
import { apiFetcher } from '@/lib/api-fetcher';

/**
 * Build `?key=value&...`, dropping undefined/null/empty. Mirrors `user-hub-api`.
 * `include_bots` is passed through even when false: the BE echoes the resolved
 * filters back, and being explicit keeps request and response readable together.
 */
/**
 * Query string from a flat param bag.
 *
 * Typed as a plain record rather than `ReportParams` because not every endpoint
 * is range-filtered — the catalogue matrices take a dimension and a limit and
 * have no window at all. Widening `ReportParams` to fit them would have made
 * them look range-filtered to `reports.guard.ts`, which is the opposite of true.
 */
function buildQuery(params?: Record<string, string | number | boolean | null | undefined>): string {
  if (!params) {
    return '';
  }
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') {
      continue;
    }
    search.append(key, String(value));
  }
  const qs = search.toString();
  return qs ? `?${qs}` : '';
}

/**
 * Staff-only platform reporting (`IsAdminUser` server-side; the Bearer JWT is
 * attached by `apiFetcher`). Read-only — there is intentionally no write method.
 */
export class ReportsAPI {
  /** GET /core/reporting/summary/ — daily pulse + per-game breakdown. */
  static async getSummary(params?: ReportParams): Promise<SummaryResponse> {
    return apiFetcher<SummaryResponse>(`core/reporting/summary/${buildQuery(params)}`);
  }

  /** GET /core/reporting/activity/ — per-day series, zero-filled. */
  static async getActivity(params?: ReportParams): Promise<ActivityResponse> {
    return apiFetcher<ActivityResponse>(`core/reporting/activity/${buildQuery(params)}`);
  }

  /** GET /core/reporting/multiplayer/ — room funnel (rooms, not participations). */
  static async getMultiplayer(params?: ReportParams): Promise<MultiplayerResponse> {
    return apiFetcher<MultiplayerResponse>(`core/reporting/multiplayer/${buildQuery(params)}`);
  }

  /**
   * GET /core/reporting/games/ — key, label and colour per registered game.
   * Colours come from the BE registry so the frontend never keeps its own
   * palette, which would drift the first time a game is added.
   */
  static async getGames(): Promise<GamesResponse> {
    return apiFetcher<GamesResponse>('core/reporting/games/');
  }

  /** GET /core/reporting/rollup-health/ — is the rollup complete and current. */
  static async getRollupHealth(): Promise<RollupHealth> {
    return apiFetcher<RollupHealth>('core/reporting/rollup-health/');
  }

  /**
   * GET /core/reporting/season/ — one season as the Django admin's Season
   * dashboard shows it. No season: the one in focus there. Not range-filtered,
   * so it takes no `ReportParams`.
   */
  static async getSeason(season?: number): Promise<SeasonReport> {
    return apiFetcher<SeasonReport>(`core/reporting/season/${buildQuery({ season })}`);
  }

  /** GET /core/reporting/season/compare/ — the season against the same number of days before it. */
  static async getSeasonComparison(season: number): Promise<SeasonComparison> {
    return apiFetcher<SeasonComparison>(`core/reporting/season/compare/${buildQuery({ season })}`);
  }

  /** GET /core/reporting/glossary/ — what every reported number means. */
  static async getGlossary(): Promise<GlossaryResponse> {
    return apiFetcher<GlossaryResponse>('core/reporting/glossary/');
  }

  /** GET /core/reporting/duration/ — median session length per game. */
  static async getDuration(params?: ReportParams): Promise<DurationResponse> {
    return apiFetcher<DurationResponse>(`core/reporting/duration/${buildQuery(params)}`);
  }

  /**
   * GET /core/reporting/unfinished/ — what is sitting unfinished right now.
   *
   * Takes a plain flag rather than `ReportParams`, and that is load-bearing: it
   * is a snapshot of state, so there is no range to pass and none to echo back.
   * `reports.guard.ts` treats any method accepting `ReportParams` as
   * range-filtered and requires the full echo — correctly — so a params object
   * here would either fail the guard or need an exemption for an endpoint that
   * was never range-filtered in the first place.
   */
  static async getUnfinished(includeBots = false): Promise<UnfinishedResponse> {
    return apiFetcher<UnfinishedResponse>(
      `core/reporting/unfinished/${buildQuery({ include_bots: includeBots })}`,
    );
  }

  /**
   * GET /core/reporting/first-session/ — which game hooks people onto the
   * platform, rather than onto itself.
   */
  static async getFirstSession(params?: ReportParams): Promise<FirstSessionResponse> {
    return apiFetcher<FirstSessionResponse>(`core/reporting/first-session/${buildQuery(params)}`);
  }

  /**
   * GET /core/analytics/career-path/ — content quality, not player behaviour.
   *
   * A different surface from the reporting endpoints above and deliberately so:
   * those answer "how are players behaving", this answers "is the material any
   * good". Same admin gate and the same range parsing.
   */
  static async getCareerPathAnalytics(
    params?: ReportParams,
    table?: { search?: string; page?: number; pageSize?: number; ordering?: CareerPathOrdering },
  ): Promise<CareerPathAnalyticsResponse> {
    return apiFetcher<CareerPathAnalyticsResponse>(
      `core/analytics/career-path/${buildQuery({
        ...params,
        search: table?.search,
        page: table?.page,
        page_size: table?.pageSize,
        ordering: table?.ordering,
      })}`,
    );
  }

  /**
   * GET /core/analytics/career-path/footballer/<id>/ — one footballer opened up.
   *
   * A different question from the table's, so a different shape: split by mode,
   * because Ladder gives five tries where Single gives one and one blended rate
   * describes neither.
   */
  static async getCareerPathFootballer(
    footballerId: number,
    params?: ReportParams,
  ): Promise<CareerPathFootballerDetail> {
    return apiFetcher<CareerPathFootballerDetail>(
      `core/analytics/career-path/footballer/${footballerId}/${buildQuery(params)}`,
    );
  }

  /** GET /core/analytics/questions/ — question quality and answer distribution. */
  static async getQuestionsAnalytics(params?: ReportParams): Promise<QuestionsAnalyticsResponse> {
    return apiFetcher<QuestionsAnalyticsResponse>(`core/analytics/questions/${buildQuery(params)}`);
  }

  /** GET /core/analytics/lineups/ — Missing11 slot and lineup difficulty. */
  static async getLineupsAnalytics(params?: ReportParams): Promise<LineupsAnalyticsResponse> {
    return apiFetcher<LineupsAnalyticsResponse>(`core/analytics/lineups/${buildQuery(params)}`);
  }

  /** GET /core/analytics/grid/ — Grid content, mode and pool health. */
  static async getGridAnalytics(params?: GridParams): Promise<GridAnalyticsResponse> {
    return apiFetcher<GridAnalyticsResponse>(`core/analytics/grid/${buildQuery(params)}`);
  }

  /** GET /core/analytics/grid/sessions/ — Grid sessions over time, split one way, with the headline tiles. */
  static async getGridSessions(params?: GridParams): Promise<GridSessionsResponse> {
    return apiFetcher<GridSessionsResponse>(`core/analytics/grid/sessions/${buildQuery(params)}`);
  }

  /** GET /core/analytics/football-data/ — data completeness where it is used. */
  static async getCoverage(params?: ReportParams): Promise<CoverageResponse> {
    return apiFetcher<CoverageResponse>(`core/analytics/football-data/${buildQuery(params)}`);
  }

  /**
   * GET /core/analytics/football-data/nations/ — nation gaps.
   *
   * No range parameter: these describe the catalogue as it stands, not what
   * changed in a window, and offering a date filter would imply the number
   * moves with it.
   *
   * `search` narrows the ranked table only — matching name or short code — and
   * leaves the two worklists at their full counts. They are jobs to do, not
   * rows to browse.
   */
  static async getNationGaps(
    limit?: number,
    pageSize?: number,
    page?: number,
    ordering?: NationOrdering,
    search?: string,
  ): Promise<NationGapsResponse> {
    return apiFetcher<NationGapsResponse>(
      `core/analytics/football-data/nations/${buildQuery({ limit, page_size: pageSize, page, ordering, search })}`,
    );
  }

  /**
   * GET /core/analytics/football-data/teams/ — empty teams, the review queue,
   * and one page of the squad-depth table.
   *
   * `limit` caps the empty-team worklist; `pageSize` sizes the depth table.
   * Two parameters because they answer to different controls — sharing one
   * meant the table's row-count dropdown also rewrote the worklist.
   *
   * `page` is clamped server-side, so an out-of-range page shows the last one
   * instead of an empty table, and an unknown `ordering` is a 400 rather than a
   * silently different sort.
   */
  static async getTeamGaps(
    limit?: number,
    search?: string,
    page?: number,
    ordering?: TeamOrdering,
    pageSize?: number,
  ): Promise<TeamGapsResponse> {
    return apiFetcher<TeamGapsResponse>(
      `core/analytics/football-data/teams/${buildQuery({ limit, search, page, ordering, page_size: pageSize })}`,
    );
  }

  /**
   * GET /core/analytics/football-data/matrix/ — footballers by nation or team,
   * split by difficulty. No range: this is the catalogue as it stands.
   */
  static async getDifficultyMatrix(
    dimension: string,
    limit?: number,
    search?: string,
    difficulty?: string,
  ): Promise<DifficultyMatrixResponse> {
    return apiFetcher<DifficultyMatrixResponse>(
      `core/analytics/football-data/matrix/${buildQuery({ dimension, limit, search, difficulty })}`,
    );
  }

  /** GET /core/analytics/football-data/questions/ — the question bank as data. */
  static async getQuestionBank(params?: ReportParams): Promise<QuestionBankResponse> {
    return apiFetcher<QuestionBankResponse>(`core/analytics/football-data/questions/${buildQuery(params)}`);
  }

  /** GET /core/reporting/content/ — content runway and pool depth. A snapshot. */
  static async getContent(): Promise<ContentResponse> {
    return apiFetcher<ContentResponse>('core/reporting/content/');
  }

  /** GET /core/reporting/fallbacks/ — Conquest answer-format fallback rate. */
  static async getFallbacks(params?: ReportParams): Promise<FallbacksResponse> {
    return apiFetcher<FallbacksResponse>(`core/reporting/fallbacks/${buildQuery(params)}`);
  }

  /** GET /core/reporting/growth/ — weekly new / resurrected / retained / churned. */
  static async getGrowth(params?: ReportParams): Promise<GrowthResponse> {
    return apiFetcher<GrowthResponse>(`core/reporting/growth/${buildQuery(params)}`);
  }

  /**
   * GET /core/reporting/lapsed/ — regulars who went quiet: at least `minGames`
   * in the 28 days before the last 14, none since. Fixed windows ending today,
   * so it takes no `ReportParams`.
   */
  static async getLapsed(minGames?: number, limit?: number): Promise<LapsedResponse> {
    return apiFetcher<LapsedResponse>(`core/reporting/lapsed/${buildQuery({ min_games: minGames, limit })}`);
  }

  /**
   * GET /core/reporting/signups/ — weekly signup cohorts: verified, first game,
   * 3+ games, back in week two, by provider. Fixed weeks ending this one.
   */
  static async getSignups(weeks?: number): Promise<SignupsResponse> {
    return apiFetcher<SignupsResponse>(`core/reporting/signups/${buildQuery({ weeks })}`);
  }

  /**
   * GET /core/reporting/campaigns/ — per email campaign sent in the last `days`,
   * who played after it, and the win-back's left-out control group.
   */
  static async getCampaigns(days?: number): Promise<CampaignsResponse> {
    return apiFetcher<CampaignsResponse>(`core/reporting/campaigns/${buildQuery({ days })}`);
  }

  /**
   * GET /core/reporting/overlap/ — the game x game co-play matrix over the last
   * `days`, and retention by how many games people play (split window).
   */
  static async getOverlap(days?: number): Promise<OverlapResponse> {
    return apiFetcher<OverlapResponse>(`core/reporting/overlap/${buildQuery({ days })}`);
  }

  /**
   * GET /core/reporting/features/ — weekly players using friends, notifications,
   * titles and achievements, and retention with vs without a friend.
   */
  static async getFeatures(weeks?: number): Promise<FeaturesResponse> {
    return apiFetcher<FeaturesResponse>(`core/reporting/features/${buildQuery({ weeks })}`);
  }

  /**
   * GET /core/reporting/acquisition/ — signups by channel and source with
   * day-7 / day-28 retention, and the Read the Room share loop. Fixed days ending today.
   */
  static async getAcquisition(days?: number): Promise<AcquisitionResponse> {
    return apiFetcher<AcquisitionResponse>(`core/reporting/acquisition/${buildQuery({ days })}`);
  }

  /**
   * GET /core/reporting/guests/ — distinct guest browsers per day and per game,
   * their share of play, and how many became accounts. Fixed days ending today.
   */
  static async getGuests(days?: number): Promise<GuestsResponse> {
    return apiFetcher<GuestsResponse>(`core/reporting/guests/${buildQuery({ days })}`);
  }

  /** GET /core/reporting/difficulty/ — completion and win rate by difficulty. */
  static async getDifficulty(params?: ReportParams): Promise<DifficultyResponse> {
    return apiFetcher<DifficultyResponse>(`core/reporting/difficulty/${buildQuery(params)}`);
  }

  /** GET /core/reporting/attempts/ — wrong attempts per session, banded. */
  static async getAttempts(params?: ReportParams): Promise<AttemptsResponse> {
    return apiFetcher<AttemptsResponse>(`core/reporting/attempts/${buildQuery(params)}`);
  }

  /** GET /core/reporting/progress/ — how far into a session players got. */
  static async getProgress(params?: ReportParams): Promise<ProgressResponse> {
    return apiFetcher<ProgressResponse>(`core/reporting/progress/${buildQuery(params)}`);
  }

  /** GET /core/reporting/item-health/ — one game's broken items, suspicious wrong answers, difficulty curve (game-event record). */
  static async getItemHealth(params?: ReportParams): Promise<ItemHealthResponse> {
    return apiFetcher<ItemHealthResponse>(`core/reporting/item-health/${buildQuery(params)}`);
  }

  /** GET /core/reporting/play-friction/ — one game's quit points, hint usefulness, time to first guess (game-event record). */
  static async getPlayFriction(params?: ReportParams): Promise<PlayFrictionResponse> {
    return apiFetcher<PlayFrictionResponse>(`core/reporting/play-friction/${buildQuery(params)}`);
  }

  /** GET /core/reporting/patterns/ — when people play + new vs returning. */
  static async getPatterns(params?: ReportParams): Promise<PatternsResponse> {
    return apiFetcher<PatternsResponse>(`core/reporting/patterns/${buildQuery(params)}`);
  }

  /** GET /core/reporting/players/{id}/ — one player's activity. */
  static async getPlayerDetail(userId: number, params?: ReportParams): Promise<PlayerDetailResponse> {
    return apiFetcher<PlayerDetailResponse>(`core/reporting/players/${userId}/${buildQuery(params)}`);
  }

  /** GET /core/reporting/retention/ — D1/D7/D30 cohort retention. */
  static async getRetention(params?: ReportParams): Promise<RetentionResponse> {
    return apiFetcher<RetentionResponse>(`core/reporting/retention/${buildQuery(params)}`);
  }

  /** GET /core/reporting/top-players/ — busiest players over the window. */
  static async getTopPlayers(params?: ReportParams): Promise<TopPlayersResponse> {
    return apiFetcher<TopPlayersResponse>(`core/reporting/top-players/${buildQuery(params)}`);
  }
}

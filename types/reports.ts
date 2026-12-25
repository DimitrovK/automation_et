// Types for the staff-only Reports section.
// Field names mirror the Django BE payloads from `/core/reporting/*` — keep them
// in sync if `core/reporting_views.py` changes.

/** The four metrics every activity payload carries. */
export type ActivityMetrics = {
  games_started: number;
  games_finished: number;
  distinct_players: number;
  /** Multiplayer participations (per player). Solo = games_started - this. */
  mp_player_sessions: number;
};

export type ActivityDay = {
  date: string;
  /** False = never computed. NOT the same as zero activity. */
  covered: boolean;
} & ActivityMetrics;

export type Coverage = {
  complete: boolean;
  uncovered_days: string[];
  covered_days: number;
};

export type ActivityResponse = {
  /** Echoes the bucket size used, so a chart can label its axis correctly. */
  granularity: Granularity;
  coverage: Coverage;
  totals: ActivityMetrics;
  series: ActivityDay[];
} & ResolvedRange;

/** One headline metric: today, against the same-weekday baseline. */
export type PulseMetric = {
  /** The whole-day figure — "on track for X", as opposed to "normal so far". */
  baseline_full_day: number | null;
  today: number;
  yesterday: number;
  /** Mean of the previous N same weekdays. */
  /** Null when the baseline period has uncovered days. */
  baseline_same_weekday: number | null;
  /** Null when the baseline is 0 and today is 0 — i.e. no meaningful comparison. */
  delta_pct_vs_baseline: number | null;
};

export type Pulse = {
  date: string;
  weekday: string;
  baseline_weeks: number;
  /** False when a baseline day was never rolled up — show "no baseline", not 0. */
  baseline_covered: boolean;
  baseline_missing_days: string[];
  /**
   * How much of a typical day has happened, 0..1 — from the observed hour
   * distribution, not the clock. The baseline is scaled by it so today-so-far
   * is compared with the same share of a typical day rather than four whole ones.
   */
  elapsed_share: number;
  metrics: Record<keyof ActivityMetrics, PulseMetric>;
};

/**
 * Per-game daily series for the table sparkline.
 *
 * `null` is a day the rollup never computed — NOT zero. Drawn as zero it puts a
 * hole in the line that reads as a collapse.
 */
export type GameSeries = Record<string, (number | null)[]>;

export type GameTotals = {
  game_type: string;
  /** finished / started. Null when nobody played — 0% would read as "everyone bailed". */
  completion_pct: number | null;
  sessions_per_player: number | null;
  /** Share of platform volume. Null when the platform had no activity at all. */
  share_pct: number | null;
  repeat_players: number;
  /** Share of this game's players who came back on ANOTHER day. */
  repeat_rate_pct: number | null;
  previous_games_started: number;
  /** vs the immediately preceding window. */
  trend_pct: number | null;
} & ActivityMetrics;

export type MetricComparison = {
  current: number;
  previous: number;
  change: number;
  /** Null when a period has gaps, or the previous period was zero. */
  change_pct: number | null;
};

export type PeriodComparison = {
  current: { start: string; end: string; days: number };
  previous: { start: string; end: string; days: number };
  /**
   * How many periods back the comparison reached: 1 is the one immediately
   * before. Null when a period was named outright, which no offset describes.
   * Optional so a backend predating it reads as the old always-1 behaviour.
   */
  compare_offset?: number | null;
  /**
   * False when the two periods differ in length. Their totals still compare;
   * their percentages don't — a rate across unequal spans describes the
   * calendar rather than the platform, so `change_pct` is withheld.
   */
  same_length?: boolean;
  coverage: {
    complete: boolean;
    missing_current_days: string[];
    missing_previous_days: string[];
  };
  metrics: Record<keyof ActivityMetrics, MetricComparison>;
};

export type SummaryResponse = {
  pulse: Pulse;
  /** False when the range doesn't end today — the pulse describes today only. */
  pulse_applies: boolean;
  /**
   * The same question at the scale the platform supports. Leads over `pulse`.
   *
   * OPTIONAL because the backend that sends it may not be deployed yet
   * (Copilot on #124). The two repositories ship independently, so for the
   * window between them this field is simply absent — and a required type plus
   * an unconditional render is a crash on the reports page, not a missing
   * panel. Every field added since has been optional for the same reason.
   */
  weekly_pulse?: WeeklyPulse;
  comparison: PeriodComparison;
  window_totals: ActivityMetrics;
  by_game: GameTotals[];
  /**
   * Sparkline series keyed by game. OPTIONAL, because the backend that sends it
   * may not be deployed yet — the two repositories ship independently, and a
   * required field plus an unguarded render is a crash rather than a missing
   * column.
   */
  series?: GameSeries;
} & ResolvedRange;

export type MultiplayerGameRow = {
  game_type: string;
  rooms_created: number;
  rooms_started: number;
  rooms_finished: number;
  rooms_cancelled: number;
  never_started_pct: number;
};

/** One row of the multiplayer funnel split by mode. Quiz has no mode column. */
export type MultiplayerModeRow = {
  game_type: string;
  mode: string | null;
  rooms_created: number;
  rooms_started: number;
  rooms_finished: number;
};

/** Rooms with bots beside the rooms people play each other in: the cannibalisation guard (App#3207). */
export type BotRoomsReport = {
  /** Public rooms a person opened in the window: lonely cancels (nobody came) and rooms that reached 2+ people. */
  public_rooms: {
    created: number;
    lonely_cancelled: number;
    two_people: number;
    lonely_cancel_pct: number | null;
    two_people_pct: number | null;
  };
  /** Rooms that started with 2+ people (who got a game), every Sofia week (Monday) of the window; `partial` when the window or today cuts the week. */
  weekly_human_rooms: { week_start: string; rooms: number; partial: boolean }[];
  /** Rooms that started with a bot, by origin: one person (solo) or more (mixed). */
  vs_bot_rooms: { origin: 'HOST' | 'VS_BOT' | 'QUICK_PLAY'; solo: number; mixed: number }[];
  /** Joins refused because the room had already started solo-vs-bot. */
  late_join_attempts: number;
  late_join_rooms: number;
  /** People whose first multiplayer room ever was in the window. */
  first_rooms: {
    people: number;
    finished_first: number;
    finished_first_pct: number | null;
    /** Only people whose first room is 30+ days old can show a second room within 30 days. */
    second_room_measurable: number;
    second_room_within_30d: number;
    second_room_pct: number | null;
  };
};

/**
 * How long people wait in a lobby before the start, and rooms someone left before it (App#3364), per game.
 * People's own lobby rooms only (opened by a person, not "Play vs bot"), whatever the include-bots switch says.
 */
export type MultiplayerLobbyRow = {
  game_type: string;
  /** The base: smaller than `rooms_created`, which counts every room. */
  lobby_rooms: number;
  /** Lobby rooms that started: the ones timed. */
  wait_rooms: number;
  /** Seconds from open to start; null when none started. */
  wait_p50_seconds: number | null;
  wait_p90_seconds: number | null;
  /** Never started, with a person's seat marked left (the hourly lobby sweep marks seats left too). */
  left_before_start_rooms: number;
  left_before_start_pct: number;
};

export type MultiplayerResponse = {
  /** Always 'rooms' — a reminder this is a different grain from mp_player_sessions. */
  grain: string;
  totals: Omit<MultiplayerGameRow, 'game_type'>;
  by_game: MultiplayerGameRow[];
  by_mode: MultiplayerModeRow[];
  /** Absent until the backend of App#3207 is deployed. */
  bot_rooms?: BotRoomsReport;
  /** Absent until the backend of App#3364 is deployed. */
  lobby_by_game?: MultiplayerLobbyRow[];
} & ResolvedRange;

export type TopPlayer = {
  user_id: number;
  username: string;
  games_played: number;
  games_finished: number;
  /**
   * How many of those sessions were played against other people. Solo is the
   * difference — derived, never sent, so the two can't disagree with the total.
   * Optional so a backend predating it shows no split rather than claiming 0.
   */
  mp_sessions?: number;
  distinct_games: number;
  games: string[];
};

export type TopPlayersResponse = {
  limit: number;
  /** Echoed so an empty list reads as "no matches" rather than "no data". */
  search: string | null;
  players: TopPlayer[];
} & ResolvedRange;

/**
 * Windows the BE accepts (ALLOWED_WINDOWS in core/reporting_views.py).
 *
 * 1 is here so "today" is a preset rather than two identical dates picked by
 * hand. It is rendered as a named button, not as "1d" — see `RangePicker`.
 */
export const REPORT_WINDOWS = [1, 7, 10, 15, 30, 60, 90] as const;
export type ReportWindow = (typeof REPORT_WINDOWS)[number];

export type ReportParams = {
  window?: ReportWindow;
  /** YYYY-MM-DD. Takes precedence over `window` server-side. */
  start?: string;
  /** YYYY-MM-DD, inclusive. Defaults to today when `start` is given. */
  end?: string;
  game_type?: string;
  include_bots?: boolean;
  limit?: number;
  /** Bucket size for the activity series. Rejected server-side if unknown. */
  granularity?: Granularity;
  /** Username fragment, case-insensitive. Narrows who is counted, not who survives. */
  search?: string;
  /** Rank the question matrix by one tier. Rejected server-side if unknown. */
  difficulty?: string;
};

/**
 * The Grid page's filters (core/analytics/grid_population.py). Each is checked
 * server-side; an unknown value is a 400.
 */
export type GridParams = ReportParams & {
  play_type?: 'all' | 'solo' | 'multiplayer';
  /** 'global' (grids with no variation) or a variation id. */
  board?: string;
  variation_mode?: string;
  reveal?: string;
  footballer_status?: string;
  grid_size?: string;
  split?: string;
  group_by?: string;
};

/**
 * Buckets the activity series can be rolled up into.
 *
 * Server-side, because distinct players are not additive: a week's figure has
 * to be computed, not summed from its days.
 */
export type Granularity = 'day' | 'week' | 'month';

export const GRANULARITIES: Granularity[] = ['day', 'week', 'month'];

/**
 * The part of the echo every range-filtered response carries, including the
 * player drill-down (which has no game/bot filter to echo back).
 */
export type WindowEcho = {
  start: string;
  end: string;
  days: number;
  window: number;
};

/** Filter echo every game-filtered reporting response carries. */
export type ResolvedRange = {
  start: string;
  end: string;
  days: number;
  window: number;
  game_type: string | null;
  include_bots: boolean;
};

export type HourRow = { hour: number; games_started: number };
export type WeekdayRow = { weekday: number; name: string; games_started: number };
export type NewReturningRow = {
  date: string;
  new_players: number;
  returning_players: number;
  total_players: number;
};

/**
 * One weekday of the heatmap. `hours` is always 24 long — the BE sends it
 *  dense so a gap can never be misread as a quiet hour.
 */
export type HourWeekdayRow = {
  weekday: number;
  name: string;
  hours: number[];
};

export type PeakCell = {
  weekday: number;
  name: string;
  hour: number;
  games_started: number;
};

export type PatternsResponse = {
  timezone: string;
  by_hour: HourRow[];
  by_weekday: WeekdayRow[];
  by_hour_weekday: HourWeekdayRow[];
  /**
   * Busiest single slot. Null when the window has no activity at all — the
   *  argmax of an all-zero grid would otherwise render as a real finding.
   */
  peak_cell: PeakCell | null;
  busiest_cell_games: number;
  peak_hour: number | null;
  peak_weekday: string | null;
  new_vs_returning: NewReturningRow[];
} & ResolvedRange;

export type PlayerGameRow = {
  game_type: string;
  games_played: number;
  games_finished: number;
  completion_pct: number;
  /** Multiplayer sessions in this game. Solo is games_played minus this. */
  mp_sessions?: number;
};

export type PlayerDetailResponse = {
  user_id: number;
  username: string;
  is_bot: boolean;
  date_joined: string;
  totals: {
    games_played: number;
    games_finished: number;
    completion_pct: number | null;
    distinct_games: number;
    mp_sessions?: number;
    /**
     * Share of this player's sessions played against other people. Null when
     * they played nothing — 0% would claim they played solo.
     */
    mp_share_pct?: number | null;
    active_days: number;
    active_days_pct: number | null;
    games_per_active_day: number | null;
  };
  favourite_game: string | null;
  by_game: PlayerGameRow[];
  series: { date: string; games_started: number; games_finished: number }[];
} & WindowEcho;

/** Display metadata from the BE registry — the single source of truth for colours. */
export type GameMeta = {
  key: string;
  label: string;
  /**
   * The game's own name — "Grid", not "Grid Game Sessions". Use this wherever a
   * game is named; `label` is a dashboard card title that reads as a metric.
   * Optional so a backend predating it degrades to `label` rather than to a slug.
   */
  display_name?: string;
  /**
   * The same game's id in the FRONTEND's vocabulary — the kebab slug stored in
   * `User.favourite_games` ("line-up-game" for missing11, "tenagoal" for
   * tenable). A second naming system, not a formatting of `key`, so favourites
   * data can only be joined to this registry through it. Optional so a backend
   * predating it leaves favourites uncoloured rather than breaking the page.
   */
  favourite_slug?: string;
  /** Hex for a light surface. Same colour the Django admin dashboard draws the game with. */
  color: string;
  /**
   * Hex for a dark surface — the same hue re-stepped, not a computed flip.
   * Optional so the UI keeps working against a BE that predates it.
   */
  color_dark?: string;
};

export type GamesResponse = { games: GameMeta[] };

/** A metric explained, from the BE registry that sits beside the query. */
export type MetricDefinition = {
  key: string;
  label: string;
  counts: string;
  /** Empty string when nothing is excluded — that is a claim too, not a gap. */
  excludes: string;
  /** How the number can be misread. Empty when there is genuinely no trap. */
  caveat: string;
  related: string[];
};

export type GlossaryResponse = { metrics: MetricDefinition[] };

/** State of the rollup every report is built on. Not range-filtered. */
export type RollupHealth = {
  has_data: boolean;
  earliest: string | null;
  latest: string | null;
  days_covered: number;
  gap_count: number;
  /** Capped server-side; `gaps_truncated` says when there are more. */
  gaps: string[];
  gaps_truncated: boolean;
  /** Days behind yesterday. Null when nothing has ever been computed. */
  stale_days: number | null;
  /** The exact backfill command, or null when there is nothing to run. */
  suggested_command: string | null;
};

/** Which activity metric a chart or table is currently showing. */
export const METRIC_OPTIONS = [
  { key: 'games_started', label: 'Played' },
  { key: 'games_finished', label: 'Finished' },
  { key: 'distinct_players', label: 'Players' },
  { key: 'mp_player_sessions', label: 'Multiplayer' },
] as const;

export type MetricKey = (typeof METRIC_OPTIONS)[number]['key'];

export type RetentionCell = { returned: number; pct: number | null };

export type RetentionCohort = {
  date: string;
  cohort_size: number;
  /** True for the window's first day, whose "new" cohort is mostly veterans. */
  inflated: boolean;
  /** Null when the cohort hasn't reached that offset yet — NOT 0%. */
  retention: Record<string, RetentionCell | null>;
};

export type RetentionSummaryCell = {
  cohorts_measured: number;
  players: number;
  returned: number;
  pct: number | null;
  /**
   * True when the sample is too small to state a rate. The counts are still
   * reported — only the percentage is withheld, because "1 of 3 came back" is
   * 33% and reads as a finding beside a game with 400 players.
   */
  below_threshold?: boolean;
};

/**
 * One game's own retention: its cohorts, its returns.
 *
 * Keyed by offset (`d1`, `d7`, `d30`) and optional, because which offsets are
 * present follows `offsets` in the response. A plain `Record<string, …>` would
 * claim every string key exists and admit any field at all, so a typo'd offset
 * would type-check and read as missing data at runtime.
 */
export type RetentionGameRow = {
  game_type: string;
} & Partial<Record<`d${number}`, RetentionSummaryCell>>;

export type RetentionResponse = {
  /** States what "new" means here — a window return rate, not lifetime retention. */
  basis: string;
  first_cohort_inflated: boolean;
  offsets: number[];
  summary: Record<string, RetentionSummaryCell>;
  cohorts: RetentionCohort[];
  /**
   * Per-game retention, best keeper first. A game's cohort is players whose
   * first day in THAT game was X, returning to THAT game — a different question
   * from the platform summary, which counts a return to anything.
   * Optional so a backend predating it renders the platform view alone.
   */
  by_game?: RetentionGameRow[];
  /** Players a game needs before its rate is stated rather than withheld. */
  min_players?: number;
  /**
   * The median across games, per offset — the reference a game should be read
   * against. Not the platform figure: that counts different cohorts and
   * different returns, so a game can sit either side of it.
   */
  game_median?: Record<string, number | null>;
} & ResolvedRange;

export type DurationRow = {
  game_type: string;
  /** False when the game records no session end time at all. */
  supported: boolean;
  reason: string | null;
  sessions: number;
  measured: number;
  /** Share of finished sessions that could be measured — varies 69%-100%. */
  coverage_pct: number | null;
  median_seconds: number | null;
  p90_seconds: number | null;
  /**
   * The quartiles either side of the median. Half of all sessions fall between
   * them, so "5 minutes" reads very differently at 4–6 than at 1–40.
   * Optional so a backend predating them shows the median alone.
   */
  p25_seconds?: number | null;
  p75_seconds?: number | null;
  /**
   * Session lengths per band, over fixed boundaries. Per-band counts, not
   * cumulative — they sum to `measured`. The final band has `under_seconds:
   * null`: everything past the last boundary, which is where a 24-hour session
   * lands.
   */
  buckets?: { under_seconds: number | null; count: number }[];
  long_sessions: number;
  long_sessions_pct: number | null;
  /** False for campaign-shaped games whose "session" spans a day, not a sitting. */
  single_sitting: boolean | null;
  /**
   * Seconds of idleness after which a sweeper task closes an unfinished session,
   * or null for games with no such job. Optional because a backend predating
   * these fields sends none of them — such a row explains nothing rather than
   * guessing which of two opposite explanations applies.
   */
  idle_finish_seconds?: number | null;
  /** Measured sessions sitting at or past that ceiling — timed by the sweeper. */
  swept_sessions?: number;
  swept_pct?: number | null;
  /**
   * Median among sessions that ended by play rather than by the sweeper. For a
   * swept game this is the only comparable number it has.
   */
  median_excluding_swept_seconds?: number | null;
  /**
   * Why the sessions are long. 'idle_sweep' means the length is a housekeeping
   * job's clock; 'long_play' means the game really is played in long stretches.
   * A median cannot tell these apart, and they mean opposite things.
   */
  long_reason?: 'idle_sweep' | 'long_play' | null;
};

export type DurationResponse = {
  long_session_seconds: number;
  games_without_duration: string[];
  long_lived_session_games: string[];
  /** Longest among comparable games only — a campaign game would win by default. */
  longest_single_sitting_game: string | null;
  rows: DurationRow[];
} & ResolvedRange;

/**
 * One age band of a game's unfinished pool.
 *
 * Both bounds, not one. `to_hours` alone read as "under 24h" while meaning
 * "1-24h" — the youngest band is reported separately, so every edge above it is
 * a floor as well as a ceiling. A single bound produces overlapping bands that
 * each look correct alone, which is worse than an error.
 */
export type UnfinishedBucket = {
  from_hours: number;
  /** `null` on the open-ended top band. */
  to_hours: number | null;
  count: number;
};

export type UnfinishedRow = {
  game_type: string;
  unfinished: number;
  /**
   * Started within the last hour. Reported apart from the stale pool, never
   * folded into it: nothing distinguishes a session opened five minutes ago and
   * still being played from one walked away from, so counting it as abandonment
   * would report every game as worst during its own peak.
   */
  recent_sessions: number;
  stale_sessions: number;
  buckets: UnfinishedBucket[];
  /**
   * Hours of idleness after which this game's sweeper closes a session, or
   * `null` where it has none. A swept game CANNOT accumulate an old pool, so its
   * total is not comparable with one that never sweeps — rank without this and
   * the swept game reads as the healthiest on the platform.
   */
  sweeper_hours: number | null;
};

/**
 * A snapshot of what is unfinished right now — deliberately NOT range filtered.
 *
 * The abandonment figure on the games report is arithmetic over a window
 * (`games_started - games_finished`), which answers a different question and
 * counts a session started minutes ago as abandoned. A window on this one would
 * not merely be unused, it would be meaningless, so there is no `ResolvedRange`.
 */
export type UnfinishedResponse = {
  as_of: string;
  include_bots: boolean;
  rows: UnfinishedRow[];
  total_unfinished: number;
  total_stale_sessions: number;
};

/**
 * One starting game's first-timers, and how quickly they came back.
 *
 * The `returned_*` counts are CUMULATIVE: everyone in 24h is also in 48h and
 * 7d. Reported as disjoint bands they would each look smaller than they are and
 * could not be read against one another.
 */
export type FirstSessionRow = {
  game_type: string;
  /** Players whose first-ever session was this game, in the window. */
  new_players: number;
  /** True when there are too few first-timers for a rate to mean anything. */
  below_threshold: boolean;
  returned_24h: number;
  returned_48h: number;
  returned_168h: number;
  /** Null below the threshold — the count is still given. */
  returned_24h_pct: number | null;
  returned_48h_pct: number | null;
  returned_168h_pct: number | null;
};

export type FirstSessionResponse = {
  /** First-timers needed before a rate is stated. */
  min_players: number;
  total_new_players: number;
  rows: FirstSessionRow[];
} & ResolvedRange;

/** One band of "how far did they get", as a share of the session's own length. */
export type ProgressBand = {
  /** `none`, `under_25` … `under_100`, `complete`. */
  key: string;
  from_pct: number;
  /** `null` on `complete`, which has no ceiling above it. */
  to_pct: number | null;
  count: number;
  pct: number;
};

/**
 * How far into a session players got, for one game.
 *
 * Both shapes are present because either alone reads wrong: 44% of abandoned
 * Missing11 sessions made zero progress, which is an indictment of the game
 * until `finished_no_progress_pct` shows 3.6% of finished ones did the same.
 *
 * `supported: false` carries a `reason` and empty bands. Eight of the eleven
 * games are in that state, each for a different cause — a length that changes
 * with the mode, a length the map decides, or a game where guesses count
 * against the player — so the reason is printed rather than summarised.
 */
export type ProgressRow = {
  game_type: string;
  supported: boolean;
  reason: string | null;
  /** What is counted, plural and qualified: 'lineup slots filled'. Printed verbatim. */
  unit: string | null;
  /**
   * Opened and never started. Counted rather than filtered out: the games
   * disagree on when the flag is set, and excluding these would report Grid's
   * drop-off at a seventh of its real size.
   */
  never_started: number;
  sessions: number;
  abandoned: number;
  finished: number;
  abandoned_bands: ProgressBand[];
  finished_bands: ProgressBand[];
  abandoned_no_progress_pct: number | null;
  finished_no_progress_pct: number | null;
};

export type ProgressResponse = {
  rows: ProgressRow[];
  games_without_progress: string[];
  total_abandoned: number;
} & ResolvedRange;

/** One value of a game's difficulty axis, with its outcomes. */
export type DifficultyBucket = {
  value: string | null;
  /**
   * The value is not in the scale this game declared — a new difficulty nobody
   * wired up, or a typo. Flagged rather than dropped, since both are worth seeing.
   */
  off_scale: boolean;
  /** Too few sessions to state a rate. The count is still shown. */
  below_threshold: boolean;
  sessions: number;
  finished: number;
  swept: number;
  completion_pct: number | null;
  wins: number | null;
  decided: number | null;
  win_rate_pct: number | null;
};

/**
 * How hard one game is, on the axis it actually records.
 *
 * `swept` is the correction that makes the rest readable: Conquest writes LOSS
 * on anything idle for 24 hours, and 1,283 of its 2,122 losses still had lives
 * in hand. Both rates here exclude them, and the count is present so the
 * correction can be seen rather than taken on trust.
 */
export type DifficultyRow = {
  game_type: string;
  sessions: number;
  finished: number;
  swept: number;
  /** Hours of idleness after which this game's sweeper closes a session. */
  sweeper_hours: number | null;
  completion_pct: number | null;
  /** Whether this game records WIN/LOSS at all. Without it there is no win rate. */
  has_verdict: boolean;
  decided: number | null;
  /**
   * The share of sessions the win rate is computed from. Under 12% on four
   * games, where `result` is written for multiplayer rounds only.
   */
  verdict_coverage_pct: number | null;
  win_rate_pct: number | null;
  /** What the axis IS — 'Grid size' where that differs from 'Difficulty'. */
  difficulty_label: string | null;
  difficulty: DifficultyBucket[];
};

export type DifficultyResponse = {
  rows: DifficultyRow[];
  games_with_difficulty: string[];
  min_sessions: number;
} & ResolvedRange;

/** One band of wrong attempts per session. `to_attempts` is null on the last. */
export type AttemptBand = {
  from_attempts: number;
  to_attempts: number | null;
  count: number;
  pct: number;
};

export type AttemptRow = {
  game_type: string;
  sessions: number;
  /** 'session' or 'step' — what the allowance is per. */
  allowance_scope: string;
  /** Every distinct declared allowance seen in the window. */
  allowances: number[];
  /**
   * Sessions recording more wrong attempts than declared — only meaningful
   * where the allowance is per session. `null` on a per-step allowance, which
   * a session total cannot be compared with.
   */
  over_allowance: number | null;
  over_allowance_pct: number | null;
  bands: AttemptBand[];
};

export type AttemptsResponse = {
  rows: AttemptRow[];
} & ResolvedRange;

/**
 * One week of growth accounting.
 *
 * The four bands are exhaustive and do not overlap, which is what makes the flow
 * add up: `active - previous_active === new + resurrected - churned` on every
 * row. `churned` is POSITIVE — stacking it downward is the client's decision, so
 * a chart that does not expect a negative never finds one.
 */
export type GrowthRow = {
  /** Monday of the week, YYYY-MM-DD. */
  week: string;
  /** First session ever, not first in the window. */
  new: number;
  /** Active this week, not last week, but has played before. */
  resurrected: number;
  retained: number;
  churned: number;
  active: number;
  previous_active: number;
  net: number;
  /** Gained over lost. `null` where nothing churned — not infinity. */
  quick_ratio: number | null;
  /** The week is still running, so its churn cannot be known yet. */
  provisional: boolean;
  week_covered: boolean;
};

export type GrowthResponse = {
  rows: GrowthRow[];
  bands: string[];
  weeks_covered: number;
  summary: {
    new: number;
    resurrected: number;
    churned: number;
    quick_ratio: number | null;
  };
} & ResolvedRange;

/**
 * One game's content supply.
 *
 * Two shapes in one row, distinguished by `scheduled`. Scheduled games stage
 * material against a calendar and report `runway_days`; pooled games have no
 * calendar and report depth. Reading a pooled game's blank runway as "no runway"
 * would be wrong — it has no calendar to have one against.
 */
export type ContentRow = {
  game_type: string;
  /** One item, singular: 'lineup', 'quiz', 'grid'. */
  item: string;
  scheduled: boolean;
  total: number;
  unused: number;
  /** At their run cap and unusable. A cap of 0 means unlimited, not exhausted. */
  exhausted: number;
  usable: number;
  /**
   * Days until the last staged item goes live. NEGATIVE means the well ran dry
   * that many days ago — not clamped, because "ran out today" and "ran out three
   * weeks ago" decide different urgencies. `null` on pooled games.
   */
  runway_days: number | null;
  staged_ahead: number | null;
  last_staged: string | null;
  /** Below the warning threshold, or dry. */
  low: boolean;
  /** Already out of staged content. Branch on this, not on the sign. */
  dry: boolean;
  /** A shrinking pool here is a broken job, not a content shortage. */
  topped_up_by_a_job: boolean;
};

export type ContentResponse = {
  as_of: string;
  rows: ContentRow[];
  warning_days: number;
  games_running_low: string[];
};

/** One Conquest challenge type's answer-format fallbacks. */
export type FallbackRow = {
  challenge_type: string;
  challenges: number;
  multiple_choice: number;
  fallbacks: number;
  /** The denominator: succeeded plus fell back. Never all challenges. */
  wanted_multiple_choice: number;
  fallback_pct: number | null;
  /** Written before the flag existed. Counted, never assumed non-fallback. */
  unstamped: number;
};

export type FallbacksResponse = {
  rows: FallbackRow[];
  total_wanted_multiple_choice: number;
  total_fallbacks: number;
  total_unstamped: number;
} & ResolvedRange;

/**
 * The last seven complete days against the four weeks before them.
 *
 * Leads over the daily pulse because a day is not a meaningful sample at this
 * volume. `baseline` is null when any day in the comparison was never computed —
 * averaging over gaps divides real activity by four and calls it typical.
 */
export type WeeklyPulse = {
  start: string;
  end: string;
  baseline_weeks: number;
  baseline_covered: boolean;
  baseline_missing_days: string[];
  metrics: Record<string, {
    current: number;
    baseline: number | null;
    delta_pct: number | null;
  }>;
};

/**
 * One footballer's content-quality row from the Career Path analytics endpoint.
 *
 * Rates are withheld below `min_appearances` and the counts are kept: a
 * footballer shown three times and hinted on twice is a fact, and "67% needed
 * help" from three appearances is noise that would top the table.
 */
/**
 * One helper, and how far it got.
 *
 * `used` counts APPEARANCES that took it; `events` counts how many times it was
 * taken, which is larger when someone hints twice on one footballer.
 */
export type HelperUse = {
  used: number;
  /** Null where nothing records an event — the similar-footballers grid. */
  events: number | null;
  /**
   * Appearances that could have used this helper at all, or `null` where the
   * config cannot say.
   *
   * The whole point of the breakdown. A zero `used` means "nobody needed it"
   * against a real denominator and "it was never offered" against zero, and the
   * flat table could not tell those apart.
   *
   * Null for reveals, and that is an answer rather than a gap in the payload:
   * `reveals_allowed = 0` means UNLIMITED on the backend, so the obvious
   * predicate reports the exact opposite of the truth, and Sudden Death earns
   * its helpers mid-game rather than allocating them.
   */
  eligible: number | null;
  /** Inferred from configuration rather than logged. Shown as such. */
  derived?: boolean;
};

/**
 * What happened across every play, as a partition rather than four unrelated
 * rates. Counted server-side, not derived from percentages — three rounded
 * figures do not reliably reconstruct a whole.
 */
export type PlayOutcome = {
  solved_unaided: number;
  solved_helped: number;
  unsolved: number;
  /** Sessions that met this footballer and never ended. Not "gave up here". */
  unfinished: number;
};

export type CareerPathFootballerRow = {
  footballer_id: number;
  name: string;
  /** The difficulty an editor assigned. Read against the measured solve rate. */
  declared_difficulty: string | null;
  /**
   * Paths this footballer sits in. Bigger than `plays` whenever a path was
   * built and not played through — a ladder nobody finished leaves its later
   * footballers here and out of `plays`.
   */
  in_paths?: number;
  /**
   * Sessions that actually met this footballer: one player, one footballer,
   * once. The denominator of every rate on the row.
   *
   * Optional so a backend predating the change reads as absent rather than
   * zero — the two repositories deploy independently.
   */
  plays?: number;
  outcome?: PlayOutcome;
  /** Share of plays whose session was never finished. */
  unfinished_pct?: number | null;
  /**
   * Averaged over SOLVED plays only. An unsolved play is censored: the player
   * stopped, so how many guesses it would have taken is not in the data.
   */
  avg_guesses_to_solve?: number | null;
  hints: number;
  reveals: number;
  skips: number;
  /**
   * Per-helper detail. Optional because the repositories deploy independently —
   * a backend that predates it leaves the row's expansion unavailable rather
   * than rendering an empty one.
   */
  help?: {
    hint: HelperUse;
    reveal: HelperUse;
    skip: HelperUse;
    similar: HelperUse;
  };
  /** Share of PLAYS that took a hint, reveal or skip — not help events. */
  help_rate_pct: number | null;
  /**
   * The Wilson lower bound on that rate, which is what the default order ranks
   * by. Displayed nowhere: the raw rate describes the footballer, this only
   * decides who goes first. Sent so the ordering is reproducible from the
   * payload rather than being a server-side secret.
   */
  help_confidence_pct?: number | null;
  solve_rate_pct: number | null;
  below_threshold: boolean;
};

/** How the content table may be ordered. Rejected server-side if unknown. */
export type CareerPathOrdering
  = | 'help' | 'help_asc' | 'plays' | 'unfinished' | 'guesses' | 'solve_asc' | 'name';

/** One footballer, opened up. The table says which; this says what about it. */
export type CareerPathFootballerDetail = {
  footballer: {
    id: number;
    name: string;
    declared_difficulty: string | null;
    status: string | null;
    retired: boolean;
    available_for_career_path: boolean;
  };
  totals: {
    in_paths: number;
    plays: number;
    help_rate_pct: number | null;
    solve_rate_pct: number | null;
    unfinished_pct: number | null;
    avg_guesses_to_solve: number | null;
    outcome: PlayOutcome;
    help: { hint: HelperUse; reveal: HelperUse; skip: HelperUse; similar: HelperUse };
  };
  /**
   * Split by mode because modes are not comparable: Ladder gives five tries
   * where Single gives one, so one blended rate describes neither.
   */
  by_mode: {
    mode: string;
    plays: number;
    solve_rate_pct: number | null;
    help_rate_pct: number | null;
    unfinished_pct: number | null;
  }[];
  /** Guesses it took to SOLVE. Unsolved plays are censored, not zero. */
  guess_distribution: { guesses: number; plays: number }[];
} & ResolvedRange;

/** One declared difficulty tier, with what players actually did on it. */
export type CareerPathTier = {
  difficulty: string | null;
  appearances: number;
  solve_rate_pct: number | null;
  help_rate_pct: number | null;
};

export type CareerPathAnalyticsResponse = {
  content: {
    rows: CareerPathFootballerRow[];
    min_appearances: number;
    footballers_measured: number;
    footballers_seen: number;
    /** Paging. Optional until the backend carrying it is deployed. */
    total?: number;
    limit?: number;
    page?: number;
    pages?: number;
    ordering?: CareerPathOrdering | null;
    search?: string | null;
  };
  shape: {
    modes: {
      mode: string;
      /** Career paths built in this mode. */
      paths: number;
      /** Footballer appearances inside them — distinct, not join-multiplied. */
      appearances: number;
      solve_rate_pct: number | null;
      help_rate_pct: number | null;
    }[];
    total_paths: number;
    difficulty: CareerPathTier[];
    total_appearances: number;
    /** Why the old dashboard's counts were inflated — kept visible on purpose. */
    footballers_per_path: number | null;
    /**
     * Whether a hint rescues the guess it was taken on.
     *
     * NOT a controlled comparison: players take hints on the footballers they
     * are already stuck on, so the hinted set is harder by construction. The
     * panel says so rather than letting the two rates be read against each
     * other.
     */
    hint_effect: {
      hinted_guesses: number;
      hinted_solve_pct: number | null;
      unhinted_guesses: number;
      unhinted_solve_pct: number | null;
    };
    /**
     * Whether the similar-footballers grid rescues an attempt.
     *
     * `recorded: false` because nothing logs that the grid was served — this
     * counts what each game's configuration says happens. The panel says so, so
     * an inference is never read as a measurement.
     */
    similar_footballers: {
      recorded: boolean;
      reached: number;
      /** Appearances that could never show it — the feature was off. */
      ineligible: number;
      reached_pct: number | null;
      solved_after_pct: number | null;
      solved_without_pct: number | null;
    };
  };
} & ResolvedRange;

/** One option of a quiz question, with how often it was chosen. */
export type QuestionOption = {
  option: number;
  /**
   * The answer as written. "72% chose option B" cannot be judged — deciding
   * whether a distractor is defensible means reading it.
   */
  text: string;
  count: number;
  /** Share of DELIBERATE answers. Null when nobody answered without timing out. */
  pct: number | null;
  is_correct: boolean;
};

/**
 * One question's quality.
 *
 * `beaten_by_a_wrong_answer` is the finding: a wrong option chosen decisively
 * more often than the keyed one. Decisively, not merely — any margin flags 86
 * questions on real data and most are near-ties; two sigma flags 8.
 */
export type QuestionRow = {
  question_id: number;
  text: string;
  difficulty: string | null;
  correct_answer: number;
  /** Every answer, including timed-out ones. */
  asked: number;
  /** Deliberate answers — the denominator for every share below. */
  answered: number;
  timeouts: number;
  timeout_pct: number | null;
  options: QuestionOption[];
  correct_pct: number | null;
  top_wrong_option: number | null;
  top_wrong_pct: number | null;
  beaten_by_a_wrong_answer: boolean;
};

/** One category, ranked by how often players get it wrong. */
export type CategoryRow = {
  category_id: number;
  name: string;
  /** Every question in the category — what a fix would cost. */
  questions: number;
  /** The part of it anyone was served in the window — what the rate is about. */
  questions_answered: number;
  answers: number;
  correct_pct: number | null;
};

/**
 * One global quiz's usage.
 *
 * `plays_per_day` is the figure to read: the raw total measures scheduling, so
 * a quiz offered twice and played 40 times looks less popular than one offered
 * 500 times and played 15,000.
 */
export type GlobalQuizRow = {
  quiz_id: number;
  title: string;
  plays: number;
  scheduled_days: number;
  plays_per_day: number | null;
};

export type QuestionsAnalyticsResponse = {
  categories: {
    rows: CategoryRow[];
    min_answers: number;
    categories_measured: number;
  };
  quizzes: {
    rows: GlobalQuizRow[];
    total_plays: number;
  };
  quality: {
    rows: QuestionRow[];
    min_answers: number;
    questions_measured: number;
    beaten_by_a_wrong_answer: number;
  };
  shape: {
    difficulty: { difficulty: string | null; answered: number; correct_pct: number | null; timeouts: number }[];
    questions_served: number;
    questions_in_bank: number;
    /** Whether "we need more questions" is true. Currently 98.6%, so it is not. */
    bank_used_pct: number | null;
  };
} & ResolvedRange;

/**
 * One lineup slot — a single footballer in a single lineup.
 *
 * The metric is `guesses_per_session`, not the solve rate. Missing11 lets a
 * player keep guessing, so the median slot is solved 99% of the time and a
 * solve-rate ranking reads the same all the way down.
 */
export type LineupSlotRow = {
  slot_id: number;
  player: string;
  shirt_number: number | null;
  lineup_id: number;
  lineup: string;
  sessions: number;
  guesses_per_session: number | null;
  solve_rate_pct: number | null;
  /** Share of sessions where a hint was taken on this slot — per session, not per guess. */
  hint_rate_pct: number | null;
};

export type LineupRow = {
  lineup_id: number;
  title: string;
  sessions: number;
  finished_pct: number | null;
  guesses_per_session: number | null;
};

export type LineupsAnalyticsResponse = {
  slots: {
    rows: LineupSlotRow[];
    min_sessions: number;
    slots_measured: number;
  };
  lineups: {
    rows: LineupRow[];
    min_sessions: number;
    lineups_measured: number;
  };
} & ResolvedRange;

/** One Grid mode bucket: difficulty × roster × size, with its outcomes. */
export type GridModeRow = {
  /** EASY | HARD; null only on legacy data bugs — surfaced, never hidden. */
  difficulty: string | null;
  /** BOTH = the classic mixed pool; ACTIVE / NOT_ACTIVE are the roster modes. */
  footballer_status: string;
  grid_size: string;
  sessions: number;
  /** Daily Grid sessions inside this bucket — the mode's front door. */
  daily_sessions: number;
  daily_pct: number;
  finished: number;
  completion_pct: number;
  perfect: number;
  perfect_pct: number;
  avg_score: number | null;
  /** Player-made wrong placements in this bucket (Extra-Time excluded). */
  wrong_guesses: number;
};

/**
 * One pool footballer's outcome split over PLACEABLE appearances,
 * wrong-rate ordered (worklist). Distractor wrong-guesses live in
 * bait_guesses and are excluded from every rate.
 */
export type GridFootballerRow = {
  footballer_id: number;
  name: string;
  shown: number;
  placed: number;
  wrong: number;
  skipped: number;
  /** Wrong guesses on appearances with NO valid cell — wrong by construction. */
  bait_guesses: number;
  wrong_pct: number;
  skip_pct: number;
};

/**
 * One criterion identity: (type, display text) — merges the same criterion
 * across generated grids while keeping era/threshold variants apart.
 */
export type GridCriterionRow = {
  criterion_type: string;
  label: string;
  sessions: number;
  attempts: number;
  wrong: number;
  wrong_pct: number;
};

export type GridCriterionTypeRow = {
  criterion_type: string;
  identities: number;
  attempts: number;
  wrong: number;
  wrong_pct: number;
};

/**
 * Where the help gets spent. A wasted ET bought nothing (no open valid
 * cell existed); a "placeable" skip is the suffering signal — distractor
 * skips are correct play and live only in the summary.
 */
export type GridAssists = {
  summary: {
    et_used: number;
    et_wasted: number;
    et_hits_earned: number;
    sessions_using_et: number;
    /** How deep into the run an ET is typically burned. Null when unused. */
    avg_et_position_pct: number | null;
    deliberate_skips: number;
    distractor_skips: number;
    penalty_skips: number;
    sessions_skipping: number;
  };
  et_footballers: { footballer_id: number; name: string; et_uses: number; wasted: number }[];
  skip_footballers: { footballer_id: number; name: string; skips: number }[];
  et_criteria: { criterion_type: string; label: string; placements: number }[];
};

/** Current stock of one pre-generation bucket. Not windowed. */
export type GridPoolRow = {
  /** 'global' or the variation id, with its name; a country board's pool is its own row. */
  board: string;
  board_label: string;
  variation_mode: string | null;
  variation_mode_label: string | null;
  grid_size: string;
  difficulty: string | null;
  footballer_status: string;
  admin_only: boolean;
  active: number;
  retired: number;
  target_pool_size: number;
  max_pool_size: number;
  auto_size_enabled: boolean;
  exhausted_count: number;
  last_exhausted_at: string | null;
};

export type GridAnalyticsResponse = {
  modes: GridModeRow[];
  footballers: GridFootballerRow[];
  criteria: GridCriterionRow[];
  criterion_types: GridCriterionTypeRow[];
  /** The PLAYED_FOR_CLUB slice by reach — the most displayed clubs. */
  teams: GridCriterionRow[];
  assists: GridAssists;
  /** Pool stock per active pre-generation bucket — current state, unwindowed. */
  pools: GridPoolRow[];
  /** The modes table's other groupings: the same columns, one row per split value. */
  breakdown: { group_by: string; rows: GridBreakdownRow[] };
  population: GridPopulation;
  /** Grid rooms in the window; not narrowed by the population. */
  multiplayer: GridMultiplayer;
} & ResolvedRange;

export type GridMultiplayer = {
  /** The reporting room funnel for Grid; null when no lobby was opened. */
  funnel: MultiplayerGameRow | null;
  room_games: number;
  released: number;
  avg_players: number | null;
  player_sessions: number;
  finished: number;
  forfeited: number;
  forfeit_pct: number;
  /** all_players_finished | timeout | manual | ended_by_game → room games. */
  finish_reasons: Record<string, number>;
  var_enabled_rooms: number;
  peek_enabled_rooms: number;
  var_checks: number;
  var_found_wrong: number;
  peeks: number;
  peeks_shown: number;
  sessions_peeking: number;
};

/** What the server parsed from the Grid filters — render chips from this, not from the request. */
export type GridPopulation = {
  play_type: 'all' | 'solo' | 'multiplayer';
  board: string | number | null;
  variation_mode: string | null;
  reveal: string | null;
};

export type GridBreakdownRow = Omit<GridModeRow, 'difficulty' | 'footballer_status' | 'grid_size'> & {
  key: string;
  label: string;
};

export type GridTiles = {
  sessions: number;
  players: number;
  completion_pct: number;
  multiplayer_pct: number;
};

/** One bucket of the sessions chart: `total` plus one count per series key. */
export type GridSessionsPoint = { date: string; total: number } & Record<string, number | string>;

export type GridSessionsResponse = {
  split: string;
  granularity: Granularity;
  /** The series in the window, biggest first, with their labels and totals. */
  series_keys: { key: string; label: string; sessions: number }[];
  series: GridSessionsPoint[];
  tiles: GridTiles;
  /** The same tiles for the window before, of the same length. */
  previous: GridTiles;
  population: GridPopulation;
  /** Names from Grid settings: what players read for each country mode and timing. */
  labels: { variation_mode: Record<string, string>; reveal: Record<string, string> };
} & ResolvedRange;

/**
 * One completeness check on the football data.
 *
 * `served_missing` and `unserved_missing` are never averaged: a gap in a row
 * nothing serves costs nothing, and one percentage across both is true of
 * neither population.
 */
export type CoverageCheck = {
  key: string;
  label: string;
  /** What breaks without it — the gaps are not equivalent. */
  breaks: string;
  served_missing: number;
  served_missing_pct: number | null;
  unserved_missing: number;
};

export type CoverageResponse = {
  checks: CoverageCheck[];
  /** Footballers put in front of a real player in the window. */
  served: number;
  /** In the bank, never served. Their gaps cost nothing today. */
  unserved: number;
  by_difficulty: {
    difficulty: string | null;
    served: number;
    picture: number;
    club: number;
    nation: number;
  }[];
  /**
   * The catalogue-growth half. OPTIONAL for the same reason as every field
   * added since: the two repositories ship independently, so between the FE
   * deploy and the BE deploy these are simply absent — and a required type plus
   * an unconditional render is a crash on the page, not a missing panel.
   */
  totals?: CatalogueTotals;
  added_series?: CatalogueAddedPoint[];
  difficulty_tiers?: DifficultyTier[];
  career_state?: {
    retired: number;
    active: number;
    /**
     * The same split per tier. The totals are kept alongside rather than
     *  replaced — making a reader add four numbers to get the headline is
     *  worse than printing both.
     */
    by_difficulty?: { difficulty: string; retired: number; active: number }[];
  };
  review_queue?: ReviewQueue;
  /** Footballers by decade of birth. Optional until the BE ships. */
  eras?: EraRow[];
  /** What each game may actually draw on, by tier. */
  game_pools?: GamePool[];
  /** Approved footballers overall, for reading the pools against. */
  catalogue?: number;
} & ResolvedRange;

/**
 * A bounded sample plus the real total.
 *
 * `items` is capped server-side, so `items.length` is NOT the answer to "how
 * many" — `total` is. Reporting the length is how a 101-nation gap gets
 * described as ten.
 */
export type CappedRows<T> = {
  items: T[];
  total: number;
  /** How many were asked for, echoed so the UI can say "10 of 101". */
  limit: number;
};

/** Counts by non-approved status. Empty when nothing is waiting. */
export type ReviewQueue = Record<string, number>;

/** Who a nation is, in any of the three lists on the nations page. */
export type NationRow = {
  id: number;
  name: string;
  /** The three-letter code. Doubles as the fallback when there is no flag. */
  short: string;
  /** 230 of 233 active nations have one, so expect this to be set. */
  flag: string | null;
};

/** How the ranked nation table may be ordered. Rejected server-side if unknown. */
export type NationOrdering = 'footballers' | 'footballers_asc' | 'name';

export type NationGapsResponse = {
  nations_without_footballers: CappedRows<NationRow>;
  nations_without_teams: CappedRows<NationRow>;
  nations_by_footballers: PagedRows<NationRow & { footballers: number }>;
  /**
   * Echoed. Narrows the ranked table only — the two worklists keep their full
   * counts, because they are jobs to do rather than rows to browse.
   */
  search?: string | null;
  /** Echoed so the header can mark the column the server actually sorted by. */
  ordering?: NationOrdering | null;
};

/**
 * A page of rows, plus where the page sits in the whole set.
 *
 * `CappedRows` says "here are the first ten of 4,402 and that is all you get".
 * This says which ten, out of how many pages — the difference between a sample
 * and a table you can walk.
 */
export type PagedRows<T> = {
  items: T[];
  total: number;
  /** Rows per page, echoed. */
  limit: number;
  /** 1-based, and clamped server-side: asking for page 900 returns the last. */
  page: number;
  pages: number;
};

/** Who a team is, in either of the two lists on the teams page. */
export type TeamRow = {
  id: number;
  name: string;
  nation: string | null;
  /** The nation's flag. 230 of 233 active nations have one. */
  flag: string | null;
  /** The club crest. Only 377 of 4,455 teams have one — expect null. */
  badge: string | null;
};

/**
 * The empty-team rows gained `id`, `flag` and `badge` in a later backend PR
 * than the ranking did, so they are optional: this app can deploy first and
 * the chips become clickable when the API catches up.
 */
export type TeamGapRow
  = Omit<TeamRow, 'id' | 'flag' | 'badge'> & Partial<Pick<TeamRow, 'id' | 'flag' | 'badge'>>;

/** How the squad-depth table may be ordered. Rejected server-side if unknown. */
export type TeamOrdering = 'players' | 'players_asc' | 'name';

export type TeamGapsResponse = {
  teams_without_footballers: CappedRows<TeamGapRow>;
  review_queue: ReviewQueue;
  /** The other end of the same table: the deepest squads, one page at a time. */
  teams_by_players?: PagedRows<TeamRow & { players: number }>;
  /** Echoed so an empty ranking reads as "no matches" rather than "no data". */
  search?: string | null;
  /** Echoed so the header can mark the column the server actually sorted by. */
  ordering?: TeamOrdering | null;
};

export type QuestionBankResponse = {
  question_totals: {
    /** Created in the window, approved or not — work done, not work approved. */
    added: number;
    added_today: number;
    approved: number;
    /** Categories carrying at least one approved question, after any search. */
    categories: number;
  };
  question_series: { date: string; questions: number }[];
  question_difficulty: { difficulty: string; questions: number }[];
  /**
   * Category x difficulty. Rows do NOT sum to `question_totals.approved`:
   * `Question.categories` is many-to-many and most questions carry more than
   * one, so a question tagged England and Italy appears in both rows.
   */
  category_matrix: CappedRows<{
    category: string;
    slug: string;
    total: number;
    /** Counts in `difficulty_order`, positionally. */
    by_difficulty: number[];
    /**
     * Questions added to this category in the window, approved or not.
     *  Optional: a backend predating it shows no column rather than zeros.
     */
    added?: number;
  }>;
  difficulty_order: string[];
  search: string | null;
  /** Echoed, so a rejected filter cannot look as if it applied. */
  difficulty: string | null;
} & ResolvedRange;

export type DifficultyMatrixResponse = {
  dimension: string;
  dimension_label: string;
  matrix: CappedRows<{
    key: string;
    name: string;
    total: number;
    by_difficulty: number[];
  }>;
  difficulty_order: string[];
  search: string | null;
  difficulty: string | null;
  /**
   * True when a row can contain the same footballer more than once — a team
   * row does, because a footballer belongs to every club they played for. A
   * nation row does not.
   */
  rows_double_count: boolean;
};

export type EraRow = { era: string; by_difficulty: number[]; total: number };

export type GamePool = {
  key: string;
  label: string;
  by_difficulty: number[];
  total: number;
};

export type CatalogueTotals = {
  /**
   * Rows created in the window — NOT filtered to approved, so a pending
   *  footballer still counts as work done in the window.
   */
  footballers_added: number;
  teams_added: number;
  /**
   * Added TODAY, whatever range the page is showing — not the last day of the
   * window. Optional: a backend predating it shows no line rather than "0 today".
   */
  footballers_added_today?: number;
  teams_added_today?: number;
  footballers_approved: number;
  teams_approved: number;
  /** `Nation` has no approval step, so this is `is_active` — see the BE. */
  nations_active: number;
  nations_total: number;
  /** ISO timestamp, or null when there are no nations at all. */
  nations_last_added: string | null;
};

export type CatalogueAddedPoint = {
  date: string;
  footballers: number;
  teams: number;
};

export type DifficultyTier = {
  difficulty: string;
  footballers: number;
  with_picture: number;
  /**
   * Null for an empty tier: "0% covered" reads as a gap to fill, and there is
   *  nothing there to fill.
   */
  with_picture_pct: number | null;
};

/**
 * GET /core/reporting/season/ (App#2604): one season as the Django admin's
 * Season dashboard shows it, from the same backend read, so the two never
 * disagree. Not range-filtered: a season has its own dates.
 */
export type SeasonCheck = {
  label: string;
  /** Null: not due yet (fair play before the start). */
  done: boolean | null;
  detail: string;
  /** Absolute Django admin URL where the step is done; '' when there is none. */
  link: string;
  link_text: string;
};

export type SeasonGameRow = {
  /** The season board key ('line-up'). */
  game_key: string;
  /** The `core.game_stats` key ('missing11'): the one `/games/<key>` uses. */
  stats_key: string;
  label: string;
  counted: number;
  /** Players ranked on the main board; null before the season starts. */
  size: number | null;
  min_games: number;
  /** "username (value)", or '—'. */
  leader: string;
  /** The player-facing board page. */
  page: string;
  /** The Django admin archive, once frozen; '' before. */
  archive: string;
};

export type SeasonReport = {
  seasons: { number: number; name: string }[];
  season: {
    number: number;
    name: string;
    /** UPCOMING / LIVE / FINALIZING / FINISHED, by dates. */
    status: string;
    audience: string;
    audience_label: string;
    starts_at: string;
    ends_at: string;
    is_preseason: boolean;
  };
  /** "Day 13 of 35 · ends in 22d 4h". */
  timing: string;
  progress: number;
  /** Both ends, in Sofia time. */
  dates: string;
  numbers: { label: string; value: string; note: string }[];
  per_day: { day: string; counted: number }[];
  games: SeasonGameRow[];
  checklist: SeasonCheck[];
  champions: { board: string; username: string; picture: string | null; picture_name: string }[];
  removals: { username: string; game: string; reason: string; by: string; at: string }[];
  /** The same season on the Django admin's Season dashboard. */
  admin_url: string;
  /** Players short of each board's minimum (App#3114). Absent from a backend older than it. */
  near_misses?: SeasonNearMisses;
};

/**
 * One season board's pool counted by games played: the board's own rule
 * (active, not a bot, not the pooled guest, not opted out, not removed) less
 * the minimum games.
 */
export type SeasonNearMissBoard = {
  game_key: string;
  board: string;
  board_key: string;
  label: string;
  /** The game's main board; the others are its modes, sizes, countries and categories. */
  main: boolean;
  min_games: number;
  /** Everyone in the pool with at least one counted game. */
  players: number;
  ranked: number;
  /** Played, but fewer games than the minimum. */
  short: number;
  /** Players by games played, 1 to at least 10 (and min + 5). */
  histogram: { games: number; players: number }[];
  /** Players past the histogram's last count. */
  more: number;
  /** How many would rank at each minimum, over the histogram's range. */
  ranked_at: { min_games: number; ranked: number }[];
};

export type SeasonNearMisses = {
  boards: SeasonNearMissBoard[];
  /** A game ranked on read that cannot be counted yet (none today). */
  not_covered: string[];
};

/** One counted metric of a season against the same number of days before it. */
export type SeasonComparisonMetric = { current: number; previous: number; change: number; change_pct: number | null };

/** A review list's weeks in one window: null when the list holds nothing that old (its readings are pruned). */
export type SeasonReviewWindow = { rows: number; flagged: number; players: number } | null;

/** GET core/reporting/season/compare/ — a season against the same number of days just before it. */
export type SeasonComparison = {
  season: { number: number; name: string };
  /** The season has not started: nothing else is sent. */
  upcoming: boolean;
  current?: { start: string; end: string; days: number };
  previous?: { start: string; end: string; days: number };
  coverage?: { complete: boolean; missing_current_days: string[]; missing_previous_days: string[] };
  totals?: Record<'games_started' | 'games_finished' | 'distinct_players' | 'mp_player_sessions', SeasonComparisonMetric>;
  games?: {
    game_type: string;
    games_started: number;
    games_finished: number;
    distinct_players: number;
    mp_player_sessions: number;
    previous_games_started: number;
    previous_games_finished: number;
    previous_distinct_players: number;
    previous_mp_player_sessions: number;
  }[];
  fair_play?: { key: string; label: string; first_week: string | null; current: SeasonReviewWindow; previous: SeasonReviewWindow }[];
  season_actions?: { counted_games: number; board_reviews: number; removals: number; voided_games: number };
};

/** One regular who went quiet (App#3115). */
export type LapsedPlayer = {
  user_id: number;
  username: string;
  /** The `core.game_stats` key they played most in the previous days. */
  main_game: string;
  previous_games: number;
  last_played: string;
  /** Their place on each game's main board this season, best first. */
  season_places: { game_key: string; rank: number; size: number }[];
  marketing_emails: boolean;
  /** When the win-back email went, or null. A player gets it once. */
  winback_sent_at: string | null;
};

/** GET core/reporting/lapsed/ — played before the last 14 days, nothing since. Fixed windows ending today, not a range. */
export type LapsedResponse = {
  min_games: number;
  recent_days: number;
  previous_days: number;
  previous_start: string;
  recent_start: string;
  end: string;
  /** Everyone lapsed; `players` holds the first `limit`. */
  total: number;
  limit: number;
  winback_campaign: string;
  season: { number: number; name: string } | null;
  players: LapsedPlayer[];
};

/** The signup funnel's steps for one group of signups (App#3112). Each is a count of the people who signed up. */
export type SignupSteps = {
  signed_up: number;
  verified: number;
  first_game: number;
  three_games: number;
  week_two: number;
};

export type SignupProvider = 'google' | 'discord' | 'email';

export type SignupCohort = SignupSteps & {
  /** Monday of the Sofia week. */
  week_start: string;
  /** Its last signup has had the whole horizon; only complete weeks go into `totals`. */
  complete: boolean;
  by_provider: Record<SignupProvider, SignupSteps>;
};

/** GET core/reporting/signups/ — weekly signup cohorts. Fixed weeks ending this one, not a range. */
export type SignupsResponse = {
  weeks: number;
  start: string;
  end: string;
  /** Game steps count the first this many days after signing up. */
  horizon_days: number;
  /** Week two starts this many days after signing up. */
  week_two_from_day: number;
  min_games: number;
  steps: (keyof SignupSteps)[];
  providers: SignupProvider[];
  /** While off, a password signup is marked verified without a check, so `verified` says nothing for them. */
  email_verification_enabled: boolean;
  cohorts: SignupCohort[];
  totals: SignupSteps & { by_provider: Record<SignupProvider, SignupSteps> };
};

/** Of a group followed for a window: how many it has fully passed, and how many of those played (App#3113). */
export type CampaignReturn = { days: number; measured: number; played: number; pct: number | null };

export type CampaignOutcome = {
  returned: CampaignReturn[];
  /** Games in the 14 days after, by the people 14 days have passed for. */
  games_14d: number;
  games_per_person_14d: number | null;
};

export type CampaignRow = CampaignOutcome & {
  campaign: string;
  kind: 'winback' | 'welcome' | 'broadcast';
  sent: number;
  first_sent: string;
  last_sent: string;
};

/** One win-back day and where its left-out people come from (App#3148). */
export type CampaignControlRun = {
  /** Sofia day, YYYY-MM-DD. */
  day: string;
  /** `recorded`: the run stored who the cap held back. `rebuilt`: an older run, rebuilt from today's settings and audience. */
  source: 'recorded' | 'rebuilt';
  sent: number;
  /** Counted in the control on this day (each person once, on the first day that left them out). */
  people: number;
};

/** People the win-back rule picked on a run day whom the daily cap left out: recorded at the run, or rebuilt for older runs. */
export type CampaignControl = CampaignOutcome & {
  campaign: string;
  runs: number;
  people: number;
  /** Left out, then sent the win-back within 14 days: dropped from the control. */
  excluded_later_sent: number;
  winback_after_days: number;
  by_run: CampaignControlRun[];
};

/** GET core/reporting/campaigns/ — campaigns with a send in the last `days`. Fixed window ending today, not a range. */
export type CampaignsResponse = {
  days: number;
  start: string;
  end: string;
  windows: number[];
  winback_campaign: string;
  campaigns: CampaignRow[];
  control: CampaignControl | null;
};

/** People who played in the window's first half with this many distinct games, and how many played again in the second (App#3116). */
export type BreadthRow = {
  /** '1', '2', '3' or '4+'. */
  group: string;
  games: number;
  players: number;
  retained: number;
  retained_pct: number | null;
};

/** GET core/reporting/overlap/ — a fixed window ending today, split in two for retention. */
export type OverlapResponse = {
  days: number;
  start: string;
  /** First day of the second half: retained means any game from here to `end`. */
  second_half_start: string;
  end: string;
  /** Game keys, the order of `matrix`'s rows and columns. */
  games: string[];
  /** Distinct people who played anything in the window. */
  players: number;
  /** matrix[i][j]: people who played both games[i] and games[j]; the diagonal is each game's players. */
  matrix: number[][];
  breadth: BreadthRow[];
};

export type FeatureStep = 'made_friend' | 'read_notification' | 'unlocked_title' | 'opened_title_picker' | 'unlocked_achievement' | 'played_vs_bots';

/** One Sofia week: players who did each thing that week (App#3117). */
export type FeatureWeek = Record<FeatureStep, number> & {
  week_start: string;
  /** The week is over; the current one is still filling. */
  complete: boolean;
  /** People who played any game that week. */
  active_players: number;
};

export type NotificationKindRow = {
  kind: string;
  sent: number;
  seen: number;
  /** Opened, or cleared by "mark all read". */
  read: number;
  read_pct: number | null;
  /** Reads at least `followed_within_hours` old: the ones the follow-up can judge. */
  followed_measured: number;
  /** Of those, reads followed by any game within `followed_within_hours`. */
  followed_by_game: number;
  followed_pct: number | null;
};

export type RetentionGroup = { group: string; players: number; retained: number; retained_pct: number | null };

/** GET core/reporting/features/ — fixed Sofia weeks ending this one, not a range. */
export type FeaturesResponse = {
  weeks: number;
  start: string;
  end: string;
  steps: FeatureStep[];
  cohorts: FeatureWeek[];
  /** Notifications created in the weeks shown, per kind, most sent first. */
  notification_kinds: NotificationKindRow[];
  followed_within_hours: number;
  /** A snapshot of now: people holding at least one title, and people displaying one. */
  titles_now: { holding: number; displaying: number };
  /** The last 28 days split in two, people of the first half by whether they had an accepted friend before the second. */
  friend_retention: { days: number; start: string; second_half_start: string; end: string; groups: RetentionGroup[] };
};

/** Guest play for one day or one game (App#3110). A guest browser is one distinct `guest_key`. */
export type GuestPlay = {
  guest_browsers: number;
  sessions: number;
  guest_sessions: number;
  guest_share_pct: number | null;
};

/** GET core/reporting/guests/ — guest browsers, their share of play, and the ones that signed up. Fixed days ending today. */
export type GuestsResponse = {
  days: number;
  start: string;
  end: string;
  /** First recorded guest-to-account link; nothing older exists. Null until the first one. */
  tracking_since: string | null;
  /** Games whose guests carry their own identity: counted for that game only, never followed to an account. */
  separate_identity_games: string[];
  totals: GuestPlay;
  daily: (GuestPlay & { date: string })[];
  /** `open_sessions`: guest play from browsers without a usable id, never counted as a browser. */
  by_game: (GuestPlay & { game: string; open_sessions: number })[];
  conversion: {
    /** People who signed up in the window. */
    signups: number;
    /** Of them, accounts made from a guest browser. */
    guest_signups: number;
    guest_signup_share_pct: number | null;
    /** Guest browsers that played in the window and signed up. */
    converted_browsers: number;
    conversion_rate_pct: number | null;
    games_before_signup: { median: number | null; groups: { games: string; people: number }[] };
    last_game_before_signup: { game: string; people: number }[];
  };
};

export type AcquisitionChannel = 'share' | 'campaign' | 'search' | 'social' | 'referral' | 'direct' | 'not_recorded';

/** One group of signups (App#3111). Each rate is over the people who have passed its window (`*_measured`). */
export type AcquisitionCounts = {
  signups: number;
  played_measured: number;
  played: number;
  played_pct: number | null;
  day_7_measured: number;
  day_7_retained: number;
  day_7_pct: number | null;
  day_28_measured: number;
  day_28_retained: number;
  day_28_pct: number | null;
};

export type ShareLoopWeek = { week_start: string; shared: number; opened: number; opens: number; completions: number };

/** GET core/reporting/acquisition/ — signups by where they came from, and the Read the Room share loop. Fixed days ending today. */
export type AcquisitionResponse = {
  days: number;
  start: string;
  end: string;
  /** First saved first touch; accounts from before it are "not recorded". Null until the first one. */
  tracking_since: string | null;
  played_within_days: number;
  bands: { key: 'day_7' | 'day_28'; from_day: number; to_day: number }[];
  signups: number;
  channels: (AcquisitionCounts & { channel: AcquisitionChannel })[];
  /** The top sources (share code, utm source / medium, referring host), each with its channel. */
  sources: (AcquisitionCounts & { source: string; channel: AcquisitionChannel })[];
  share_loop: {
    weeks: ShareLoopWeek[];
    totals: Omit<ShareLoopWeek, 'week_start'> & { opens_per_share: number | null; completion_pct: number | null };
  };
};

/**
 * One game's item health and play friction from the game-event record
 * (GET /core/reporting/item-health/ and /play-friction/, App#3180). People
 * only: no guests, bots or retired simulators. Difficulty is the event
 * record's 1 (easy) … 4 (extreme).
 */
export type ItemRef = {
  item_kind: string;
  item_id: number;
  subject_id: number | null;
};

export type ItemHealthItem = ItemRef & {
  difficulty: number | null;
  attempts: number;
  people: number;
  solved: number;
  gave_up: number;
  solve_rate: number | null;
  guesses_per_attempt: number;
};

export type MislabelledItem = ItemHealthItem & {
  plays_like: number;
  tier_median: number;
};

export type SuspiciousWrongAnswer = ItemRef & {
  guess_ref: number;
  people: number;
  times: number;
  item_people: number;
  share: number | null;
};

export type DifficultyCurveRow = {
  difficulty: number | null;
  items: number;
  attempts: number;
  solved: number;
  solve_rate: number | null;
  median_solve_s: number | null;
};

export type ItemHealthResponse = {
  people_only: true;
  broken: ItemHealthItem[];
  suspicious_wrong: SuspiciousWrongAnswer[];
  mislabelled: MislabelledItem[];
  /** False when the tiers' typical solve rates don't fall tier by tier: then no item is judged against them. */
  tiers_in_order: boolean;
  curve: DifficultyCurveRow[];
  thresholds: {
    broken_min_attempts: number;
    broken_max_solve_rate: number;
    min_item_attempts: number;
    min_tier_items: number;
    suspect_min_people: number;
    suspect_min_share: number;
  };
} & ResolvedRange;

export type QuitPoint = {
  position: number | null;
  reached: number;
  quit: number;
  gave_up: number;
  quit_rate: number | null;
};

export type HintUse = {
  /** `NONE`, or the event type and its detail: `HINT`, `HELPER EXTRA_TIME`. */
  kind: string;
  items: number;
  solved: number;
  solve_rate: number | null;
};

export type FirstGuessRow = {
  client: string | null;
  device: string | null;
  fe_release: string | null;
  items: number;
  median_s: number | null;
  p90_s: number | null;
};

export type PlayFrictionResponse = {
  people_only: true;
  sessions: number;
  /** False for games whose every session is a daily puzzle (Line-Up, TenaGoal): they are never abandoned. */
  abandons_tracked: boolean;
  /** Non-daily sessions old enough (a day) to have been marked abandoned: the rate's base. */
  judged_sessions: number | null;
  abandons: number | null;
  abandon_rate: number | null;
  quit_points: QuitPoint[];
  hints: HintUse[];
  first_guess: FirstGuessRow[];
} & ResolvedRange;

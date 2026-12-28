/** GET /bots/panel/ (App#3206): one game's bots, for the staff Bots page. */

export type BotLevel = 'EASY' | 'NORMAL' | 'HARD' | 'EXTREME';
export type PolicyStatus = 'PROPOSED' | 'ACTIVE' | 'RETIRED';

export type BotLevelRow = {
  level: BotLevel;
  /** Rooms with a bot of this level that started in the window. */
  matches: number;
  rated_matches: number;
  /** Person-bot pairs from rated rooms (a room with two bots is two pairs). */
  pairs: number;
  /** People's average score against the level (win 1, draw 0.5). */
  people_score: number | null;
  /** What their ratings expected, on average (settled players sit near it by construction). */
  rating_expected: number | null;
  wins: number;
  draws: number;
  losses: number;
};

export type BotRatingSpread = {
  people: number;
  provisional: number;
  p10: number | null;
  p50: number | null;
  p90: number | null;
  min: number | null;
  max: number | null;
};

export type BotActionHealth = {
  days: number;
  total: number;
  results: Record<string, number>;
  error_share: number | null;
  lag_p50_s: number | null;
  lag_p95_s: number | null;
};

export type BotCalibrationWeek = {
  week_start: string;
  policy_version: string;
  /** Rooms in the sample (one value per person and room). */
  n: number;
  people: number;
  residual: number | null;
  ci95: number | null;
  levels: Record<string, { n: number; residual: number; offset: number }>;
  excludes_zero: boolean;
  proposed_version: string;
  note: string;
};

export type BotPolicy = {
  version: string;
  status: PolicyStatus;
  proposed_by: string;
  created_at: string;
  approved_at: string | null;
  approved_by: string | null;
  game_offset: number;
  /** The ACTIVE version a weekly proposal was built on; null for other proposals. */
  based_on: string | null;
  unrated_levels: Record<string, string>;
  evidence: Record<string, unknown>;
};

/** No game has bots yet: only the picker's empty list. */
export type BotsPanelEmpty = { games: []; can_approve: boolean };

export type BotsPanelResponse = {
  games: string[];
  /** Whether the viewer may approve a proposal (the model's change permission). */
  can_approve: boolean;
  game_type: string;
  days: number;
  generated_at: string;
  levels: BotLevelRow[];
  ratings: BotRatingSpread;
  actions: BotActionHealth;
  weeks: BotCalibrationWeek[];
  policies: BotPolicy[];
};

export type ApprovePolicyResponse = { active: string; retired: string | null };

/** GET /bots/feedback/?game=&days= (App#3354): what people said about bots in one game. No names. */
export type BotSurveyRow = { answers: number; avg_score: number | null };

export type BotFeedbackComment = {
  /** Which survey: after the 1st or the 5th finished game against bots. */
  after_games: number;
  score: number;
  comment: string;
  at: string;
};

export type BotVerdictRow = {
  persona_key: string;
  name: string;
  level: BotLevel;
  /** The way to play of the room (blank when the room had none). */
  mode: string;
  too_easy: number;
  about_right: number;
  too_hard: number;
};

export type BotFeedbackResponse = {
  game: string;
  days: number;
  feature: {
    /** Keyed by the survey ("1", "5"); every survey is present, `avg_score` null with no answers. */
    by_survey: Record<string, BotSurveyRow>;
    /** "What should we improve?": every choice, with its count. */
    improve: Record<string, number>;
    /** The latest comments, newest first (the backend sends at most 20). */
    comments: BotFeedbackComment[];
  };
  verdicts: BotVerdictRow[];
};

/** Games, rated and casual: "casual" is every room that was not rated (casual starts and lobbies a host filled). */
export type BotUsageSplit = { games: number; rated: number; casual: number };

export type BotUsageDay = BotUsageSplit & {
  /** YYYY-MM-DD, the server's local day. */
  date: string;
  /** Played their first game against bots that day. */
  new_players: number;
  returning_players: number;
};

export type BotUsageMode = BotUsageSplit & { mode: string; label: string; players: number };

export type BotUsageGame = BotUsageSplit & { game_type: string; label: string; players: number; modes: BotUsageMode[] };

export type BotUsageDifficulty = 'EASY' | 'NORMAL' | 'HARD' | 'EXTREME';

export type BotUsageMix = {
  rounds: number;
  /** Every difficulty, in order, with its share of the rounds (null with no rounds). */
  drawn: { difficulty: BotUsageDifficulty; rounds: number; pct: number | null }[];
};

/** GET /bots/usage/ (App#3511): people only, staff left out, every game at once. */
export type BotUsageResponse = {
  /** The day of the first game against bots; null before any. */
  since: string | null;
  today: string;
  totals: BotUsageSplit & { players: number };
  /** Every day from `since` to today, 0 too. */
  days: BotUsageDay[];
  by_game: BotUsageGame[];
  follow_up: {
    /** People with a first game against bots. */
    players: number;
    /** …who played a second one, so far. */
    came_back: number;
    came_back_pct: number | null;
    within_days: number;
    /** People whose first game is at least `within_days` old. */
    measurable: number;
    came_back_within: number;
    came_back_within_pct: number | null;
  };
  /** Rounds of rooms set to Random footballer difficulty, by the difficulty really drawn. */
  random_mix: {
    rooms: number;
    all: BotUsageMix;
    rated: BotUsageMix;
    casual: BotUsageMix;
    /** The two draws Random can use, in percent: flat, and the newcomer lean. */
    expected: { flat: Record<BotUsageDifficulty, number>; newcomer: Record<BotUsageDifficulty, number> };
  };
};

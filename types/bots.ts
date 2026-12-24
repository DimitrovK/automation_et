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
  /** What their ratings expected, on average: the target. */
  target_score: number | null;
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
  unrated_levels: Record<string, string>;
  evidence: Record<string, unknown>;
};

export type BotsPanelResponse = {
  games: string[];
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

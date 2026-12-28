import type { ApprovePolicyResponse, BotFeedbackResponse, BotPersonaDetail, BotPersonasReportResponse, BotsPanelEmpty, BotsPanelResponse, BotUsageResponse } from '@/types/bots';
import { apiFetcher } from '@/lib/api-fetcher';

/** The staff Bots panel (App#3206). */
export const BotsAPI = {
  /** GET /bots/panel/?game=&days= — one game's bots; no game = the first with bots. */
  getPanel(game: string | undefined, days: number): Promise<BotsPanelResponse | BotsPanelEmpty> {
    const query = new URLSearchParams({ days: String(days) });
    if (game) {
      query.set('game', game);
    }
    return apiFetcher<BotsPanelResponse | BotsPanelEmpty>(`bots/panel/?${query.toString()}`);
  },

  /** GET /bots/feedback/?game=&days= (App#3354) — survey answers, comments and per-bot verdicts; no names. */
  getFeedback(game: string, days: number): Promise<BotFeedbackResponse> {
    const query = new URLSearchParams({ game, days: String(days) });
    return apiFetcher<BotFeedbackResponse>(`bots/feedback/?${query.toString()}`);
  },

  /** GET /bots/usage/ (App#3511) — games against bots since the first, every game at once; people only. */
  getUsage(): Promise<BotUsageResponse> {
    return apiFetcher<BotUsageResponse>('bots/usage/');
  },

  /** GET /bots/personas/ (App#3512) — every bot's numbers against people, weakest first. */
  getPersonas(): Promise<BotPersonasReportResponse> {
    return apiFetcher<BotPersonasReportResponse>('bots/personas/');
  },

  /** GET /bots/personas/<key>/ (App#3512) — one bot with its lines by moment and verdicts by way to play. */
  getPersona(key: string): Promise<BotPersonaDetail> {
    return apiFetcher<BotPersonaDetail>(`bots/personas/${encodeURIComponent(key)}/`);
  },

  /** POST /bots/panel/policies/<version>/approve/ — the PROPOSED version becomes ACTIVE, the ACTIVE one RETIRED. */
  approve(version: string): Promise<ApprovePolicyResponse> {
    return apiFetcher<ApprovePolicyResponse>(`bots/panel/policies/${encodeURIComponent(version)}/approve/`, { method: 'POST' });
  },
};

import type { ApprovePolicyResponse, BotsPanelResponse } from '@/types/bots';
import { apiFetcher } from '@/lib/api-fetcher';

/** The staff Bots panel (App#3206). */
export const BotsAPI = {
  /** GET /bots/panel/?game=&days= — one game's bots; no game = the first with bots. */
  getPanel(game: string | undefined, days: number): Promise<BotsPanelResponse> {
    const query = new URLSearchParams({ days: String(days) });
    if (game) {
      query.set('game', game);
    }
    return apiFetcher<BotsPanelResponse>(`bots/panel/?${query.toString()}`);
  },

  /** POST /bots/panel/policies/<version>/approve/ — the PROPOSED version becomes ACTIVE, the ACTIVE one RETIRED. */
  approve(version: string): Promise<ApprovePolicyResponse> {
    return apiFetcher<ApprovePolicyResponse>(`bots/panel/policies/${encodeURIComponent(version)}/approve/`, { method: 'POST' });
  },
};

import type { BotPersonaDetail, BotPersonaReportRow, BotPersonasReportResponse } from '@/types/bots';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BotsEachBot } from '@/components/bots/BotsEachBot';
import { BotsAPI } from '@/lib/bots-api';

vi.mock('@/lib/bots-api', () => ({ BotsAPI: { getPersonas: vi.fn(), getPersona: vi.fn() } }));

const ROW: BotPersonaReportRow = {
  key: 'dimo',
  name: 'Dimo',
  level: 'EASY',
  rating: 700,
  avatar_url: 'https://extratime.world/images/bots/dimo.svg',
  enabled: true,
  games: 12,
  games_this_month: 5,
  players: 8,
  people_win_pct: 75,
  record: { wins: 9, draws: 0, losses: 3 },
  rated_share: 25,
  stars: { win: 6, margin: 4, clean: 2 },
  collection: { beaten_by: 6, players: 8, pct: 75 },
  lines_said: 30,
  verdicts: { too_easy: 3, about_right: 1, too_hard: 0, total: 4 },
};

const LIST: BotPersonasReportResponse = { month: '2026-12', margin: 2, built_at: '2026-12-28T10:00:00Z', personas: [ROW] };

const DETAIL: BotPersonaDetail = {
  ...ROW,
  month: '2026-12',
  margin: 2,
  built_at: '2026-12-28T10:00:00Z',
  by_mode: [{ mode: 'HEAD_TO_HEAD', label: 'Head to Head', games: 12, people_win_pct: 75 }],
  lines: [{
    moment: 'GREETING',
    label: 'Game start',
    said: 7,
    lines: [{ line_id: 1, text: 'Go on then.', enabled: true, said: 7 }, { line_id: 2, text: 'Never said.', enabled: false, said: 0 }],
  }],
  verdicts_by_mode: [{ mode: 'HEAD_TO_HEAD', label: 'Head to Head', too_easy: 3, about_right: 1, too_hard: 0, total: 4 }],
};

describe('botsEachBot', () => {
  beforeEach(() => {
    vi.mocked(BotsAPI.getPersonas).mockResolvedValue(LIST);
    vi.mocked(BotsAPI.getPersona).mockResolvedValue(DETAIL);
  });

  it('lists every bot and opens one with its lines', async () => {
    render(<BotsEachBot />);

    const row = (await screen.findByRole('button', { name: /Dimo/ })).closest('tr')!;

    expect(within(row).getByText('6 of 8')).toBeInTheDocument();

    fireEvent.click(within(row).getByRole('button', { name: /Dimo/ }));

    expect(await screen.findByText('“Go on then.”')).toBeInTheDocument();
    expect(screen.getByText('(off)')).toBeInTheDocument();
    expect(BotsAPI.getPersona).toHaveBeenCalledWith('dimo');
  });
});

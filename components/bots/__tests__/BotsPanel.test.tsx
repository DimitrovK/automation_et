import type { BotsPanelResponse } from '@/types/bots';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BotsPanel } from '@/components/bots/BotsPanel';
import { BotsAPI } from '@/lib/bots-api';

vi.mock('@/lib/bots-api', () => ({ BotsAPI: { getPanel: vi.fn(), approve: vi.fn(), getFeedback: vi.fn() } }));

const policy = (version: string, status: 'ACTIVE' | 'PROPOSED') => ({
  version,
  status,
  proposed_by: 'weekly',
  created_at: '2026-12-24T10:00:00Z',
  approved_at: null,
  approved_by: null,
  game_offset: 0,
  based_on: null,
  unrated_levels: {},
  evidence: {},
});

const PANEL: BotsPanelResponse = {
  games: ['CAREER_PATH'],
  can_approve: true,
  game_type: 'CAREER_PATH',
  days: 28,
  generated_at: '2026-12-24T10:00:00Z',
  levels: [],
  ratings: { people: 0, provisional: 0, p10: null, p50: null, p90: null, min: null, max: null },
  actions: { days: 7, total: 0, results: {}, error_share: null, lag_p50_s: null, lag_p95_s: null },
  weeks: [],
  policies: [policy('cp-2', 'ACTIVE'), policy('cp-2-w2027.02', 'PROPOSED')],
};

describe('botsPanel', () => {
  beforeEach(() => {
    vi.mocked(BotsAPI.getPanel).mockResolvedValue(PANEL);
    vi.mocked(BotsAPI.getFeedback).mockReturnValue(new Promise(() => {}));
    vi.mocked(BotsAPI.approve).mockResolvedValue({ active: 'cp-2-w2027.02', retired: 'cp-2' });
  });

  it('offers Approve only on a proposal, confirms, then reloads the panel', async () => {
    const user = userEvent.setup();
    render(<BotsPanel />);

    const approve = await screen.findByRole('button', { name: 'Approve' }); // one: the ACTIVE row has none
    await user.click(approve);

    expect(screen.getByText('Make cp-2-w2027.02 ACTIVE?')).toBeInTheDocument();

    await user.click(screen.getAllByRole('button', { name: 'Approve' }).at(-1)!);

    expect(BotsAPI.approve).toHaveBeenCalledWith('cp-2-w2027.02');

    await waitFor(() => expect(BotsAPI.getPanel).toHaveBeenCalledTimes(2));
  });
});

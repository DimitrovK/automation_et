import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import config from '@/lib/config';
import { sendDiscordMessageAction } from '@/lib/discord-actions';
import { DISCORD_CHANNELS } from '@/lib/discord-channels';

const answer = (status: number, body: unknown = {}) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const CHANNEL = DISCORD_CHANNELS[0]!.id;
const discordCalls = (fetchMock: ReturnType<typeof vi.fn>) => fetchMock.mock.calls.filter(([url]) => String(url).startsWith('https://discord.com/'));

// App#3118: anyone holding a server action's id can call it, so the action checks the caller.
describe('sendDiscordMessageAction', () => {
  beforeEach(() => {
    vi.stubEnv('DISCORD_BOT_TOKEN', 'bot-token');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('refuses without a staff token and never reaches Discord', async () => {
    const fetchMock = vi.fn().mockImplementation((url: string) =>
      Promise.resolve(url === config.getApiUrl('auth/user/') ? answer(200, { is_staff: false, is_superuser: false }) : answer(200, { id: '1' })));
    vi.stubGlobal('fetch', fetchMock);

    expect(await sendDiscordMessageAction(null, CHANNEL, 'hi')).toMatchObject({ success: false, reason: 'unauthorized' });
    expect(await sendDiscordMessageAction('player-token', CHANNEL, 'hi')).toMatchObject({ success: false, reason: 'unauthorized' });
    expect(fetchMock.mock.calls[0]![1].headers.Authorization).toBe('Bearer player-token');
    expect(discordCalls(fetchMock)).toHaveLength(0);
  });

  it('refuses a channel the page does not offer, and sends to one it does', async () => {
    const fetchMock = vi.fn().mockImplementation((url: string) =>
      Promise.resolve(url === config.getApiUrl('auth/user/') ? answer(200, { is_staff: true }) : answer(200, { id: '1', channel_id: CHANNEL })));
    vi.stubGlobal('fetch', fetchMock);

    expect(await sendDiscordMessageAction('staff-token', '999999999999999999', 'hi')).toMatchObject({ success: false, reason: 'channel' });
    expect(discordCalls(fetchMock)).toHaveLength(0);

    expect(await sendDiscordMessageAction('staff-token', CHANNEL, 'hi')).toMatchObject({ success: true });
    expect(discordCalls(fetchMock)[0]![0]).toBe(`https://discord.com/api/v10/channels/${CHANNEL}/messages`);
  });
});

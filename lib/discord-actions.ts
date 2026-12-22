'use server';

import { DiscordApiError } from '@/types/discord';
import { sendDiscordMessage } from './discord';
import { isAllowedDiscordChannel } from './discord-channels';
import { isStaffToken } from './staff-token';

export type DiscordActionResult
  = | { success: true; data: Awaited<ReturnType<typeof sendDiscordMessage>> }
    | { success: false; error: string; reason?: 'unauthorized' | 'channel' };

// Not exported: a 'use server' file may export only async functions (and types).
const DISCORD_SIGN_IN_MESSAGE = 'Sending to Discord needs a staff sign-in. Sign out and sign in again with a staff account.';

/**
 * Posts `message` to a Discord channel as the bot.
 *
 * A server action can be called by anyone who has its id, not only from this app's page, so it
 * checks the caller itself (App#3118): `accessToken` must be a staff or superuser JWT (asked of
 * the backend, never trusted from the client), and the channel must be one the page offers
 * (`lib/discord-channels.ts`).
 */
export async function sendDiscordMessageAction(accessToken: string | null, channelId: string, message: string): Promise<DiscordActionResult> {
  if (!(await isStaffToken(accessToken))) {
    return { success: false, error: DISCORD_SIGN_IN_MESSAGE, reason: 'unauthorized' };
  }
  if (!isAllowedDiscordChannel(channelId)) {
    return { success: false, error: 'That channel is not one this page can post to.', reason: 'channel' };
  }
  try {
    const result = await sendDiscordMessage(channelId, message);
    return { success: true, data: result };
  } catch (error) {
    if (error instanceof DiscordApiError) {
      return { success: false, error: error.message };
    }
    console.error('Unexpected error:', error);
    return { success: false, error: 'An unexpected error occurred' };
  }
}

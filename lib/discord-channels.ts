/**
 * The Discord channels the Discord Control page may post to (App#3118).
 *
 * Shared by the page (its channel picker) and the `sendDiscordMessageAction` server action, which
 * refuses any channel id not listed here, so a caller cannot make the bot post anywhere else.
 * No `'use client'` / `'use server'` here: both sides import it.
 */
export type DiscordChannel = {
  id: string;
  name: string;
  description: string;
};

export const DISCORD_CHANNELS: DiscordChannel[] = [
  {
    id: '1260947625818193993',
    name: 'important-rules',
    description: 'Important server rules and guidelines',
  },
  {
    id: '1357777634565820516',
    name: 'announcements',
    description: 'Server announcements and updates',
  },
  {
    id: '1365720870361763960',
    name: 'status',
    description: 'Server status updates',
  },
  {
    id: '1364890244704632842',
    name: 'quizes-rules',
    description: 'Rules and guidelines for quizzes',
  },
  {
    id: '1364890395028357172',
    name: 'quizes-general',
    description: 'General quiz discussions and activities',
  },
  {
    id: '1364255266081603687',
    name: 'guess-the-luneup-rules',
    description: 'Rules for guess the lineup game',
  },
  {
    id: '1364254085703925780',
    name: 'guess-the-luneup-scoring',
    description: 'Scoring and results for guess the lineup',
  },
  {
    id: '1364255174436327444',
    name: 'guess-the-luneup-general',
    description: 'General discussions for guess the lineup',
  },
  {
    id: '1260853015435280464',
    name: 'community-introductions',
    description: 'Community member introductions',
  },
  {
    id: '1301569872815460373',
    name: 'community-general',
    description: 'General community discussions',
  },
  {
    id: '1364888309351972884',
    name: 'contact-us-bug-reports',
    description: 'Bug reports and technical issues',
  },
  {
    id: '1364888981799567430',
    name: 'contact-us-suggestions',
    description: 'Suggestions and feedback',
  },
  {
    id: '1427214216888324166',
    name: 'rules-and-scoring',
    description: 'Rules and scoring for Career Path',
  },
  { id: '1427214248173633536', name: 'announcements', description: 'Announcements for Career Path',
  },
  { id: '1427215165031452692', name: 'rules-and-scoring', description: 'Rules and scoring for Avatars of Football',
  },
  { id: '1427215261970206921', name: 'announcements', description: 'Announcements for Avatars of Football',
  },
  { id: '1427215180357435482', name: 'rules-and-scoring', description: 'Rules and scoring for Club Connection',
  },
  { id: '1427215280089862234', name: 'announcements', description: 'Announcements for Club Connection',
  },
  { id: '1427215201253589013', name: 'rules-and-scoring', description: 'Rules and scoring for TenaGoal',
  },
  { id: '1427215297303281776', name: 'announcements', description: 'Announcements for TenaGoal',
  },
];

const ALLOWED_CHANNEL_IDS = new Set(DISCORD_CHANNELS.map(channel => channel.id));

export function isAllowedDiscordChannel(channelId: string): boolean {
  return ALLOWED_CHANNEL_IDS.has(channelId);
}

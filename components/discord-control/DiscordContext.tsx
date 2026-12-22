'use client';

import type { ReactNode } from 'react';
import type { DiscordChannel } from '@/lib/discord-channels';
import React, { createContext, use, useState } from 'react';
import { DISCORD_CHANNELS } from '@/lib/discord-channels';

// Context state interface
type DiscordContextState = {
  selectedChannelId: string;
  setSelectedChannelId: (channelId: string) => void;
  selectedChannel: DiscordChannel | undefined;
  channels: DiscordChannel[];
  message: string;
  setMessage: (message: string) => void;
  isSending: boolean;
  setIsSending: (sending: boolean) => void;
  sendResult: { type: 'success' | 'error'; message: string } | null;
  setSendResult: (result: { type: 'success' | 'error'; message: string } | null) => void;
  showPreview: boolean;
  setShowPreview: (show: boolean) => void;
  clearResult: () => void;
};

// Create context
const DiscordContext = createContext<DiscordContextState | undefined>(undefined);

// Context provider component
export function DiscordProvider({ children }: { children: ReactNode }) {
  const [selectedChannelId, setSelectedChannelId] = useState<string>('');
  const [message, setMessage] = useState<string>('');
  const [isSending, setIsSending] = useState(false);
  const [sendResult, setSendResult] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [showPreview, setShowPreview] = useState(false);

  const selectedChannel = DISCORD_CHANNELS.find(ch => ch.id === selectedChannelId);

  const clearResult = () => setSendResult(null);

  const value: DiscordContextState = {
    selectedChannelId,
    setSelectedChannelId,
    selectedChannel,
    channels: DISCORD_CHANNELS,
    message,
    setMessage,
    isSending,
    setIsSending,
    sendResult,
    setSendResult,
    showPreview,
    setShowPreview,
    clearResult,
  };

  return (
    <DiscordContext value={value}>
      {children}
    </DiscordContext>
  );
}

// Custom hook to use Discord context
export function useDiscord() {
  const context = use(DiscordContext);
  if (context === undefined) {
    throw new Error('useDiscord must be used within a DiscordProvider');
  }
  return context;
}

'use client';

import { Bot } from 'lucide-react';
import { BotsPanel } from '@/components/bots/BotsPanel';
import { BotsUsage } from '@/components/bots/BotsUsage';
import { LoadingSpinner } from '@/components/loading-spinner';
import { LoginForm } from '@/components/login-form';
import { Navigation } from '@/components/navigation';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/lib/auth';

/** Staff Bots page (App#3206): levels vs people, action health, weekly calibration, policy approvals and feedback (App#3355); Usage (App#3511). */
export default function BotsPage() {
  const { isLoading, isAuthenticated, user } = useAuth();

  if (isLoading) {
    return <LoadingSpinner message="Authenticating" subtitle="Verifying staff access..." />;
  }
  if (!isAuthenticated || !(user?.is_staff || user?.is_superuser)) {
    return <LoginForm />;
  }

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="mx-auto max-w-7xl space-y-6">
        <Navigation />
        <div className="space-y-2">
          <h1 className="flex items-center gap-3 text-3xl font-bold text-foreground">
            <Bot className="size-7 text-indigo-600" />
            Bots
          </h1>
          <p className="text-muted-foreground">
            How each bot level plays against people, how the bots' moves ran, the calibration proposals waiting for approval, what people said about the bots, and how much people play against them.
          </p>
        </div>
        <Tabs defaultValue="levels" className="space-y-6">
          <TabsList>
            <TabsTrigger value="levels">Levels and policies</TabsTrigger>
            <TabsTrigger value="usage">Usage</TabsTrigger>
          </TabsList>
          <TabsContent value="levels">
            <BotsPanel />
          </TabsContent>
          <TabsContent value="usage">
            <BotsUsage />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

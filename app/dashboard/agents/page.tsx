'use client';

import { AgentInterface } from '@/components/agent-interface';
import { getDictionary } from '@/lib/i18n';
import { useSitePreferences } from '@/hooks/use-site-preferences';
import { PageHeader } from '@/components/ui';

export default function DashboardAgentsPage() {
  const { locale } = useSitePreferences();
  const t = getDictionary(locale);

  return (
    <div className="space-y-4">
      <PageHeader
        title={t.dashboard.navAgents}
        description="Reusable agent operations panel with Foundry deployments, logs and chat."
      />
      <AgentInterface />
    </div>
  );
}

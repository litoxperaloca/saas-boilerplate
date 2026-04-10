'use client';

import { AgentInterface } from '@/components/agent-interface';
import { getDictionary } from '@/lib/i18n';
import { useSitePreferences } from '@/hooks/use-site-preferences';
import { PageHeader } from '@/components/ui';
import { featureFlags } from '@/lib/feature-flags';

export default function DashboardAgentsPage() {
  const { locale } = useSitePreferences();
  const t = getDictionary(locale);

  if (!featureFlags.enableFoundryAgents) {
    return (
      <div className="text-sm text-[var(--text-secondary)]">
        Feature disabled by flag: NEXT_PUBLIC_FEATURE_FOUNDRY_AGENTS
      </div>
    );
  }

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

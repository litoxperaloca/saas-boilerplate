import { NextResponse } from 'next/server';
import { getAgentCatalog } from '@/lib/foundry/agent-catalog';
import { getTokenUsage, listAgentLogs } from '@/lib/foundry/agent-runtime-store';

export async function GET() {
  try {
    const agents = await getAgentCatalog();
    const defaultAgentId = process.env.FOUNDRY_DEFAULT_AGENT_ID || agents[0]?.id || null;
    const enriched = agents.map((agent) => ({
      ...agent,
      tokenUsageStats: getTokenUsage(agent.id),
      logsCount: listAgentLogs(agent.id, 1000).length,
    }));
    return NextResponse.json({
      defaultAgentId,
      agents: enriched,
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        error: error?.message || 'Failed to list Foundry agents',
      },
      { status: 500 },
    );
  }
}

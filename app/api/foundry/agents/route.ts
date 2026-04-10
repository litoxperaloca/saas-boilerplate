import { getAgentCatalog } from '@/lib/foundry/agent-catalog';
import { getTokenUsage, listAgentLogs } from '@/lib/foundry/agent-runtime-store';
import { createRequestContext, jsonWithContext, logError } from '@/lib/observability';
import { applyCors, buildPreflightResponse } from '@/lib/security/cors';

export async function OPTIONS(request: Request) {
  return buildPreflightResponse(request);
}

export async function GET(request: Request) {
  const context = createRequestContext(request, '/api/foundry/agents');
  try {
    const agents = await getAgentCatalog();
    const defaultAgentId = process.env.FOUNDRY_DEFAULT_AGENT_ID || agents[0]?.id || null;
    const enriched = agents.map((agent) => ({
      ...agent,
      tokenUsageStats: getTokenUsage(agent.id),
      logsCount: listAgentLogs(agent.id, 1000).length,
    }));
    return applyCors(
      request,
      jsonWithContext(context, {
        defaultAgentId,
        agents: enriched,
      }),
    );
  } catch (error: any) {
    logError(context, 'Failed to list foundry agents', error);
    return applyCors(
      request,
      jsonWithContext(
        context,
        {
          error: error?.message || 'Failed to list Foundry agents',
        },
        { status: 500 },
      ),
    );
  }
}

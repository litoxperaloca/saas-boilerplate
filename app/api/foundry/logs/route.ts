import { listAgentLogs } from '@/lib/foundry/agent-runtime-store';
import {
  getFoundryLogsProvider,
  queryAppInsightsAgentLogs,
} from '@/lib/foundry/azure-monitor-logs-service';
import { validateFoundryLogsQuery } from '@/lib/api/schemas';
import { createRequestContext, jsonWithContext, logError, logInfo } from '@/lib/observability';
import { applyCors, buildPreflightResponse } from '@/lib/security/cors';

export async function OPTIONS(request: Request) {
  return buildPreflightResponse(request);
}

export async function GET(request: Request) {
  const context = createRequestContext(request, '/api/foundry/logs');
  const { searchParams } = new URL(request.url);
  const validation = validateFoundryLogsQuery(searchParams);
  if (!validation.success) {
    return applyCors(
      request,
      jsonWithContext(
        context,
        { error: 'Invalid request', issues: validation.issues },
        { status: 400 },
      ),
    );
  }
  const { agentId, limit, offset, deployment } = validation.data;

  const safeLimit = Number.isFinite(limit) ? limit : 100;
  const provider = getFoundryLogsProvider();

  try {
    const runtimeLogs = listAgentLogs(agentId, safeLimit);
    const appInsightsLogs = await queryAppInsightsAgentLogs({
      agentId,
      deployment,
      limit: safeLimit,
      offset,
    });

    const combined =
      provider === 'appinsights'
        ? appInsightsLogs
        : provider === 'hybrid'
          ? [...appInsightsLogs, ...runtimeLogs]
          : runtimeLogs;

    const logs = combined
      .sort((a, b) => {
        const aTime = new Date(a.timestamp).getTime();
        const bTime = new Date(b.timestamp).getTime();
        return bTime - aTime;
      })
      .slice(0, safeLimit);

    logInfo(context, 'Agent logs queried', {
      provider,
      agentId,
      count: logs.length,
    });

    return applyCors(
      request,
      jsonWithContext(context, {
        agentId,
        provider,
        logs,
        count: logs.length,
        runtimeCount: runtimeLogs.length,
        appInsightsCount: appInsightsLogs.length,
      }),
    );
  } catch (error: any) {
    logError(context, 'Failed to query agent logs', error, { agentId });
    return applyCors(
      request,
      jsonWithContext(
        context,
        {
          error: error?.message || 'Failed to query agent logs',
        },
        { status: 500 },
      ),
    );
  }
}

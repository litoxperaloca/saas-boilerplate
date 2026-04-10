import { NextResponse } from 'next/server';
import { listAgentLogs } from '@/lib/foundry/agent-runtime-store';
import {
  getFoundryLogsProvider,
  queryAppInsightsAgentLogs,
} from '@/lib/foundry/azure-monitor-logs-service';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const agentId = searchParams.get('agentId');
  const limit = Number(searchParams.get('limit') || '100');
  const offset = searchParams.get('offset') || undefined;
  const deployment = searchParams.get('deployment') || undefined;

  if (!agentId) {
    return NextResponse.json({ error: 'agentId is required' }, { status: 400 });
  }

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

    return NextResponse.json({
      agentId,
      provider,
      logs,
      count: logs.length,
      runtimeCount: runtimeLogs.length,
      appInsightsCount: appInsightsLogs.length,
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        error: error?.message || 'Failed to query agent logs',
      },
      { status: 500 },
    );
  }
}

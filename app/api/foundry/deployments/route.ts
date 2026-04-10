import { azureOpenAiFoundryService } from '@/lib/foundry/azure-openai-foundry-service';
import { createRequestContext, jsonWithContext, logError } from '@/lib/observability';
import { applyCors, buildPreflightResponse } from '@/lib/security/cors';

export async function OPTIONS(request: Request) {
  return buildPreflightResponse(request);
}

export async function GET(request: Request) {
  const context = createRequestContext(request, '/api/foundry/deployments');
  try {
    const { searchParams } = new URL(request.url);
    const forceRefresh = searchParams.get('refresh') === 'true';
    const deployments = await azureOpenAiFoundryService.listDeployments({
      forceRefresh,
    });
    return applyCors(
      request,
      jsonWithContext(context, {
        deployments,
        count: deployments.length,
      }),
    );
  } catch (error: any) {
    logError(context, 'Failed to list foundry deployments', error);
    return applyCors(
      request,
      jsonWithContext(
        context,
        {
          error: error?.message || 'Failed to list Foundry deployments',
        },
        { status: 500 },
      ),
    );
  }
}

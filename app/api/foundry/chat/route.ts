import { getSession } from '@/lib/auth';
import { getAgentCatalog } from '@/lib/foundry/agent-catalog';
import { azureOpenAiFoundryService } from '@/lib/foundry/azure-openai-foundry-service';
import { appendAgentLog, appendTokenUsage } from '@/lib/foundry/agent-runtime-store';
import { validateFoundryChatBody } from '@/lib/api/schemas';
import { createRequestContext, jsonWithContext, logError, logInfo } from '@/lib/observability';
import { checkRateLimit, getClientIdentifier } from '@/lib/security/rate-limit';
import { isSameOriginRequest, sameOriginErrorResponse } from '@/lib/security/request-guards';
import { applyCors, buildPreflightResponse } from '@/lib/security/cors';

export async function OPTIONS(request: Request) {
  return buildPreflightResponse(request);
}

export async function POST(request: Request) {
  let body: any = {};
  const context = createRequestContext(request, '/api/foundry/chat');
  try {
    if (!isSameOriginRequest(request)) {
      return applyCors(request, sameOriginErrorResponse());
    }

    const clientId = getClientIdentifier(request);
    const rate = checkRateLimit(`foundry:chat:${clientId}`, {
      max: 90,
      windowMs: 60_000,
    });
    if (!rate.ok) {
      return applyCors(
        request,
        jsonWithContext(
          context,
          { error: 'Rate limit exceeded', resetAt: rate.resetAt },
          { status: 429 },
        ),
      );
    }

    const session = await getSession();
    if (!session) {
      return applyCors(
        request,
        jsonWithContext(context, { error: 'Unauthorized' }, { status: 401 }),
      );
    }

    body = await request.json();
    const validation = validateFoundryChatBody(body);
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

    const { agentId, deployment: directDeployment, messages, temperature, maxTokens, topP } =
      validation.data;

    let deployment = directDeployment || '';
    if (!deployment) {
      const agents = await getAgentCatalog();
      const selectedAgent = agents.find((agent) => agent.id === agentId);
      if (!selectedAgent) {
        return applyCors(
          request,
          jsonWithContext(
            context,
            { error: 'agentId not found and deployment not provided' },
            { status: 400 },
          ),
        );
      }
      deployment = selectedAgent.deployment;
    }

    const result = await azureOpenAiFoundryService.generateText({
      deployment,
      messages,
      temperature,
      maxTokens,
      topP,
    });

    const usage = result.usage
      ? {
          promptTokens: Number(result.usage.prompt_tokens || 0),
          completionTokens: Number(result.usage.completion_tokens || 0),
          totalTokens: Number(result.usage.total_tokens || 0),
        }
      : null;

    if (agentId) {
      appendTokenUsage(agentId, usage || undefined);
      appendAgentLog({
        agentId,
        level: 'info',
        message: `Chat completion generated with deployment "${deployment}"`,
        details: usage
          ? `total_tokens=${usage.totalTokens}, prompt_tokens=${usage.promptTokens}, completion_tokens=${usage.completionTokens}`
          : undefined,
      });
    }

    logInfo(context, 'Foundry chat response generated', {
      agentId: agentId || null,
      deployment,
      totalTokens: usage?.totalTokens ?? null,
    });

    return applyCors(
      request,
      jsonWithContext(context, {
        deployment,
        message: result.content,
        usage,
        raw: result.raw,
      }),
    );
  } catch (error: any) {
    const agentId = body.agentId ? String(body.agentId) : '';
    if (agentId) {
      appendAgentLog({
        agentId,
        level: 'error',
        message: 'Chat completion failed',
        details: error?.message || 'Unknown error',
      });
    }
    logError(context, 'Foundry chat failed', error, { agentId: agentId || null });
    return applyCors(
      request,
      jsonWithContext(
        context,
        {
          error: error?.message || 'Foundry chat failed',
        },
        { status: 500 },
      ),
    );
  }
}

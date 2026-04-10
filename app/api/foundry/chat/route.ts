import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getAgentCatalog } from '@/lib/foundry/agent-catalog';
import { azureOpenAiFoundryService } from '@/lib/foundry/azure-openai-foundry-service';
import { appendAgentLog, appendTokenUsage } from '@/lib/foundry/agent-runtime-store';

interface ChatMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string;
}

export async function POST(request: Request) {
  let body: any = {};
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    body = await request.json();
    const agentId = body.agentId ? String(body.agentId) : '';
    const directDeployment = body.deployment ? String(body.deployment) : '';
    const messages = (Array.isArray(body.messages) ? body.messages : []) as ChatMessage[];
    const temperature = body.temperature != null ? Number(body.temperature) : undefined;
    const maxTokens = body.maxTokens != null ? Number(body.maxTokens) : undefined;
    const topP = body.topP != null ? Number(body.topP) : undefined;

    if (!messages.length) {
      return NextResponse.json({ error: 'messages is required' }, { status: 400 });
    }

    let deployment = directDeployment;
    if (!deployment) {
      const agents = await getAgentCatalog();
      const selectedAgent = agents.find((agent) => agent.id === agentId);
      if (!selectedAgent) {
        return NextResponse.json(
          { error: 'agentId not found and deployment not provided' },
          { status: 400 },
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

    return NextResponse.json({
      deployment,
      message: result.content,
      usage,
      raw: result.raw,
    });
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
    return NextResponse.json(
      {
        error: error?.message || 'Foundry chat failed',
      },
      { status: 500 },
    );
  }
}

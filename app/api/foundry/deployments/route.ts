import { NextResponse } from 'next/server';
import { azureOpenAiFoundryService } from '@/lib/foundry/azure-openai-foundry-service';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const forceRefresh = searchParams.get('refresh') === 'true';
    const deployments = await azureOpenAiFoundryService.listDeployments({
      forceRefresh,
    });
    return NextResponse.json({
      deployments,
      count: deployments.length,
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        error: error?.message || 'Failed to list Foundry deployments',
      },
      { status: 500 },
    );
  }
}

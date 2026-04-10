import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { createRequestContext, jsonWithContext, logError } from '@/lib/observability';
import { applyCors, buildPreflightResponse } from '@/lib/security/cors';

export async function OPTIONS(request: Request) {
  return buildPreflightResponse(request);
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const context = createRequestContext(request, '/api/posts/:id');
  try {
    const session = await getSession();
    if (!session) {
      return applyCors(
        request,
        jsonWithContext(context, { error: 'Unauthorized' }, { status: 401 }),
      );
    }

    const { id } = await params;

    const post = await prisma.post.findUnique({
      where: { id },
      include: { author: { select: { name: true, email: true } } },
    });

    if (!post || post.tenantId !== session.tenantId) {
      return applyCors(
        request,
        jsonWithContext(context, { error: 'Post not found' }, { status: 404 }),
      );
    }

    return applyCors(request, jsonWithContext(context, { post }));
  } catch (error) {
    logError(context, 'Failed to get post by id', error);
    return applyCors(
      request,
      jsonWithContext(context, { error: 'Internal server error' }, { status: 500 }),
    );
  }
}

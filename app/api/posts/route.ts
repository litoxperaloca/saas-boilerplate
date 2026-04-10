import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { validateCreatePostBody } from '@/lib/api/schemas';
import { createRequestContext, jsonWithContext, logError, logInfo } from '@/lib/observability';
import { checkRateLimit, getClientIdentifier } from '@/lib/security/rate-limit';
import { isSameOriginRequest, sameOriginErrorResponse } from '@/lib/security/request-guards';
import { applyCors, buildPreflightResponse } from '@/lib/security/cors';

export async function OPTIONS(request: Request) {
  return buildPreflightResponse(request);
}

export async function GET(request: Request) {
  const context = createRequestContext(request, '/api/posts');
  try {
    const session = await getSession();
    if (!session) {
      return applyCors(
        request,
        jsonWithContext(context, { error: 'Unauthorized' }, { status: 401 }),
      );
    }

    const posts = await prisma.post.findMany({
      where: { tenantId: session.tenantId },
      include: { author: { select: { name: true, email: true } } },
      orderBy: { createdAt: 'desc' },
    });

    logInfo(context, 'Posts listed', {
      tenantId: session.tenantId,
      count: posts.length,
    });

    return applyCors(request, jsonWithContext(context, { posts }));
  } catch (error) {
    logError(context, 'Failed to list posts', error);
    return applyCors(
      request,
      jsonWithContext(context, { error: 'Internal server error' }, { status: 500 }),
    );
  }
}

export async function POST(request: Request) {
  const context = createRequestContext(request, '/api/posts');
  try {
    if (!isSameOriginRequest(request)) {
      return applyCors(request, sameOriginErrorResponse());
    }

    const clientId = getClientIdentifier(request);
    const rate = checkRateLimit(`posts:create:${clientId}`, {
      max: 40,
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

    const body = await request.json();
    const validation = validateCreatePostBody(body);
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
    const { title, content } = validation.data;

    const post = await prisma.post.create({
      data: {
        title,
        content,
        authorId: session.id,
        tenantId: session.tenantId,
      },
    });

    logInfo(context, 'Post created', {
      postId: post.id,
      tenantId: post.tenantId,
      authorId: post.authorId,
    });

    return applyCors(request, jsonWithContext(context, { post }));
  } catch (error) {
    logError(context, 'Failed to create post', error);
    return applyCors(
      request,
      jsonWithContext(context, { error: 'Internal server error' }, { status: 500 }),
    );
  }
}

import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { createRequestContext, jsonWithContext, logError } from '@/lib/observability';
import { applyCors, buildPreflightResponse } from '@/lib/security/cors';

export async function OPTIONS(request: Request) {
  return buildPreflightResponse(request);
}

export async function GET(request: Request) {
  const context = createRequestContext(request, '/api/auth/me');
  try {
    const session = await getSession();
    if (!session) {
      return applyCors(request, jsonWithContext(context, { user: null }, { status: 401 }));
    }

    const user = await prisma.user.findUnique({
      where: { id: session.id },
      select: { id: true, email: true, name: true, role: true, tenantId: true },
    });

    return applyCors(request, jsonWithContext(context, { user }));
  } catch (error) {
    logError(context, 'Failed to resolve current user', error);
    return applyCors(request, jsonWithContext(context, { user: null }, { status: 500 }));
  }
}

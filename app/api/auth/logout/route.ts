import { cookies } from 'next/headers';
import { createRequestContext, jsonWithContext } from '@/lib/observability';
import { applyCors, buildPreflightResponse } from '@/lib/security/cors';
import { isSameOriginRequest, sameOriginErrorResponse } from '@/lib/security/request-guards';

export async function OPTIONS(request: Request) {
  return buildPreflightResponse(request);
}

export async function POST(request: Request) {
  const context = createRequestContext(request, '/api/auth/logout');
  if (!isSameOriginRequest(request)) {
    return applyCors(request, sameOriginErrorResponse());
  }
  const cookieStore = await cookies();
  cookieStore.delete('session');
  return applyCors(request, jsonWithContext(context, { success: true }));
}

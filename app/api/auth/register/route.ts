import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { encrypt } from '@/lib/auth';
import { cookies } from 'next/headers';
import { validateRegisterBody } from '@/lib/api/schemas';
import { createRequestContext, jsonWithContext, logError, logInfo } from '@/lib/observability';
import { checkRateLimit, getClientIdentifier } from '@/lib/security/rate-limit';
import { isSameOriginRequest, sameOriginErrorResponse } from '@/lib/security/request-guards';
import { applyCors, buildPreflightResponse } from '@/lib/security/cors';

export async function OPTIONS(request: Request) {
  return buildPreflightResponse(request);
}

export async function POST(request: Request) {
  const context = createRequestContext(request, '/api/auth/register');
  try {
    if (!isSameOriginRequest(request)) {
      return applyCors(request, sameOriginErrorResponse());
    }

    const clientId = getClientIdentifier(request);
    const rate = checkRateLimit(`auth:register:${clientId}`, {
      max: 12,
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

    const body = await request.json();
    const validation = validateRegisterBody(body);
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
    const { email, password, name, tenantName } = validation.data;

    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return applyCors(
        request,
        jsonWithContext(context, { error: 'User already exists' }, { status: 400 }),
      );
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    // Create Tenant and Admin User
    const tenant = await prisma.tenant.create({
      data: {
        name: tenantName,
        users: {
          create: {
            email,
            password: hashedPassword,
            name,
            role: 'ADMIN',
          },
        },
      },
      include: {
        users: true,
      },
    });

    const user = tenant.users[0];

    const sessionData = {
      id: user.id,
      email: user.email,
      role: user.role,
      tenantId: user.tenantId,
    };

    const session = await encrypt(sessionData);
    const cookieStore = await cookies();
    cookieStore.set('session', session, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24, // 1 day
      path: '/',
    });

    logInfo(context, 'User registration successful', {
      userId: user.id,
      tenantId: user.tenantId,
    });

    return applyCors(
      request,
      jsonWithContext(context, {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          tenantId: user.tenantId,
        },
      }),
    );
  } catch (error: any) {
    logError(context, 'Registration error', error);
    return applyCors(
      request,
      jsonWithContext(context, { error: 'Internal server error' }, { status: 500 }),
    );
  }
}

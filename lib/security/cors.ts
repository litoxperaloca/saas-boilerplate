import { NextResponse } from 'next/server';

const getAllowedOrigins = () =>
  (process.env.CORS_ALLOW_ORIGINS || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

const shouldAllowOrigin = (origin: string) => {
  const allowed = getAllowedOrigins();
  if (allowed.length === 0) return false;
  return allowed.includes(origin);
};

export const applyCors = (request: Request, response: NextResponse) => {
  const origin = request.headers.get('origin')?.trim();
  if (!origin) return response;
  if (!shouldAllowOrigin(origin)) return response;

  response.headers.set('access-control-allow-origin', origin);
  response.headers.set('access-control-allow-credentials', 'true');
  response.headers.set('access-control-allow-methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
  response.headers.set('access-control-allow-headers', 'Content-Type, Authorization, X-Request-Id');
  response.headers.set('vary', 'Origin');
  return response;
};

export const buildPreflightResponse = (request: Request) => {
  const response = new NextResponse(null, { status: 204 });
  return applyCors(request, response);
};

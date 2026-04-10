import { NextResponse } from 'next/server';

export interface RequestContext {
  requestId: string;
  route: string;
  method: string;
  startedAtMs: number;
}

const nowMs = () => Date.now();

const randomId = () => {
  try {
    return crypto.randomUUID();
  } catch {
    return `req_${Math.random().toString(36).slice(2, 10)}`;
  }
};

export const createRequestContext = (request: Request, route: string): RequestContext => {
  const incoming = request.headers.get('x-request-id')?.trim();
  return {
    requestId: incoming || randomId(),
    route,
    method: request.method.toUpperCase(),
    startedAtMs: nowMs(),
  };
};

const baseLog = (
  level: 'info' | 'error' | 'warn',
  context: RequestContext,
  message: string,
  metadata?: Record<string, unknown>,
) => {
  const payload = {
    level,
    message,
    requestId: context.requestId,
    route: context.route,
    method: context.method,
    timestamp: new Date().toISOString(),
    ...(metadata || {}),
  };
  const serialized = JSON.stringify(payload);
  if (level === 'error') {
    console.error(serialized);
    return;
  }
  if (level === 'warn') {
    console.warn(serialized);
    return;
  }
  console.log(serialized);
};

export const logInfo = (
  context: RequestContext,
  message: string,
  metadata?: Record<string, unknown>,
) => {
  baseLog('info', context, message, metadata);
};

export const logWarn = (
  context: RequestContext,
  message: string,
  metadata?: Record<string, unknown>,
) => {
  baseLog('warn', context, message, metadata);
};

export const logError = (
  context: RequestContext,
  message: string,
  error?: unknown,
  metadata?: Record<string, unknown>,
) => {
  const errorMeta =
    error instanceof Error
      ? {
          errorName: error.name,
          errorMessage: error.message,
          errorStack: error.stack,
        }
      : error
        ? { errorMessage: String(error) }
        : {};

  baseLog('error', context, message, {
    ...errorMeta,
    ...(metadata || {}),
  });
};

export const jsonWithContext = (
  context: RequestContext,
  body: unknown,
  init?: ResponseInit,
) => {
  const response = NextResponse.json(body, init);
  response.headers.set('x-request-id', context.requestId);
  response.headers.set('x-response-time-ms', String(Math.max(0, nowMs() - context.startedAtMs)));
  return response;
};

import { NextResponse } from 'next/server';

const normalizeHost = (value: string) => value.trim().toLowerCase();

const extractHost = (request: Request) =>
  normalizeHost(
    request.headers.get('x-forwarded-host') || request.headers.get('host') || '',
  );

const extractOriginHost = (request: Request) => {
  const origin = request.headers.get('origin')?.trim();
  if (!origin) return '';
  try {
    return normalizeHost(new URL(origin).host);
  } catch {
    return '';
  }
};

export const isSameOriginRequest = (request: Request) => {
  const originHost = extractOriginHost(request);
  if (!originHost) return true;
  const host = extractHost(request);
  return Boolean(host) && host === originHost;
};

export const sameOriginErrorResponse = () =>
  NextResponse.json(
    {
      error: 'Invalid origin',
    },
    { status: 403 },
  );

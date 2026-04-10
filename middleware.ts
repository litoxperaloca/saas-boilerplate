import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const protectedRoutes = ['/dashboard'];
const publicRoutes = ['/login', '/register', '/'];

const getRequestId = (request: NextRequest) =>
  request.headers.get('x-request-id') || crypto.randomUUID();

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const isProtectedRoute = protectedRoutes.some((route) => path.startsWith(route));
  const isPublicRoute = publicRoutes.includes(path);
  const hasSession = Boolean(request.cookies.get('session')?.value);
  const requestId = getRequestId(request);

  const next = () => {
    const response = NextResponse.next();
    response.headers.set('x-request-id', requestId);
    return response;
  };

  if (isProtectedRoute && !hasSession) {
    const response = NextResponse.redirect(new URL('/login', request.nextUrl));
    response.headers.set('x-request-id', requestId);
    return response;
  }

  if (
    isPublicRoute &&
    hasSession &&
    !request.nextUrl.pathname.startsWith('/dashboard')
  ) {
    const response = NextResponse.redirect(new URL('/dashboard', request.nextUrl));
    response.headers.set('x-request-id', requestId);
    return response;
  }

  return next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|.*\\.png$).*)'],
};

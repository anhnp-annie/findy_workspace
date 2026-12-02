import { NextResponse } from 'next/server';

import {
  ACCESS_TOKEN_COOKIE,
  AFTER_LOGIN_PATH,
  isProtectedPath,
  LOGIN_PATH,
  REFRESH_TOKEN_COOKIE,
} from '@/features/auth/config';
// Direct file imports: the auth/server barrel also pulls in Server Component code.
import {
  composeAuthCookies,
  composeClearedAuthCookies,
} from '@/features/auth/server/session-cookies';
import { refreshTokens } from '@/features/auth/server/token-refresh';

import type { NextRequest } from 'next/server';

import type { IAuthCookie } from '@/features/auth/server/session-cookies';

const redirectTo = (request: NextRequest, pathname: string, next?: string): NextResponse => {
  const url = request.nextUrl.clone();
  url.pathname = pathname;
  url.search = next === undefined ? '' : new URLSearchParams({ next }).toString();
  return NextResponse.redirect(url);
};

/**
 * Optimistic session check: cookie presence only (no signature check here — the backend
 * verifies the Bearer token on every API call, and getSessionUser() asks GET /auth/me).
 * The access cookie's Max-Age equals the token lifetime, so a missing access cookie with a
 * refresh cookie means "expired": refresh on the server, copy the new cookies into this request
 * (so Server Components see them) and send them to the browser. A rejected refresh token is cleared.
 */
const resolveSession = async (
  request: NextRequest,
): Promise<{ isAuthenticated: boolean; authCookies: IAuthCookie[] }> => {
  if (request.cookies.has(ACCESS_TOKEN_COOKIE)) return { isAuthenticated: true, authCookies: [] };
  const refreshToken = request.cookies.get(REFRESH_TOKEN_COOKIE)?.value;
  if (!refreshToken) return { isAuthenticated: false, authCookies: [] };

  const tokens = await refreshTokens(refreshToken);
  if (!tokens) return { isAuthenticated: false, authCookies: composeClearedAuthCookies() };

  const authCookies = composeAuthCookies(tokens);
  authCookies.forEach(({ name, value }) => request.cookies.set(name, value));
  return { isAuthenticated: true, authCookies };
};

/**
 * Optimistic auth from cookies (see resolveSession). The authoritative checks are
 * getSessionUser() (GET /auth/me) in Server Components, and the backend itself.
 * Locale is not part of the URL: it is resolved from a cookie / Accept-Language (i18n/server).
 */
export const proxy = async (request: NextRequest): Promise<NextResponse> => {
  const { pathname, search } = request.nextUrl;
  const { isAuthenticated, authCookies } = await resolveSession(request);

  let response: NextResponse;
  if (!isAuthenticated && isProtectedPath(pathname)) {
    response = redirectTo(request, LOGIN_PATH, `${pathname}${search}`);
  } else if (isAuthenticated && pathname === LOGIN_PATH) {
    response = redirectTo(request, AFTER_LOGIN_PATH);
  } else {
    response = NextResponse.next({ request: { headers: request.headers } });
  }
  authCookies.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
  return response;
};

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)'],
};

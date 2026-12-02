import { NextResponse } from 'next/server';

import { REFRESH_TOKEN_COOKIE } from '@/features/auth/config';
import {
  composeAuthCookies,
  composeClearedAuthCookies,
  isJsonRequest,
  refreshTokens,
} from '@/features/auth/server';

import type { NextRequest } from 'next/server';

import type { IAuthCookie } from '@/features/auth/server';

const UNAUTHORIZED = 401;
const UNSUPPORTED_MEDIA_TYPE = 415;

/** Rotates the session: the backend's refresh token is single-use, so both cookies are replaced. */
export const POST = async (request: NextRequest): Promise<Response> => {
  if (!isJsonRequest(request)) return new Response(null, { status: UNSUPPORTED_MEDIA_TYPE });

  const refreshToken = request.cookies.get(REFRESH_TOKEN_COOKIE)?.value;
  const tokens = refreshToken ? await refreshTokens(refreshToken) : null;

  const response = new NextResponse(null, { status: tokens ? 204 : UNAUTHORIZED });
  const cookies: IAuthCookie[] = tokens ? composeAuthCookies(tokens) : composeClearedAuthCookies();
  cookies.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
  return response;
};

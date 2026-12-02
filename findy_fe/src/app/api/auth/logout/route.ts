import { NextResponse } from 'next/server';

import { ACCESS_TOKEN_COOKIE, AUTH_ENDPOINTS } from '@/features/auth/config';
import { composeClearedAuthCookies, isJsonRequest, requestBackend } from '@/features/auth/server';

import type { NextRequest } from 'next/server';

const UNSUPPORTED_MEDIA_TYPE = 415;

/** Revokes the refresh token at the backend (best effort), then always clears the cookies. */
export const POST = async (request: NextRequest): Promise<Response> => {
  if (!isJsonRequest(request)) return new Response(null, { status: UNSUPPORTED_MEDIA_TYPE });

  const accessToken = request.cookies.get(ACCESS_TOKEN_COOKIE)?.value;
  if (accessToken) await requestBackend(AUTH_ENDPOINTS.logout, { method: 'POST', accessToken });

  const response = new NextResponse(null, { status: 204 });
  composeClearedAuthCookies().forEach(({ name, value, options }) =>
    response.cookies.set(name, value, options),
  );
  return response;
};

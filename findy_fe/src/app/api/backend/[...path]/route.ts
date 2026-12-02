import { ACCESS_TOKEN_COOKIE, AUTH_ENDPOINTS } from '@/features/auth/config';
import { isJsonRequest, relayResponse, requestBackend } from '@/features/auth/server';

import type { NextRequest } from 'next/server';

const NOT_FOUND = 404;
const UNSUPPORTED_MEDIA_TYPE = 415;

/**
 * Session endpoints have dedicated handlers (they set cookies); everything else under /auth is
 * not reachable from the browser. `GET /auth/me` is the only read-only exception.
 */
const isForwardable = (path: string): boolean =>
  !path.startsWith('/auth/') || path === AUTH_ENDPOINTS.me;

interface IRouteContext {
  params: Promise<{ path: string[] }>;
}

/**
 * Same-origin pass-through to the backend: adds `Authorization: Bearer` from the httpOnly
 * access cookie. A 401 is returned as-is; the browser client refreshes once and retries.
 */
const forward = async (request: NextRequest, { params }: IRouteContext): Promise<Response> => {
  const { path: segments } = await params;
  const path = `/${segments.map(encodeURIComponent).join('/')}`;
  if (!isForwardable(path)) return new Response(null, { status: NOT_FOUND });

  const isMutation = !['GET', 'HEAD'].includes(request.method);
  if (isMutation && !isJsonRequest(request)) {
    return new Response(null, { status: UNSUPPORTED_MEDIA_TYPE });
  }

  const upstream = await requestBackend(`${path}${request.nextUrl.search}`, {
    method: request.method,
    body: isMutation ? await request.text() : undefined,
    accessToken: request.cookies.get(ACCESS_TOKEN_COOKIE)?.value,
  });
  return relayResponse(upstream);
};

export const GET = forward;
export const POST = forward;
export const PUT = forward;
export const PATCH = forward;
export const DELETE = forward;

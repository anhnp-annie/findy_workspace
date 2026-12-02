import { NextResponse } from 'next/server';

import { AUTH_ENDPOINTS } from '@/features/auth/config';
import { backendLoginSchema, loginSchema } from '@/features/auth/schemas';
import {
  composeAuthCookies,
  isJsonRequest,
  relayResponse,
  requestBackend,
} from '@/features/auth/server';
import { readResponse } from '@/lib/http';

import type { NextRequest } from 'next/server';

const BAD_REQUEST = 400;
const UNSUPPORTED_MEDIA_TYPE = 415;
const BAD_GATEWAY = 502;

/** Logs in at the backend, keeps its tokens in httpOnly cookies and returns only the user. */
export const POST = async (request: NextRequest): Promise<Response> => {
  if (!isJsonRequest(request)) return new Response(null, { status: UNSUPPORTED_MEDIA_TYPE });

  const input = loginSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) return Response.json({ message: 'Invalid input' }, { status: BAD_REQUEST });

  const upstream = await requestBackend(AUTH_ENDPOINTS.login, {
    method: 'POST',
    body: JSON.stringify(input.data),
  });
  if (!upstream.ok) return relayResponse(upstream);

  const session = backendLoginSchema.safeParse(await readResponse<unknown>(upstream));
  if (!session.success) return Response.json({ message: 'Bad gateway' }, { status: BAD_GATEWAY });

  const { user, ...tokens } = session.data;
  const response = NextResponse.json({ user });
  composeAuthCookies(tokens).forEach(({ name, value, options }) =>
    response.cookies.set(name, value, options),
  );
  return response;
};

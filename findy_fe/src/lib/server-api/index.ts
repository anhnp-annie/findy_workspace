import { cookies } from 'next/headers';
import 'server-only';

import { env } from '@/env';
import { ACCESS_TOKEN_COOKIE } from '@/features/auth/config';

import { readResponse, withJsonHeaders } from '../http';

/**
 * Next server → backend client. Sends the visitor's access token as `Authorization: Bearer`
 * so the backend authorizes the call. Reads request cookies: use inside <Suspense> / request scope.
 * Token refresh is done earlier by proxy.ts, so no retry here.
 */
export const serverApiClient = async <TResponse>(
  path: string,
  init?: RequestInit,
): Promise<TResponse> => {
  const headers = withJsonHeaders(init);
  const accessToken = (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value;
  if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`);
  return readResponse<TResponse>(await fetch(`${env.API_URL}${path}`, { ...init, headers }));
};

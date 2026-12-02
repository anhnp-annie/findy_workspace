import 'server-only';

import { env } from '@/env';
import { readResponse, withJsonHeaders } from '@/lib/http';

import { AUTH_ENDPOINTS } from '../config';
import { tokenPairSchema } from '../schemas';

import type { ITokenPair } from '../types';

/**
 * Server-side refresh (proxy.ts and the refresh Route Handler). The backend rotates the
 * refresh token, so the returned pair must replace both cookies. `null` = rejected or unreachable.
 */
export const refreshTokens = async (refreshToken: string): Promise<ITokenPair | null> => {
  try {
    const response = await fetch(`${env.API_URL}${AUTH_ENDPOINTS.refresh}`, {
      method: 'POST',
      headers: withJsonHeaders(),
      body: JSON.stringify({ refreshToken }),
    });
    const parsed = tokenPairSchema.safeParse(await readResponse<unknown>(response));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
};

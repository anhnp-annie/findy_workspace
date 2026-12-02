import { bffClient } from '@/lib';

import { BFF_AUTH_ENDPOINTS } from './config';

import type { TLoginInput } from './schemas';
import type { ILoginResponse } from './types';

/** Browser → this app's Route Handler, which logs in at the backend and sets httpOnly cookies. */
export const login = async (input: TLoginInput): Promise<ILoginResponse> =>
  bffClient(BFF_AUTH_ENDPOINTS.login, { method: 'POST', body: JSON.stringify(input) });

export const logout = async (): Promise<void> =>
  bffClient(BFF_AUTH_ENDPOINTS.logout, { method: 'POST', body: '{}' });

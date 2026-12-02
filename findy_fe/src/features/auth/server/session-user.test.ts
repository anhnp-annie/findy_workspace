/**
 * @jest-environment node
 */
import { http, HttpResponse } from 'msw';

import { server } from '@/test-utils/msw';

import { getSessionUser } from './session-user';

const mockAccessToken = jest.fn<string | undefined, []>();
jest.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => {
      const value = name === 'access_token' ? mockAccessToken() : undefined;
      return value ? { name, value } : undefined;
    },
  }),
}));
jest.mock('@/i18n/server', () => ({ getLocale: async () => 'en' }));
jest.mock('@/lib/logger', () => ({ logger: { error: jest.fn() } }));

const user = { id: 'demo-user', name: 'Demo User', email: 'demo@example.com', role: 'USER' };

describe('getSessionUser', () => {
  it('asks the backend /auth/me with the access token as a Bearer header', async () => {
    mockAccessToken.mockReturnValue('a-1');
    server.use(
      http.get(`${process.env.API_URL}/auth/me`, ({ request }) =>
        request.headers.get('authorization') === 'Bearer a-1'
          ? HttpResponse.json({ success: true, data: user })
          : HttpResponse.json({}, { status: 401 }),
      ),
    );
    await expect(getSessionUser()).resolves.toEqual(user);
  });

  it('returns null when the backend says 401', async () => {
    mockAccessToken.mockReturnValue(undefined);
    server.use(
      http.get(`${process.env.API_URL}/auth/me`, () => HttpResponse.json({}, { status: 401 })),
    );
    await expect(getSessionUser()).resolves.toBeNull();
  });

  it('fails closed (no user) when the backend is unreachable', async () => {
    mockAccessToken.mockReturnValue('a-1');
    server.use(http.get(`${process.env.API_URL}/auth/me`, () => HttpResponse.error()));
    await expect(getSessionUser()).resolves.toBeNull();
  });
});

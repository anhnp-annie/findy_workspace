/**
 * @jest-environment node
 */
import { http, HttpResponse } from 'msw';
import { NextRequest } from 'next/server';

import { server } from '@/test-utils/msw';

import { POST } from './route';

jest.mock('@/lib/logger', () => ({ logger: { error: jest.fn() } }));

const LOGIN_URL = `${process.env.API_URL}/auth/login`;
const user = { id: 'u-1', name: 'Demo', email: 'demo@example.com', role: 'USER' };

const makeRequest = (body: unknown, contentType = 'application/json'): NextRequest =>
  new NextRequest('http://localhost:3000/api/auth/login', {
    method: 'POST',
    headers: { 'content-type': contentType },
    body: JSON.stringify(body),
  });

describe('POST /api/auth/login', () => {
  it('stores the tokens in httpOnly cookies and returns only the user', async () => {
    server.use(
      http.post(LOGIN_URL, () =>
        HttpResponse.json({
          success: true,
          data: { user: { ...user, createdAt: 'x' }, accessToken: 'a-1', refreshToken: 'r-1' },
        }),
      ),
    );
    const response = await POST(makeRequest({ email: user.email, password: 'password123' }));
    const setCookies = response.headers.getSetCookie();
    expect({ status: response.status, body: await response.json() }).toEqual({
      status: 200,
      body: { user },
    });
    expect(setCookies).toEqual([
      expect.stringMatching(/^access_token=a-1;.*HttpOnly/i),
      expect.stringMatching(/^refresh_token=r-1;.*HttpOnly/i),
    ]);
  });

  it('relays a backend rejection without cookies', async () => {
    server.use(http.post(LOGIN_URL, () => HttpResponse.json({}, { status: 401 })));
    const response = await POST(makeRequest({ email: user.email, password: 'password123' }));
    expect({ status: response.status, setCookies: response.headers.getSetCookie() }).toEqual({
      status: 401,
      setCookies: [],
    });
  });

  it('rejects invalid input before calling the backend', async () => {
    const response = await POST(makeRequest({ email: 'nope', password: 'x' }));
    expect(response.status).toBe(400);
  });

  it('rejects non-JSON requests (CSRF guard)', async () => {
    const response = await POST(makeRequest({}, 'text/plain'));
    expect(response.status).toBe(415);
  });
});

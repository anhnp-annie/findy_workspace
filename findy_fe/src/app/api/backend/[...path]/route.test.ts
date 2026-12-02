/**
 * @jest-environment node
 */
import { http, HttpResponse } from 'msw';
import { NextRequest } from 'next/server';

import { server } from '@/test-utils/msw';

import { GET, POST } from './route';

jest.mock('@/lib/logger', () => ({ logger: { error: jest.fn() } }));

const makeRequest = (
  path: string,
  init: { method?: string; cookie?: string; body?: string; contentType?: string } = {},
) => {
  const headers = new Headers();
  if (init.cookie) headers.set('cookie', init.cookie);
  if (init.contentType) headers.set('content-type', init.contentType);
  return new NextRequest(`http://localhost:3000/api/backend${path}`, {
    method: init.method ?? 'GET',
    headers,
    body: init.body,
  });
};
const context = (path: string) => ({
  params: Promise.resolve({ path: path.split('/').filter(Boolean) }),
});

describe('/api/backend/[...path]', () => {
  it('adds the Bearer header from the access cookie and keeps the query string', async () => {
    let seen: { auth: string | null; query: string | null } = { auth: null, query: null };
    server.use(
      http.get(`${process.env.API_URL}/things`, ({ request }) => {
        seen = {
          auth: request.headers.get('authorization'),
          query: new URL(request.url).searchParams.get('q'),
        };
        return HttpResponse.json({ success: true, data: [] });
      }),
    );
    const response = await GET(
      makeRequest('/things?q=a', { cookie: 'access_token=a-1' }),
      context('/things'),
    );
    expect({ status: response.status, seen }).toEqual({
      status: 200,
      seen: { auth: 'Bearer a-1', query: 'a' },
    });
  });

  it('passes a backend 401 through so the browser can refresh', async () => {
    server.use(
      http.get(`${process.env.API_URL}/things`, () => HttpResponse.json({}, { status: 401 })),
    );
    const response = await GET(makeRequest('/things'), context('/things'));
    expect(response.status).toBe(401);
  });

  it('does not expose the session endpoints of the backend', async () => {
    const response = await POST(
      makeRequest('/auth/login', { method: 'POST', body: '{}', contentType: 'application/json' }),
      context('/auth/login'),
    );
    expect(response.status).toBe(404);
  });

  it('rejects non-JSON mutations (CSRF guard)', async () => {
    const response = await POST(
      makeRequest('/things', { method: 'POST', body: 'x=1', contentType: 'text/plain' }),
      context('/things'),
    );
    expect(response.status).toBe(415);
  });
});

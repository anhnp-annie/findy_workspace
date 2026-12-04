import type { Server } from 'node:http';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Role } from '@prisma/client';
import * as argon2 from 'argon2';
import Redis from 'ioredis';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { PrismaService } from '../src/database/prisma.service';
import { IMailMessage, MailService } from '../src/mail/mail.service';
import { REDIS_CLIENT } from '../src/redis/redis.constants';

interface IBody<T = Record<string, unknown>> {
  success: boolean;
  data: T;
  meta?: { total: number };
}

interface IAuthData {
  accessToken: string;
  refreshToken: string;
  user: { id: string; email: string };
}

describe('App (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let redis: Redis;
  let server: Server;
  let sentMails: IMailMessage[];

  const credentials = { email: 'user@example.com', password: 'Password123', name: 'User' };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(MailService)
      .useValue({
        send: (message: IMailMessage): Promise<void> => {
          sentMails.push(message);
          return Promise.resolve();
        },
      })
      .compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    server = app.getHttpServer() as Server;
    prisma = app.get(PrismaService);
    redis = app.get<Redis>(REDIS_CLIENT);
  });

  beforeEach(async () => {
    sentMails = [];
    await prisma.product.deleteMany();
    await prisma.user.deleteMany();
    await redis.flushdb();
  });

  afterAll(async () => {
    await prisma.product.deleteMany();
    await prisma.user.deleteMany();
    await app.close();
  });

  const lastOtp = (): string => {
    const otp = /\b(\d{6})\b/.exec(sentMails.at(-1)?.text ?? '')?.[1];
    if (!otp) {
      throw new Error('No OTP found in the last email');
    }
    return otp;
  };

  const requestOtp = (email = credentials.email): request.Test =>
    request(server).post('/api/v1/auth/register/request-otp').send({ email });

  const registerWith = (otp: string): request.Test =>
    request(server)
      .post('/api/v1/auth/register')
      .send({ ...credentials, otp });

  const registerAndLogin = async (): Promise<IAuthData> => {
    await requestOtp().expect(204);
    const res = await registerWith(lastOtp()).expect(201);
    return (res.body as IBody<IAuthData>).data;
  };

  describe('health', () => {
    it('GET /api/health is public and reports dependencies up', async () => {
      const res = await request(server).get('/api/health').expect(200);
      expect((res.body as IBody<{ status: string }>).data.status).toBe('ok');
    });
  });

  describe('registration with email OTP', () => {
    it('sends a 6-digit code and registers a verified user with tokens', async () => {
      await requestOtp().expect(204);
      expect(sentMails).toHaveLength(1);
      expect(sentMails[0]?.to).toBe(credentials.email);

      const res = await registerWith(lastOtp()).expect(201);
      const data = (res.body as IBody<Record<string, Record<string, unknown> | string>>).data;
      const user = data.user as Record<string, unknown>;
      expect(data.accessToken).toEqual(expect.any(String));
      expect(user.email).toBe(credentials.email);
      expect(user.passwordHash).toBeUndefined();
      expect(user.emailVerifiedAt).not.toBeNull();
    });

    it('blocks the OTP request when the email is already registered', async () => {
      await registerAndLogin();
      sentMails = [];
      const res = await requestOtp().expect(409);
      expect((res.body as { message: string }).message).toBe('Email already registered');
      expect(sentMails).toHaveLength(0);
    });

    it('applies a cooldown between OTP requests', async () => {
      await requestOtp().expect(204);
      const res = await requestOtp().expect(429);
      expect((res.body as { message: string }).message).toMatch(/Please wait \d+ seconds/);
      expect(sentMails).toHaveLength(1);
    });

    it('rejects registration without a code, with a wrong code, or without requesting one', async () => {
      await request(server).post('/api/v1/auth/register').send(credentials).expect(400);
      await registerWith('123456').expect(400);

      await requestOtp().expect(204);
      const wrong = lastOtp() === '000000' ? '111111' : '000000';
      const res = await registerWith(wrong).expect(400);
      expect((res.body as { message: string }).message).toBe(
        'Invalid or expired verification code',
      );
      expect(await prisma.user.count()).toBe(0);
    });

    it('invalidates the code after too many wrong attempts', async () => {
      await requestOtp().expect(204);
      const otp = lastOtp();
      const wrong = otp === '000000' ? '111111' : '000000';
      for (let i = 0; i < 5; i += 1) {
        await registerWith(wrong).expect(400);
      }
      await registerWith(otp).expect(400);
      expect(await prisma.user.count()).toBe(0);
    });

    it('codes are single-use', async () => {
      await requestOtp().expect(204);
      const otp = lastOtp();
      await registerWith(otp).expect(201);
      await registerWith(otp).expect(400);
    });

    it('a code only works for the email it was sent to', async () => {
      await requestOtp().expect(204);
      const otp = lastOtp();
      await request(server)
        .post('/api/v1/auth/register')
        .send({ ...credentials, email: 'other@example.com', otp })
        .expect(400);
    });

    it('rejects weak passwords with clear messages', async () => {
      await requestOtp().expect(204);
      const res = await request(server)
        .post('/api/v1/auth/register')
        .send({ ...credentials, password: 'onlyletters', otp: lastOtp() })
        .expect(400);
      expect((res.body as { errors: string[] }).errors).toContain(
        'password must contain at least one number',
      );
      expect(await prisma.user.count()).toBe(0);
    });

    it('validates the payload', async () => {
      const res = await request(server)
        .post('/api/v1/auth/register')
        .send({ email: 'bad', password: '1', otp: 'abc' })
        .expect(400);
      expect((res.body as { success: boolean }).success).toBe(false);
      await requestOtp('not-an-email').expect(400);
    });
  });

  describe('auth', () => {
    it('logs in and rejects a wrong password', async () => {
      await registerAndLogin();
      await request(server)
        .post('/api/v1/auth/login')
        .send({ email: credentials.email, password: 'wrong-password' })
        .expect(401);
    });

    it('locks the email after repeated failures with a clear message', async () => {
      await registerAndLogin();
      const attempt = (password: string): request.Test =>
        request(server).post('/api/v1/auth/login').send({ email: credentials.email, password });

      for (let i = 0; i < 4; i += 1) {
        const res = await attempt('wrong-password').expect(401);
        expect((res.body as { message: string }).message).toBe('Invalid credentials');
      }
      const fifth = await attempt('wrong-password').expect(429);
      expect((fifth.body as { message: string }).message).toMatch(/Too many failed login attempts/);

      const locked = await attempt(credentials.password).expect(429);
      const body = locked.body as { message: string; retryAfterSeconds: number };
      expect(body.message).toMatch(/try again in 15 minutes/);
      expect(body.retryAfterSeconds).toBeGreaterThan(0);
      expect(Number(locked.headers['retry-after'])).toBeGreaterThan(0);

      await redis.flushdb();
      await attempt(credentials.password).expect(200);
    });

    it('treats unknown emails exactly like real ones', async () => {
      const attempt = (): request.Test =>
        request(server)
          .post('/api/v1/auth/login')
          .send({ email: 'ghost@example.com', password: 'whatever123' });
      for (let i = 0; i < 4; i += 1) {
        await attempt().expect(401);
      }
      await attempt().expect(429);
      await attempt().expect(429);
    });

    it('requires a token for /auth/me and returns the profile with one', async () => {
      await request(server).get('/api/v1/auth/me').expect(401);
      const { accessToken } = await registerAndLogin();
      const res = await request(server)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);
      expect((res.body as IBody<{ email: string }>).data.email).toBe(credentials.email);
    });

    it('rotates the refresh token and revokes it on logout', async () => {
      const { refreshToken, accessToken } = await registerAndLogin();
      const refreshed = await request(server)
        .post('/api/v1/auth/refresh')
        .send({ refreshToken })
        .expect(200);
      const next = (refreshed.body as IBody<IAuthData>).data;

      await request(server).post('/api/v1/auth/refresh').send({ refreshToken }).expect(401);
      await request(server)
        .post('/api/v1/auth/logout')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(204);
      await request(server)
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: next.refreshToken })
        .expect(401);
    });
  });

  describe('users (RBAC)', () => {
    it('forbids a normal user and allows an admin', async () => {
      const { accessToken } = await registerAndLogin();
      await request(server)
        .get('/api/v1/users')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(403);

      await prisma.user.create({
        data: {
          email: 'admin@example.com',
          name: 'Admin',
          role: Role.ADMIN,
          emailVerifiedAt: new Date(),
          passwordHash: await argon2.hash('Admin12345'),
        },
      });
      const login = await request(server)
        .post('/api/v1/auth/login')
        .send({ email: 'admin@example.com', password: 'Admin12345' })
        .expect(200);
      const adminToken = (login.body as IBody<IAuthData>).data.accessToken;

      const list = await request(server)
        .get('/api/v1/users?page=1&limit=10')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
      expect((list.body as IBody).meta?.total).toBe(2);

      const created = await request(server)
        .post('/api/v1/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ email: 'made@example.com', password: 'Password123', name: 'Made' })
        .expect(201);
      expect(
        (created.body as IBody<{ emailVerifiedAt: string | null }>).data.emailVerifiedAt,
      ).not.toBeNull();
    });
  });

  describe('products', () => {
    interface IProductData {
      id: string;
      name: string;
      price: number;
      status: string;
    }

    const adminToken = async (): Promise<string> => {
      await prisma.user.create({
        data: {
          email: 'admin@example.com',
          name: 'Admin',
          role: Role.ADMIN,
          emailVerifiedAt: new Date(),
          passwordHash: await argon2.hash('Admin12345'),
        },
      });
      const login = await request(server)
        .post('/api/v1/auth/login')
        .send({ email: 'admin@example.com', password: 'Admin12345' })
        .expect(200);
      return (login.body as IBody<IAuthData>).data.accessToken;
    };

    const createProduct = (token: string, body: object): request.Test =>
      request(server).post('/api/v1/products').set('Authorization', `Bearer ${token}`).send(body);

    it('only lets an admin create', async () => {
      const body = { name: 'Coffee', price: 12.5 };
      await request(server).post('/api/v1/products').send(body).expect(401);
      const { accessToken } = await registerAndLogin();
      await createProduct(accessToken, body).expect(403);

      const res = await createProduct(await adminToken(), body).expect(201);
      expect((res.body as IBody<IProductData>).data).toMatchObject({
        name: 'Coffee',
        price: 12.5,
        status: 'DRAFT',
      });
    });

    it('validates the payload', async () => {
      const token = await adminToken();
      await createProduct(token, { name: ' a ', price: 1 }).expect(400);
      await createProduct(token, { name: 'Tea', price: 0 }).expect(400);
      await createProduct(token, { name: 'Tea', price: 1.005 }).expect(400);
      await createProduct(token, { name: 'Tea', price: 1e12 }).expect(400);
      await createProduct(token, { name: 'Tea', price: 1, status: 'SOLD' }).expect(400);
      await createProduct(token, { name: 'Tea', price: 1, id: 'mine' }).expect(400);
      expect(await prisma.product.count()).toBe(0);
    });

    it('lists publicly, newest first, with search and pagination', async () => {
      const token = await adminToken();
      for (const name of ['Green tea', 'Black tea', 'Coffee']) {
        await createProduct(token, { name, price: 5 }).expect(201);
      }

      const page = await request(server).get('/api/v1/products?page=1&limit=2&q=').expect(200);
      const first = page.body as IBody<IProductData[]>;
      expect(first.data.map((item) => item.name)).toEqual(['Coffee', 'Black tea']);
      expect(first.meta).toMatchObject({ page: 1, limit: 2, total: 3, totalPages: 2 });

      const found = await request(server).get('/api/v1/products?q=TEA').expect(200);
      expect((found.body as IBody).meta?.total).toBe(2);
      const wildcard = await request(server).get('/api/v1/products?q=%25').expect(200);
      expect((wildcard.body as IBody).meta?.total).toBe(0);

      await request(server).get('/api/v1/products?limit=101').expect(400);
      await request(server)
        .get(`/api/v1/products?q=${'x'.repeat(101)}`)
        .expect(400);
    });

    it('returns one product publicly, 404 when unknown and 400 for a malformed id', async () => {
      const created = await createProduct(await adminToken(), { name: 'Cake', price: 3 });
      const { id } = (created.body as IBody<IProductData>).data;
      const res = await request(server).get(`/api/v1/products/${id}`).expect(200);
      expect((res.body as IBody<IProductData>).data.price).toBe(3);
      await request(server)
        .get('/api/v1/products/00000000-0000-4000-8000-000000000000')
        .expect(404);
      await request(server).get('/api/v1/products/does-not-exist').expect(400);
    });
  });
});

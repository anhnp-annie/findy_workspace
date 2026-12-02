process.env.NODE_ENV = 'test';
process.env.LOG_LEVEL = 'silent';
process.env.DATABASE_URL ??= 'postgresql://findy:findy@localhost:5432/findy_test?schema=public';
process.env.JWT_ACCESS_SECRET ??= 'test-access-secret-at-least-32-characters';
process.env.JWT_REFRESH_SECRET ??= 'test-refresh-secret-at-least-32-characters';
process.env.THROTTLE_LIMIT = '1000';
process.env.REDIS_URL ??= 'redis://localhost:6379/1';
process.env.AUTH_THROTTLE_LIMIT = '1000';

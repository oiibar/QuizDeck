/**
 * Deterministic environment for API tests. Uses a dedicated database
 * (never the development one) and the log mail transport.
 */
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? 'postgres://quizdeck:quizdeck@localhost:5433/quizdeck_test';
process.env.DATABASE_SSL = 'false';
process.env.JWT_SECRET = 'test-secret-that-is-long-enough-for-validation-0123456789';
process.env.APP_URL = 'http://localhost:3000';
process.env.CORS_ORIGINS = 'http://localhost:3000';
process.env.MAIL_TRANSPORT = 'log';
process.env.LOG_LEVEL = 'fatal';
process.env.SWAGGER_ENABLED = 'false';
process.env.THROTTLE_LIMIT = '10000';
process.env.AUTH_THROTTLE_LIMIT = process.env.AUTH_THROTTLE_LIMIT ?? '10000';
process.env.SENTRY_DSN = '';

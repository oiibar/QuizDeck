import { ForbiddenException } from '@nestjs/common';
import { Request, Response } from 'express';
import { AppConfigService } from '../../config/config.module';
import { CsrfOriginMiddleware } from './csrf-origin.middleware';

const config = {
  get: (key: string) =>
    key === 'appUrl' ? 'http://localhost:3000' : ['https://quizdeck.example.com/'],
} as unknown as AppConfigService;

const run = (req: Partial<Request>) => {
  const next = jest.fn();
  new CsrfOriginMiddleware(config).use(req as Request, {} as Response, next);
  return next;
};

describe('CsrfOriginMiddleware', () => {
  it('lets safe methods through', () => {
    expect(run({ method: 'GET', headers: { cookie: 'qd_access=x' } })).toHaveBeenCalled();
  });

  it('lets cookieless requests through (not CSRF-relevant)', () => {
    expect(run({ method: 'POST', headers: { origin: 'https://evil.test' } })).toHaveBeenCalled();
  });

  it('accepts an allowed Origin, normalising case and trailing slash', () => {
    expect(
      run({
        method: 'POST',
        headers: { cookie: 'a=b', origin: 'HTTPS://quizdeck.example.com' },
      }),
    ).toHaveBeenCalled();
  });

  it('falls back to the Referer origin', () => {
    expect(
      run({
        method: 'DELETE',
        headers: { cookie: 'a=b', referer: 'http://localhost:3000/library?x=1' },
      }),
    ).toHaveBeenCalled();
  });

  it('rejects a foreign origin', () => {
    expect(() =>
      run({ method: 'POST', headers: { cookie: 'a=b', origin: 'https://evil.test' } }),
    ).toThrow(ForbiddenException);
  });

  it('rejects a cookie-bearing write without Origin or Referer', () => {
    expect(() => run({ method: 'PATCH', headers: { cookie: 'a=b' } })).toThrow(ForbiddenException);
  });
});

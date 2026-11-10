import { CookieOptions, Response } from 'express';

export const ACCESS_COOKIE = 'qd_access';
export const REFRESH_COOKIE = 'qd_refresh';
/** Path '/' so the web client's SSR layer can refresh an expired session. HttpOnly + SameSite=Lax. */
export const REFRESH_COOKIE_PATH = '/';

const base = (secure: boolean): CookieOptions => ({
  httpOnly: true,
  secure,
  sameSite: 'lax',
});

export function setAuthCookies(
  res: Response,
  tokens: { accessToken: string; accessTtlMs: number; refreshToken: string; refreshTtlMs: number },
  secure: boolean,
) {
  res.cookie(ACCESS_COOKIE, tokens.accessToken, {
    ...base(secure),
    path: '/',
    maxAge: tokens.accessTtlMs,
  });
  res.cookie(REFRESH_COOKIE, tokens.refreshToken, {
    ...base(secure),
    path: REFRESH_COOKIE_PATH,
    maxAge: tokens.refreshTtlMs,
  });
}

export function clearAuthCookies(res: Response, secure: boolean) {
  res.clearCookie(ACCESS_COOKIE, { ...base(secure), path: '/' });
  res.clearCookie(REFRESH_COOKIE, { ...base(secure), path: REFRESH_COOKIE_PATH });
}

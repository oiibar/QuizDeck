import { describe, expect, it } from 'vitest'
import { ApiError, fieldErrors, toApiError } from '../../utils/api-error'
import { mergeSetCookies } from '../../utils/cookies'
import { safeRedirect } from '../../utils/redirect'
import { passwordStrength, validatePassword, validateUsername } from '../../utils/validation'

describe('safeRedirect', () => {
  it.each([
    ['/decks/1', '/decks/1'],
    ['https://evil.example', '/library'],
    ['//evil.example', '/library'],
    ['/\\evil.example', '/library'],
    [undefined, '/library'],
    [['/a'], '/library'],
  ])('%s -> %s', (input, expected) => {
    expect(safeRedirect(input)).toBe(expected)
  })
})

describe('toApiError', () => {
  it('reads the API error body', () => {
    const err = toApiError({
      statusCode: 400,
      data: { statusCode: 400, error: 'Bad Request', message: ['a', 'b'], requestId: 'r1' },
    })
    expect(err).toBeInstanceOf(ApiError)
    expect(err.status).toBe(400)
    expect(err.messages).toEqual(['a', 'b'])
    expect(err.requestId).toBe('r1')
  })

  it('treats a missing status as a network error', () => {
    const err = toApiError(new TypeError('fetch failed'))
    expect(err.isNetwork).toBe(true)
    expect(err.summary).toMatch(/Cannot reach/)
  })

  it('hides server error details behind a generic summary', () => {
    expect(toApiError({ statusCode: 500 }).summary).toMatch(/our side/)
    expect(toApiError({ statusCode: 429 }).summary).toMatch(/Too many/)
  })
})

describe('fieldErrors', () => {
  it('maps messages to fields', () => {
    const err = new ApiError(400, ['Username must be at least 3 characters long', 'Unknown'])
    const { byField, general } = fieldErrors(err, { username: /username/i })
    expect(byField).toEqual({ username: 'Username must be at least 3 characters long' })
    expect(general).toEqual(['Unknown'])
  })
})

describe('mergeSetCookies', () => {
  it('replaces, adds and removes cookies', () => {
    const merged = mergeSetCookies('a=1; qd_access=old; b=2', [
      'qd_access=new; Path=/; HttpOnly',
      'qd_refresh=r; Path=/',
      'b=; Max-Age=0; Path=/',
    ])
    expect(merged).toBe('a=1; qd_access=new; qd_refresh=r')
  })
})

describe('validation', () => {
  it('validates usernames', () => {
    expect(validateUsername('ab')).toMatch(/at least 3/)
    expect(validateUsername('bad name')).toMatch(/letters/)
    expect(validateUsername('ada_99')).toBeUndefined()
  })

  it('validates passwords like the API', () => {
    expect(validatePassword('short1')).toMatch(/8/)
    expect(validatePassword('longenough')).toMatch(/number/)
    expect(validatePassword('12345678')).toMatch(/letter/)
    expect(validatePassword('longenough1')).toBeUndefined()
  })

  it('scores password strength from 0 to 4', () => {
    expect(passwordStrength('')).toBe(0)
    expect(passwordStrength('abcdefgh')).toBe(1)
    expect(passwordStrength('Abcdefgh1234!')).toBe(4)
  })
})

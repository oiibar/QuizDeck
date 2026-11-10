/** Client-side mirrors of the API's validation rules, for instant feedback. */

export const EMAIL_RE = /^\S+@\S+\.\S+$/
export const USERNAME_RE = /^[a-zA-Z0-9_.-]+$/

export function validateEmail(value: string): string | undefined {
  return EMAIL_RE.test(value.trim()) ? undefined : 'Enter a valid e-mail address'
}

export function validateUsername(value: string): string | undefined {
  const v = value.trim()
  if (v.length < 3) return 'Username must be at least 3 characters long'
  if (v.length > 20) return 'Username must not exceed 20 characters'
  if (!USERNAME_RE.test(v)) return 'Use letters, numbers, dots, dashes or underscores'
  return undefined
}

export function validatePassword(value: string): string | undefined {
  if (value.length < 8) return 'Password must be at least 8 characters long'
  if (value.length > 128) return 'Password must not exceed 128 characters'
  if (!/[A-Za-z]/.test(value)) return 'Password must contain at least one letter'
  if (!/\d/.test(value)) return 'Password must contain at least one number'
  return undefined
}

/** 0–4 strength estimate for the meter. Length dominates, per NIST guidance. */
export function passwordStrength(value: string): number {
  if (!value) return 0
  let score = 0
  if (value.length >= 8) score++
  if (value.length >= 12) score++
  if (/[a-z]/.test(value) && /[A-Z]/.test(value)) score++
  if (/\d/.test(value) && /[^A-Za-z0-9]/.test(value)) score++
  return Math.min(score, 4)
}

/** Maps API validation messages onto signup/profile fields. */
export const AUTH_FIELD_PATTERNS = {
  email: /e-?mail/i,
  username: /username/i,
  password: /password/i,
}

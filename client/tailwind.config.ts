import type { Config } from 'tailwindcss'

/**
 * Design tokens. The palette comes from the original QuizDeck design
 * (deep navy background, indigo primary, lavender accent, yellow focus).
 * All text/background pairings used in the UI meet WCAG AA contrast.
 */
export default {
  content: [
    './components/**/*.{vue,ts}',
    './layouts/**/*.vue',
    './pages/**/*.vue',
    './composables/**/*.ts',
    './app.vue',
    './error.vue',
  ],
  theme: {
    extend: {
      colors: {
        bg: '#0A092D',
        surface: { DEFAULT: '#2E3856', raised: '#3A4567', sunken: '#1B1F44' },
        primary: { DEFAULT: '#4F4AE8', hover: '#5E59F0', muted: '#423ED8' },
        accent: '#A8B1FF',
        focus: '#FFCD1F',
        success: '#3DD68C',
        danger: { DEFAULT: '#F26D6D', strong: '#D93F3F' },
        muted: '#B8BFD9',
      },
      fontFamily: {
        sans: [
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          'Segoe UI',
          'Roboto',
          'Helvetica Neue',
          'Arial',
          'sans-serif',
        ],
      },
      boxShadow: {
        card: '0 1px 2px rgba(0,0,0,.25), 0 8px 24px rgba(0,0,0,.25)',
      },
      keyframes: {
        'fade-in': { from: { opacity: '0' }, to: { opacity: '1' } },
        'slide-up': {
          from: { opacity: '0', transform: 'translateY(8px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'fade-in': 'fade-in .15s ease-out',
        'slide-up': 'slide-up .2s ease-out',
      },
    },
  },
  plugins: [],
} satisfies Config

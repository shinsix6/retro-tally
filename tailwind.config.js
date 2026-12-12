/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    // Locked 4-color retro palette. Replacing the default palette keeps every
    // off-palette utility (bg-gray-*, text-red-*, ...) out of the bundle.
    colors: {
      transparent: 'transparent',
      current: 'currentColor',
      'retro-black': 'var(--retro-black)',
      'retro-blue': 'var(--retro-blue)',
      'retro-green': 'var(--retro-green)',
      'retro-white': 'var(--retro-white)',
      // Preflight resolves its Firefox placeholder reset from colors.gray.400.
      // Pointing it at ink keeps that reset on-palette; no gray utilities are
      // emitted unless explicitly used.
      gray: { 400: 'var(--retro-black)' },
    },
    ringColor: {
      DEFAULT: '#836FFF',
      'retro-black': 'var(--retro-black)',
      'retro-blue': 'var(--retro-blue)',
      'retro-green': 'var(--retro-green)',
      'retro-white': 'var(--retro-white)',
    },
    ringOpacity: {
      DEFAULT: '1',
    },
    ringOffsetColor: {
      DEFAULT: 'var(--retro-white)',
      'retro-black': 'var(--retro-black)',
      'retro-blue': 'var(--retro-blue)',
      'retro-green': 'var(--retro-green)',
      'retro-white': 'var(--retro-white)',
    },
    extend: {
      fontFamily: {
        sans: [
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          '"Segoe UI"',
          'Roboto',
          '"Helvetica Neue"',
          'Arial',
          '"Noto Sans"',
          'sans-serif',
        ],
        mono: [
          'ui-monospace',
          'SFMono-Regular',
          '"SF Mono"',
          'Menlo',
          'Consolas',
          '"Liberation Mono"',
          'monospace',
        ],
      },
      boxShadow: {
        'retro-control': '2px 2px 0px var(--retro-black)',
      },
    },
  },
  plugins: [],
}

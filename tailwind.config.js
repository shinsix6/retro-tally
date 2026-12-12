/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    // Locked 4-color retro palette. Replacing the default palette makes any
    // off-palette utility (bg-gray-*, text-red-*, ...) fail to compile.
    colors: {
      transparent: 'transparent',
      current: 'currentColor',
      'retro-black': 'var(--retro-black)',
      'retro-blue': 'var(--retro-blue)',
      'retro-green': 'var(--retro-green)',
      'retro-white': 'var(--retro-white)',
    },
    ringColor: {
      DEFAULT: 'var(--retro-blue)',
      'retro-black': 'var(--retro-black)',
      'retro-blue': 'var(--retro-blue)',
      'retro-green': 'var(--retro-green)',
      'retro-white': 'var(--retro-white)',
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
        sans: ['"Space Grotesk"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        'retro-card': '4px 4px 0px var(--retro-black)',
        'retro-control': '2px 2px 0px var(--retro-black)',
      },
    },
  },
  plugins: [],
}

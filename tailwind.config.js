/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        parchment: {
          50: '#f7f3e8',
          100: '#efe7d4',
          200: '#e2d5b7',
          300: '#cfbda0',
          400: '#b39d7a',
        },
        ink: {
          900: '#1f1913',
          800: '#2f261d',
          700: '#473a2c',
          600: '#655442',
          500: '#826f5a',
        },
        roc: {
          DEFAULT: '#284b7a',
          light: '#3d69a3',
          dark: '#1b3457',
        },
        ija: {
          DEFAULT: '#8d2b24',
          light: '#b03c33',
          dark: '#631c17',
        },
        brass: {
          DEFAULT: '#9b7432',
          light: '#c0964c',
          dark: '#6f511e',
        },
      },
      fontFamily: {
        serif: ['"Noto Serif TC"', '"PMingLiU"', '"Songti TC"', 'Georgia', 'serif'],
        sans: ['"Noto Sans TC"', '"Microsoft JhengHei"', 'system-ui', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      boxShadow: {
        dossier: '0 4px 16px rgba(31, 25, 19, 0.18), inset 0 0 0 1px rgba(155, 116, 50, 0.25)',
      },
    },
  },
  plugins: [],
};

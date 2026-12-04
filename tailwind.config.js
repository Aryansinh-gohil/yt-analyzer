/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        x: {
          bg: '#000000',
          secondary: '#16181C',
          hover: '#181818',
          border: '#2F3336',
          text: '#E7E9EA',
          subtext: '#71767B',
          muted: '#536471',
          blue: '#1D9BF0',
          blueHover: '#1A8CD8',
          success: '#00BA7C',
          danger: '#F4212E',
        },
      },
      fontFamily: {
        sans: [
          'Inter',
          'Geist',
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          'BlinkMacSystemFont',
          'Arial',
          'sans-serif',
        ],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      fontSize: {
        'x-main': ['24px', { lineHeight: '30px', fontWeight: '700', letterSpacing: '-0.02em' }],
        'x-section': ['20px', { lineHeight: '26px', fontWeight: '600', letterSpacing: '-0.015em' }],
        'x-sub': ['17px', { lineHeight: '22px', fontWeight: '600', letterSpacing: '-0.01em' }],
        'x-body': ['15px', { lineHeight: '20px', fontWeight: '400' }],
        'x-secondary': ['13px', { lineHeight: '18px', fontWeight: '400' }],
        'x-meta': ['12px', { lineHeight: '16px', fontWeight: '400' }],
      },
    },
  },
  plugins: [],
};

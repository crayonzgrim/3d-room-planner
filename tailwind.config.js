/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          900: '#0b0f14',
          800: '#111826',
          700: '#1a2332',
          600: '#243042',
          500: '#394660',
          300: '#8a9bb8',
          100: '#d6dfef',
        },
        accent: {
          DEFAULT: '#6ee7ff',
          hot: '#ff7a7a',
        },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
}

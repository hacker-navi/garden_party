/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: {
          950: '#07080b',
          900: '#0d0f15',
          850: '#131620',
          800: '#1a1e2b',
        },
        gold: {
          100: '#fcf4d9',
          200: '#f7e5a8',
          300: '#efd075',
          400: '#e2b94c',
          500: '#d4af37',
          600: '#b28b22',
          700: '#8a6918',
        },
      },
      fontFamily: {
        display: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        gold: '0 0 35px -8px rgba(212, 175, 55, 0.35)',
        card: '0 16px 40px -15px rgba(0, 0, 0, 0.75)',
      },
    },
  },
  plugins: [],
};

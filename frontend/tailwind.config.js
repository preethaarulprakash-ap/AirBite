/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#F4F7FB',
          100: '#E8EFF8',
          200: '#CFDCEE',
          300: '#A1B9DB',
          400: '#6488BE',
          500: '#355D96',
          600: '#214273',
          700: '#16325C',
          800: '#0F2647',
          900: '#0B1F3A',
          950: '#071529',
        },
        gold: {
          400: '#D4B980',
          500: '#C8A96B',
          600: '#A8894B',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        display: ['"Playfair Display"', 'Georgia', 'serif'],
      },
      boxShadow: {
        luxury: '0 10px 35px -10px rgba(11, 31, 58, 0.12)',
        'luxury-lg': '0 20px 55px -15px rgba(7, 21, 41, 0.22)',
      },
    },
  },
  plugins: [],
};

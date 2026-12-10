/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Warm "champagne gold" accent - the NovaCart brand colour
        brand: {
          50: '#fdf8ee',
          100: '#f9edd2',
          200: '#f2d9a3',
          300: '#e9c06c',
          400: '#e0a640',
          500: '#c98a26',
          600: '#a86d1c',
          700: '#86531a',
          800: '#6d431b',
          900: '#5a381a',
        },
        cream: '#faf8f5',
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        display: ['"Playfair Display"', 'Georgia', 'serif'],
      },
      boxShadow: {
        soft: '0 10px 40px -12px rgba(28, 25, 23, 0.15)',
        glow: '0 0 0 4px rgba(201, 138, 38, 0.15)',
      },
      keyframes: {
        shimmer: { '100%': { transform: 'translateX(100%)' } },
      },
      animation: {
        shimmer: 'shimmer 1.5s infinite',
      },
    },
  },
  plugins: [],
};

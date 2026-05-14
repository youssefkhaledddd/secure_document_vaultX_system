/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ivory: { DEFAULT: '#FDFAF5', 50: '#FFFEF9', 100: '#FDFAF5', 200: '#F5EFE0' },
        coral: { light: '#FF8A80', DEFAULT: '#E8705A', dark: '#C85A44' },
        royal: { light: '#4B6FBF', DEFAULT: '#2A4A9B', dark: '#1A3480' },
        warmOrange: { light: '#FFB74D', DEFAULT: '#F59E0B', dark: '#D97706' },
        lavender: { light: '#C4B5FD', DEFAULT: '#A78BFA', dark: '#7C3AED' },
      },
      fontFamily: {
        poppins: ['Poppins', 'sans-serif'],
        inter: ['Inter', 'sans-serif'],
        playfair: ['"Playfair Display"', 'serif'],
      },
      animation: {
        'float': 'float 6s ease-in-out infinite',
        'float-delayed': 'float 6s ease-in-out 2s infinite',
        'gradient-shift': 'gradientShift 8s ease infinite',
        'fade-in-up': 'fadeInUp 0.6s ease-out',
      },
      keyframes: {
        float: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-20px)' } },
        gradientShift: { '0%,100%': { backgroundPosition: '0% 50%' }, '50%': { backgroundPosition: '100% 50%' } },
        fadeInUp: { '0%': { opacity: 0, transform: 'translateY(20px)' }, '100%': { opacity: 1, transform: 'translateY(0)' } },
      },
      backdropBlur: { xs: '2px' },
    },
  },
  plugins: [],
};

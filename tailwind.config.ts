import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#0A4D68',
          light: '#088395',
          dark: '#05293D',
        },
        aqua: {
          DEFAULT: '#088395',
          light: '#0FA4B8',
          dark: '#076B7A',
        },
        ocean: {
          DEFAULT: '#0A4D68',
          light: '#0E6B8F',
          dark: '#05293D',
        },
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        serif: ['Merriweather', 'serif'],
      },
    },
  },
  plugins: [],
} satisfies Config;

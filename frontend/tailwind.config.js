/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        forest: {
          DEFAULT: '#174D35',
          dark: '#103A29',
          light: '#236547',
        },
        sage: {
          DEFAULT: '#829B78',
          light: '#EEF2EC',
          dark: '#5D7554',
          muted: '#9AB091',
        },
        beige: {
          DEFAULT: '#F2EDE0',
          light: '#FAF8F0',
          dark: '#E5DFD0',
        },
        cream: {
          DEFAULT: '#FAF8F0',
          light: '#FAF8F0',
          dark: '#E5DFD0',
        },
        earth: {
          DEFAULT: '#6B4E3D',
          light: '#8C6D46',
          dark: '#4D372A',
        },
        gold: {
          DEFAULT: '#C5A45B',
          light: '#D6BC7D',
          dark: '#A88941',
          accent: '#DEC68B',
        },
        charcoal: {
          DEFAULT: '#26352C',
          muted: '#4E5F54',
        },
        lightgreen: {
          DEFAULT: '#EEF2EC',
          hover: '#E2E9DF',
        },
      },
      fontFamily: {
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['Inter', '"Noto Sans Devanagari"', 'system-ui', 'sans-serif'],
        'devanagari-serif': ['"Noto Serif Devanagari"', '"Playfair Display"', 'Georgia', 'serif'],
        'devanagari-sans': ['"Noto Sans Devanagari"', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'luxury': '0 12px 32px -12px rgba(23, 77, 53, 0.10)',
        'luxury-gold': '0 8px 24px -10px rgba(197, 164, 91, 0.25)',
      },
    },
  },
  plugins: [],
};

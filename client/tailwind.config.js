/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: '#6366f1', // indigo glow
        accent: '#22d3ee', // aqua accent
        secondary: '#0f172a',
        surface: '#0b1021'
      }
    }
  },
  plugins: []
};

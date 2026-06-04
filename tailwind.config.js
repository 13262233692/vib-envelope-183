/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
    },
    extend: {
      fontFamily: {
        mono: ['"JetBrains Mono"', 'monospace'],
        sans: ['"Source Sans 3"', 'sans-serif'],
      },
      colors: {
        'vib-bg': '#0A1628',
        'vib-surface': '#0D1B2A',
        'vib-border': '#1B3A5C',
        'vib-accent': '#00E5A0',
        'vib-text': '#C8D8E8',
        'vib-muted': '#6B8AAB',
        'vib-dim': '#4A6A8A',
        'vib-bpfi': '#FF4D6A',
        'vib-bpfo': '#FF9F43',
        'vib-bsf': '#4DA6FF',
        'vib-ftf': '#A855F7',
      },
    },
  },
  plugins: [],
};

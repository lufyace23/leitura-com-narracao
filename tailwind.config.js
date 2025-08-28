/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class', // Habilita dark mode baseado em classe
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}", // Inclui todos os arquivos relevantes dentro de src
  ],
  theme: {
    extend: {},
  },
  plugins: [],
} 
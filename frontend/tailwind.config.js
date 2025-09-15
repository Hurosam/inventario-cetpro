/** @type {import('tailwindcss').Config} */
export default {
  // ✅ CAMBIO: Añadimos la clave 'darkMode'
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}
/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        haidy: {
          burgundy: "#6E1535",
          cream: "#FAF7F2",
          gold: "#C8A96A",
          ink: "#1E1A18"
        }
      }
    }
  },
  plugins: []
};

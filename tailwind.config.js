/** @type {import('tailwindcss').Config} */
export default {
  // 重点是这一行：确保包含 index.html 和 src 下的所有 vue/js 文件
  content: [
    "./index.html",
    "./src/**/*.{vue,js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}
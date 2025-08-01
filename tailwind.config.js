export default {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx,ts,tsx}",
    "node_modules/flowbite-react/**/*.{js,jsx,ts,tsx}" // ✅ أضف هذا السطر
  ],
  theme: {
    extend: {},
  },
  plugins: [require("flowbite/plugin")], // ✅ تأكد من إضافة هذا السطر
};

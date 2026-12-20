import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";
import tailwindcss from "tailwindcss";
export default defineConfig({
  base: process.env.VITE_BASE_PATH || "/",
  preview: { host: "127.0.0.1", port: 43187, strictPort: true },
  css: { postcss: { plugins: [tailwindcss({ content: ["./src/**/*.jsx"] })] } },
  plugins: [
    VitePWA({
      registerType: "autoUpdate",
      workbox: { globPatterns: ["**/*.{js,css,html,png,svg,webp}"] },
      manifest: {
        name: "RepLog · Nhật ký tập gym",
        short_name: "RepLog",
        lang: "vi",
        theme_color: "#faf7f1",
        background_color: "#faf7f1",
        display: "standalone",
        icons: [192, 512].map((n) => ({
          src: n + ".png",
          sizes: n + "x" + n,
          type: "image/png",
        })),
      },
    }),
  ],
});

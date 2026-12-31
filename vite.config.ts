import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  // Relative paths let the site live in any folder, such as /MoldovaTranslator/ on GitHub Pages.
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      // Registered in src/app/SiteUpdates.ts, which also reloads the page after an update.
      injectRegister: null,
      includeAssets: ['logo.svg', 'logo-32.png', 'logo-180.png'],
      // The word list must be there without the internet too.
      workbox: { globPatterns: ['**/*.{js,css,html,bin,webp}'] },
      manifest: {
        name: 'Переводчик',
        short_name: 'Переводчик',
        description: 'Перевод молдавского текста между латиницей и кириллицей',
        lang: 'ru',
        display: 'standalone',
        theme_color: '#0055dd',
        background_color: '#7f99cc',
        icons: [
          { src: 'logo-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'logo-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'logo-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: { include: ['tests/**/*.test.ts'] },
});

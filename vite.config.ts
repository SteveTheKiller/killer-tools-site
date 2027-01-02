import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import process from 'node:process';
import { fileURLToPath, URL } from 'node:url';

import VueI18n from '@intlify/unplugin-vue-i18n/vite';
import * as typescript6 from '@typescript/typescript6';
import vue from '@vitejs/plugin-vue';
import vueJsx from '@vitejs/plugin-vue-jsx';
import * as vueCompiler from '@vue/compiler-sfc';
import Unocss from 'unocss/vite';
import AutoImport from 'unplugin-auto-import/vite';
import IconsResolver from 'unplugin-icons/resolver';
import Icons from 'unplugin-icons/vite';
import { NaiveUiResolver } from 'unplugin-vue-components/resolvers';
import Components from 'unplugin-vue-components/vite';
import markdown from 'unplugin-vue-markdown/vite';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import sitemap from 'vite-plugin-sitemap';
import svgLoader from 'vite-svg-loader';
import { configDefaults } from 'vitest/config';
import { accentTextPlugin } from './src/accent-text';
import { withFirstLook } from './src/first-look';
import { eightColorsPlugin } from './src/utils/eight-colors.build';
import { exposurePlugin } from './src/utils/exposure.build';
import { realSizesPlugin } from './src/utils/real-sizes.postcss';
import { realSizesInTemplates } from './src/utils/real-sizes.template';
import { tinyInkPlugin } from './src/utils/trash-polka.build';

const baseUrl = process.env.BASE_URL ?? '/';
vueCompiler.registerTS(() => typescript6);
const swPagesVersion = createHash('sha256').update(readFileSync(resolve(import.meta.dirname, 'public/sw-pages.js'))).digest('hex').slice(0, 8);

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    { name: 'first-look', transformIndexHtml: withFirstLook },
    accentTextPlugin,
    tinyInkPlugin,
    exposurePlugin,
    eightColorsPlugin,
    realSizesInTemplates,
    VueI18n({
      runtimeOnly: true,
      strictMessage: false,
      include: [
        resolve(import.meta.dirname, 'locales/**'),
      ],
    }),
    AutoImport({
      imports: [
        'vue',
        'vue-router',
        '@vueuse/core',
        'vue-i18n',
        {
          'naive-ui': ['useDialog', 'useMessage', 'useNotification', 'useLoadingBar'],
        },
      ],
      vueTemplate: true,
      eslintrc: {
        enabled: true,
      },
    }),
    Icons({ compiler: 'vue3' }),
    vue({
      compiler: vueCompiler,
      include: [/\.vue$/, /\.md$/],
    }),
    vueJsx(),
    markdown({}),
    svgLoader(),
    sitemap({
      hostname: 'https://killertools.net',
      dynamicRoutes: [
        '/about',
        '/android',
        '/mcp',
        '/setup',
        '/ascii-word-art',
        '/base64-file-converter',
        '/base64-string-converter',
        '/bcrypt',
        '/bip39-generator',
        '/camera-recorder',
        '/case-converter',
        '/chmod-calculator',
        '/color-converter',
        '/crontab-generator',
        '/cve-lookup',
        '/date-converter',
        '/device-information',
        '/email-header-parser',
        '/emoji-picker',
        '/encryption',
        '/exchange-ndr-lookup',
        '/group-policy-reference',
        '/hash-text',
        '/hmac-generator',
        '/html-entities',
        '/html-wysiwyg-editor',
        '/http-status-codes',
        '/base-converter',
        '/ip-lookup',
        '/ipv4-range-expander',
        '/ipv4-subnet-calculator',
        '/ipv6-ula-generator',
        '/json-converter',
        '/json-diff',
        '/json-minify',
        '/json-to-csv',
        '/json-prettify',
        '/jwt-parser',
        '/keycode-info',
        '/killer-scripts',
        '/lorem-ipsum-generator',
        '/m365-sku-decoder',
        '/mac-address-lookup',
        '/markdown-to-html',
        '/math-evaluator',
        '/og-meta-generator',
        '/otp-generator',
        '/password-strength-analyser',
        '/pdf-signature-checker',
        '/percentage-calculator',
        '/port-protocol-reference',
        '/powershell-builder',
        '/qrcode-generator',
        '/regex-tester',
        '/roman-numeral-converter',
        '/rsa-key-pair-generator',
        '/speed-test',
        '/sql-prettify',
        '/svg-placeholder-generator',
        '/temperature-converter',
        '/text-diff',
        '/text-statistics',
        '/text-to-binary',
        '/text-to-nato-alphabet',
        '/password-generator',
        '/toml-converter',
        '/ulid-generator',
        '/url-parser',
        '/user-agent-parser',
        '/uuid-generator',
        '/windows-error-codes',
        '/windows-event-lookup',
        '/xml-formatter',
        '/xml-json-converter',
        '/yaml-converter',
        '/yaml-prettify',
        '/depth-of-field-calculator',
        '/dev-calculator',
        '/domain-lookup',
        '/email-record-generator',
        '/exposure-equivalence',
        '/gif-search',
        '/killer-modules',
        '/nd-filter-calculator',
        '/phone-parser-and-formatter',
        '/qrcode-reader',
        '/reciprocity-calculator',
        '/signature-creator',
        '/killendar',
        '/killer-bench',
        '/killer-notes',
        '/killer-pdf',
        '/killer-scan',
        '/killer-shell',
        '/killer-shot',
      ],
    }),
    VitePWA({
      registerType: 'autoUpdate',
      strategies: 'generateSW',
      workbox: {
        // Which page a visitor gets is decided there, so the worker's own fallback stays off.
        importScripts: [`/sw-pages.js?v=${swPagesVersion}`],
        navigateFallback: null as unknown as undefined,
        cleanupOutdatedCaches: true,
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
        // A new worker takes over only when all of this is downloaded, so it's just what every page needs.
        globPatterns: ['index.html', 'privacy/index.html', 'assets/index-*.{js,css}'],
        // Everything else is saved when it's used.
        runtimeCaching: [
          {
            // The names of these files change with their content.
            urlPattern: ({ url, sameOrigin }) => sameOrigin && /^\/(?:assets|qr-reader-runtime\/[0-9a-f]{64})\//.test(url.pathname),
            handler: 'CacheFirst',
            options: {
              cacheName: 'kt-assets',
              cacheableResponse: { statuses: [200] },
              expiration: { maxEntries: 400, maxAgeSeconds: 90 * 24 * 60 * 60, purgeOnQuotaError: true },
            },
          },
          {
            // A film is loaded in pieces, which can't be saved.
            urlPattern: ({ url, sameOrigin, request }) => sameOrigin && !request.headers.has('range')
              && (/^\/(?:brand|figlet-fonts|qr-reader-runtime)\/(?!.*\.(?:mp4|webm)$)/.test(url.pathname) || /^\/[^/]+\.(?:png|ico|svg|jpg|js|webmanifest)$/.test(url.pathname)),
            handler: 'NetworkFirst',
            options: {
              cacheName: 'kt-files',
              cacheableResponse: { statuses: [200] },
              expiration: { maxEntries: 300, purgeOnQuotaError: true },
            },
          },
        ],
      },
      includeManifestIcons: false,
      manifest: {
        name: 'Killer Tools',
        description: 'A collection of handy tools for developers and IT pros.',
        display: 'standalone',
        lang: 'en-US',
        start_url: `${baseUrl}?utm_source=pwa&utm_medium=pwa`,
        orientation: 'any',
        theme_color: '#1C1C1C',
        background_color: '#333333',
        icons: [
          {
            src: '/favicon-16x16.png',
            type: 'image/png',
            sizes: '16x16',
          },
          {
            src: '/favicon-32x32.png',
            type: 'image/png',
            sizes: '32x32',
          },
          {
            src: '/android-chrome-192x192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: '/android-chrome-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
      },
    }),
    Components({
      dirs: ['src/'],
      dtsTsx: false,
      extensions: ['vue', 'md'],
      include: [/\.vue$/, /\.vue\?vue/, /\.md$/],
      resolvers: [NaiveUiResolver(), IconsResolver({ prefix: 'icon' })],
    }),
    Unocss(),
  ],
  // Desktop pages get their sizes here, as whole pixels: src/utils/real-sizes.ts
  css: { postcss: { plugins: [realSizesPlugin()] } },
  base: baseUrl,
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  define: {
    'import.meta.env.PACKAGE_VERSION': JSON.stringify(process.env.npm_package_version),
  },
  test: {
    exclude: [...configDefaults.exclude, '**/*.e2e.spec.ts'],
    setupFiles: ['./vitest.setup.ts'],
    // Its ES modules use .js names in a CommonJS package, which Node refuses to load.
    server: { deps: { inline: ['iarna-toml-esm'] } },
  },
  server: {
    host: true,
    // no-store: the browser never caches dev modules, so a corrupted disk
    // cache (ERR_CACHE_READ_FAILURE on 304s) can't kill route navigation
    headers: {
      'Cache-Control': 'no-store',
    },
  },
  build: {
    target: 'esnext',
  },
});

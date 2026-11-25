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

const baseUrl = process.env.BASE_URL ?? '/';
vueCompiler.registerTS(() => typescript6);

// Places the pinned, SHA-256 checked background remover files in public/bg-removal before
// dev or build, so the signature tool never loads them from a third-party host.
function bgRemovalAssets() {
  return {
    name: 'killertools-bg-removal-assets',
    async buildStart() {
      if (process.env.VITEST) {
        return;
      }
      const script = new URL('./scripts/bg-removal-assets.mjs', import.meta.url).href;
      const { ensure } = await import(script) as { ensure: (log: (message: string) => void) => Promise<number> };
      await ensure(message => console.log(message));
    },
  };
}

// Injects the Content-Security-Policy meta tag with hashes of the final inline scripts.
// Build only: the dev server injects its own inline client scripts.
function contentSecurityPolicy() {
  return {
    name: 'killertools-csp',
    apply: 'build' as const,
    transformIndexHtml: {
      order: 'post' as const,
      async handler(html: string) {
        const script = new URL('./scripts/csp.mjs', import.meta.url).href;
        const { applyCsp } = await import(script) as { applyCsp: (source: string) => string };
        return applyCsp(html);
      },
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    bgRemovalAssets(),
    contentSecurityPolicy(),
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
        '/email-dns-checker',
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
        '/ipv4-address-converter',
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
        '/safelink-decoder',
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
        '/whois-checker',
        '/windows-error-codes',
        '/windows-event-lookup',
        '/xml-formatter',
        '/xml-json-converter',
        '/yaml-converter',
        '/yaml-prettify',
      ],
    }),
    VitePWA({
      registerType: 'autoUpdate',
      strategies: 'generateSW',
      workbox: {
        navigateFallback: '/index.html',
        // /store/ and /api/ belong to Workers on this zone; the app shell must never answer them.
        navigateFallbackDenylist: [/^\/store\//, /^\/api\//],
        cleanupOutdatedCaches: true,
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
        globIgnores: ['**/*.wasm', '**/ort-*', 'bg-removal/**'],
      },
      manifest: {
        name: 'Killer Tools',
        description: 'A collection of handy tools for developers and IT pros.',
        display: 'standalone',
        lang: 'en-US',
        start_url: `${baseUrl}?utm_source=pwa&utm_medium=pwa`,
        orientation: 'any',
        theme_color: '#0B1523',
        background_color: '#0B1523',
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

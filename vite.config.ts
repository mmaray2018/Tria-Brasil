import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

type DisguiseKey = 'calculadora' | 'notas' | 'clima' | 'treino' | 'compras';

const DISGUISE_HTML_SPECS: Record<
  DisguiseKey,
  {name: string; shortName: string; description: string; themeColor: string}
> = {
  calculadora: {
    name: 'Calculadora',
    shortName: 'Calculadora',
    description: 'Calculadora simples e rápida para o dia a dia.',
    themeColor: '#111827',
  },
  notas: {
    name: 'Notas',
    shortName: 'Notas',
    description: 'Bloco de notas simples para anotações rápidas.',
    themeColor: '#18150F',
  },
  clima: {
    name: 'Clima',
    shortName: 'Clima',
    description: 'Consulta rápida de previsão e condições do tempo.',
    themeColor: '#0F2942',
  },
  treino: {
    name: 'Treino',
    shortName: 'Treino',
    description: 'Registro simples de treinos e rotina diária.',
    themeColor: '#0B1513',
  },
  compras: {
    name: 'Lista de Compras',
    shortName: 'Compras',
    description: 'Lista prática para organizar suas compras da semana.',
    themeColor: '#111521',
  },
};

function buildDisguisedHtml(baseHtml: string, id: DisguiseKey): string {
  const spec = DISGUISE_HTML_SPECS[id];
  let html = baseHtml;

  // Strip SEO / OpenGraph / canonical / JSON-LD / site verification tags referencing the real brand
  html = html.replace(/\s*<script\s+type="application\/ld\+json">[\s\S]*?<\/script>/gi, '');
  html = html.replace(/\s*<meta\s+name="google-site-verification"\s+content="[^"]*"\s*\/?>/gi, '');
  html = html.replace(/\s*<meta\s+property="og:[^"]*"\s+content="[^"]*"\s*\/?>/gi, '');
  html = html.replace(/\s*<meta\s+name="twitter:[^"]*"\s+content="[^"]*"\s*\/?>/gi, '');
  html = html.replace(/\s*<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/gi, '');

  // Remove any existing manifest link(s) so there is strictly one manifest per page
  html = html.replace(/\s*<link\s+rel="manifest"[^>]*\/?>/gi, '');

  // Replace title, description, theme-color, apple meta, and icons
  html = html.replace(/<title>[^<]*<\/title>/i, `<title>${spec.name}</title>`);
  html = html.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="description" content="${spec.description}" />`
  );
  html = html.replace(
    /<meta\s+name="theme-color"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="theme-color" content="${spec.themeColor}" />`
  );
  html = html.replace(
    /<meta\s+name="apple-mobile-web-app-title"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="apple-mobile-web-app-title" content="${spec.shortName}" />`
  );
  html = html.replace(
    /<link\s+rel="apple-touch-icon"[^>]*\/?>/i,
    `<link rel="apple-touch-icon" href="/disguise/${id}/apple-touch-icon.png" />`
  );
  html = html.replace(/\s*<link\s+rel="shortcut\s+icon"[^>]*\/?>/gi, '');
  html = html.replace(/\s*<link\s+rel="icon"[^>]*\/?>/gi, '');

  // Inject robots noindex/nofollow, disguise icon, disguise manifest, and synchronous localStorage boot script
  const injectedHead = `    <meta name="robots" content="noindex, nofollow" />
    <link rel="icon" type="image/png" href="/disguise/${id}/icon-192.png" />
    <link rel="manifest" href="/manifest-${id}.webmanifest" />
    <script>(function(){try{localStorage.setItem('tria_br_app_disguise_v1','${id}');}catch(e){}document.documentElement.style.backgroundColor='${spec.themeColor}';})();</script>`;
  html = html.replace('</head>', `${injectedHead}\n  </head>`);

  // Ensure very first painted body frame matches the disguise neutral theme color
  html = html.replace(
    /<body([^>]*)>/i,
    `<body$1 style="background-color:${spec.themeColor}">`
  );

  return html;
}

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['favicon.ico', 'favicon-48x48.png', 'favicon-96x96.png', 'icon.svg', 'apple-touch-icon.png', 'pwa-192x192.png', 'pwa-512x512.png', 'pwa-maskable-512x512.png'],
        manifest: {
          id: '/',
          name: 'Trisal Brasil',
          short_name: 'Trisal',
          description: 'Conexões consensuais para casais, singles e trisais no Brasil com verificação, discrição e avaliações reais de segurança.',
          theme_color: '#090A0D',
          background_color: '#090A0D',
          display: 'standalone',
          orientation: 'portrait',
          lang: 'pt-BR',
          start_url: '/',
          scope: '/',
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          skipWaiting: true,
          clientsClaim: true,
          cleanupOutdatedCaches: true,
          maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
          navigateFallbackDenylist: [/^\/d\//, /^\/manifest-.*\.webmanifest$/],
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
          globIgnores: ['**/kit-instagram/**', '**/src/assets/**'],
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: true,
          type: 'module',
        },
      }),
      // Generates the 5 standalone disguised PWA entry HTMLs (/d/*.html) from the
      // compiled index.html so hashed JS/CSS always match, zero redirects occur,
      // and the default Trisal Brasil index.html / manifest remain untouched.
      {
        name: 'generate-disguise-pages',
        configureServer(server) {
          server.middlewares.use(async (req, res, next) => {
            const rawUrl = (req.url || '').split('?')[0];
            const match = rawUrl.match(/^\/d\/(calculadora|notas|clima|treino|compras)\.html$/);
            if (!match) {
              next();
              return;
            }
            const id = match[1] as DisguiseKey;
            try {
              const template = fs.readFileSync(path.resolve(__dirname, 'index.html'), 'utf-8');
              const transformed = await server.transformIndexHtml(rawUrl, template);
              const disguised = buildDisguisedHtml(transformed, id);
              res.statusCode = 200;
              res.setHeader('Content-Type', 'text/html; charset=utf-8');
              res.setHeader('X-Robots-Tag', 'noindex, nofollow');
              res.end(disguised);
            } catch (err) {
              next(err as Error);
            }
          });
        },
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const baseIndexPath = path.resolve(distDir, 'index.html');
          if (!fs.existsSync(baseIndexPath)) {
            return;
          }
          const baseHtml = fs.readFileSync(baseIndexPath, 'utf-8');
          const outDir = path.resolve(distDir, 'd');
          fs.mkdirSync(outDir, {recursive: true});
          (Object.keys(DISGUISE_HTML_SPECS) as DisguiseKey[]).forEach((id) => {
            fs.writeFileSync(
              path.resolve(outDir, `${id}.html`),
              buildDisguisedHtml(baseHtml, id),
              'utf-8'
            );
          });
        },
      },
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules/@supabase/')) return 'vendor-supabase';
            if (id.includes('node_modules/lucide-react/')) return 'vendor-icons';
            if (id.includes('node_modules/react-dom/') || id.includes('node_modules/react/')) {
              return 'vendor-react';
            }
          },
        },
      },
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});

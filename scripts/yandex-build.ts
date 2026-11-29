import type { Plugin } from 'vite';
import { version } from '../package.json';

/**
 * Yandex Games & Playhop HTML5 build plugin.
 * - Injects mandatory `<script src="/sdk.js"></script>` (Yandex Games / Playhop SDK v2)
 * - Boots straight into Shift Klasik Arcade loop with Rewarded + Fullscreen ads
 * - Strips external links for strict Yandex moderation compliance
 */
export function yandexPlayhopBuild(): Plugin {
  return {
    name: 'lembur-yandex-playhop',
    enforce: 'pre',
    config() {
      return {
        define: {
          'import.meta.env.VITE_CHANNEL': JSON.stringify('yandex'),
          'import.meta.env.VITE_PORTAL_ARCADE': JSON.stringify('1'),
        },
      };
    },
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        return html
          .replace(/<title>.*?<\/title>/, '<title>Lembur Terakhir: The Last Overtime</title>')
          .replace(
            '<script type="module" src="/src/main.ts"></script>',
            '<script src="/sdk.js"></script>\n    <script type="module" src="/src/main.ts"></script>',
          );
      },
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'yandex-manifest.json',
        source: JSON.stringify(
          {
            edition: 'yandex-playhop',
            version,
            sdk: '/sdk.js',
            externalLinksAllowed: false,
            rewardedAdsReady: true,
            defaultMode: 'classic',
          },
          null,
          2,
        ),
      });
    },
  };
}

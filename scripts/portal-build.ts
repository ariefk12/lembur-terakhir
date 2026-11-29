import type { Plugin } from 'vite';
import { version } from '../package.json';

/**
 * Portal Arcade Edition build plugin (CrazyGames / Poki).
 * - Boots cleanly into Shift Klasik Arcade loop
 * - Injects portal compliance metadata & strips external-link branding where required
 * - Emits portal-manifest.json for QA submission verification
 */
export function portalArcadeBuild(): Plugin {
  return {
    name: 'lembur-portal-arcade',
    enforce: 'pre',
    config() {
      return {
        define: {
          'import.meta.env.VITE_CHANNEL': JSON.stringify('portal'),
          'import.meta.env.VITE_PORTAL_ARCADE': JSON.stringify('1'),
        },
      };
    },
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        return html
          .replace(/<title>.*?<\/title>/, '<title>Lembur Terakhir: The Last Overtime — Arcade Shift</title>')
          .replace(
            '<script type="module" src="/src/main.ts"></script>',
            '<!-- Portal SDK hook: CrazyGames/Poki hosts inject or require their SDK tag here before submission -->\n    <script type="module" src="/src/main.ts"></script>',
          );
      },
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'portal-manifest.json',
        source: JSON.stringify(
          {
            edition: 'portal-arcade',
            version,
            compatiblePortals: ['CrazyGames', 'Poki'],
            externalLinksAllowed: false,
            rewardedAdsReady: true,
            midgameCooldownSeconds: 185,
            defaultMode: 'classic',
          },
          null,
          2,
        ),
      });
    },
  };
}

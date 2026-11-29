import { defineConfig } from 'vite';
import { offlineBuild } from './scripts/offline-build';
import { publicDemoBuild } from './scripts/public-demo-build';
import { portalArcadeBuild } from './scripts/portal-build';

export default defineConfig(({ mode }) => {
  const outDir =
    mode === 'demo'
      ? 'dist-demo'
      : mode === 'portal'
        ? 'dist-portal'
        : mode === 'android'
          ? 'dist-android'
          : 'dist';
  return {
    base: './',
    define:
      mode === 'android'
        ? { 'import.meta.env.VITE_CHANNEL': JSON.stringify('android') }
        : undefined,
    plugins: [
      ...(mode === 'demo' ? [publicDemoBuild()] : []),
      ...(mode === 'portal' ? [portalArcadeBuild()] : []),
      offlineBuild(),
    ],
    server: {
      host: '127.0.0.1',
    },
    preview: {
      host: '127.0.0.1',
      port: 4173,
    },
    build: {
      outDir,
      chunkSizeWarningLimit: 1000,
      rollupOptions: {
        output: {
          manualChunks: {
            three: ['three'],
          },
        },
      },
    },
  };
});

import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';

// `vite build --mode artifact` makes a build for hosting as a claude.ai artifact:
// Phaser loads from its CDN and the pixel font from Google Fonts, so only our own code ships.
const PHASER_CDN = 'https://cdn.jsdelivr.net/npm/phaser@4.3.0/dist/phaser.min.js';
const FONT_CSS = 'https://fonts.googleapis.com/css2?family=Press+Start+2P&display=block';

const artifactHtml = (): Plugin => ({
  name: 'artifact-html',
  transformIndexHtml: {
    order: 'pre',
    handler: (html) =>
      html.replace(
        '</head>',
        `    <link rel="stylesheet" href="${FONT_CSS}" />\n    <script src="${PHASER_CDN}"></script>\n  </head>`,
      ),
  },
});

export default defineConfig(({ mode }) => {
  const artifact = mode === 'artifact';
  const local = (p: string) => fileURLToPath(new URL(p, import.meta.url));
  return {
    base: './',
    plugins: artifact ? [artifactHtml()] : [],
    resolve: artifact
      ? {
          alias: [
            { find: /^phaser$/, replacement: local('./src/artifact/phaser-global.ts') },
            { find: '@fontsource/press-start-2p/400.css', replacement: local('./src/artifact/empty.css') },
          ],
        }
      : undefined,
    build: {
      target: 'es2022',
      chunkSizeWarningLimit: 2000,
      outDir: artifact ? 'dist-artifact' : 'dist',
    },
  };
});

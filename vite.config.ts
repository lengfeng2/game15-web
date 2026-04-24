import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve, dirname } from 'path';
import { existsSync, mkdirSync, copyFileSync, readdirSync, lstatSync, rmSync, renameSync } from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const publicDir = resolve(__dirname, 'public');
const outDir = resolve(__dirname, 'dist');

function copyDirectory(src: string, dest: string): void {
  if (!existsSync(dest)) {
    mkdirSync(dest, { recursive: true });
  }

  const entries = readdirSync(src);
  entries.forEach(entry => {
    const srcPath = resolve(src, entry);
    const destPath = resolve(dest, entry);
    const stat = lstatSync(srcPath);

    if (stat.isDirectory()) {
      copyDirectory(srcPath, destPath);
    } else {
      copyFileSync(srcPath, destPath);
    }
  });
}

function fixHtmlPaths() {
  const srcPopupHtml = resolve(outDir, 'src', 'popup', 'index.html');
  const srcOptionsHtml = resolve(outDir, 'src', 'options', 'index.html');
  const destPopupHtml = resolve(outDir, 'popup', 'index.html');
  const destOptionsHtml = resolve(outDir, 'options', 'index.html');
  const srcDir = resolve(outDir, 'src');

  if (existsSync(srcPopupHtml)) {
    if (!existsSync(resolve(outDir, 'popup'))) {
      mkdirSync(resolve(outDir, 'popup'), { recursive: true });
    }
    copyFileSync(srcPopupHtml, destPopupHtml);
  }

  if (existsSync(srcOptionsHtml)) {
    if (!existsSync(resolve(outDir, 'options'))) {
      mkdirSync(resolve(outDir, 'options'), { recursive: true });
    }
    copyFileSync(srcOptionsHtml, destOptionsHtml);
  }

  if (existsSync(srcDir)) {
    rmSync(srcDir, { recursive: true, force: true });
  }
}

function copyExtensionFiles() {
  return {
    name: 'copy-extension-files',
    closeBundle() {
      if (!existsSync(outDir)) {
        mkdirSync(outDir, { recursive: true });
      }

      if (existsSync(publicDir)) {
        copyDirectory(publicDir, outDir);
      }

      fixHtmlPaths();
    },
  };
}

export default defineConfig({
  plugins: [react(), copyExtensionFiles()],
  build: {
    outDir,
    rollupOptions: {
      input: {
        background: resolve(__dirname, 'src/background/index.ts'),
        content: resolve(__dirname, 'src/content/index.tsx'),
        popup: resolve(__dirname, 'src/popup/index.html'),
        options: resolve(__dirname, 'src/options/index.html'),
      },
      output: {
        entryFileNames: '[name]/index.js',
        chunkFileNames: 'chunks/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash][extname]',
      },
    },
  },
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
    },
  },
});

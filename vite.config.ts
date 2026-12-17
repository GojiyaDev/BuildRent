import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Vite config runs in Node, where GITHUB_REPOSITORY is set during GitHub Actions.
declare const process: { env: Record<string, string | undefined> };

// On GitHub Pages the site lives under /<repository-name>/.
// For a <user>.github.io repository the site stays at the root.
const repository = process.env.GITHUB_REPOSITORY?.split('/')[1] ?? '';
const base = repository && !repository.endsWith('.github.io') ? `/${repository}/` : '/';

export default defineConfig({
  base,
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 5173,
  },
  preview: {
    host: '127.0.0.1',
    port: 4173,
  },
});

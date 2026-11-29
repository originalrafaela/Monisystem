import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
const local = (path: string) => fileURLToPath(new URL(path, import.meta.url));
export default defineConfig({
  resolve: { alias: { 'react-native': 'react-native-web', 'expo-router': local('./src/adapters/router.tsx') } },
  server: { host: '127.0.0.1', port: 4173, strictPort: true, fs: { strict: true, allow: [local('.')] } },
  preview: { host: '127.0.0.1', port: 4173, strictPort: true },
  plugins: [{ name: 'loopback-only', configureServer(server) {
    if (server.config.server.host !== '127.0.0.1') throw new Error('A prévia exige host 127.0.0.1');
  }, configurePreviewServer(server) {
    if (server.config.preview.host !== '127.0.0.1') throw new Error('A prévia exige host 127.0.0.1');
  } }],
});

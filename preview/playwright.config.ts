import { defineConfig } from '@playwright/test';
export default defineConfig({ testDir: './tests', testMatch: '*.spec.ts', use: { baseURL: 'http://127.0.0.1:4173', browserName: 'firefox', headless: true }, webServer: { command: 'npm run dev', url: 'http://127.0.0.1:4173', reuseExistingServer: true }, reporter: 'list' });

import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000,
  retries: 0,
  // software WebGL (SwiftShader) is CPU-bound; more workers starve each other and time out
  workers: 2,
  reporter: [['line']],
  use: {
    baseURL: 'http://localhost:5198',
    viewport: { width: 1280, height: 720 },
    launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] },
  },
  webServer: {
    command: 'npm run build && npm run preview',
    url: 'http://localhost:5198',
    reuseExistingServer: false,
    timeout: 120_000,
  },
});

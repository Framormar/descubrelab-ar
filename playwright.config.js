import { defineConfig, devices } from '@playwright/test';
const linuxCI = Boolean(process.env.CI) && process.platform === 'linux';
export default defineConfig({
  testDir: './tests/browser',
  fullyParallel: false,
  workers: 1,
  timeout: 45000,
  expect: { timeout: 10000 },
  reporter: [['list'], ['html', { open:'never' }]],
  use: { baseURL:'http://127.0.0.1:4173', trace:'retain-on-failure', screenshot:'only-on-failure' },
  webServer: { command:'node scripts/serve.mjs', url:'http://127.0.0.1:4173', reuseExistingServer:!process.env.CI },
  projects: [
    { name:'chromium', use:{ ...devices['Desktop Chrome'], viewport:{ width:1440, height:1050 }, launchOptions:{ args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] } } },
    { name:'firefox', use:{ ...devices['Desktop Firefox'], viewport:{ width:1366, height:1000 }, headless:!linuxCI, launchOptions:{ firefoxUserPrefs:{ 'webgl.force-enabled':true, 'gfx.webrender.all':true, 'gfx.webrender.software':true } } } },
    { name:'webkit-mobile', use:{ ...devices['iPhone 13'] } }
  ]
});

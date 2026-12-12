import { once } from 'node:events';
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const probe = createServer();
probe.listen(0, '127.0.0.1');
await once(probe, 'listening');
const { port } = probe.address();
await new Promise(resolve => probe.close(resolve));

const server = spawn(process.execPath, ['serve.ts', '--port', String(port)], {
  cwd: root, stdio: ['ignore', 'pipe', 'inherit'],
});
let browser;
try {
  await Promise.race([
    once(server.stdout, 'data'),
    once(server, 'exit').then(([code]) => { throw new Error('Static server exited with ' + code); }),
  ]);
  browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const origin = 'http://127.0.0.1:' + port;
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('request', request => {
    if (!request.url().startsWith(origin + '/') && !request.url().startsWith('data:')) {
      errors.push('Unexpected request to ' + request.url());
    }
  });
  await mkdir(root + 'screenshots', { recursive: true });
  for (const [i, mode] of ['cover', 'play', 'map', 'end'].entries()) {
    await page.goto(origin + '/?shot=' + mode + '&seed=1');
    await page.locator('canvas[data-ready]').waitFor();
    let bytes;
    for (const quality of [88, 82, 74, 64, 50, 38]) {
      bytes = await page.screenshot({ type: 'jpeg', quality });
      if (bytes.length <= 256 * 1024) break;
    }
    if (bytes.length > 256 * 1024) throw new Error(mode + ' exceeds 256 KiB');
    if (errors.length) throw new Error(errors.join('\n'));
    const name = (i + 1) + '-' + mode + '.jpg';
    await writeFile(root + 'screenshots/' + name, bytes);
    console.log(name + ' ' + bytes.length + ' bytes');
  }
} finally {
  await browser?.close();
  server.kill();
}

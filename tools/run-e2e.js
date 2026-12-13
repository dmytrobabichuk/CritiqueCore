import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmdirSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

function checkPort(port) {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.once('error', () => reject(new Error(`Порт ${port} зайнятий або недоступний.`)));
    server.listen(port, '127.0.0.1', () => server.close(resolve));
  });
}

await Promise.all([checkPort(3109), checkPort(5199)]);
const directory = mkdtempSync(join(tmpdir(), 'critiquecore-e2e-'));
try {
  // Кожен прогін має окрему базу. Дані звичайного застосунку залишаються в server/data.
  const result = spawnSync(process.execPath, [process.env.npm_execpath, 'run', 'test:e2e:stack'], {
    stdio: 'inherit',
    env: {
      ...process.env,
      PORT: '3109',
      DATA_FILE: join(directory, 'db.json'),
      APP_ORIGINS: 'http://127.0.0.1:5199',
      API_PROXY_TARGET: 'http://127.0.0.1:3109',
      VITE_API_URL: '/api',
      COOKIE_SECURE: 'false',
      WAIT_ON_TIMEOUT: '30000',
    },
  });
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
} finally {
  rmSync(join(directory, 'db.json'), { force: true });
  rmSync(join(directory, 'db.json.tmp'), { force: true });
  rmdirSync(directory);
}

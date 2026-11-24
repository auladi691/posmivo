const path = require('node:path');
const appRoot = process.env.POSMIVO_APP_ROOT || __dirname;

module.exports = {
  apps: [
    {
      name: 'posmivo-api',
      cwd: path.join(appRoot, 'apps/api'),
      script: 'node',
      args: '--env-file=../../.env dist/server.js',
      exec_mode: 'fork',
      instances: 1,
      autorestart: true,
      env: {
        NODE_ENV: 'production',
        API_HOST: '127.0.0.1',
        API_PORT: '4000',
      },
    },
    {
      name: 'posmivo-web',
      cwd: path.join(appRoot, 'apps/web'),
      script: 'node_modules/next/dist/bin/next',
      args: 'start -p 3000 -H 0.0.0.0',
      exec_mode: 'fork',
      instances: 1,
      autorestart: true,
      env: {
        NODE_ENV: 'production',
        PORT: '3000',
        NEXT_DIST_DIR: process.env.NEXT_DIST_DIR || '.next',
        API_URL: 'http://127.0.0.1:4000',
        WEB_ORIGIN:
          process.env.WEB_ORIGIN || 'https://posmivo.style.dev',
      },
    },
  ],
};

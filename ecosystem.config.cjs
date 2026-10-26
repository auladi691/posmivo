module.exports = {
  apps: [
    {
      name: 'halmit-api',
      cwd: '/data/home/pos/apps/api',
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
      name: 'halmit-web',
      cwd: '/data/home/pos/apps/web',
      script: 'node_modules/next/dist/bin/next',
      args: 'start -p 3000 -H 0.0.0.0',
      exec_mode: 'fork',
      instances: 1,
      autorestart: true,
      env: {
        NODE_ENV: 'production',
        PORT: '3000',
        API_URL: 'http://127.0.0.1:4000',
        WEB_ORIGIN:
          'https://3000-agqxr64567a2lmwjqziamjsf44.instabox.tech',
      },
    },
  ],
};

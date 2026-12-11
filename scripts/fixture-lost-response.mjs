// For scripts/offline-uat-server.ts. Drop only the first successful sale response.
import http from 'node:http';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const fixture = JSON.parse(readFileSync('/tmp/posmivo-offline-uat-private.json', 'utf8'));
assert.match(fixture.database, /^pos_offline_uat_[a-f0-9]{32}$/);
let dropped = false;
http.createServer((req, res) => {
  const upstream = http.request({ hostname: '127.0.0.1', port: 4101, path: req.url,
    method: req.method, headers: req.headers }, (reply) => {
    if (req.method === 'POST' && ['/v1/sales', '/v1/offline/replay'].includes(req.url) && reply.statusCode === 200) {
      console.log(req.url, 'response', dropped ? 'forwarded' : 'dropped');
      if (!dropped) {
        dropped = true;
        reply.resume();
        res.destroy();
        return;
      }
    }
    res.writeHead(reply.statusCode, reply.headers);
    reply.pipe(res);
  });
  upstream.on('error', () => { res.writeHead(503); res.end(); });
  req.pipe(upstream);
}).listen(4111, '127.0.0.1');

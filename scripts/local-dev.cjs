const fs = require('fs');
const http = require('http');
const path = require('path');

const root = path.join(__dirname, '..');
const publicRoot = path.join(root, 'public');
const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || '127.0.0.1';

loadEnvLocal();

const apiRoutes = [
  { method: 'GET', pattern: /^\/api\/config$/, handler: 'api/config.js' },
  { method: '*', pattern: /^\/api\/settings$/, handler: 'api/config.js', query: () => ({ settings: '1' }) },
  { method: 'GET', pattern: /^\/api\/menu$/, handler: 'api/menu/index.js' },
  { method: 'POST', pattern: /^\/api\/menu$/, handler: 'api/menu/index.js' },
  { method: 'PATCH', pattern: /^\/api\/menu$/, handler: 'api/menu/index.js' },
  { method: 'DELETE', pattern: /^\/api\/menu$/, handler: 'api/menu/index.js' },
  { method: '*', pattern: /^\/api\/menu-reset$/, handler: 'api/menu-reset.js' },
  { method: '*', pattern: /^\/api\/menu\/([^/]+)$/, handler: 'api/menu/[id].js', query: match => ({ id: decodeURIComponent(match[1]) }) },
  { method: '*', pattern: /^\/api\/reviews$/, handler: 'api/reviews/index.js' },
  { method: '*', pattern: /^\/api\/bookings$/, handler: 'api/bookings/index.js' },
  { method: '*', pattern: /^\/api\/auth\/login$/, handler: 'api/auth/login.js' },
  { method: '*', pattern: /^\/api\/auth\/logout$/, handler: 'api/auth/logout.js' },
  { method: '*', pattern: /^\/api\/auth\/me$/, handler: 'api/auth/me.js' },
  { method: '*', pattern: /^\/api\/auth\/register$/, handler: 'api/auth/register.js' },
  { method: '*', pattern: /^\/api\/users\/favorites$/, handler: 'api/users/favorites.js' },
  { method: '*', pattern: /^\/api\/users\/profile$/, handler: 'api/users/profile.js' }
];

const server = http.createServer((req, res) => {
  const parsed = new URL(req.url, `http://${host}:${port}`);
  const route = findApiRoute(req.method, parsed.pathname);

  if (route) {
    req.query = {
      ...Object.fromEntries(parsed.searchParams.entries()),
      ...(route.query ? route.query(route.match) : {})
    };
    return route.handler(req, res);
  }

  return serveStatic(parsed.pathname, res);
});

server.listen(port, host, () => {
  console.log(`Local app server listening on http://${host}:${port}`);
});

function findApiRoute(method, pathname) {
  for (const route of apiRoutes) {
    if (route.method !== '*' && route.method !== method) continue;
    const match = pathname.match(route.pattern);
    if (!match) continue;
    return {
      match,
      query: route.query,
      handler: require(path.join(root, route.handler))
    };
  }
  return null;
}

function serveStatic(pathname, res) {
  const relativePath = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  let filePath = path.normalize(path.join(publicRoot, relativePath));

  if (!filePath.startsWith(publicRoot)) {
    res.writeHead(403, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
    filePath = path.join(filePath, 'index.html');
  }

  if (!filePath.startsWith(publicRoot) || !fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('Not found');
    return;
  }

  res.writeHead(200, { 'content-type': contentType(filePath) });
  fs.createReadStream(filePath).pipe(res);
}

function contentType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  return {
    '.css': 'text/css; charset=utf-8',
    '.html': 'text/html; charset=utf-8',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.avif': 'image/avif',
    '.js': 'text/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.svg': 'image/svg+xml; charset=utf-8',
    '.txt': 'text/plain; charset=utf-8',
    '.xml': 'application/xml; charset=utf-8',
    '.webp': 'image/webp'
  }[ext] || 'application/octet-stream';
}

function loadEnvLocal() {
  const envPath = path.join(root, '.env.local');
  if (!fs.existsSync(envPath)) return;

  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    if (!line || line.trim().startsWith('#') || !line.includes('=')) continue;
    const [key, ...rest] = line.split('=');
    const name = key.trim();
    if (!process.env[name]) process.env[name] = rest.join('=').trim();
  }
}

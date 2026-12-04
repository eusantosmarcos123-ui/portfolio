const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3000;
const BASE_DIR = __dirname;
const AUTH_STORE_FILE = path.join(BASE_DIR, '.marcos-admin-store.json');

const MIME_TYPES = {
  '.html': 'text/html; charset=UTF-8',
  '.css': 'text/css',
  '.js': 'application/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json'
};

function readAuthStore() {
  try {
    if (fs.existsSync(AUTH_STORE_FILE)) {
      return JSON.parse(fs.readFileSync(AUTH_STORE_FILE, 'utf8'));
    }
  } catch (e) {}
  return null;
}

function writeAuthStore(payload) {
  fs.writeFileSync(AUTH_STORE_FILE, JSON.stringify(payload, null, 2), 'utf8');
}

const server = http.createServer((req, res) => {
  let reqPath = req.url.split('?')[0];

  // API local para persistir credenciais criptografadas entre sessões e recarregamentos
  if (reqPath === '/api/admin-auth') {
    if (req.method === 'GET') {
      const store = readAuthStore();
      res.writeHead(200, { 'Content-Type': 'application/json; charset=UTF-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(store || { row: null, configured: false }));
      return;
    }

    if (req.method === 'POST') {
      let body = '';
      req.on('data', chunk => {
        body += chunk;
        if (body.length > 65536) req.destroy();
      });
      req.on('end', () => {
        try {
          const parsed = JSON.parse(body || '{}');
          if (parsed && parsed.row && parsed.row.username === 'marcos') {
            const existing = readAuthStore() || {};
            writeAuthStore({
              ...existing,
              row: parsed.row,
              configured: Boolean(parsed.configured),
              saved_at: new Date().toISOString()
            });
          }
          res.writeHead(200, { 'Content-Type': 'application/json; charset=UTF-8' });
          res.end(JSON.stringify({ ok: true }));
        } catch (err) {
          res.writeHead(400, { 'Content-Type': 'application/json; charset=UTF-8' });
          res.end(JSON.stringify({ ok: false }));
        }
      });
      return;
    }

    if (req.method === 'DELETE') {
      try {
        if (fs.existsSync(AUTH_STORE_FILE)) {
          fs.unlinkSync(AUTH_STORE_FILE);
        }
        res.writeHead(200, { 'Content-Type': 'application/json; charset=UTF-8' });
        res.end(JSON.stringify({ ok: true }));
      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'application/json; charset=UTF-8' });
        res.end(JSON.stringify({ ok: false }));
      }
      return;
    }
  }

  // API local para persistir habilitação da estrutura da foto entre recarregamentos
  if (reqPath === '/api/admin-prefs') {
    if (req.method === 'GET') {
      const store = readAuthStore() || {};
      res.writeHead(200, { 'Content-Type': 'application/json; charset=UTF-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify({ estrutura_foto_habilitada: Boolean(store.estrutura_foto_habilitada) }));
      return;
    }

    if (req.method === 'POST') {
      let body = '';
      req.on('data', chunk => {
        body += chunk;
        if (body.length > 4096) req.destroy();
      });
      req.on('end', () => {
        try {
          const parsed = JSON.parse(body || '{}');
          const existing = readAuthStore() || {};
          writeAuthStore({
            ...existing,
            estrutura_foto_habilitada: Boolean(parsed.estrutura_foto_habilitada),
            prefs_updated_at: new Date().toISOString()
          });
          res.writeHead(200, { 'Content-Type': 'application/json; charset=UTF-8' });
          res.end(JSON.stringify({ ok: true }));
        } catch (err) {
          res.writeHead(400, { 'Content-Type': 'application/json; charset=UTF-8' });
          res.end(JSON.stringify({ ok: false }));
        }
      });
      return;
    }
  }

  // Tratar rotas amigáveis com portifolio-marcos
  if (reqPath === '/' || reqPath === '/portifolio-marcos' || reqPath === '/portifolio-marcos/') {
    reqPath = '/index.html';
  } else if (reqPath.startsWith('/portifolio-marcos/')) {
    reqPath = reqPath.replace('/portifolio-marcos', '');
  } else if (reqPath === '/admin') {
    reqPath = '/admin.html';
  }

  const safePath = path.normalize(reqPath).replace(/^(\.\.[/\\])+/, '');
  const filePath = path.join(BASE_DIR, safePath);

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/html; charset=UTF-8' });
      res.end('<h1>404 - Arquivo não encontrado no Portfólio</h1>');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    res.writeHead(200, { 'Content-Type': contentType });
    fs.createReadStream(filePath).pipe(res);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`\n======================================================`);
  console.log(`🚀 SERVIDOR DO PORTFÓLIO ATIVO!`);
  console.log(`🌐 Acesse no seu navegador:`);
  console.log(`   👉 http://localhost:${PORT}`);
  console.log(`   👉 http://localhost:${PORT}/portifolio-marcos`);
  console.log(`======================================================\n`);
});

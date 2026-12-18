// Local dev server: serves public/ and maps /api/* to the serverless handlers.
const http = require('http');
const fs = require('fs');
const path = require('path');

const PUB = path.join(__dirname, '..', 'public');
const MIME = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.pdf': 'application/pdf', '.svg': 'image/svg+xml' };

function loadHandler(name) {
  const p = path.join(__dirname, '..', 'api', name + '.js');
  delete require.cache[require.resolve(p)];
  return require(p);
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname.startsWith('/api/')) {
    const name = url.pathname.slice(5).split('/')[0];
    try {
      const handler = loadHandler(name);
      await handler(req, res);
    } catch (e) {
      res.statusCode = 500; res.end(JSON.stringify({ error: String(e && e.message || e) }));
    }
    return;
  }
  let file = path.join(PUB, url.pathname === '/' ? 'index.html' : url.pathname);
  if (!file.startsWith(PUB) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(PUB, 'index.html');
  res.setHeader('Content-Type', MIME[path.extname(file)] || 'application/octet-stream');
  fs.createReadStream(file).pipe(res);
});

const PORT = process.env.PORT || 4173;
server.listen(PORT, () => console.log('Local server: http://localhost:' + PORT));

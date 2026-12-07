// Tiny dependency-free server: serves /public and stores orders in orders.json
const http = require('http'), fs = require('fs'), path = require('path');
const PORT = process.env.PORT || 3000, PUB = path.join(__dirname, 'public'), DB = path.join(__dirname, 'orders.json');
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' };
const read = () => { try { return JSON.parse(fs.readFileSync(DB)); } catch { return []; } };

http.createServer((req, res) => {
  if (req.url === '/api/orders' && req.method === 'POST') {
    let body = '';
    req.on('data', c => body += c);
    req.on('end', () => {
      const orders = read();
      orders.push({ ...JSON.parse(body), time: new Date().toISOString() });
      fs.writeFileSync(DB, JSON.stringify(orders, null, 2));
      console.log('New order #' + orders[orders.length - 1].number);
      res.writeHead(201).end('ok');
    });
    return;
  }
  if (req.url === '/api/orders') {          // kitchen view: open /api/orders in browser
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify(read(), null, 2));
  }
  const file = path.join(PUB, req.url === '/' ? 'index.html' : req.url);
  if (!file.startsWith(PUB) || !fs.existsSync(file)) return res.writeHead(404).end('Not found');
  res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'text/plain' });
  fs.createReadStream(file).pipe(res);
}).listen(PORT, () => console.log('Café voice assistant running at http://localhost:' + PORT));

'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');

const LOG_FILE = path.resolve(process.env.LOG_FILE || 'scrap.log');
const PORT = parseInt(process.env.LOG_PORT || '8080', 10);

function startLogServer() {
  http.createServer((req, res) => {
    if (req.url !== '/') { res.writeHead(404); res.end(); return; }
    fs.readFile(LOG_FILE, 'utf8', (err, data) => {
      if (err) { res.writeHead(200, { 'Content-Type': 'text/plain' }); res.end('No log yet.\n'); return; }
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(data);
    });
  }).listen(PORT, () => console.log(`Log server on port ${PORT}`));
}

module.exports = { startLogServer };

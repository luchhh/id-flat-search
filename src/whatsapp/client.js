'use strict';
const path = require('path');
const fs = require('fs');
const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');

let _client = null;

function cleanupSingletonLocks(dataPath) {
  const sessionDir = path.resolve(dataPath, 'session');
  for (const name of ['SingletonLock', 'SingletonSocket', 'SingletonCookie']) {
    try { fs.rmSync(path.join(sessionDir, name)); } catch {}
  }
}

async function getWhatsAppClient() {
  if (_client) return _client;

  const dataPath = '.wwebjs_auth';
  cleanupSingletonLocks(dataPath);

  _client = new Client({
    authStrategy: new LocalAuth({ dataPath }),
    puppeteer: {
      headless: true,
      executablePath: process.env.PUPPETEER_EXECUTABLE_PATH,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
    },
  });

  _client.on('qr', qr => {
    console.log('Scan this QR code to authenticate:');
    qrcode.generate(qr, { small: true });
  });

  _client.on('ready', () => console.log('WhatsApp client ready'));
  _client.on('auth_failure', msg => console.error('WhatsApp auth failed:', msg));
  _client.on('disconnected', () => { _client = null; });

  await _client.initialize();
  return _client;
}

module.exports = { getWhatsAppClient };

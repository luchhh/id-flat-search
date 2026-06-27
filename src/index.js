'use strict';
require('dotenv').config();
const { validateConfig, WHATSAPP_SELF_NUMBER, POLL_INTERVAL_MS } = require('./config');
const { getWhatsAppClient } = require('./whatsapp/client');
const { startPoller } = require('./poller');
const { startLogServer } = require('./logserver');

async function main() {
  validateConfig();
  startLogServer();
  console.log('Starting Idealista monitor...');
  const waClient = await getWhatsAppClient();
  startPoller(waClient, WHATSAPP_SELF_NUMBER, POLL_INTERVAL_MS);
}

main().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});

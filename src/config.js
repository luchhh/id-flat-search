'use strict';
require('dotenv').config();

const SEARCH_URL = process.env.SEARCH_URL ||
  'https://www.idealista.com/areas/alquiler-viviendas/con-precio-hasta_1100,alquiler-de-larga-temporada/?shape=((i_v{FkigLq|@erAeBeXtJkLsa@yJ_d@ki@zuAmsB~~BdkDqQrVcY|b@ol@r{@))';

const WHATSAPP_SELF_NUMBER = process.env.WHATSAPP_SELF_NUMBER;
const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;
const DATADOME_COOKIE = process.env.DATADOME_COOKIE || null;
const POLL_INTERVAL_MS = parseInt(process.env.POLL_INTERVAL_MS || '60000', 10);
const DATA_DIR = process.env.DATA_DIR || './data';

function validateConfig() {
  if (!ANTHROPIC_API_KEY) throw new Error('ANTHROPIC_API_KEY is required');
  if (!WHATSAPP_SELF_NUMBER) throw new Error('WHATSAPP_SELF_NUMBER is required');
}

module.exports = { SEARCH_URL, WHATSAPP_SELF_NUMBER, ANTHROPIC_API_KEY, DATADOME_COOKIE, POLL_INTERVAL_MS, DATA_DIR, validateConfig };

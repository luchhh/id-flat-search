'use strict';
const puppeteer = require('puppeteer-extra');
const StealthPlugin = require('puppeteer-extra-plugin-stealth');
const { DATADOME_COOKIE } = require('../config');

puppeteer.use(StealthPlugin());

let _browser = null;

const CHROME_PATH = process.env.PUPPETEER_EXECUTABLE_PATH ||
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

async function getBrowser() {
  if (_browser) return _browser;
  _browser = await puppeteer.launch({
    headless: true,
    executablePath: CHROME_PATH,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--window-size=1280,800',
      '--lang=es',
    ],
  });
  _browser.on('disconnected', () => { _browser = null; });
  return _browser;
}

async function newPage() {
  const browser = await getBrowser();
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 800 });
  await page.setExtraHTTPHeaders({ 'Accept-Language': 'es-ES,es;q=0.9,en;q=0.8' });

  if (DATADOME_COOKIE) {
    await page.setCookie({
      name: 'datadome',
      value: DATADOME_COOKIE,
      domain: '.idealista.com',
      path: '/',
      httpOnly: true,
      secure: true,
      sameSite: 'Lax',
    });
  }

  return page;
}

async function closeBrowser() {
  if (_browser) {
    await _browser.close();
    _browser = null;
  }
}

module.exports = { getBrowser, newPage, closeBrowser };

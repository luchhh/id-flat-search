'use strict';
const { newPage } = require('./browser');
const { SEARCH_URL } = require('../config');

function parsePrice(text) {
  if (!text) return null;
  const m = text.replace(/\./g, '').match(/(\d+)/);
  return m ? parseInt(m[1], 10) : null;
}

function parseSize(text) {
  if (!text) return null;
  const m = text.match(/(\d+)\s*m²/);
  return m ? parseInt(m[1], 10) : null;
}

async function dismissConsent(page) {
  try { await page.click('#didomi-notice-agree-button', { timeout: 3000 }); } catch {}
}

async function scrapeSearch() {
  const page = await newPage();

  try {
    await page.goto(SEARCH_URL, { waitUntil: 'domcontentloaded', timeout: 45000 });
    await dismissConsent(page);
    await page.waitForSelector('article.item', { timeout: 20000 });

    const raw = await page.evaluate(() =>
      Array.from(document.querySelectorAll('article.item')).map(el => {
        const link = el.querySelector('a.item-link');
        return {
          id: el.getAttribute('data-adid') || el.getAttribute('data-element-id') ||
              (link?.getAttribute('href') || '').match(/\/inmueble\/(\d+)\//)?.[1],
          href: link?.getAttribute('href'),
          priceText: el.querySelector('.item-price')?.textContent?.trim(),
          bodyText: el.textContent || '',
          isProfesional: !!el.querySelector('.logo-pro') ||
            /profesional/i.test(el.querySelector('.advertiser-data')?.textContent || ''),
        };
      })
    );

    return raw
      .filter(l => l.id && l.href)
      .map(l => ({
        id: l.id,
        url: l.href.startsWith('http') ? l.href : `https://www.idealista.com${l.href}`,
        price: parsePrice(l.priceText),
        size: parseSize(l.bodyText),
        isProfesional: l.isProfesional,
      }));
  } finally {
    await page.close();
  }
}

module.exports = { scrapeSearch };

'use strict';
const { newPage } = require('./browser');

function parseNum(text) {
  if (!text) return null;
  const m = text.replace(/\./g, '').match(/(\d+)/);
  return m ? parseInt(m[1], 10) : null;
}

async function scrapeListing(url) {
  const page = await newPage();

  try {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
    try { await page.click('#didomi-notice-agree-button', { timeout: 2000 }); } catch {}

    const data = await page.evaluate(() => {
      const priceEl = document.querySelector(
        '.price-features__quantity, .info-data-price, [class*="price-row"] [class*="price"]'
      );
      const priceText = priceEl?.textContent?.trim() || '';

      const featureItems = Array.from(document.querySelectorAll(
        '.details-property_features li, .info-features li, [class*="feature"] li'
      ));
      const sizeText = featureItems.find(el => el.textContent.includes('m²'))?.textContent?.trim() || '';

      const descEl = document.querySelector(
        '#txt-description, .adCommentsLanguage, .comment p, [class*="description"] p'
      );
      const description = descEl?.textContent?.trim() || '';

      const agencyLinkEl = document.querySelector(
        '.professional-name a[href], .advertiser-name a[href], .logo-pro a[href]'
      );
      const agencyUrl = agencyLinkEl?.getAttribute('href') || null;
      const agencyName = document.querySelector(
        '.professional-name, .advertiser-name'
      )?.textContent?.trim() || '';

      const isProfesional = !!document.querySelector('.logo-pro') || agencyName.length > 0;

      return { priceText, sizeText, description, agencyUrl, agencyName, isProfesional };
    });

    return {
      url,
      price: parseNum(data.priceText),
      size: parseNum(data.sizeText),
      description: data.description,
      agencyName: data.agencyName,
      agencyUrl: data.agencyUrl,
      isProfesional: data.isProfesional,
    };
  } finally {
    await page.close();
  }
}

module.exports = { scrapeListing };

'use strict';
const { newPage } = require('./browser');

function extractPhone(text) {
  const m = (text || '').match(/(\+?[\d\s().-]{9,15})/);
  return m ? m[1].trim() : null;
}

async function revealPhone(url) {
  const page = await newPage();

  try {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
    try { await page.click('#didomi-notice-agree-button', { timeout: 2000 }); } catch {}

    const phoneBtn = await page.$('.btn-phone, .js-phone-link, a[data-href*="phone"]');
    if (!phoneBtn) return null;

    await phoneBtn.click();

    try {
      await page.waitForFunction(
        () => {
          const btn = document.querySelector('.btn-phone, .js-phone-link');
          return btn && /\d{6,}/.test(btn.textContent);
        },
        { timeout: 8000 }
      );
    } catch {}

    const phoneText = await page.evaluate(() => {
      const candidates = [
        document.querySelector('.btn-phone'),
        document.querySelector('.js-phone-link'),
        document.querySelector('.telephone'),
        document.querySelector('[class*="phone-number"]'),
      ];
      for (const el of candidates) {
        if (el && /\d{6,}/.test(el.textContent)) return el.textContent.trim();
      }
      return null;
    });

    return extractPhone(phoneText);
  } catch {
    return null;
  } finally {
    await page.close();
  }
}

module.exports = { revealPhone };

'use strict';
const Anthropic = require('@anthropic-ai/sdk');
const { newPage } = require('../scraper/browser');
const { ANTHROPIC_API_KEY } = require('../config');

const client = new Anthropic({ apiKey: ANTHROPIC_API_KEY });

async function fetchPageText(url) {
  const page = await newPage();
  try {
    const fullUrl = url.startsWith('http') ? url : `https://www.idealista.com${url}`;
    await page.goto(fullUrl, { waitUntil: 'domcontentloaded', timeout: 20000 });
    return await page.evaluate(() => document.body.innerText.slice(0, 3000));
  } catch {
    return null;
  } finally {
    await page.close();
  }
}

async function scrapeAgencyWebsite(agencyUrl) {
  if (!agencyUrl) return { phones: [], emails: [], website: null };

  const text = await fetchPageText(agencyUrl);
  if (!text) return { phones: [], emails: [], website: agencyUrl };

  try {
    const msg = await client.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 256,
      messages: [{
        role: 'user',
        content: `Extract contact info from this real estate agency page. Return JSON only, with keys "phones" (array) and "emails" (array). No explanation.

${text}

JSON:`,
      }],
    });

    const raw = msg.content[0].text;
    const json = JSON.parse(raw.match(/\{[\s\S]*\}/)?.[0] || '{}');
    return { phones: json.phones || [], emails: json.emails || [], website: agencyUrl };
  } catch {
    return { phones: [], emails: [], website: agencyUrl };
  }
}

module.exports = { scrapeAgencyWebsite };

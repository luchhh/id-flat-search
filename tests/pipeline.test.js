'use strict';
require('dotenv').config();

const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const { scrapeSearch } = require('../src/scraper/search');
const { scrapeListing } = require('../src/scraper/listing');
const { revealPhone } = require('../src/scraper/phone');
const { inferContactMethod } = require('../src/agent/contact-method');
const { scrapeAgencyWebsite } = require('../src/agent/agency-website');
const { formatMessage } = require('../src/whatsapp/notify');
const { closeBrowser } = require('../src/scraper/browser');

after(async () => { await closeBrowser(); });

test('full pipeline integration', { timeout: 300000 }, async t => {
  let firstListing, detail, phone, contactMethod;

  await t.test('1. scrape search results', async () => {
    const listings = await scrapeSearch();
    assert.ok(listings.length > 0, `Expected at least one listing, got ${listings.length}`);
    firstListing = listings[0];
    assert.ok(firstListing.id, 'Listing must have id');
    assert.ok(firstListing.url, 'Listing must have url');
    assert.ok(firstListing.url.startsWith('https://'), 'URL must be absolute');
    assert.ok('price' in firstListing, 'Listing must have price field');
    assert.ok('size' in firstListing, 'Listing must have size field');
    assert.strictEqual(typeof firstListing.isProfesional, 'boolean', 'isProfesional must be boolean');
    console.log('\n[Step 1] First listing:', JSON.stringify(firstListing));
  });

  await t.test('2. scrape listing detail page', async () => {
    detail = await scrapeListing(firstListing.url);
    assert.ok(detail.url, 'Detail must have url');
    assert.ok('price' in detail, 'Detail must have price field');
    assert.ok('size' in detail, 'Detail must have size field');
    assert.ok('description' in detail, 'Detail must have description field');
    console.log('\n[Step 2] Detail:', JSON.stringify({
      ...detail,
      description: (detail.description || '').slice(0, 120) + '...',
    }));
  });

  await t.test('3. attempt phone reveal', async () => {
    phone = await revealPhone(firstListing.url);
    assert.ok(phone === null || typeof phone === 'string', 'Phone must be string or null');
    console.log('\n[Step 3] Phone:', phone);
  });

  await t.test('4. contact-method agent', async () => {
    const desc = detail.description || 'Piso en alquiler. Llamar para más información.';
    contactMethod = await inferContactMethod(desc);
    assert.ok(contactMethod && contactMethod.length > 0, 'Contact method must be non-empty string');
    console.log('\n[Step 4] Contact method:', contactMethod);
  });

  await t.test('5. agency-website agent (if profesional)', async () => {
    if (!firstListing.isProfesional && !detail.isProfesional) {
      console.log('\n[Step 5] Not a professional listing, skipping');
      return;
    }
    const agencyInfo = await scrapeAgencyWebsite(detail.agencyUrl);
    assert.ok(agencyInfo !== null && typeof agencyInfo === 'object', 'Agency info must be an object');
    console.log('\n[Step 5] Agency info:', JSON.stringify(agencyInfo));
  });

  await t.test('6-7. formatMessage and content assertions', () => {
    const listing = {
      url: firstListing.url,
      price: firstListing.price ?? detail.price ?? 850,
      size: firstListing.size ?? detail.size ?? 90,
      contactMethod: contactMethod || 'Sin preferencia',
      phone,
      agencyInfo: null,
    };

    const message = formatMessage(listing);

    console.log('\n=== FORMATTED MESSAGE ===');
    console.log(message);
    console.log('========================\n');

    assert.ok(message.includes(firstListing.url), 'Message must contain listing URL');
    assert.ok(message.includes('€'), 'Message must contain price (€)');
    assert.ok(message.includes('m²'), 'Message must contain size (m²)');
  });
});

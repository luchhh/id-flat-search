'use strict';
const fs = require('fs');
const path = require('path');
const { scrapeSearch } = require('./scraper/search');
const { scrapeListing } = require('./scraper/listing');
const { revealPhone } = require('./scraper/phone');
const { inferContactMethod } = require('./agent/contact-method');
const { scrapeAgencyWebsite } = require('./agent/agency-website');
const { sendNotification } = require('./whatsapp/notify');
const { load, save } = require('./store/seen');

const LOG_FILE = path.resolve(process.env.LOG_FILE || 'scrap.log');

function appendLog(newCount, notifyResults) {
  const ts = new Date().toISOString();
  let status;
  if (newCount === 0) {
    status = 'notifications=n/a';
  } else {
    const ok = notifyResults.filter(r => r === 'ok').length;
    const fail = notifyResults.filter(r => r !== 'ok').length;
    status = fail === 0
      ? `notifications=ok (${ok}/${newCount})`
      : `notifications=partial (${ok} ok, ${fail} failed)`;
  }
  const line = `${ts} | new=${newCount} | ${status}\n`;
  fs.appendFileSync(LOG_FILE, line);
  process.stdout.write(line);
}

async function processListing(waClient, selfNumber, listing) {
  const detail = await scrapeListing(listing.url);
  const phone = await revealPhone(listing.url);
  const contactMethod = await inferContactMethod(detail.description);

  let agencyInfo = null;
  if (listing.isProfesional || detail.isProfesional) {
    agencyInfo = await scrapeAgencyWebsite(detail.agencyUrl);
  }

  await sendNotification(waClient, selfNumber, {
    ...detail,
    phone,
    contactMethod,
    agencyInfo,
  });
}

async function runPoll(waClient, selfNumber) {
  const seen = load();
  const listings = await scrapeSearch();
  const newListings = listings.filter(l => !seen.has(l.id));
  const notifyResults = [];

  for (const listing of newListings) {
    try {
      await processListing(waClient, selfNumber, listing);
      seen.add(listing.id);
      save(seen);
      notifyResults.push('ok');
    } catch (err) {
      console.error(`Error processing listing ${listing.id}:`, err.message);
      notifyResults.push(`failed: ${err.message}`);
    }
  }

  appendLog(newListings.length, notifyResults);
}

function startPoller(waClient, selfNumber, intervalMs) {
  let running = false;

  const tick = async () => {
    if (running) return;
    running = true;
    try {
      await runPoll(waClient, selfNumber);
    } catch (err) {
      console.error('Poll error:', err.message);
      appendLog(0, [`error: ${err.message}`]);
    } finally {
      running = false;
    }
  };

  tick();
  return setInterval(tick, intervalMs);
}

module.exports = { startPoller, runPoll, processListing };

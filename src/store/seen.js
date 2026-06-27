'use strict';
const fs = require('fs');
const path = require('path');
const { DATA_DIR } = require('../config');

const SEEN_FILE = path.join(DATA_DIR, 'seen.json');

function load() {
  try {
    if (!fs.existsSync(SEEN_FILE)) return new Set();
    return new Set(JSON.parse(fs.readFileSync(SEEN_FILE, 'utf8')));
  } catch {
    return new Set();
  }
}

function save(seen) {
  const dir = path.dirname(SEEN_FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(SEEN_FILE, JSON.stringify([...seen]), 'utf8');
}

module.exports = { load, save };

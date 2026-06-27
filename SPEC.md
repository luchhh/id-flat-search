# idealista-hack — Project Spec

## Goal

Monitor Idealista for new flat listings matching specific criteria and send myself a WhatsApp notification with all the info I need to decide whether to reach out.

## Pipeline

```
[Idealista poller]
       │
       ▼
[Deterministic scraper]         ← structured fields, no interpretation
       │
       ▼
[Agent]                         ← interprets unstructured / variable content
       │
       ▼
[WhatsApp self-notification]
```

## Phase 1 — Deterministic scraper

Extracts structured, predictable data from each listing:

- Listing ID (for dedup)
- Direct URL to the listing
- Price (€/month)
- Size (m²)
- Whether posted by a *Particular* or a *Profesional*
- Phone number from the structured listing fields (requires reveal click, needs Puppeteer)

## Phase 2 — Agent

Handles unstructured or variable content that requires interpretation:

- **Preferred contact method** — reads the free-text description and infers how the landlord wants to be contacted (e.g. "llámame por las mañanas", "solo WhatsApp", "manda email")
- **Profesional website scraping** — if the listing is from an agency, visits their website and extracts additional contact info (every agency site has a different structure, not amenable to a fixed scraper)

## Self-notification format

Each new listing triggers a WhatsApp message to myself containing:

- **Link** — direct URL to the Idealista listing
- **Price** — monthly rent in €
- **Size** — m²
- **Contact method** — as interpreted by the agent from the description
- **Phone number** — for *Profesional* listings: number from Idealista + any found on their website

## Target search

**URL:**
```
https://www.idealista.com/areas/alquiler-viviendas/con-precio-hasta_1100,alquiler-de-larga-temporada/?shape=((i_v{FkigLq|@erAeBeXtJkLsa@yJ_d@ki@zuAmsB~~BdkDqQrVcY|b@ol@r{@))
```

**Filters:**
- Type: residential rental (`alquiler-viviendas`)
- Duration: long-term (`alquiler-de-larga-temporada`)
- Max price: €1,100/month
- Area: custom geographic polygon (drawn on map)

## Tech stack

- **Node.js** (CommonJS) — runtime
- **whatsapp-web.js** — WhatsApp automation (QR auth, session persisted locally)
- **puppeteer-extra + puppeteer-extra-plugin-stealth** — scraping Idealista with bot-detection evasion
- **@anthropic-ai/sdk** — Claude API for agent tasks
- **JSON file** — lightweight dedup store for seen listing IDs
- **setInterval** — 1-minute polling with an overlapping-run guard

## File structure

```
idealista-hack/
├── package.json
├── .env.example
├── Dockerfile
├── docker-compose.yml
├── data/                          # gitignored; seen.json lives here
├── src/
│   ├── index.js                   # entry point: validate config, boot WhatsApp, start poller
│   ├── config.js                  # env vars, constants, validateConfig()
│   ├── poller.js                  # setInterval orchestration + processListing()
│   ├── store/
│   │   └── seen.js                # load() / save() JSON dedup store
│   ├── scraper/
│   │   ├── browser.js             # puppeteer-extra singleton with stealth plugin
│   │   ├── search.js              # scrape listing cards from search results page
│   │   ├── listing.js             # scrape individual listing detail page
│   │   └── phone.js               # click "reveal phone" button and extract number
│   ├── agent/
│   │   ├── contact-method.js      # Claude call: infer preferred contact method from description
│   │   └── agency-website.js      # Puppeteer + Claude: extract contact info from agency site
│   └── whatsapp/
│       ├── client.js              # whatsapp-web.js setup, QR display, LocalAuth session
│       └── notify.js              # format message and send to self
└── tests/
    └── pipeline.test.js           # integration test: full scrape → agent → print message (no send)
```

**Key constraints:** max 150 lines per file; all configuration via `.env` file.

## Testing

**Framework:** Node.js built-in `node:test` — zero extra dependencies, ships with Node 20.

**Strategy:** one integration test that exercises the full pipeline end-to-end against real Idealista, stopping just before the WhatsApp send. No mocks — the point is to catch scraper breakage (Idealista DOM changes, bot detection, phone reveal failures) before they silently break production.

### `tests/pipeline.test.js`

Runs with `node --test tests/pipeline.test.js` (requires `.env` to be present).

Steps:
1. Scrape the search results page → assert at least one listing card is returned with `id`, `url`, `price`, `size`, `isProfesional`
2. Pick the first listing and scrape its detail page → assert the fields are populated
3. Attempt phone reveal → assert a phone string is returned (or `null` if not available — not a failure)
4. Call the contact-method agent → assert a non-empty string is returned
5. If `isProfesional`, call the agency-website agent → assert it returns an object (may have empty contact info if the site is unreachable)
6. Call `formatMessage()` from `whatsapp/notify.js` → print the result to stdout so it can be reviewed visually
7. Assert the formatted message contains the listing URL, price, and size

The test does **not** initialise the WhatsApp client — `formatMessage` is pure and can be called directly.

## Deployment

- **Docker** — containerizes the app including headless Chromium (required by both Puppeteer and whatsapp-web.js)
- **docker-compose** — single-file deploy, manages volumes and restart policy
- Target: any cheap VPS (e.g. Hetzner, DigitalOcean) — no cloud-specific infra needed, Terraform is overkill

### WhatsApp session bootstrap

The QR code scan needs to happen once. Since the server is headless:

- First run locally to scan the QR and generate the session (`.wwebjs_auth/`)
- Copy session files to the server (or mount them as a Docker volume)
- From then on the container runs fully unattended; session is persisted across restarts via a named volume

### Volumes

- `.wwebjs_auth/` — WhatsApp session (survives container restarts)
- `data/` — seen listing IDs database

# idealista-hack

Polls Idealista every minute for new flat listings matching your criteria and sends a WhatsApp message to yourself with price, size, phone number, and inferred contact preferences.

## Prerequisites

- Node.js 20+
- A WhatsApp account
- An Anthropic API key
- Brave browser (for the DataDome cookie — see below)

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

Copy `.env.example` to `.env` and fill in the values:

```bash
cp .env.example .env
```

| Variable | Description |
|---|---|
| `ANTHROPIC_API_KEY` | Your Anthropic API key |
| `WHATSAPP_SELF_NUMBER` | Your WhatsApp number without `+` (e.g. `34612345678`) |
| `DATADOME_COOKIE` | Anti-bot cookie extracted from Brave — see section below |
| `SEARCH_URL` | The Idealista search URL to monitor (default is pre-configured) |
| `POLL_INTERVAL_MS` | Polling interval in milliseconds (default: `60000`) |

### 3. Get the DataDome cookie

Idealista uses DataDome bot protection. You need to extract a valid session cookie from your Brave browser.

**One-time setup:**

1. Open Brave and go to [idealista.com](https://www.idealista.com). If a CAPTCHA appears, solve it.
2. From the project root, run:

```bash
node -e "
const c=require('crypto'),{execSync:e}=require('child_process');
const h=e('sqlite3 \"\$HOME/Library/Application Support/BraveSoftware/Brave-Browser/Default/Cookies\" \"SELECT hex(encrypted_value) FROM cookies WHERE name=\\'datadome\\' AND host_key LIKE \\'%idealista%\\' LIMIT 1;\"').toString().trim();
const k=c.pbkdf2Sync('5KkYDpwZOwelUa4pww0v+Q==','saltysalt',1003,16,'sha1');
const d=c.createDecipheriv('aes-128-cbc',k,Buffer.alloc(16,' '));d.setAutoPadding(false);
const dec=d.update(Buffer.from(h,'hex').slice(3));const p=dec[dec.length-1];
console.log(dec.slice(32,dec.length-p).toString());
"
```

3. Paste the printed value into `.env` as `DATADOME_COOKIE=<value>`.

**When the cookie gets invalidated** (you'll know because the scraper stops finding listings):

Repeat the steps above. The cookie normally lasts ~6 months, but excessive automated requests can invalidate it earlier. The 1-minute polling rate is well within safe limits.

### 4. Authenticate WhatsApp (one-time, local)

WhatsApp requires scanning a QR code once. Do this locally before deploying:

```bash
node src/index.js
```

A QR code will appear in the terminal. Scan it with WhatsApp on your phone:
- Android: **Linked Devices → Link a Device**
- iPhone: **Settings → Linked Devices → Link a Device**

The session is saved to `.wwebjs_auth/`. Once authenticated, the process will start polling immediately. You can stop it with `Ctrl+C` — the session persists across restarts.

**Verify it works:** the first poll will send you a WhatsApp message for every listing currently on the search page that hasn't been seen before. After that, only new listings trigger a message.

## Running locally

```bash
node src/index.js
```

## Testing

Runs the full pipeline against real Idealista (no mocks):

```bash
node --test tests/pipeline.test.js
```

This exercises scraping → Claude agents → message formatting, stopping before the WhatsApp send. Useful for catching Idealista DOM changes or bot-detection regressions.

## Deployment

### Docker (recommended)

Build and run:

```bash
docker-compose up -d
```

### Deploy to a VPS (e.g. Hetzner, DigitalOcean)

**Step 1 — Authenticate WhatsApp locally first** (see section above). This creates `.wwebjs_auth/` with your session.

**Step 2 — On the server, clone the repo and create `.env`:**

```bash
git clone git@github.com:<your-username>/idealista-hack.git /opt/idealista-hack
cd /opt/idealista-hack
cp .env.example .env
# fill in ANTHROPIC_API_KEY, WHATSAPP_SELF_NUMBER, DATADOME_COOKIE
nano .env
```

**Step 3 — Copy the WhatsApp session from your machine:**

```bash
rsync -av .wwebjs_auth/ user@your-server:/opt/idealista-hack/.wwebjs_auth/
```

**Step 4 — Start with Docker Compose:**

```bash
ssh user@your-server "cd /opt/idealista-hack && docker-compose up -d"
```

The `docker-compose.yml` mounts `.wwebjs_auth/` and `data/` as named volumes so they survive container restarts and updates.

**To update the app after pushing new code:**

```bash
ssh user@your-server "cd /opt/idealista-hack && git pull && docker-compose up -d --build"
```

**To update the DataDome cookie on the server:**

```bash
ssh user@your-server "sed -i 's/DATADOME_COOKIE=.*/DATADOME_COOKIE=<new-value>/' /opt/idealista-hack/.env && docker-compose restart"
```

### Logs

```bash
docker-compose logs -f
```

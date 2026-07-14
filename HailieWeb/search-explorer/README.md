# Hailie Net

A personal web search engine with a dark dev aesthetic. Searches DuckDuckGo, Google (via Startpage), and Bing simultaneously — no API keys needed.

## Features

- Multi-engine search (DuckDuckGo, Google, Bing, or all at once)
- Dark and light themes (light mode has coral/pink accents)
- Ad/tracker filtering with per-search block count
- Per-engine response speed tracking
- Search categories (Web, Images, Videos, News)
- Date filtering (past 24h, week, month, year)
- Safe search toggle
- Auto-retry with fallback engines
- Direct URL navigation (type a URL to go straight there)
- Search history and autocomplete suggestions
- Bookmarks and quick links
- Built-in notes/scratchpad
- Daily quote, word of the day, and riddle
- Live clock and weather widget
- Personalized time-based greeting
- Runs as a standalone app window (no browser chrome)

## Requirements

- Node.js 18+ (needs native `fetch`)

## Quick Start

```bash
git clone https://github.com/YOUR_USERNAME/search-explorer.git
cd search-explorer
npm install
npm start
```

Then open http://localhost:3000 in your browser.

## One-Click Launch (Linux/macOS)

```bash
./start.sh
```

This installs dependencies if needed, starts the server, and opens the app in a standalone window.

## Install as Desktop App (Linux)

```bash
./install-desktop.sh
```

Adds "Hailie Net" to your app menu and Desktop so you can launch it like any other app.

## Customization

- **Profile image**: Replace `public/images/hailietucker.png` with your own
- **Branding**: Edit the logo text in `public/index.html`
- **Greeting name**: Search for "hailie" in `public/app.js` and replace with your name
- **Port**: Set `PORT` in a `.env` file (defaults to 3000)
- **Theme colors**: Edit CSS variables in `public/style.css`

## How It Works

The Node.js server acts as a proxy, scraping search results from:
- DuckDuckGo (HTML endpoint)
- Startpage (Google results proxy)
- Bing (with base64 URL decoding)

No API keys or accounts required. All processing happens on your machine.

## License

MIT

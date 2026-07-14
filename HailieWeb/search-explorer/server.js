require('dotenv').config();
const express = require('express');
const path = require('path');
const { performance } = require('perf_hooks');

const app = express();
const PORT = process.env.PORT || 3000;

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// Search API proxy — supports multiple engines and categories
app.get('/api/search', async (req, res) => {
  const { q, page = 1, engine = 'all', category = 'general', safesearch = '0', time = '' } = req.query;

  if (!q) {
    return res.status(400).json({ error: 'Query parameter "q" is required' });
  }

  try {
    let results;
    let engineSpeeds = {};
    const opts = { safesearch: safesearch === '1', time };

    switch (engine) {
      case 'all':
        const allData = await searchAll(q, parseInt(page), category, opts);
        results = allData.results;
        engineSpeeds = allData.engineSpeeds;
        break;
      case 'google':
        const gs = performance.now();
        results = await searchStartpage(q, parseInt(page), category, opts);
        engineSpeeds.google = Math.round(performance.now() - gs);
        break;
      case 'bing':
        const bs = performance.now();
        results = await searchBing(q, parseInt(page), category, opts);
        engineSpeeds.bing = Math.round(performance.now() - bs);
        break;
      case 'duckduckgo':
      default:
        const ds = performance.now();
        results = await searchDDG(q, parseInt(page), category, opts);
        engineSpeeds.duckduckgo = Math.round(performance.now() - ds);
        break;
    }
    res.json({ results, query: q, page: parseInt(page), engine, category, engineSpeeds });
  } catch (err) {
    console.error('Search error:', err.message);
    res.status(500).json({ error: 'Failed to fetch search results. Try a different engine.' });
  }
});

// === DuckDuckGo (HTML scraping) ===
async function searchDDG(query, page, category, opts = {}) {
  const categoryQuery = buildCategoryQuery(query, category);
  if (page > 1) {
    const bingResults = await searchBing(query, page, category, opts);
    return bingResults.map(r => ({ ...r, engines: ['duckduckgo'] }));
  }

  const searchQuery = opts.time ? addTimeFilter(categoryQuery, opts.time) : categoryQuery;
  const params = new URLSearchParams({ q: searchQuery });
  if (opts.safesearch) params.set('kp', '1');

  const response = await fetch('https://html.duckduckgo.com/html/?' + params, {
    method: 'POST',
    headers: {
      'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64; rv:120.0) Gecko/20100101 Firefox/120.0',
      'Accept': 'text/html,application/xhtml+xml',
      'Accept-Language': 'en-US,en;q=0.9',
    },
    body: params,
  });

  if (!response.ok) throw new Error(`DuckDuckGo returned ${response.status}`);
  const html = await response.text();
  return parseDDGResults(html);
}

function parseDDGResults(html) {
  const results = [];
  const resultRegex = /<a rel="nofollow" class="result__a" href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g;
  const snippetRegex = /<a class="result__snippet"[^>]*>([\s\S]*?)<\/a>/g;

  const links = [];
  let match;
  while ((match = resultRegex.exec(html)) !== null) {
    links.push({
      url: decodeURIComponent(match[1]).replace(/\/\/duckduckgo\.com\/l\/\?uddg=/, '').split('&rut=')[0],
      title: stripHtml(match[2]).trim(),
    });
  }

  const snippets = [];
  while ((match = snippetRegex.exec(html)) !== null) {
    snippets.push(stripHtml(match[1]).trim());
  }

  for (let i = 0; i < links.length; i++) {
    const url = links[i].url;
    if (url.includes('duckduckgo.com') && !url.includes('duckduckgo.com/l/')) continue;
    results.push({
      title: links[i].title,
      url: url,
      content: snippets[i] || '',
      engines: ['duckduckgo'],
    });
  }
  return results;
}

// === Google via Startpage (privacy proxy for Google results) ===
async function searchStartpage(query, page, category, opts = {}) {
  const categoryQuery = buildCategoryQuery(query, category);
  const searchQuery = opts.time ? addTimeFilter(categoryQuery, opts.time) : categoryQuery;
  const params = new URLSearchParams({ q: searchQuery, page: page.toString() });

  const response = await fetch(`https://www.startpage.com/sp/search?${params}`, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64; rv:120.0) Gecko/20100101 Firefox/120.0',
      'Accept': 'text/html,application/xhtml+xml',
      'Accept-Language': 'en-US,en;q=0.9',
    },
  });

  if (!response.ok) throw new Error(`Startpage returned ${response.status}`);
  const html = await response.text();
  return parseStartpageResults(html);
}

function parseStartpageResults(html) {
  const results = [];
  const linkPattern = /<a[^>]*class="[^"]*result-title[^"]*"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g;
  const snippetPattern = /class="description[^"]*">([\s\S]*?)<\/p>/g;

  let match;
  const links = [];
  while ((match = linkPattern.exec(html)) !== null) {
    let title = stripHtml(match[2]).trim();
    // Clean CSS-in-JS noise
    title = title.replace(/\.css-[a-z0-9]+\{[^}]*\}/g, '').trim();
    if (title) links.push({ url: match[1], title });
  }

  const snippets = [];
  while ((match = snippetPattern.exec(html)) !== null) {
    snippets.push(stripHtml(match[1]).trim());
  }

  for (let i = 0; i < links.length; i++) {
    results.push({
      title: links[i].title,
      url: links[i].url,
      content: snippets[i] || '',
      engines: ['google'],
    });
  }
  return results.slice(0, 15);
}

// === Bing (with base64 URL decoding) ===
async function searchBing(query, page, category, opts = {}) {
  const categoryQuery = buildCategoryQuery(query, category);
  const searchQuery = opts.time ? categoryQuery : categoryQuery; // Bing uses filters differently
  const offset = (page - 1) * 10 + 1;
  const params = new URLSearchParams({ q: searchQuery, first: offset.toString() });
  if (opts.safesearch) params.set('adlt', 'strict');

  // Add time filter for Bing
  if (opts.time === 'day') params.set('filters', 'ex1:"ez1"');
  else if (opts.time === 'week') params.set('filters', 'ex1:"ez2"');
  else if (opts.time === 'month') params.set('filters', 'ex1:"ez3"');

  let baseUrl = 'https://www.bing.com/search';
  if (category === 'images') baseUrl = 'https://www.bing.com/images/search';
  else if (category === 'videos') baseUrl = 'https://www.bing.com/videos/search';
  else if (category === 'news') baseUrl = 'https://www.bing.com/news/search';

  const response = await fetch(`${baseUrl}?${params}`, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64; rv:120.0) Gecko/20100101 Firefox/120.0',
      'Accept': 'text/html,application/xhtml+xml',
      'Accept-Language': 'en-US,en;q=0.9',
    },
  });

  if (!response.ok) throw new Error(`Bing returned ${response.status}`);
  const html = await response.text();
  return parseBingResults(html);
}

function parseBingResults(html) {
  const results = [];
  const h2Pattern = /<h2[^>]*><a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a><\/h2>/g;
  let match;

  while ((match = h2Pattern.exec(html)) !== null) {
    const rawUrl = match[1].replace(/&amp;/g, '&');
    const title = stripHtml(match[2]).trim();

    let url = decodeBingUrl(rawUrl);
    if (!url || !title) continue;
    if (url.includes('bing.com') || url.includes('microsoft.com') || url.includes('msn.com')) continue;

    results.push({ title, url, content: '', engines: ['bing'] });
  }

  // Extract snippets
  const snippetPattern = /<p class="[^"]*">([\s\S]*?)<\/p>/g;
  const snippets = [];
  while ((match = snippetPattern.exec(html)) !== null) {
    const text = stripHtml(match[1]).trim();
    if (text.length > 30 && text.length < 400) snippets.push(text);
  }

  for (let i = 0; i < Math.min(results.length, snippets.length); i++) {
    results[i].content = snippets[i];
  }

  return results.slice(0, 15);
}

function decodeBingUrl(redirectUrl) {
  try {
    const match = redirectUrl.match(/u=a1([^&]+)/);
    if (match) {
      let encoded = match[1].replace(/-/g, '+').replace(/_/g, '/');
      while (encoded.length % 4) encoded += '=';
      return Buffer.from(encoded, 'base64').toString('utf8');
    }
    if (redirectUrl.startsWith('http') && !redirectUrl.includes('bing.com/ck/')) {
      return redirectUrl;
    }
    return null;
  } catch {
    return null;
  }
}

// === All Engines (parallel, merged, deduplicated) ===
async function searchAll(query, page, category, opts = {}) {
  const engineSpeeds = {};

  const ddgStart = performance.now();
  const googleStart = performance.now();
  const bingStart = performance.now();

  const [ddg, google, bing] = await Promise.allSettled([
    searchDDG(query, page, category, opts).then(r => { engineSpeeds.duckduckgo = Math.round(performance.now() - ddgStart); return r; }),
    searchStartpage(query, page, category, opts).then(r => { engineSpeeds.google = Math.round(performance.now() - googleStart); return r; }),
    searchBing(query, page, category, opts).then(r => { engineSpeeds.bing = Math.round(performance.now() - bingStart); return r; }),
  ]);

  const allResults = [];
  if (ddg.status === 'fulfilled' && ddg.value.length > 0) {
    allResults.push(...ddg.value);
  }
  if (google.status === 'fulfilled' && google.value.length > 0) {
    allResults.push(...google.value);
  }
  if (bing.status === 'fulfilled' && bing.value.length > 0) {
    allResults.push(...bing.value);
  }

  // If we got nothing from specific engines, log it
  if (ddg.status === 'rejected') console.log('DDG failed:', ddg.reason?.message);
  if (google.status === 'rejected') console.log('Google failed:', google.reason?.message);
  if (bing.status === 'rejected') console.log('Bing failed:', bing.reason?.message);

  // Deduplicate by hostname+pathname, merge engine tags
  const seen = new Map();
  for (const result of allResults) {
    try {
      const parsed = new URL(result.url);
      const key = parsed.hostname + parsed.pathname.replace(/\/$/, '');
      if (seen.has(key)) {
        const existing = seen.get(key);
        // Merge engines
        for (const eng of result.engines) {
          if (!existing.engines.includes(eng)) {
            existing.engines.push(eng);
          }
        }
        // Use longer snippet
        if (result.content && result.content.length > (existing.content || '').length) {
          existing.content = result.content;
        }
        // Use longer title
        if (result.title && result.title.length > (existing.title || '').length) {
          existing.title = result.title;
        }
      } else {
        seen.set(key, { ...result, engines: [...result.engines] });
      }
    } catch {
      // If URL can't be parsed, just add it
      const key = result.url;
      if (!seen.has(key)) {
        seen.set(key, { ...result, engines: [...result.engines] });
      }
    }
  }

  // Sort: results found by more engines rank higher
  const merged = [...seen.values()];
  merged.sort((a, b) => b.engines.length - a.engines.length);

  return { results: merged.slice(0, 20), engineSpeeds };
}

// === Helpers ===
function buildCategoryQuery(query, category) {
  switch (category) {
    case 'images': return query;
    case 'videos': return query + ' video';
    case 'news': return query + ' news';
    default: return query;
  }
}

function addTimeFilter(query, time) {
  // Append time-based keywords for engines that don't support native time filters
  switch (time) {
    case 'day': return query + ' past 24 hours';
    case 'week': return query + ' past week';
    case 'month': return query + ' past month';
    case 'year': return query + ' past year';
    default: return query;
  }
}

function stripHtml(str) {
  return str
    .replace(/<b>/gi, '').replace(/<\/b>/gi, '')
    .replace(/<strong>/gi, '').replace(/<\/strong>/gi, '')
    .replace(/<em>/gi, '').replace(/<\/em>/gi, '')
    .replace(/<[^>]*>/g, '')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

app.listen(PORT, () => {
  console.log(`Hailie Net running at http://localhost:${PORT}`);
});

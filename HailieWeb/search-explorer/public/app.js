// === DOM Elements ===
const themeToggle = document.getElementById('themeToggle');
const sidebarToggle = document.getElementById('sidebarToggle');
const sidebar = document.getElementById('sidebar');
const sidebarClose = document.getElementById('sidebarClose');
const landingView = document.getElementById('landingView');
const resultsView = document.getElementById('resultsView');
const searchFormLanding = document.getElementById('searchFormLanding');
const searchFormResults = document.getElementById('searchFormResults');
const searchInputLanding = document.getElementById('searchInputLanding');
const searchInputResults = document.getElementById('searchInputResults');
const suggestionsLanding = document.getElementById('suggestionsLanding');
const suggestionsResults = document.getElementById('suggestionsResults');
const resultsContainer = document.getElementById('results');
const resultsInfo = document.getElementById('resultsInfo');
const pagination = document.getElementById('pagination');
const greeting = document.getElementById('greeting');
const historyList = document.getElementById('historyList');
const historySection = document.getElementById('historySection');
const quickLinksContainer = document.getElementById('quickLinks');
const addQuickLinkBtn = document.getElementById('addQuickLink');
const bookmarksList = document.getElementById('bookmarksList');
const notesArea = document.getElementById('notesArea');
const backToHome = document.getElementById('backToHome');
const searchStats = document.getElementById('searchStats');
const safeSearchToggle = document.getElementById('safeSearchToggle');
const dateFilter = document.getElementById('dateFilter');
const dateFilterResults = document.getElementById('dateFilterResults');
const clockEl = document.getElementById('clock');
const dateDisplayEl = document.getElementById('dateDisplay');
const weatherWidget = document.getElementById('weatherWidget');

let currentQuery = '';
let currentPage = 1;
let currentEngine = 'all';
let currentCategory = 'general';
let safeSearch = false;
let suggestionIndex = -1;

// === Ad/Tracker filter ===
const AD_DOMAINS = [
  'doubleclick.net','googlesyndication.com','googleadservices.com',
  'adnxs.com','adsrvr.org','adform.net','taboola.com','outbrain.com',
  'criteo.com','tradedoubler.com','clickbank.net','adcolony.com',
  'revcontent.com','mgid.com','propellerads.com','popcash.net',
  'popads.net','adf.ly','tracking.','tracker.',
];
function isAdDomain(url) {
  try { const h = new URL(url).hostname.toLowerCase(); return AD_DOMAINS.some(ad => h.includes(ad)); }
  catch { return false; }
}

// === Theme ===
function getTheme() { return localStorage.getItem('theme') || 'dark'; }
function setTheme(theme) { document.documentElement.setAttribute('data-theme', theme); localStorage.setItem('theme', theme); }
setTheme(getTheme());
themeToggle.addEventListener('click', () => setTheme(getTheme() === 'dark' ? 'light' : 'dark'));

// === Clock & Date ===
function updateClock() {
  const now = new Date();
  clockEl.textContent = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
  dateDisplayEl.textContent = now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
}
updateClock();
setInterval(updateClock, 1000);

// === Greeting ===
function updateGreeting() {
  const hour = new Date().getHours();
  let msg;
  if (hour < 6) msg = 'burning the midnight oil, hailie?';
  else if (hour < 12) msg = 'good morning, hailie';
  else if (hour < 17) msg = 'good afternoon, hailie';
  else if (hour < 21) msg = 'good evening, hailie';
  else msg = 'still going, hailie?';
  greeting.textContent = msg;
}
updateGreeting();

// === Weather (Open-Meteo, no API key) ===
async function loadWeather() {
  try {
    // Get location via IP geolocation
    const geo = await fetch('https://ipapi.co/json/');
    const loc = await geo.json();
    const lat = loc.latitude;
    const lon = loc.longitude;
    const city = loc.city || 'Unknown';

    const weather = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code&temperature_unit=fahrenheit`);
    const data = await weather.json();
    const temp = Math.round(data.current.temperature_2m);
    const code = data.current.weather_code;
    const icon = getWeatherIcon(code);
    const desc = getWeatherDesc(code);

    weatherWidget.innerHTML = `<div class="weather-info"><span class="weather-icon">${icon}</span><span class="weather-temp">${temp}°F</span><span class="weather-desc">${desc} in ${city}</span></div>`;
  } catch {
    weatherWidget.innerHTML = '';
  }
}

function getWeatherIcon(code) {
  if (code === 0) return 'Clear';
  if (code <= 3) return 'Cloudy';
  if (code <= 48) return 'Fog';
  if (code <= 57) return 'Drizzle';
  if (code <= 65) return 'Rain';
  if (code <= 77) return 'Snow';
  if (code <= 82) return 'Rain';
  if (code <= 86) return 'Snow';
  return 'Storm';
}

function getWeatherDesc(code) {
  if (code === 0) return 'Clear';
  if (code <= 3) return 'Partly cloudy';
  if (code <= 48) return 'Foggy';
  if (code <= 57) return 'Drizzle';
  if (code <= 65) return 'Rainy';
  if (code <= 77) return 'Snow';
  if (code <= 82) return 'Showers';
  if (code <= 86) return 'Snow showers';
  return 'Thunderstorm';
}
loadWeather();

// === Daily Content (deterministic by date) ===
function getDailyIndex(arr) {
  const today = new Date();
  const seed = today.getFullYear() * 10000 + (today.getMonth() + 1) * 100 + today.getDate();
  return seed % arr.length;
}

const QUOTES = [
  { text: "The only way to do great work is to love what you do.", author: "Steve Jobs" },
  { text: "In the middle of difficulty lies opportunity.", author: "Albert Einstein" },
  { text: "Be yourself; everyone else is already taken.", author: "Oscar Wilde" },
  { text: "The future belongs to those who believe in the beauty of their dreams.", author: "Eleanor Roosevelt" },
  { text: "It is during our darkest moments that we must focus to see the light.", author: "Aristotle" },
  { text: "Life is what happens when you're busy making other plans.", author: "John Lennon" },
  { text: "The mind is everything. What you think you become.", author: "Buddha" },
  { text: "Strive not to be a success, but rather to be of value.", author: "Albert Einstein" },
  { text: "The best time to plant a tree was 20 years ago. The second best time is now.", author: "Chinese Proverb" },
  { text: "Your time is limited, don't waste it living someone else's life.", author: "Steve Jobs" },
  { text: "If you look at what you have in life, you'll always have more.", author: "Oprah Winfrey" },
  { text: "The only impossible journey is the one you never begin.", author: "Tony Robbins" },
  { text: "Success is not final, failure is not fatal: it is the courage to continue that counts.", author: "Winston Churchill" },
  { text: "What lies behind us and what lies before us are tiny matters compared to what lies within us.", author: "Ralph Waldo Emerson" },
  { text: "Happiness is not something ready made. It comes from your own actions.", author: "Dalai Lama" },
  { text: "You miss 100% of the shots you don't take.", author: "Wayne Gretzky" },
  { text: "Everything you've ever wanted is on the other side of fear.", author: "George Addair" },
  { text: "We become what we think about.", author: "Earl Nightingale" },
  { text: "The best revenge is massive success.", author: "Frank Sinatra" },
  { text: "I have not failed. I've just found 10,000 ways that won't work.", author: "Thomas Edison" },
  { text: "A person who never made a mistake never tried anything new.", author: "Albert Einstein" },
  { text: "Do what you can, with what you have, where you are.", author: "Theodore Roosevelt" },
  { text: "The only limit to our realization of tomorrow will be our doubts of today.", author: "Franklin D. Roosevelt" },
  { text: "It always seems impossible until it's done.", author: "Nelson Mandela" },
  { text: "Act as if what you do makes a difference. It does.", author: "William James" },
  { text: "The purpose of our lives is to be happy.", author: "Dalai Lama" },
  { text: "Not how long, but how well you have lived is the main thing.", author: "Seneca" },
  { text: "Dream big and dare to fail.", author: "Norman Vaughan" },
  { text: "What we achieve inwardly will change outer reality.", author: "Plutarch" },
  { text: "Creativity is intelligence having fun.", author: "Albert Einstein" },
];

const WORDS = [
  { word: "Ephemeral", def: "Lasting for a very short time; fleeting and transient." },
  { word: "Sonder", def: "The realization that each passerby has a life as vivid and complex as your own." },
  { word: "Petrichor", def: "The pleasant smell that accompanies the first rain after a dry spell." },
  { word: "Ineffable", def: "Too great or extreme to be expressed or described in words." },
  { word: "Serendipity", def: "The occurrence of events by chance in a happy or beneficial way." },
  { word: "Luminescence", def: "The emission of light not caused by heat; a cold glow." },
  { word: "Mellifluous", def: "Sweet or musical; pleasant to hear." },
  { word: "Quintessence", def: "The most perfect embodiment of something; the purest essence." },
  { word: "Resplendent", def: "Impressive and attractive; shining brilliantly." },
  { word: "Vellichor", def: "The strange wistfulness of used bookshops." },
  { word: "Ethereal", def: "Extremely delicate and light in a way that seems not of this world." },
  { word: "Solitude", def: "The state of being alone without being lonely; peaceful isolation." },
  { word: "Eloquence", def: "Fluent or persuasive speaking or writing." },
  { word: "Apricity", def: "The warmth of the sun in winter." },
  { word: "Phosphenes", def: "The colors and stars you see when you rub your eyes." },
  { word: "Saudade", def: "A deep emotional state of nostalgic longing for something absent." },
  { word: "Limerence", def: "The state of being infatuated with another person." },
  { word: "Eudaimonia", def: "A state of flourishing; human happiness rooted in purpose." },
  { word: "Numinous", def: "Having a strong spiritual quality; indicating the presence of divinity." },
  { word: "Halcyon", def: "Denoting a period of time that was idyllically happy and peaceful." },
  { word: "Susurrus", def: "A whispering or rustling sound." },
  { word: "Ubiquitous", def: "Present, appearing, or found everywhere." },
  { word: "Incandescent", def: "Emitting light as a result of being heated; brilliant." },
  { word: "Paradigm", def: "A typical example or pattern of something; a model." },
  { word: "Cacophony", def: "A harsh, discordant mixture of sounds." },
  { word: "Gossamer", def: "Something very light, thin, and insubstantial." },
  { word: "Labyrinthine", def: "Like a labyrinth; irregular and twisting." },
  { word: "Oblivion", def: "The state of being unaware of what is happening around you." },
  { word: "Penumbra", def: "The partially shaded outer region of a shadow." },
  { word: "Reverie", def: "A state of being pleasantly lost in one's thoughts; a daydream." },
];

const RIDDLES = [
  { q: "I have cities, but no houses. I have mountains, but no trees. I have water, but no fish. What am I?", a: "A map" },
  { q: "What has keys but no locks?", a: "A piano" },
  { q: "I speak without a mouth and hear without ears. I have no body, but I come alive with the wind. What am I?", a: "An echo" },
  { q: "The more you take, the more you leave behind. What am I?", a: "Footsteps" },
  { q: "What can travel around the world while staying in a corner?", a: "A stamp" },
  { q: "I have hands but can't clap. What am I?", a: "A clock" },
  { q: "What has a head and a tail but no body?", a: "A coin" },
  { q: "What gets wetter the more it dries?", a: "A towel" },
  { q: "I'm not alive, but I grow; I don't have lungs, but I need air. What am I?", a: "Fire" },
  { q: "What has one eye but can't see?", a: "A needle" },
  { q: "What can you break, even if you never pick it up or touch it?", a: "A promise" },
  { q: "What goes up but never comes down?", a: "Your age" },
  { q: "What is always in front of you but can't be seen?", a: "The future" },
  { q: "What can fill a room but takes up no space?", a: "Light" },
  { q: "If you drop me I'm sure to crack, but give me a smile and I'll always smile back. What am I?", a: "A mirror" },
  { q: "What has legs but doesn't walk?", a: "A table" },
  { q: "What has words but never speaks?", a: "A book" },
  { q: "What has a neck but no head?", a: "A bottle" },
  { q: "What invention lets you look right through a wall?", a: "A window" },
  { q: "What can you keep after giving to someone?", a: "Your word" },
  { q: "I shave every day, but my beard stays the same. What am I?", a: "A barber" },
  { q: "What has many teeth but can't bite?", a: "A comb" },
  { q: "What has ears but cannot hear?", a: "A cornfield" },
  { q: "What building has the most stories?", a: "A library" },
  { q: "What tastes better than it smells?", a: "A tongue" },
  { q: "I follow you all the time and copy your every move, but you can never touch me. What am I?", a: "Your shadow" },
  { q: "What has a bottom at the top?", a: "Your legs" },
  { q: "What can you catch but not throw?", a: "A cold" },
  { q: "What is so fragile that saying its name breaks it?", a: "Silence" },
  { q: "What can run but never walks, has a mouth but never talks?", a: "A river" },
];

function loadDailyContent() {
  const qi = getDailyIndex(QUOTES);
  document.getElementById('quoteText').textContent = `"${QUOTES[qi].text}"`;
  document.getElementById('quoteAuthor').textContent = `— ${QUOTES[qi].author}`;

  const wi = getDailyIndex(WORDS);
  document.getElementById('wordText').textContent = WORDS[wi].word;
  document.getElementById('wordDef').textContent = WORDS[wi].def;

  const ri = getDailyIndex(RIDDLES);
  document.getElementById('riddleText').textContent = RIDDLES[ri].q;
  document.getElementById('riddleAnswer').textContent = RIDDLES[ri].a;
}
loadDailyContent();

document.getElementById('riddleReveal').addEventListener('click', function() {
  const answer = document.getElementById('riddleAnswer');
  answer.classList.toggle('hidden');
  this.textContent = answer.classList.contains('hidden') ? 'reveal answer' : 'hide answer';
});

// === Safe Search Toggle ===
safeSearchToggle.addEventListener('click', () => {
  safeSearch = !safeSearch;
  safeSearchToggle.textContent = safeSearch ? 'On' : 'Off';
  safeSearchToggle.classList.toggle('active', safeSearch);
});

// === Date Filter sync ===
dateFilter.addEventListener('change', () => { dateFilterResults.value = dateFilter.value; });
dateFilterResults.addEventListener('change', () => { dateFilter.value = dateFilterResults.value; if (currentQuery) { currentPage = 1; performSearch(currentQuery, 1); } });

// === Sidebar ===
sidebarToggle.addEventListener('click', () => sidebar.classList.add('open'));
sidebarClose.addEventListener('click', () => sidebar.classList.remove('open'));
document.querySelectorAll('.sidebar-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.sidebar-tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById(tab.dataset.tab + 'Panel').classList.add('active');
  });
});

// === Notes ===
notesArea.value = localStorage.getItem('hailie-notes') || '';
notesArea.addEventListener('input', () => localStorage.setItem('hailie-notes', notesArea.value));

// === Bookmarks ===
function getBookmarks() { return JSON.parse(localStorage.getItem('hailie-bookmarks') || '[]'); }
function saveBookmarks(b) { localStorage.setItem('hailie-bookmarks', JSON.stringify(b)); renderBookmarks(); }
function addBookmark(title, url) { const b = getBookmarks(); if (!b.find(x => x.url === url)) { b.push({title, url}); saveBookmarks(b); } }
function removeBookmark(url) { saveBookmarks(getBookmarks().filter(b => b.url !== url)); }
function renderBookmarks() {
  const bookmarks = getBookmarks();
  if (!bookmarks.length) { bookmarksList.innerHTML = '<p style="font-size:0.8rem;color:var(--text-muted);font-family:var(--font-mono)">No bookmarks yet. Click [+] on results to save them.</p>'; return; }
  bookmarksList.innerHTML = bookmarks.map(b => `<div class="bookmark-item"><a href="${escapeHtml(b.url)}" target="_blank">${escapeHtml(b.title)}</a><button class="bookmark-delete" data-url="${escapeHtml(b.url)}">&times;</button></div>`).join('');
  bookmarksList.querySelectorAll('.bookmark-delete').forEach(btn => btn.addEventListener('click', () => removeBookmark(btn.dataset.url)));
}
renderBookmarks();

// === Quick Links ===
function getQuickLinks() { return JSON.parse(localStorage.getItem('hailie-quicklinks') || '[]'); }
function saveQuickLinks(links) { localStorage.setItem('hailie-quicklinks', JSON.stringify(links)); renderQuickLinks(); }
function renderQuickLinks() {
  const links = getQuickLinks();
  quickLinksContainer.innerHTML = links.map((link, i) => `<a class="quick-link" href="${escapeHtml(link.url)}" target="_blank"><button class="quick-link-delete" data-index="${i}">&times;</button><div class="quick-link-icon">${link.icon || '*'}</div><span class="quick-link-name">${escapeHtml(link.name)}</span></a>`).join('');
  quickLinksContainer.querySelectorAll('.quick-link-delete').forEach(btn => {
    btn.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); const l = getQuickLinks(); l.splice(parseInt(btn.dataset.index), 1); saveQuickLinks(l); });
  });
}
renderQuickLinks();
addQuickLinkBtn.addEventListener('click', () => showQuickLinkModal());

function showQuickLinkModal() {
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `<div class="modal"><h3>Add Quick Link</h3><input type="text" id="qlName" placeholder="Name (e.g. YouTube)"><input type="url" id="qlUrl" placeholder="URL (e.g. https://youtube.com)"><input type="text" id="qlEmoji" placeholder="Icon character (e.g. Y)" maxlength="2"><div class="modal-actions"><button class="modal-btn secondary" id="qlCancel">Cancel</button><button class="modal-btn primary" id="qlSave">Save</button></div></div>`;
  document.body.appendChild(overlay);
  requestAnimationFrame(() => overlay.classList.add('visible'));
  overlay.querySelector('#qlCancel').addEventListener('click', () => overlay.remove());
  overlay.querySelector('#qlSave').addEventListener('click', () => {
    const name = overlay.querySelector('#qlName').value.trim();
    const url = overlay.querySelector('#qlUrl').value.trim();
    const emoji = overlay.querySelector('#qlEmoji').value.trim() || '*';
    if (name && url) { const l = getQuickLinks(); l.push({name, url, icon: emoji}); saveQuickLinks(l); }
    overlay.remove();
  });
  overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
}

// === Search History ===
function getHistory() { return JSON.parse(localStorage.getItem('hailie-history') || '[]'); }
function addToHistory(query) { let h = getHistory().filter(x => x !== query); h.unshift(query); localStorage.setItem('hailie-history', JSON.stringify(h.slice(0, 20))); renderHistory(); }
function renderHistory() {
  const history = getHistory();
  if (!history.length) { historySection.style.display = 'none'; return; }
  historySection.style.display = 'block';
  historyList.innerHTML = history.slice(0, 10).map(h => `<button class="history-item">${escapeHtml(h)}</button>`).join('');
  historyList.querySelectorAll('.history-item').forEach(item => item.addEventListener('click', () => { searchInputLanding.value = item.textContent; doSearch(item.textContent); }));
}
renderHistory();

// === Suggestions ===
function showSuggestions(input, container) {
  const val = input.value.trim().toLowerCase();
  if (!val) { container.classList.remove('visible'); return; }
  const matches = getHistory().filter(h => h.toLowerCase().includes(val)).slice(0, 5);
  if (!matches.length) { container.classList.remove('visible'); return; }
  container.innerHTML = matches.map(m => `<div class="suggestion-item">${escapeHtml(m)}</div>`).join('');
  container.classList.add('visible');
  suggestionIndex = -1;
  container.querySelectorAll('.suggestion-item').forEach(item => item.addEventListener('click', () => { input.value = item.textContent; container.classList.remove('visible'); doSearch(item.textContent); }));
}
function handleSuggestionKeys(e, input, container) {
  const items = container.querySelectorAll('.suggestion-item');
  if (!container.classList.contains('visible') || !items.length) return;
  if (e.key === 'ArrowDown') { e.preventDefault(); suggestionIndex = Math.min(suggestionIndex + 1, items.length - 1); items.forEach((it, i) => it.classList.toggle('active', i === suggestionIndex)); input.value = items[suggestionIndex].textContent; }
  else if (e.key === 'ArrowUp') { e.preventDefault(); suggestionIndex = Math.max(suggestionIndex - 1, 0); items.forEach((it, i) => it.classList.toggle('active', i === suggestionIndex)); input.value = items[suggestionIndex].textContent; }
  else if (e.key === 'Escape') { container.classList.remove('visible'); }
}
searchInputLanding.addEventListener('input', () => showSuggestions(searchInputLanding, suggestionsLanding));
searchInputResults.addEventListener('input', () => showSuggestions(searchInputResults, suggestionsResults));
searchInputLanding.addEventListener('keydown', (e) => handleSuggestionKeys(e, searchInputLanding, suggestionsLanding));
searchInputResults.addEventListener('keydown', (e) => handleSuggestionKeys(e, searchInputResults, suggestionsResults));
document.addEventListener('click', (e) => { if (!e.target.closest('.search-form')) { suggestionsLanding.classList.remove('visible'); suggestionsResults.classList.remove('visible'); } });

// === Engine Selector ===
document.querySelectorAll('.engine-btn').forEach(btn => {
  btn.addEventListener('click', () => { document.querySelectorAll('.engine-btn').forEach(b => b.classList.remove('active')); btn.classList.add('active'); currentEngine = btn.dataset.engine; });
});

// === Category Tabs ===
function setupCategoryTabs(container) {
  container.querySelectorAll('.category-tab').forEach(tab => {
    tab.addEventListener('click', () => { container.querySelectorAll('.category-tab').forEach(t => t.classList.remove('active')); tab.classList.add('active'); currentCategory = tab.dataset.category; if (currentQuery) { currentPage = 1; performSearch(currentQuery, 1); } });
  });
}
setupCategoryTabs(document.getElementById('categoryTabs'));
setupCategoryTabs(document.getElementById('resultsCategoryTabs'));

// === View Transitions ===
function showView(view) {
  const current = document.querySelector('.view.active');
  if (current === view) return;
  current.classList.remove('active');
  current.classList.add('transitioning-out');
  setTimeout(() => { current.classList.remove('transitioning-out'); view.classList.add('active'); }, 200);
}
backToHome.addEventListener('click', () => { showView(landingView); searchInputLanding.value = ''; searchInputLanding.focus(); });

// === Search Forms ===
searchFormLanding.addEventListener('submit', (e) => { e.preventDefault(); const q = searchInputLanding.value.trim(); if (q) doSearch(q); });
searchFormResults.addEventListener('submit', (e) => { e.preventDefault(); const q = searchInputResults.value.trim(); if (q) doSearch(q); });

function doSearch(query) {
  // Check if the query looks like a URL — offer direct navigation
  const urlPattern = /^(https?:\/\/)?[\w.-]+\.(com|net|org|io|dev|co|me|app|xyz|info|biz|us|uk|ca|edu|gov)(\/\S*)?$/i;
  if (urlPattern.test(query.trim())) {
    let url = query.trim();
    if (!url.startsWith('http')) url = 'https://' + url;
    window.open(url, '_blank');
    return;
  }

  currentQuery = query;
  currentPage = 1;
  addToHistory(query);
  suggestionsLanding.classList.remove('visible');
  suggestionsResults.classList.remove('visible');
  searchInputResults.value = query;
  showView(resultsView);
  performSearch(query, 1);
}

// === Perform Search (with auto-retry and stats) ===
async function performSearch(query, page) {
  resultsContainer.innerHTML = `<div class="loading"><div class="loading-spinner"></div><div class="loading-text">searching...</div></div>`;
  resultsInfo.textContent = '';
  pagination.innerHTML = '';
  searchStats.innerHTML = '';

  const timeFilter = dateFilter.value || dateFilterResults.value || '';
  const params = new URLSearchParams({ q: query, page, engine: currentEngine, category: currentCategory, safesearch: safeSearch ? '1' : '0' });
  if (timeFilter) params.set('time', timeFilter);

  try {
    const startTime = performance.now();
    let response = await fetch(`/api/search?${params}`);
    let data = await response.json();
    let totalTime = Math.round(performance.now() - startTime);

    // Auto-retry with fallback engine if failed or no results
    if ((!response.ok || !data.results || data.results.length === 0) && currentEngine !== 'all') {
      const retryParams = new URLSearchParams(params);
      retryParams.set('engine', 'all');
      const retryStart = performance.now();
      response = await fetch(`/api/search?${retryParams}`);
      data = await response.json();
      totalTime = Math.round(performance.now() - retryStart);
      if (data.results && data.results.length > 0) {
        data.retried = true;
      }
    } else if (!response.ok) {
      showError(data.error || 'Something went wrong');
      return;
    }

    displayResults(data, page, totalTime);
  } catch (err) {
    showError('Network error — is the server running?');
  }
}

function displayResults(data, page, totalTime) {
  let items = data.results || [];
  const totalBeforeFilter = items.length;

  // Filter ads/trackers
  items = items.filter(item => !isAdDomain(item.url));
  const blocked = totalBeforeFilter - items.length;

  if (items.length === 0) {
    resultsContainer.innerHTML = `<div class="error-message">no results found for "${escapeHtml(currentQuery)}"</div>`;
    searchStats.innerHTML = '';
    return;
  }

  // Engine speeds from response
  const engineSpeeds = data.engineSpeeds || {};
  const engineSpeedHtml = Object.entries(engineSpeeds).map(([eng, ms]) => {
    const speedClass = ms < 1500 ? 'fast' : ms < 3000 ? 'medium' : 'slow';
    return `<span class="engine-speed"><span class="speed-dot ${speedClass}"></span>${eng}: ${ms}ms</span>`;
  }).join(' ');

  // Stats bar
  searchStats.innerHTML = `
    <span class="stat-item"><span class="stat-value">${items.length}</span> results</span>
    <span class="stat-item fast"><span class="stat-value">${totalTime}ms</span> total</span>
    ${blocked > 0 ? `<span class="stat-item blocked"><span class="stat-value">${blocked}</span> ads blocked</span>` : ''}
    ${engineSpeedHtml ? `<span class="stat-item">${engineSpeedHtml}</span>` : ''}
    ${data.retried ? '<span class="stat-item" style="color:var(--green)">[retried]</span>' : ''}
  `;

  const numResults = items.length;
  const engines = [...new Set(items.flatMap(r => r.engines || []))];
  resultsInfo.textContent = `// ${numResults} results — page ${page} — via ${engines.join(', ')}`;

  resultsContainer.innerHTML = items.map((item) => {
    const domain = getDomain(item.url);
    const isBookmarked = getBookmarks().some(b => b.url === item.url);
    return `
      <div class="result-item">
        <div class="result-actions">
          <button class="result-action-btn bookmark-btn" data-url="${escapeHtml(item.url)}" data-title="${escapeHtml(item.title)}">${isBookmarked ? '[x]' : '[+]'}</button>
        </div>
        <div class="result-url">${escapeHtml(domain)}</div>
        <div class="result-title"><a href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.title || item.url)}</a></div>
        ${item.content ? `<div class="result-snippet">${escapeHtml(item.content)}</div>` : ''}
        ${item.engines && item.engines.length > 0 ? `<div class="result-engines">${item.engines.map(e => `<span class="engine-tag">${escapeHtml(e)}</span>`).join('')}</div>` : ''}
      </div>`;
  }).join('');

  // Bookmark buttons
  resultsContainer.querySelectorAll('.bookmark-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const url = btn.dataset.url, title = btn.dataset.title;
      if (getBookmarks().some(b => b.url === url)) { removeBookmark(url); btn.textContent = '[+]'; }
      else { addBookmark(title, url); btn.textContent = '[x]'; }
    });
  });

  renderPagination(page, items.length);
}

function renderPagination(page, resultCount) {
  const hasPrev = page > 1;
  const hasNext = resultCount >= 8;
  if (!hasPrev && !hasNext) { pagination.innerHTML = ''; return; }
  pagination.innerHTML = `
    <button id="prevBtn" ${!hasPrev ? 'disabled' : ''}>← prev</button>
    <span class="page-indicator">page ${page}</span>
    <button id="nextBtn" ${!hasNext ? 'disabled' : ''}>next →</button>`;
  if (hasPrev) document.getElementById('prevBtn').addEventListener('click', () => { currentPage = page - 1; performSearch(currentQuery, currentPage); window.scrollTo({ top: 0, behavior: 'smooth' }); });
  if (hasNext) document.getElementById('nextBtn').addEventListener('click', () => { currentPage = page + 1; performSearch(currentQuery, currentPage); window.scrollTo({ top: 0, behavior: 'smooth' }); });
}

// === Helpers ===
function getDomain(url) { try { return new URL(url).hostname; } catch { return url; } }
function showError(message) { resultsContainer.innerHTML = `<div class="error-message">// error: ${escapeHtml(message)}</div>`; resultsInfo.textContent = ''; pagination.innerHTML = ''; searchStats.innerHTML = ''; }
function escapeHtml(str) { const div = document.createElement('div'); div.textContent = str; return div.innerHTML; }

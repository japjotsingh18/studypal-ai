'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const STORE = 'studypal.cozy.v1';
  const modes = { focus: 25 * 60, short: 5 * 60, long: 15 * 60 };
  const gameInfo = [
    {id:'ladder', name:'Word Ladder', icon:'↥', color:'sage', desc:'Connect two words, one letter at a time.', tag:'WORDS · PUZZLE', fresh:true},
    {id:'difference', name:'Spot the Difference', icon:'◉', color:'peach', desc:'Find three changes in a cozy desk scene.', tag:'OBSERVATION · 3 FINDS', fresh:true},
    { id: 'scramble', name: 'Word Scramble', icon: 'Aa', color: 'sage', desc: 'A little wordplay to clear your head.', tag: 'WORDS · AT YOUR PACE', fresh: true },
    { id: 'memory', name: 'Memory Match', icon: '▦', color: 'peach', desc: 'Find the pairs. Find your flow.', tag: 'MEMORY · 8 PAIRS', fresh: true },
    { id: 'quiz', name: 'Brain Flash', icon: 'ϟ', color: 'lavender', desc: 'Small questions. Fresh connections.', tag: 'QUICK THINKING · 5 QUESTIONS' },
    { id: 'palindrome', name: 'Palindrome Play', icon: '↔', color: 'sage', desc: 'Words that come full circle.', tag: 'WORDPLAY · AT YOUR PACE' },
    { id: 'emoji', name: 'Emoji Echo', icon: '☺', color: 'peach', desc: 'Watch, remember, and repeat.', tag: 'PATTERNS · GROWING SEQUENCES' }
  ];
  let state = { sessions: [], best: {}, focusLength: 25, shortLength: 5, longLength: 15, gamesUnlocked: false, draft: null };
  let storageAvailable = true;
  try {
    const saved = JSON.parse(localStorage.getItem(STORE) || 'null');
    if (saved && typeof saved === 'object') {
      state.sessions = Array.isArray(saved.sessions) ? saved.sessions.filter(s => s && typeof s.id === 'string' && Number.isFinite(s.seconds) && s.seconds > 0 && !Number.isNaN(Date.parse(s.date)) && typeof s.task === 'string') : [];
      state.best = saved.best && typeof saved.best === 'object' ? saved.best : {};
      for (const kind of Object.keys(modes)) {
        const key = kind + 'Length';
        if (Number.isInteger(saved[key]) && saved[key] >= 1 && saved[key] <= 1440) {
          state[key] = saved[key];
        }
      }
      state.gamesUnlocked = saved.gamesUnlocked === true;
      state.draft = saved.draft;
    }
  } catch { storageAvailable = false; }
  function persist() {
    try { localStorage.setItem(STORE, JSON.stringify(state)); }
    catch { if (storageAvailable) toast('Browser storage is unavailable. Your progress will last for this visit only.'); storageAvailable = false; }
  }
  let toastTimeout;
  function toast(message) {
    $('toast').textContent = message; $('toast').hidden = false;
    clearTimeout(toastTimeout); toastTimeout = setTimeout(() => { $('toast').hidden = true; }, 5000);
  }
  const dateKey = date => { const d = new Date(date); return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`; };
  const today = () => dateKey(new Date());
  const minutes = seconds => Math.round(seconds / 60);
  const durationLabel = seconds => seconds < 60 ? `${Math.floor(seconds)} sec` : `${minutes(seconds)} min`;
  const uid = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`;
  function navigate(view) {
    if (!['focus', 'history', 'games', 'assistant'].includes(view)) view = 'focus';
    document.querySelectorAll('.view').forEach(el => { el.hidden = el.id !== `view-${view}`; });
    document.querySelectorAll('.nav-item').forEach(el => { el.classList.toggle('active', el.dataset.view === view); if (el.dataset.view === view) el.setAttribute('aria-current', 'page'); else el.removeAttribute('aria-current'); });
    if (location.hash !== `#${view}`) history.replaceState(null, '', `#${view}`);
    if (view === 'history') renderHistory();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
  document.querySelectorAll('[data-view]').forEach(btn => btn.addEventListener('click', () => navigate(btn.dataset.view)));
  window.addEventListener('hashchange', () => navigate(location.hash.slice(1)));
  $('today-date').textContent = new Date().toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });

  // Wall-clock timing keeps the session accurate when the tab is in the background.
  let mode = 'focus', total = state.focusLength * 60, elapsed = 0, startedAt = null;
  let activeSessionId = uid();
  for (const kind of Object.keys(modes)) {
    modes[kind] = state[kind + 'Length'] * 60;
    $(kind + '-length').value = String(state[kind + 'Length']);
  }
  const draft = state.draft;
  if (draft && ['focus', 'short', 'long'].includes(draft.mode) && Number.isFinite(draft.total) && draft.total >= 60 && draft.total <= 86400 && Number.isFinite(draft.elapsed) && draft.elapsed >= 0 && draft.elapsed <= draft.total) {
    mode = draft.mode; total = draft.total; elapsed = draft.elapsed;
    startedAt = Number.isFinite(draft.startedAt) && draft.startedAt <= Date.now() ? draft.startedAt : null;
    activeSessionId = typeof draft.id === 'string' ? draft.id : uid();
    $('focus-task').value = typeof draft.task === 'string' ? draft.task.slice(0,120) : '';
  }
  function secondsElapsed() { return Math.min(total, elapsed + (startedAt === null ? 0 : Math.max(0, (Date.now() - startedAt) / 1000))); }
  function saveDraft() {
    state.draft = { id: activeSessionId, mode, total, elapsed, startedAt, task: $('focus-task').value };
    persist();
  }
  function renderTimer() {
    const spent = secondsElapsed();
    const remaining = Math.max(0, Math.ceil(total - spent));
    $('timer').textContent = `${String(Math.floor(remaining / 60)).padStart(2, '0')}:${String(remaining % 60).padStart(2, '0')}`;
    $('timer-orbit').style.setProperty('--progress', `${spent / total * 360}deg`);
    $('start-timer').textContent = startedAt !== null ? 'Ⅱ  Pause for a moment' : spent ? '▷  Keep going' : mode === 'focus' ? '▷  Let’s focus' : '▷  Take a breather';
    $('timer-status').textContent = startedAt !== null ? (mode === 'focus' ? 'A little more focused' : 'Taking a breather') : spent ? 'On your own time' : 'Ready when you are';
    $('timer-overline').textContent = mode === 'focus' ? 'LET’S GROW A LITTLE' : 'A LITTLE ROOM TO BREATHE';
    $('timer-caption').textContent = mode === 'focus' ? 'a fresh start, just for you' : 'rest is productive, too';
    $('finish-timer').hidden = spent < 1;
    for (const kind of Object.keys(modes)) {
      $(kind + '-length').disabled = kind === mode && (spent > 0 || startedAt !== null);
    }
    document.querySelectorAll('[data-mode]').forEach(btn => btn.classList.toggle('selected', btn.dataset.mode === mode));
  }
  function pauseTimer() { if (startedAt !== null) { elapsed = secondsElapsed(); startedAt = null; saveDraft(); renderTimer(); updateGameAccess(); } }
  function saveSession(seconds) {
    if (mode !== 'focus' || seconds < 1 || state.sessions.some(s => s.id === activeSessionId)) return;
    state.sessions.unshift({ id: activeSessionId, seconds: Math.floor(seconds), task: $('focus-task').value.trim() || 'A little focused time', date: new Date().toISOString() });
    persist(); renderStats(); renderHistory();
  }
  function resetTimer() { startedAt = null; elapsed = 0; total = modes[mode]; activeSessionId = uid(); saveDraft(); renderTimer(); updateGameAccess(); }
  function completeTimer() {
    if (mode === 'focus') {
      state.gamesUnlocked = true;
      updateGameAccess();
    }
    saveSession(total);
    const wasFocus = mode === 'focus'; resetTimer();
    toast(wasFocus ? 'A little win! Your session is saved and the break room is unlocked.' : 'Feeling refreshed? Your next little step is waiting.');
  }
  $('start-timer').addEventListener('click', () => {
    if (startedAt !== null) pauseTimer();
    else { startedAt = Date.now(); saveDraft(); renderTimer(); updateGameAccess(); }
  });
  $('finish-timer').addEventListener('click', () => {
    const spent = secondsElapsed(); if (spent >= total) { completeTimer(); return; } saveSession(spent); resetTimer(); toast(mode === 'focus' ? 'Your focus session is saved. Every little bit counts.' : 'Break finished. Welcome back.');
  });
  let pendingReset = null;
  function requestReset(action) {
    if (secondsElapsed() >= 1) { pendingReset = action; $('confirm-dialog').showModal(); }
    else action();
  }
  $('reset-timer').addEventListener('click', () => requestReset(resetTimer));
  $('confirm-reset').addEventListener('click', () => { $('confirm-dialog').close(); if (pendingReset) pendingReset(); pendingReset = null; });
  document.querySelectorAll('[data-mode]').forEach(btn => btn.addEventListener('click', () => {
    if (mode === btn.dataset.mode) return;
    requestReset(() => { mode = btn.dataset.mode; resetTimer(); });
  }));
  for (const kind of Object.keys(modes)) {
    const field = $(kind + '-length');
    field.addEventListener('change', () => {
      const value = Number(field.value);
      if (!Number.isInteger(value) || value < 1 || value > 1440) {
        field.value = String(state[kind + 'Length']);
        toast('Enter a whole number from 1 to 1,440 minutes.');
        return;
      }
      state[kind + 'Length'] = value;
      modes[kind] = value * 60;
      if (kind === mode) resetTimer();
      else persist();
    });
  }
  $('focus-task').addEventListener('input', saveDraft);
  window.addEventListener('pagehide', saveDraft);
  setInterval(() => { if (startedAt !== null && secondsElapsed() >= total) completeTimer(); else renderTimer(); }, 250);
  function renderStats() {
    const sessionsToday = state.sessions.filter(s => dateKey(s.date) === today());
    $('stat-time').textContent = durationLabel(sessionsToday.reduce((sum,s) => sum + s.seconds, 0));
    $('stat-sessions').textContent = sessionsToday.length;
    const dates = new Set(state.sessions.map(s => dateKey(s.date)));
    let streak = 0; const cursor = new Date();
    if (!dates.has(dateKey(cursor))) cursor.setDate(cursor.getDate() - 1);
    while (dates.has(dateKey(cursor))) { streak++; cursor.setDate(cursor.getDate() - 1); }
    $('stat-streak').textContent = `${streak} ${streak === 1 ? 'day' : 'days'}`;
  }
  function renderHistory() {
    const chart = $('weekly-chart'); chart.replaceChildren();
    const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (6 - i)); return { date: d, seconds: state.sessions.filter(s => dateKey(s.date) === dateKey(d)).reduce((sum,s) => sum + s.seconds, 0) }; });
    const max = Math.max(60, ...days.map(d => d.seconds));
    for (const day of days) {
      const column = document.createElement('div'); column.className = `chart-day${dateKey(day.date) === today() ? ' today' : ''}`;
      const value = document.createElement('span'); value.textContent = durationLabel(day.seconds);
      const bar = document.createElement('div'); bar.className = 'chart-bar'; bar.style.height = `${Math.max(2, day.seconds / max * 145)}px`;
      const label = document.createElement('span'); label.textContent = day.date.toLocaleDateString(undefined, { weekday: 'short' });
      column.append(value, bar, label); chart.append(column);
    }
    $('history-total').textContent = `${state.sessions.length} SESSIONS · ${durationLabel(state.sessions.reduce((n,s) => n+s.seconds,0))} TOTAL`;
    const list = $('session-list'); list.replaceChildren();
    if (!state.sessions.length) { const empty = document.createElement('p'); empty.className = 'empty-state'; empty.textContent = 'Your story starts with one session. Settle in and give yourself a little focused time.'; list.append(empty); }
    for (const session of state.sessions) {
      const row = document.createElement('div'); row.className = 'session-row';
      const icon = document.createElement('span'); icon.className = 'stat-icon sage'; icon.textContent = '✓';
      const text = document.createElement('div'); const title = document.createElement('strong'); title.textContent = session.task;
      const date = document.createElement('small'); date.textContent = new Date(session.date).toLocaleString(undefined, { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
      const duration = document.createElement('span'); duration.textContent = durationLabel(session.seconds);
      text.append(title,date); row.append(icon,text,duration); list.append(row);
    }
  }
  $('export-history').addEventListener('click', () => {
    if (!state.sessions.length) { toast('Finish your first session to start your journal.'); return; }
    // Prefix spreadsheet formulas so exported task names remain plain text.
    const csvCell = text => `"${String(text).replace(/^[=+@\-\t\r]/, "'$&").replace(/"/g, '""')}"`;
    const rows = [['Date','Task','Seconds'], ...state.sessions.map(s => [s.date,s.task,s.seconds])];
    const url = URL.createObjectURL(new Blob([rows.map(r => r.map(csvCell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a'); link.href = url; link.download = 'studypal-sessions.csv'; link.click(); setTimeout(() => URL.revokeObjectURL(url),1000);
  });

  // API credentials and chat intentionally live only inside this closure, never storage.
  const providers = {
    openrouter: {name:'OpenRouter', base:'https://openrouter.ai/api/v1', model:'openrouter/auto', keys:'https://openrouter.ai/settings/keys', models:'https://openrouter.ai/models'},
    openai: {name:'OpenAI', base:'https://api.openai.com/v1', model:'gpt-4o-mini', keys:'https://platform.openai.com/api-keys', models:'https://platform.openai.com/docs/models'},
    claude: {name:'Claude', base:'https://api.anthropic.com/v1', model:'claude-sonnet-4-5', keys:'https://platform.claude.com/settings/keys', models:'https://platform.claude.com/docs/en/about-claude/models/overview'}
  };
  let provider = 'openrouter';
  function providerHeaders(id, key) {
    return id === 'claude'
      ? {'x-api-key':key, 'anthropic-version':'2023-06-01', 'anthropic-dangerous-direct-browser-access':'true', 'Content-Type':'application/json'}
      : {Authorization:'Bearer '+key, 'Content-Type':'application/json'};
  }
  function providerFields() {
    const id = $('ai-provider').value;
    const config = providers[id];
    $('api-key').value = '';
    $('api-key').placeholder = id === provider && apiKey ? 'Leave blank to keep connected key' : 'Your '+config.name+' API key';
    $('ai-model').value = id === provider && model ? model : config.model;
    $('provider-key-link').href = config.keys;
    $('provider-key-link').textContent = 'Get a '+config.name+' key ↗';
    $('provider-model-link').href = config.models;
    $('settings-status').textContent = '';
  }
  $('ai-provider').addEventListener('change', providerFields);
  $('test-ai').addEventListener('click', async () => {
    const id = $('ai-provider').value;
    const key = $('api-key').value.trim() || (id === provider ? apiKey : '');
    if (!key) { $('settings-status').textContent = 'Enter a key first.'; return; }
    $('test-ai').disabled = true;
    $('settings-status').textContent = 'Checking connection…';
    try {
      const response = await fetch(providers[id].base+'/models', {
        headers:providerHeaders(id,key), signal:AbortSignal.timeout(15000)
      });
      $('settings-status').textContent = response.ok
        ? 'Connection verified. Model access is checked when you send a message.'
        : 'Connection failed ('+response.status+'). Check your key and account access.';
    } catch { $('settings-status').textContent = 'Could not connect. Check your network and provider access.'; }
    finally { $('test-ai').disabled = false; }
  });
  let apiKey = '', model = '', messages = [], chatBusy = false, requestController = null;
  function openSettings() { $('api-key').value = ''; $('api-key').placeholder = apiKey ? 'Key connected — leave blank to keep it' : 'sk-or-…'; $('ai-provider').value = provider; providerFields(); $('settings-dialog').showModal(); }
  $('open-settings').addEventListener('click', openSettings);
  $('chat-connect').addEventListener('click', openSettings);
  function updateConnection() {
    $('connection-label').textContent = apiKey ? 'Your AI is connected' : 'Connect your AI';
    document.querySelector('.connection-dot').classList.toggle('connected', !!apiKey);
    $('chat-connect').textContent = apiKey ? 'AI settings ↗' : 'Connect your AI ↗';
  }
  $('settings-form').addEventListener('submit', event => {
    event.preventDefault();
    const selectedProvider = $('ai-provider').value;
    const key = $('api-key').value.trim() || (selectedProvider === provider ? apiKey : '');
    const selectedModel = $('ai-model').value.trim();
    if (!key || key.length < 12) { $('settings-status').textContent = 'Enter your selected provider’s API key to continue.'; return; }
    if (!/^[a-zA-Z0-9_.~:/-]+$/.test(selectedModel)) { $('settings-status').textContent = 'Enter a valid model ID from your provider.'; return; }
    if (requestController) requestController.abort();
    if (provider !== selectedProvider) clearChat();
    provider = selectedProvider; apiKey = key; model = selectedModel; $('api-key').value = ''; updateConnection(); $('settings-dialog').close();
    toast('AI settings saved for this tab. Your key is verified with your first message.');
  });
  $('disconnect-ai').addEventListener('click', () => {
    if (requestController) requestController.abort(); apiKey = ''; model = ''; messages = []; $('api-key').value = ''; updateConnection(); clearChat(); $('settings-dialog').close(); toast('Disconnected. Your key and chat have been cleared.');
  });
  $('settings-dialog').addEventListener('close', () => { $('api-key').value = ''; });
  const welcome = $('chat-messages').firstElementChild.cloneNode(true);
  function clearChat() { if (requestController) requestController.abort(); messages = []; $('chat-messages').replaceChildren(welcome.cloneNode(true)); $('chat-status').textContent = ''; }
  $('clear-chat').addEventListener('click', clearChat);
  function addMessage(role, text) {
    $('chat-messages').querySelector('.chat-welcome')?.remove();
    const element = document.createElement('div'); element.className = `chat-message ${role}`;
    const label = document.createElement('strong'); label.textContent = role === 'user' ? 'YOU' : 'YOUR STUDY BUDDY';
    element.append(label, document.createTextNode(text)); $('chat-messages').append(element); $('chat-messages').scrollTop = $('chat-messages').scrollHeight;
  }
  $('chat-messages').addEventListener('click', event => { const chip = event.target.closest('[data-prompt]'); if (chip) { $('chat-input').value = chip.dataset.prompt; $('chat-input').focus(); } });
  $('chat-form').addEventListener('submit', async event => {
    event.preventDefault(); const text = $('chat-input').value.trim();
    if (!text || chatBusy) return;
    if (!apiKey) { openSettings(); return; }
    chatBusy = true; $('send-chat').disabled = true; $('clear-chat').disabled = true;
    $('chat-input').value = ''; addMessage('user',text); $('chat-status').textContent = 'Thinking it through…';
    const controller = new AbortController(); requestController = controller;
    const timeout = setTimeout(() => controller.abort(), 60000);
    const nextMessages = [...messages, { role: 'user', content: text }].slice(-20);
    try {
      const system = 'You are StudyPal, a warm, concise study buddy. Help students understand concepts, plan realistic study sessions, and practice with questions. Guide their thinking and be clear about uncertainty.';
      const payload = provider === 'claude'
        ? {model, system, messages:nextMessages, max_tokens:1200}
        : {model, messages:[{role:'system',content:system},...nextMessages], max_completion_tokens:1200};
      if (provider === 'openrouter') { payload.max_tokens = 1200; delete payload.max_completion_tokens; }
      const response = await fetch(providers[provider].base + (provider === 'claude' ? '/messages' : '/chat/completions'), {
        method: 'POST', headers: providerHeaders(provider,apiKey), signal: controller.signal,
        body: JSON.stringify(payload)
      });
      if (!response.ok) {
        const errors = { 401: 'That key wasn’t accepted. Check your provider key in AI settings.', 402:'Your provider account needs credits or billing access.', 403:'Your provider denied this request. Check your key permissions and model access.', 404:'That model isn’t available. Choose a current model ID in AI settings.', 429:'Your provider is receiving too many requests. Take a moment and try again.' };
        throw new Error(errors[response.status] || `Your AI provider couldn’t complete this request (${response.status}). Please try again.`);
      }
      const data = await response.json(); const reply = provider === 'claude' ? data.content?.filter(block => block.type === 'text').map(block => block.text).join('\n') : data.choices?.[0]?.message?.content;
      if (typeof reply !== 'string' || !reply.trim()) throw new Error('The model returned no text. Try another text model or rephrase your question.');
      if (controller.signal.aborted) return;
      messages = [...nextMessages,{ role:'assistant', content:reply }]; addMessage('assistant',reply); $('chat-status').textContent = '';
    } catch (error) {
      $('chat-status').textContent = error.name === 'AbortError' ? 'Request stopped. You can try again when you’re ready.' : error instanceof TypeError ? 'Couldn’t reach your provider. Check your connection and try again.' : error.message;
      if (!$('chat-input').value) $('chat-input').value = text;
    } finally { clearTimeout(timeout); chatBusy = false; requestController = null; $('send-chat').disabled = false; $('clear-chat').disabled = false; }
  });
  $('chat-input').addEventListener('keydown', event => { if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) { event.preventDefault(); $('chat-form').requestSubmit(); } });

  // A single cleanup boundary prevents old game callbacks affecting a new round.
  let currentGame = '', cleanupGame = () => {}, gameGeneration = 0;
  function gameButton(label, handler, className = 'secondary') { const btn = document.createElement('button'); btn.textContent = label; btn.className = className; btn.addEventListener('click',handler); return btn; }
  function setBest(score, lowerIsBetter = false) {
    const old = Number(state.best[currentGame]);
    if (!Number.isFinite(old) || (lowerIsBetter ? score < old : score > old)) { state.best[currentGame] = score; persist(); }
    $('game-best').textContent = `Personal best: ${state.best[currentGame] ?? '—'}${currentGame === 'memory' ? ' moves' : currentGame === 'ladder' ? ' steps' : ''}`;
  }
  function renderGameCards(id, items) {
    for (const game of items) {
      const card = document.createElement('button'); card.className = 'game-card'; card.dataset.game = game.id;
      card.innerHTML = `<span class="game-icon ${game.color}" aria-hidden="true">${game.icon}</span>${game.fresh ? '<span class="new-label">NEW</span>' : ''}<h3>${game.name}</h3><p>${game.desc}</p><span class="game-tag">${game.tag}</span><span class="game-arrow" aria-hidden="true">↗</span>`;
      card.addEventListener('click',() => openGame(game.id)); $(id).append(card);
    }
  }
  renderGameCards('preview-games',gameInfo.slice(0,3)); renderGameCards('all-games',gameInfo);
  function gamesAvailable() {
    return state.gamesUnlocked || (mode !== 'focus' && startedAt !== null && secondsElapsed() < total);
  }
  function updateGameAccess() {
    const unlocked = gamesAvailable();
    $('break-games').hidden = !(mode !== 'focus' && startedAt !== null);
    if (!unlocked && $('game-dialog').open) $('game-dialog').close();
    $('game-access').textContent = state.gamesUnlocked ? 'All seven games are unlocked.' : unlocked ? 'All seven games are available during this break.' : 'Start a break to play, or complete a focus timer to keep the games unlocked.';
    document.querySelectorAll('.game-card').forEach(card => {
      card.disabled = !unlocked;
      card.title = unlocked ? '' : 'Start a break or complete a focus timer to play';
      card.querySelector('.game-arrow').textContent = unlocked ? '↗' : '🔒';
    });
  }
  updateGameAccess();
  function openGame(id) {
    if (!gamesAvailable()) return;
    if (mode === 'focus') pauseTimer();
    currentGame = id; startGame(); $('game-dialog').showModal();
  }
  function startGame() {
    cleanupGame(); cleanupGame = () => {}; gameGeneration++;
    const game = gameInfo.find(g => g.id === currentGame);
    $('game-title').textContent = game.name; $('game-description').textContent = game.desc; $('game-content').replaceChildren();
    $('game-best').textContent = `Personal best: ${state.best[currentGame] ?? '—'}${currentGame === 'memory' ? ' moves' : currentGame === 'ladder' ? ' steps' : ''}`;
    ({ ladder: wordLadderGame, difference: differenceGame, scramble: scrambleGame, memory: memoryGame, quiz: quizGame, palindrome: palindromeGame, emoji: emojiGame })[currentGame]();
  }
  $('restart-game').addEventListener('click',startGame);
  $('game-dialog').addEventListener('close', () => { cleanupGame(); gameGeneration++; });
  function makeFeedback() { const p = document.createElement('p'); p.className = 'game-feedback'; p.setAttribute('role','status'); $('game-content').append(p); return p; }
  function shuffle(items) { const a = [...items]; for (let i = a.length-1; i>0; i--) { const j = Math.floor(Math.random()*(i+1)); [a[i],a[j]] = [a[j],a[i]]; } return a; }

  const ladderPuzzles = [
    ['COLD','WARM','COLD CORD CARD WARD WARM WORD WORM SOLD GOLD BOLD BARD HARD HARM FORM FORD FARM'],
    ['HEAD','TAIL','HEAD HEAL TEAL TELL TALL TAIL HEEL FEEL FELL FALL HALL HAIL MAIL MEAL SEAL REAL RAIL'],
    ['DARK','LIME','DARK DARN BARN BARE CARE CAME LAME LIME PARK LARK MARK MARE HARE HARM FARM FARE FAME DAME BARK']
  ];
  let ladderIndex = Math.floor(Math.random() * ladderPuzzles.length);
  function wordLadderGame() {
    const [start, target, pool] = ladderPuzzles[ladderIndex];
    ladderIndex = (ladderIndex + 1) % ladderPuzzles.length;
    const path = [start];
    const goal = document.createElement('h3');
    goal.textContent = start + ' → ' + target;
    const instructions = document.createElement('p');
    instructions.textContent = 'Reach the target by choosing words that differ from your current word by exactly one letter. Undo a step if you get stuck.';
    const trail = document.createElement('p');
    trail.setAttribute('aria-live','polite');
    const bank = document.createElement('div');
    bank.className = 'word-bank';
    const undo = gameButton('Undo last step', () => { path.pop(); draw(); });
    const next = gameButton('Next ladder →', startGame, 'primary');
    $('game-content').append(goal,instructions,trail,bank,undo,next);
    function draw() {
      const last = path[path.length - 1];
      const won = last === target;
      trail.textContent = path.join(' → ') + (won ? ' · Solved in ' + (path.length - 1) + ' steps!' : '');
      undo.disabled = path.length === 1 || won;
      next.hidden = !won;
      bank.replaceChildren();
      if (won) {
        setBest(path.length - 1, true);
        return;
      }
      for (const word of pool.split(' ').sort()) {
        const tile = gameButton(word, () => { path.push(word); draw(); });
        tile.disabled = path.includes(word) || [...word].filter((letter,i) => letter !== last[i]).length !== 1;
        bank.append(tile);
      }
    }
    draw();
  }

  const deskScenes = [
    {name:'Morning notes', items:['🌿','⏰','🖼️','📚','☕','✏️'], changes:{0:'🌵',2:'🗓️',5:'🖊️'}},
    {name:'Art afternoon', items:['🌷','🖼️','🪴','🎨','📓','🖌️'], changes:{1:'🪞',3:'🧵',4:'📖'}},
    {name:'Evening reading', items:['🌙','🕰️','🌱','📖','🫖','🕯️'], changes:{0:'⭐',4:'☕',5:'💡'}}
  ];
  const deskLabels = ['upper left','upper middle','upper right','desk left','desk middle','desk right'];
  let sceneIndex = Math.floor(Math.random() * deskScenes.length);
  function differenceGame() {
    const scene = deskScenes[sceneIndex];
    sceneIndex = (sceneIndex + 1) % deskScenes.length;
    const found = new Set();
    let misses = 0;
    const instructions = document.createElement('p');
    instructions.textContent = scene.name + ' · Compare the two desks. Select the three changed objects in the second scene.';
    const pair = document.createElement('div');
    pair.className = 'desk-pair';
    const result = document.createElement('p');
    result.setAttribute('role','status');
    result.textContent = '0 of 3 found';
    const next = gameButton('Next scene →', startGame, 'primary');
    next.hidden = true;
    $('game-content').append(instructions,pair,result,next);
    for (const changed of [false,true]) {
      const figure = document.createElement('figure');
      const caption = document.createElement('figcaption');
      caption.textContent = changed ? '2 · Find the differences' : '1 · Original desk';
      const desk = document.createElement('div');
      desk.className = 'desk-scene';
      figure.append(caption,desk);
      pair.append(figure);
      scene.items.forEach((original,i) => {
        const symbol = changed && scene.changes[i] ? scene.changes[i] : original;
        const tile = changed ? gameButton(symbol, () => select(i,tile,desk), 'desk-object') : document.createElement('span');
        tile.textContent = symbol;
        if (changed) tile.setAttribute('aria-label',deskLabels[i] + ' ' + symbol);
        desk.append(tile);
      });
    }
    function select(i,tile,desk) {
      if (found.has(i)) return;
      if (!scene.changes[i]) {
        misses++;
        result.textContent = 'That object matches. ' + found.size + ' of 3 found.';
        return;
      }
      found.add(i);
      tile.classList.add('found');
      tile.disabled = true;
      result.textContent = found.size + ' of 3 found.';
      if (found.size === 3) {
        Array.from(desk.children).forEach(item => { item.disabled = true; });
        const score = Math.max(1, 10 - misses);
        setBest(score);
        result.textContent = 'All three found! Score: ' + score + ' / 10.';
        next.hidden = false;
      }
    }
  }

  function scrambleGame() {
    const words = shuffle([{word:'GARDEN',hint:'A place where things grow'},{word:'PENCIL',hint:'A trusty tool for your notes'},{word:'CURIOUS',hint:'Always wanting to learn more'},{word:'PLANET',hint:'A world orbiting a star'},{word:'CHAPTER',hint:'One part of a book'},{word:'BALANCE',hint:'A little work, a little rest'},{word:'BREATHE',hint:'Slow down and do this'},{word:'JOURNEY',hint:'Every small step is part of one'},{word:'COFFEE',hint:'A familiar study companion'},{word:'LEARN',hint:'Discover something new'}]);
    let index=0,score=0;
    const prompt=document.createElement('div'); prompt.className='game-prompt';
    const hint=document.createElement('p'); const form=document.createElement('form'); form.className='game-form';
    const input=document.createElement('input'); input.setAttribute('aria-label','Unscrambled word'); input.placeholder='Your word…'; input.autocomplete='off';
    const check=document.createElement('button'); check.className='primary'; check.textContent='Check';
    form.append(input,check); $('game-content').append(prompt,hint,form); const feedback=makeFeedback();
    function next() { let scrambled=shuffle(words[index].word.split('')).join(''); if (scrambled===words[index].word) scrambled=scrambled.slice(1)+scrambled[0]; prompt.textContent=scrambled; hint.textContent=words[index].hint; input.value=''; }
    form.addEventListener('submit',e=>{ e.preventDefault(); if(input.value.trim().toUpperCase()!==words[index].word){feedback.textContent='Almost! Try another arrangement.';return;} score++; setBest(score); index++; if(index===words.length){feedback.textContent=`You found all ${score} words. A lovely little win!`; input.disabled=true; check.disabled=true;}else{feedback.textContent=`Nice work! ${score} words found.`;next();} }); next();
  }
  function memoryGame() {
    const deck=shuffle(['🌿','☀️','🍄','🌷','☕','📚','🍋','🦋'].flatMap(x=>[x,x]));
    const board=document.createElement('div'); board.className='memory-board'; const score=document.createElement('p'); score.className='game-score'; $('game-content').append(score,board); const feedback=makeFeedback();
    let first=null,locked=false,moves=0,pairs=0,timeout;
    score.textContent='0 moves · 0 of 8 pairs';
    deck.forEach((symbol,i)=>{const btn=gameButton('✧',()=>{
      if(locked || btn===first || btn.classList.contains('matched'))return;
      btn.textContent=symbol;btn.setAttribute('aria-label',`Card ${i+1}: ${symbol}`);
      if(!first){first=btn;return;} moves++; const previous=first;first=null;
      if(previous.dataset.symbol===symbol){previous.classList.add('matched');btn.classList.add('matched');pairs++;previous.disabled=true;btn.disabled=true;if(pairs===8){setBest(moves,true);feedback.textContent='All paired up! A little reset for your mind.';}}
      else{locked=true;timeout=setTimeout(()=>{previous.textContent='✧';btn.textContent='✧';previous.setAttribute('aria-label',`Card ${Number(previous.dataset.index)+1}, face down`);btn.setAttribute('aria-label',`Card ${i+1}, face down`);locked=false;},850);}
      score.textContent=`${moves} moves · ${pairs} of 8 pairs`;
    },'');btn.dataset.symbol=symbol;btn.dataset.index=i;btn.setAttribute('aria-label',`Card ${i+1}, face down`);board.append(btn);});cleanupGame=()=>clearTimeout(timeout);
  }
  function quizGame() {
    const questions=shuffle([
      {q:'What is 12 × 8?',a:['86','96','108','112'],correct:1}, {q:'Which number comes next: 2, 4, 8, 16, …?',a:['18','24','32','64'],correct:2},
      {q:'A square has a perimeter of 36. What is its area?',a:['36','72','81','144'],correct:2}, {q:'Which is the only even prime number?',a:['0','2','4','6'],correct:1},
      {q:'What is 15% of 200?',a:['15','20','30','45'],correct:2}, {q:'If all roses are flowers, are all flowers roses?',a:['Yes','No','Only red flowers','Only in spring'],correct:1},
      {q:'What is the next letter: A, C, E, G, …?',a:['H','I','J','K'],correct:1}, {q:'How many minutes are in 2.5 hours?',a:['125','130','150','250'],correct:2},
      {q:'A book costs $12 after a 25% discount. Original price?',a:['$15','$16','$18','$20'],correct:1}, {q:'Which fraction is largest?',a:['1/2','2/3','3/5','5/8'],correct:1}
    ]).slice(0,5);let index=0,points=0;
    const status=document.createElement('p');status.className='game-score';const question=document.createElement('h3');const choices=document.createElement('div');choices.className='game-choices';$('game-content').append(status,question,choices);const feedback=makeFeedback();
    function show(){const q=questions[index];status.textContent=`Question ${index+1} of 5 · ${points} correct`;question.textContent=q.q;choices.replaceChildren();feedback.replaceChildren();q.a.forEach((a,i)=>choices.append(gameButton(a,()=>{Array.from(choices.children).forEach(b=>{b.disabled=true;});if(i===q.correct){points++;feedback.textContent='That’s it! A little spark of clarity.';}else feedback.textContent=`A new little fact: the answer is ${q.a[q.correct]}.`;feedback.append(document.createElement('br'),gameButton(index===4?'See results →':'Next question →',()=>{index++;if(index===5){setBest(points);question.textContent=`${points} out of 5. Keep that curiosity.`;choices.replaceChildren();feedback.replaceChildren();status.textContent='A little brain break, complete.';}else show();},'text-button'));})));}show();
  }
  function palindromeGame() {
    const intro=document.createElement('p');intro.textContent='Try a word or phrase that reads the same forward and backward. Each unique palindrome earns a point. At least 3 letters, please.';
    const form=document.createElement('form');form.className='game-form';const input=document.createElement('input');input.placeholder='e.g. racecar';input.maxLength=120;input.setAttribute('aria-label','Word or phrase');input.autocomplete='off';const btn=document.createElement('button');btn.textContent='Check';btn.className='primary';form.append(input,btn);$('game-content').append(intro,form);const feedback=makeFeedback();const found=new Set();
    form.addEventListener('submit',e=>{e.preventDefault();const word=input.value.toLowerCase().replace(/[^a-z]/g,'');if(word.length<3){feedback.textContent='Try a word with at least 3 letters.';return;}if(word!==word.split('').reverse().join('')){feedback.textContent='Not quite a palindrome. Think of level, radar, or something new.';return;}if(found.has(word)){feedback.textContent='You found that one already. What else comes to mind?';return;}found.add(word);setBest(found.size);feedback.textContent=`A perfect little reflection! ${found.size} unique ${found.size===1?'palindrome':'palindromes'} found.`;input.value='';input.focus();});
  }
  function emojiGame() {
    const symbols=['🌿','☀️','🌷','☕','🍋','🦋'];let sequence=[],position=0,accepting=false,timers=[];
    const status=document.createElement('p');status.className='game-score';const board=document.createElement('div');board.className='sequence-board';$('game-content').append(status,board);const feedback=makeFeedback();
    const buttons=symbols.map((symbol,i)=>{const btn=gameButton(symbol,()=>{
      if (!accepting) return;
      btn.classList.remove('echo-tap');
      void btn.offsetWidth; // Restart the pulse even for two taps on the same tile.
      btn.classList.add('echo-tap');
      status.textContent = `Round ${sequence.length} · Entered ${position + 1} of ${sequence.length} · ${symbol}`;
      if(i!==sequence[position]){accepting=false;buttons.forEach(b=>{b.disabled=true;});const completed=sequence.length-1;setBest(completed);feedback.textContent=`A good little try! You completed ${completed} ${completed===1?'round':'rounds'}. Start again when you’re ready.`;return;}
      position++;if(position===sequence.length){accepting=false;buttons.forEach(b=>{b.disabled=true;});setBest(sequence.length);feedback.textContent='You got it. Let’s grow the pattern.';timers.push(setTimeout(nextRound,1000));}
    },'');btn.addEventListener('animationend', () => btn.classList.remove('echo-tap'));btn.setAttribute('aria-label',['Leaf','Sun','Flower','Coffee','Lemon','Butterfly'][i]);board.append(btn);return btn;});
    function nextRound(){sequence.push(Math.floor(Math.random()*6));position=0;accepting=false;buttons.forEach(b=>{b.disabled=true;});status.textContent=`Round ${sequence.length} · Watch the pattern`;feedback.textContent='Watch closely…';sequence.forEach((i,n)=>{timers.push(setTimeout(()=>buttons[i].classList.add('lit'),n*800+500));timers.push(setTimeout(()=>buttons[i].classList.remove('lit'),n*800+1050));});timers.push(setTimeout(()=>{accepting=true;buttons.forEach(b=>{b.disabled=false;});status.textContent = `Round ${sequence.length} · Your turn · 0 of ${sequence.length}`;feedback.textContent='Your turn. Repeat the pattern.';},sequence.length*800+500));}
    cleanupGame=()=>timers.forEach(clearTimeout);nextRound();
  }
  document.querySelectorAll('[data-close]').forEach(btn=>btn.addEventListener('click',()=>$(btn.dataset.close).close()));
  navigate(location.hash.slice(1));renderStats();renderHistory();renderTimer();updateConnection();
  if (startedAt !== null && secondsElapsed() >= total) completeTimer();
  if (!storageAvailable) toast('Browser storage is unavailable. Progress will last for this visit only.');
})();

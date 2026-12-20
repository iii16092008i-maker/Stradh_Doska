/* ==========================================================================
   ClueBook Editor — редактор данных ClueBook с сохранением на сервере
   ========================================================================== */
(() => {
  'use strict';

  // ---------------------------------------------------------------------------
  // Константы и утилиты
  // ---------------------------------------------------------------------------
  const TABS = [
    { key: 'notes', label: 'Заметки', icon: '📝', title: 'Заметки', desc: 'Записи, улики, наблюдения и слухи кампании', add: '＋ Заметка' },
    { key: 'npc', label: 'NPC / Персонажи', icon: '🎭', title: 'NPC и Персонажи', desc: 'Досье неигровых персонажей: статус, локация, отношение и заметки', add: '＋ NPC' },
    { key: 'locations', label: 'Локации', icon: '🗺️', title: 'Локации', desc: 'Места, здания и поселения кампании', add: '＋ Локация' },
    { key: 'quests', label: 'Задания', icon: '📜', title: 'Задания', desc: 'Активные и завершённые задачи расследования', add: '＋ Задание' },
    { key: 'timeline', label: 'Хронология', icon: '⏳', title: 'Хронология', desc: 'События и важные даты кампании', add: '＋ Событие' },
    { key: 'gallery', label: 'Галерея', icon: '📸', title: 'Галерея', desc: 'Изображения, портреты, карты и документы', add: '＋ Изображение' },
    { key: 'board', label: 'Доска связей', icon: '🕸️', title: 'Доска связей', desc: 'Интерактивная доска: перетаскивание карточек, связи, пины и подписи', add: '' }
  ];
  const TAB_BY_KEY = Object.fromEntries(TABS.map((t) => [t.key, t]));
  const LIST_TABS = ['notes', 'npc', 'locations', 'quests', 'timeline', 'gallery'];
  const PALETTE = ['yellow', 'red', 'green', 'blue', 'purple', 'orange', 'teal', 'pink', 'brown'];
  const COLOR_HEX = {
    yellow: '#ffd940', red: '#ff6b6b', green: '#7add80', blue: '#6bccff',
    purple: '#d47aec', orange: '#ffb642', teal: '#51e0d3', pink: '#ff80b3', brown: '#b99384'
  };
  const COLOR_GRADIENT = {
    yellow: 'linear-gradient(135deg, #fff7c2 0%, #fff185 50%, #ffd940 100%)',
    red: 'linear-gradient(135deg, #ffd1d1 0%, #ffb8b8 50%, #ff6b6b 100%)',
    green: 'linear-gradient(135deg, #d3f9d4 0%, #bcf5be 50%, #7add80 100%)',
    blue: 'linear-gradient(135deg, #d8f3ff 0%, #bdebff 50%, #6bccff 100%)',
    purple: 'linear-gradient(135deg, #f7dfff 0%, #eec9f7 50%, #d47aec 100%)',
    orange: 'linear-gradient(135deg, #fff0c7 0%, #ffe4a3 50%, #ffb642 100%)',
    teal: 'linear-gradient(135deg, #d7f9f7 0%, #bdf2ef 50%, #51e0d3 100%)',
    pink: 'linear-gradient(135deg, #ffe3ee 0%, #ffd1e3 50%, #ff80b3 100%)',
    brown: 'linear-gradient(135deg, #ebe1dd 0%, #dccbc4 50%, #b99384 100%)'
  };
  const PIN_ICONS = [
    ['fa-thumbtack', '📌'], ['fa-map-pin', '📍'], ['fa-map-marker-alt', '🗺️'],
    ['fa-skull', '💀'], ['fa-question', '❓'], ['fa-star', '⭐'],
    ['fa-crosshairs', '🎯'], ['fa-fire', '🔥'], ['fa-eye', '👁️'],
    ['fa-exclamation', '❗'], ['fa-heart', '❤️'], ['fa-shield-alt', '🛡️'],
    ['fa-gem', '💎'], ['fa-key', '🗝️']
  ];
  const PIN_EMOJI = Object.fromEntries(PIN_ICONS);
  const NPC_STATUS = {
    alive: { label: 'Жив', emoji: '💓' },
    dead: { label: 'Погиб', emoji: '💀' },
    unknown: { label: 'Неизвестно', emoji: '❓' }
  };
  const QUEST_STATUS = {
    active: { label: 'Активно', emoji: '⏳' },
    completed: { label: 'Выполнено', emoji: '✅' },
    failed: { label: 'Провалено', emoji: '❌' }
  };

  const state = {
    data: null,
    activeTab: 'notes',
    viewMode: 'grid',
    search: '',
    filters: { npcStatus: 'all', questStatus: 'all', folderId: 'all' },
    sort: 'manual',
    editing: null,
    saving: false,
    dirty: false,
    rev: 0,
    saveTimer: null,
    apiOk: false,
    board: {
      zoom: 1, panX: 0, panY: 0, initialized: false,
      drag: null, suppressClick: false
    },
    connectMode: false,
    connectSource: null,
    placeMode: null,
    linkModal: { index: -1, colorTouched: false },
    manage: { kind: '', tab: '', items: [] },
    fabOpen: false
  };

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function esc(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function uid() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let out = '';
    for (let i = 0; i < 16; i++) out += chars[Math.floor(Math.random() * chars.length)];
    return out;
  }
  function deepClone(obj) { return JSON.parse(JSON.stringify(obj)); }
  function stripHtml(value) {
    return String(value ?? '')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|li|h[1-6])>/gi, '\n')
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&')
      .replace(/&lt;/gi, '<').replace(/&gt;/gi, '>').replace(/&quot;/gi, '"').replace(/&#39;/gi, "'")
      .replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  }
  function oneLine(value) { return stripHtml(value).replace(/\s*\n\s*/g, ' ').replace(/\s{2,}/g, ' ').trim(); }
  function firstLine(value) { return stripHtml(value).split('\n').map((l) => l.trim()).find(Boolean) || ''; }
  function truncate(value, max) {
    const s = String(value ?? '');
    return s.length > max ? s.slice(0, max - 1).trimEnd() + '…' : s;
  }
  function imgUrl(img) { return './assets/cluebook/' + String(img || '').replace(/^\/+/, ''); }
  function toHexColor(value, fallback) {
    const s = String(value || '').trim();
    if (/^#[0-9a-f]{6}$/i.test(s)) return s;
    if (/^#[0-9a-f]{3}$/i.test(s)) return '#' + s.slice(1).split('').map((c) => c + c).join('');
    return fallback;
  }
  function folderHex(color) { return COLOR_HEX[color] || (/^#[0-9a-f]{3,8}$/i.test(String(color || '')) ? color : '#d47aec'); }
  function sortValue(e) {
    const n = Number(e.sort);
    if (!Number.isFinite(n) || n === 9999) return Number.MAX_SAFE_INTEGER;
    return n;
  }
  function toast(message, duration = 2400) {
    const el = $('#edToast');
    if (!el) return;
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => el.classList.remove('show'), duration);
  }

  function normalizeData(raw) {
    const d = raw && typeof raw === 'object' ? raw : {};
    let folders = d.folders;
    if (folders && !Array.isArray(folders)) {
      folders = Object.entries(folders).map(([id, f]) => ({ id, ...(f || {}) }));
    }
    let tags = d.tags;
    if (tags && !Array.isArray(tags)) {
      tags = Object.entries(tags).map(([id, t]) => ({ id, ...(t || {}) }));
    }
    const entries = Array.isArray(d.entries) ? d.entries.map((e) => ({ ...e, tags: Array.isArray(e.tags) ? e.tags : [] })) : [];
    const links = Array.isArray(d.links) ? d.links.filter((l) => l && l.source && l.target).map((l) => ({
      source: l.source, target: l.target, label: l.label || '', style: l.style || 'solid', color: l.color || ''
    })) : [];
    return {
      ...d,
      version: d.version || '2.1',
      workspace: d.workspace || '',
      entries,
      folders: Array.isArray(folders) ? folders : [],
      links,
      tags: Array.isArray(tags) ? tags : []
    };
  }

  // ---------------------------------------------------------------------------
  // API и сохранение
  // ---------------------------------------------------------------------------
  async function api(path, options = {}) {
    const opts = { ...options };
    if (opts.body && typeof opts.body === 'string') {
      opts.headers = { 'Content-Type': 'application/json', ...(opts.headers || {}) };
    }
    const res = await fetch(path, opts);
    let data = null;
    try { data = await res.json(); } catch (err) { /* ignore */ }
    if (!res.ok || (data && data.ok === false)) {
      throw new Error((data && data.error) || `HTTP ${res.status}`);
    }
    return data;
  }

  function setSaveStatus(kind, text) {
    const el = $('#edSaveStatus');
    if (!el) return;
    el.textContent = text;
    el.className = 'ed-save-status' + (kind ? ' ' + kind : '');
  }

  function markDirty() {
    state.dirty = true;
    state.rev += 1;
    setSaveStatus('', 'Есть изменения…');
    clearTimeout(state.saveTimer);
    state.saveTimer = setTimeout(() => saveNow(false), 650);
  }

  function scheduleSave(delay = 650) {
    clearTimeout(state.saveTimer);
    state.saveTimer = setTimeout(() => saveNow(false), delay);
  }

  async function saveNow(manual = false) {
    if (!state.apiOk) {
      toast('Сервер недоступен — сохранение невозможно');
      return false;
    }
    if (state.saving) {
      if (state.saveTimer) scheduleSave(800);
      return false;
    }
    clearTimeout(state.saveTimer);
    state.saveTimer = null;
    if (!state.dirty && !manual) return true;
    const rev = state.rev;
    state.saving = true;
    setSaveStatus('saving', 'Сохранение…');
    try {
      const result = await api('/api/save', { method: 'POST', body: JSON.stringify(state.data) });
      if (state.rev === rev) {
        state.dirty = false;
        const t = new Date();
        setSaveStatus('saved', `✓ Сохранено в ${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}:${String(t.getSeconds()).padStart(2, '0')}`);
      } else {
        setSaveStatus('', 'Есть новые изменения…');
      }
      if (result.rebuildError) {
        toast('JSON сохранён, но пересборка читателя не удалась: ' + result.rebuildError, 5000);
      } else if (manual) {
        toast(`Сохранено: ${result.entries} записей в cluebook.json, сайт пересобран`);
      }
      state.saving = false;
      if (state.dirty) scheduleSave(300);
      return true;
    } catch (err) {
      state.saving = false;
      setSaveStatus('error', 'Ошибка сохранения');
      toast('Ошибка сохранения: ' + err.message, 5000);
      return false;
    }
  }

  function showErrorOverlay(message) {
    const ov = $('#edErrorOverlay');
    if (!ov) return;
    if (message) {
      const p = $('#edErrorText');
      if (p) p.textContent = message;
    }
    ov.style.display = 'flex';
  }

  // ---------------------------------------------------------------------------
  // Вспомогательные функции данных
  // ---------------------------------------------------------------------------
  function getEntry(id) { return state.data.entries.find((e) => e.id === id) || null; }
  function entriesOf(tab) { return state.data.entries.filter((e) => e.tab === tab); }
  function getTag(id) { return state.data.tags.find((t) => t.id === id) || null; }
  function getFolder(id) { return state.data.folders.find((f) => f.id === id) || null; }

  function titleOf(e) {
    if (!e) return 'Без названия';
    switch (e.tab) {
      case 'notes': return (e.name || '').trim() || truncate(firstLine(e.text), 60) || 'Заметка без названия';
      case 'npc': return (e.name || '').trim() || 'NPC без имени';
      case 'locations': return (e.name || '').trim() || 'Локация без названия';
      case 'quests': return truncate(firstLine(e.text), 70) || 'Задание без названия';
      case 'timeline': return truncate(firstLine(e.event), 70) || 'Событие';
      case 'gallery': return (e.name || '').trim() || 'Изображение';
      case 'labels': return (e.name || '').trim() || 'Подпись';
      case 'pins': return (e.name || '').trim() || 'Пин';
      default: return 'Карточка';
    }
  }

  function npcStatusKey(e) {
    if (e.lifeStatus === 'dead' || e.isDead === true) return 'dead';
    if (e.lifeStatus === 'unknown') return 'unknown';
    return 'alive';
  }

  function snippetOf(e) {
    switch (e.tab) {
      case 'notes': return oneLine(e.text) || 'Пустая заметка';
      case 'npc': return oneLine(e.note) || 'Сведений пока нет';
      case 'locations': return oneLine(e.note) || 'Описание отсутствует';
      case 'quests': return oneLine(e.text) || 'Без описания';
      case 'timeline': return oneLine(e.event) || 'Без описания';
      case 'gallery': return oneLine(e.caption) || '';
      default: return '';
    }
  }

  function searchTextOf(e) {
    return [
      titleOf(e), e.text, e.note, e.event, e.caption, e.location, e.attitude,
      e.owner, e.subtitle, e.name, e.img, ...(e.tags || []).map((id) => (getTag(id) || {}).name || '')
    ].join(' ').toLowerCase();
  }

  function tagsHtml(e, limit = 4) {
    const ids = Array.isArray(e.tags) ? e.tags : [];
    const html = ids.slice(0, limit).map((id) => {
      const tag = getTag(id);
      if (!tag) return '';
      return `<span class="ed-tag${tag.isSecret ? ' secret' : ''}" style="background:${esc(tag.color || '#7b61ff')}" title="${esc(tag.name)}">${tag.isSecret ? '🕵️ ' : ''}${esc(tag.name)}</span>`;
    }).join('');
    if (ids.length > limit) return html + `<span class="ed-tag" style="background:#555">+${ids.length - limit}</span>`;
    return html;
  }

  function defaultEntry(tab) {
    const base = {
      id: uid(), tab, color: 'yellow', textColor: 'dark', tags: [], sort: Date.now(),
      pinned: false, folderId: '', onBoard: false, boardX: 100, boardY: 100,
      isHidden: false, visibleTo: [], gmNotes: ''
    };
    switch (tab) {
      case 'notes': return { ...base, name: '', text: '' };
      case 'npc': return { ...base, color: 'green', name: '', lifeStatus: 'alive', isDead: false, location: '', attitude: '', note: '', actorUuid: '' };
      case 'locations': return { ...base, color: 'blue', name: '', subtitle: '', owner: '', note: '', sceneUuid: '' };
      case 'quests': return { ...base, color: 'purple', status: 'active', text: '', deadline: '', timeMode: 'by', completedTime: '', deadlineTimestamp: null };
      case 'timeline': return { ...base, color: 'red', event: '', time: '', startTimestamp: null, endTimestamp: null };
      case 'gallery': return { ...base, name: '', caption: '', img: '', frameStyle: 'polaroid', cropMode: 'contain', cropPosition: 'center', cropZoom: 100, rotation: 0 };
      case 'labels': return { ...base, name: 'Новая подпись', color: '#ffffff', textColor: '#ffffff', fontSize: 28, fontFamily: 'caveat', bgStyle: 'glass', onBoard: true, isToc: false };
      case 'pins': return { ...base, name: '', note: '', icon: 'fa-thumbtack', color: '#ff5252', bgStyle: 'transparent', onBoard: true };
      default: return base;
    }
  }

  // ---------------------------------------------------------------------------
  // Рендер сайдбара и списка
  // ---------------------------------------------------------------------------
  function renderSidebar() {
    const nav = $('#edTabs');
    if (!nav) return;
    nav.innerHTML = TABS.map((t) => {
      const count = t.key === 'board'
        ? state.data.entries.filter((e) => e.onBoard).length
        : entriesOf(t.key).length;
      return `<button type="button" class="ed-tab${state.activeTab === t.key ? ' active' : ''}" data-tab="${t.key}">
        <span class="ed-tab-icon">${t.icon}</span>
        <span class="ed-tab-label">${esc(t.label)}</span>
        <span class="ed-tab-badge">${count}</span>
      </button>`;
    }).join('');

    const stats = $('#edSideStats');
    if (stats) {
      stats.innerHTML = `Карточек: <b>${state.data.entries.length}</b><br>
        На доске: <b>${state.data.entries.filter((e) => e.onBoard).length}</b><br>
        Связей: <b>${state.data.links.length}</b><br>
        Тегов: <b>${state.data.tags.length}</b>`;
    }
    const fileLabel = $('#edFileLabel');
    if (fileLabel) fileLabel.textContent = 'cluebook.json' + (state.data.workspace ? ' · ' + state.data.workspace : '');
    $$('.ed-mode-btn').forEach((b) => b.classList.toggle('active', b.dataset.mode === state.viewMode));
  }

  function renderCurrentView() {
    const cfg = TAB_BY_KEY[state.activeTab];
    const titleEl = $('#edViewTitle');
    const descEl = $('#edViewDesc');
    const addBtn = $('#edAddEntryBtn');
    const toolbar = $('#edListToolbar');
    const listView = $('#edListView');
    const boardView = $('#edBoardView');
    if (!cfg) return;
    titleEl.textContent = cfg.title;
    descEl.textContent = cfg.desc;
    if (state.activeTab === 'board') {
      addBtn.style.display = 'none';
      toolbar.style.display = 'none';
      listView.style.display = 'none';
      boardView.style.display = 'flex';
      renderBoard();
      return;
    }
    addBtn.style.display = 'inline-flex';
    addBtn.textContent = cfg.add;
    toolbar.style.display = 'flex';
    listView.style.display = 'block';
    boardView.style.display = 'none';
    renderToolbar();
    renderList();
  }

  function renderToolbar() {
    const chips = $('#edFilterChips');
    const searchInput = $('#edSearch');
    if (searchInput && document.activeElement !== searchInput) searchInput.value = state.search;
    const tab = state.activeTab;
    let chipList = [];
    if (tab === 'npc') {
      chipList = [
        ['all', 'Все'], ['alive', '💚 Жив'], ['dead', '💀 Погиб'], ['unknown', '❓ Неизвестно']
      ];
    } else if (tab === 'quests') {
      chipList = [
        ['all', 'Все'], ['active', '⏳ Активные'], ['completed', '✅ Выполнено'], ['failed', '❌ Провалено']
      ];
    }
    if (chips) {
      const active = tab === 'npc' ? state.filters.npcStatus : state.filters.questStatus;
      chips.innerHTML = chipList.map(([val, label]) =>
        `<button type="button" class="ed-filter-chip${active === val ? ' active' : ''}" data-filter="${val}">${label}</button>`
      ).join('');
    }
    const folderSel = $('#edFolderFilter');
    if (folderSel) {
      const folders = state.data.folders.filter((f) => f.tab === tab);
      folderSel.innerHTML = `<option value="all">Все папки</option><option value="">Без папки</option>` +
        folders.map((f) => `<option value="${esc(f.id)}">📁 ${esc(f.name)}</option>`).join('');
      folderSel.value = state.filters.folderId;
      folderSel.disabled = folders.length === 0 && state.filters.folderId === 'all';
    }
    const sortSel = $('#edSortSelect');
    if (sortSel) sortSel.value = state.sort;
  }

  function filteredEntries(tab) {
    let arr = entriesOf(tab);
    const q = state.search.trim().toLowerCase();
    if (q) arr = arr.filter((e) => searchTextOf(e).includes(q));
    if (tab === 'npc' && state.filters.npcStatus !== 'all') {
      arr = arr.filter((e) => npcStatusKey(e) === state.filters.npcStatus);
    }
    if (tab === 'quests' && state.filters.questStatus !== 'all') {
      arr = arr.filter((e) => (e.status || 'active') === state.filters.questStatus);
    }
    if (state.filters.folderId !== 'all') {
      arr = arr.filter((e) => (e.folderId || '') === state.filters.folderId);
    }
    if (state.sort === 'manual' || state.sort === 'oldest') {
      arr = arr.slice().sort((a, b) => sortValue(a) - sortValue(b));
    } else if (state.sort === 'newest') {
      arr = arr.slice().sort((a, b) => sortValue(b) - sortValue(a));
    } else if (state.sort === 'alpha') {
      arr = arr.slice().sort((a, b) => titleOf(a).localeCompare(titleOf(b), 'ru'));
    }
    return arr;
  }

  function cardHtml(e) {
    const tab = e.tab;
    const palette = PALETTE.includes(e.color);
    const custom = !palette && /^#[0-9a-f]{3,8}$/i.test(String(e.color || ''));
    const classes = ['ed-card', 'is-' + tab];
    if (custom) classes.push('is-custom-color');
    if (e.tab === 'gallery') classes.push('is-gallery');
    const style = custom ? ` style="--card-custom:${esc(e.color)};--card-stripe:${esc(e.color)}"` : '';
    const dataColor = tab !== 'gallery' ? ` data-color="${palette ? esc(e.color) : ''}"` : '';
    const dataText = e.textColor === 'light' ? ' data-text="light"' : '';
    const tags = tagsHtml(e);

    let body = '';
    if (tab === 'gallery') {
      const url = e.img ? imgUrl(e.img) : '';
      const fileName = String(e.img || '').split('/').pop() || 'файл не загружен';
      body = `<div class="ed-gallery-thumb${url ? ' has-img' : ''}">
          ${url ? `<img src="${esc(url)}" alt="" loading="lazy" onerror="this.style.display='none';this.parentElement.classList.add('is-missing')">` : ''}
          <div class="thumb-missing"><span>🖼️</span><b>${esc(e.name || 'Изображение')}</b><small>${esc(fileName)}</small></div>
        </div>
        <div class="ed-card-body">
          ${e.name ? `<div class="ed-card-top"><div class="ed-card-title">${e.pinned ? '🔒 ' : ''}${esc(e.name)}</div></div>` : ''}
          ${e.caption ? `<div class="ed-card-text">${esc(truncate(oneLine(e.caption), 160))}</div>` : ''}
          ${tags ? `<div class="ed-card-tags">${tags}</div>` : ''}
        </div>`;
    } else {
      let top = '';
      let badges = '';
      let status = '';
      let text = '';
      if (tab === 'notes') {
        if (e.name) top = `<div class="ed-card-top"><div class="ed-card-title">${e.pinned ? '🔒 ' : ''}${esc(e.name)}</div></div>`;
        text = esc(truncate(snippetOf(e), 280));
      } else if (tab === 'npc') {
        const st = NPC_STATUS[npcStatusKey(e)];
        top = `<div class="ed-card-top center"><div class="ed-card-title"><span>${st.emoji}</span><span>${esc(titleOf(e))}</span></div></div>`;
        const b = [];
        if (e.location) b.push(`📍 ${esc(e.location)}`);
        if (e.attitude) b.push(`🙂 ${esc(e.attitude)}`);
        if (b.length) badges = `<div class="ed-smart-badges">${b.map((x) => `<span class="ed-smart-badge">${x}</span>`).join('')}</div>`;
        text = esc(truncate(snippetOf(e), 240));
      } else if (tab === 'locations') {
        top = `<div class="ed-card-top center"><div class="ed-card-title"><span>📍</span><span>${esc(titleOf(e))}</span></div></div>`;
        const b = [];
        if (e.subtitle) b.push(`🗺️ ${esc(e.subtitle)}`);
        if (e.owner) b.push(`👑 ${esc(e.owner)}`);
        if (b.length) badges = `<div class="ed-smart-badges">${b.map((x) => `<span class="ed-smart-badge">${x}</span>`).join('')}</div>`;
        text = esc(truncate(snippetOf(e), 220));
      } else if (tab === 'quests') {
        const st = QUEST_STATUS[e.status || 'active'] || QUEST_STATUS.active;
        status = `<span class="ed-card-status ${esc(e.status || 'active')}">${st.emoji} ${st.label}</span>`;
        if (e.deadline) badges = `<div class="ed-smart-badges"><span class="ed-smart-badge">🕑 ${esc(e.deadline)}</span></div>`;
        text = esc(truncate(snippetOf(e), 220));
      } else if (tab === 'timeline') {
        if (e.time) badges = `<div class="ed-smart-badges"><span class="ed-smart-badge">🕑 ${esc(e.time)}</span></div>`;
        text = esc(truncate(snippetOf(e), 260));
      }
      body = `${status}${top}${badges}${text ? `<div class="ed-card-text">${text}</div>` : ''}${tags ? `<div class="ed-card-tags">${tags}</div>` : ''}`;
    }

    return `<div class="${classes.join(' ')}" data-id="${esc(e.id)}"${dataColor}${dataText}${style}>
      ${body}
      <div class="ed-card-actions">
        <button type="button" class="ed-card-action" data-action="edit" title="Редактировать">✏️</button>
        <button type="button" class="ed-card-action${e.onBoard ? ' on-board' : ''}" data-action="toggle-board" title="${e.onBoard ? 'Убрать с доски' : 'Отправить на доску'}">${e.onBoard ? '📍' : '📋'}</button>
        <button type="button" class="ed-card-action danger" data-action="delete" title="Удалить">🗑️</button>
        ${e.pinned ? '<span class="ed-card-lock" title="Закреплено на доске">🔒</span>' : ''}
        <span class="ed-card-id" title="ID: ${esc(e.id)}">#${esc(String(e.id).slice(0, 6))}</span>
      </div>
    </div>`;
  }

  function renderList() {
    const content = $('#edListContent');
    if (!content) return;
    const tab = state.activeTab;
    const items = filteredEntries(tab);
    const modeClass = 'mode-' + state.viewMode;
    const emptyHtml = (text) => `<div class="ed-empty">
      <span class="ed-empty-icon">${TAB_BY_KEY[tab] ? TAB_BY_KEY[tab].icon : '📭'}</span>
      <strong>${esc(text)}</strong>
      <span>Нажмите «${esc(TAB_BY_KEY[tab].add)}» или «＋» в правом нижнем углу, чтобы создать первую запись.</span>
    </div>`;

    if (!items.length) {
      const anyEntries = entriesOf(tab).length;
      content.innerHTML = emptyHtml(anyEntries ? 'Ничего не найдено по фильтрам' : 'Пока пусто');
      return;
    }

    const folders = state.data.folders.filter((f) => f.tab === tab).sort((a, b) => (Number(a.sort) || 0) - (Number(b.sort) || 0));
    const groupByFolder = state.filters.folderId === 'all' && folders.length > 0;

    if (!groupByFolder) {
      content.innerHTML = `<div class="ed-grid ${modeClass}">${items.map(cardHtml).join('')}</div>`;
      return;
    }

    const parts = [];
    const assigned = new Set();
    for (const folder of folders) {
      const list = items.filter((e) => e.folderId === folder.id);
      list.forEach((e) => assigned.add(e.id));
      if (!list.length) continue;
      parts.push(`<div class="ed-folder-section${folder.isCollapsed ? ' collapsed' : ''}" data-folder-id="${esc(folder.id)}">
        <div class="ed-folder-head" data-action="toggle-folder" data-folder-id="${esc(folder.id)}">
          <span class="ed-folder-dot" style="background:${esc(folderHex(folder.color))}"></span>
          <span>${esc(folder.name || 'Папка')}</span>
          <span class="count">(${list.length})</span>
          <span class="chev">▾</span>
        </div>
        <div class="ed-grid ${modeClass}">${list.map(cardHtml).join('')}</div>
      </div>`);
    }
    const unfiled = items.filter((e) => !assigned.has(e.id));
    if (unfiled.length) {
      if (parts.length) {
        parts.push(`<div class="ed-folder-section"><div class="ed-folder-head" style="cursor:default"><span class="ed-folder-dot" style="background:#6b7280"></span><span>Без папки</span><span class="count">(${unfiled.length})</span><span class="chev" style="visibility:hidden">▾</span></div><div class="ed-grid ${modeClass}">${unfiled.map(cardHtml).join('')}</div></div>`);
      } else {
        parts.push(`<div class="ed-grid ${modeClass}">${unfiled.map(cardHtml).join('')}</div>`);
      }
    }
    content.innerHTML = parts.join('');
  }

  function renderFabMenu() {
    const menu = $('#edFabMenu');
    if (!menu) return;
    menu.innerHTML = [
      ['notes', '📝 Заметка'], ['npc', '🎭 NPC'], ['locations', '🗺️ Локация'],
      ['quests', '📜 Задание'], ['timeline', '⏳ Событие'], ['gallery', '📸 Изображение'],
      ['labels', '🏷️ Подпись на доске'], ['pins', '📌 Пин на доске']
    ].map(([tab, label]) => `<button type="button" class="ed-fab-item" data-fab-tab="${tab}">${label}</button>`).join('');
  }

  function renderAll() {
    renderSidebar();
    renderCurrentView();
  }

  // ---------------------------------------------------------------------------
  // Действия со списком
  // ---------------------------------------------------------------------------
  function deleteEntry(id) {
    const entry = getEntry(id);
    if (!entry) return;
    if (!confirm(`Удалить «${titleOf(entry)}»? Это действие нельзя отменить.`)) return;
    state.data.entries = state.data.entries.filter((e) => e.id !== id);
    state.data.links = state.data.links.filter((l) => l.source !== id && l.target !== id);
    markDirty();
    renderAll();
    toast('Удалено');
  }

  function toggleOnBoard(id) {
    const entry = getEntry(id);
    if (!entry) return;
    entry.onBoard = !entry.onBoard;
    if (entry.onBoard) {
      if (entry.boardX === undefined || entry.boardX === null) entry.boardX = 100;
      if (entry.boardY === undefined || entry.boardY === null) entry.boardY = 100;
      if (!state.board.initialized) {
        const n = state.data.entries.filter((e) => e.onBoard).length;
        entry.boardX = 120 + (n % 5) * 290;
        entry.boardY = 120 + Math.floor(n / 5) * 210;
      }
      if (entry.tab === 'gallery' && !Number(entry.rotation)) {
        entry.rotation = Number(((Math.random() * 6) - 3).toFixed(1));
      }
      toast('Карточка отправлена на доску');
    } else {
      state.data.links = state.data.links.filter((l) => l.source !== entry.id && l.target !== entry.id);
      toast('Карточка убрана с доски');
    }
    markDirty();
    renderAll();
  }

  // ---------------------------------------------------------------------------
  // Модальное окно редактирования
  // ---------------------------------------------------------------------------
  function editModalEl() { return $('#edEditModal'); }

  function colorPaletteHtml(e) {
    const active = PALETTE.includes(e.color) ? e.color : '';
    const customVal = /^#[0-9a-f]{3,8}$/i.test(String(e.color || '')) && !active ? e.color : '#7b61ff';
    return `<div class="ed-section-box">
      <div class="ed-section-title"><span>🎨 Цвет карточки</span></div>
      <div class="ed-color-row">
        ${PALETTE.map((c) => `<span class="ed-color-swatch ${c}${active === c ? ' active' : ''}" data-color="${c}" title="${c}"></span>`).join('')}
        <input type="color" class="ed-color-custom${!active ? ' active' : ''}" id="edCustomColor" value="${esc(customVal)}" title="Свой цвет">
        <span class="ed-text-color-toggle">
          <button type="button" data-textcolor="dark" class="${(e.textColor || 'dark') !== 'light' ? 'active' : ''}">Тёмный текст</button>
          <button type="button" data-textcolor="light" class="${e.textColor === 'light' ? 'active' : ''}">Светлый текст</button>
        </span>
      </div>
    </div>`;
  }

  function tagPickerHtml(e) {
    const ids = Array.isArray(e.tags) ? e.tags : [];
    const pills = state.data.tags.map((t) => {
      const on = ids.includes(t.id);
      return `<button type="button" class="ed-tag-pill${on ? ' active' : ''}" data-tag-id="${esc(t.id)}" style="--tag-color:${esc(t.color || '#7b61ff')}">${t.isSecret ? '🕵️ ' : ''}${esc(t.name)}</button>`;
    }).join('');
    return `<div class="ed-section-box">
      <div class="ed-section-title"><span>🏷️ Теги</span><button type="button" class="ed-btn small" data-action="quick-add-tag">＋ Новый тег</button></div>
      <div class="ed-tag-picker">${pills || '<span style="color:var(--muted);font-size:.78rem">Тегов пока нет — создайте первый.</span>'}</div>
    </div>`;
  }

  function folderSelectHtml(e) {
    const tab = e.tab;
    const folders = state.data.folders.filter((f) => f.tab === tab);
    return `<div class="ed-section-box">
      <div class="ed-section-title"><span>📁 Папка</span></div>
      <select class="ed-input" name="folderId">
        <option value="">Без папки</option>
        ${folders.map((f) => `<option value="${esc(f.id)}"${e.folderId === f.id ? ' selected' : ''}>${esc(f.name || 'Папка')}</option>`).join('')}
      </select>
    </div>`;
  }

  function boardOptionsHtml(e) {
    const tab = e.tab;
    if (tab === 'labels' || tab === 'pins') {
      return `<div class="ed-section-box">
        <div class="ed-section-title"><span>📋 Доска</span></div>
        <div class="ed-check-row"><span style="font-size:.8rem;color:var(--muted)">Элемент всегда находится на доске</span></div>
      </div>`;
    }
    const isGallery = tab === 'gallery';
    return `<div class="ed-section-box">
      <div class="ed-section-title"><span>📋 Доска</span></div>
      <div class="ed-check-row">
        <label class="ed-check-label"><input type="checkbox" name="onBoard"${e.onBoard ? ' checked' : ''}> На доске</label>
        <label class="ed-check-label"><input type="checkbox" name="pinned"${e.pinned ? ' checked' : ''}> 🔒 Закрепить (не двигать)</label>
      </div>
      <div class="ed-row" style="margin-top:9px">
        <div class="ed-col narrow"><label class="ed-field-label">Ширина, px</label><input type="number" name="boardW" class="ed-input" min="120" value="${e.boardW ?? ''}" placeholder="авто"></div>
        <div class="ed-col narrow"><label class="ed-field-label">Высота, px</label><input type="number" name="boardH" class="ed-input" min="60" value="${e.boardH ?? ''}" placeholder="авто"></div>
        ${isGallery ? '' : `<div class="ed-col narrow"><label class="ed-field-label">Поворот, °</label><input type="number" step="0.1" name="rotation" class="ed-input" value="${e.rotation ?? 0}"></div>`}
      </div>
    </div>`;
  }

  function fieldsForTab(tab, e) {
    switch (tab) {
      case 'notes':
        return `<div>
            <label class="ed-field-label">Заголовок</label>
            <input class="ed-input lg" name="name" value="${esc(e.name || '')}" placeholder="📝 Название заметки (необязательно)" autofocus>
          </div>
          <div>
            <label class="ed-field-label">Текст заметки</label>
            <textarea class="ed-textarea" name="text" rows="9" placeholder="Текст заметки, улики, наблюдение...">${esc(e.text || '')}</textarea>
          </div>`;
      case 'npc': {
        const st = npcStatusKey(e);
        return `<div class="ed-row">
            <div class="ed-col"><label class="ed-field-label">Имя NPC</label><input class="ed-input lg" name="name" value="${esc(e.name || '')}" placeholder="🎭 Имя персонажа" autofocus></div>
            <div class="ed-col narrow" style="flex-basis:170px"><label class="ed-field-label">Статус жизни</label>
              <select class="ed-input" name="lifeStatus">
                <option value="alive"${st === 'alive' ? ' selected' : ''}>💚 Жив</option>
                <option value="dead"${st === 'dead' ? ' selected' : ''}>💀 Погиб</option>
                <option value="unknown"${st === 'unknown' ? ' selected' : ''}>❓ Неизвестно</option>
              </select>
            </div>
          </div>
          <div class="ed-row">
            <div class="ed-col"><label class="ed-field-label">Локация</label><input class="ed-input" name="location" value="${esc(e.location || '')}" placeholder="📍 Где находится"></div>
            <div class="ed-col"><label class="ed-field-label">Отношение к игрокам</label><input class="ed-input" name="attitude" value="${esc(e.attitude || '')}" placeholder="🙂 дружелюбно / агрессивно / нейтрально"></div>
          </div>
          <div><label class="ed-field-label">Заметки и сведения</label><textarea class="ed-textarea" name="note" rows="7" placeholder="Характер, связи, что известно о персонаже...">${esc(e.note || '')}</textarea></div>`;
      }
      case 'locations':
        return `<div><label class="ed-field-label">Название локации</label><input class="ed-input lg" name="name" value="${esc(e.name || '')}" placeholder="🗺️ Название места" autofocus></div>
          <div class="ed-row">
            <div class="ed-col"><label class="ed-field-label">Подзаголовок / регион</label><input class="ed-input" name="subtitle" value="${esc(e.subtitle || '')}" placeholder="📍 Где находится"></div>
            <div class="ed-col"><label class="ed-field-label">Владелец / ключевой NPC</label><input class="ed-input" name="owner" value="${esc(e.owner || '')}" placeholder="👑 Кому принадлежит"></div>
          </div>
          <div><label class="ed-field-label">Описание</label><textarea class="ed-textarea" name="note" rows="7" placeholder="Описание локации...">${esc(e.note || '')}</textarea></div>`;
      case 'quests': {
        const st = e.status || 'active';
        const tm = e.timeMode || 'by';
        return `<div class="ed-row">
            <div class="ed-col narrow" style="flex-basis:180px"><label class="ed-field-label">Статус задания</label>
              <select class="ed-input" name="status">
                <option value="active"${st === 'active' ? ' selected' : ''}>⏳ Активно</option>
                <option value="completed"${st === 'completed' ? ' selected' : ''}>✅ Выполнено</option>
                <option value="failed"${st === 'failed' ? ' selected' : ''}>❌ Провалено</option>
              </select>
            </div>
            <div class="ed-col narrow" style="flex-basis:170px"><label class="ed-field-label">Режим срока</label>
              <select class="ed-input" name="timeMode">
                <option value="by"${tm === 'by' ? ' selected' : ''}>К сроку</option>
                <option value="at"${tm === 'at' ? ' selected' : ''}>В момент</option>
              </select>
            </div>
          </div>
          <div><label class="ed-field-label">Текст задания</label><textarea class="ed-textarea" name="text" rows="6" placeholder="Что нужно сделать...">${esc(e.text || '')}</textarea></div>
          <div class="ed-row">
            <div class="ed-col"><label class="ed-field-label">Срок (текст)</label><input class="ed-input" name="deadline" value="${esc(e.deadline || '')}" placeholder="Например: до полнолуния"></div>
            <div class="ed-col"><label class="ed-field-label">Время выполнения (текст)</label><input class="ed-input" name="completedTime" value="${esc(e.completedTime || '')}" placeholder="Когда выполнено"></div>
          </div>`;
      }
      case 'timeline':
        return `<div><label class="ed-field-label">Событие</label><textarea class="ed-textarea" name="event" rows="6" placeholder="Что произошло...">${esc(e.event || '')}</textarea></div>
          <div><label class="ed-field-label">Время / дата (текст)</label><input class="ed-input" name="time" value="${esc(e.time || '')}" placeholder="🕑 Например: 12 октября 1931, вечер"></div>`;
      case 'gallery': {
        const frame = e.frameStyle || 'polaroid';
        const mode = e.cropMode || 'contain';
        const url = e.img ? imgUrl(e.img) : '';
        return `<div><label class="ed-field-label">Название</label><input class="ed-input lg" name="name" value="${esc(e.name || '')}" placeholder="📸 Название изображения" autofocus></div>
          <div>
            <label class="ed-field-label">Файл изображения</label>
            <div class="ed-img-row">
              <input class="ed-input" name="img" value="${esc(e.img || '')}" placeholder="uploads/photo.jpg или 123/файл.jpg">
              <button type="button" class="ed-btn" id="edPickImgBtn">📤 Загрузить</button>
              <input type="file" id="edImgFile" accept="image/*" hidden>
            </div>
            <img class="ed-img-preview${url ? ' visible' : ''}" id="edImgPreview" src="${url ? esc(url) : ''}" alt="" onerror="this.style.display='none'">
            <small style="color:var(--muted);font-size:.72rem">Загруженные файлы сохраняются на сервере в <code>assets/cluebook/uploads/</code>.</small>
          </div>
          <div class="ed-row">
            <div class="ed-col"><label class="ed-field-label">Рамка на доске</label>
              <div class="ed-row" style="gap:12px">
                <label class="ed-check-label"><input type="radio" name="frameStyle" value="polaroid"${frame === 'polaroid' ? ' checked' : ''}> Полароид</label>
                <label class="ed-check-label"><input type="radio" name="frameStyle" value="frameless"${frame === 'frameless' ? ' checked' : ''}> Без рамки</label>
                <label class="ed-check-label"><input type="radio" name="frameStyle" value="backdrop"${frame === 'backdrop' ? ' checked' : ''}> Фон-карта</label>
              </div>
            </div>
            <div class="ed-col narrow"><label class="ed-field-label">Кадрирование</label>
              <select class="ed-input" name="cropMode">
                <option value="contain"${mode === 'contain' ? ' selected' : ''}>Вписать (contain)</option>
                <option value="cover"${mode === 'cover' ? ' selected' : ''}>Заполнить (cover)</option>
              </select>
            </div>
            <div class="ed-col narrow" style="flex-basis:120px"><label class="ed-field-label">Наклон, °</label><input type="number" step="0.1" class="ed-input" name="rotation" value="${Number(e.rotation) || 0}"></div>
          </div>
          <div><label class="ed-field-label">Подпись</label><textarea class="ed-textarea" name="caption" rows="3" placeholder="✍️ Подпись к изображению...">${esc(e.caption || '')}</textarea></div>`;
      }
      case 'labels': {
        const font = e.fontFamily || 'caveat';
        const bg = e.bgStyle || 'glass';
        return `<div><label class="ed-field-label">Текст подписи</label><input class="ed-input lg" name="name" value="${esc(e.name || '')}" placeholder="🏷️ Текст на доске" autofocus></div>
          <div class="ed-row">
            <div class="ed-col narrow"><label class="ed-field-label">Цвет текста</label><input type="color" class="ed-input" name="textColor" value="${toHexColor(e.textColor, '#ffffff')}" style="height:38px;padding:3px"></div>
            <div class="ed-col narrow"><label class="ed-field-label">Фон / акцент</label><input type="color" class="ed-input" name="color" value="${toHexColor(e.color, '#ffffff')}" style="height:38px;padding:3px"></div>
            <div class="ed-col narrow" style="flex-basis:150px"><label class="ed-field-label">Стиль фона</label>
              <select class="ed-input" name="bgStyle">
                <option value="glass"${bg === 'glass' ? ' selected' : ''}>Стекло (glass)</option>
                <option value="solid"${bg === 'solid' ? ' selected' : ''}>Сплошной (solid)</option>
                <option value="transparent"${bg === 'transparent' ? ' selected' : ''}>Прозрачный</option>
              </select>
            </div>
          </div>
          <div class="ed-row">
            <div class="ed-col"><label class="ed-field-label">Шрифт</label>
              <select class="ed-input" name="fontFamily">
                <option value="caveat"${font === 'caveat' ? ' selected' : ''}>Caveat (рукописный)</option>
                <option value="inter"${font === 'inter' ? ' selected' : ''}>Inter (современный)</option>
                <option value="courier"${font === 'courier' ? ' selected' : ''}>Courier (печатная машинка)</option>
                <option value="cinzel"${font === 'cinzel' ? ' selected' : ''}>Cinzel (античный)</option>
              </select>
            </div>
            <div class="ed-col narrow"><label class="ed-field-label">Размер, px</label><input type="number" class="ed-input" name="fontSize" min="12" max="150" value="${Number(e.fontSize) || 28}"></div>
          </div>`;
      }
      case 'pins': {
        const bg = e.bgStyle || 'transparent';
        return `<div><label class="ed-field-label">Название пина</label><input class="ed-input lg" name="name" value="${esc(e.name || '')}" placeholder="📌 Подпись (необязательно)" autofocus></div>
          <div><label class="ed-field-label">Иконка</label>
            <div class="ed-icon-grid" id="edIconGrid">
              ${PIN_ICONS.map(([val, emoji]) => `<button type="button" class="ed-icon-opt${(e.icon || 'fa-thumbtack') === val ? ' active' : ''}" data-icon="${val}" title="${val}">${emoji}</button>`).join('')}
            </div>
          </div>
          <div class="ed-row">
            <div class="ed-col narrow"><label class="ed-field-label">Цвет пина</label><input type="color" class="ed-input" name="color" value="${toHexColor(e.color, '#ff5252')}" style="height:38px;padding:3px"></div>
            <div class="ed-col narrow" style="flex-basis:170px"><label class="ed-field-label">Стиль фона</label>
              <select class="ed-input" name="bgStyle">
                <option value="transparent"${bg === 'transparent' ? ' selected' : ''}>Прозрачный</option>
                <option value="glass"${bg === 'glass' ? ' selected' : ''}>Стекло (glass)</option>
                <option value="solid"${bg === 'solid' ? ' selected' : ''}>Сплошной (solid)</option>
              </select>
            </div>
          </div>
          <div><label class="ed-field-label">Заметка (показывается при наведении)</label><textarea class="ed-textarea" name="note" rows="4" placeholder="Текст заметки пина...">${esc(e.note || '')}</textarea></div>`;
      }
      default:
        return '';
    }
  }

  function editModalHtml() {
    const editing = state.editing;
    if (!editing) return '';
    const tab = editing.tab;
    const e = editing.entry;
    const cfg = TAB_BY_KEY[tab];
    const subtab = editing.subtab || 'public';
    const showColor = !['gallery', 'labels', 'pins'].includes(tab);
    const subtabLabel = tab === 'notes' ? '📄 Текст' : tab === 'gallery' ? '📄 Параметры' : '📄 Описание';
    return `<div class="ed-modal">
      <div class="ed-modal-head">
        <div class="ed-modal-head-icon">${cfg ? cfg.icon : '📝'}</div>
        <div>
          <h3>${editing.isNew ? 'Новая карточка · ' + esc(cfg ? cfg.title : '') : esc(titleOf(e))}</h3>
          <small>${editing.isNew ? 'Заполните поля и нажмите «Создать»' : 'ID: ' + esc(e.id)}</small>
        </div>
        <button type="button" class="ed-modal-close" data-close title="Закрыть">✕</button>
      </div>
      <div class="ed-modal-body">
        ${showColor ? colorPaletteHtml(e) : ''}
        <div class="ed-subtabs">
          <button type="button" class="ed-subtab${subtab === 'public' ? ' active' : ''}" data-subtab="public">${subtabLabel}</button>
          <button type="button" class="ed-subtab${subtab === 'gm' ? ' active' : ''}" data-subtab="gm">🕵️ Заметки мастера</button>
        </div>
        <div class="ed-subpane" data-pane="public"${subtab === 'gm' ? ' style="display:none"' : ''}>
          ${fieldsForTab(tab, e)}
        </div>
        <div class="ed-subpane" data-pane="gm"${subtab === 'public' ? ' style="display:none"' : ''}>
          <label class="ed-field-label">Секретные заметки мастера</label>
          <textarea class="ed-textarea" name="gmNotes" rows="7" placeholder="Видны только в редакторе, не публикуются в читателе...">${esc(e.gmNotes || '')}</textarea>
        </div>
        ${tagPickerHtml(e)}
        ${folderSelectHtml(e)}
        ${boardOptionsHtml(e)}
      </div>
      <div class="ed-modal-foot">
        ${editing.isNew ? '' : '<button type="button" class="ed-btn danger" id="edDeleteBtn">🗑️ Удалить</button>'}
        <div class="spacer"></div>
        <button type="button" class="ed-btn" data-close>Отмена</button>
        <button type="button" class="ed-btn primary" id="edSaveBtn">${editing.isNew ? '✓ Создать' : '💾 Сохранить'}</button>
      </div>
    </div>`;
  }

  function refreshEditModal() {
    const modal = editModalEl();
    if (!modal || !state.editing) return;
    modal.innerHTML = editModalHtml();
  }

  function openEditModal(tab, entryId = null, options = {}) {
    const defaults = defaultEntry(tab);
    let entry;
    let isNew = false;
    if (entryId) {
      const existing = getEntry(entryId);
      if (!existing) return;
      entry = { ...defaults, ...deepClone(existing) };
      if (!entry.tab) entry.tab = tab;
    } else {
      isNew = true;
      entry = defaults;
      if (options.boardX !== undefined) entry.boardX = Number(options.boardX);
      if (options.boardY !== undefined) entry.boardY = Number(options.boardY);
      if (options.createdOnBoard) entry.onBoard = true;
    }
    if (!Array.isArray(entry.tags)) entry.tags = [];
    state.editing = { tab: entry.tab, entry, isNew, subtab: 'public', createdOnBoard: !!options.createdOnBoard };
    const modal = editModalEl();
    if (!modal) return;
    modal.innerHTML = editModalHtml();
    modal.style.display = 'flex';
    const focusEl = modal.querySelector('[autofocus]');
    if (focusEl) setTimeout(() => { try { focusEl.focus(); } catch (err) {} }, 30);
  }

  function readEditFormIntoEntry() {
    const modal = editModalEl();
    if (!modal || !state.editing) return;
    const e = state.editing.entry;
    modal.querySelectorAll('[name]').forEach((el) => {
      const key = el.name;
      if (!key) return;
      if (el.type === 'checkbox') { e[key] = el.checked; return; }
      if (el.type === 'radio') { if (el.checked) e[key] = el.value; return; }
      if (el.type === 'number') { e[key] = el.value === '' ? null : Number(el.value); return; }
      e[key] = el.value;
    });
    if (e.tab === 'npc') e.isDead = e.lifeStatus === 'dead';
    if (e.tab === 'labels' || e.tab === 'pins') e.onBoard = true;
    e.tags = Array.isArray(e.tags) ? e.tags : [];
  }

  function closeEditModal() {
    const modal = editModalEl();
    if (modal) { modal.style.display = 'none'; modal.innerHTML = ''; }
    state.editing = null;
    if (state.activeTab === 'board') renderBoard();
  }

  function saveEditModal() {
    const editing = state.editing;
    if (!editing) return;
    readEditFormIntoEntry();
    const e = editing.entry;
    e.tab = editing.tab;
    if (!e.id) e.id = uid();
    if (editing.isNew) {
      state.data.entries.push(e);
    } else {
      const idx = state.data.entries.findIndex((x) => x.id === e.id);
      if (idx >= 0) state.data.entries[idx] = e;
      else state.data.entries.push(e);
    }
    editing.isNew = false;
    const modal = editModalEl();
    if (modal) { modal.style.display = 'none'; modal.innerHTML = ''; }
    state.editing = null;
    markDirty();
    renderAll();
    toast('Карточка сохранена');
  }

  function deleteFromEditModal() {
    const editing = state.editing;
    if (!editing) return;
    if (editing.isNew) { closeEditModal(); return; }
    const id = editing.entry.id;
    if (!confirm(`Удалить «${titleOf(editing.entry)}»? Это действие нельзя отменить.`)) return;
    state.data.entries = state.data.entries.filter((e) => e.id !== id);
    state.data.links = state.data.links.filter((l) => l.source !== id && l.target !== id);
    const modal = editModalEl();
    if (modal) { modal.style.display = 'none'; modal.innerHTML = ''; }
    state.editing = null;
    markDirty();
    renderAll();
    toast('Удалено');
  }

  async function uploadImageFile(file) {
    if (!file) return null;
    if (!/^image\//.test(file.type)) { toast('Выберите файл изображения'); return null; }
    toast('Загрузка изображения…', 5000);
    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error('Не удалось прочитать файл'));
        reader.readAsDataURL(file);
      });
      const res = await api('/api/upload', { method: 'POST', body: JSON.stringify({ name: file.name, dataUrl }) });
      toast('Изображение загружено на сервер: ' + res.path);
      return res.path;
    } catch (err) {
      toast('Ошибка загрузки: ' + err.message, 4000);
      return null;
    }
  }

  function onEditModalClick(ev) {
    const modal = editModalEl();
    if (!modal) return;
    if (ev.target === modal) { closeEditModal(); return; }
    if (ev.target.closest('[data-close]')) { closeEditModal(); return; }
    if (ev.target.closest('#edSaveBtn')) { saveEditModal(); return; }
    if (ev.target.closest('#edDeleteBtn')) { deleteFromEditModal(); return; }
    if (!state.editing) return;
    const entry = state.editing.entry;

    const swatch = ev.target.closest('.ed-color-swatch[data-color]');
    if (swatch) {
      entry.color = swatch.dataset.color;
      modal.querySelectorAll('.ed-color-swatch').forEach((s) => s.classList.toggle('active', s === swatch));
      const custom = modal.querySelector('#edCustomColor');
      if (custom) custom.classList.remove('active');
      return;
    }
    const textColorBtn = ev.target.closest('[data-textcolor]');
    if (textColorBtn) {
      entry.textColor = textColorBtn.dataset.textcolor;
      modal.querySelectorAll('[data-textcolor]').forEach((b) => b.classList.toggle('active', b === textColorBtn));
      return;
    }
    const subtab = ev.target.closest('.ed-subtab[data-subtab]');
    if (subtab) {
      state.editing.subtab = subtab.dataset.subtab;
      modal.querySelectorAll('.ed-subtab').forEach((b) => b.classList.toggle('active', b === subtab));
      modal.querySelectorAll('.ed-subpane').forEach((p) => { p.style.display = p.dataset.pane === subtab.dataset.subtab ? 'block' : 'none'; });
      return;
    }
    const tagPill = ev.target.closest('.ed-tag-pill[data-tag-id]');
    if (tagPill) {
      const id = tagPill.dataset.tagId;
      const idx = entry.tags.indexOf(id);
      if (idx >= 0) entry.tags.splice(idx, 1); else entry.tags.push(id);
      tagPill.classList.toggle('active', entry.tags.includes(id));
      return;
    }
    const addTagBtn = ev.target.closest('[data-action="quick-add-tag"]');
    if (addTagBtn) {
      readEditFormIntoEntry();
      const name = (prompt('Название нового тега:') || '').trim();
      if (!name) return;
      const tag = { id: uid(), name, color: '#7b61ff', isSecret: false };
      state.data.tags.push(tag);
      entry.tags.push(tag.id);
      markDirty();
      refreshEditModal();
      toast('Тег создан');
      return;
    }
    if (ev.target.closest('#edPickImgBtn')) {
      const fileInput = modal.querySelector('#edImgFile');
      if (fileInput) fileInput.click();
      return;
    }
    const iconBtn = ev.target.closest('.ed-icon-opt[data-icon]');
    if (iconBtn) {
      entry.icon = iconBtn.dataset.icon;
      modal.querySelectorAll('.ed-icon-opt').forEach((b) => b.classList.toggle('active', b === iconBtn));
      return;
    }
  }

  function onEditModalInput(ev) {
    if (!state.editing) return;
    const t = ev.target;
    if (t.id === 'edCustomColor') {
      state.editing.entry.color = t.value;
      $$('.ed-color-swatch', editModalEl()).forEach((s) => s.classList.remove('active'));
      t.classList.add('active');
    } else if (t.name === 'img') {
      const preview = $('#edImgPreview');
      if (preview) {
        const url = t.value.trim() ? imgUrl(t.value.trim()) : '';
        if (url) { preview.src = url; preview.style.display = 'block'; preview.classList.add('visible'); }
        else { preview.style.display = 'none'; preview.classList.remove('visible'); preview.src = ''; }
      }
    }
  }

  async function onEditModalChange(ev) {
    const t = ev.target;
    if (t.id === 'edImgFile' && t.files && t.files[0]) {
      const path = await uploadImageFile(t.files[0]);
      if (path && state.editing) {
        state.editing.entry.img = path;
        const modal = editModalEl();
        const imgInput = modal && modal.querySelector('[name="img"]');
        if (imgInput) imgInput.value = path;
        const preview = $('#edImgPreview');
        if (preview) { preview.src = imgUrl(path); preview.style.display = 'block'; preview.classList.add('visible'); }
      }
      t.value = '';
    }
  }

  // ---------------------------------------------------------------------------
  // Редактор доски
  // ---------------------------------------------------------------------------
  function boardColorGradient(color) {
    if (COLOR_GRADIENT[color]) return COLOR_GRADIENT[color];
    if (/^#[0-9a-f]{3,8}$/i.test(String(color || ''))) {
      return `linear-gradient(135deg, rgba(255,255,255,0.25) 0%, rgba(255,255,255,0) 50%, rgba(0,0,0,0.12) 100%), ${color}`;
    }
    return '';
  }

  function boardCardStyle(e) {
    const parts = [`left:${Number(e.boardX) || 0}px`, `top:${Number(e.boardY) || 0}px`];
    if (e.boardW) parts.push(`width:${Number(e.boardW)}px`);
    if (e.boardH) parts.push(`height:${Number(e.boardH)}px`);
    if (e.tab === 'gallery' && Number(e.rotation)) parts.push(`transform:rotate(${Number(e.rotation)}deg)`);
    const bg = boardColorGradient(e.color);
    if (bg && !['gallery', 'labels', 'pins'].includes(e.tab)) parts.push(`background:${bg}`);
    return parts.join(';');
  }

  function cleanInline(value) {
    return stripHtml(value)
      .replace(/@UUID\[[^\]]*\]\{([^}]*)\}/g, '$1')
      .replace(/\[\[qnmention:[^\]]*?:([^\]]+)\]\]/g, '$1')
      .trim();
  }
  function boardRich(value, limit = 0) {
    let text = cleanInline(value);
    if (limit && text.length > limit) text = text.slice(0, limit).trimEnd() + '…';
    return esc(text).replace(/\n/g, '<br>');
  }

  function boardCardHtml(e) {
    const pos = boardCardStyle(e);
    const id = esc(e.id);
    let inner = '';
    if (e.tab === 'notes') {
      const body = boardRich(e.text || e.note, 420);
      inner = `${e.name ? `<div class="ed-bcard-title">${e.pinned ? '🔒 ' : ''}${esc(e.name)}</div>` : ''}
        <div class="ed-bcard-text">${body || '<em>Пустая заметка</em>'}</div>`;
    } else if (e.tab === 'npc') {
      const st = NPC_STATUS[npcStatusKey(e)];
      const badges = [];
      if (e.location) badges.push(`📍 ${esc(e.location)}`);
      if (e.attitude) badges.push(`🙂 ${esc(e.attitude)}`);
      inner = `<div class="ed-bcard-title center"><span>${st.emoji}</span><span>${esc(e.name || 'NPC')}</span></div>
        ${badges.length ? `<div class="ed-bcard-badges">${badges.map((b) => `<span>${b}</span>`).join('')}</div>` : ''}
        <div class="ed-bcard-text">${boardRich(e.note, 360) || '<em>Сведений пока нет</em>'}</div>`;
    } else if (e.tab === 'locations') {
      const badges = [];
      if (e.subtitle) badges.push(`🗺️ ${esc(e.subtitle)}`);
      if (e.owner) badges.push(`👑 ${esc(e.owner)}`);
      inner = `<div class="ed-bcard-title center"><span>📍</span><span>${esc(e.name || 'Локация')}</span></div>
        ${badges.length ? `<div class="ed-bcard-badges">${badges.map((b) => `<span>${b}</span>`).join('')}</div>` : ''}
        <div class="ed-bcard-text">${boardRich(e.note, 360) || '<em>Описание отсутствует</em>'}</div>`;
    } else if (e.tab === 'quests') {
      const st = QUEST_STATUS[e.status || 'active'] || QUEST_STATUS.active;
      inner = `<div class="ed-bcard-status ${esc(e.status || 'active')}">${st.emoji} ${st.label}</div>
        <div class="ed-bcard-text">${boardRich(e.text, 420)}</div>`;
    } else if (e.tab === 'timeline') {
      inner = `<div class="ed-bcard-title center"><span>🕰️</span><span>Событие</span></div>
        <div class="ed-bcard-text">${boardRich(e.event, 420)}</div>`;
    } else if (e.tab === 'gallery') {
      const frame = ['polaroid', 'frameless', 'backdrop'].includes(e.frameStyle) ? e.frameStyle : 'polaroid';
      const url = e.img ? imgUrl(e.img) : '';
      const name = esc(e.name || '');
      const caption = esc(e.caption || '');
      const fit = e.cropMode === 'cover' ? 'cover' : ((frame === 'frameless' || frame === 'backdrop') ? 'fill' : 'contain');
      const objPos = e.cropPosition === 'top' ? 'center top' : (e.cropPosition === 'bottom' ? 'center bottom' : 'center center');
      inner = `<div class="ed-bphoto${url ? ' has-img' : ''}">
          ${url ? `<img src="${esc(url)}" alt="${name}" loading="lazy" style="object-fit:${fit};object-position:${objPos};" onerror="this.style.display='none';this.parentElement.classList.add('is-missing')">` : ''}
          <div class="ed-bphoto-fallback"><span>🖼️</span>${name ? `<b>${name}</b>` : ''}<small>${esc(String(e.img || '').split('/').pop() || 'изображение')}</small></div>
        </div>
        ${(name || caption) ? `<div class="ed-bphoto-cap">${name}${caption ? ` <span>${caption}</span>` : ''}</div>` : ''}`;
      return `<div class="ed-bcard ed-btype-gallery frame-${frame}" data-id="${id}" data-tab="gallery" style="${pos}">
        ${inner}<span class="ed-resize-handle" title="Изменить размер"></span>
      </div>`;
    } else if (e.tab === 'labels') {
      const font = ['caveat', 'inter', 'courier', 'cinzel'].includes(e.fontFamily) ? e.fontFamily : 'caveat';
      const bg = ['glass', 'solid', 'transparent'].includes(e.bgStyle) ? e.bgStyle : 'glass';
      const size = Number(e.fontSize) || 28;
      const style = `left:${Number(e.boardX) || 0}px;top:${Number(e.boardY) || 0}px;color:${esc(e.textColor || '#fff')};font-size:${size}px;${e.color && e.color !== '#ffffff' ? `--ed-label-bg:${esc(e.color)};` : ''}`;
      return `<div class="ed-bcard ed-btype-labels bg-${bg} font-${font}" data-id="${id}" data-tab="labels" style="${style}">
        <span class="ed-blabel-text">${e.name ? esc(e.name) : '<em>Подпись</em>'}</span>
      </div>`;
    } else if (e.tab === 'pins') {
      const icon = PIN_EMOJI[e.icon] || '📌';
      const note = cleanInline(e.note || '');
      return `<div class="ed-bcard ed-btype-pins" data-id="${id}" data-tab="pins" title="${esc(e.name || '')}" style="left:${Number(e.boardX) || 0}px;top:${Number(e.boardY) || 0}px;color:${esc(e.color || '#ff5252')}">
        <div class="ed-bpin-badge">${icon}${e.name ? `<span class="ed-bpin-name">${esc(e.name)}</span>` : ''}</div>
        ${note ? `<div class="ed-bpin-note">${boardRich(note, 240)}</div>` : ''}
      </div>`;
    }
    return `<div class="ed-bcard ed-btype-${esc(e.tab)}" data-id="${id}" data-tab="${esc(e.tab)}" style="${pos}">
      ${inner}<span class="ed-resize-handle" title="Изменить размер"></span>
    </div>`;
  }

  function boardPoint(ev) {
    const vp = $('#edBoardViewport');
    if (!vp) return { x: 0, y: 0 };
    const rect = vp.getBoundingClientRect();
    return {
      x: (ev.clientX - rect.left - state.board.panX) / state.board.zoom,
      y: (ev.clientY - rect.top - state.board.panY) / state.board.zoom
    };
  }

  function applyBoardTransform() {
    const stage = $('#edBoardStage');
    const label = $('#edZoomLabel');
    if (stage) stage.style.transform = `translate(${state.board.panX}px, ${state.board.panY}px) scale(${state.board.zoom})`;
    if (label) label.textContent = Math.round(state.board.zoom * 100) + '%';
  }

  function zoomBoardAt(factor, cx, cy) {
    const oldZoom = state.board.zoom;
    const newZoom = Math.min(2.6, Math.max(0.1, oldZoom * factor));
    const ratio = newZoom / oldZoom;
    state.board.panX = cx - (cx - state.board.panX) * ratio;
    state.board.panY = cy - (cy - state.board.panY) * ratio;
    state.board.zoom = newZoom;
    applyBoardTransform();
  }

  function fitBoard() {
    const vp = $('#edBoardViewport');
    const stage = $('#edBoardStage');
    if (!vp || !stage) return;
    const cards = $$('.ed-bcard', stage);
    if (!cards.length) return;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    cards.forEach((el) => {
      const x = parseFloat(el.style.left) || 0;
      const y = parseFloat(el.style.top) || 0;
      const w = el.offsetWidth || 200;
      const h = el.offsetHeight || 110;
      minX = Math.min(minX, x); minY = Math.min(minY, y);
      maxX = Math.max(maxX, x + w); maxY = Math.max(maxY, y + h);
    });
    const pad = 120;
    const contentW = (maxX - minX) + pad * 2;
    const contentH = (maxY - minY) + pad * 2;
    const vw = vp.clientWidth || 1000;
    const vh = vp.clientHeight || 600;
    state.board.zoom = Math.max(0.1, Math.min(vw / contentW, vh / contentH, 1.05));
    state.board.panX = (vw - contentW * state.board.zoom) / 2 - (minX - pad) * state.board.zoom;
    state.board.panY = (vh - contentH * state.board.zoom) / 2 - (minY - pad) * state.board.zoom;
    state.board.initialized = true;
    applyBoardTransform();
  }

  function updateBoardLinks() {
    const stage = $('#edBoardStage');
    if (!stage) return;
    const svg = stage.querySelector('.ed-board-svg');
    if (!svg) return;
    stage.querySelectorAll('.ed-board-link-label').forEach((el) => el.remove());
    const positions = new Map();
    stage.querySelectorAll('.ed-bcard[data-id]').forEach((el) => {
      const id = el.dataset.id;
      positions.set(id, {
        x: (parseFloat(el.style.left) || 0) + (el.offsetWidth || 200) / 2,
        y: (parseFloat(el.style.top) || 0) + (el.offsetHeight || 100) / 2
      });
    });
    const NS = 'http://www.w3.org/2000/svg';
    svg.innerHTML = '';
    state.data.links.forEach((link, index) => {
      const s = positions.get(link.source);
      const t = positions.get(link.target);
      if (!s || !t) return;
      const color = link.color || '#d9a441';
      const visible = document.createElementNS(NS, 'line');
      visible.setAttribute('x1', s.x); visible.setAttribute('y1', s.y);
      visible.setAttribute('x2', t.x); visible.setAttribute('y2', t.y);
      visible.setAttribute('stroke', color);
      visible.setAttribute('stroke-width', '3');
      visible.setAttribute('stroke-linecap', 'round');
      visible.setAttribute('opacity', '0.85');
      if (link.style === 'dashed') visible.setAttribute('stroke-dasharray', '10,10');
      else if (link.style === 'dotted') visible.setAttribute('stroke-dasharray', '3,6');
      visible.style.pointerEvents = 'none';
      const hit = document.createElementNS(NS, 'line');
      hit.setAttribute('x1', s.x); hit.setAttribute('y1', s.y);
      hit.setAttribute('x2', t.x); hit.setAttribute('y2', t.y);
      hit.setAttribute('stroke', 'transparent');
      hit.setAttribute('stroke-width', '16');
      hit.style.pointerEvents = 'stroke';
      hit.style.cursor = 'pointer';
      hit.addEventListener('click', (ev) => { ev.stopPropagation(); openLinkModal(index); });
      svg.appendChild(visible);
      svg.appendChild(hit);

      if (link.label) {
        const lbl = document.createElement('div');
        lbl.className = 'ed-board-link-label';
        lbl.textContent = link.label;
        lbl.style.left = ((s.x + t.x) / 2) + 'px';
        lbl.style.top = ((s.y + t.y) / 2) + 'px';
        lbl.style.borderColor = color;
        lbl.title = 'Нажмите, чтобы настроить связь';
        lbl.addEventListener('click', (ev) => { ev.stopPropagation(); openLinkModal(index); });
        stage.appendChild(lbl);
      }
    });
  }

  function updateBoardHint() {
    const el = $('#edBoardHint');
    if (!el) return;
    let text = 'Перетаскивайте карточки, тяните за угол для размера, клик открывает редактор. Связи: «Связать» → две карточки. Alt+клик по фону — пин.';
    if (state.connectMode) {
      text = state.connectSource ? '🔗 Выберите вторую карточку для создания связи' : '🔗 Кликните первую карточку, затем вторую';
    } else if (state.placeMode === 'pins') {
      text = '📌 Кликните по доске, чтобы поставить пин';
    } else if (state.placeMode === 'labels') {
      text = '🏷️ Кликните по доске, чтобы добавить подпись';
    }
    el.textContent = text;
  }

  function updateBoardToolbarState() {
    $('#edBtnConnect')?.classList.toggle('active', state.connectMode);
    $('#edBtnAddPin')?.classList.toggle('active', state.placeMode === 'pins');
    $('#edBtnAddLabel')?.classList.toggle('active', state.placeMode === 'labels');
    $('#edBoardViewport')?.classList.toggle('place-mode', !!state.placeMode);
    updateBoardHint();
  }

  function resetBoardModes() {
    state.connectMode = false;
    state.connectSource = null;
    state.placeMode = null;
    updateBoardToolbarState();
  }

  function renderBoard() {
    const viewport = $('#edBoardViewport');
    const stage = $('#edBoardStage');
    if (!viewport || !stage) return;
    updateBoardToolbarState();
    const boardEntries = state.data.entries.filter((e) => e.onBoard);
    if (!boardEntries.length) {
      stage.innerHTML = '<div class="ed-board-empty">На доске пока нет карточек.<br>Отправьте карточку на доску кнопкой 📋 в списке или создайте пин/подпись в панели сверху.</div>';
      state.board.panX = (viewport.clientWidth || 900) / 2;
      state.board.panY = (viewport.clientHeight || 500) / 2;
      state.board.zoom = 1;
      state.board.initialized = false;
      applyBoardTransform();
      return;
    }
    stage.innerHTML = `<svg class="ed-board-svg" xmlns="http://www.w3.org/2000/svg"></svg>\n${boardEntries.map(boardCardHtml).join('\n')}`;
    if (state.connectSource) {
      const srcEl = stage.querySelector(`.ed-bcard[data-id="${CSS.escape(state.connectSource)}"]`);
      if (srcEl) srcEl.classList.add('linking-source');
    }
    updateBoardLinks();
    if (!state.board.initialized) {
      setTimeout(() => { if (state.activeTab === 'board') fitBoard(); }, 30);
    } else {
      applyBoardTransform();
    }
  }

  function onBoardPointerDown(ev) {
    if (state.activeTab !== 'board' || ev.button !== 0) return;
    const vp = ev.currentTarget;
    const cardEl = ev.target.closest('.ed-bcard');
    const handle = ev.target.closest('.ed-resize-handle');
    if (handle && cardEl) {
      const entry = getEntry(cardEl.dataset.id);
      if (!entry) return;
      state.board.drag = {
        kind: 'resize', pointerId: ev.pointerId, entry, el: cardEl,
        startX: ev.clientX, startY: ev.clientY,
        origW: Number(entry.boardW) || cardEl.offsetWidth,
        origH: Number(entry.boardH) || cardEl.offsetHeight,
        moved: false
      };
      ev.preventDefault();
      return;
    }
    if (cardEl) {
      const entry = getEntry(cardEl.dataset.id);
      if (!entry) return;
      if (entry.pinned || state.placeMode) return;
      state.board.drag = {
        kind: 'card', pointerId: ev.pointerId, entry, el: cardEl,
        startX: ev.clientX, startY: ev.clientY,
        origX: Number(entry.boardX) || 0, origY: Number(entry.boardY) || 0,
        moved: false
      };
      return;
    }
    state.board.drag = {
      kind: 'pan', pointerId: ev.pointerId,
      startX: ev.clientX, startY: ev.clientY,
      origPanX: state.board.panX, origPanY: state.board.panY,
      moved: false
    };
    vp.classList.add('is-panning');
  }

  function onBoardPointerMove(ev) {
    const d = state.board.drag;
    if (!d || ev.pointerId !== d.pointerId) return;
    const dx = ev.clientX - d.startX;
    const dy = ev.clientY - d.startY;
    if (!d.moved && Math.hypot(dx, dy) > 3) d.moved = true;
    if (!d.moved) return;
    if (d.kind === 'pan') {
      state.board.panX = d.origPanX + dx;
      state.board.panY = d.origPanY + dy;
      applyBoardTransform();
    } else if (d.kind === 'card') {
      const zoom = state.board.zoom || 1;
      d.entry.boardX = Math.round(d.origX + dx / zoom);
      d.entry.boardY = Math.round(d.origY + dy / zoom);
      d.el.style.left = d.entry.boardX + 'px';
      d.el.style.top = d.entry.boardY + 'px';
      d.el.classList.add('is-dragging');
      updateBoardLinks();
    } else if (d.kind === 'resize') {
      const zoom = state.board.zoom || 1;
      const isGallery = d.entry.tab === 'gallery';
      d.entry.boardW = Math.max(isGallery ? 140 : 160, Math.round(d.origW + dx / zoom));
      d.entry.boardH = Math.max(isGallery ? 100 : 80, Math.round(d.origH + dy / zoom));
      d.el.style.width = d.entry.boardW + 'px';
      d.el.style.height = d.entry.boardH + 'px';
      updateBoardLinks();
    }
  }

  function onBoardPointerUp(ev) {
    const d = state.board.drag;
    if (!d || ev.pointerId !== d.pointerId) return;
    if (d.kind === 'pan') {
      $('#edBoardViewport')?.classList.remove('is-panning');
    }
    if (d.moved) {
      state.board.suppressClick = true;
      setTimeout(() => { state.board.suppressClick = false; }, 80);
      if (d.kind === 'card' || d.kind === 'resize') {
        d.el?.classList.remove('is-dragging');
        markDirty();
      }
    }
    state.board.drag = null;
  }

  function onBoardClick(ev) {
    if (state.board.suppressClick) return;
    if (ev.target.closest('.ed-resize-handle')) return;
    const cardEl = ev.target.closest('.ed-bcard');

    if (!cardEl) {
      const place = ev.altKey ? 'pins' : state.placeMode;
      if (place === 'pins' || place === 'labels') {
        const pt = boardPoint(ev);
        if (state.placeMode) {
          state.placeMode = null;
          updateBoardToolbarState();
        }
        openEditModal(place, null, { createdOnBoard: true, boardX: Math.round(pt.x), boardY: Math.round(pt.y) });
      }
      return;
    }

    const entry = getEntry(cardEl.dataset.id);
    if (!entry) return;

    if (state.connectMode) {
      if (!state.connectSource) {
        state.connectSource = entry.id;
        cardEl.classList.add('linking-source');
        updateBoardHint();
        return;
      }
      if (state.connectSource === entry.id) {
        state.connectSource = null;
        cardEl.classList.remove('linking-source');
        updateBoardHint();
        return;
      }
      const source = state.connectSource;
      const target = entry.id;
      const exists = state.data.links.some((l) =>
        (l.source === source && l.target === target) || (l.source === target && l.target === source)
      );
      state.connectSource = null;
      state.connectMode = false;
      updateBoardToolbarState();
      if (exists) {
        toast('Такая связь уже есть');
        renderBoard();
        return;
      }
      state.data.links.push({ source, target, label: '', style: 'solid', color: '' });
      renderBoard();
      markDirty();
      toast('Связь создана — кликните по линии или подписи, чтобы настроить');
      return;
    }

    openEditModal(entry.tab, entry.id);
  }

  function onBoardWheel(ev) {
    if (state.activeTab !== 'board') return;
    ev.preventDefault();
    const vp = ev.currentTarget;
    const rect = vp.getBoundingClientRect();
    zoomBoardAt(Math.exp(-ev.deltaY * 0.0014), ev.clientX - rect.left, ev.clientY - rect.top);
  }

  // ---------- Модальное окно связи ----------
  function openLinkModal(index) {
    const link = state.data.links[index];
    if (!link) return;
    state.linkModal.index = index;
    state.linkModal.colorTouched = !!link.color;
    const source = getEntry(link.source);
    const target = getEntry(link.target);
    const names = `${source ? titleOf(source) : '?'} ↔ ${target ? titleOf(target) : '?'}`;
    const overlay = $('#edLinkModal');
    if (!overlay) return;
    overlay.innerHTML = `<div class="ed-modal small">
      <div class="ed-modal-head">
        <div class="ed-modal-head-icon">🔗</div>
        <div><h3>Связь между карточками</h3><small>${esc(names)}</small></div>
        <button type="button" class="ed-modal-close" data-link-close>✕</button>
      </div>
      <div class="ed-modal-body">
        <div><label class="ed-field-label">Подпись линии</label><input class="ed-input" id="edLinkLabel" value="${esc(link.label || '')}" placeholder="Например: подозреваемый, улика, родственник..."></div>
        <div class="ed-row">
          <div class="ed-col"><label class="ed-field-label">Стиль линии</label>
            <select class="ed-input" id="edLinkStyle">
              <option value="solid"${(link.style || 'solid') === 'solid' ? ' selected' : ''}>Сплошная</option>
              <option value="dashed"${link.style === 'dashed' ? ' selected' : ''}>Пунктир</option>
              <option value="dotted"${link.style === 'dotted' ? ' selected' : ''}>Точки</option>
            </select>
          </div>
          <div class="ed-col narrow"><label class="ed-field-label">Цвет линии</label>
            <div style="display:flex;gap:6px;align-items:center">
              <input type="color" id="edLinkColor" class="ed-input" value="${esc(link.color || '#d9a441')}" style="height:38px;padding:3px;width:64px">
              <button type="button" class="ed-btn small" id="edLinkColorReset">По умолчанию</button>
            </div>
          </div>
        </div>
      </div>
      <div class="ed-modal-foot">
        <button type="button" class="ed-btn danger" id="edLinkDelete">🗑️ Удалить связь</button>
        <div class="spacer"></div>
        <button type="button" class="ed-btn" data-link-close>Отмена</button>
        <button type="button" class="ed-btn primary" id="edLinkSave">💾 Сохранить</button>
      </div>
    </div>`;
    overlay.style.display = 'flex';
  }

  function closeLinkModal() {
    const overlay = $('#edLinkModal');
    if (overlay) { overlay.style.display = 'none'; overlay.innerHTML = ''; }
    state.linkModal.index = -1;
  }

  function onLinkModalClick(ev) {
    const overlay = $('#edLinkModal');
    if (!overlay) return;
    if (ev.target === overlay || ev.target.closest('[data-link-close]')) { closeLinkModal(); return; }
    const index = state.linkModal.index;
    if (index < 0 || !state.data.links[index]) { closeLinkModal(); return; }
    if (ev.target.closest('#edLinkColorReset')) {
      state.linkModal.colorTouched = false;
      const input = $('#edLinkColor');
      if (input) input.value = '#d9a441';
      toast('Цвет сброшен на стандартный');
      return;
    }
    if (ev.target.closest('#edLinkDelete')) {
      state.data.links.splice(index, 1);
      closeLinkModal();
      renderBoard();
      markDirty();
      toast('Связь удалена');
      return;
    }
    if (ev.target.closest('#edLinkSave')) {
      const link = state.data.links[index];
      link.label = ($('#edLinkLabel')?.value || '').trim();
      link.style = $('#edLinkStyle')?.value || 'solid';
      link.color = state.linkModal.colorTouched ? ($('#edLinkColor')?.value || '') : '';
      closeLinkModal();
      renderBoard();
      markDirty();
      toast('Связь сохранена');
    }
  }

  // ---------------------------------------------------------------------------
  // Менеджер тегов и папок
  // ---------------------------------------------------------------------------
  function openManageModal(kind) {
    const overlay = $('#edManageModal');
    if (!overlay) return;
    if (kind === 'tags') {
      state.manage = { kind: 'tags', tab: '', items: deepClone(state.data.tags) };
    } else {
      if (state.activeTab === 'board') { toast('Откройте вкладку списка, чтобы управлять её папками'); return; }
      state.manage = {
        kind: 'folders', tab: state.activeTab,
        items: deepClone(state.data.folders.filter((f) => f.tab === state.activeTab))
      };
    }
    renderManageModal();
    overlay.style.display = 'flex';
  }

  function renderManageModal() {
    const overlay = $('#edManageModal');
    if (!overlay || !state.manage.kind) return;
    const isTags = state.manage.kind === 'tags';
    const tabLabel = TAB_BY_KEY[state.manage.tab]?.title || '';
    const rows = state.manage.items.map((item, i) => `<div class="ed-manage-row" data-index="${i}">
        <input type="color" class="ed-manage-color" value="${esc(isTags ? toHexColor(item.color, '#7b61ff') : folderHex(item.color))}">
        <input type="text" class="ed-input ed-manage-name" value="${esc(item.name || '')}" placeholder="${isTags ? 'Название тега' : 'Название папки'}">
        ${isTags ? `<label class="ed-check-label" title="Секретный тег (только для мастера)"><input type="checkbox" class="ed-manage-secret"${item.isSecret ? ' checked' : ''}> 🕵️</label>` : ''}
        <button type="button" class="ed-btn small danger ed-manage-remove" title="Удалить">✕</button>
      </div>`).join('') || `<div style="color:var(--muted);font-size:.85rem;padding:8px 2px">${isTags ? 'Тегов пока нет.' : 'Папок на этой вкладке пока нет.'}</div>`;
    overlay.innerHTML = `<div class="ed-modal small">
      <div class="ed-modal-head">
        <div class="ed-modal-head-icon">${isTags ? '🏷️' : '📁'}</div>
        <div><h3>${isTags ? 'Менеджер тегов' : 'Папки вкладки «' + esc(tabLabel) + '»'}</h3><small>${isTags ? 'Цвет, название и секретность тегов' : 'Группировка карточек по папкам'}</small></div>
        <button type="button" class="ed-modal-close" data-manage-close>✕</button>
      </div>
      <div class="ed-modal-body">
        <div class="ed-manage-list">${rows}</div>
        <button type="button" class="ed-btn" id="edManageAdd">＋ Добавить ${isTags ? 'тег' : 'папку'}</button>
      </div>
      <div class="ed-modal-foot">
        <div class="spacer"></div>
        <button type="button" class="ed-btn" data-manage-close>Отмена</button>
        <button type="button" class="ed-btn primary" id="edManageSave">💾 Сохранить</button>
      </div>
    </div>`;
  }

  function closeManageModal() {
    const overlay = $('#edManageModal');
    if (overlay) { overlay.style.display = 'none'; overlay.innerHTML = ''; }
    state.manage = { kind: '', tab: '', items: [] };
  }

  function onManageModalClick(ev) {
    const overlay = $('#edManageModal');
    if (!overlay) return;
    if (ev.target === overlay || ev.target.closest('[data-manage-close]')) { closeManageModal(); return; }
    if (ev.target.closest('#edManageAdd')) {
      const isTags = state.manage.kind === 'tags';
      state.manage.items.push(isTags
        ? { id: uid(), name: 'Новый тег', color: '#7b61ff', isSecret: false }
        : { id: uid(), tab: state.manage.tab, name: 'Новая папка', color: 'purple', position: 'top', sort: Date.now(), isCollapsed: false, isHidden: false, visibleTo: [] });
      renderManageModal();
      return;
    }
    const removeBtn = ev.target.closest('.ed-manage-remove');
    if (removeBtn) {
      const row = removeBtn.closest('.ed-manage-row');
      const idx = Number(row?.dataset.index);
      if (Number.isInteger(idx)) {
        state.manage.items.splice(idx, 1);
        renderManageModal();
      }
      return;
    }
    if (ev.target.closest('#edManageSave')) {
      overlay.querySelectorAll('.ed-manage-row').forEach((row) => {
        const idx = Number(row.dataset.index);
        const item = state.manage.items[idx];
        if (!item) return;
        item.name = row.querySelector('.ed-manage-name')?.value.trim() || item.name;
        const colorVal = row.querySelector('.ed-manage-color')?.value || '';
        item.color = colorVal;
        const secret = row.querySelector('.ed-manage-secret');
        if (secret) item.isSecret = secret.checked;
      });
      if (state.manage.kind === 'tags') {
        state.data.tags = state.manage.items;
        const valid = new Set(state.data.tags.map((t) => t.id));
        state.data.entries.forEach((e) => { e.tags = (e.tags || []).filter((id) => valid.has(id)); });
      } else {
        const tab = state.manage.tab;
        state.data.folders = state.data.folders.filter((f) => f.tab !== tab).concat(state.manage.items.map((f) => ({ ...f, tab })));
        const valid = new Set(state.data.folders.map((f) => f.id));
        state.data.entries.forEach((e) => {
          if (e.tab === tab && e.folderId && !valid.has(e.folderId)) e.folderId = '';
        });
      }
      closeManageModal();
      markDirty();
      renderAll();
      toast('Сохранено');
    }
  }

  // ---------------------------------------------------------------------------
  // События
  // ---------------------------------------------------------------------------
  function bindEvents() {
    // Вкладки
    $('#edTabs').addEventListener('click', (ev) => {
      const btn = ev.target.closest('.ed-tab[data-tab]');
      if (!btn) return;
      state.activeTab = btn.dataset.tab;
      state.search = '';
      state.filters.folderId = 'all';
      const searchInput = $('#edSearch');
      if (searchInput) searchInput.value = '';
      resetBoardModes();
      renderAll();
    });

    // Режим отображения
    $('#edViewModes').addEventListener('click', (ev) => {
      const btn = ev.target.closest('.ed-mode-btn[data-mode]');
      if (!btn) return;
      state.viewMode = btn.dataset.mode;
      $$('.ed-mode-btn').forEach((b) => b.classList.toggle('active', b === btn));
      renderList();
    });

    // Добавление
    $('#edAddEntryBtn').addEventListener('click', () => {
      if (LIST_TABS.includes(state.activeTab)) openEditModal(state.activeTab, null);
    });

    // Поиск / фильтры / сортировка
    $('#edSearch').addEventListener('input', (ev) => {
      state.search = ev.target.value;
      renderList();
    });
    $('#edFilterChips').addEventListener('click', (ev) => {
      const chip = ev.target.closest('.ed-filter-chip[data-filter]');
      if (!chip) return;
      if (state.activeTab === 'npc') state.filters.npcStatus = chip.dataset.filter;
      else if (state.activeTab === 'quests') state.filters.questStatus = chip.dataset.filter;
      renderToolbar();
      renderList();
    });
    $('#edFolderFilter').addEventListener('change', (ev) => {
      state.filters.folderId = ev.target.value;
      renderList();
    });
    $('#edSortSelect').addEventListener('change', (ev) => {
      state.sort = ev.target.value;
      renderList();
    });

    // Список карточек
    $('#edListContent').addEventListener('click', (ev) => {
      const folderHead = ev.target.closest('.ed-folder-head[data-action="toggle-folder"]');
      if (folderHead) {
        const folder = getFolder(folderHead.dataset.folderId);
        if (folder) {
          folder.isCollapsed = !folder.isCollapsed;
          markDirty();
          renderList();
        }
        return;
      }
      const actionBtn = ev.target.closest('[data-action]');
      const card = ev.target.closest('.ed-card[data-id]');
      if (!card) return;
      const id = card.dataset.id;
      if (actionBtn) {
        ev.stopPropagation();
        const action = actionBtn.dataset.action;
        if (action === 'edit') openEditModal(getEntry(id)?.tab || state.activeTab, id);
        else if (action === 'toggle-board') toggleOnBoard(id);
        else if (action === 'delete') deleteEntry(id);
        return;
      }
      const entry = getEntry(id);
      if (entry) openEditModal(entry.tab, entry.id);
    });

    // Верхняя панель
    $('#edBtnSave').addEventListener('click', () => saveNow(true));
    $('#edBtnExport').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(state.data, null, 2) + '\n'], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `cluebook_${state.data.workspace || 'export'}.json`.replace(/\s+/g, '_');
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      toast('JSON экспортирован');
    });
    $('#edBtnImport').addEventListener('click', () => $('#edImportFile').click());
    $('#edImportFile').addEventListener('change', async (ev) => {
      const file = ev.target.files && ev.target.files[0];
      ev.target.value = '';
      if (!file) return;
      try {
        const parsed = JSON.parse(await file.text());
        if (!parsed || !Array.isArray(parsed.entries)) throw new Error('В файле нет массива entries');
        state.data = normalizeData(parsed);
        state.board.initialized = false;
        resetBoardModes();
        renderAll();
        markDirty();
        toast('JSON импортирован и сохраняется на сервер…');
        saveNow(false);
      } catch (err) {
        toast('Ошибка импорта: ' + err.message, 4500);
      }
    });
    $('#edBtnTags').addEventListener('click', () => openManageModal('tags'));
    $('#edBtnFolders').addEventListener('click', () => openManageModal('folders'));

    // FAB
    $('#edFab').addEventListener('click', () => {
      state.fabOpen = !state.fabOpen;
      $('#edFab').classList.toggle('open', state.fabOpen);
      $('#edFabMenu').style.display = state.fabOpen ? 'flex' : 'none';
    });
    $('#edFabMenu').addEventListener('click', (ev) => {
      const item = ev.target.closest('[data-fab-tab]');
      if (!item) return;
      state.fabOpen = false;
      $('#edFab').classList.remove('open');
      $('#edFabMenu').style.display = 'none';
      const tab = item.dataset.fabTab;
      if (tab === 'labels' || tab === 'pins') {
        const n = state.data.entries.filter((e) => e.onBoard).length;
        openEditModal(tab, null, { createdOnBoard: true, boardX: 200 + (n % 5) * 80, boardY: 200 + (n % 4) * 70 });
      } else {
        openEditModal(tab, null);
      }
    });

    // Модалки
    editModalEl().addEventListener('click', onEditModalClick);
    editModalEl().addEventListener('input', onEditModalInput);
    editModalEl().addEventListener('change', onEditModalChange);
    $('#edLinkModal').addEventListener('click', onLinkModalClick);
    $('#edLinkModal').addEventListener('change', (ev) => {
      if (ev.target && ev.target.id === 'edLinkColor') state.linkModal.colorTouched = true;
    });
    $('#edManageModal').addEventListener('click', onManageModalClick);
    $('#edManageModal').addEventListener('change', (ev) => {
      if (ev.target && ev.target.classList.contains('ed-manage-color')) state.linkModal.colorTouched = true;
    });

    // Доска
    const vp = $('#edBoardViewport');
    vp.addEventListener('wheel', onBoardWheel, { passive: false });
    vp.addEventListener('pointerdown', onBoardPointerDown);
    vp.addEventListener('click', onBoardClick);
    window.addEventListener('pointermove', onBoardPointerMove);
    window.addEventListener('pointerup', onBoardPointerUp);
    window.addEventListener('pointercancel', onBoardPointerUp);
    $$('[data-board-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const action = btn.dataset.boardAction;
        const cx = ((vp && vp.clientWidth) || 900) / 2;
        const cy = ((vp && vp.clientHeight) || 500) / 2;
        if (action === 'zoom-in') zoomBoardAt(1.2, cx, cy);
        else if (action === 'zoom-out') zoomBoardAt(1 / 1.2, cx, cy);
        else if (action === 'fit') fitBoard();
      });
    });
    $('#edBtnConnect').addEventListener('click', () => {
      state.connectMode = !state.connectMode;
      state.connectSource = null;
      state.placeMode = null;
      updateBoardToolbarState();
      if (state.activeTab === 'board') renderBoard();
    });
    $('#edBtnAddPin').addEventListener('click', () => {
      state.placeMode = state.placeMode === 'pins' ? null : 'pins';
      state.connectMode = false;
      state.connectSource = null;
      updateBoardToolbarState();
    });
    $('#edBtnAddLabel').addEventListener('click', () => {
      state.placeMode = state.placeMode === 'labels' ? null : 'labels';
      state.connectMode = false;
      state.connectSource = null;
      updateBoardToolbarState();
    });

    // Горячие клавиши
    window.addEventListener('keydown', (ev) => {
      if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 's') {
        ev.preventDefault();
        saveNow(true);
        return;
      }
      if (ev.key === 'Escape') {
        if ($('#edEditModal')?.style.display !== 'none' && state.editing) closeEditModal();
        else if ($('#edLinkModal')?.style.display !== 'none' && state.linkModal.index >= 0) closeLinkModal();
        else if ($('#edManageModal')?.style.display !== 'none' && state.manage.kind) closeManageModal();
        else if (state.fabOpen) {
          state.fabOpen = false;
          $('#edFab').classList.remove('open');
          $('#edFabMenu').style.display = 'none';
        } else if (state.connectMode || state.placeMode) {
          resetBoardModes();
          if (state.activeTab === 'board') renderBoard();
        }
      }
    });

    window.addEventListener('beforeunload', (ev) => {
      if (state.dirty || state.saving) {
        ev.preventDefault();
        ev.returnValue = '';
        return '';
      }
    });
  }

  // ---------------------------------------------------------------------------
  // Запуск
  // ---------------------------------------------------------------------------
  async function init() {
    bindEvents();
    renderFabMenu();
    try {
      const health = await fetch('/api/health', { cache: 'no-store' }).then((r) => {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      });
      if (!health || !health.ok) throw new Error('API редактора недоступен');
      const data = await fetch('/api/data', { cache: 'no-store' }).then((r) => r.json());
      state.data = normalizeData(data);
      state.apiOk = true;
      renderAll();
      setSaveStatus('saved', '✓ Загружено');
    } catch (err) {
      state.apiOk = false;
      setSaveStatus('error', 'Сервер недоступен');
      showErrorOverlay('Не удалось подключиться к API редактора: ' + err.message);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

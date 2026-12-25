/**
 * PORTO-INVERNO | UNIFIED APPLICATION ARCHITECTURE
 * Fully Encapsulated, Modular & DRY-Compliant
 */
(function() {
  'use strict';

  // Master Data Store
  const DataStore = window.PORTO_DATA || { summaries: [], characters: [], transcripts: [], feedbacks: [], npcFeedbacks: [], quotes: [], handouts: [] };

  // Внешние ссылки на картинки, для которых на сайте используется локальная копия
  const CB_IMAGE_URL_EXCEPTIONS = {
    'https://static.wikia.nocookie.net/alberons-mistake/images/8/87/Silas_Aldrebb_(2).jpg/revision/latest?cb=20180605031452': 'portraits/torgovets-bildred.webp'
  };
  const resolveCluebookImage = (img) => {
    const raw = String(img ?? '').trim();
    return CB_IMAGE_URL_EXCEPTIONS[raw] || raw.replace(/^\/+/, '');
  };

  // Набор тем оформления: старая тема «Страд», светлая и темы из официального модуля ClueBook
  const THEMES = [
    {
      id: 'dark',
      name: 'Страд (старая)',
      description: 'Ночь Равенлофта: кровь и золото',
      fontDisplay: '"Cinzel", Georgia, serif',
      fontBody: '"Cormorant Garamond", Georgia, serif',
      preview: { bg: 'radial-gradient(circle at 80% 0%, #3a1116 0%, #0c0709 65%)', sidebar: 'rgba(14, 9, 11, 0.94)', card: '#2a1a1d', card2: '#7a1b24', accent: '#d4af37', border: 'rgba(212, 175, 55, 0.32)' }
    },
    {
      id: 'light',
      name: 'Светлая',
      description: 'Старая светлая тема: белая роза и кровь',
      fontDisplay: '"Cinzel", Georgia, serif',
      fontBody: '"Cormorant Garamond", Georgia, serif',
      preview: { bg: 'linear-gradient(135deg, #ffffff 0%, #fff3f2 100%)', sidebar: 'rgba(255, 255, 255, 0.94)', card: '#ffffff', card2: '#fbe3e5', accent: '#a1121d', border: 'rgba(161, 18, 29, 0.28)' }
    },
    {
      id: 'default',
      name: 'Стандартная',
      description: 'Современное тёмное стекло',
      fontDisplay: '"Inter", "Segoe UI", sans-serif',
      fontBody: '"Inter", "Segoe UI", sans-serif',
      preview: { bg: '#1a1a24', sidebar: 'rgba(0, 0, 0, 0.4)', card: '#fff185', card2: '#bdebff', accent: '#7b61ff', border: 'rgba(255, 255, 255, 0.22)' }
    },
    {
      id: 'noir',
      name: 'Детектив 1920',
      description: 'Пробковая доска, архивные досье и печатная машинка',
      texture: './assets/themes/noir/board-cork.jpg',
      icon: './assets/themes/noir/icons/fab-main.png',
      fontDisplay: '"Courier Prime", "Courier New", monospace',
      fontBody: 'Georgia, "Times New Roman", serif',
      preview: { bg: 'linear-gradient(135deg, #2b1e16 0%, #1a120d 100%)', sidebar: 'rgba(12, 8, 6, 0.72)', card: '#e8d5a8', card2: '#e2b4ab', accent: '#c0392b', border: 'rgba(214, 181, 136, 0.4)' }
    },
    {
      id: 'cthulhu',
      name: 'Зов Ктулху',
      description: 'Астральная карта, сырой пергамент и оккультный нефрит',
      texture: './assets/themes/cthulhu/board-slate.jpg',
      icon: './assets/themes/cthulhu/icons/fab-main.png',
      fontDisplay: '"Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif',
      fontBody: 'Georgia, "Palatino Linotype", serif',
      preview: { bg: 'linear-gradient(135deg, #152b29 0%, #0a1413 100%)', sidebar: 'rgba(6, 12, 12, 0.78)', card: '#dcd9be', card2: '#bed1c6', accent: '#2ea88e', border: 'rgba(181, 154, 91, 0.45)' }
    },
    {
      id: 'fantasy',
      name: 'Фэнтези',
      description: 'Пергамент, сургучные печати и карта с розой ветров',
      texture: './assets/themes/fantasy/board-map.jpg',
      icon: './assets/themes/fantasy/icons/fab-main.png',
      fontDisplay: '"Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif',
      fontBody: 'Georgia, "Palatino Linotype", serif',
      preview: { bg: 'linear-gradient(135deg, #3c2616 0%, #22140b 100%)', sidebar: 'rgba(22, 12, 7, 0.8)', card: '#f4e5be', card2: '#e8c4be', accent: '#d4a243', border: 'rgba(212, 162, 67, 0.55)' }
    },
    {
      id: 'steampunk',
      name: 'Стимпанк',
      description: 'Синька-чертёж, клёпаная латунь и шестерёнки',
      texture: './assets/themes/steampunk/board-blueprint.jpg',
      icon: './assets/themes/steampunk/icons/fab-main.png',
      fontDisplay: '"Courier Prime", "Courier New", monospace',
      fontBody: 'Georgia, "Segoe UI", serif',
      preview: { bg: 'linear-gradient(135deg, #16324a 0%, #141920 100%)', sidebar: 'rgba(14, 17, 22, 0.85)', card: '#ead8b5', card2: '#c2d8e4', accent: '#d98a36', border: 'rgba(217, 138, 54, 0.55)' }
    },
    {
      id: 'cyber',
      name: 'Киберпанк / Sci-Fi',
      description: 'Тактический HUD, неоновые голо-карточки и радар',
      texture: './assets/themes/cyber/board-pcb.jpg',
      icon: './assets/themes/cyber/icons/fab-main.png',
      fontDisplay: 'Consolas, "Share Tech Mono", "Courier New", monospace',
      fontBody: '"Segoe UI", Roboto, "Inter", sans-serif',
      preview: { bg: 'linear-gradient(135deg, #0b1629 0%, #050912 100%)', sidebar: 'rgba(4, 7, 14, 0.9)', card: 'linear-gradient(135deg, #161d2e 0%, #242112 100%)', card2: 'linear-gradient(135deg, #1a1224 0%, #2b1020 100%)', accent: '#00e5ff', border: 'rgba(0, 229, 255, 0.55)' }
    }
  ];
  const DEFAULT_THEME_ID = 'dark';
  const getTheme = (id) => THEMES.find(t => t.id === id) || THEMES.find(t => t.id === DEFAULT_THEME_ID);

  // Настройки внешнего вида окна (перенесены из официального ClueBook)
  const APPEARANCE_STORAGE_KEY = 'porto_appearance';
  const DEFAULT_APPEARANCE = Object.freeze({
    useCustomAccent: false,
    accent: '#7b61ff',
    opacity: 85,
    showTabBadges: true
  });
  const HEX_COLOR_RE = /^#[0-9a-f]{6}$/i;
  const clampOpacity = (value) => {
    const n = Number(value);
    if (!Number.isFinite(n)) return DEFAULT_APPEARANCE.opacity;
    return Math.min(100, Math.max(40, Math.round(n)));
  };
  const normalizeHex = (value) => {
    const raw = typeof value === 'string' ? value.trim() : '';
    return HEX_COLOR_RE.test(raw) ? raw.toLowerCase() : DEFAULT_APPEARANCE.accent;
  };
  const hexToRgb = (hex) => ({
    r: parseInt(hex.slice(1, 3), 16),
    g: parseInt(hex.slice(3, 5), 16),
    b: parseInt(hex.slice(5, 7), 16)
  });
  const lightenHex = (hex, percent = 10) => {
    const { r, g, b } = hexToRgb(hex);
    const mix = (c) => Math.min(255, Math.max(0, Math.round(c + (255 - c) * (percent / 100))));
    return '#' + [mix(r), mix(g), mix(b)].map(v => v.toString(16).padStart(2, '0')).join('');
  };

  // Разделы архива материалов (как отдельные вкладки в плагине ClueBook)
  const HANDOUT_TABS = {
    notes: { tab: 'notes', category: 'Заметки', gridId: 'notesGrid', backLabel: '← К заметкам', emptyText: 'Заметки не найдены' },
    locations: { tab: 'locations', category: 'Локации', gridId: 'locationsGrid', backLabel: '← К локациям', emptyText: 'Локации не найдены' },
    quests: { tab: 'quests', category: 'Задания', gridId: 'questsGrid', backLabel: '← К заданиям', emptyText: 'Задания не найдены' },
    timeline: { tab: 'timeline', category: 'Хронология', gridId: 'timelineGrid', backLabel: '← К хронологии', emptyText: 'Хронология не найдена' },
    docs: { tab: 'docs', category: 'Документы', gridId: 'docsGrid', backLabel: '← К документам', emptyText: 'Документы не найдены' }
  };
  const HANDOUT_TAB_BY_CATEGORY = Object.fromEntries(Object.values(HANDOUT_TABS).map(cfg => [cfg.category, cfg]));

  // Настройки раздела «Интеграции» (перенесены из официального ClueBook)
  const INTEGRATIONS_STORAGE_KEY = 'porto_integrations';
  const INTEGRATIONS_DEFS = [
    { key: 'cardsShowExplicitLinks', label: 'В карточках: Показывать прямые связи', default: true },
    { key: 'boardShowExplicitLinks', label: 'На доске: Показывать прямые связи', default: true },
    { key: 'showTags', label: 'Отображать систему тегов', default: true },
    { key: 'showTagsOnCards', label: 'Отображать теги на карточках', default: true },
    { key: 'showEditButton', label: "Отображать кнопку 'Редактировать' на карточках", default: true },
    { key: 'galleryAlwaysBelow', label: 'Изображения на заднем плане', default: true },
    { key: 'enablePhotoTilt', label: 'Случайный наклон фотокарточек', default: true },
    { key: 'showCardPortraits', label: 'Показывать портреты на карточках NPC и локаций', default: true },
    { key: 'showBacklinks', label: 'Показывать обратные ссылки (@упоминания) на карточках', default: true }
  ];

  // Application State
  const AppState = {
    activeTab: 'notes',
    filters: {
      storyline: 'all',
      transcriptStoryline: 'all',
      feedbackChar: 'all',
      charStatus: 'all',
      charFaction: 'all',
      quotesStoryline: 'all',
      quotesAuthor: 'all',
      quotesCategory: 'all',
      allNotesAuthor: 'all',
      handoutCategory: 'all'
    },
    isAdmin: localStorage.getItem('porto_admin_mode') === 'true',
    isNpcOsUnlocked: localStorage.getItem('porto_npc_os_unlocked') === 'true',
    quotesSelectedSession: null,
    searchQuery: '',
    transcriptQuery: '',
    reader: {
      docType: null, // 'chapter' | 'transcript' | 'feedback' | 'handout'
      sourceTab: 'games',
      currentIndex: -1,
      currentPageIndex: 0,
      fontSize: 1.08
    }
  };

  // DOM Elements Cache
  const DOM = {
    navLinks: document.querySelectorAll('.nav-link'),
    viewPanels: document.querySelectorAll('.view-panel'),
    appSearch: document.getElementById('appSearch'),
    sidebar: document.getElementById('appSidebar'),
    mobileToggle: document.getElementById('mobileToggle'),
    progressBar: document.getElementById('readingProgress'),
    toast: document.getElementById('appToast'),

    // Mobile Menu Controls
    mobileMenuBtn: document.getElementById('mobileMenuBtn'),
    sidebarCloseBtn: document.getElementById('sidebarCloseBtn'),
    sidebarBackdrop: document.getElementById('sidebarBackdrop'),

    // Badges
    gamesCount: document.getElementById('gamesCount'),
    transcriptsCount: document.getElementById('transcriptsCount'),
    feedbacksCount: document.getElementById('feedbacksCount'),
    navNpcOs: document.getElementById('navNpcOs'),
    npcOsIcon: document.getElementById('npcOsIcon'),
    npcOsBadge: document.getElementById('npcOsBadge'),
    npcHeaderLockBadge: document.getElementById('npcHeaderLockBadge'),
    btnRelockNpcOs: document.getElementById('btnRelockNpcOs'),
    npcOsLockedPlaceholder: document.getElementById('npcOsLockedPlaceholder'),
    btnOpenNpcAuthModal: document.getElementById('btnOpenNpcAuthModal'),
    npcOsContentWrap: document.getElementById('npcOsContentWrap'),
    npcFeedbacksGrid: document.getElementById('npcFeedbacksGrid'),
    btnNpcOsFilter: document.getElementById('btnNpcOsFilter'),
    // NPC Auth Modal
    npcAuthModal: document.getElementById('npcAuthModal'),
    btnCloseNpcAuthModal: document.getElementById('btnCloseNpcAuthModal'),
    btnCancelNpcAuth: document.getElementById('btnCancelNpcAuth'),
    btnSubmitNpcAuth: document.getElementById('btnSubmitNpcAuth'),
    npcAuthForm: document.getElementById('npcAuthForm'),
    npcPassInput: document.getElementById('npcPassInput'),
    npcAuthError: document.getElementById('npcAuthError'),
    charsCount: document.getElementById('charsCount'),
    quotesCount: document.getElementById('quotesCount'),
    allNotesCount: document.getElementById('allNotesCount'),
    handoutsCount: document.getElementById('handoutsCount'),

    // Grids & Dashboards
    gamesGrid: document.getElementById('gamesGrid'),
    transcriptsGrid: document.getElementById('transcriptsGrid'),
    handoutsGrid: document.getElementById('handoutsGrid'),
    allNotesGrid: document.getElementById('allNotesGrid'),
    allNotesAuthorControls: document.getElementById('allNotesAuthorControls'),
    notebookBtn: document.getElementById('navNotebookBtn'),
    notebookCount: document.getElementById('notebookCount'),
    notebookSheetCount: document.getElementById('notebookSheetCount'),
    notebookList: document.getElementById('notebookList'),
    feedbacksGrid: document.getElementById('feedbacksGrid'),
    charactersGrid: document.getElementById('charactersGrid'),

    // Quotes Controls and Views
    quotesGrid: document.getElementById('quotesGamesView'),
    quotesDetailView: document.getElementById('quotesDetailView'),
    quoteDetailTitle: document.getElementById('quoteDetailTitle'),
    quoteDetailBranch: document.getElementById('quoteDetailBranch'),
    quoteDetailDate: document.getElementById('quoteDetailDate'),
    quoteDetailTotal: document.getElementById('quoteDetailTotal'),
    quotesDetailSections: document.getElementById('quotesDetailSections'),
    quotesBtnBack: document.getElementById('quotesBtnBack'),
    quotesStorylineControls: document.getElementById('quotesStorylineControls'),
    quotesAuthorControls: document.getElementById('quotesAuthorControls'),
    quotesCategoryControls: document.getElementById('quotesCategoryControls'),

    // Segmented Controls
    storylineControls: document.getElementById('storylineControls'),
    transcriptStorylineControls: document.getElementById('transcriptStorylineControls'),
    handoutCategoryControls: document.getElementById('handoutCategoryControls'),
    feedbackCharControls: document.getElementById('feedbackCharControls'),
    statusControls: document.getElementById('statusControls'),
    factionControls: document.getElementById('factionControls'),

    // Unified Reader
    viewReader: document.getElementById('view-reader'),
    btnBack: document.getElementById('readerBtnBack'),
    btnBackBottom: document.getElementById('readerBtnBackBottom'),
    readerCategory: document.getElementById('readerCategory'),
    readerDate: document.getElementById('readerDate'),
    readerReadTime: document.getElementById('readerReadTime'),
    readerTitle: document.getElementById('readerTitle'),
    readerThesis: document.getElementById('readerThesis'),
    readerPageSwitcher: document.getElementById('readerPageSwitcher'),
    readerPageTabs: document.getElementById('readerPageTabs'),
    readerBody: document.getElementById('readerBody'),
    readerFilterBar: document.getElementById('readerFilterBar'),
    readerFilterInput: document.getElementById('readerFilterInput'),
    btnContextSwitch: document.getElementById('readerBtnContextSwitch'),
    btnCopy: document.getElementById('readerBtnCopy'),
    btnPrev: document.getElementById('readerBtnPrev'),
    btnNext: document.getElementById('readerBtnNext'),
    btnFontSans: document.getElementById('btnFontSans'),
    btnFontSerif: document.getElementById('btnFontSerif'),
    btnSizeMinus: document.getElementById('btnSizeMinus'),
    btnSizePlus: document.getElementById('btnSizePlus'),
    fontSizeDisplay: document.getElementById('fontSizeDisplay'),

    // Notes & Annotations Elements
    btnNotes: document.getElementById('readerBtnNotes'),
    notesBadge: document.getElementById('readerNotesBadge'),
    selectionPill: document.getElementById('noteSelectionPill'),
    btnCreateNoteFromSelection: document.getElementById('btnCreateNoteFromSelection'),
    noteModal: document.getElementById('noteModal'),
    btnCloseNoteModal: document.getElementById('btnCloseNoteModal'),
    btnCancelNoteModal: document.getElementById('btnCancelNoteModal'),
    btnSaveNote: document.getElementById('btnSaveNote'),
    noteQuotePreview: document.getElementById('noteQuotePreview'),
    noteQuoteText: document.getElementById('noteQuoteText'),
    noteAuthorChips: document.getElementById('noteAuthorChips'),
    noteAuthorInput: document.getElementById('noteAuthorInput'),
    noteColorPicker: document.getElementById('noteColorPicker'),
    noteTextInput: document.getElementById('noteTextInput'),
    notesDrawer: document.getElementById('notesDrawer'),
    notesDrawerBackdrop: document.getElementById('notesDrawerBackdrop'),
    btnCloseNotesDrawer: document.getElementById('btnCloseNotesDrawer'),
    btnSyncNotes: document.getElementById('btnSyncNotes'),
    notesDrawerCount: document.getElementById('notesDrawerCount'),
    btnAddGeneralNote: document.getElementById('btnAddGeneralNote'),
    notesDrawerList: document.getElementById('notesDrawerList'),
    notePopoverCard: document.getElementById('notePopoverCard'),
    popoverAvatar: document.getElementById('popoverAvatar'),
    popoverAuthor: document.getElementById('popoverAuthor'),
    popoverTime: document.getElementById('popoverTime'),
    popoverQuote: document.getElementById('popoverQuote'),
    popoverBody: document.getElementById('popoverBody'),
    popoverBtnDelete: document.getElementById('popoverBtnDelete'),

    // Character Modal
    charModal: document.getElementById('charModal'),
    modalClose: document.getElementById('modalClose'),
    modalAvatar: document.getElementById('modalAvatar'),
    modalName: document.getElementById('modalName'),
    modalRole: document.getElementById('modalRole'),
    modalStatus: document.getElementById('modalStatus'),
    modalFaction: document.getElementById('modalFaction'),
    modalBio: document.getElementById('modalBio'),
    modalRelationsWrap: document.getElementById('modalRelationsWrap'),
    modalRelationsList: document.getElementById('modalRelationsList'),

    // Settings modal / theme picker
    settingsOpenBtn: document.getElementById('btnOpenSettings'),
    settingsModal: document.getElementById('settingsModal'),
    settingsCloseBtn: document.getElementById('settingsCloseBtn'),
    themePickerGrid: document.getElementById('themePickerGrid'),
    sidebarThemeLabel: document.getElementById('sidebarThemeLabel'),
    integrationsList: document.getElementById('integrationsList'),

    // Appearance settings
    appearanceUseCustomAccent: document.getElementById('appearanceUseCustomAccent'),
    appearanceAccentRow: document.getElementById('appearanceAccentRow'),
    appearanceAccent: document.getElementById('appearanceAccent'),
    appearanceOpacity: document.getElementById('appearanceOpacity'),
    appearanceOpacityValue: document.getElementById('appearanceOpacityValue'),
    appearanceShowTabBadges: document.getElementById('appearanceShowTabBadges')
  };

  // Utilities
  const Utils = {
    showToast(msg) {
      if (!DOM.toast) return;
      DOM.toast.textContent = msg;
      DOM.toast.classList.add('visible');
      setTimeout(() => DOM.toast.classList.remove('visible'), 2400);
    },

    pluralize(n, forms) {
      n = Math.abs(n) % 100;
      const n1 = n % 10;
      if (n > 10 && n < 20) return forms[2];
      if (n1 > 1 && n1 < 5) return forms[1];
      if (n1 === 1) return forms[0];
      return forms[2];
    },

    escapeHtml(str) {
      return (str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    },

    escapeRegex(str) {
      return (str || '').split('').map(c => ('[]{}()*+?.,\\^$|#'.indexOf(c) !== -1 ? '\\' + c : c)).join('');
    },

    parseMarkdown(md) {
      if (!md) return '';
      let raw = md.replace(/^#\s+[^\n]+\n+/, '');

      const blocks = raw.split(/\r?\n\s*\r?\n/);
      let html = '';

      for (let block of blocks) {
        let b = block.trim();
        if (!b) continue;

        // Horizontal rule
        if (/^---+$/.test(b) || /^\*\*\*+$/.test(b)) {
          html += '<hr style="border:0; border-top:1px solid var(--border-subtle); margin: 2rem 0;">';
          continue;
        }

        // Headers
        if (b.startsWith('#### ')) {
          html += '<h4 style="font-size: 1.08rem; margin: 1.5rem 0 0.5rem 0; font-weight: 600; color: var(--gold-accent);">' + Utils.formatInline(b.replace(/^####\s+/, '')) + '</h4>';
          continue;
        }
        if (b.startsWith('### ')) {
          html += '<h3 style="font-size: 1.25rem; margin: 1.8rem 0 0.6rem 0; font-weight: 600; color: var(--text-primary); border-bottom: 1px solid var(--border-subtle); padding-bottom: 0.35rem;">' + Utils.formatInline(b.replace(/^###\s+/, '')) + '</h3>';
          continue;
        }
        if (b.startsWith('## ')) {
          html += '<h2 style="font-size: 1.45rem; margin: 2.2rem 0 0.75rem 0; font-weight: 700; color: var(--text-primary); border-bottom: 1px solid var(--border-card); padding-bottom: 0.5rem;">' + Utils.formatInline(b.replace(/^##\s+/, '')) + '</h2>';
          continue;
        }

        // Blockquote
        if (b.startsWith('> ')) {
          const lines = b.split(/\r?\n/).map(l => l.replace(/^>\s*/, '')).join('<br>');
          html += '<blockquote style="border-left: 3px solid var(--gold-accent); margin: 1.25rem 0; padding: 0.8rem 1.1rem; background: var(--bg-input); border-radius: var(--radius-sm); font-style: italic; color: var(--text-secondary);">' + Utils.formatInline(lines) + '</blockquote>';
          continue;
        }

        // Unordered List
        if (/^[-*]\s+/m.test(b)) {
          const items = b.split(/\r?\n/).filter(l => /^[-*]\s+/.test(l.trim()));
          if (items.length > 0) {
            html += '<ul style="margin: 0.85rem 0 1.25rem 1.4rem; line-height: 1.65; color: var(--text-secondary);">';
            items.forEach(it => {
              html += '<li style="margin-bottom: 0.35rem;">' + Utils.formatInline(it.replace(/^[-*]\s+/, '')) + '</li>';
            });
            html += '</ul>';
            continue;
          }
        }

        // Numbered List
        if (/^\d+\.\s+/m.test(b)) {
          const items = b.split(/\r?\n/).filter(l => /^\d+\.\s+/.test(l.trim()));
          if (items.length > 0) {
            html += '<ol style="margin: 0.85rem 0 1.25rem 1.4rem; line-height: 1.65; color: var(--text-secondary);">';
            items.forEach(it => {
              html += '<li style="margin-bottom: 0.35rem;">' + Utils.formatInline(it.replace(/^\d+\.\s+/, '')) + '</li>';
            });
            html += '</ol>';
            continue;
          }
        }

        // Fenced Code Block
        if (b.startsWith('```')) {
          const lines = b.split(/\r?\n/);
          const codeText = lines.slice(1, lines[lines.length - 1].startsWith('```') ? -1 : undefined).join('\n');
          html += '<pre style="background: var(--bg-surface); border: 1px solid var(--border-subtle); border-radius: var(--radius-md); padding: 1rem 1.25rem; overflow-x: auto; margin: 1.5rem 0; font-family: var(--font-mono); font-size: 0.86rem; line-height: 1.5; color: var(--gold-accent);"><code>' + Utils.escapeHtml(codeText) + '</code></pre>';
          continue;
        }

        // Table
        if (b.includes('|') && b.split(/\r?\n/).length >= 2) {
          const rows = b.split(/\r?\n/).map(r => r.trim()).filter(r => r.startsWith('|') && r.endsWith('|'));
          if (rows.length >= 2) {
            html += '<div class="reader-table-wrap"><table class="reader-table">';
            rows.forEach((r, rIdx) => {
              if (r.includes('---')) return;
              const cells = r.split('|').slice(1, -1).map(c => c.trim());
              const tag = rIdx === 0 ? 'th' : 'td';
              html += '<tr>' + cells.map(c => '<' + tag + '>' + Utils.formatInline(c) + '</' + tag + '>').join('') + '</tr>';
            });
            html += '</table></div>';
            continue;
          }
        }

        // Regular Paragraph
        const pLines = b.split(/\r?\n/).join('<br>');
        html += '<p style="margin-bottom: 1.1rem; line-height: 1.7; color: var(--text-secondary); font-size: 1rem;">' + Utils.formatInline(pLines) + '</p>';
      }

      return html;
    },

    formatInline(str) {
      const codeRegex = new RegExp(String.fromCharCode(96) + '([^' + String.fromCharCode(96) + ']+)' + String.fromCharCode(96), 'g');
      return str
        .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" class="reader-link" data-href="$2">$1</a>')
        .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
        .replace(/\*([^*]+)\*/g, '<em>$1</em>')
        .replace(codeRegex, '<code style="background: var(--bg-input); padding: 0.15rem 0.4rem; border-radius: 4px; font-size: 0.85em;">$1</code>');
    },

    formatTranscript(text, filterQuery = '') {
      if (!text) return '<p style="color: var(--text-tertiary);">Текст транскрибации пуст</p>';
      const lines = text.split(/\r?\n/);
      let html = '';
      let currentSpeaker = '';
      let currentEntryLines = [];
      let isGM = false;

      function flush() {
        if (currentEntryLines.length > 0) {
          const cls = isGM ? 'speaker-gm' : 'speaker-player';
          html += '<div class="transcript-entry ' + cls + '">';
          if (currentSpeaker) {
            html += '<div class="entry-speaker">🗣️ ' + Utils.escapeHtml(currentSpeaker) + '</div>';
          }
          currentEntryLines.forEach(l => {
            let lineHtml = Utils.escapeHtml(l);
            lineHtml = lineHtml.replace(/\[(\d{2}:\d{2}:\d{2})\]/g, '<span class="timestamp-pill">$1</span>');

            if (filterQuery) {
              const re = new RegExp('(' + Utils.escapeRegex(filterQuery) + ')', 'gi');
              lineHtml = lineHtml.replace(re, '<span class="hl-match">$1</span>');
            }

            html += '<div class="entry-text-line">' + lineHtml + '</div>';
          });
          html += '</div>';
          currentEntryLines = [];
        }
      }

      for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;

        const speakerMatch = line.match(/^([А-ЯЁа-яёA-Za-z0-9_\s\(\)\.-]+):\s*(.*)$/);
        if (speakerMatch && !line.startsWith('[') && speakerMatch[1].length < 35) {
          flush();
          currentSpeaker = speakerMatch[1].trim();
          isGM = /мастер|гм|ведущий|gm/i.test(currentSpeaker);
          if (speakerMatch[2]) {
            currentEntryLines.push(speakerMatch[2]);
          }
        } else {
          currentEntryLines.push(line);
        }
      }
      flush();
      return html;
    },

    getBranchClass(cat) {
      if (!cat) return 'tag-solo';
      if (cat.includes('Молли')) return 'tag-molly';
      if (cat.includes('Хизер')) return 'tag-heather';
      if (cat.includes('Эйден')) return 'tag-aiden';
      if (cat.includes('Грейвз') || cat.includes('Малкольм')) return 'tag-graves';
      return 'tag-solo';
    },

    renderQuoteParticipants(item) {
      const list = item.participants || [];
      if (list.length === 0) return '';
      const chips = list.map(p => `<span class="quote-chip ${p.badgeClass || 'tag-npc'}"><span class="quote-chip-dot"></span>${Utils.escapeHtml(p.name)}</span>`).join('');
      return `<div class="quote-participants">${chips}</div>`;
    },

    renderQuoteDialogue(item) {
      const blocks = item.blocks || [];

      if (blocks.length === 0) {
        return item.text ? `<div class="quote-narration">${Utils.escapeHtml(item.text)}</div>` : '';
      }

      const html = blocks.map(b => {
        if (b.type === 'narration') {
          return `<div class="quote-narration">${Utils.escapeHtml(b.text)}</div>`;
        }

        const who = (b.speaker || '').toLowerCase();
        const list = item.participants || [];
        const meta = who
          ? (list.find(p => p.name.toLowerCase() === who)
            || list.find(p => {
              const n = p.name.toLowerCase();
              return n.includes(who) || who.includes(n);
            }))
          : null;
        const cls = b.speaker ? ((meta && meta.badgeClass) || 'tag-npc') : '';

        let head = '';
        if (b.speaker || b.action) {
          const name = b.speaker ? `<span class="quote-line-speaker">${Utils.escapeHtml(b.speaker)}</span>` : '';
          const act = b.action ? `<span class="quote-line-action">(${Utils.escapeHtml(b.action)})</span>` : '';
          head = `<div>${name}${name && act ? ' ' : ''}${act}</div>`;
        }

        const body = b.text ? `<div class="quote-line-text">${Utils.escapeHtml(b.text)}</div>` : '';
        return `<div class="quote-line ${cls}">${head}${body}</div>`;
      }).join('');

      return `<div class="quote-dialogue">${html}</div>`;
    },

    quoteShareText(item, sessionTitle) {
      const lines = [];
      const parts = (item.participants || []).map(p => p.name).join(', ');
      const head = `«${sessionTitle || 'Кампания'}»` + (parts ? ` — ${parts}` : '');
      lines.push(head);
      if (item.title) lines.push(`*${item.title}*`);
      lines.push('');

      if (item.blocks && item.blocks.length > 0) {
        item.blocks.forEach(b => {
          if (b.type === 'narration') {
            lines.push(`_${b.text}_`);
          } else {
            const prefix = b.speaker ? `${b.speaker}${b.action ? ' (' + b.action + ')' : ''}: ` : '';
            lines.push(`${prefix}${b.text}`);
          }
        });
      } else if (item.text) {
        lines.push(item.text);
      }

      if (item.context) {
        lines.push('');
        lines.push(`(Контекст: ${item.context})`);
      }
      return lines.join('\n');
    }
  };

  // Аватар персонажа: картинка (если есть у персонажа), иначе первая буква имени
  const characterAvatarHtml = (char) => {
    const name = String((char && char.name) || '').trim();
    const initial = Utils.escapeHtml((name.charAt(0) || '?').toUpperCase());
    const avatar = String((char && char.avatar) || '').trim();
    if (!avatar) return `<span class="avatar-fallback">${initial}</span>`;
    const src = Utils.escapeHtml('./assets/cluebook/' + resolveCluebookImage(avatar));
    return `<img class="avatar-img" src="${src}" alt="" loading="lazy" onerror="this.classList.add('is-broken')"><span class="avatar-fallback">${initial}</span>`;
  };

  const applyCharacterAvatar = (el, char) => {
    if (!el) return;
    const hasAvatar = !!(char && String(char.avatar || '').trim());
    el.classList.toggle('has-avatar', hasAvatar);
    el.innerHTML = characterAvatarHtml(char);
  };

  // Encapsulated Navigation Manager
  const Navigation = {
    switchTab(tabKey, push = true) {
      AppState.activeTab = tabKey;
      document.body.classList.toggle('cb-board-fullscreen', tabKey === 'board');
      document.documentElement.classList.toggle('cb-board-fullscreen', tabKey === 'board');

      DOM.navLinks.forEach(link => {
        const isTarget = link.getAttribute('data-tab') === tabKey;
        link.classList.toggle('active', isTarget);
      });
      if (DOM.notebookBtn) {
        const isNotebook = tabKey === 'notebook';
        DOM.notebookBtn.classList.toggle('active', isNotebook);
        DOM.notebookBtn.setAttribute('aria-current', isNotebook ? 'page' : 'false');
      }

      DOM.viewPanels.forEach(panel => {
        panel.classList.remove('active');
      });

      if (tabKey === 'reader') {
        if (DOM.viewReader) DOM.viewReader.classList.add('active');
      } else {
        const activePanel = document.getElementById('view-' + tabKey);
        if (activePanel) activePanel.classList.add('active');

        // Re-render corresponding grid with individual error boundary
        try {
          if (tabKey === 'games') Grids.renderGames();
          else if (tabKey === 'transcripts') Grids.renderTranscripts();
          else if (tabKey === 'quotes') Grids.renderQuotes();
          else if (HANDOUT_TABS[tabKey]) Grids.renderHandouts(tabKey);
          else if (tabKey === 'board') BoardView.render();
          else if (tabKey === 'gallery') GalleryView.render();
          else if (tabKey === 'player-notes') Grids.renderFeedbacks();
          else if (tabKey === 'npc-os') Grids.renderNpcOs();
          else if (tabKey === 'all-notes') Grids.renderAllNotes();
          else if (tabKey === 'notebook') Grids.renderNotebook();
          else if (tabKey === 'characters') Grids.renderCharacters();
        } catch (err) {
          console.error(`Error rendering tab ${tabKey}:`, err);
        }

        if (push) {
          history.pushState({ view: 'tab', tab: tabKey }, '', '#' + tabKey);
        }
      }

      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // =========================================================================
  // ENTRY CARDS — карточки записей ClueBook (заметки, локации, задания,
  // хронология, NPC) с портретами, бейджами, связями и обратными ссылками.
  // =========================================================================
  const EntryCards = {
    COLOR_PRESETS: ['yellow', 'red', 'green', 'blue', 'purple', 'orange', 'teal', 'pink', 'brown'],
    HANDOUT_ENTRY_TABS: ['notes', 'locations', 'quests', 'timeline'],
    // Якорь календаря ClueBook / Simple Calendar: 338256000 = 1.11.735 00:00
    WORLD_ANCHOR_TS: 338256000,
    WORLD_ANCHOR_YEAR: 735,
    WORLD_ANCHOR_MONTH: 11,
    WORLD_ANCHOR_DAY: 1,
    MONTH_DAYS: 30,
    YEAR_DAYS: 365,

    ICON_BODY: {
      heart: '<path fill="currentColor" d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>',
      skull: '<path fill="currentColor" fill-rule="evenodd" d="M12 2a8 8 0 0 0-8 8c0 2.5 1.2 4.8 3 6.3V19a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2v-2.7c1.8-1.5 3-3.8 3-6.3a8 8 0 0 0-8-8zM9 13.5a2 2 0 1 1 0-4 2 2 0 0 1 0 4zm6 0a2 2 0 1 1 0-4 2 2 0 0 1 0 4zm-3-4l1.2 3h-2.4L10 9.5zM9.5 17h5v1.5h-5V17z"/>',
      question: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M9.6 9.2a2.5 2.5 0 1 1 3.6 2.2c-.8.5-1.2 1-1.2 1.9"/><circle cx="12" cy="16.8" r="1.1" fill="currentColor"/>',
      pin: '<path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="M12 21s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="9" r="2.5" fill="none" stroke="currentColor" stroke-width="2"/>',
      smile: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M8 14.2a4.5 4.5 0 0 0 8 0"/><circle cx="9" cy="9.6" r="1.1" fill="currentColor"/><circle cx="15" cy="9.6" r="1.1" fill="currentColor"/>',
      map: '<path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2V6z"/><path fill="none" stroke="currentColor" stroke-width="2" d="M9 4v14M15 6v14"/>',
      crown: '<path fill="currentColor" d="M3 18h18v2H3v-2zm0-2l1.5-9 4.8 4L12 5l2.7 6 4.8-4L21 16H3z"/>',
      hourglass: '<path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" d="M6 3h12M6 21h12M7 3c0 5 5 6 5 9s-5 4-5 9M17 3c0 5-5 6-5 9s5 4 5 9"/>',
      check: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M8 12.5l2.7 2.7 5.5-5.7"/>',
      x: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M9 9l6 6M15 9l-6 6"/>',
      alert: '<path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M12 3l9.5 17h-19L12 3z"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M12 9.5V14"/><circle cx="12" cy="17.3" r="1.1" fill="currentColor"/>',
      calendar: '<rect x="3" y="5" width="18" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M3 10h18M8 3v4M16 3v4"/>',
      history: '<path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M3 4v4h4M12 7.5V12l3 2"/>',
      link: '<path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1.3 1.3"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1.3-1.3"/>',
      reply: '<path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M9 7L4 12l5 5"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M4 12h10a6 6 0 0 1 6 6v1"/>',
      doc: '<path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="M6 3h8l4 4v14H6V3z"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M14 3v4h4M9 12h6M9 16h6"/>',
      lock: '<rect x="5" y="11" width="14" height="10" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M8 11V8a4 4 0 0 1 8 0v3"/>'
    },

    icon(name, size = 14) {
      const body = this.ICON_BODY[name] || '';
      return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" aria-hidden="true" focusable="false">${body}</svg>`;
    },

    esc(value) {
      return Utils.escapeHtml(String(value ?? ''));
    },

    clean(value) {
      return BoardView.cleanRich(value);
    },

    getEntries() {
      return ((DataStore.cluebook && DataStore.cluebook.entries) || []);
    },

    getEntryById(id) {
      if (!id) return null;
      return this.getEntries().find(e => e && e.id === id) || null;
    },

    getLinks() {
      return ((DataStore.cluebook && DataStore.cluebook.links) || []);
    },

    getTags() {
      return ((DataStore.cluebook && DataStore.cluebook.tags) || []);
    },

    getIntegration(key) {
      let saved = {};
      try { saved = JSON.parse(localStorage.getItem(INTEGRATIONS_STORAGE_KEY) || '{}') || {}; } catch (e) { saved = {}; }
      const def = INTEGRATIONS_DEFS.find(d => d.key === key);
      const fallback = def ? def.default : true;
      if (Object.prototype.hasOwnProperty.call(saved, key) && saved[key] !== undefined) return !!saved[key];
      return !!fallback;
    },

    normalizeColor(color) {
      const c = String(color ?? '').trim().toLowerCase();
      return this.COLOR_PRESETS.includes(c) ? c : 'yellow';
    },

    safeColor(color) {
      const c = String(color ?? '').trim();
      if (/^#[0-9a-f]{3,8}$/i.test(c)) return c;
      if (/^rgba?\(\s*[\d.,%\s]+\)$/i.test(c)) return c;
      return '#8a6d3b';
    },

    toFiniteNumber(value) {
      if (value === null || value === undefined || value === '') return null;
      const n = Number(value);
      return Number.isFinite(n) ? n : null;
    },

    getLifeState(entry) {
      const ls = entry && entry.lifeStatus;
      const dead = ls === 'dead' || (ls !== 'alive' && ls !== 'unknown' && entry.isDead === true);
      if (dead) return 'dead';
      const unknown = !dead && (ls === 'unknown' || (ls && ls !== 'alive' && ls !== 'unknown'));
      return unknown ? 'unknown' : 'alive';
    },

    isOverdue(entry) {
      if (!entry) return false;
      if (entry.isOverdue === true || entry.overdue === true || entry.status === 'overdue') return true;
      if (entry.status !== 'active') return false;
      const ts = this.toFiniteNumber(entry.deadlineTimestamp);
      if (ts === null) return false;
      const cb = DataStore.cluebook || {};
      const rawNow = cb.currentTime ?? cb.worldTime ?? cb.now;
      const now = this.toFiniteNumber(rawNow);
      if (now === null) return false;
      return ts < now;
    },

    getQuestState(entry) {
      if (this.isOverdue(entry)) return { state: 'overdue', label: 'ПРОСРОЧЕНО', icon: 'alert' };
      if (entry.status === 'completed') return { state: 'completed', label: 'ВЫПОЛНЕНО', icon: 'check' };
      if (entry.status === 'failed') return { state: 'failed', label: 'ПРОВАЛЕНО', icon: 'x' };
      return { state: 'active', label: 'АКТИВНО', icon: 'hourglass' };
    },

    // Простой конвертер мирового времени: 12 месяцев по 30 дней, 365 дней в году.
    formatWorldTimestampParts(ts) {
      const num = this.toFiniteNumber(ts);
      if (num === null) return null;
      const delta = Math.floor(num - this.WORLD_ANCHOR_TS);
      const daySeconds = 86400;
      const days = Math.floor(delta / daySeconds);
      let remainder = delta - days * daySeconds;
      const hours = Math.floor(remainder / 3600);
      remainder -= hours * 3600;
      const minutes = Math.floor(remainder / 60);

      const epochDay = this.WORLD_ANCHOR_YEAR * this.YEAR_DAYS +
        (this.WORLD_ANCHOR_MONTH - 1) * this.MONTH_DAYS +
        (this.WORLD_ANCHOR_DAY - 1);
      const absDay = epochDay + days;
      const year = Math.floor(absDay / this.YEAR_DAYS);
      const dayOfYear = absDay - year * this.YEAR_DAYS;
      let month = Math.floor(dayOfYear / this.MONTH_DAYS) + 1;
      let day = dayOfYear - (month - 1) * this.MONTH_DAYS + 1;
      if (month > 12) { month = 12; day = 30; }

      const pad2 = (n) => String(n).padStart(2, '0');
      return {
        date: `${day}.${month}.${year}`,
        time: `${pad2(hours)}:${pad2(minutes)}`
      };
    },

    formatWorldTimestamp(ts) {
      const parts = this.formatWorldTimestampParts(ts);
      return parts ? `${parts.date} ${parts.time}` : '';
    },

    splitDateTime(value) {
      const str = String(value ?? '').trim();
      if (!str) return null;
      const parts = str.split(/\s+/);
      if (parts.length === 1) return [parts[0]];
      return [parts[0], parts.slice(1).join(' ')];
    },

    combineFormatted(dateVal, timeVal, fullVal) {
      const d = String(dateVal ?? '').trim();
      const t = String(timeVal ?? '').trim();
      const f = String(fullVal ?? '').trim();
      if (d || t) {
        const arr = [];
        if (d) arr.push(d);
        if (t) arr.push(t);
        return arr;
      }
      return this.splitDateTime(f);
    },

    getQuestDeadline(entry) {
      const deadlineText = String(entry.deadline ?? '').trim();
      if (deadlineText) {
        const values = this.splitDateTime(deadlineText);
        if (values && values.length) return { label: 'НАЗНАЧЕНО', values };
      }
      const formatted = this.combineFormatted(
        entry.formattedDeadlineDate,
        entry.formattedDeadlineTime,
        entry.formattedDeadline || entry.deadlinePrecise
      );
      if (formatted && formatted.length) return { label: 'НАЗНАЧЕНО', values: formatted };
      const ts = this.toFiniteNumber(entry.deadlineTimestamp);
      if (ts !== null) {
        const parts = this.formatWorldTimestampParts(ts);
        if (parts) return { label: 'НАЗНАЧЕНО', values: [parts.date, parts.time] };
      }
      return null;
    },

    getTimelineBlocks(entry) {
      const textTime = String(entry.time ?? '').trim();
      if (textTime) return [{ label: 'ВРЕМЯ', values: [textTime] }];

      let start = this.combineFormatted(entry.formattedStartDate, entry.formattedStartTime, entry.formattedStart);
      let end = this.combineFormatted(entry.formattedEndDate, entry.formattedEndTime, entry.formattedEnd);
      if (!start && !end) {
        const st = this.toFiniteNumber(entry.startTimestamp);
        if (st !== null) {
          const parts = this.formatWorldTimestampParts(st);
          if (parts) start = [parts.date, parts.time];
        }
        const et = this.toFiniteNumber(entry.endTimestamp);
        if (et !== null) {
          const parts = this.formatWorldTimestampParts(et);
          if (parts) end = [parts.date, parts.time];
        }
      }
      if (start && end) return [{ label: 'НАЧАЛО', values: start }, { label: 'КОНЕЦ', values: end }];
      if (start) return [{ label: 'ВРЕМЯ', values: start }];
      if (end) return [{ label: 'ВРЕМЯ', values: end }];
      return [];
    },

    buildTimeBadge(blocks, iconName, mode, overdue) {
      if (!blocks || !blocks.length) return '';
      const classes = ['cb-ec-time-badge'];
      if (mode === 'at') classes.push('cb-ec-time-at');
      else if (mode === 'by') classes.push('cb-ec-time-by');
      if (overdue) classes.push('is-overdue');
      const blocksHtml = blocks.map(block => `
        <div class="cb-ec-qtb-block">
          <div class="cb-ec-qtb-label">${this.esc(block.label)}</div>
          ${(block.values || []).map(v => `<div class="cb-ec-qtb-value">${this.esc(v)}</div>`).join('')}
        </div>`).join('');
      return `<div class="${classes.join(' ')}">
        <div class="cb-ec-qtb-icon">${this.icon(iconName, 16)}</div>
        <div class="cb-ec-qtb-content">${blocksHtml}</div>
      </div>`;
    },

    buildPortrait(entry, tab) {
      if (tab !== 'npc' && tab !== 'locations') return '';
      if (!entry.img) return '';
      if (!this.getIntegration('showCardPortraits')) return '';
      const cover = entry.cropMode === 'cover';
      const posRaw = String(entry.cropPosition || 'center').trim().toLowerCase();
      const pos = ['top', 'center', 'bottom'].includes(posRaw) ? posRaw : 'center';
      let style = '';
      if (cover) {
        const zoomRaw = this.toFiniteNumber(entry.cropZoom);
        const zoom = Math.min(300, Math.max(10, zoomRaw !== null && zoomRaw > 0 ? zoomRaw : 100));
        const offX = this.toFiniteNumber(entry.cropOffsetX);
        const offY = this.toFiniteNumber(entry.cropOffsetY);
        const x = offX !== null ? Math.min(100, Math.max(0, offX)) : 50;
        let y;
        if (offY !== null) y = Math.min(100, Math.max(0, offY));
        else if (pos === 'top') y = 15;
        else if (pos === 'bottom') y = 85;
        else y = tab === 'npc' ? 15 : 50;
        style = `--cb-crop-x: ${x}%; --cb-crop-y: ${y}%; --cb-crop-scale: ${(zoom / 100).toFixed(2)};`;
      }
      const url = './assets/cluebook/' + resolveCluebookImage(entry.img);
      const alt = this.esc(this.clean(entry.name || ''));
      return `<div class="cb-ec-portrait ${cover ? 'fit-cover' : 'fit-contain'} pos-${pos}" style="${style}">
        <img src="${this.esc(url)}" alt="${alt}" loading="lazy" decoding="async">
      </div>`;
    },

    buildTitle(entry, tab) {
      if (tab === 'npc') {
        const life = this.getLifeState(entry);
        const meta = {
          alive: { label: 'Жив', icon: 'heart' },
          dead: { label: 'Погиб', icon: 'skull' },
          unknown: { label: 'Неизвестно', icon: 'question' }
        }[life];
        const name = this.clean(entry.name) || 'NPC';
        return `<h3 class="cb-ec-title cb-ec-title-center">
          <span class="cb-ec-title-icon cb-ec-life-${life}" role="img" aria-label="${meta.label}" title="${meta.label}">${this.icon(meta.icon, 16)}</span>
          <span>${this.esc(name)}</span>
        </h3>`;
      }
      if (tab === 'locations') {
        const name = this.clean(entry.name) || 'Локация без названия';
        return `<h3 class="cb-ec-title cb-ec-title-center"><span>${this.esc(name)}</span></h3>`;
      }
      if (tab === 'notes') {
        const name = this.clean(entry.name);
        if (!name) return '';
        const lock = entry.pinned ? `<span class="cb-ec-title-icon" aria-hidden="true">${this.icon('lock', 15)}</span>` : '';
        return `<h3 class="cb-ec-title">${lock}<span>${this.esc(name)}</span></h3>`;
      }
      return '';
    },

    buildBadges(entry, tab) {
      const items = [];
      if (tab === 'npc') {
        const location = this.clean(entry.location);
        if (location) items.push({ icon: 'pin', text: location });
        const attitude = this.clean(entry.attitude);
        if (attitude) items.push({ icon: 'smile', text: attitude });
      } else if (tab === 'locations') {
        const subtitle = this.clean(entry.subtitle);
        if (subtitle) items.push({ icon: 'map', text: subtitle });
        const owner = this.clean(entry.owner);
        if (owner) items.push({ icon: 'crown', text: owner });
      }
      if (!items.length) return '';
      return `<div class="cb-ec-badges">${items.map(it => `<span class="cb-ec-badge">${this.icon(it.icon, 13)} ${this.esc(it.text)}</span>`).join('')}</div>`;
    },

    buildText(entry, tab) {
      let raw = '';
      let emptyText = '';
      if (tab === 'notes') { raw = entry.text || entry.note; emptyText = 'Пустая заметка'; }
      else if (tab === 'npc') { raw = entry.note; emptyText = 'Сведений пока нет'; }
      else if (tab === 'locations') { raw = entry.note; emptyText = 'Описание отсутствует'; }
      else if (tab === 'quests') { raw = entry.text; emptyText = 'Без названия'; }
      else if (tab === 'timeline') { raw = entry.event; emptyText = 'Без названия'; }
      const text = this.clean(raw);
      const body = text ? this.esc(text).replace(/\r?\n/g, '<br>') : `<em>${emptyText}</em>`;
      return `<div class="cb-ec-text">${body}</div>`;
    },

    buildTags(entry) {
      if (!this.getIntegration('showTags') || !this.getIntegration('showTagsOnCards')) return '';
      const rawTags = Array.isArray(entry.tags) ? entry.tags : [];
      if (!rawTags.length) return '';
      const catalog = this.getTags();
      if (!catalog.length) return '';
      const byId = new Map(catalog.filter(t => t && t.id !== undefined).map(t => [String(t.id), t]));
      const resolved = [];
      const seen = new Set();
      rawTags.forEach(item => {
        let tag = null;
        if (item && typeof item === 'object') tag = item;
        else tag = byId.get(String(item));
        if (!tag) return;
        const name = this.clean(tag.name);
        if (!name) return;
        const key = String(tag.id || '') + '|' + name;
        if (seen.has(key)) return;
        seen.add(key);
        resolved.push({ name, color: this.safeColor(tag.color) });
      });
      if (!resolved.length) return '';
      return `<div class="cb-ec-tags">${resolved.map(t => `<span class="cb-ec-tag" style="background:${t.color};border-color:${t.color};color:#fff">#${this.esc(t.name)}</span>`).join('')}</div>`;
    },

    getEntryTitle(entry, fallback = 'Без названия') {
      if (!entry) return fallback;
      const candidates = [entry.name, entry.event, entry.caption, entry.text, entry.note];
      for (const candidate of candidates) {
        const cleaned = this.clean(candidate);
        if (!cleaned) continue;
        const firstLine = cleaned.split(/\r?\n/).map(s => s.trim()).find(Boolean) || '';
        if (!firstLine) continue;
        return firstLine.length > 48 ? firstLine.slice(0, 48).trimEnd() + '…' : firstLine;
      }
      return fallback;
    },

    buildLinks(entry) {
      if (!this.getIntegration('cardsShowExplicitLinks')) return '';
      const links = this.getLinks();
      const ids = [];
      const seen = new Set();
      links.forEach(link => {
        if (!link) return;
        let other = null;
        if (link.source === entry.id) other = link.target;
        else if (link.target === entry.id) other = link.source;
        if (!other || other === entry.id || seen.has(other)) return;
        seen.add(other);
        ids.push(other);
      });
      const targets = ids.map(id => this.getEntryById(id)).filter(Boolean);
      if (!targets.length) return '';
      const chips = targets.map(t => `<button type="button" class="cb-ec-chip" data-goto-entry="${this.esc(t.id)}">${this.esc(this.getEntryTitle(t))}</button>`).join('');
      return `<div class="cb-ec-links">
        <span class="cb-ec-links-icon" aria-hidden="true">${this.icon('link', 14)}</span>
        ${chips}
      </div>`;
    },

    buildBacklinks(entry) {
      if (!this.getIntegration('showBacklinks')) return '';
      const needle = `[[qnmention:${entry.id}:`;
      const sources = [];
      const seen = new Set();
      this.getEntries().forEach(other => {
        if (!other || other.id === entry.id) return;
        const key = String(other.id);
        if (seen.has(key)) return;
        const haystack = [other.text, other.note, other.event, other.caption, other.location, other.subtitle, other.owner]
          .map(v => (v === null || v === undefined) ? '' : String(v))
          .join('\n');
        if (!haystack.includes(needle)) return;
        seen.add(key);
        sources.push(other);
      });
      if (!sources.length) return '';
      const chips = sources.map(src => `<button type="button" class="cb-ec-chip cb-ec-backlink-chip" data-goto-entry="${this.esc(src.id)}">${this.icon('doc', 11)} ${this.esc(this.getEntryTitle(src))}</button>`).join('');
      return `<details class="cb-ec-backlinks">
        <summary class="cb-ec-backlinks-summary">${this.icon('reply', 13)}<span>Упоминается в (${sources.length})</span></summary>
        <div class="cb-ec-backlinks-chips">${chips}</div>
      </details>`;
    },

    resolveTab(entry, opts = {}) {
      const wanted = opts.tab || (entry && entry.tab);
      if (wanted === 'npc') return 'npc';
      if (this.HANDOUT_ENTRY_TABS.includes(wanted)) return wanted;
      return 'notes';
    },

    // Внутренняя разметка карточки: пин + контент (общая для списков и доски связей).
    buildInner(entry, tab) {
      if (!entry) return '';
      let inner = '<span class="cb-ec-pin" aria-hidden="true"></span><div class="cb-ec-content">';
      if (tab === 'npc' || tab === 'locations') inner += this.buildPortrait(entry, tab);
      inner += this.buildTitle(entry, tab);
      if (tab === 'quests') {
        const st = this.getQuestState(entry);
        inner += `<div class="cb-ec-status cb-ec-status-${st.state}">${this.icon(st.icon, 14)}<span>${st.label}</span></div>`;
        const deadline = this.getQuestDeadline(entry);
        if (deadline) {
          const mode = entry.timeMode === 'at' ? 'at' : 'by';
          const overdue = this.isOverdue(entry);
          inner += this.buildTimeBadge([deadline], mode === 'at' ? 'calendar' : 'hourglass', mode, overdue);
        }
      }
      if (tab === 'timeline') {
        const blocks = this.getTimelineBlocks(entry);
        if (blocks.length) inner += this.buildTimeBadge(blocks, 'history', null, false);
      }
      inner += this.buildBadges(entry, tab);
      inner += this.buildText(entry, tab);
      inner += this.buildTags(entry);
      inner += this.buildLinks(entry);
      inner += this.buildBacklinks(entry);
      inner += '</div>';
      return inner;
    },

    // HTML-строка карточки для доски связей (позиционирование задаёт BoardView).
    buildBoardCardHtml(entry, pos = '') {
      if (!entry) return '';
      const tab = this.resolveTab(entry);
      const color = this.normalizeColor(entry.color);
      const life = tab === 'npc' ? this.getLifeState(entry) : null;
      const classes = ['cb-board-card', 'cb-btype-' + tab, 'cb-entry-card', 'cb-ec-' + tab, 'cb-ec-board'];
      if (tab === 'npc' && life === 'dead') classes.push('is-dead');
      if (entry.pinned) classes.push('is-pinned');
      const id = this.esc(entry.id);
      const aria = this.esc('Открыть: ' + this.getEntryTitle(entry, tab === 'npc' ? 'NPC' : 'запись'));
      return `<div class="${classes.join(' ')}" data-color="${color}" data-id="${id}" data-entry-id="${id}" data-tab="${tab}" role="button" aria-label="${aria}" style="${pos}">${this.buildInner(entry, tab)}</div>`;
    },

    build(entry, opts = {}) {
      if (!entry) return document.createElement('article');
      const tab = this.resolveTab(entry, opts);
      const color = this.normalizeColor(entry.color);
      const life = tab === 'npc' ? this.getLifeState(entry) : null;

      const card = document.createElement('article');
      card.className = 'cb-entry-card cb-ec-' + tab +
        (tab === 'npc' && life === 'dead' ? ' is-dead' : '') +
        (entry.pinned ? ' is-pinned' : '');
      card.dataset.color = color;
      card.dataset.entryId = String(entry.id ?? '');
      card.dataset.tab = tab;
      card.tabIndex = 0;
      card.setAttribute('role', 'button');
      card.setAttribute('aria-label', 'Открыть: ' + this.getEntryTitle(entry, tab === 'npc' ? 'NPC' : 'запись'));

      card.innerHTML = this.buildInner(entry, tab);

      // Битая картинка портрета — прячем весь блок портрета
      card.querySelectorAll('.cb-ec-portrait img').forEach(img => {
        img.addEventListener('error', () => {
          const wrap = img.closest('.cb-ec-portrait');
          if (wrap) wrap.style.display = 'none';
        });
      });

      // Раскрытие обратных ссылок не должно открывать карточку
      card.querySelectorAll('details.cb-ec-backlinks').forEach(details => {
        details.addEventListener('click', (e) => e.stopPropagation());
        details.addEventListener('keydown', (e) => e.stopPropagation());
      });

      // Чипы переходов к связанным записям
      card.querySelectorAll('.cb-ec-chip[data-goto-entry]').forEach(chip => {
        chip.addEventListener('click', (e) => {
          e.stopPropagation();
          const targetId = chip.getAttribute('data-goto-entry');
          if (targetId) this.openLinked(targetId);
        });
      });

      const openSelf = () => this.openCard(entry, opts);
      card.addEventListener('click', (e) => {
        if (e.target.closest('.cb-ec-chip, details.cb-ec-backlinks, a, button')) return;
        openSelf();
      });
      card.addEventListener('keydown', (e) => {
        if (e.target !== card) return;
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
          e.preventDefault();
          openSelf();
        }
      });

      return card;
    },

    // Клик по карточке записи (в списках, на доске, в чипах) открывает
    // увеличенную карточку во всплывающем окне EntryModal — без смены
    // вкладки, читалки, URL и history.
    openCard(entry, opts = {}) {
      if (!entry) return;
      EntryModal.openEntry(entry, opts);
    },

    openLinked(id) {
      if (!id) return;
      const entry = this.getEntryById(id);
      if (!entry) return;
      const tab = entry.tab;
      if (tab === 'npc' || this.HANDOUT_ENTRY_TABS.includes(tab)) {
        EntryModal.openEntry(entry);
        return;
      }
      if (tab === 'gallery') {
        if (typeof GalleryView !== 'undefined' && GalleryView && typeof GalleryView.openById === 'function') {
          GalleryView.openById(id);
        } else {
          Navigation.switchTab('gallery');
        }
        return;
      }
      if (tab === 'pins' || tab === 'labels') {
        Navigation.switchTab('board');
        return;
      }
      if (['notes', 'locations', 'quests', 'timeline', 'docs', 'board', 'characters'].includes(tab)) {
        Navigation.switchTab(tab);
      }
    },

    // Pinterest-раскладка: раскладываем карточки по колонкам с наименьшей
    // текущей высотой, предварительно измерив каждую при ширине колонки.
    layoutMasonry(grid, items) {
      if (!grid) return;
      const list = Array.isArray(items) ? items.filter(Boolean) : [];
      grid._cbMasonryItems = list.length ? list : null;
      if (!list.length) return;

      const gap = 18;
      const width = grid.clientWidth || 0;
      let cols = width > 0
        ? Math.max(1, Math.min(5, Math.floor((width + gap) / (280 + gap))))
        : 1;
      cols = Math.max(1, Math.min(cols, list.length));
      const colWidth = width > 0 ? (width - gap * (cols - 1)) / cols : 280;

      const prevVisibility = grid.style.visibility;
      grid.style.visibility = 'hidden';
      try {
        // Скрытый измеритель шириной с колонку, чтобы высоты карточек
        // учитывали реальные переносы текста и размеры картинок.
        const measurer = document.createElement('div');
        measurer.className = 'cb-masonry-col';
        measurer.setAttribute('aria-hidden', 'true');
        measurer.style.cssText = 'position:fixed;left:-99999px;top:0;visibility:hidden;pointer-events:none;gap:0;';
        measurer.style.width = colWidth + 'px';
        grid.appendChild(measurer);

        const heights = list.map(item => {
          measurer.appendChild(item);
          const h = item.getBoundingClientRect().height || item.offsetHeight || 0;
          measurer.removeChild(item);
          return h;
        });
        measurer.remove();

        grid.innerHTML = '';
        grid.classList.add('cb-entry-masonry');

        const colEls = [];
        const colHeights = [];
        const colCounts = [];
        for (let c = 0; c < cols; c++) {
          const col = document.createElement('div');
          col.className = 'cb-masonry-col';
          colEls.push(col);
          colHeights.push(0);
          colCounts.push(0);
        }

        list.forEach((item, i) => {
          let best = 0;
          for (let c = 1; c < cols; c++) {
            if (colHeights[c] < colHeights[best]) best = c;
          }
          colHeights[best] += heights[i] + (colCounts[best] > 0 ? gap : 0);
          colCounts[best] += 1;
          colEls[best].appendChild(item);
        });

        const frag = document.createDocumentFragment();
        colEls.forEach(col => frag.appendChild(col));
        grid.appendChild(frag);
      } finally {
        grid.style.visibility = prevVisibility || '';
      }

      // Если портреты догрузятся позже — пересчитаем высоты колонок.
      list.forEach(item => {
        item.querySelectorAll('img').forEach(img => {
          if (img.complete) return;
          img.addEventListener('load', () => this.scheduleRelayout(), { once: true });
        });
      });
    },

    scheduleRelayout() {
      if (this._masonryRaf) return;
      const run = () => {
        this._masonryRaf = null;
        this.relayoutVisible();
      };
      this._masonryRaf = (window.requestAnimationFrame ? window.requestAnimationFrame(run) : setTimeout(run, 16));
    },

    relayoutVisible() {
      document.querySelectorAll('.cb-entry-masonry').forEach(grid => {
        const items = grid._cbMasonryItems;
        if (!items || !items.length) return;
        if (grid.offsetParent === null) return;
        if (grid.clientWidth <= 0) return;
        this.layoutMasonry(grid, items);
      });
    },

    initMasonry() {
      if (this._masonryBound) return;
      this._masonryBound = true;
      let timer = null;
      window.addEventListener('resize', () => {
        clearTimeout(timer);
        timer = setTimeout(() => this.relayoutVisible(), 140);
      });
      if (document.fonts && document.fonts.ready && typeof document.fonts.ready.then === 'function') {
        document.fonts.ready.then(() => this.relayoutVisible()).catch(() => {});
      }
    }
  };

  // =========================================================================
  // ENTRY MODAL — увеличенная карточка записи во всплывающем окне поверх
  // текущей страницы/доски (как лайтбокс галереи, но с пергаментной карточкой).
  // URL и history не меняются; закрытие — по фону, крестику или Escape.
  // =========================================================================
  const EntryModal = {
    _inited: false,
    _overlay: null,
    _scroll: null,
    _stage: null,
    _closeBtn: null,
    _keyHandler: null,

    init() {
      if (this._inited) return;
      this._inited = true;

      const overlay = document.createElement('div');
      overlay.className = 'cb-entry-modal';
      overlay.id = 'cbEntryModal';
      overlay.style.display = 'none';
      overlay.setAttribute('role', 'dialog');
      overlay.setAttribute('aria-modal', 'true');
      overlay.setAttribute('aria-label', 'Карточка записи');
      overlay.innerHTML = `
        <button type="button" class="cb-entry-modal-close" aria-label="Закрыть">✕</button>
        <div class="cb-entry-modal-scroll">
          <div class="cb-entry-modal-stage" id="cbEntryModalStage"></div>
        </div>`;

      document.body.appendChild(overlay);

      this._overlay = overlay;
      this._closeBtn = overlay.querySelector('.cb-entry-modal-close');
      this._scroll = overlay.querySelector('.cb-entry-modal-scroll');
      this._stage = overlay.querySelector('#cbEntryModalStage');

      this._closeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.close();
      });

      // Клик по фону (оверлей или пустое место скролл-контейнера), не по самой карточке
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay || e.target === this._scroll) this.close();
      });

      this._keyHandler = (e) => {
        if (!this.isOpen()) return;
        if (e.key === 'Escape' || e.key === 'Esc') {
          e.preventDefault();
          e.stopPropagation();
          this.close();
        }
      };
      document.addEventListener('keydown', this._keyHandler, true);
    },

    isOpen() {
      return !!(this._overlay && this._overlay.style.display !== 'none');
    },

    openEntry(entry, opts = {}) {
      if (!entry) return;
      this.init();
      if (!this._stage) return;

      this._stage.innerHTML = this.buildModalHtml(entry, opts);
      this._overlay.style.display = 'flex';
      document.body.style.overflow = 'hidden';
      if (this._scroll) this._scroll.scrollTop = 0;

      // Битая картинка портрета — прячем весь блок портрета
      this._stage.querySelectorAll('.cb-ec-portrait img').forEach(img => {
        const hide = () => {
          const wrap = img.closest('.cb-ec-portrait');
          if (wrap) wrap.style.display = 'none';
        };
        img.addEventListener('error', hide, { once: true });
        if (img.complete && img.naturalWidth === 0) hide();
      });

      // Чипы связей и обратных ссылок открывают запись в этом же окне
      this._stage.querySelectorAll('.cb-ec-chip[data-goto-entry]').forEach(chip => {
        chip.addEventListener('click', (e) => {
          e.stopPropagation();
          e.preventDefault();
          const targetId = chip.getAttribute('data-goto-entry');
          if (targetId) this.openById(targetId);
        });
      });

      const focusTarget = this._closeBtn || this._overlay;
      if (focusTarget && typeof focusTarget.focus === 'function') {
        try { focusTarget.focus({ preventScroll: true }); } catch (err) {
          try { focusTarget.focus(); } catch (err2) {}
        }
      }
    },

    openById(id) {
      if (!id) return;
      const entry = EntryCards.getEntryById(id);
      if (!entry) return;
      this.openEntry(entry);
    },

    close() {
      if (!this._overlay) return;
      this._overlay.style.display = 'none';
      document.body.style.overflow = '';
      if (this._stage) this._stage.innerHTML = '';
      if (this._closeBtn && typeof this._closeBtn.blur === 'function') this._closeBtn.blur();
    },

    buildStateBadge(iconName, text, extraClass = '') {
      const cls = 'cb-ec-modal-state' + (extraClass ? ' ' + extraClass : '');
      return `<span class="${cls}">${EntryCards.icon(iconName, 14)}<span>${EntryCards.esc(text)}</span></span>`;
    },

    // Явные состояния записи: жизнь/локация/отношение у NPC, подзаголовок/владелец
    // у локаций, лента статуса у заданий, блоки времени у заданий и хронологии.
    buildStatesHtml(entry, tab) {
      const EC = EntryCards;
      const items = [];
      if (tab === 'npc') {
        const life = EC.getLifeState(entry);
        const meta = {
          alive: { label: 'Жив', icon: 'heart', cls: 'is-alive' },
          dead: { label: 'Погиб', icon: 'skull', cls: 'is-dead' },
          unknown: { label: 'Неизвестно', icon: 'question', cls: 'is-unknown' }
        }[life] || { label: 'Неизвестно', icon: 'question', cls: 'is-unknown' };
        items.push(this.buildStateBadge(meta.icon, meta.label, meta.cls));

        const location = EC.clean(entry.location);
        if (location) items.push(this.buildStateBadge('pin', 'Локация: ' + location));
        else items.push(this.buildStateBadge('pin', 'Локация не указана', 'is-muted'));

        const attitude = EC.clean(entry.attitude);
        if (attitude) items.push(this.buildStateBadge('smile', 'Отношение: ' + attitude));
      } else if (tab === 'locations') {
        const subtitle = EC.clean(entry.subtitle);
        if (subtitle) items.push(this.buildStateBadge('map', 'Подзаголовок: ' + subtitle));

        const owner = EC.clean(entry.owner);
        if (owner) items.push(this.buildStateBadge('crown', 'Владелец: ' + owner));
        else items.push(this.buildStateBadge('crown', 'Владелец не указан', 'is-muted'));
      } else if (tab === 'quests') {
        const st = EC.getQuestState(entry);
        items.push(`<span class="cb-ec-status cb-ec-status-${st.state}">${EC.icon(st.icon, 14)}<span>${EC.esc(st.label)}</span></span>`);
      }

      let html = items.length ? `<div class="cb-ec-modal-states">${items.join('')}</div>` : '';

      if (tab === 'quests') {
        const deadline = EC.getQuestDeadline(entry);
        if (deadline) {
          const mode = entry.timeMode === 'at' ? 'at' : 'by';
          const overdue = EC.isOverdue(entry);
          html += EC.buildTimeBadge([deadline], mode === 'at' ? 'calendar' : 'hourglass', mode, overdue);
        }
      } else if (tab === 'timeline') {
        const blocks = EC.getTimelineBlocks(entry);
        if (blocks.length) html += EC.buildTimeBadge(blocks, 'history', null, false);
      }
      return html;
    },

    buildDirectLinksHtml(entry) {
      const EC = EntryCards;
      if (!EC.getIntegration('cardsShowExplicitLinks')) return '';
      const ids = [];
      const seen = new Set();
      EC.getLinks().forEach(link => {
        if (!link) return;
        let other = null;
        if (link.source === entry.id) other = link.target;
        else if (link.target === entry.id) other = link.source;
        if (!other || other === entry.id || seen.has(other)) return;
        seen.add(other);
        ids.push(other);
      });
      const targets = ids.map(id => EC.getEntryById(id)).filter(Boolean);
      if (!targets.length) return '<div class="cb-ec-modal-empty">Прямых связей нет</div>';
      const chips = targets.map(t => `<button type="button" class="cb-ec-chip" data-goto-entry="${EC.esc(t.id)}">${EC.icon('link', 12)}<span>${EC.esc(EC.getEntryTitle(t))}</span></button>`).join('');
      return `<div class="cb-ec-links">
        <span class="cb-ec-links-icon" aria-hidden="true">${EC.icon('link', 14)}</span>
        ${chips}
      </div>`;
    },

    buildBacklinksModalHtml(entry) {
      const EC = EntryCards;
      if (!EC.getIntegration('showBacklinks')) return '';
      const needle = `[[qnmention:${entry.id}:`;
      const sources = [];
      const seen = new Set();
      EC.getEntries().forEach(other => {
        if (!other || other.id === entry.id) return;
        const key = String(other.id);
        if (seen.has(key)) return;
        const haystack = [other.text, other.note, other.event, other.caption, other.location, other.subtitle, other.owner]
          .map(v => (v === null || v === undefined) ? '' : String(v))
          .join('\n');
        if (!haystack.includes(needle)) return;
        seen.add(key);
        sources.push(other);
      });
      if (!sources.length) return '<div class="cb-ec-modal-empty">Упоминаний нет</div>';
      const chips = sources.map(src => `<button type="button" class="cb-ec-chip cb-ec-backlink-chip" data-goto-entry="${EC.esc(src.id)}">${EC.icon('doc', 11)}<span>${EC.esc(EC.getEntryTitle(src))}</span></button>`).join('');
      return `<div class="cb-ec-backlinks">
        <div class="cb-ec-backlinks-head">${EC.icon('reply', 13)}<span>Упоминается в (${sources.length})</span></div>
        <div class="cb-ec-backlinks-chips">${chips}</div>
      </div>`;
    },

    buildRelationsHtml(entry) {
      const direct = this.buildDirectLinksHtml(entry);
      const back = this.buildBacklinksModalHtml(entry);
      if (!direct && !back) return '';
      return `<div class="cb-ec-modal-section-title">СВЯЗИ <span class="cb-ec-modal-hint">(нажмите для перехода)</span></div>
        <div class="cb-ec-modal-relations">${direct}${back}</div>`;
    },

    buildModalHtml(entry, opts = {}) {
      if (!entry) return '';
      const EC = EntryCards;
      const tab = EC.resolveTab(entry, opts);
      const color = EC.normalizeColor(entry.color);
      const life = tab === 'npc' ? EC.getLifeState(entry) : null;
      const classes = ['cb-entry-card', 'cb-ec-' + tab, 'cb-ec-modal'];
      if (tab === 'npc' && life === 'dead') classes.push('is-dead');
      if (entry.pinned) classes.push('is-pinned');

      let inner = '<span class="cb-ec-pin" aria-hidden="true"></span><div class="cb-ec-content">';
      if (tab === 'npc' || tab === 'locations') inner += EC.buildPortrait(entry, tab);
      inner += EC.buildTitle(entry, tab);
      inner += this.buildStatesHtml(entry, tab);
      inner += '<div class="cb-ec-modal-section-title">СВЕДЕНИЯ</div>';
      inner += EC.buildText(entry, tab);
      inner += EC.buildTags(entry);
      inner += this.buildRelationsHtml(entry);
      inner += '</div>';

      return `<article class="${classes.join(' ')}" data-color="${color}" data-entry-id="${EC.esc(entry.id)}" data-tab="${tab}">${inner}</article>`;
    }
  };

  // Grids Rendering Engine (DRY & Encapsulated)
  const Grids = {
    renderCard(container, item, options) {
      const card = document.createElement('div');
      card.className = 'app-card';
      card.innerHTML = `
        <div>
          <div class="card-meta-row">
            <span class="date-pill">${options.metaTopLeft}</span>
            <span class="badge-tag ${options.badgeClass}">${options.badgeText}</span>
          </div>
          <h3 class="card-title">${options.title}</h3>
          <p class="card-thesis">${options.thesis}</p>
        </div>
        <div class="card-footer-row">
          <span class="card-subtitle">${options.footerLeft}</span>
          <span class="card-action-link">${options.actionText} →</span>
        </div>
      `;
      card.addEventListener('click', options.onClick);
      container.appendChild(card);
    },

    renderGames() {
      if (!DOM.gamesGrid) return;
      DOM.gamesGrid.innerHTML = '';

      const query = AppState.searchQuery;
      const filter = AppState.filters.storyline;

      const items = DataStore.summaries.filter(item => {
        const matchFilter = filter === 'all' || 
          (filter === 'Соло' ? item.category.includes('Соло') : (item.branch === filter || item.category === filter));
        const matchSearch = !query || 
          item.title.toLowerCase().includes(query) || 
          item.thesis.toLowerCase().includes(query) || 
          item.gameDate.toLowerCase().includes(query);
        return matchFilter && matchSearch;
      });

      if (items.length === 0) {
        DOM.gamesGrid.innerHTML = '<div style="grid-column:1/-1; padding:4rem 1rem; text-align:center; color:var(--text-tertiary);">Сессии не найдены</div>';
        return;
      }

      items.forEach(item => {
        const idx = DataStore.summaries.findIndex(s => s.id === item.id);
        Grids.renderCard(DOM.gamesGrid, item, {
          metaTopLeft: '📅 ' + item.gameDate,
          badgeClass: Utils.getBranchClass(item.category),
          badgeText: item.category,
          title: item.title,
          thesis: item.thesis,
          footerLeft: '🎮 Игра: ' + item.realDate,
          actionText: 'Читать главу',
          onClick: () => UnifiedReader.open('chapter', idx, true)
        });
      });
    },

    renderTranscripts() {
      if (!DOM.transcriptsGrid) return;
      DOM.transcriptsGrid.innerHTML = '';

      const query = AppState.searchQuery;
      const filter = AppState.filters.transcriptStoryline;

      const items = DataStore.transcripts.filter(item => {
        const matchFilter = filter === 'all' || 
          (filter === 'Соло' ? item.category.includes('Соло') : (item.branch === filter || item.category === filter));
        const matchSearch = !query || 
          item.title.toLowerCase().includes(query) || 
          item.id.toLowerCase().includes(query) ||
          item.gameDate.toLowerCase().includes(query);
        return matchFilter && matchSearch;
      });

      if (items.length === 0) {
        DOM.transcriptsGrid.innerHTML = '<div style="grid-column:1/-1; padding:4rem 1rem; text-align:center; color:var(--text-tertiary);">Транскрибации не найдены</div>';
        return;
      }

      items.forEach(item => {
        const idx = DataStore.transcripts.findIndex(t => t.id === item.id);
        Grids.renderCard(DOM.transcriptsGrid, item, {
          metaTopLeft: '📅 ' + item.gameDate,
          badgeClass: Utils.getBranchClass(item.category),
          badgeText: item.category,
          title: item.title,
          thesis: 'Стенограмма: ' + (item.linesCount ? item.linesCount + ' реплик' : 'полный текст диалогов'),
          footerLeft: '🎮 Игра: ' + item.realDate,
          actionText: 'Открыть запись',
          onClick: () => UnifiedReader.open('transcript', idx, true)
        });
      });
    },

    renderQuotes() {
      const sFilter = AppState.filters.quotesStoryline;
      const aFilter = AppState.filters.quotesAuthor;
      const cFilter = AppState.filters.quotesCategory;
      const query = AppState.searchQuery;

      if (AppState.quotesSelectedSession) {
        // Detailed View for single session
        if (DOM.quotesGrid) DOM.quotesGrid.style.display = 'none';
        if (DOM.quotesDetailView) DOM.quotesDetailView.style.display = 'block';

        const session = (DataStore.quotes || []).find(q => q.id === AppState.quotesSelectedSession);
        if (!session) {
          AppState.quotesSelectedSession = null;
          Grids.renderQuotes();
          return;
        }

        if (DOM.quoteDetailTitle) DOM.quoteDetailTitle.textContent = session.title;
        if (DOM.quoteDetailBranch) {
          DOM.quoteDetailBranch.textContent = session.category;
          DOM.quoteDetailBranch.className = 'badge-tag ' + Utils.getBranchClass(session.category);
        }
        if (DOM.quoteDetailDate) DOM.quoteDetailDate.textContent = '📅 ' + session.gameDate;
        if (DOM.quoteDetailTotal) DOM.quoteDetailTotal.textContent = '💬 ' + session.totalQuotesCount + ' цитат';

        if (DOM.quotesDetailSections) {
          DOM.quotesDetailSections.innerHTML = '';
          let totalRendered = 0;

          session.sections.forEach(sec => {
            if (cFilter !== 'all' && sec.category !== cFilter) return;

            const filteredItems = sec.items.filter(item => {
              const keys = item.participantKeys || [item.playerKey];
              const matchAuthor = aFilter === 'all' || keys.includes(aFilter);
              if (!matchAuthor) return false;

              if (!query) return true;
              const hay = [
                item.text,
                item.title || '',
                item.context || '',
                (item.participants || []).map(p => p.name).join(' ')
              ].join(' ').toLowerCase();
              return hay.includes(query);
            });

            if (filteredItems.length === 0) return;
            totalRendered += filteredItems.length;

            const block = document.createElement('div');
            block.className = 'quote-category-block';
            block.innerHTML = `
              <div class="quote-category-header">
                <span class="quote-cat-icon">${sec.icon}</span>
                <span class="quote-cat-name">${sec.category}</span>
                <span class="quote-cat-count">${filteredItems.length}</span>
              </div>
              <div class="quotes-category-list"></div>
            `;

            const listEl = block.querySelector('.quotes-category-list');
            filteredItems.forEach(item => {
              const card = document.createElement('div');
              card.className = 'quote-item-card';

              const titleHtml = item.title ? `<div class="quote-card-title">${Utils.escapeHtml(item.title)}</div>` : '';
              const contextHtml = item.context ? `<div class="quote-context-line">Контекст: ${Utils.escapeHtml(item.context)}</div>` : '';
              const participantsHtml = Utils.renderQuoteParticipants(item);

              card.innerHTML = `
                <div>
                  ${participantsHtml ? `<div class="quote-card-header">${participantsHtml}</div>` : ''}
                  ${titleHtml}
                  ${Utils.renderQuoteDialogue(item)}
                  ${contextHtml}
                </div>
                <div class="quote-footer-actions">
                  <button class="btn-quote-action btn-copy-quote">📋 Скопировать</button>
                  <button class="btn-quote-action btn-find-transcript">📜 В стенограмму</button>
                </div>
              `;

              // Copy button
              card.querySelector('.btn-copy-quote').addEventListener('click', (e) => {
                e.stopPropagation();
                const shareText = Utils.quoteShareText(item, session.title);
                navigator.clipboard.writeText(shareText).then(() => {
                  Utils.showToast('✓ Цитата скопирована для Telegram');
                }).catch(() => {
                  Utils.showToast('✓ Цитата скопирована');
                });
              });

              // Find in transcript button
              card.querySelector('.btn-find-transcript').addEventListener('click', (e) => {
                e.stopPropagation();
                const tIdx = DataStore.transcripts.findIndex(t => t.id === session.id);
                if (tIdx !== -1) {
                  UnifiedReader.open('transcript', tIdx, true);
                  if (DOM.readerFilterInput) {
                    const seed = item.searchSeed || item.text || '';
                    DOM.readerFilterInput.value = seed.slice(0, 40);
                    DOM.readerFilterInput.dispatchEvent(new Event('input'));
                  }
                } else {
                  Utils.showToast('Стенограмма сессии не найдена');
                }
              });

              listEl.appendChild(card);
            });

            DOM.quotesDetailSections.appendChild(block);
          });

          if (totalRendered === 0) {
            DOM.quotesDetailSections.innerHTML = '<div style="padding:4rem 1rem; text-align:center; color:var(--text-tertiary);">В этой игре нет цитат по выбранным фильтрам</div>';
          }
        }

      } else {
        // Grid View of all sessions with quotes
        if (DOM.quotesDetailView) DOM.quotesDetailView.style.display = 'none';
        if (DOM.quotesGrid) DOM.quotesGrid.style.display = 'grid';
        DOM.quotesGrid.innerHTML = '';

        const quotesData = DataStore.quotes || [];

        const items = quotesData.filter(session => {
          const matchFilter = sFilter === 'all' || 
            (sFilter === 'Соло' ? session.category.includes('Соло') : (session.branch === sFilter || session.category === sFilter));
          
          let hasMatchingQuotes = false;
          session.sections.forEach(sec => {
            if (cFilter !== 'all' && sec.category !== cFilter) return;
            sec.items.forEach(item => {
              const keys = item.participantKeys || [item.playerKey];
              if (aFilter !== 'all' && !keys.includes(aFilter)) return;
              if (query) {
                const hay = [
                  item.text,
                  item.title || '',
                  item.context || '',
                  (item.participants || []).map(p => p.name).join(' ')
                ].join(' ').toLowerCase();
                if (!hay.includes(query)) return;
              }
              hasMatchingQuotes = true;
            });
          });

          const matchSessionTitle = !query || session.title.toLowerCase().includes(query) || session.gameDate.toLowerCase().includes(query);

          return matchFilter && (hasMatchingQuotes || (!aFilter && !cFilter && matchSessionTitle));
        });

        if (items.length === 0) {
          DOM.quotesGrid.innerHTML = '<div style="grid-column:1/-1; padding:4rem 1rem; text-align:center; color:var(--text-tertiary);">Цитаты не найдены. Попробуйте изменить фильтр или поисковый запрос.</div>';
          return;
        }

        items.forEach(session => {
          const card = document.createElement('div');
          card.className = 'app-card';

          const categoryPills = session.sections.map(s => {
            return `<span class="badge-tag" style="background: var(--bg-input);">${s.icon} ${s.items.length}</span>`;
          }).join(' ');

          card.innerHTML = `
            <div>
              <div class="card-meta-row">
                <span class="date-pill">📅 ${session.gameDate}</span>
                <span class="badge-tag ${Utils.getBranchClass(session.category)}">${session.category}</span>
              </div>
              <h3 class="card-title">${session.title}</h3>
              <p class="card-thesis" style="margin-bottom: 0.75rem;">Сборник ярких цитат, диалогов и решений эпизода.</p>
              <div style="display: flex; gap: 0.35rem; flex-wrap: wrap; margin-bottom: 1rem;">
                ${categoryPills}
              </div>
            </div>
            <div class="card-footer-row">
              <span class="card-subtitle">💬 Всего цитат: ${session.totalQuotesCount}</span>
              <span class="card-action-link">Открыть цитатник →</span>
            </div>
          `;

          card.addEventListener('click', () => {
            AppState.quotesSelectedSession = session.id;
            history.pushState({ view: 'quotes-detail', sessionId: session.id }, '', '#quotes:' + session.id);
            Grids.renderQuotes();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          });

          DOM.quotesGrid.appendChild(card);
        });
      }
    },

    renderFeedbacks() {
      if (!DOM.feedbacksGrid) return;
      DOM.feedbacksGrid.innerHTML = '';

      const query = AppState.searchQuery;
      const filter = AppState.filters.feedbackChar;

      const items = DataStore.feedbacks.filter(item => {
        const matchFilter = filter === 'all' || item.characterKey === filter;
        const matchSearch = !query || 
          item.title.toLowerCase().includes(query) || 
          item.characterName.toLowerCase().includes(query) || 
          item.excerpt.toLowerCase().includes(query);
        return matchFilter && matchSearch;
      });

      if (items.length === 0) {
        DOM.feedbacksGrid.innerHTML = '<div style="grid-column:1/-1; padding:4rem 1rem; text-align:center; color:var(--text-tertiary);">Записи ОС не найдены</div>';
        return;
      }

      items.forEach(item => {
        const idx = DataStore.feedbacks.findIndex(f => f.id === item.id);
        Grids.renderCard(DOM.feedbacksGrid, item, {
          metaTopLeft: '⏳ ' + item.readTime,
          badgeClass: item.badgeClass,
          badgeText: item.characterName,
          title: item.title,
          thesis: item.excerpt,
          footerLeft: '📊 ' + item.wordCount + ' слов',
          actionText: 'Читать запись',
          onClick: () => UnifiedReader.open('feedback', idx, true)
        });
      });
    },

    renderNpcOs() {
      NpcAuth.updateUiState();
      if (!AppState.isNpcOsUnlocked) return;
      if (!DOM.npcFeedbacksGrid) return;

      DOM.npcFeedbacksGrid.innerHTML = '';
      const items = DataStore.npcFeedbacks || [];

      if (items.length === 0) {
        DOM.npcFeedbacksGrid.innerHTML = `
          <div style="grid-column: 1 / -1; padding: 4rem 1.5rem; text-align: center; background: rgba(255, 255, 255, 0.02); border: 1px dashed rgba(212, 175, 55, 0.3); border-radius: 12px; margin: 1rem auto; max-width: 600px;">
            <div style="font-size: 2.5rem; margin-bottom: 1rem;">🗂️</div>
            <h3 style="color: #f4ece1; font-size: 1.25rem; margin-bottom: 0.5rem; font-family: 'Cinzel', serif;">Папка пуста. Пока что.</h3>
            <p style="color: var(--text-tertiary); font-size: 0.9rem; line-height: 1.6; margin-bottom: 1rem;">
              Секретный сектор архива активирован. Журналы, донесения и личные мысли неигровых персонажей будут расшифровываться и публиковаться по мере развития расследования.
            </p>
            <div style="display: inline-block; padding: 4px 12px; border-radius: 20px; font-size: 11px; background: rgba(46, 196, 182, 0.15); border: 1px solid rgba(46, 196, 182, 0.4); color: #2ec4b6; font-weight: 600; letter-spacing: 0.5px;">
              ✓ ДОСТУП АВТОРИЗОВАН (КОД 226180)
            </div>
          </div>
        `;
        return;
      }

      items.forEach((item, idx) => {
        Grids.renderCard(DOM.npcFeedbacksGrid, item, {
          metaTopLeft: '⏳ ' + item.readTime,
          badgeClass: 'tag-solo',
          badgeText: item.characterName,
          title: item.title,
          thesis: item.excerpt,
          footerLeft: '📊 ' + item.wordCount + ' слов',
          actionText: 'Читать запись',
          onClick: () => UnifiedReader.open('npc-feedback', idx, true)
        });
      });
    },

    renderAllNotes() {
      this.updateNotebookBadge();
      if (!DOM.allNotesGrid) return;
      DOM.allNotesGrid.innerHTML = '';

      const query = (AppState.searchQuery || '').toLowerCase();
      const authorFilter = AppState.filters.allNotesAuthor;

      let notes = AnnotationsService.getAllNotesFlat();

      // Sort newest first
      notes.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

      // Filter by Author & Search
      notes = notes.filter(n => {
        let matchAuthor = true;
        if (authorFilter !== 'all') {
          matchAuthor = (n.author || '').includes(authorFilter);
        }

        const matchSearch = !query ||
          (n.text || '').toLowerCase().includes(query) ||
          (n.quote || '').toLowerCase().includes(query) ||
          (n.author || '').toLowerCase().includes(query) ||
          (n.docTitle || '').toLowerCase().includes(query);

        return matchAuthor && matchSearch;
      });

      if (DOM.allNotesCount) {
        DOM.allNotesCount.textContent = AnnotationsService.getAllNotesFlat().length;
      }

      if (notes.length === 0) {
        DOM.allNotesGrid.innerHTML = `
          <div style="grid-column:1/-1; padding:5rem 1rem; text-align:center; color:var(--text-tertiary);">
            <span style="font-size:3rem; display:block; margin-bottom:1rem;">📌</span>
            <strong style="font-size:1.1rem; color:var(--text-secondary);">Заметок не найдено</strong>
            <p style="margin-top:0.5rem; font-size:0.88rem;">Откройте любой материал или досье в архиве и выделите текст, чтобы оставить заметку!</p>
          </div>
        `;
        return;
      }

      notes.forEach(note => {
        const card = document.createElement('div');
        card.className = `app-card border-color-${note.color || 'amber'}`;
        card.style.display = 'flex';
        card.style.flexDirection = 'column';
        card.style.justifyContent = 'space-between';

        const dateStr = note.createdAt ? new Date(note.createdAt).toLocaleString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';

        let avatar = '👤';
        if (note.author.includes('Игрок') || note.author.includes('⚔️')) avatar = '⚔️';
        else if (note.author.includes('Мастер') || note.author.includes('🎭')) avatar = '🎭';
        else if (note.author.includes('Зритель') || note.author.includes('👀')) avatar = '👀';

        card.innerHTML = `
          <div>
            <div class="card-meta-row" style="margin-bottom:0.75rem;">
              <span class="badge-tag tag-solo" style="font-size:0.72rem; max-width:260px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">📖 ${Utils.escapeHtml(note.docTitle || 'Документ')}</span>
              <span class="date-pill" style="font-size:0.72rem;">${dateStr}</span>
            </div>

            <div style="display:flex; align-items:center; gap:0.5rem; margin-bottom:0.6rem;">
              <span style="font-size:1.1rem;">${avatar}</span>
              <strong style="font-size:0.92rem; color:var(--gold-accent);">${Utils.escapeHtml(note.author)}</strong>
            </div>

            ${note.quote ? `<div class="drawer-note-quote" style="margin-bottom:0.75rem;">«${Utils.escapeHtml(note.quote)}»</div>` : ''}
            <div class="drawer-note-text" style="font-size:0.9rem; line-height:1.5;">${Utils.escapeHtml(note.text)}</div>
          </div>

          <div class="card-footer-row" style="margin-top:1.25rem; padding-top:0.75rem; border-top:1px solid rgba(255,255,255,0.06); align-items:center;">
            <button type="button" class="card-action-link btn-jump-note" style="background:none; border:none; color:var(--accent-cyan); font-weight:600; cursor:pointer; padding:0;">
              📖 Читать в главе →
            </button>
            ${AppState.isAdmin ? `<button type="button" class="btn-delete-note-feed" style="background:none; border:none; color:var(--accent); font-size:0.75rem; cursor:pointer; padding:3px 6px; border-radius:4px;">🗑️ Удалить</button>` : ''}
          </div>
        `;

        const jumpBtn = card.querySelector('.btn-jump-note');
        if (jumpBtn) {
          jumpBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            NotesUI.jumpToNoteDocument(note);
          });
        }

        const delBtn = card.querySelector('.btn-delete-note-feed');
        if (delBtn) {
          delBtn.addEventListener('click', async (e) => {
            e.stopPropagation();
            if (confirm('Удалить эту заметку навсегда?')) {
              await AnnotationsService.removeNote(note.docKey, note.id);
              Utils.showToast('Заметка удалена');
              Grids.renderAllNotes();
            }
          });
        }

        DOM.allNotesGrid.appendChild(card);
      });
    },

    updateNotebookBadge() {
      const total = AnnotationsService.getAllNotesFlat().length;
      if (DOM.notebookCount) {
        DOM.notebookCount.textContent = String(total);
        DOM.notebookCount.hidden = total === 0;
      }
      return total;
    },

    renderNotebook() {
      if (!DOM.notebookList) return;
      const total = this.updateNotebookBadge();
      DOM.notebookList.innerHTML = '';

      const query = (AppState.searchQuery || '').toLowerCase();
      let notes = AnnotationsService.getAllNotesFlat();
      notes.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
      notes = notes.filter(n => !query ||
        (n.text || '').toLowerCase().includes(query) ||
        (n.quote || '').toLowerCase().includes(query) ||
        (n.author || '').toLowerCase().includes(query) ||
        (n.docTitle || '').toLowerCase().includes(query));

      if (DOM.notebookSheetCount) {
        DOM.notebookSheetCount.textContent = query && notes.length !== total
          ? `Найдено: ${notes.length} из ${total}`
          : `${total} ${Utils.pluralize(total, ['заметка', 'заметки', 'заметок'])}`;
      }

      if (notes.length === 0) {
        DOM.notebookList.innerHTML = `
          <div class="notebook-empty">
            <div class="notebook-empty-mark" aria-hidden="true">📒</div>
            <h3 class="notebook-empty-title">Пока пусто</h3>
            <p class="notebook-empty-text">${total === 0
              ? 'Заметку можно оставить, выделив текст в любом материале, или через кнопку заметок в читалке.'
              : 'По вашему запросу заметок не найдено. Измените запрос или оставьте новую заметку, выделив текст в материале.'}</p>
            <button type="button" class="notebook-btn notebook-empty-btn" data-notebook-action="open-notes">К материалам →</button>
          </div>
        `;
        const emptyBtn = DOM.notebookList.querySelector('[data-notebook-action="open-notes"]');
        if (emptyBtn) emptyBtn.addEventListener('click', () => Navigation.switchTab('notes', true));
        return;
      }

      notes.forEach(note => {
        const card = document.createElement('article');
        const color = ['amber', 'blue', 'red', 'green', 'purple', 'pink'].includes(note.color) ? note.color : 'amber';
        card.className = 'notebook-note';
        card.setAttribute('data-color', color);

        const dateStr = note.createdAt ? new Date(note.createdAt).toLocaleString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';

        card.innerHTML = `
          <div class="notebook-note-head">
            <span class="notebook-note-doc">📖 ${Utils.escapeHtml(note.docTitle || 'Документ')}</span>
            <span class="notebook-note-date">${Utils.escapeHtml(dateStr)}</span>
          </div>
          <div class="notebook-note-author-row">
            <span class="notebook-note-dot" aria-hidden="true"></span>
            <strong class="notebook-note-author">${Utils.escapeHtml(note.author || 'Зритель')}</strong>
          </div>
          ${note.quote ? `<blockquote class="notebook-note-quote">«${Utils.escapeHtml(note.quote)}»</blockquote>` : ''}
          <p class="notebook-note-text">${Utils.escapeHtml(note.text || '')}</p>
          <div class="notebook-note-actions">
            <button type="button" class="notebook-btn notebook-btn-open">📖 Открыть документ</button>
            <button type="button" class="notebook-btn notebook-btn-delete">🗑️ Удалить</button>
          </div>
        `;

        const openBtn = card.querySelector('.notebook-btn-open');
        if (openBtn) {
          openBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            NotesUI.jumpToNoteDocument(note);
          });
        }

        const delBtn = card.querySelector('.notebook-btn-delete');
        if (delBtn) {
          delBtn.addEventListener('click', async (e) => {
            e.stopPropagation();
            if (confirm('Удалить эту заметку навсегда?')) {
              await AnnotationsService.removeNote(note.docKey, note.id);
              Utils.showToast('Заметка удалена');
              Grids.renderNotebook();
            }
          });
        }

        DOM.notebookList.appendChild(card);
      });
    },

    renderCharacters() {
      if (!DOM.charactersGrid) return;
      DOM.charactersGrid.innerHTML = '';
      DOM.charactersGrid._cbMasonryItems = null;
      DOM.charactersGrid.classList.add('cb-entry-masonry');

      const query = AppState.searchQuery;
      const statusF = AppState.filters.charStatus;
      const factionF = AppState.filters.charFaction;

      const items = DataStore.characters.filter(char => {
        const matchStatus = statusF === 'all' || char.status === statusF;
        const matchFaction = factionF === 'all' || char.faction === factionF;
        const matchSearch = !query || 
          char.name.toLowerCase().includes(query) || 
          char.role.toLowerCase().includes(query) || 
          char.bio.toLowerCase().includes(query);
        return matchStatus && matchFaction && matchSearch;
      });

      if (items.length === 0) {
        DOM.charactersGrid.innerHTML = '<div style="grid-column:1/-1; padding:4rem 1rem; text-align:center; color:var(--text-tertiary);">Персонажи не найдены</div>';
        return;
      }

      const cards = [];
      items.forEach(char => {
        const entry = EntryCards.getEntryById(char.cluebookId);
        if (entry) {
          cards.push(EntryCards.build(entry, { char, tab: 'npc' }));
          return;
        }

        const card = document.createElement('div');
        card.className = 'character-card';

        let statusClass = 'status-alive';
        if (char.status === 'Погиб') statusClass = 'status-dead';
        else if (char.status === 'Пропал' || char.status === 'Ранен' || char.status === 'В бегах' || char.status === 'Неизвестно') statusClass = 'status-warn';

        card.innerHTML = `
          <div>
            <div class="char-header">
              <div class="char-avatar${char.avatar ? ' has-avatar' : ''}">${characterAvatarHtml(char)}</div>
              <div class="char-name-group">
                <h3 class="char-name">${char.name}</h3>
                <span class="char-role">${char.role || 'Персонаж'}</span>
              </div>
            </div>
            <div class="char-pill-row">
              <span class="status-pill ${statusClass}">${char.status}</span>
              <span class="faction-pill">${char.faction}</span>
            </div>
            <p class="char-summary">${char.bio || ''}</p>
          </div>
          <div class="char-action-footer">
            Открыть досье →
          </div>
        `;
        card.addEventListener('click', () => CharactersModal.open(char, true));
        cards.push(card);
      });

      EntryCards.layoutMasonry(DOM.charactersGrid, cards);
    },

    renderHandouts(tabKey = AppState.activeTab) {
      const cfg = HANDOUT_TABS[tabKey];
      if (!cfg) return;
      const grid = document.getElementById(cfg.gridId);
      if (!grid) return;
      grid.innerHTML = '';
      grid._cbMasonryItems = null;

      const useMasonry = EntryCards.HANDOUT_ENTRY_TABS.includes(tabKey);
      grid.classList.toggle('cb-entry-masonry', useMasonry);

      const query = AppState.searchQuery;

      const items = (DataStore.handouts || []).filter(item => {
        const matchCategory = item.category === cfg.category;
        const matchSearch = !query ||
          item.title.toLowerCase().includes(query) ||
          (item.thesis || '').toLowerCase().includes(query) ||
          (item.excerpt || '').toLowerCase().includes(query) ||
          (item.pages && item.pages.some(p => p.name.toLowerCase().includes(query) || p.html.toLowerCase().includes(query)));
        return matchCategory && matchSearch;
      });

      if (items.length === 0) {
        grid.innerHTML = `<div style="grid-column:1/-1; padding:4rem 1rem; text-align:center; color:var(--text-tertiary);">${Utils.escapeHtml(cfg.emptyText)}</div>`;
        return;
      }

      const cards = [];
      items.forEach(item => {
        const idx = DataStore.handouts.findIndex(h => h.id === item.id);
        if (useMasonry) {
          const entry = EntryCards.getEntryById(item.cluebookId);
          if (entry && entry.tab === tabKey) {
            cards.push(EntryCards.build(entry, { handout: item, handoutIdx: idx, tab: tabKey }));
            return;
          }
        }

        // Старая карточка (документы Foundry и записи без сырой записи ClueBook)
        const card = document.createElement('div');
        card.className = 'handout-card';

        const pagesCount = Number(item.pagesCount) || 0;
        const pagesText = pagesCount === 1 ? '1 страница' : `${pagesCount} ${Utils.pluralize(pagesCount, ['страница', 'страницы', 'страниц'])}`;

        card.innerHTML = `
          <div>
            <div class="handout-header">
              <div class="handout-badges">
                <span class="badge-tag ${Utils.escapeHtml(item.badgeClass)}">${Utils.escapeHtml(item.categoryLabel)}</span>
                <span class="handout-pages-badge">${pagesText}</span>
              </div>
            </div>
            <h3 class="handout-title">${Utils.escapeHtml(item.title)}</h3>
            <p class="handout-excerpt">${Utils.escapeHtml(item.excerpt)}</p>
          </div>
          <div class="handout-footer">
            <span>${Utils.escapeHtml(item.gameDate || 'Без даты')}</span>
            <span class="handout-action-link">Изучить документ →</span>
          </div>
        `;

        card.addEventListener('click', () => UnifiedReader.open('handout', idx, true));
        cards.push(card);
      });

      if (useMasonry) {
        EntryCards.layoutMasonry(grid, cards);
      } else {
        cards.forEach(card => grid.appendChild(card));
      }
    },

  };

  // =========================================================================
  // CLUEBOOK BOARD VIEW (read-only whiteboard built from exported data)
  // =========================================================================
  const BoardView = {
    state: { zoom: 1, panX: 0, panY: 0, initialized: false, interacted: false, drag: null, touches: new Map(), pinch: null, suppressClick: false, suppressClickTimer: null },
    COLORS: {
      yellow: ['#fff7c2', '#ffd940'], red: ['#ffd1d1', '#ff6b6b'], green: ['#d3f9d4', '#7add80'],
      blue: ['#d8f3ff', '#6bccff'], purple: ['#f7dfff', '#d47aec'], orange: ['#fff0c7', '#ffb642'],
      teal: ['#d7f9f7', '#51e0d3'], pink: ['#ffe3ee', '#ff80b3'], brown: ['#ebe1dd', '#b99384']
    },
    PIN_ICONS: {
      'fa-thumbtack': '📌', 'fa-map-pin': '📍', 'fa-map-marker-alt': '📍', 'fa-skull': '💀',
      'fa-heart': '❤️', 'fa-shield-alt': '🛡️', 'fa-question': '❓', 'fa-question-circle': '❓',
      'fa-star': '⭐', 'fa-fire': '🔥', 'fa-flag': '🚩', 'fa-key': '🗝️', 'fa-eye': '👁️',
      'fa-exclamation': '❗', 'fa-anchor': '⚓', 'fa-crown': '👑', 'fa-coins': '🪙'
    },
    getEntries() {
      return ((DataStore.cluebook && DataStore.cluebook.entries) || []);
    },
    getLinks() {
      return ((DataStore.cluebook && DataStore.cluebook.links) || []);
    },
    esc(text) {
      return Utils.escapeHtml(String(text ?? ''));
    },
    cleanRich(value) {
      return String(value ?? '')
        .replace(/@UUID\[[^\]]*\]\{([^}]*)\}/g, '$1')
        .replace(/\[\[qnmention:[^\]]*?:([^\]]+)\]\]/g, '$1')
        .replace(/\{\s*"type"\s*:\s*"[^"]+"\s*,\s*"uuid"\s*:\s*"([^"]+)"\s*\}/g, '$1')
        .replace(/\{\s*"uuid"\s*:\s*"([^"]+)"\s*,\s*"type"\s*:\s*"[^"]+"\s*\}/g, '$1')
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<\/(p|div|li|h[1-6])>/gi, '\n')
        .replace(/<[^>]+>/g, '')
        .replace(/&nbsp;/gi, ' ')
        .replace(/&amp;/gi, '&')
        .replace(/&lt;/gi, '<')
        .replace(/&gt;/gi, '>')
        .replace(/&quot;/gi, '"')
        .replace(/&#39;/gi, "'")
        .replace(/[ \t]+\n/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
    },
    imgUrl(img) {
      return './assets/cluebook/' + resolveCluebookImage(img);
    },
    colorGradient(color) {
      const c = this.COLORS[color];
      if (!c) return '';
      return `linear-gradient(135deg, ${c[0]} 0%, ${c[0]} 35%, ${c[1]} 100%)`;
    },
    richHtml(value, limit = 0) {
      let text = this.cleanRich(value);
      if (limit && text.length > limit) text = text.slice(0, limit).trimEnd() + '…';
      return this.esc(text).replace(/\n/g, '<br>');
    },
    cardStyle(e) {
      const parts = [`left:${Number(e.boardX) || 0}px`, `top:${Number(e.boardY) || 0}px`];
      if (e.boardW) parts.push(`width:${Number(e.boardW)}px`);
      if (e.boardH) parts.push(`height:${Number(e.boardH)}px`);
      if (e.rotation && e.tab === 'gallery') parts.push(`transform:rotate(${Number(e.rotation)}deg)`);
      // Фон карточек-записей задаётся CSS (.cb-entry-card[data-color]), а не inline-стилем.
      return parts.join(';');
    },
    buildCard(e) {
      const pos = this.cardStyle(e);
      const id = this.esc(e.id);
      switch (e.tab) {
        case 'notes':
        case 'npc':
        case 'locations':
        case 'quests':
        case 'timeline':
          return EntryCards.buildBoardCardHtml(e, pos);
        case 'gallery': {
          const frame = ['polaroid', 'frameless', 'backdrop'].includes(e.frameStyle) ? e.frameStyle : 'polaroid';
          const url = e.img ? this.imgUrl(e.img) : '';
          const name = this.esc(e.name || '');
          const caption = this.esc(e.caption || '');
          const fit = e.cropMode === 'cover' ? 'cover' : ((frame === 'frameless' || frame === 'backdrop') ? 'fill' : 'contain');
          const objPos = e.cropPosition === 'top' ? 'center top' : (e.cropPosition === 'bottom' ? 'center bottom' : 'center center');
          return `<div class="cb-board-card cb-btype-gallery frame-${frame}" data-id="${id}" style="${pos}">
            <div class="cb-board-photo${url ? ' has-img' : ''}">
              ${url ? `<img src="${this.esc(url)}" alt="${name}" loading="lazy" style="object-fit:${fit};object-position:${objPos};" onerror="this.style.display='none';this.parentElement.classList.add('is-missing')">` : ''}
              <div class="cb-board-photo-fallback"><span>🖼️</span>${name ? `<b>${name}</b>` : ''}<small>${this.esc(String(e.img || '').split('/').pop() || 'изображение')}</small></div>
            </div>
            ${(name || caption) ? `<div class="cb-board-photo-cap">${name}${caption ? `<span>${caption}</span>` : ''}</div>` : ''}
          </div>`;
        }
        case 'labels': {
          const font = ['caveat', 'inter', 'courier', 'cinzel'].includes(e.fontFamily) ? e.fontFamily : 'caveat';
          const bgStyle = ['glass', 'solid', 'transparent'].includes(e.bgStyle) ? e.bgStyle : 'glass';
          const fontSize = Number(e.fontSize) || 28;
          const color = this.esc(e.textColor || '#ffffff');
          const labelBg = e.color && e.color !== '#ffffff' ? `;--cb-label-bg:${this.esc(e.color)}` : '';
          return `<div class="cb-board-card cb-btype-labels cb-label-bg-${bgStyle} cb-label-font-${font}" data-id="${id}" style="left:${Number(e.boardX) || 0}px;top:${Number(e.boardY) || 0}px;color:${color};font-size:${fontSize}px${labelBg}">
            <span class="cb-board-label-text">${e.name ? this.esc(e.name) : '<em>Подпись</em>'}</span>
          </div>`;
        }
        case 'pins': {
          const icon = this.PIN_ICONS[e.icon] || '📌';
          const color = this.esc(e.color || '#ff5252');
          const note = this.cleanRich(e.note || '');
          return `<div class="cb-board-card cb-btype-pins" data-id="${id}" title="${this.esc(e.name || '')}" style="left:${Number(e.boardX) || 0}px;top:${Number(e.boardY) || 0}px;color:${color}">
            <div class="cb-board-pin-badge">${icon}${e.name ? `<span class="cb-board-pin-name">${this.esc(e.name)}</span>` : ''}</div>
            ${note ? `<div class="cb-board-pin-note">${this.richHtml(note, 240)}</div>` : ''}
          </div>`;
        }
        default:
          return '';
      }
    },
    init() {
      const viewport = document.getElementById('boardViewport');
      if (!viewport || viewport.dataset.ready === '1') return;
      viewport.dataset.ready = '1';

      viewport.addEventListener('wheel', (ev) => {
        ev.preventDefault();
        this.state.interacted = true;
        const rect = viewport.getBoundingClientRect();
        const factor = Math.exp(-ev.deltaY * 0.0014);
        this.zoomAt(factor, ev.clientX - rect.left, ev.clientY - rect.top);
      }, { passive: false });

      // Prevent browser middle-click autoscroll when panning with the mouse wheel button.
      viewport.addEventListener('mousedown', (ev) => {
        if (ev.button === 1 || ev.button === 2) ev.preventDefault();
      });
      viewport.addEventListener('auxclick', (ev) => {
        if (ev.button === 1 || ev.button === 2) ev.preventDefault();
      });
      // Правая кнопка мыши двигает камеру по доске — системное меню не открываем.
      viewport.addEventListener('contextmenu', (ev) => {
        ev.preventDefault();
      });

      const getPinchPoints = () => Array.from(this.state.touches.values());
      const suppressNextClick = () => {
        this.state.suppressClick = true;
        clearTimeout(this.state.suppressClickTimer);
        this.state.suppressClickTimer = setTimeout(() => { this.state.suppressClick = false; }, 400);
      };
      const startPinch = () => {
        const pts = getPinchPoints();
        if (pts.length < 2) { this.state.pinch = null; return; }
        const [a, b] = pts;
        const rect = viewport.getBoundingClientRect();
        const midX = (a.x + b.x) / 2 - rect.left;
        const midY = (a.y + b.y) / 2 - rect.top;
        const dist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
        this.state.pinch = {
          dist,
          zoom: this.state.zoom,
          worldX: (midX - this.state.panX) / this.state.zoom,
          worldY: (midY - this.state.panY) / this.state.zoom
        };
      };

      viewport.addEventListener('pointerdown', (ev) => {
        if (ev.pointerType === 'touch') {
          if (ev.cancelable) ev.preventDefault();
          this.state.touches.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
          try { viewport.setPointerCapture(ev.pointerId); } catch (err) {}
          if (this.state.touches.size >= 2) {
            this.state.drag = null;
            suppressNextClick();
            viewport.classList.remove('is-panning');
            startPinch();
            return;
          }
          this.state.drag = { x: ev.clientX, y: ev.clientY, panX: this.state.panX, panY: this.state.panY, pointerId: ev.pointerId, button: 0, moved: false };
          return;
        }
        if (ev.button !== 1 && ev.button !== 2) return;
        // Панорамирование камерой: правая кнопка мыши (и средняя) — с любого места доски.
        ev.preventDefault();
        this.state.interacted = true;
        this.state.drag = { x: ev.clientX, y: ev.clientY, panX: this.state.panX, panY: this.state.panY, pointerId: ev.pointerId, button: ev.button, moved: false };
        viewport.classList.add('is-panning');
        try { viewport.setPointerCapture(ev.pointerId); } catch (err) {}
      });
      viewport.addEventListener('pointermove', (ev) => {
        if (ev.pointerType === 'touch' && this.state.touches.has(ev.pointerId)) {
          this.state.touches.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
          if (this.state.pinch && this.state.touches.size >= 2) {
            if (ev.cancelable) ev.preventDefault();
            this.state.interacted = true;
            const [a, b] = getPinchPoints();
            const rect = viewport.getBoundingClientRect();
            const midX = (a.x + b.x) / 2 - rect.left;
            const midY = (a.y + b.y) / 2 - rect.top;
            const dist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
            const pinch = this.state.pinch;
            const newZoom = Math.min(2.6, Math.max(0.1, pinch.zoom * (dist / pinch.dist)));
            this.state.zoom = newZoom;
            this.state.panX = midX - pinch.worldX * newZoom;
            this.state.panY = midY - pinch.worldY * newZoom;
            this.applyTransform();
            return;
          }
        }
        const drag = this.state.drag;
        if (!drag || ev.pointerId !== drag.pointerId) return;
        const dx = ev.clientX - drag.x;
        const dy = ev.clientY - drag.y;
        if (Math.abs(dx) + Math.abs(dy) > 2) { drag.moved = true; this.state.interacted = true; }
        this.state.panX = drag.panX + dx;
        this.state.panY = drag.panY + dy;
        this.applyTransform();
      });
      const finishPointer = (ev) => {
        if (ev && ev.pointerType === 'touch') {
          this.state.touches.delete(ev.pointerId);
          if (this.state.pinch && this.state.touches.size < 2) {
            this.state.pinch = null;
            suppressNextClick();
          }
          if (this.state.touches.size >= 2) return;
          if (this.state.touches.size === 1) {
            const [id, pt] = this.state.touches.entries().next().value;
            this.state.drag = { x: pt.x, y: pt.y, panX: this.state.panX, panY: this.state.panY, pointerId: id, button: 0, moved: true };
            suppressNextClick();
            return;
          }
        }
        if (!this.state.drag) return;
        if (ev && ev.pointerId !== undefined && ev.pointerId !== this.state.drag.pointerId) return;
        if (this.state.drag.moved) suppressNextClick();
        if (this.state.drag.button === 1 || this.state.drag.button === 2) suppressNextClick();
        this.state.drag = null;
        viewport.classList.remove('is-panning');
      };
      viewport.addEventListener('pointerup', finishPointer);
      viewport.addEventListener('pointercancel', finishPointer);

      // Prevent iOS/Safari page scrolling and page pinch-zoom while manipulating the board.
      viewport.addEventListener('touchmove', (ev) => {
        if (ev.cancelable) ev.preventDefault();
      }, { passive: false });

      viewport.addEventListener('click', (ev) => {
        if (ev.button !== 0) return;
        if (this.state.suppressClick) {
          this.state.suppressClick = false;
          return;
        }
        const pin = ev.target.closest('.cb-btype-pins');
        if (pin) {
          pin.classList.toggle('is-open');
          return;
        }
        const card = ev.target.closest('.cb-board-card');
        if (!card) return;
        if (card.classList.contains('cb-btype-labels')) return;
        if (card.classList.contains('cb-entry-card')) {
          const chip = ev.target.closest('.cb-ec-chip[data-goto-entry]');
          if (chip) {
            ev.stopPropagation();
            const targetId = chip.getAttribute('data-goto-entry');
            if (targetId) EntryCards.openLinked(targetId);
            return;
          }
          // Аккордеон обратных ссылок раскрывается, не открывая карточку
          if (ev.target.closest('details.cb-ec-backlinks')) return;
        }
        const entry = this.getEntries().find((e) => e.id === card.dataset.id);
        if (entry) this.openEntry(entry);
      });
    },
    applyTransform() {
      const stage = document.getElementById('boardStage');
      if (stage) stage.style.transform = `translate(${this.state.panX}px, ${this.state.panY}px) scale(${this.state.zoom})`;
    },
    zoomAt(factor, cx, cy) {
      this.state.interacted = true;
      const oldZoom = this.state.zoom;
      const newZoom = Math.min(2.6, Math.max(0.1, oldZoom * factor));
      const ratio = newZoom / oldZoom;
      this.state.panX = cx - (cx - this.state.panX) * ratio;
      this.state.panY = cy - (cy - this.state.panY) * ratio;
      this.state.zoom = newZoom;
      this.applyTransform();
    },
    fitView() {
      const viewport = document.getElementById('boardViewport');
      const stage = document.getElementById('boardStage');
      if (!viewport || !stage) return;
      const cards = Array.from(stage.querySelectorAll('.cb-board-card'));
      if (!cards.length) return;
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      cards.forEach((el) => {
        const x = parseFloat(el.style.left) || 0;
        const y = parseFloat(el.style.top) || 0;
        const w = el.offsetWidth || 200;
        const h = el.offsetHeight || 120;
        minX = Math.min(minX, x); minY = Math.min(minY, y);
        maxX = Math.max(maxX, x + w); maxY = Math.max(maxY, y + h);
      });
      const pad = 120;
      const contentW = (maxX - minX) + pad * 2;
      const contentH = (maxY - minY) + pad * 2;
      const vw = viewport.clientWidth || 1000;
      const vh = viewport.clientHeight || 600;
      this.state.zoom = Math.max(0.1, Math.min(vw / contentW, vh / contentH, 1.05));
      this.state.panX = (vw - contentW * this.state.zoom) / 2 - (minX - pad) * this.state.zoom;
      this.state.panY = (vh - contentH * this.state.zoom) / 2 - (minY - pad) * this.state.zoom;
      this.state.initialized = true;
      this.applyTransform();
    },
    drawLinks(stage, positions, links) {
      const svg = stage.querySelector('.cb-board-svg');
      if (!svg) return;
      const NS = 'http://www.w3.org/2000/svg';
      svg.innerHTML = '';
      stage.querySelectorAll('.cb-board-link-label').forEach((el) => el.remove());
      links.forEach((link) => {
        const s = positions.get(link.source);
        const t = positions.get(link.target);
        if (!s || !t) return;
        const g = document.createElementNS(NS, 'g');
        const hit = document.createElementNS(NS, 'line');
        hit.setAttribute('x1', s.x); hit.setAttribute('y1', s.y);
        hit.setAttribute('x2', t.x); hit.setAttribute('y2', t.y);
        hit.setAttribute('stroke', 'transparent'); hit.setAttribute('stroke-width', '16');
        const line = document.createElementNS(NS, 'line');
        line.setAttribute('x1', s.x); line.setAttribute('y1', s.y);
        line.setAttribute('x2', t.x); line.setAttribute('y2', t.y);
        line.setAttribute('stroke', link.color || '#d9a441');
        line.setAttribute('stroke-width', '3');
        line.setAttribute('stroke-linecap', 'round');
        line.setAttribute('opacity', '0.8');
        if (link.style === 'dashed') line.setAttribute('stroke-dasharray', '10,10');
        else if (link.style === 'dotted') line.setAttribute('stroke-dasharray', '3,6');
        const title = document.createElementNS(NS, 'title');
        title.textContent = link.label || 'Связь';
        g.appendChild(hit); g.appendChild(line); g.appendChild(title);
        svg.appendChild(g);

        if (link.label) {
          const lbl = document.createElement('div');
          lbl.className = 'cb-board-link-label';
          lbl.textContent = link.label;
          lbl.style.left = ((s.x + t.x) / 2) + 'px';
          lbl.style.top = ((s.y + t.y) / 2) + 'px';
          lbl.style.borderColor = link.color || '#d9a441';
          stage.appendChild(lbl);
        }
      });
    },
    render() {
      this.init();
      const viewport = document.getElementById('boardViewport');
      const stage = document.getElementById('boardStage');
      if (!viewport || !stage) return;
      // Токен рендера: отложенные пересчёты прошлого рендера (таймеры/rAF) становятся no-op,
      // если доску уже перерисовали или ушли с вкладки.
      const token = (this._renderToken = (this._renderToken || 0) + 1);
      if (this._refreshTimer) { clearTimeout(this._refreshTimer); this._refreshTimer = 0; }
      if (this._fitTimer) { clearTimeout(this._fitTimer); this._fitTimer = 0; }
      const isCurrent = () => token === this._renderToken && stage.isConnected;
      const boardEntries = this.getEntries().filter((e) => e.onBoard);
      if (!boardEntries.length) {
        stage.innerHTML = '';
        stage.insertAdjacentHTML('beforeend', '<div class="cb-board-empty">На доске пока нет карточек.</div>');
        return;
      }
      const cardsHtml = boardEntries.map((e) => this.buildCard(e)).filter(Boolean).join('\n');
      stage.innerHTML = `<svg class="cb-board-svg" xmlns="http://www.w3.org/2000/svg"></svg>\n${cardsHtml}`;

      const computePositions = () => {
        const map = new Map();
        stage.querySelectorAll('.cb-board-card[data-id]').forEach((el) => {
          const id = el.dataset.id;
          const x = (parseFloat(el.style.left) || 0) + (el.offsetWidth || 200) / 2;
          const y = (parseFloat(el.style.top) || 0) + (el.offsetHeight || 100) / 2;
          map.set(id, { x, y });
        });
        return map;
      };
      const positions = computePositions();
      const boardIds = new Set(positions.keys());
      const boardLinks = this.getLinks().filter((l) => l && boardIds.has(l.source) && boardIds.has(l.target));
      this.drawLinks(stage, positions, boardLinks);

      // Битая картинка портрета — прячем весь блок портрета. После загрузки/скрытия
      // портрета пересчитываем центры карточек, чтобы линии связей шли точно к ним.
      const refreshLayout = () => {
        this.drawLinks(stage, computePositions(), boardLinks);
        if (!this.state.interacted && this.state.initialized) this.fitView();
      };
      // Батчинг: пачка событий load/error портретов в пределах ~90 мс схлопывается
      // в один пересчёт (drawLinks + fitView) в следующем кадре — вместо пересборки
      // SVG и принудительного layout на каждую из ~16 картинок.
      const scheduleRefresh = () => {
        clearTimeout(this._refreshTimer);
        this._refreshTimer = setTimeout(() => {
          this._refreshTimer = 0;
          requestAnimationFrame(() => {
            if (!isCurrent() || !viewport.clientWidth) return;
            refreshLayout();
          });
        }, 90);
      };
      stage.querySelectorAll('.cb-board-card .cb-ec-portrait img').forEach((img) => {
        const hidePortrait = () => {
          const wrap = img.closest('.cb-ec-portrait');
          if (wrap) { wrap.style.display = 'none'; scheduleRefresh(); }
        };
        img.addEventListener('error', hidePortrait, { once: true });
        img.addEventListener('load', scheduleRefresh, { once: true });
        if (img.complete && img.naturalWidth === 0) hidePortrait();
      });

      if (!this.state.initialized) {
        this._fitTimer = setTimeout(() => {
          this._fitTimer = 0;
          if (!isCurrent() || !viewport.clientWidth) return;
          this.fitView();
        }, 40);
      } else {
        this.applyTransform();
      }
    },
    openEntry(e) {
      if (!e) return;
      if (e.tab === 'gallery') {
        GalleryView.openById(e.id);
        return;
      }
      // Карточки записей (заметки, NPC, локации, задания, хронология)
      // раскрываются в EntryModal прямо поверх доски — без смены вкладки.
      if (e.tab === 'npc' || EntryCards.HANDOUT_ENTRY_TABS.includes(e.tab)) {
        EntryModal.openEntry(e);
      }
    }
  };

  // =========================================================================
  // CLUEBOOK GALLERY VIEW + LIGHTBOX
  // =========================================================================
  const GalleryView = {
    current: 0,
    entries() {
      return (((DataStore.cluebook && DataStore.cluebook.entries) || []).filter((e) => e.tab === 'gallery'));
    },
    imgUrl(img) {
      return './assets/cluebook/' + resolveCluebookImage(img);
    },
    esc(text) {
      return Utils.escapeHtml(String(text ?? ''));
    },
    init() {
      if (this._inited) return;
      this._inited = true;
      const box = document.createElement('div');
      box.id = 'cbLightbox';
      box.className = 'cb-lightbox';
      box.style.display = 'none';
      box.innerHTML = `
        <button type="button" class="cb-lightbox-close" id="cbLightboxClose" aria-label="Закрыть">✕</button>
        <button type="button" class="cb-lightbox-nav cb-lightbox-prev" id="cbLightboxPrev" aria-label="Назад">‹</button>
        <div class="cb-lightbox-body">
          <div class="cb-lightbox-imgwrap" id="cbLightboxImgWrap">
            <img id="cbLightboxImg" alt="">
            <div class="cb-lightbox-missing" id="cbLightboxMissing" style="display:none;">
              <span>🖼️</span>
              <b id="cbLightboxMissingName"></b>
              <small id="cbLightboxMissingPath"></small>
            </div>
          </div>
          <div class="cb-lightbox-cap">
            <h3 id="cbLightboxTitle"></h3>
            <p id="cbLightboxCaption"></p>
          </div>
        </div>
        <button type="button" class="cb-lightbox-nav cb-lightbox-next" id="cbLightboxNext" aria-label="Вперёд">›</button>
      `;
      document.body.appendChild(box);
      this.box = box;
      box.addEventListener('click', (ev) => { if (ev.target === box) this.closeLightbox(); });
      box.querySelector('#cbLightboxClose').addEventListener('click', () => this.closeLightbox());
      box.querySelector('#cbLightboxPrev').addEventListener('click', () => this.stepLightbox(-1));
      box.querySelector('#cbLightboxNext').addEventListener('click', () => this.stepLightbox(1));
      box.querySelector('#cbLightboxImg').addEventListener('error', () => this.showMissing());
      document.addEventListener('keydown', (ev) => {
        if (!this.box || this.box.style.display === 'none') return;
        if (ev.key === 'Escape') this.closeLightbox();
        else if (ev.key === 'ArrowLeft') this.stepLightbox(-1);
        else if (ev.key === 'ArrowRight') this.stepLightbox(1);
      });
    },
    showMissing() {
      const img = this.box && this.box.querySelector('#cbLightboxImg');
      if (img) img.style.display = 'none';
      const missing = this.box && this.box.querySelector('#cbLightboxMissing');
      if (missing) missing.style.display = 'flex';
    },
    openById(id) {
      const idx = this.entries().findIndex((e) => e.id === id);
      if (idx >= 0) this.openLightbox(idx);
    },
    openLightbox(index) {
      this.init();
      const items = this.entries();
      if (!items.length) return;
      this.current = ((index % items.length) + items.length) % items.length;
      const e = items[this.current];
      const img = this.box.querySelector('#cbLightboxImg');
      const missing = this.box.querySelector('#cbLightboxMissing');
      missing.style.display = 'none';
      if (e.img) {
        img.style.display = 'block';
        img.alt = e.name || 'Изображение';
        img.src = this.imgUrl(e.img);
      } else {
        img.style.display = 'none';
        this.showMissing();
      }
      this.box.querySelector('#cbLightboxMissingName').textContent = e.name || 'Изображение недоступно';
      this.box.querySelector('#cbLightboxMissingPath').textContent = e.img || '';
      this.box.querySelector('#cbLightboxTitle').textContent = e.name || 'Без названия';
      const cap = this.box.querySelector('#cbLightboxCaption');
      cap.textContent = e.caption || '';
      cap.style.display = e.caption ? 'block' : 'none';
      const navDisplay = items.length > 1 ? 'block' : 'none';
      this.box.querySelector('#cbLightboxPrev').style.display = navDisplay;
      this.box.querySelector('#cbLightboxNext').style.display = navDisplay;
      this.box.style.display = 'flex';
      document.body.style.overflow = 'hidden';
    },
    closeLightbox() {
      if (!this.box) return;
      this.box.style.display = 'none';
      document.body.style.overflow = '';
    },
    stepLightbox(delta) {
      const items = this.entries();
      if (items.length < 2) return;
      this.openLightbox(this.current + delta);
    },
    render() {
      this.init();
      const grid = document.getElementById('galleryGrid');
      if (!grid) return;
      const items = this.entries();
      if (!items.length) {
        grid.innerHTML = '<div class="cb-gallery-empty">В экспорте нет записей галереи.</div>';
        return;
      }
      grid.innerHTML = items.map((e, i) => {
        const frame = ['polaroid', 'frameless', 'backdrop'].includes(e.frameStyle) ? e.frameStyle : 'polaroid';
        const fit = e.cropMode === 'cover' ? 'fit-cover' : 'fit-contain';
        const url = e.img ? this.imgUrl(e.img) : '';
        const name = this.esc(e.name || '');
        const caption = this.esc(e.caption || '');
        return `<div class="cb-gallery-card frame-${frame} ${fit}" data-idx="${i}">
            <div class="cb-gallery-img${url ? ' has-img' : ''}">
            ${url ? `<img src="${this.esc(url)}" alt="${name}" loading="lazy" onerror="this.style.display='none';this.parentElement.classList.add('is-missing')">` : ''}
            <div class="cb-gallery-missing">
              <span>🖼️</span>
              <b>${name || 'Изображение'}</b>
              <small>${this.esc(String(e.img || '').split('/').pop() || '')}</small>
            </div>
          </div>
          ${(name || caption) ? `<div class="cb-gallery-cap"><strong>${name}</strong>${caption ? `<span>${caption}</span>` : ''}</div>` : ''}
        </div>`;
      }).join('');
      grid.querySelectorAll('.cb-gallery-card').forEach((card) => {
        card.addEventListener('click', () => this.openLightbox(Number(card.dataset.idx)));
      });
    }
  };

  // Unified Single Reader Engine
  const UnifiedReader = {
    open(docType, index, push = true) {
      AppState.reader.docType = docType;
      AppState.reader.currentIndex = index;

      let doc = null;
      let totalCount = 0;
      let backTab = 'games';
      let backLabel = '← К хронологии';

      if (docType === 'chapter') {
        doc = DataStore.summaries[index];
        totalCount = DataStore.summaries.length;
        backTab = 'games';
        backLabel = '← К хронологии';
      } else if (docType === 'transcript') {
        doc = DataStore.transcripts[index];
        totalCount = DataStore.transcripts.length;
        backTab = 'transcripts';
        backLabel = '← К стенограммам';
      } else if (docType === 'feedback') {
        doc = DataStore.feedbacks[index];
        totalCount = DataStore.feedbacks.length;
        backTab = 'player-notes';
        backLabel = '← К дневнику ОС';
      } else if (docType === 'npc-feedback') {
        doc = (DataStore.npcFeedbacks || [])[index];
        totalCount = (DataStore.npcFeedbacks || []).length;
        backTab = 'npc-os';
        backLabel = '← К папке «ОС NPC»';
      } else if (docType === 'handout') {
        doc = (DataStore.handouts || [])[index];
        totalCount = (DataStore.handouts || []).length;
        const tabCfg = HANDOUT_TAB_BY_CATEGORY[doc && doc.category] || HANDOUT_TABS.notes;
        backTab = tabCfg.tab;
        backLabel = tabCfg.backLabel;
      }

      if (!doc) return;
      AppState.reader.sourceTab = backTab;

      Navigation.switchTab('reader', false);

      if (push) {
        history.pushState({ view: 'reader', docType, index, sourceTab: backTab }, '', '#reader:' + docType + ':' + index);
      }

      // Update Toolbar & Back Buttons
      DOM.btnBack.textContent = backLabel;
      DOM.btnBackBottom.textContent = backLabel.replace(/^←\s*К\s+/i, 'Назад к ');

      // Context switcher (Стенограмма <-> Саммари)
      if (docType === 'chapter') {
        DOM.btnContextSwitch.style.display = 'inline-block';
        DOM.btnContextSwitch.textContent = '📜 Стенограмма';
      } else if (docType === 'transcript') {
        DOM.btnContextSwitch.style.display = 'inline-block';
        DOM.btnContextSwitch.textContent = '📖 Саммари главы';
      } else {
        DOM.btnContextSwitch.style.display = 'none';
      }

      // Transcript in-document search bar
      if (docType === 'transcript') {
        DOM.readerFilterBar.style.display = 'flex';
        DOM.readerFilterInput.value = '';
        AppState.transcriptQuery = '';
      } else {
        DOM.readerFilterBar.style.display = 'none';
      }

      // Render Meta
      DOM.readerCategory.textContent = doc.category || doc.archetype || doc.characterName || 'Психологический профиль';
      DOM.readerCategory.className = 'badge-tag ' + (doc.badgeClass || Utils.getBranchClass(doc.category));
      DOM.readerDate.textContent = '📅 ' + (doc.gameDate || doc.date || doc.readTime || 'Без даты');
      DOM.readerReadTime.textContent = '⏳ ' + (doc.riskLevel ? 'Риск: ' + doc.riskLevel : (doc.readTime || (doc.linesCount ? doc.linesCount + ' строк' : '')));
      DOM.readerTitle.textContent = doc.title;
      DOM.readerThesis.textContent = doc.thesis ? '«' + doc.thesis + '»' : (doc.diagnosis1931 ? '«' + doc.diagnosis1931 + '»' : (doc.role ? '«' + doc.role + '»' : ''));
      DOM.readerThesis.style.display = (doc.thesis || doc.role || doc.diagnosis1931) ? 'block' : 'none';

      // Page Switcher for multi-page documents
      AppState.reader.currentPageIndex = 0;
      this.renderPageSwitcher(doc);

      // Prev / Next
      DOM.btnPrev.disabled = index <= 0;
      DOM.btnNext.disabled = index >= totalCount - 1;

      // Update Notes Counter & Cloud Fetch
      NotesUI.updateNotesBadge();
      const currentDocKey = NotesUI.getCurrentDocKey();
      if (currentDocKey) {
        AnnotationsService.fetchDocNotes(currentDocKey);
      }

      // Render Body with on-demand fetch
      UnifiedReader.loadContent(docType, doc, index);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },

    loadContent(docType, doc, index) {
      if (DOM.readerBody && docType !== 'handout') {
        DOM.readerBody.classList.remove('handout-mode', 'handout-light', 'handout-dark');
      }

      if (docType === 'handout') {
        this.renderHandoutContent(doc);
        return;
      }

      if (doc.content || doc.rawText) {
        UnifiedReader.renderBodyText(docType, doc.content || doc.rawText);
        return;
      }

      DOM.readerBody.innerHTML = '<div style="padding:3.5rem 1rem; text-align:center; color:var(--text-tertiary);">⏳ Загрузка содержимого...</div>';

      let folder = 'summaries';
      let filename = doc.file;
      if (docType === 'transcript') folder = 'transcripts';
      else if (docType === 'feedback' || docType === 'npc-feedback') folder = 'feedbacks';

      fetch('./' + folder + '/' + encodeURIComponent(filename))
        .then(res => res.text())
        .then(text => {
          if (docType === 'transcript') doc.rawText = text;
          else doc.content = text;

          if (AppState.activeTab === 'reader' && AppState.reader.currentIndex === index && AppState.reader.docType === docType) {
            UnifiedReader.renderBodyText(docType, text);
          }
        })
        .catch(() => {
          DOM.readerBody.innerHTML = '<div style="padding:3.5rem 1rem; text-align:center; color:var(--text-tertiary);">Не удалось загрузить документ</div>';
        });
    },

    renderBodyText(docType, text) {
      if (docType === 'chapter') {
        DOM.readerBody.innerHTML = Utils.parseMarkdown(text);
      } else if (docType === 'transcript') {
        DOM.readerBody.innerHTML = Utils.formatTranscript(text, AppState.transcriptQuery);
      } else if (docType === 'feedback' || docType === 'npc-feedback') {
        const paragraphs = text.split(/\r?\n\s*\r?\n/).filter(Boolean);
        let bodyHtml = '';
        paragraphs.forEach(p => {
          let pText = Utils.escapeHtml(p.trim());
          pText = pText.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
          bodyHtml += '<p>' + pText.replace(/\n/g, '<br>') + '</p>';
        });
        DOM.readerBody.innerHTML = bodyHtml;
      }

      // Inject Player Annotations and Stickers
      setTimeout(() => {
        NotesUI.renderDocHighlights();
      }, 70);
    },

    renderPageSwitcher(doc) {
      if (!DOM.readerPageSwitcher || !DOM.readerPageTabs) return;
      if (!doc || !doc.pages || doc.pages.length <= 1) {
        DOM.readerPageSwitcher.style.display = 'none';
        return;
      }

      DOM.readerPageSwitcher.style.display = 'flex';
      DOM.readerPageTabs.innerHTML = '';

      doc.pages.forEach((page, pIdx) => {
        const btn = document.createElement('button');
        btn.className = 'reader-page-tab' + (pIdx === (AppState.reader.currentPageIndex || 0) ? ' active' : '');
        btn.textContent = `${pIdx + 1}. ${page.name || 'Часть ' + (pIdx + 1)}`;
        btn.addEventListener('click', () => {
          AppState.reader.currentPageIndex = pIdx;
          DOM.readerPageTabs.querySelectorAll('.reader-page-tab').forEach((b, i) => {
            b.classList.toggle('active', i === pIdx);
          });
          this.renderHandoutContent(doc);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        });
        DOM.readerPageTabs.appendChild(btn);
      });
    },

    renderHandoutContent(doc) {
      if (!doc || !doc.pages) return;
      const curIdx = AppState.reader.currentPageIndex || 0;
      const page = doc.pages[curIdx] || doc.pages[0];
      if (!page) return;

      let html = page.html || '<p>Содержимое страницы отсутствует</p>';

      const hasOuterWrap = html.includes('heather-letter') || 
                           html.includes('porto-inverno-letter') || 
                           html.includes('style="background') || 
                           html.includes('style="font-family');
      if (!hasOuterWrap) {
        if (doc.category === 'letters') {
          html = `<div class="noir-letter-wrap">${html}</div>`;
        } else {
          html = `<div class="vintage-doc-wrap">${html}</div>`;
        }
      }

      // Robust dark vs light document sheet detection
      const isDark = html.includes('#121212') || 
                     html.includes('#1a1917') || 
                     html.includes('rgb(25, 25, 25)') || 
                     html.includes('rgb(25,25,25)') ||
                     html.includes('noir-letter-wrap') ||
                     html.includes('heather-letter') ||
                     html.includes('porto-inverno-letter');

      if (DOM.readerBody) {
        DOM.readerBody.classList.remove('handout-light', 'handout-dark');
        DOM.readerBody.classList.add('handout-mode', isDark ? 'handout-dark' : 'handout-light');
      }

      const wrapperClass = isDark ? 'handout-sheet-dark' : 'handout-sheet-light';
      DOM.readerBody.innerHTML = `<div class="handout-sheet-wrapper ${wrapperClass}">${html}</div>`;
      setTimeout(() => {
        NotesUI.renderDocHighlights();
      }, 70);
    }
  };

  // =========================================================================
  // ANNOTATIONS & PLAYER NOTES SERVICE (GLOBAL REALTIME SSE + LOCAL CACHE)
  // =========================================================================
  const AnnotationsService = {
    storageKey: 'porto_player_notes_v1',
    topicUrl: 'https://ntfy.sh/cluebook_notes_7f3a9c2e5b1d4a80',
    cache: {}, // { [docKey]: [Note, Note, ...] }
    eventSource: null,
    deletedIdsKey: 'porto_deleted_note_ids_v1',

    getDeletedIds() {
      try {
        return JSON.parse(localStorage.getItem(this.deletedIdsKey)) || [];
      } catch (e) { return []; }
    },

    markDeleted(noteId) {
      const ids = this.getDeletedIds();
      if (!ids.includes(noteId)) {
        ids.push(noteId);
        localStorage.setItem(this.deletedIdsKey, JSON.stringify(ids.slice(-500)));
      }
    },

    init() {
      // 1. Load LocalStorage cache
      try {
        const local = localStorage.getItem(this.storageKey);
        if (local) {
          this.cache = JSON.parse(local) || {};
        }
      } catch (e) {
        console.warn('LocalStorage error:', e);
        this.cache = {};
      }

      // 2. Initial cloud catch-up
      this.syncFromCloud();

      // 3. Connect real-time Server-Sent Events stream (instant millisecond sync)
      this.connectRealtimeStream();
    },

    connectRealtimeStream() {
      try {
        if (typeof EventSource !== 'undefined') {
          if (this.eventSource) {
            try { this.eventSource.close(); } catch (e) {}
          }
          this.eventSource = new EventSource(this.topicUrl + '/sse');
          this.eventSource.onmessage = (event) => {
            try {
              const raw = JSON.parse(event.data);
              if (raw.event === 'message' && raw.message) {
                const payload = JSON.parse(raw.message);
                if (payload.action === 'add' && payload.data) {
                  this.applyRemoteNote(payload.data);
                } else if (payload.action === 'delete' && payload.data) {
                  this.applyRemoteDelete(payload.data.docKey, payload.data.id);
                }
              }
            } catch (e) {
              console.warn('SSE message parse error:', e);
            }
          };
          this.eventSource.onerror = () => {
            // Auto-reconnection handled natively by EventSource
          };
        }
      } catch (err) {
        console.warn('EventSource initialization error:', err);
      }
    },

    saveToLocal() {
      try {
        localStorage.setItem(this.storageKey, JSON.stringify(this.cache));
      } catch (e) {
        console.warn('Failed to save to localStorage:', e);
      }
    },

    getNotes(docKey) {
      return this.cache[docKey] || [];
    },

    getDocCount(docKey) {
      return (this.cache[docKey] || []).length;
    },

    getAllNotesFlat() {
      const all = [];
      Object.keys(this.cache).forEach(docKey => {
        (this.cache[docKey] || []).forEach(n => all.push(n));
      });
      return all;
    },

    async addNote(note) {
      if (!note.docKey) return null;
      if (!this.cache[note.docKey]) {
        this.cache[note.docKey] = [];
      }
      this.cache[note.docKey].push(note);
      this.saveToLocal();

      // Broadcast immediately across all devices
      this.broadcastAction('add', note);
      return note;
    },

    async removeNote(docKey, noteId) {
      this.markDeleted(noteId);
      if (!this.cache[docKey]) return false;
      const idx = this.cache[docKey].findIndex(n => n.id === noteId);
      if (idx !== -1) {
        this.cache[docKey].splice(idx, 1);
        this.saveToLocal();
        this.broadcastAction('delete', { docKey, id: noteId });
        return true;
      }
      return false;
    },

    broadcastAction(action, data) {
      try {
        fetch(this.topicUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain', 'Title': 'Porto Note', 'Tags': 'pushpin' },
          body: JSON.stringify({ action, data, time: Date.now() })
        }).catch(err => console.warn('Broadcast failed:', err));
      } catch (err) {
        console.warn('Broadcast exception:', err);
      }
    },

    applyRemoteNote(note) {
      if (!note || !note.docKey || !note.id) return;
      const deletedIds = new Set(this.getDeletedIds());
      if (deletedIds.has(note.id)) return;

      if (!this.cache[note.docKey]) this.cache[note.docKey] = [];
      const localIdx = this.cache[note.docKey].findIndex(n => n.id === note.id);
      if (localIdx === -1) {
        this.cache[note.docKey].push(note);
      } else {
        this.cache[note.docKey][localIdx] = { ...this.cache[note.docKey][localIdx], ...note };
      }

      this.saveToLocal();
      this.updateUIAfterSync();
    },

    applyRemoteDelete(docKey, noteId) {
      this.markDeleted(noteId);
      if (this.cache[docKey]) {
        this.cache[docKey] = this.cache[docKey].filter(n => n.id !== noteId);
        this.saveToLocal();
        this.updateUIAfterSync();
      }
    },

    async syncFromCloud() {
      try {
        const res = await fetch(this.topicUrl + '/json?poll=1&since=24h');
        if (res.ok) {
          const text = await res.text();
          const lines = text.trim().split('\n').filter(Boolean);
          const deletedIds = new Set(this.getDeletedIds());

          lines.forEach(l => {
            try {
              const raw = JSON.parse(l);
              if (raw.event === 'message' && raw.message) {
                const payload = JSON.parse(raw.message);
                if (payload.action === 'add' && payload.data && payload.data.id && !deletedIds.has(payload.data.id)) {
                  const note = payload.data;
                  if (!this.cache[note.docKey]) this.cache[note.docKey] = [];
                  const localIdx = this.cache[note.docKey].findIndex(n => n.id === note.id);
                  if (localIdx === -1) {
                    this.cache[note.docKey].push(note);
                  } else {
                    this.cache[note.docKey][localIdx] = { ...this.cache[note.docKey][localIdx], ...note };
                  }
                } else if (payload.action === 'delete' && payload.data && payload.data.id) {
                  this.markDeleted(payload.data.id);
                  if (this.cache[payload.data.docKey]) {
                    this.cache[payload.data.docKey] = this.cache[payload.data.docKey].filter(n => n.id !== payload.data.id);
                  }
                }
              }
            } catch (e) {}
          });

          // Clean local cache of deleted IDs
          Object.keys(this.cache).forEach(dk => {
            this.cache[dk] = this.cache[dk].filter(n => !deletedIds.has(n.id));
          });

          this.saveToLocal();
          this.updateUIAfterSync();
        }
      } catch (err) {
        console.warn('Sync from cloud failed, using offline cache:', err);
      }
    },

    updateUIAfterSync() {
      if (AppState.activeTab === 'reader') {
        NotesUI.renderDocHighlights();
        NotesUI.updateNotesBadge();
        NotesUI.updateDrawer();
      }
      if (AppState.activeTab === 'all-notes') {
        Grids.renderAllNotes();
      }
      if (AppState.activeTab === 'notebook') {
        Grids.renderNotebook();
      } else {
        Grids.updateNotebookBadge();
      }
      if (DOM.allNotesCount) {
        DOM.allNotesCount.textContent = this.getAllNotesFlat().length;
      }
    },

    fetchDocNotes(docKey) {
      this.syncFromCloud();
    }
  };

  // =========================================================================
  // NOTES UI & SELECTION CONTROLLER
  // =========================================================================
  const NotesUI = {
    pendingSelection: null,
    activePopoverNoteId: null,

    init() {
      AnnotationsService.init();

      // Selection Listener on document & readerBody
      document.addEventListener('selectionchange', () => this.handleSelectionChange());
      document.addEventListener('mouseup', () => this.handleSelectionChange());
      document.addEventListener('touchend', () => setTimeout(() => this.handleSelectionChange(), 120));

      // Click on floating selection pill
      if (DOM.btnCreateNoteFromSelection) {
        DOM.btnCreateNoteFromSelection.addEventListener('click', (e) => {
          e.stopPropagation();
          this.openCreateModalFromSelection();
        });
      }

      // Toolbar Notes button (opens drawer)
      if (DOM.btnNotes) {
        DOM.btnNotes.addEventListener('click', () => this.openDrawer());
      }

      // Drawer close & sync buttons
      if (DOM.btnCloseNotesDrawer) {
        DOM.btnCloseNotesDrawer.addEventListener('click', () => this.closeDrawer());
      }
      if (DOM.btnSyncNotes) {
        DOM.btnSyncNotes.addEventListener('click', async () => {
          DOM.btnSyncNotes.style.transform = 'rotate(360deg)';
          DOM.btnSyncNotes.style.transition = 'transform 0.5s ease';
          setTimeout(() => { DOM.btnSyncNotes.style.transform = 'none'; }, 600);
          Utils.showToast('⏳ Синхронизация с облаком...');
          await AnnotationsService.syncFromCloud();
          this.updateDrawer();
          this.renderDocHighlights();
          this.updateNotesBadge();
          Utils.showToast('✓ Заметки обновлены!');
        });
      }
      if (DOM.notesDrawerBackdrop) {
        DOM.notesDrawerBackdrop.addEventListener('click', () => this.closeDrawer());
      }

      // Modal close & cancel buttons
      if (DOM.btnCloseNoteModal) {
        DOM.btnCloseNoteModal.addEventListener('click', () => this.closeModal());
      }
      if (DOM.btnCancelNoteModal) {
        DOM.btnCancelNoteModal.addEventListener('click', () => this.closeModal());
      }
      if (DOM.noteModal) {
        DOM.noteModal.addEventListener('click', (e) => {
          if (e.target === DOM.noteModal) this.closeModal();
        });
      }

      // Author Chips click
      if (DOM.noteAuthorChips) {
        DOM.noteAuthorChips.querySelectorAll('.author-chip').forEach(chip => {
          chip.addEventListener('click', () => {
            DOM.noteAuthorChips.querySelectorAll('.author-chip').forEach(c => c.classList.remove('active'));
            chip.classList.add('active');
            const name = chip.getAttribute('data-name');
            if (DOM.noteAuthorInput && name) {
              DOM.noteAuthorInput.value = name;
              localStorage.setItem('porto_last_author', name);
            }
          });
        });
      }

      // Author Input change (remember last entered name)
      if (DOM.noteAuthorInput) {
        const lastAuthor = localStorage.getItem('porto_last_author');
        if (lastAuthor) DOM.noteAuthorInput.value = lastAuthor;
        DOM.noteAuthorInput.addEventListener('input', () => {
          localStorage.setItem('porto_last_author', DOM.noteAuthorInput.value);
        });
      }

      // Color Picker click
      if (DOM.noteColorPicker) {
        DOM.noteColorPicker.querySelectorAll('.color-opt').forEach(opt => {
          opt.addEventListener('click', () => {
            DOM.noteColorPicker.querySelectorAll('.color-opt').forEach(o => o.classList.remove('active'));
            opt.classList.add('active');
          });
        });
      }

      // Save Note Button
      if (DOM.btnSaveNote) {
        DOM.btnSaveNote.addEventListener('click', () => this.saveNoteFromModal());
      }

      // Add General Note Button in Drawer
      if (DOM.btnAddGeneralNote) {
        DOM.btnAddGeneralNote.addEventListener('click', () => {
          this.closeDrawer();
          this.openCreateModalGeneral();
        });
      }

      // Popover Delete Button
      if (DOM.popoverBtnDelete) {
        DOM.popoverBtnDelete.addEventListener('click', (e) => {
          e.stopPropagation();
          if (this.activePopoverNoteId) {
            this.deleteNote(this.activePopoverNoteId);
            this.hidePopover();
          }
        });
      }

      // Close Popover on clicks outside
      document.addEventListener('click', (e) => {
        if (DOM.notePopoverCard && DOM.notePopoverCard.style.display !== 'none') {
          if (!DOM.notePopoverCard.contains(e.target) && !e.target.closest('.player-note-highlight')) {
            this.hidePopover();
          }
        }
      });
    },

    getCurrentDocKey() {
      if (AppState.activeTab !== 'reader') return null;
      const { docType, currentIndex } = AppState.reader;
      let doc = null;
      if (docType === 'chapter') doc = DataStore.summaries[currentIndex];
      else if (docType === 'transcript') doc = DataStore.transcripts[currentIndex];
      else if (docType === 'feedback') doc = DataStore.feedbacks[currentIndex];
      else if (docType === 'npc-feedback') doc = DataStore.npcFeedbacks[currentIndex];
      else if (docType === 'handout') doc = (DataStore.handouts || [])[currentIndex];
      if (!doc) return null;
      return docType + ':' + (doc.id || doc.file || doc.title);
    },

    getCurrentDocTitle() {
      const { docType, currentIndex } = AppState.reader;
      let doc = null;
      if (docType === 'chapter') doc = DataStore.summaries[currentIndex];
      else if (docType === 'transcript') doc = DataStore.transcripts[currentIndex];
      else if (docType === 'feedback') doc = DataStore.feedbacks[currentIndex];
      else if (docType === 'npc-feedback') doc = DataStore.npcFeedbacks[currentIndex];
      else if (docType === 'handout') doc = (DataStore.handouts || [])[currentIndex];
      return doc ? doc.title : 'Документ';
    },

    handleSelectionChange() {
      if (AppState.activeTab !== 'reader') {
        this.hideSelectionPill();
        return;
      }

      const sel = window.getSelection();
      if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
        this.hideSelectionPill();
        return;
      }

      const text = sel.toString().trim();
      if (text.length < 2) {
        this.hideSelectionPill();
        return;
      }

      const range = sel.getRangeAt(0);
      const containerNode = range.commonAncestorContainer;
      const ancestor = containerNode.nodeType === 1 ? containerNode : containerNode.parentElement;
      const readerDoc = document.querySelector('.reader-doc') || DOM.viewReader;
      if (!readerDoc || !readerDoc.contains(ancestor)) {
        this.hideSelectionPill();
        return;
      }

      const rect = range.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) {
        this.hideSelectionPill();
        return;
      }

      this.pendingSelection = {
        text: text,
        rect: rect
      };

      this.showSelectionPill(rect);
    },

    showSelectionPill(rect) {
      if (!DOM.selectionPill) return;
      const top = rect.top + window.scrollY;
      const left = rect.left + rect.width / 2 + window.scrollX;
      DOM.selectionPill.style.top = top + 'px';
      DOM.selectionPill.style.left = left + 'px';
      DOM.selectionPill.style.display = 'flex';
    },

    hideSelectionPill() {
      if (DOM.selectionPill) {
        DOM.selectionPill.style.display = 'none';
      }
      this.pendingSelection = null;
    },

    openCreateModalFromSelection() {
      if (!this.pendingSelection || !this.pendingSelection.text) return;
      const quote = this.pendingSelection.text;
      this.hideSelectionPill();
      this.openModalWithQuote(quote);
    },

    openCreateModalGeneral() {
      this.openModalWithQuote('');
    },

    openModalWithQuote(quote) {
      if (!DOM.noteModal) return;
      if (quote) {
        DOM.noteQuotePreview.style.display = 'flex';
        DOM.noteQuoteText.textContent = '«' + quote + '»';
        DOM.noteQuoteText.setAttribute('data-full-quote', quote);
      } else {
        DOM.noteQuotePreview.style.display = 'none';
        DOM.noteQuoteText.removeAttribute('data-full-quote');
      }

      if (DOM.noteTextInput) DOM.noteTextInput.value = '';
      DOM.noteModal.style.display = 'flex';
      document.body.style.overflow = 'hidden';
      setTimeout(() => {
        if (DOM.noteTextInput) DOM.noteTextInput.focus({ preventScroll: true });
      }, 50);
    },

    closeModal() {
      if (DOM.noteModal) DOM.noteModal.style.display = 'none';
      document.body.style.overflow = '';
    },

    async saveNoteFromModal() {
      const docKey = this.getCurrentDocKey();
      if (!docKey) {
        Utils.showToast('Ошибка: документ не открыт');
        return;
      }

      const text = DOM.noteTextInput ? DOM.noteTextInput.value.trim() : '';
      if (!text) {
        Utils.showToast('Пожалуйста, введите текст заметки');
        if (DOM.noteTextInput) DOM.noteTextInput.focus();
        return;
      }

      let author = DOM.noteAuthorInput ? DOM.noteAuthorInput.value.trim() : 'Зритель';
      if (!author) author = 'Зритель';

      const checkedColor = DOM.noteColorPicker ? DOM.noteColorPicker.querySelector('input[name="noteColor"]:checked') : null;
      const color = checkedColor ? checkedColor.value : 'amber';

      const quote = DOM.noteQuoteText ? (DOM.noteQuoteText.getAttribute('data-full-quote') || '') : '';

      const note = {
        id: 'note_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6),
        docKey: docKey,
        docTitle: this.getCurrentDocTitle(),
        quote: quote,
        author: author,
        color: color,
        text: text,
        createdAt: new Date().toISOString()
      };

      await AnnotationsService.addNote(note);
      this.closeModal();
      Utils.showToast('📌 Заметка прикреплена!');

      this.renderDocHighlights();
      this.updateNotesBadge();
      this.updateDrawer();
      if (AppState.activeTab === 'all-notes') Grids.renderAllNotes();
      if (AppState.activeTab === 'notebook') Grids.renderNotebook();
      else Grids.updateNotebookBadge();
    },

    jumpToNoteDocument(note) {
      if (!note.docKey) return;
      const parts = note.docKey.split(':');
      const docType = parts[0];
      const docId = parts.slice(1).join(':');

      let list = [];
      if (docType === 'chapter') list = DataStore.summaries;
      else if (docType === 'transcript') list = DataStore.transcripts;
      else if (docType === 'feedback') list = DataStore.feedbacks;
      else if (docType === 'handout') list = DataStore.handouts || [];
      else if (docType === 'npc-feedback') list = DataStore.npcFeedbacks || [];

      const idx = list.findIndex(d => (d.id === docId || d.file === docId || d.title === docId));
      if (idx !== -1) {
        UnifiedReader.open(docType, idx, true);
        if (note.quote) {
          setTimeout(() => {
            const container = document.querySelector('.reader-doc') || DOM.readerBody;
            const mark = container ? container.querySelector(`.player-note-highlight[data-note-id="${note.id}"]`) : null;
            if (mark) {
              mark.scrollIntoView({ behavior: 'smooth', block: 'center' });
              mark.classList.add('active-note-target');
              setTimeout(() => mark.classList.remove('active-note-target'), 3600);
              this.showPopoverForHighlight(mark, note);
            }
          }, 350);
        }
      } else {
        Utils.showToast('Документ не найден в архиве');
      }
    },

    renderDocHighlights() {
      const docKey = this.getCurrentDocKey();
      if (!docKey) return;

      const notes = AnnotationsService.getNotes(docKey).filter(n => Boolean(n.quote));
      if (notes.length === 0) return;

      // Wrap text occurrences safely without corrupting HTML
      notes.forEach(note => {
        this.highlightQuoteInBody(note);
      });
    },

    highlightQuoteInBody(note) {
      if (!note.quote) return;
      const quoteClean = note.quote.trim();
      if (quoteClean.length < 2) return;

      const container = document.querySelector('.reader-doc') || DOM.readerBody;
      if (!container) return;

      // Check if already highlighted
      if (container.querySelector(`.player-note-highlight[data-note-id="${note.id}"]`)) return;

      const treeWalker = document.createTreeWalker(
        container,
        NodeFilter.SHOW_TEXT,
        {
          acceptNode(node) {
            if (!node.textContent.trim()) return NodeFilter.FILTER_REJECT;
            if (node.parentElement && (
              node.parentElement.closest('.player-note-highlight') ||
              node.parentElement.closest('.btn-copy-doc') ||
              node.parentElement.closest('.doc-nav-btn') ||
              node.parentElement.tagName === 'SCRIPT' ||
              node.parentElement.tagName === 'STYLE' ||
              node.parentElement.tagName === 'BUTTON'
            )) {
              return NodeFilter.FILTER_REJECT;
            }
            return NodeFilter.FILTER_ACCEPT;
          }
        }
      );

      let textNode = null;
      while ((textNode = treeWalker.nextNode())) {
        const idx = textNode.textContent.indexOf(quoteClean);
        if (idx !== -1) {
          try {
            const afterNode = textNode.splitText(idx + quoteClean.length);
            const targetNode = textNode.splitText(idx);

            const mark = document.createElement('mark');
            mark.className = `player-note-highlight note-color-${note.color || 'amber'}`;
            mark.setAttribute('data-note-id', note.id);
            mark.title = `Заметка от ${note.author}`;

            targetNode.parentNode.insertBefore(mark, targetNode);
            mark.appendChild(targetNode);

            const pin = document.createElement('span');
            pin.className = 'note-pin-badge';
            pin.textContent = '📌';
            mark.appendChild(pin);

            mark.addEventListener('click', (e) => {
              e.stopPropagation();
              this.showPopoverForHighlight(mark, note);
            });
            mark.addEventListener('mouseenter', (e) => {
              this.showPopoverForHighlight(mark, note);
            });
          } catch (e) {
            console.warn('Highlight injection skipped:', e);
          }
          break;
        }
      }
    },

    showPopoverForHighlight(markEl, note) {
      if (!DOM.notePopoverCard) return;
      this.activePopoverNoteId = note.id;

      // Set avatar icon
      let avatar = '👤';
      if (note.author.includes('Игрок') || note.author.includes('⚔️')) avatar = '⚔️';
      else if (note.author.includes('Мастер') || note.author.includes('🎭')) avatar = '🎭';
      else if (note.author.includes('Зритель') || note.author.includes('👀')) avatar = '👀';

      if (DOM.popoverAvatar) DOM.popoverAvatar.textContent = avatar;
      if (DOM.popoverAuthor) DOM.popoverAuthor.textContent = note.author;

      const dateStr = note.createdAt ? new Date(note.createdAt).toLocaleString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'Сегодня';
      if (DOM.popoverTime) DOM.popoverTime.textContent = dateStr;

      if (DOM.popoverQuote) {
        if (note.quote) {
          DOM.popoverQuote.style.display = 'block';
          DOM.popoverQuote.textContent = '«' + note.quote + '»';
        } else {
          DOM.popoverQuote.style.display = 'none';
        }
      }

      if (DOM.popoverBody) DOM.popoverBody.textContent = note.text;

      if (DOM.popoverBtnDelete) {
        DOM.popoverBtnDelete.style.display = AppState.isAdmin ? 'inline-block' : 'none';
      }

      // Position Popover
      const rect = markEl.getBoundingClientRect();
      const top = rect.bottom + window.scrollY;
      const left = rect.left + rect.width / 2 + window.scrollX;

      DOM.notePopoverCard.style.top = top + 'px';
      DOM.notePopoverCard.style.left = left + 'px';
      DOM.notePopoverCard.style.display = 'block';
    },

    hidePopover() {
      if (DOM.notePopoverCard) {
        DOM.notePopoverCard.style.display = 'none';
      }
      this.activePopoverNoteId = null;
    },

    updateNotesBadge() {
      const docKey = this.getCurrentDocKey();
      if (!docKey || !DOM.notesBadge) return;
      const count = AnnotationsService.getDocCount(docKey);
      DOM.notesBadge.textContent = count;
      DOM.notesBadge.style.display = count > 0 ? 'inline-flex' : 'none';
      if (DOM.notesDrawerCount) {
        DOM.notesDrawerCount.textContent = count + ' ' + Utils.pluralize(count, ['заметка', 'заметки', 'заметок']);
      }
      if (DOM.allNotesCount) {
        DOM.allNotesCount.textContent = AnnotationsService.getAllNotesFlat().length;
      }
    },

    openDrawer() {
      if (!DOM.notesDrawer) return;
      this.updateDrawer();
      DOM.notesDrawer.style.display = 'flex';
      if (DOM.notesDrawerBackdrop) DOM.notesDrawerBackdrop.style.display = 'block';
    },

    closeDrawer() {
      if (DOM.notesDrawer) DOM.notesDrawer.style.display = 'none';
      if (DOM.notesDrawerBackdrop) DOM.notesDrawerBackdrop.style.display = 'none';
    },

    updateDrawer() {
      const docKey = this.getCurrentDocKey();
      if (!docKey || !DOM.notesDrawerList) return;

      const notes = AnnotationsService.getNotes(docKey);
      this.updateNotesBadge();

      if (notes.length === 0) {
        DOM.notesDrawerList.innerHTML = `
          <div class="drawer-empty-state">
            <span style="font-size:2.5rem; display:block; margin-bottom:0.75rem;">📝</span>
            <strong>Заметок пока нет</strong>
            <p style="margin-top:0.4rem; color:var(--text-tertiary); font-size:0.82rem;">Выделите любую фразу в тексте или нажмите кнопку выше, чтобы оставить первую заметку!</p>
          </div>
        `;
        return;
      }

      DOM.notesDrawerList.innerHTML = '';
      notes.forEach(note => {
        const card = document.createElement('div');
        card.className = `drawer-note-card border-color-${note.color || 'amber'}`;

        const dateStr = note.createdAt ? new Date(note.createdAt).toLocaleString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';

        card.innerHTML = `
          <div class="drawer-note-header">
            <span class="drawer-note-author">${Utils.escapeHtml(note.author)}</span>
            <span class="drawer-note-time">${dateStr}</span>
          </div>
          ${note.quote ? `<div class="drawer-note-quote">«${Utils.escapeHtml(note.quote)}»</div>` : ''}
          <div class="drawer-note-text">${Utils.escapeHtml(note.text)}</div>
          <div class="drawer-note-actions">
            ${note.quote ? `<button class="btn-goto-quote" data-note-id="${note.id}">🎯 Найти в тексте</button>` : '<span></span>'}
            ${AppState.isAdmin ? `<button class="btn-delete-note" data-note-id="${note.id}">🗑️ Удалить</button>` : ''}
          </div>
        `;

        const gotoBtn = card.querySelector('.btn-goto-quote');
        if (gotoBtn) {
          gotoBtn.addEventListener('click', () => {
            this.closeDrawer();
            const container = document.querySelector('.reader-doc') || DOM.readerBody;
            const mark = container ? container.querySelector(`.player-note-highlight[data-note-id="${note.id}"]`) : null;
            if (mark) {
              mark.scrollIntoView({ behavior: 'smooth', block: 'center' });
              mark.classList.add('active-note-target');
              setTimeout(() => mark.classList.remove('active-note-target'), 3600);
              this.showPopoverForHighlight(mark, note);
            } else {
              Utils.showToast('Фраза находится в тексте');
            }
          });
        }

        const delBtn = card.querySelector('.btn-delete-note');
        if (delBtn) {
          delBtn.addEventListener('click', () => {
            this.deleteNote(note.id);
          });
        }

        DOM.notesDrawerList.appendChild(card);
      });
    },

    async deleteNote(noteId) {
      const docKey = this.getCurrentDocKey();
      if (!docKey) return;
      if (confirm('Удалить эту заметку?')) {
        await AnnotationsService.removeNote(docKey, noteId);
        Utils.showToast('Заметка удалена');
        
        // Remove mark element
        const container = document.querySelector('.reader-doc') || DOM.readerBody;
        const mark = container ? container.querySelector(`.player-note-highlight[data-note-id="${noteId}"]`) : null;
        if (mark) {
          const parent = mark.parentNode;
          while (mark.firstChild) {
            if (mark.firstChild.classList && mark.firstChild.classList.contains('note-pin-badge')) {
              mark.removeChild(mark.firstChild);
            } else {
              parent.insertBefore(mark.firstChild, mark);
            }
          }
          parent.removeChild(mark);
        }

        this.updateNotesBadge();
        this.updateDrawer();
        if (AppState.activeTab === 'all-notes') Grids.renderAllNotes();
        if (AppState.activeTab === 'notebook') Grids.renderNotebook();
        else Grids.updateNotebookBadge();
      }
    }
  };

  // NpcAuth Module: Password protection for ОС NPC (Code: 226180)
  const NpcAuth = {
    init() {
      this.updateUiState();

      if (DOM.btnOpenNpcAuthModal) {
        DOM.btnOpenNpcAuthModal.addEventListener('click', () => this.openModal());
      }
      if (DOM.btnCloseNpcAuthModal) {
        DOM.btnCloseNpcAuthModal.addEventListener('click', () => this.closeModal());
      }
      if (DOM.btnCancelNpcAuth) {
        DOM.btnCancelNpcAuth.addEventListener('click', () => this.closeModal());
      }
      if (DOM.npcAuthModal) {
        DOM.npcAuthModal.addEventListener('click', (e) => {
          if (e.target === DOM.npcAuthModal) this.closeModal();
        });
      }
      if (DOM.npcAuthForm) {
        DOM.npcAuthForm.addEventListener('submit', (e) => {
          e.preventDefault();
          this.submitPassword();
        });
      }
      if (DOM.btnRelockNpcOs) {
        DOM.btnRelockNpcOs.addEventListener('click', () => this.relock());
      }
      if (DOM.navNpcOs) {
        DOM.navNpcOs.addEventListener('click', (e) => {
          if (!AppState.isNpcOsUnlocked) {
            e.preventDefault();
            this.openModal();
          }
        });
      }
      if (DOM.btnNpcOsFilter) {
        DOM.btnNpcOsFilter.addEventListener('click', (e) => {
          e.preventDefault();
          Navigation.switchTab('npc-os');
          if (!AppState.isNpcOsUnlocked) {
            this.openModal();
          }
        });
      }
    },

    openModal() {
      if (DOM.npcAuthModal) {
        DOM.npcAuthModal.style.display = 'flex';
        if (DOM.npcPassInput) {
          DOM.npcPassInput.value = '';
          DOM.npcPassInput.style.borderColor = 'rgba(212, 175, 55, 0.4)';
          setTimeout(() => DOM.npcPassInput.focus(), 50);
        }
        if (DOM.npcAuthError) {
          DOM.npcAuthError.style.display = 'none';
        }
      }
    },

    closeModal() {
      if (DOM.npcAuthModal) DOM.npcAuthModal.style.display = 'none';
    },

    submitPassword() {
      const val = (DOM.npcPassInput ? DOM.npcPassInput.value : '').trim();
      if (val === '226180') {
        AppState.isNpcOsUnlocked = true;
        localStorage.setItem('porto_npc_os_unlocked', 'true');
        this.closeModal();
        this.updateUiState();
        Utils.showToast('🔓 Доступ к секретной папке «ОС NPC» разрешён!');
        if (AppState.activeTab !== 'npc-os') {
          Navigation.switchTab('npc-os');
        } else {
          Grids.renderNpcOs();
        }
      } else {
        if (DOM.npcAuthError) {
          DOM.npcAuthError.textContent = '⛔ Неверный код допуска. Доступ запрещен.';
          DOM.npcAuthError.style.display = 'block';
        }
        if (DOM.npcPassInput) {
          DOM.npcPassInput.style.borderColor = '#ff4d4d';
          DOM.npcPassInput.select();
        }
      }
    },

    relock() {
      AppState.isNpcOsUnlocked = false;
      localStorage.removeItem('porto_npc_os_unlocked');
      this.updateUiState();
      Utils.showToast('🔒 Папка «ОС NPC» заблокирована');
      if (AppState.activeTab === 'npc-os') {
        Grids.renderNpcOs();
      }
    },

    updateUiState() {
      const unlocked = AppState.isNpcOsUnlocked;
      const count = (DataStore.npcFeedbacks || []).length;
      
      if (DOM.npcOsIcon) DOM.npcOsIcon.textContent = unlocked ? '📂' : '🔒';
      if (DOM.npcOsBadge) {
        DOM.npcOsBadge.textContent = unlocked ? String(count) : 'LOCK';
        DOM.npcOsBadge.style.background = unlocked ? 'rgba(46, 196, 182, 0.3)' : 'rgba(193, 18, 31, 0.4)';
        DOM.npcOsBadge.style.borderColor = unlocked ? 'rgba(46, 196, 182, 0.5)' : 'rgba(212, 175, 55, 0.4)';
      }
      if (DOM.npcHeaderLockBadge) {
        DOM.npcHeaderLockBadge.textContent = unlocked ? '🔓 ДОСТУП РАЗРЕШЕН' : '🔒 ЗАСЕКРЕЧЕНО';
        DOM.npcHeaderLockBadge.style.color = unlocked ? '#2ec4b6' : '#d4af37';
        DOM.npcHeaderLockBadge.style.borderColor = unlocked ? 'rgba(46, 196, 182, 0.4)' : 'rgba(212, 175, 55, 0.4)';
      }
      if (DOM.btnRelockNpcOs) {
        DOM.btnRelockNpcOs.style.display = unlocked ? 'inline-block' : 'none';
      }
      if (DOM.npcOsLockedPlaceholder) {
        DOM.npcOsLockedPlaceholder.style.display = unlocked ? 'none' : 'block';
      }
      if (DOM.npcOsContentWrap) {
        DOM.npcOsContentWrap.style.display = unlocked ? 'block' : 'none';
      }
    }
  };

  // Character Dossier Modal
  const CharactersModal = {
    open(char, push = true) {
      if (!DOM.charModal) return;
      applyCharacterAvatar(DOM.modalAvatar, char);
      DOM.modalName.textContent = char.name;
      DOM.modalRole.textContent = char.role || 'Персонаж';

      let statusClass = 'status-alive';
      if (char.status === 'Погиб') statusClass = 'status-dead';
      else if (char.status === 'Пропал' || char.status === 'Ранен' || char.status === 'В бегах' || char.status === 'Неизвестно') statusClass = 'status-warn';

      DOM.modalStatus.textContent = char.status;
      DOM.modalStatus.className = 'status-pill ' + statusClass;
      DOM.modalFaction.textContent = char.faction;
      DOM.modalBio.textContent = char.bio || 'Данные засекречены.';

      if (char.relations) {
        DOM.modalRelationsWrap.style.display = 'block';
        DOM.modalRelationsList.innerHTML = '';
        const relArr = char.relations.split(/[,;]+/).map(s => s.trim()).filter(Boolean);
        relArr.forEach(relName => {
          const chip = document.createElement('span');
          chip.className = 'rel-chip';
          chip.textContent = relName;
          chip.addEventListener('click', (e) => {
            e.stopPropagation();
            const target = DataStore.characters.find(c => c.name.toLowerCase().includes(relName.toLowerCase()) || relName.toLowerCase().includes(c.name.toLowerCase()));
            if (target) CharactersModal.open(target, true);
            else Utils.showToast('Персонаж ' + relName + ' не найден');
          });
          DOM.modalRelationsList.appendChild(chip);
        });
      } else {
        DOM.modalRelationsWrap.style.display = 'none';
      }

      if (push) {
        history.pushState({ view: 'modal', charId: char.id }, '', '#char:' + char.id);
      }

      DOM.charModal.style.display = 'flex';
    },

    close(pop = true) {
      if (DOM.charModal) DOM.charModal.style.display = 'none';
      if (DOM.charModal) DOM.charModal.style.display = 'none';
      if (pop && window.location.hash.startsWith('#char:')) {
        if (window.history.length > 1) {
          window.history.back();
        } else {
          window.location.hash = '#' + AppState.activeTab;
        }
      }
    }
  };

  // =========================================================================
  // SWADE DICE ROLLER CONTROLLER
  // =========================================================================
  const DiceRoller = {
    storageKey: 'porto_dice_history_v2',
    state: {
      traitDie: 8, // 4, 6, 8, 10, 12
      wildCard: true,
      modifier: 0,
      lastRoll: null,
      history: []
    },

    init() {
      // Load history from localStorage
      try {
        const saved = localStorage.getItem(this.storageKey);
        if (saved) this.state.history = JSON.parse(saved) || [];
      } catch (e) {
        this.state.history = [];
      }

      this.bindEvents();
      this.updateFormulaPreview();
    },

    bindEvents() {
      // Trait Die Selector (d4, d6, d8, d10, d12)
      const traitGrid = document.querySelector('.dice-selector-grid');
      if (traitGrid) {
        traitGrid.addEventListener('click', (e) => {
          const btn = e.target.closest('.die-btn');
          if (!btn) return;
          traitGrid.querySelectorAll('.die-btn').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          this.state.traitDie = parseInt(btn.getAttribute('data-die'), 10) || 8;
          this.updateFormulaPreview();
        });
      }

      // Wild Card Toggle
      const wildToggle = document.getElementById('diceWildCardToggle');
      if (wildToggle) {
        wildToggle.addEventListener('change', (e) => {
          this.state.wildCard = e.target.checked;
          this.updateFormulaPreview();
        });
      }

      // Modifier Chips & Custom Input
      const modChips = document.getElementById('diceModChips');
      const modInput = document.getElementById('diceModInput');
      if (modChips) {
        modChips.addEventListener('click', (e) => {
          const btn = e.target.closest('.dice-chip');
          if (!btn) return;
          modChips.querySelectorAll('.dice-chip').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          const val = parseInt(btn.getAttribute('data-mod'), 10) || 0;
          this.state.modifier = val;
          if (modInput) modInput.value = val;
          this.updateFormulaPreview();
        });
      }
      if (modInput) {
        modInput.addEventListener('input', (e) => {
          const val = parseInt(e.target.value, 10) || 0;
          this.state.modifier = val;
          if (modChips) {
            modChips.querySelectorAll('.dice-chip').forEach(b => {
              b.classList.toggle('active', parseInt(b.getAttribute('data-mod'), 10) === val);
            });
          }
          this.updateFormulaPreview();
        });
      }

      // Execute Roll Button
      const rollBtn = document.getElementById('btnExecuteRoll');
      if (rollBtn) {
        rollBtn.addEventListener('click', () => this.executeRoll(false));
      }

      // Benny Reroll Button
      const bennyBtn = document.getElementById('btnExecuteBenny');
      if (bennyBtn) {
        bennyBtn.addEventListener('click', () => this.executeRoll(true));
      }

      // Clear History Button
      const clearHistBtn = document.getElementById('btnClearDiceHistory');
      if (clearHistBtn) {
        clearHistBtn.addEventListener('click', () => {
          this.state.history = [];
          try { localStorage.removeItem(this.storageKey); } catch (e) {}
          this.renderHistory();
          Utils.showToast('История бросков очищена');
        });
      }

      // Spacebar to roll when dice tab is active
      window.addEventListener('keydown', (e) => {
        if (AppState.activeTab === 'dice') {
          if (e.code === 'Space' && e.target.tagName !== 'INPUT' && e.target.tagName !== 'TEXTAREA') {
            e.preventDefault();
            this.executeRoll(false);
          }
        }
      });
    },

    getFormulaString() {
      const mod = this.state.modifier;
      const modStr = mod > 0 ? ` + ${mod}` : (mod < 0 ? ` - ${Math.abs(mod)}` : '');
      if (this.state.wildCard) {
        return `d${this.state.traitDie} + d6 (дикий)${modStr}`;
      }
      return `d${this.state.traitDie}${modStr}`;
    },

    updateFormulaPreview() {
      const hint = document.getElementById('diceFormulaHint');
      if (hint) hint.textContent = this.getFormulaString();
    },

    rollExplodingDie(sides) {
      const rolls = [];
      let total = 0;
      let val;
      do {
        val = Math.floor(Math.random() * sides) + 1;
        rolls.push(val);
        total += val;
      } while (val === sides);
      return { sides, rolls, total, aced: rolls.length > 1 };
    },

    executeRoll(isBenny = false) {
      // Visual feedback animation
      const rollBtn = document.getElementById('btnExecuteRoll');
      if (rollBtn) {
        rollBtn.classList.add('die-rolling');
        setTimeout(() => rollBtn.classList.remove('die-rolling'), 360);
      }

      const timestamp = new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

      const traitRoll = this.rollExplodingDie(this.state.traitDie);
      let wildRoll = null;
      if (this.state.wildCard) {
        wildRoll = this.rollExplodingDie(6);
      }

      // Critical Failure: Snake eyes (initial rolls are both 1)
      const isCritical = this.state.wildCard && traitRoll.rolls[0] === 1 && wildRoll.rolls[0] === 1;

      let chosenTotal = 0;
      let winner = 'trait';

      if (isCritical) {
        chosenTotal = 1;
        winner = 'none';
      } else if (!this.state.wildCard) {
        chosenTotal = traitRoll.total;
        winner = 'trait';
      } else if (traitRoll.total >= wildRoll.total) {
        chosenTotal = traitRoll.total;
        winner = 'trait';
      } else {
        chosenTotal = wildRoll.total;
        winner = 'wild';
      }

      const finalTotal = isCritical ? 1 : (chosenTotal + this.state.modifier);

      let verdictTitle = '';
      let verdictDesc = '';
      let badgeType = 'success';

      if (isCritical) {
        verdictTitle = '💀 КРИТИЧЕСКИЙ ПРОВАЛ';
        verdictDesc = 'Оба кубика показали 1 при первом броске (Snake Eyes)! Автоматический критический провал. Переброс за фишку невозможен.';
        badgeType = 'critical';
      } else {
        verdictTitle = `ВЫПАЛО: ${finalTotal}`;
        const winnerName = winner === 'trait' ? `кубик характеристики (d${this.state.traitDie})` : `Дикий кубик (d6)`;
        const winnerScore = winner === 'trait' ? traitRoll.total : wildRoll.total;
        
        let descParts = [`Победил ${winnerName}: <strong>${winnerScore}</strong>.`];
        if (this.state.modifier !== 0) {
          descParts.push(`Модификатор: <strong>${this.state.modifier > 0 ? '+' : ''}${this.state.modifier}</strong>.`);
        }
        
        const aces = [];
        if (traitRoll.aced) aces.push(`кубик d${this.state.traitDie} взорвался (${traitRoll.rolls.join('!') + '!'})`);
        if (wildRoll && wildRoll.aced) aces.push(`дикий d6 взорвался (${wildRoll.rolls.join('!') + '!'})`);
        if (aces.length > 0) {
          descParts.push(`💥 ${aces.join(', ')}.`);
        }

        descParts.push(`Итоговое значение: <strong>${finalTotal}</strong>.`);
        verdictDesc = descParts.join(' ');
        badgeType = (traitRoll.aced || (wildRoll && wildRoll.aced)) ? 'raise-epic' : 'raise';
      }

      const rollData = {
        id: 'roll_' + Date.now(),
        isBenny,
        timestamp,
        formula: this.getFormulaString(),
        traitDie: this.state.traitDie,
        traitRoll,
        wildCard: this.state.wildCard,
        wildRoll,
        winner,
        modifier: this.state.modifier,
        finalTotal,
        isCritical,
        verdictTitle,
        verdictDesc,
        badgeType
      };

      this.state.lastRoll = rollData;
      this.state.history.unshift(rollData);
      if (this.state.history.length > 30) this.state.history.pop();

      try {
        localStorage.setItem(this.storageKey, JSON.stringify(this.state.history));
      } catch (e) {}

      this.renderResult(rollData);
      this.renderHistory();

      // Show/hide Benny button
      const bennyBtn = document.getElementById('btnExecuteBenny');
      if (bennyBtn) {
        bennyBtn.style.display = isCritical ? 'none' : 'flex';
      }
    },

    renderResult(roll) {
      const placeholder = document.getElementById('dicePlaceholder');
      const container = document.getElementById('diceActiveResult');
      if (!container) return;

      if (placeholder) placeholder.style.display = 'none';
      container.style.display = 'block';

      const t = roll.traitRoll;
      const w = roll.wildRoll;
      const mod = roll.modifier;
      const winnerBase = roll.winner === 'trait' ? t.total : (roll.winner === 'wild' ? w.total : 1);

      container.innerHTML = `
        <div class="foundry-card">
          <div class="foundry-card-header">
            <span class="foundry-card-brand">
              <span>🎲</span>
              <span>РЕЗУЛЬТАТ БРОСКА${roll.isBenny ? ' (ФИШКА / BENNY)' : ''}</span>
            </span>
            <span class="foundry-card-time">${roll.timestamp}</span>
          </div>

          <div class="foundry-card-body">
            <div class="foundry-dice-grid">
              <!-- Trait Die Box -->
              <div class="foundry-die-box ${roll.winner === 'trait' ? 'winner' : (roll.winner === 'wild' ? 'loser' : '')}">
                ${roll.winner === 'trait' ? '<span class="die-winner-badge">★ ВЫБРАН</span>' : ''}
                <span class="die-box-tag">Кубик характеристики (d${roll.traitDie})</span>
                <span class="die-box-total">${t.total}</span>
                <div class="die-box-steps">
                  ${t.rolls.map((r) => `<span class="die-step-num ${r === roll.traitDie ? 'aced' : ''}">${r}${r === roll.traitDie ? '!' : ''}</span>`).join(' + ')}
                </div>
              </div>

              <!-- Wild Die Box -->
              ${roll.wildCard ? `
                <div class="foundry-die-box ${roll.winner === 'wild' ? 'winner' : (roll.winner === 'trait' ? 'loser' : '')}">
                  ${roll.winner === 'wild' ? '<span class="die-winner-badge">★ ВЫБРАН</span>' : ''}
                  <span class="die-box-tag wild">Дикий кубик (d6)</span>
                  <span class="die-box-total">${w.total}</span>
                  <div class="die-box-steps">
                    ${w.rolls.map((r) => `<span class="die-step-num ${r === 6 ? 'aced' : ''}">${r}${r === 6 ? '!' : ''}</span>`).join(' + ')}
                  </div>
                </div>
              ` : `
                <div class="foundry-die-box loser" style="justify-content:center; text-align:center;">
                  <span class="die-box-tag">Дикий кубик</span>
                  <span style="color:var(--text-tertiary); font-size:0.85rem;">Отключен</span>
                </div>
              `}
            </div>

            <!-- Calculation Line -->
            <div class="foundry-calc-line">
              <span>Базовый результат: <strong>${winnerBase}</strong></span>
              ${mod !== 0 ? `<span>${mod > 0 ? '+' : '−'} Модификатор: <strong>${Math.abs(mod)}</strong></span>` : ''}
              <span>= Итоговое значение: <strong>${roll.finalTotal}</strong></span>
            </div>

            <!-- Outcome Message Banner -->
            <div class="foundry-outcome-banner ${roll.badgeType}">
              <div class="outcome-title">${roll.verdictTitle}</div>
              <div class="outcome-desc">${roll.verdictDesc}</div>
            </div>

            <!-- Actions Footer -->
            <div class="foundry-card-actions">
              <button type="button" class="btn-foundry-copy" id="btnCopyRollText" style="width: 100%; justify-content: center;">
                <span>📋</span>
                <span>Скопировать результат</span>
              </button>
            </div>
          </div>
        </div>
      `;

      // Copy Handler
      const btnTxt = container.querySelector('#btnCopyRollText');
      if (btnTxt) {
        btnTxt.addEventListener('click', () => {
          const plainDesc = roll.verdictDesc.replace(/<[^>]*>/g, '');
          const text = `[SWADE] ${roll.formula} ➔ ${roll.finalTotal} (${plainDesc})`;
          navigator.clipboard.writeText(text).then(() => {
            Utils.showToast('✓ Результат броска скопирован!');
          });
        });
      }
    },

    renderHistory() {
      const list = document.getElementById('diceHistoryList');
      if (!list) return;

      if (this.state.history.length === 0) {
        list.innerHTML = '<div class="history-empty-note">История пока пуста. Сделайте первый бросок!</div>';
        return;
      }

      list.innerHTML = this.state.history.map(item => `
        <div class="history-item-row">
          <div class="history-left">
            <span class="history-time">${item.timestamp}</span>
            <span class="history-formula">${Utils.escapeHtml(item.formula)}</span>
          </div>
          <div class="history-right">
            <span class="history-total" style="font-size:1.15rem; font-weight:800; color:var(--gold-accent);">${item.finalTotal}</span>
          </div>
        </div>
      `).join('');
    },

    render() {
      this.updateFormulaPreview();
      this.renderHistory();
      if (this.state.lastRoll) {
        this.renderResult(this.state.lastRoll);
      }
    }
  };

  // Setup Event Listeners (DRY & Encapsulated)
  function initEvents() {
    function openSidebar() {
      if (DOM.sidebar) DOM.sidebar.classList.add('open');
      if (DOM.sidebarBackdrop) DOM.sidebarBackdrop.classList.add('visible');
    }

    function closeSidebar() {
      if (DOM.sidebar) DOM.sidebar.classList.remove('open');
      if (DOM.sidebarBackdrop) DOM.sidebarBackdrop.classList.remove('visible');
    }

    // Переключение вкладки из сайдбара: сначала запускаем анимацию закрытия меню,
    // а рендер новой вкладки (особенно тяжёлой доски) откладываем, чтобы он не
    // накладывался на анимацию и не задерживал её первый кадр. Одного rAF мало:
    // его колбэк выполняется до отрисовки кадра, поэтому тяжёлый рендер всё равно
    // задержит старт анимации. За 140 мс сайдбар (transition .24s с быстрым
    // ease-out) визуально почти полностью уезжает.
    const NAV_CLOSE_DELAY_MS = 140;
    let pendingNavTimer = 0;
    function cancelPendingNav() {
      if (!pendingNavTimer) return;
      clearTimeout(pendingNavTimer);
      pendingNavTimer = 0;
    }
    function navigateFromSidebar(tab) {
      const sidebarWasOpen = !!(DOM.sidebar && DOM.sidebar.classList.contains('open'));
      closeSidebar();
      cancelPendingNav();
      if (!sidebarWasOpen) {
        // Десктоп (сайдбар всегда видим) или меню уже закрыто — переключаем сразу.
        Navigation.switchTab(tab, true);
        return;
      }
      // Быстрые клики подряд: предыдущий отложенный переход отменяется, побеждает последний.
      pendingNavTimer = setTimeout(() => {
        pendingNavTimer = 0;
        Navigation.switchTab(tab, true);
      }, NAV_CLOSE_DELAY_MS);
    }

    // Navigation Links
    DOM.navLinks.forEach(link => {
      link.addEventListener('click', () => {
        const tab = link.getAttribute('data-tab');
        if (!tab) return; // обычные ссылки (например, на редактор) работают как ссылки
        navigateFromSidebar(tab);
      });
    });

    // Notebook button (заметки, оставленные на сайте)
    if (DOM.notebookBtn) {
      DOM.notebookBtn.addEventListener('click', () => {
        navigateFromSidebar('notebook');
      });
    }

    // Mobile Menu Toggles
    if (DOM.mobileMenuBtn) DOM.mobileMenuBtn.addEventListener('click', openSidebar);
    if (DOM.sidebarCloseBtn) DOM.sidebarCloseBtn.addEventListener('click', closeSidebar);
    if (DOM.sidebarBackdrop) DOM.sidebarBackdrop.addEventListener('click', closeSidebar);

    // Global Search & Admin Toggle (Password: 22618)
    if (DOM.appSearch) {
      DOM.appSearch.addEventListener('input', (e) => {
        AppState.searchQuery = e.target.value.toLowerCase().trim();
        if (AppState.activeTab === 'reader') {
          Navigation.switchTab(AppState.reader.sourceTab, true);
        } else if (AppState.activeTab === 'all-notes') {
          Grids.renderAllNotes();
        } else {
          Navigation.switchTab(AppState.activeTab, false);
        }
      });

      DOM.appSearch.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          const val = DOM.appSearch.value.trim();
          if (val === '226180') {
            e.preventDefault();
            AppState.isNpcOsUnlocked = true;
            localStorage.setItem('porto_npc_os_unlocked', 'true');
            DOM.appSearch.value = '';
            AppState.searchQuery = '';
            NpcAuth.updateUiState();
            Utils.showToast('🔓 Папка «ОС NPC» разблокирована кодом допуска');
            Navigation.switchTab('npc-os');
            return;
          }
          if (val === '22618') {
            e.preventDefault();
            AppState.isAdmin = !AppState.isAdmin;
            localStorage.setItem('porto_admin_mode', AppState.isAdmin ? 'true' : 'false');
            DOM.appSearch.value = '';
            AppState.searchQuery = '';
            Utils.showToast(AppState.isAdmin ? '👑 Режим Администратора ВКЛЮЧЕН (доступно удаление)' : '🔒 Режим Администратора ВЫКЛЮЧЕН');
            if (AppState.activeTab === 'all-notes') Grids.renderAllNotes();
            NotesUI.updateDrawer();
            return;
          }
        }
      });

      window.addEventListener('keydown', (e) => {
        if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
          e.preventDefault();
          DOM.appSearch.focus();
        } else if (e.key === 'Escape') {
          CharactersModal.close(true);
        }
      });
    }

    // Reading Progress
    window.addEventListener('scroll', () => {
      if (AppState.activeTab === 'reader' && DOM.progressBar) {
        const docHeight = document.documentElement.scrollHeight - window.innerHeight;
        const scrolled = (window.scrollY / (docHeight || 1)) * 100;
        DOM.progressBar.style.width = Math.min(100, Math.max(0, scrolled)) + '%';
      }
    });

    // Reader Navigation & Controls
    function handleReaderBack() {
      if (window.history.length > 1 && window.location.hash.startsWith('#reader:')) {
        window.history.back();
      } else {
        Navigation.switchTab(AppState.reader.sourceTab, true);
      }
    }

    DOM.btnBack.addEventListener('click', handleReaderBack);
    DOM.btnBackBottom.addEventListener('click', handleReaderBack);

    DOM.btnPrev.addEventListener('click', () => {
      if (AppState.reader.currentIndex > 0) {
        UnifiedReader.open(AppState.reader.docType, AppState.reader.currentIndex - 1, true);
      }
    });

    DOM.btnNext.addEventListener('click', () => {
      UnifiedReader.open(AppState.reader.docType, AppState.reader.currentIndex + 1, true);
    });

    DOM.btnContextSwitch.addEventListener('click', () => {
      const type = AppState.reader.docType;
      const idx = AppState.reader.currentIndex;
      if (type === 'chapter') {
        const chapter = DataStore.summaries[idx];
        const tIdx = DataStore.transcripts.findIndex(t => t.id === chapter.id);
        if (tIdx >= 0) UnifiedReader.open('transcript', tIdx, true);
        else Utils.showToast('Стенограмма не найдена');
      } else if (type === 'transcript') {
        const transcript = DataStore.transcripts[idx];
        const sIdx = DataStore.summaries.findIndex(s => s.id === transcript.id);
        if (sIdx >= 0) UnifiedReader.open('chapter', sIdx, true);
        else Utils.showToast('Саммари не найдено');
      }
    });

    DOM.btnCopy.addEventListener('click', () => {
      const type = AppState.reader.docType;
      const idx = AppState.reader.currentIndex;
      let text = '';
      if (type === 'chapter' && DataStore.summaries[idx]) text = DataStore.summaries[idx].content;
      else if (type === 'transcript' && DataStore.transcripts[idx]) text = DataStore.transcripts[idx].rawText;
      else if (type === 'feedback' && DataStore.feedbacks[idx]) text = DataStore.feedbacks[idx].content;
      else if (type === 'npc-feedback' && DataStore.npcFeedbacks[idx]) text = DataStore.npcFeedbacks[idx].content;
      else if (type === 'handout' && DataStore.handouts[idx]) {
        const h = DataStore.handouts[idx];
        const p = h.pages[AppState.reader.currentPageIndex || 0] || h.pages[0];
        text = p ? p.html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() : '';
      }

      if (text) {
        navigator.clipboard.writeText(text).then(() => Utils.showToast('✓ Текст скопирован в буфер!'));
      } else {
        Utils.showToast('Текст еще не загружен');
      }
    });

    // Transcript Query Filter inside reader
    DOM.readerFilterInput.addEventListener('input', (e) => {
      AppState.transcriptQuery = e.target.value.trim();
      const t = DataStore.transcripts[AppState.reader.currentIndex];
      if (t && t.rawText) {
        UnifiedReader.renderBodyText('transcript', t.rawText);
      }
    });

    // Font Family and Sizing Controls
    function setReaderFontSize(sizeRem) {
      AppState.reader.fontSize = Math.min(1.65, Math.max(0.8, Math.round(sizeRem * 100) / 100));
      document.documentElement.style.setProperty('--reader-size', AppState.reader.fontSize + 'rem');
      const percent = Math.round((AppState.reader.fontSize / 1.08) * 100);
      const disp = document.getElementById('fontSizeDisplay');
      if (disp) disp.textContent = percent + '%';
      localStorage.setItem('porto_font_size', AppState.reader.fontSize.toString());
    }

    function setReaderFontFamily(fam) {
      if (fam === 'serif') {
        document.documentElement.style.setProperty('--font-reader', 'var(--font-serif)');
        if (DOM.btnFontSerif) DOM.btnFontSerif.classList.add('active');
        if (DOM.btnFontSans) DOM.btnFontSans.classList.remove('active');
        localStorage.setItem('porto_font_family', 'serif');
      } else {
        document.documentElement.style.setProperty('--font-reader', 'var(--font-sans)');
        if (DOM.btnFontSans) DOM.btnFontSans.classList.add('active');
        if (DOM.btnFontSerif) DOM.btnFontSerif.classList.remove('active');
        localStorage.setItem('porto_font_family', 'sans');
      }
    }

    DOM.btnFontSerif.addEventListener('click', (e) => {
      e.preventDefault();
      setReaderFontFamily('serif');
    });

    DOM.btnFontSans.addEventListener('click', (e) => {
      e.preventDefault();
      setReaderFontFamily('sans');
    });

    DOM.btnSizePlus.addEventListener('click', (e) => {
      e.preventDefault();
      setReaderFontSize(AppState.reader.fontSize + 0.1);
      Utils.showToast('Размер текста: ' + Math.round((AppState.reader.fontSize / 1.08) * 100) + '%');
    });

    DOM.btnSizeMinus.addEventListener('click', (e) => {
      e.preventDefault();
      setReaderFontSize(AppState.reader.fontSize - 0.1);
      Utils.showToast('Размер текста: ' + Math.round((AppState.reader.fontSize / 1.08) * 100) + '%');
    });

    // Restore Font Preferences
    const savedFontSize = parseFloat(localStorage.getItem('porto_font_size'));
    if (savedFontSize && !isNaN(savedFontSize)) {
      setReaderFontSize(savedFontSize);
    }
    const savedFontFam = localStorage.getItem('porto_font_family');
    if (savedFontFam) {
      setReaderFontFamily(savedFontFam);
    }

    // Segmented Controls Helper (DRY)
    function setupSegmented(container, filterKey, renderFn) {
      if (!container) return;
      container.addEventListener('click', (e) => {
        if (e.target.classList.contains('segment-btn')) {
          container.querySelectorAll('.segment-btn').forEach(b => b.classList.remove('active'));
          e.target.classList.add('active');
          AppState.filters[filterKey] = e.target.getAttribute('data-filter') || e.target.getAttribute('data-char') || e.target.getAttribute('data-status') || e.target.getAttribute('data-faction') || e.target.getAttribute('data-author') || e.target.getAttribute('data-category');
          renderFn();
        }
      });
    }

    setupSegmented(DOM.storylineControls, 'storyline', Grids.renderGames);
    setupSegmented(DOM.transcriptStorylineControls, 'transcriptStoryline', Grids.renderTranscripts);
    setupSegmented(DOM.feedbackCharControls, 'feedbackChar', Grids.renderFeedbacks);
    setupSegmented(DOM.statusControls, 'charStatus', Grids.renderCharacters);
    setupSegmented(DOM.factionControls, 'charFaction', Grids.renderCharacters);
    setupSegmented(DOM.quotesStorylineControls, 'quotesStoryline', Grids.renderQuotes);
    setupSegmented(DOM.quotesAuthorControls, 'quotesAuthor', Grids.renderQuotes);
    setupSegmented(DOM.quotesCategoryControls, 'quotesCategory', Grids.renderQuotes);
    setupSegmented(DOM.allNotesAuthorControls, 'allNotesAuthor', Grids.renderAllNotes);

    // Quotes Back Button
    if (DOM.quotesBtnBack) {
      DOM.quotesBtnBack.addEventListener('click', (e) => {
        e.preventDefault();
        AppState.quotesSelectedSession = null;
        history.pushState({ view: 'tab', tab: 'quotes' }, '', '#quotes');
        Grids.renderQuotes();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }

    // Interactive Markdown Links in Reader
    if (DOM.readerBody) {
      DOM.readerBody.addEventListener('click', (e) => {
        // Inline ClueBook links: [[qnmention:...]] / @UUID[...] / {"type":"Item","uuid":...}
        const cbLink = e.target.closest('a.cb-inline-link');
        if (cbLink) {
          e.preventDefault();
          const linkedEntryId = cbLink.getAttribute('data-cluebook-entry');
          const linkedUuid = cbLink.getAttribute('data-foundry-uuid');
          if (linkedEntryId) {
            const entry = (BoardView.getEntries() || []).find((entry) => entry.id === linkedEntryId);
            if (!entry) {
              Utils.showToast('Карточка ClueBook не найдена в публичном архиве');
              return;
            }
            if (entry.tab === 'gallery') {
              GalleryView.openById(entry.id);
              return;
            }
            if (entry.tab === 'npc') {
              const char = (DataStore.characters || []).find((c) => c.cluebookId === entry.id);
              if (char) {
                Navigation.switchTab('characters', false);
                CharactersModal.open(char, true);
              } else {
                Utils.showToast('Персонаж не найден в публичном архиве');
              }
              return;
            }
            const idx = (DataStore.handouts || []).findIndex((h) => h.cluebookId === entry.id || h.id === entry.id);
            if (idx >= 0) UnifiedReader.open('handout', idx, true);
            else Utils.showToast('Материал не найден в публичном архиве');
            return;
          }
          if (linkedUuid) {
            const idx = (DataStore.handouts || []).findIndex((h) =>
              h.foundryUuid === linkedUuid || (Array.isArray(h.foundryAliases) && h.foundryAliases.includes(linkedUuid))
            );
            if (idx >= 0) UnifiedReader.open('handout', idx, true);
            else Utils.showToast('Документ Foundry ещё не синхронизирован на сайт — нажмите «Синхронизировать» в модуле');
            return;
          }
          return;
        }

        const link = e.target.closest('a.reader-link');
        if (!link) return;
        const href = decodeURIComponent(link.getAttribute('data-href') || link.getAttribute('href') || '');
        if (!href) return;

        if (href.startsWith('http://') || href.startsWith('https://')) {
          link.target = '_blank';
          return;
        }

        e.preventDefault();

        // 1. Check if it points to a chapter summary
        const summaryIdx = (DataStore.summaries || []).findIndex(s => s.id === cleanHref || s.id === href);
        if (summaryIdx !== -1) {
          UnifiedReader.open('chapter', summaryIdx, true);
          return;
        }

        // 3. Check if it points to a character modal
        const char = (DataStore.characters || []).find(c => c.id === cleanHref || c.name.toLowerCase() === cleanHref.toLowerCase());
        if (char) {
          CharactersModal.open(char, true);
          return;
        }
      });
      DOM.readerBody.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const cbLink = e.target.closest && e.target.closest('a.cb-inline-link');
        if (cbLink) {
          e.preventDefault();
          cbLink.click();
        }
      });
    }

    // NPC OS Auth init
    NpcAuth.init();

    // Modal
    DOM.modalClose.addEventListener('click', () => CharactersModal.close(true));
    DOM.charModal.addEventListener('click', (e) => {
      if (e.target === DOM.charModal) CharactersModal.close(true);
    });

    // Theme Switcher / Settings (внешний вид окна из официального ClueBook)
    const loadAppearance = () => {
      let saved = {};
      try { saved = JSON.parse(localStorage.getItem(APPEARANCE_STORAGE_KEY) || '{}') || {}; } catch (e) { saved = {}; }
      return {
        useCustomAccent: typeof saved.useCustomAccent === 'boolean' ? saved.useCustomAccent : DEFAULT_APPEARANCE.useCustomAccent,
        accent: normalizeHex(saved.accent),
        opacity: saved.opacity === undefined || saved.opacity === null ? DEFAULT_APPEARANCE.opacity : clampOpacity(saved.opacity),
        showTabBadges: typeof saved.showTabBadges === 'boolean' ? saved.showTabBadges : DEFAULT_APPEARANCE.showTabBadges
      };
    };
    const appearanceState = loadAppearance();
    const saveAppearance = () => {
      try { localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify(appearanceState)); } catch (err) {}
    };

    const storedTheme = localStorage.getItem('porto_theme');
    let personalThemeId = storedTheme && THEMES.some(t => t.id === storedTheme) ? storedTheme : DEFAULT_THEME_ID;

    const ACCENT_INLINE_PROPS = [
      '--accent', '--accent-soft', '--accent-hover',
      '--gold-accent', '--gold-soft', '--text-link',
      '--cb-modal-accent', '--cb-card-link', '--cb-doc-thesis-border',
      '--border-focus'
    ];
    const applyCustomAccent = () => {
      const rootStyle = document.documentElement.style;
      if (!appearanceState.useCustomAccent) {
        ACCENT_INLINE_PROPS.forEach(prop => rootStyle.removeProperty(prop));
        return;
      }
      const hex = normalizeHex(appearanceState.accent);
      const { r, g, b } = hexToRgb(hex);
      rootStyle.setProperty('--accent', hex);
      rootStyle.setProperty('--accent-soft', `rgba(${r}, ${g}, ${b}, 0.2)`);
      rootStyle.setProperty('--accent-hover', lightenHex(hex, 10));
      rootStyle.setProperty('--gold-accent', hex);
      rootStyle.setProperty('--gold-soft', `rgba(${r}, ${g}, ${b}, 0.14)`);
      rootStyle.setProperty('--text-link', hex);
      rootStyle.setProperty('--cb-modal-accent', hex);
      rootStyle.setProperty('--cb-card-link', hex);
      rootStyle.setProperty('--cb-doc-thesis-border', hex);
      rootStyle.setProperty('--border-focus', `rgba(${r}, ${g}, ${b}, 0.45)`);
    };

    const applyEffectiveTheme = () => {
      const theme = getTheme(personalThemeId);
      document.documentElement.setAttribute('data-theme', theme.id);
      if (DOM.sidebarThemeLabel) DOM.sidebarThemeLabel.textContent = theme.name;
      if (DOM.themePickerGrid) {
        DOM.themePickerGrid.querySelectorAll('.theme-card').forEach(card => {
          const id = card.getAttribute('data-theme-id');
          const selected = id === theme.id;
          card.classList.toggle('is-selected', selected);
          card.setAttribute('aria-pressed', selected ? 'true' : 'false');
        });
      }
      // Inline-переменные акцента не должны сбрасываться при смене темы
      applyCustomAccent();
    };

    const applyOpacity = () => {
      const pct = clampOpacity(appearanceState.opacity);
      const root = document.documentElement;
      root.style.setProperty('--cb-bg-opacity', (pct / 100).toFixed(2));
      root.setAttribute('data-bg-opacity', String(pct));
      if (DOM.appearanceOpacity) {
        DOM.appearanceOpacity.value = String(pct);
        DOM.appearanceOpacity.style.setProperty('--range-fill', `${(((pct - 40) / 60) * 100).toFixed(1)}%`);
      }
      if (DOM.appearanceOpacityValue) DOM.appearanceOpacityValue.textContent = `${pct}%`;
    };

    const applyTabBadges = () => {
      document.documentElement.classList.toggle('hide-tab-badges', appearanceState.showTabBadges === false);
    };

    const syncAppearanceControls = () => {
      if (DOM.appearanceUseCustomAccent) DOM.appearanceUseCustomAccent.checked = appearanceState.useCustomAccent;
      if (DOM.appearanceAccent) {
        DOM.appearanceAccent.value = appearanceState.accent;
        DOM.appearanceAccent.disabled = !appearanceState.useCustomAccent;
      }
      if (DOM.appearanceAccentRow) DOM.appearanceAccentRow.classList.toggle('is-disabled', !appearanceState.useCustomAccent);
      if (DOM.appearanceShowTabBadges) DOM.appearanceShowTabBadges.checked = appearanceState.showTabBadges;
    };

    const applyAppearance = () => {
      syncAppearanceControls();
      applyEffectiveTheme();
      applyOpacity();
      applyTabBadges();
    };

    const renderThemePicker = () => {
      if (!DOM.themePickerGrid) return;
      DOM.themePickerGrid.innerHTML = THEMES.map(theme => {
        const p = theme.preview;
        const canvasStyle = theme.texture
          ? `background-image:linear-gradient(rgba(8,8,8,.25),rgba(8,8,8,.4)),url('${theme.texture}');background-size:cover;background-position:center;`
          : `background:${p.bg};`;
        return `
          <button type="button" class="theme-card" data-theme-id="${theme.id}" aria-pressed="false">
            <span class="theme-swatch" style="background:${p.bg};border-color:${p.border};">
              <span class="theme-swatch-sidebar" style="background:${p.sidebar};"></span>
              <span class="theme-swatch-canvas" style="${canvasStyle}">
                <span class="theme-swatch-note" style="background:${p.card};"></span>
                <span class="theme-swatch-note secondary" style="background:${p.card2};"></span>
              </span>
              <span class="theme-swatch-accent" style="background:${p.accent};"></span>
            </span>
            <span class="theme-card-meta">
              <span class="theme-card-name" style="font-family:${Utils.escapeHtml(theme.fontDisplay || 'inherit')};">${theme.icon ? `<img class="theme-card-ico" src="${Utils.escapeHtml(theme.icon)}" alt="">` : ''}${Utils.escapeHtml(theme.name)}</span>
              <span class="theme-card-desc" style="font-family:${Utils.escapeHtml(theme.fontBody || 'inherit')};">${Utils.escapeHtml(theme.description)}</span>
            </span>
            <span class="theme-card-check" aria-hidden="true">✓</span>
          </button>`;
      }).join('');
    };

    const openSettingsModal = () => {
      if (!DOM.settingsModal) return;
      DOM.settingsModal.style.display = 'flex';
    };
    const closeSettingsModal = () => {
      if (!DOM.settingsModal) return;
      DOM.settingsModal.style.display = 'none';
    };

    renderThemePicker();
    applyAppearance();

    if (DOM.themePickerGrid) {
      DOM.themePickerGrid.addEventListener('click', (e) => {
        const card = e.target.closest('.theme-card');
        if (!card) return;
        const themeId = card.getAttribute('data-theme-id');
        if (!themeId || !THEMES.some(t => t.id === themeId)) return;
        personalThemeId = themeId;
        try { localStorage.setItem('porto_theme', personalThemeId); } catch (err) {}
        applyEffectiveTheme();
      });
    }
    if (DOM.settingsModal) {
      const onAppearanceInput = (e) => {
        const input = e.target && e.target.closest ? e.target.closest('[data-appearance]') : null;
        if (!input) return;
        const key = input.getAttribute('data-appearance');
        if (key === 'useCustomAccent' || key === 'showTabBadges') {
          appearanceState[key] = !!input.checked;
        } else if (key === 'accent') {
          appearanceState.accent = normalizeHex(input.value);
        } else if (key === 'opacity') {
          appearanceState.opacity = clampOpacity(input.value);
        } else {
          return;
        }
        saveAppearance();
        applyAppearance();
      };
      DOM.settingsModal.addEventListener('input', onAppearanceInput);
      DOM.settingsModal.addEventListener('change', onAppearanceInput);
    }
    if (DOM.settingsOpenBtn) DOM.settingsOpenBtn.addEventListener('click', openSettingsModal);
    if (DOM.settingsCloseBtn) DOM.settingsCloseBtn.addEventListener('click', closeSettingsModal);
    if (DOM.settingsModal) {
      DOM.settingsModal.addEventListener('click', (e) => {
        if (e.target === DOM.settingsModal) closeSettingsModal();
      });
    }
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && DOM.settingsModal && DOM.settingsModal.style.display === 'flex') {
        closeSettingsModal();
      }
    });

    // Интеграции (секция настроек из официального ClueBook)
    const loadIntegrations = () => {
      let saved = {};
      try { saved = JSON.parse(localStorage.getItem(INTEGRATIONS_STORAGE_KEY) || '{}') || {}; } catch (e) { saved = {}; }
      const state = {};
      INTEGRATIONS_DEFS.forEach(def => {
        state[def.key] = saved[def.key] === undefined ? def.default : !!saved[def.key];
      });
      return state;
    };
    const integrationState = loadIntegrations();
    const applyIntegrationEffects = () => {
      document.documentElement.classList.toggle('int-hide-board-links', integrationState.boardShowExplicitLinks === false);
      document.documentElement.classList.toggle('int-no-photo-tilt', integrationState.enablePhotoTilt === false);
    };
    const renderIntegrations = () => {
      if (!DOM.integrationsList) return;
      DOM.integrationsList.innerHTML = INTEGRATIONS_DEFS.map(def => `
        <label class="integration-row">
          <span class="integration-label">${Utils.escapeHtml(def.label)}</span>
          <span class="integration-toggle">
            <input type="checkbox" data-integration="${def.key}" ${integrationState[def.key] ? 'checked' : ''}>
            <span class="integration-slider"></span>
          </span>
        </label>`).join('');
    };
    renderIntegrations();
    applyIntegrationEffects();
    if (DOM.integrationsList) {
      DOM.integrationsList.addEventListener('change', (e) => {
        const input = e.target.closest('input[data-integration]');
        if (!input) return;
        integrationState[input.getAttribute('data-integration')] = input.checked;
        try { localStorage.setItem(INTEGRATIONS_STORAGE_KEY, JSON.stringify(integrationState)); } catch (err) {}
        applyIntegrationEffects();
      });
    }

    // Native Browser / Mobile Gesture "Back" Navigation Listener
    window.addEventListener('popstate', (e) => {
      // Кнопка «Назад» отменяет ещё не выполненный переход из меню.
      cancelPendingNav();
      if (DOM.sidebar && DOM.sidebar.classList.contains('open')) {
        closeSidebar();
      }

      const hash = window.location.hash.replace(/^#/, '');

      // Handle Modal State
      if (!hash.startsWith('char:') && DOM.charModal && DOM.charModal.style.display === 'flex') {
        CharactersModal.close(false);
      }

      if (e.state && e.state.view) {
        if (e.state.view === 'tab') {
          if (e.state.tab === 'quotes') AppState.quotesSelectedSession = null;
          Navigation.switchTab(e.state.tab, false);
        } else if (e.state.view === 'quotes-detail') {
          AppState.quotesSelectedSession = e.state.sessionId;
          Navigation.switchTab('quotes', false);
        } else if (e.state.view === 'reader') {
          UnifiedReader.open(e.state.docType, e.state.index, false);
        } else if (e.state.view === 'modal') {
          const char = DataStore.characters.find(c => c.id === e.state.charId);
          if (char) CharactersModal.open(char, false);
        }
      } else {
        restoreFromHash(hash);
      }
    });

    // Initialize Notes & Annotations Controller
    NotesUI.init();
    Grids.updateNotebookBadge();
    if (DOM.allNotesCount) DOM.allNotesCount.textContent = AnnotationsService.getAllNotesFlat().length;


    // Initialize ClueBook Board & Gallery
    BoardView.init();
    GalleryView.init();
    EntryCards.initMasonry();
  }

  function restoreFromHash(hash) {
    if (hash.startsWith('quotes:')) {
      const sessionId = decodeURIComponent(hash.replace('quotes:', ''));
      AppState.quotesSelectedSession = sessionId;
      Navigation.switchTab('quotes', false);
    } else if (hash.startsWith('reader:')) {
      const parts = hash.split(':');
      const docType = parts[1];
      const idx = parseInt(parts[2] || '0', 10);
      UnifiedReader.open(docType, idx, false);
    } else if (hash.startsWith('char:')) {
      const charId = hash.replace('char:', '');
      const char = DataStore.characters.find(c => c.id === charId);
      if (char) {
        Navigation.switchTab('characters', false);
        CharactersModal.open(char, false);
      } else {
        Navigation.switchTab('notes', false);
      }
    } else if (hash === 'handouts' || hash === 'all-notes') {
      // Старые ссылки на объединённый раздел «Материалы» и «Заметки на полях» ведут в «Заметки»
      Navigation.switchTab('notes', false);
    } else if (hash && ['games', 'transcripts', 'quotes', 'notes', 'locations', 'quests', 'timeline', 'docs', 'board', 'gallery', 'player-notes', 'characters', 'npc-os', 'notebook'].includes(hash)) {
      if (hash === 'quotes') AppState.quotesSelectedSession = null;
      Navigation.switchTab(hash, false);
    } else {
      Navigation.switchTab('notes', false);
    }
  }

  // Update counts
  if (DOM.gamesCount) DOM.gamesCount.textContent = DataStore.summaries.length;
  if (DOM.transcriptsCount) DOM.transcriptsCount.textContent = DataStore.transcripts.length;
  if (DOM.feedbacksCount) DOM.feedbacksCount.textContent = DataStore.feedbacks.length;
  if (DOM.charsCount) DOM.charsCount.textContent = DataStore.characters.length;
  for (const cfg of Object.values(HANDOUT_TABS)) {
    const countEl = document.getElementById(cfg.tab + 'Count');
    if (countEl) countEl.textContent = (DataStore.handouts || []).filter(h => h.category === cfg.category).length;
  }
  if (DOM.allNotesCount) DOM.allNotesCount.textContent = AnnotationsService.getAllNotesFlat().length;
  const cbEntries = (DataStore.cluebook && DataStore.cluebook.entries) || [];
  const boardCountEl = document.getElementById('boardCount');
  if (boardCountEl) boardCountEl.textContent = cbEntries.filter((e) => e.onBoard).length;
  const galleryCountEl = document.getElementById('galleryCount');
  if (galleryCountEl) galleryCountEl.textContent = cbEntries.filter((e) => e.tab === 'gallery').length;
  if (DOM.quotesCount) {
    const totalQuotesAll = (DataStore.quotes || []).reduce((sum, q) => sum + (q.totalQuotesCount || 0), 0);
    DOM.quotesCount.textContent = totalQuotesAll;
  }

  // Initialize
  initEvents();
  const initialHash = window.location.hash.replace(/^#/, '');
  restoreFromHash(initialHash);
})();

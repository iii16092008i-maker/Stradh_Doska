#!/usr/bin/env node
/**
 * Импорт экспорта Foundry VTT «Cluebook» в формат данных ридера (PORTO_DATA).
 *
 * Использование:
 *   node import-cluebook.js <путь-к-cluebook.json>
 *
 * Что делает:
 *   - npc            -> characters (досье)
 *   - notes          -> handouts / категория «Заметки»
 *   - locations      -> handouts / категория «Локации»
 *   - quests         -> handouts / категория «Задания»
 *   - timeline       -> handouts / категория «Хронология»
 *   - foundryDocs    -> handouts / категория «Документы» (предметы и журналы Foundry)
 *   - links          -> relations у персонажей и «Связанные записи» в материалах
 *   - gallery, pins, labels — для доски и галереи (см. cluebook в PORTO_DATA)
 *
 * Внутренние ссылки заметок переносятся как кликабельные:
 *   [[qnmention:ID:Name]]{Подпись}   -> ссылка на карточку ClueBook
 *   @UUID[Item.xxx]{Подпись}          -> ссылка на предмет/документ Foundry
 *   {"type":"Item","uuid":"Item.xxx"} -> ссылка на предмет/документ Foundry
 *
 * Результат записывается в data.js. После импорта запустите: node build.js
 */
'use strict';

const fs = require('fs');
const path = require('path');

const inputPath = process.argv[2];
if (!inputPath) {
  console.error('Использование: node import-cluebook.js <путь-к-cluebook.json>');
  process.exit(1);
}

const raw = JSON.parse(fs.readFileSync(inputPath, 'utf8'));
const entries = Array.isArray(raw.entries) ? raw.entries : [];
const links = Array.isArray(raw.links) ? raw.links : [];
const foundryDocsRaw = Array.isArray(raw.foundryDocs) ? raw.foundryDocs : [];

// Исключения для внешних картинок, которые Foundry продолжает хранить как URL:
// на сайте они всегда заменяются на локальную копию в assets/cluebook/...
const IMAGE_URL_EXCEPTIONS = Object.freeze({
  'https://static.wikia.nocookie.net/alberons-mistake/images/8/87/Silas_Aldrebb_(2).jpg/revision/latest?cb=20180605031452': 'portraits/torgovets-bildred.webp'
});
const resolveImageRef = (value) => {
  const key = String(value ?? '').trim();
  return IMAGE_URL_EXCEPTIONS[key] || value;
};

// ---------------------------------------------------------------------------
// Утилиты
// ---------------------------------------------------------------------------
const esc = (s) => String(s ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

const decodeEntities = (s) => String(s ?? '')
  .replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&')
  .replace(/&lt;/gi, '<').replace(/&gt;/gi, '>')
  .replace(/&quot;/gi, '"').replace(/&#0*39;|&#x0*27;/gi, "'");

const norm = (s) => String(s ?? '').replace(/\r\n?/g, '\n').replace(/\u00a0/g, ' ').trim();
const truncate = (s, n) => {
  const t = String(s ?? '');
  return t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t;
};

const foundryNameByUuid = new Map();
for (const d of foundryDocsRaw) {
  if (!d || !d.name) continue;
  for (const u of [d.uuid, d.requestedUuid]) {
    if (u) foundryNameByUuid.set(u, d.name);
  }
}

const MENTION_RE = /\[\[qnmention:([^:\]]+):([^\]]+)\]\](?:\{([^}]*)\})?/g;
const UUID_RE = /@UUID\[([^\]\s]+)\](?:\{([^}]*)\})?/g;
const FOUNDRY_TYPE_RE = /@(Actor|Item|JournalEntry|JournalEntryPage|Scene|RollTable|Cards|Macro|Playlist)\[([^\]\s]+)\](?:\{([^}]*)\})?/g;
const JSON_UUID_RE = /\{\s*"type"\s*:\s*"([^"]+)"\s*,\s*"uuid"\s*:\s*"([^"]+)"\s*\}/g;
const JSON_UUID_RE2 = /\{\s*"uuid"\s*:\s*"([^"]+)"\s*,\s*"type"\s*:\s*"([^"]+)"\s*\}/g;

const uuidFallbackLabel = (uuid) => {
  const parts = String(uuid || '').split('.');
  return foundryNameByUuid.get(uuid) || parts[parts.length - 1] || 'Документ Foundry';
};

function linksToPlainText(value) {
  let s = String(value ?? '');
  s = s.replace(MENTION_RE, (m, id, name, custom) => (custom && custom.trim()) || name || id || '');
  s = s.replace(UUID_RE, (m, uuid, label) => (label && label.trim()) || uuidFallbackLabel(uuid));
  s = s.replace(FOUNDRY_TYPE_RE, (m, type, uuid, label) => (label && label.trim()) || uuidFallbackLabel(uuid));
  s = s.replace(JSON_UUID_RE, (m, type, uuid) => uuidFallbackLabel(uuid));
  s = s.replace(JSON_UUID_RE2, (m, uuid, type) => uuidFallbackLabel(uuid));
  return s;
}

function stripSecrets(value) {
  return String(value ?? '')
    .replace(/<section\s+class=["']secret["'][^>]*>[\s\S]*?<\/section>/gi, '')
    .replace(/\[\[gm[\s\S]*?\]\]/gi, '')
    .replace(/\[\[\/gm[\s\S]*?\]\]/gi, '');
}

function htmlToPlain(value) {
  return String(value ?? '')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h[1-6]|tr|blockquote)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<').replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"').replace(/&#0*39;|&#x0*27;/gi, "'")
    .replace(/[ \t]+\n/g, '\n')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

// Полный текст записи без разметки и Foundry-ссылок (для заголовков, сниппетов, поиска)
function plainText(value) {
  return htmlToPlain(linksToPlainText(stripSecrets(norm(value))));
}
const oneLine = (value) => plainText(value).replace(/\s*\n\s*/g, ' ').replace(/\s{2,}/g, ' ').trim();
const cleanName = (value) => oneLine(value);
const firstLine = (value) => plainText(value).split('\n').map((l) => l.trim()).find(Boolean) || '';
const stripFoundry = (value) => plainText(value);

// ---------------------------------------------------------------------------
// Ссылки внутри текста: [[qnmention:...]], @UUID[...], {"type":"Item",...}
// ---------------------------------------------------------------------------
function tokenizeLinks(rawValue) {
  const tokens = [];
  const placeholder = (html) => {
    const idx = tokens.length;
    tokens.push(html);
    return `\u0001CBLINK${idx}\u0001`;
  };
  let s = String(rawValue ?? '');

  // Foundry-enriched content links: <a class="content-link" data-uuid="Item.xxx">…</a>
  s = s.replace(/<a\b[^>]*\bdata-uuid\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi, (match, uuid, inner) => {
    const text = plainText(inner) || uuidFallbackLabel(uuid);
    return placeholder(`<a class="cb-inline-link" data-foundry-uuid="${esc(uuid)}" title="${esc(text)}" role="link" tabindex="0">${esc(text)}</a>`);
  });

  s = s.replace(MENTION_RE, (match, id, name, custom) => {
    const label = (custom && custom.trim()) || name || id || 'Запись';
    return placeholder(`<a class="cb-inline-link" data-cluebook-entry="${esc(id)}" title="${esc(name || '')}" role="link" tabindex="0">${esc(label)}</a>`);
  });

  s = s.replace(UUID_RE, (match, uuid, label) => {
    const text = (label && label.trim()) || uuidFallbackLabel(uuid);
    return placeholder(`<a class="cb-inline-link" data-foundry-uuid="${esc(uuid)}" title="${esc(text)}" role="link" tabindex="0">${esc(text)}</a>`);
  });

  s = s.replace(FOUNDRY_TYPE_RE, (match, type, uuid, label) => {
    const fullUuid = uuid.includes('.') ? uuid : `${type}.${uuid}`;
    const text = (label && label.trim()) || uuidFallbackLabel(fullUuid);
    return placeholder(`<a class="cb-inline-link" data-foundry-uuid="${esc(fullUuid)}" title="${esc(text)}" role="link" tabindex="0">${esc(text)}</a>`);
  });

  s = s.replace(JSON_UUID_RE, (match, type, uuid) => {
    const text = uuidFallbackLabel(uuid);
    return placeholder(`<a class="cb-inline-link" data-foundry-uuid="${esc(uuid)}" title="${esc(text)}" role="link" tabindex="0">${esc(text)}</a>`);
  });

  s = s.replace(JSON_UUID_RE2, (match, uuid, type) => {
    const text = uuidFallbackLabel(uuid);
    return placeholder(`<a class="cb-inline-link" data-foundry-uuid="${esc(uuid)}" title="${esc(text)}" role="link" tabindex="0">${esc(text)}</a>`);
  });

  return { text: s, tokens };
}

const restoreLinkTokens = (html, tokens) =>
  String(html).replace(/\u0001CBLINK(\d+)\u0001/g, (m, idx) => tokens[Number(idx)] || '');

const ALLOWED_TAGS = new Set([
  'p', 'div', 'br', 'span', 'strong', 'b', 'em', 'i', 'u', 's', 'strike', 'del',
  'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote', 'code', 'pre',
  'table', 'thead', 'tbody', 'tr', 'td', 'th', 'hr', 'img', 'a', 'figure', 'figcaption',
  'small', 'sub', 'sup', 'mark'
]);

function sanitizeHtml(html) {
  let s = String(html ?? '');
  s = s.replace(/<!--[\s\S]*?-->/g, '');
  s = s.replace(/<(script|style|iframe|object|embed|form|input|button|textarea|select|meta|link|svg|math)\b[^>]*>[\s\S]*?<\/\1>/gi, '');
  s = s.replace(/<(script|style|iframe|object|embed|form|input|button|textarea|select|meta|link|svg|math)\b[^>]*\/?>/gi, '');
  s = s.replace(/<\/?([a-z0-9]+)([^>]*)>/gi, (match, tagRaw, attrs) => {
    const tag = tagRaw.toLowerCase();
    if (!ALLOWED_TAGS.has(tag)) return '';
    const closing = /^<\//.test(match);
    if (closing) return `</${tag}>`;
    if (tag === 'br' || tag === 'hr') return `<${tag}>`;
    if (tag === 'img') {
      const srcMatch = attrs.match(/\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
      const altMatch = attrs.match(/\balt\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
      let src = decodeEntities((srcMatch && (srcMatch[1] || srcMatch[2] || srcMatch[3])) || '').trim();
      const alt = decodeEntities((altMatch && (altMatch[1] || altMatch[2] || altMatch[3])) || '');
      if (!src) return '';
      if (/^data:/i.test(src)) return '';
      if (!/^https?:\/\//i.test(src)) {
        if (/^(modules|systems)\//i.test(src.replace(/^\.?\//, ''))) return '';
        src = './assets/cluebook/' + src.replace(/^\.?\//, '').replace(/^assets\/cluebook\//, '');
      }
      return `<img src="${esc(src)}" alt="${esc(alt)}" loading="lazy">`;
    }
    if (tag === 'a') {
      const hrefMatch = attrs.match(/\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
      const href = decodeEntities((hrefMatch && (hrefMatch[1] || hrefMatch[2] || hrefMatch[3])) || '').trim();
      if (/^https?:\/\//i.test(href)) return `<a href="${esc(href)}" target="_blank" rel="noopener">`;
      return '<span>';
    }
    return `<${tag}>`;
  });
  // close span replacements correctly for original anchors
  s = s.replace(/<span>([\s\S]*?)<\/a>/gi, '<span>$1</span>');
  return s;
}

function renderRichText(rawValue) {
  const source = stripSecrets(norm(rawValue));
  if (!source) return '';
  const { text, tokens } = tokenizeLinks(source);
  const looksLikeHtml = /<\/?(p|div|br|span|strong|b|em|i|u|s|del|ul|ol|li|h[1-6]|blockquote|code|pre|table|thead|tbody|tr|td|th|hr|img|a|figure|figcaption|small|sub|sup|mark)\b[^>]*>/i.test(text);
  let html;
  if (looksLikeHtml) {
    html = sanitizeHtml(text);
  } else {
    html = text.split(/\n\s*\n/).map((block) => {
      const lines = block.split('\n').map((line) => esc(line.replace(/[ \t]+$/g, '')));
      return `<p>${lines.join('<br>')}</p>`;
    }).join('\n');
  }
  return restoreLinkTokens(html, tokens);
}

// ---------------------------------------------------------------------------
// Сортировка: числовые sort по возрастанию; 9999 и отсутствующий sort — в конец
// ---------------------------------------------------------------------------
function sortKey(e) {
  const n = Number(e.sort);
  if (!Number.isFinite(n) || n === 9999) return Number.MAX_SAFE_INTEGER;
  return n;
}
const bySort = (a, b) => sortKey(a) - sortKey(b);

// ---------------------------------------------------------------------------
// Индексы и заголовки записей
// ---------------------------------------------------------------------------
const byTab = {};
for (const e of entries) {
  (byTab[e.tab] || (byTab[e.tab] = [])).push(e);
}
const byId = new Map(entries.map((e) => [e.id, e]));

const notesList = (byTab.notes || [])
  .filter((e) => cleanName(e.name) || plainText(e.text))
  .sort(bySort);

const locationsList = (byTab.locations || [])
  .filter((e) => cleanName(e.name) || plainText(e.note))
  .sort(bySort);

const questsList = (byTab.quests || [])
  .filter((e) => plainText(e.text))
  .sort(bySort);

const timelineList = (byTab.timeline || [])
  .filter((e) => plainText(e.event))
  .sort((a, b) => (Number(a.startTimestamp) || 0) - (Number(b.startTimestamp) || 0));

const npcList = (byTab.npc || [])
  .filter((e) => cleanName(e.name))
  .sort(bySort);

const noteTitle = (e) => cleanName(e.name) || truncate(firstLine(e.text), 70) || 'Заметка без названия';
const questTitle = (e) => truncate(firstLine(e.text), 80) || 'Задание без названия';

function displayTitle(e) {
  if (!e) return '';
  switch (e.tab) {
    case 'npc': return cleanName(e.name);
    case 'notes': return noteTitle(e);
    case 'locations': return cleanName(e.name) || 'Локация без названия';
    case 'quests': return questTitle(e);
    case 'timeline': return firstLine(e.event);
    default: return '';
  }
}

// ---------------------------------------------------------------------------
// Граф связей (links) — только между перенесёнными сущностями
// ---------------------------------------------------------------------------
const presented = new Set();
for (const list of [npcList, notesList, locationsList, questsList, timelineList]) {
  for (const e of list) presented.add(e.id);
}

const relatedMap = new Map(); // id -> Set<id>
for (const l of links) {
  if (!l || !l.source || !l.target || l.source === l.target) continue;
  if (!presented.has(l.source) || !presented.has(l.target)) continue;
  if (!relatedMap.has(l.source)) relatedMap.set(l.source, new Set());
  if (!relatedMap.has(l.target)) relatedMap.set(l.target, new Set());
  relatedMap.get(l.source).add(l.target);
  relatedMap.get(l.target).add(l.source);
}

function relatedEntries(id, tabFilter = null) {
  const ids = relatedMap.get(id);
  if (!ids) return [];
  const seen = new Set();
  const result = [];
  for (const rid of ids) {
    const e = byId.get(rid);
    if (!e) continue;
    if (tabFilter && e.tab !== tabFilter) continue;
    const title = displayTitle(e);
    if (!title || seen.has(title)) continue;
    seen.add(title);
    result.push(e);
  }
  return result;
}

function relatedNames(id) {
  return relatedEntries(id).map(displayTitle).filter(Boolean);
}

function relatedHtml(id) {
  const entries = relatedEntries(id);
  if (!entries.length) return '';
  const links = entries.map((e) =>
    `<a class="cb-inline-link" data-cluebook-entry="${esc(e.id)}" role="link" tabindex="0" title="Открыть: ${esc(displayTitle(e))}">${esc(displayTitle(e))}</a>`
  ).join(', ');
  return `<p><strong>Связанные записи:</strong> ${links}</p>`;
}

// ---------------------------------------------------------------------------
// Персонажи (NPC)
// ---------------------------------------------------------------------------
// Картинка-аватар для NPC: берём изображение из связанной записи галереи,
// а если связи нет — из записи галереи с тем же названием.
const linkedGalleryByNpc = new Map(); // npcId -> [gallery entries with img]
for (const l of links) {
  if (!l || !l.source || !l.target || l.source === l.target) continue;
  const a = byId.get(l.source);
  const b = byId.get(l.target);
  if (!a || !b) continue;
  let npc = null;
  let gallery = null;
  if (a.tab === 'npc' && b.tab === 'gallery') { npc = a; gallery = b; }
  else if (b.tab === 'npc' && a.tab === 'gallery') { npc = b; gallery = a; }
  if (!npc || !gallery || !String(gallery.img || '').trim()) continue;
  if (!linkedGalleryByNpc.has(npc.id)) linkedGalleryByNpc.set(npc.id, []);
  const list = linkedGalleryByNpc.get(npc.id);
  if (!list.includes(gallery)) list.push(gallery);
}

const CHARACTER_AVATAR_FALLBACKS = Object.freeze({
  'торговец бильдред': 'portraits/torgovets-bildred.webp'
});

function findCharacterAvatar(e) {
  const normName = cleanName(e.name).toLowerCase();
  const linked = linkedGalleryByNpc.get(e.id) || [];
  // Если с персонажем связано несколько картинок, предпочитаем ту, что названа как он сам.
  const linkedNameMatch = normName && linked.find((g) => cleanName(g.name).toLowerCase() === normName);
  if (linkedNameMatch) return resolveImageRef(linkedNameMatch.img);
  const byName = normName && (byTab.gallery || []).find((g) =>
    String(g.img || '').trim() && cleanName(g.name).toLowerCase() === normName
  );
  if (byName) return resolveImageRef(byName.img);
  if (linked.length) return resolveImageRef(linked[0].img);
  const fallback = normName && CHARACTER_AVATAR_FALLBACKS[normName];
  if (fallback && fs.existsSync(path.join(__dirname, 'assets', 'cluebook', fallback))) {
    return resolveImageRef(fallback);
  }
  return '';
}

function mapStatus(e) {
  if (e.isDead === true || e.lifeStatus === 'dead') return 'Погиб';
  if (e.lifeStatus === 'alive') return 'Жив';
  return 'Неизвестно';
}

const usedCharIds = new Set();
function makeCharId(name) {
  const base = cleanName(name).toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '') || 'npc';
  let id = base;
  let n = 2;
  while (usedCharIds.has(id)) id = `${base}-${n++}`;
  usedCharIds.add(id);
  return id;
}

const characters = npcList.map((e) => {
  const name = cleanName(e.name);
  const location = cleanName(e.location);
  const attitude = cleanName(e.attitude);
  const friends = relatedEntries(e.id, 'npc').map((x) => cleanName(x.name)).filter(Boolean);
  const otherLinks = relatedEntries(e.id)
    .filter((x) => x.tab !== 'npc')
    .map(displayTitle)
    .filter(Boolean);

  const noteText = plainText(e.note);
  let bio = noteText || 'Сведений пока нет.';
  if (otherLinks.length) {
    bio += `\n\nСвязанные записи: ${otherLinks.join(', ')}`;
  }

  const role = attitude ? `Отношение: ${attitude}` : 'NPC';
  const status = mapStatus(e);
  const faction = location || 'Локация не указана';

  const fullTextParts = [`### ${name}`];
  if (location) fullTextParts.push(`- **Локация:** ${location}`);
  if (attitude) fullTextParts.push(`- **Отношение:** ${attitude}`);
  fullTextParts.push(`- **Статус:** ${status}`);
  if (friends.length) fullTextParts.push(`- **Связи:** ${friends.join(', ')}`);
  fullTextParts.push('', noteText || 'Сведений пока нет.');

  return {
    id: makeCharId(name),
    cluebookId: e.id,
    name,
    avatar: findCharacterAvatar(e),
    role,
    bio,
    status,
    faction,
    relations: friends.join(', '),
    fullText: fullTextParts.join('\n')
  };
});

// ---------------------------------------------------------------------------
// Материалы (handouts): заметки, локации, задания, хронология, документы Foundry
// ---------------------------------------------------------------------------
const CATEGORIES = {
  notes: { label: 'Заметки', badgeClass: 'tag-notes', icon: '🗒️', pageName: 'Заметка' },
  locations: { label: 'Локации', badgeClass: 'tag-locations', icon: '📍', pageName: 'Локация' },
  quests: { label: 'Задания', badgeClass: 'tag-quests', icon: '📜', pageName: 'Задание' },
  timeline: { label: 'Хронология', badgeClass: 'tag-timeline', icon: '🕰️', pageName: 'Событие' },
  foundryDocs: { label: 'Документы', badgeClass: 'tag-foundry', icon: '📦', pageName: 'Документ' }
};

const handouts = [];
const usedHandoutIds = new Set();
function pushHandout(e, catKey, data) {
  const cat = CATEGORIES[catKey];
  let id = e.id || ('h_' + handouts.length);
  let n = 2;
  while (usedHandoutIds.has(id)) id = `${e.id}_${n++}`;
  usedHandoutIds.add(id);
  handouts.push({
    id,
    cluebookId: e.id,
    num: handouts.length + 1,
    title: data.title,
    category: cat.label,
    categoryLabel: cat.label,
    badgeClass: cat.badgeClass,
    icon: data.icon || cat.icon,
    gameDate: 'Без даты',
    date: 'Без даты',
    thesis: '',
    excerpt: data.excerpt,
    pagesCount: 1,
    pages: [{
      id: `${id}-p1`,
      name: cat.pageName,
      html: data.html
    }]
  });
}

// Заметки
for (const e of notesList) {
  const title = noteTitle(e);
  const html = [
    renderRichText(e.text) || '<p><em>Текст заметки отсутствует.</em></p>',
    relatedHtml(e.id)
  ].filter(Boolean).join('\n');
  const line = oneLine(e.text);
  const excerpt = line ? truncate(line, 150) : 'Текст заметки отсутствует.';
  pushHandout(e, 'notes', { title, html, excerpt });
}

// Локации
for (const e of locationsList) {
  const title = cleanName(e.name) || 'Локация без названия';
  const owner = cleanName(e.owner);
  const parts = [];
  if (owner) parts.push(`<p><strong>Владелец:</strong> ${esc(owner)}</p>`);
  parts.push(renderRichText(e.note) || '<p><em>Описание отсутствует.</em></p>');
  parts.push(relatedHtml(e.id));
  const html = parts.filter(Boolean).join('\n');
  const excerptSource = oneLine(e.note) || 'Описание отсутствует.';
  pushHandout(e, 'locations', { title, html, excerpt: truncate(excerptSource, 150) });
}

// Задания
const QUEST_STATUS = { active: 'Активно', completed: 'Выполнено', failed: 'Провалено' };
for (const e of questsList) {
  const title = questTitle(e);
  const statusLabel = QUEST_STATUS[e.status] || cleanName(e.status) || 'Неизвестно';
  const html = [
    `<p><strong>Статус:</strong> ${esc(statusLabel)}</p>`,
    renderRichText(e.text),
    relatedHtml(e.id)
  ].filter(Boolean).join('\n');
  pushHandout(e, 'quests', {
    title,
    html,
    excerpt: truncate(`[${statusLabel}] ${oneLine(e.text)}`, 150)
  });
}

// Хронология
for (const e of timelineList) {
  const title = oneLine(e.event);
  const html = [
    renderRichText(e.event),
    relatedHtml(e.id)
  ].filter(Boolean).join('\n');
  pushHandout(e, 'timeline', { title, html, excerpt: title });
}

// Документы Foundry (предметы, журналы, актёры и т.д., на которые есть @UUID-ссылки)
const DOC_ICONS = { Item: '🎒', JournalEntry: '📖', JournalEntryPage: '📖', Actor: '🎭', Scene: '🗺️', RollTable: '🎲', Macro: '⚙️', Cards: '🃏' };
const DOC_TYPE_LABELS = { Item: 'Предмет', JournalEntry: 'Журнал', JournalEntryPage: 'Страница журнала', Actor: 'Персонаж', Scene: 'Сцена', RollTable: 'Таблица', Macro: 'Макрос', Cards: 'Карты' };
for (const d of foundryDocsRaw) {
  if (!d || !d.name) continue;
  const id = 'fd_' + String(d.uuid || d.name).replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 90);
  const descHtml = d.descriptionHtml || d.descriptionText || '';
  const bodyHtml = renderRichText(descHtml) || '<p><em>Описание документа отсутствует.</em></p>';
  const excerpt = truncate(oneLine(d.descriptionText || descHtml), 150) || 'Документ из Foundry VTT';
  pushHandout({ id }, 'foundryDocs', {
    title: oneLine(d.name) || 'Документ Foundry',
    html: bodyHtml,
    excerpt,
    icon: DOC_ICONS[d.type] || '📄'
  });
  const added = handouts[handouts.length - 1];
  added.foundryUuid = d.uuid || d.requestedUuid || '';
  added.foundryAliases = [...new Set([d.uuid, d.requestedUuid].filter(Boolean))];
  added.foundryType = d.type || 'Item';
  added.pageName = DOC_TYPE_LABELS[d.type] || 'Документ';
  added.pages[0].name = added.pageName;
  delete added.pageName;
}

// ---------------------------------------------------------------------------
// Итоговый объект данных
// ---------------------------------------------------------------------------
// Исходные данные Cluebook для доски и галереи.
// gmNotes не публикуем на статическом сайте (секретные заметки мастера).
const cluebookEntries = entries.map((e) => {
  const copy = { ...e };
  delete copy.gmNotes;
  if (copy.img) copy.img = resolveImageRef(copy.img);
  return copy;
});

const data = {
  summaries: [],
  characters,
  transcripts: [],
  feedbacks: [],
  npcFeedbacks: [],
  quotes: [],
  handouts,
  cluebook: {
    entries: cluebookEntries,
    links,
    folders: Array.isArray(raw.folders) ? raw.folders : [],
    tags: Array.isArray(raw.tags) ? raw.tags : [],
    foundryDocs: foundryDocsRaw
  }
};

const outPath = path.join(__dirname, 'data.js');
fs.writeFileSync(outPath, 'window.PORTO_DATA = ' + JSON.stringify(data, null, 2) + ';\n', 'utf8');

const docsCount = foundryDocsRaw.length;
console.log('data.js обновлён:');
console.log(`  персонажей: ${characters.length}`);
console.log(`  материалов: ${handouts.length} (заметки: ${notesList.length}, локации: ${locationsList.length}, задания: ${questsList.length}, хронология: ${timelineList.length}, документы Foundry: ${docsCount})`);
const skipped = {
  gallery: (byTab.gallery || []).length,
  pins: (byTab.pins || []).length,
  labels: (byTab.labels || []).length
};
const onBoardCount = cluebookEntries.filter((e) => e.onBoard).length;
const galleryCount = cluebookEntries.filter((e) => e.tab === 'gallery').length;
console.log(`  доска: ${onBoardCount} карточек, ${links.length} связей; галерея: ${galleryCount} изображений`);
console.log(`  пропущено в списках: галерея ${(byTab.gallery || []).length} (смотрится во вкладке «Галерея»), пины ${skipped.pins} и подписи ${skipped.labels} (только на доске)`);
console.log('Теперь выполните: node build.js');

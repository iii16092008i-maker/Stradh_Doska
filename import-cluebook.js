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
 *   - links          -> relations у персонажей и «Связанные записи» в материалах
 *   - gallery, pins, labels — пропускаются (см. примечание в конце файла)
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

// ---------------------------------------------------------------------------
// Утилиты
// ---------------------------------------------------------------------------
const esc = (s) => String(s ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

const norm = (s) => String(s ?? '').replace(/\r\n?/g, '\n').replace(/\u00a0/g, ' ').trim();
const oneLine = (s) => norm(s).replace(/\s*\n\s*/g, ' ').replace(/[ \t]{2,}/g, ' ').trim();
const cleanName = (s) => oneLine(s);
const firstLine = (s) => norm(s).split('\n').map((l) => l.trim()).find(Boolean) || '';
const truncate = (s, n) => {
  const t = String(s ?? '');
  return t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t;
};

// Убираем Foundry-разметку вида @UUID[Item.xxx]{Письмо Страда} -> Письмо Страда
const stripFoundry = (s) => norm(s).replace(/@UUID\[[^\]]*\]\{([^}]*)\}/g, '$1');

// Сортировка: числовые sort по возрастанию; 9999 и отсутствующий sort — в конец
function sortKey(e) {
  const n = Number(e.sort);
  if (!Number.isFinite(n) || n === 9999) return Number.MAX_SAFE_INTEGER;
  return n;
}
const bySort = (a, b) => sortKey(a) - sortKey(b);

function textToHtml(text) {
  const clean = stripFoundry(text);
  if (!clean) return '';
  return clean.split(/\n\s*\n/).map((block) => {
    const lines = block.split('\n').map((line) => esc(line.replace(/[ \t]+$/g, '')));
    return `<p>${lines.join('<br>')}</p>`;
  }).join('\n');
}

// ---------------------------------------------------------------------------
// Индексы и заголовки записей
// ---------------------------------------------------------------------------
const byTab = {};
for (const e of entries) {
  (byTab[e.tab] || (byTab[e.tab] = [])).push(e);
}
const byId = new Map(entries.map((e) => [e.id, e]));

const notesList = (byTab.notes || [])
  .filter((e) => cleanName(e.name) || stripFoundry(e.text))
  .sort(bySort);

const locationsList = (byTab.locations || [])
  .filter((e) => cleanName(e.name) || stripFoundry(e.note))
  .sort(bySort);

const questsList = (byTab.quests || [])
  .filter((e) => stripFoundry(e.text))
  .sort(bySort);

const timelineList = (byTab.timeline || [])
  .filter((e) => oneLine(e.event))
  .sort((a, b) => (Number(a.startTimestamp) || 0) - (Number(b.startTimestamp) || 0));

const npcList = (byTab.npc || [])
  .filter((e) => cleanName(e.name))
  .sort(bySort);

const noteTitle = (e) => cleanName(e.name) || truncate(firstLine(stripFoundry(e.text)), 70) || 'Заметка без названия';
const questTitle = (e) => truncate(firstLine(stripFoundry(e.text)), 80) || 'Задание без названия';

function displayTitle(e) {
  if (!e) return '';
  switch (e.tab) {
    case 'npc': return cleanName(e.name);
    case 'notes': return noteTitle(e);
    case 'locations': return cleanName(e.name) || 'Локация без названия';
    case 'quests': return questTitle(e);
    case 'timeline': return oneLine(e.event);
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
  const names = relatedNames(id);
  if (!names.length) return '';
  return `<p><strong>Связанные записи:</strong> ${names.map(esc).join(', ')}</p>`;
}

// ---------------------------------------------------------------------------
// Персонажи (NPC)
// ---------------------------------------------------------------------------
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

  const noteText = stripFoundry(e.note);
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
    role,
    bio,
    status,
    faction,
    relations: friends.join(', '),
    fullText: fullTextParts.join('\n')
  };
});

// ---------------------------------------------------------------------------
// Материалы (handouts): заметки, локации, задания, хронология
// ---------------------------------------------------------------------------
const CATEGORIES = {
  notes: { label: 'Заметки', badgeClass: 'tag-notes', icon: '🗒️', pageName: 'Заметка' },
  locations: { label: 'Локации', badgeClass: 'tag-locations', icon: '📍', pageName: 'Локация' },
  quests: { label: 'Задания', badgeClass: 'tag-quests', icon: '📜', pageName: 'Задание' },
  timeline: { label: 'Хронология', badgeClass: 'tag-timeline', icon: '🕰️', pageName: 'Событие' }
};

const handouts = [];
function pushHandout(e, catKey, data) {
  const cat = CATEGORIES[catKey];
  handouts.push({
    id: e.id,
    cluebookId: e.id,
    num: handouts.length + 1,
    title: data.title,
    category: cat.label,
    categoryLabel: cat.label,
    badgeClass: cat.badgeClass,
    icon: cat.icon,
    gameDate: 'Без даты',
    date: 'Без даты',
    thesis: '',
    excerpt: data.excerpt,
    pagesCount: 1,
    pages: [{
      id: `${e.id}-p1`,
      name: cat.pageName,
      html: data.html
    }]
  });
}

// Заметки
for (const e of notesList) {
  const text = stripFoundry(e.text);
  const title = noteTitle(e);
  const html = [
    textToHtml(text) || '<p><em>Текст заметки отсутствует.</em></p>',
    relatedHtml(e.id)
  ].filter(Boolean).join('\n');
  const excerpt = oneLine(text) ? truncate(oneLine(text), 150) : 'Текст заметки отсутствует.';
  pushHandout(e, 'notes', { title, html, excerpt });
}

// Локации
for (const e of locationsList) {
  const title = cleanName(e.name) || 'Локация без названия';
  const owner = cleanName(e.owner);
  const note = stripFoundry(e.note);
  const parts = [];
  if (owner) parts.push(`<p><strong>Владелец:</strong> ${esc(owner)}</p>`);
  parts.push(textToHtml(note) || '<p><em>Описание отсутствует.</em></p>');
  parts.push(relatedHtml(e.id));
  const html = parts.filter(Boolean).join('\n');
  const excerptSource = oneLine(note) || 'Описание отсутствует.';
  pushHandout(e, 'locations', { title, html, excerpt: truncate(excerptSource, 150) });
}

// Задания
const QUEST_STATUS = { active: 'Активно', completed: 'Выполнено' };
for (const e of questsList) {
  const text = stripFoundry(e.text);
  const title = questTitle(e);
  const statusLabel = QUEST_STATUS[e.status] || cleanName(e.status) || 'Неизвестно';
  const html = [
    `<p><strong>Статус:</strong> ${esc(statusLabel)}</p>`,
    textToHtml(text),
    relatedHtml(e.id)
  ].filter(Boolean).join('\n');
  pushHandout(e, 'quests', {
    title,
    html,
    excerpt: truncate(`[${statusLabel}] ${oneLine(text)}`, 150)
  });
}

// Хронология
for (const e of timelineList) {
  const title = oneLine(e.event);
  const html = [
    textToHtml(title),
    relatedHtml(e.id)
  ].filter(Boolean).join('\n');
  pushHandout(e, 'timeline', { title, html, excerpt: title });
}

// ---------------------------------------------------------------------------
// Итоговый объект данных
// ---------------------------------------------------------------------------
// Исходные данные Cluebook для доски и галереи.
// gmNotes не публикуем на статическом сайте (секретные заметки мастера).
const cluebookEntries = entries.map((e) => {
  const copy = { ...e };
  delete copy.gmNotes;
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
    tags: Array.isArray(raw.tags) ? raw.tags : []
  }
};

const outPath = path.join(__dirname, 'data.js');
fs.writeFileSync(outPath, 'window.PORTO_DATA = ' + JSON.stringify(data, null, 2) + ';\n', 'utf8');

console.log('data.js обновлён:');
console.log(`  персонажей: ${characters.length}`);
console.log(`  материалов: ${handouts.length} (заметки: ${notesList.length}, локации: ${locationsList.length}, задания: ${questsList.length}, хронология: ${timelineList.length})`);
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

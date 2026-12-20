#!/usr/bin/env node
/**
 * Локальный сервер Cluebook Reader + редактора.
 *
 * Запуск:  node server.js   (по умолчанию http://127.0.0.1:8765)
 * Настройки: PORT=8765 HOST=127.0.0.1
 *
 * Что делает:
 *   - раздаёт статику (index.html читателя, editor.html редактора, assets/...)
 *   - GET  /api/health  — проверка, что редактор доступен
 *   - GET  /api/data    — чтение cluebook.json (исходные данные в формате ClueBook)
 *   - POST /api/save    — запись cluebook.json + пересборка data.js и index.html
 *   - POST /api/upload  — загрузка изображения в assets/cluebook/uploads/
 */
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = __dirname;
const DATA_FILE = path.join(ROOT, 'cluebook.json');
const UPLOAD_DIR = path.join(ROOT, 'assets', 'cluebook', 'uploads');
const PORT = Number(process.env.PORT || 8765);
const HOST = process.env.HOST || '127.0.0.1';
const MAX_JSON_BODY = 20 * 1024 * 1024;
const MAX_UPLOAD_BODY = 30 * 1024 * 1024;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.bmp': 'image/bmp',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon'
};

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limit) {
        reject(new Error('Слишком большой запрос'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function readDataset() {
  if (!fs.existsSync(DATA_FILE)) {
    return { version: '2.1', entries: [], links: [], folders: [], tags: [] };
  }
  return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
}

function rebuildPublicSite() {
  const run = (script, args = []) => spawnSync(process.execPath, [path.join(ROOT, script), ...args], {
    cwd: ROOT,
    encoding: 'utf8'
  });
  const imp = run('import-cluebook.js', [DATA_FILE]);
  if (imp.status !== 0) {
    throw new Error('import-cluebook.js: ' + (imp.stderr || imp.stdout || 'ошибка'));
  }
  const build = run('build.js');
  if (build.status !== 0) {
    throw new Error('build.js: ' + (build.stderr || build.stdout || 'ошибка'));
  }
  return { importer: imp.stdout.trim(), builder: build.stdout.trim() };
}

async function handleApi(req, res, url) {
  if (req.method === 'GET' && url.pathname === '/api/health') {
    return sendJson(res, 200, { ok: true, file: 'cluebook.json', editor: true });
  }

  if (req.method === 'GET' && url.pathname === '/api/data') {
    try {
      return sendJson(res, 200, readDataset());
    } catch (err) {
      return sendJson(res, 500, { ok: false, error: 'Не удалось прочитать cluebook.json: ' + err.message });
    }
  }

  if (req.method === 'POST' && url.pathname === '/api/save') {
    try {
      const raw = await readBody(req, MAX_JSON_BODY);
      const data = JSON.parse(raw.toString('utf8'));
      if (!data || !Array.isArray(data.entries) || !Array.isArray(data.links)) {
        return sendJson(res, 400, { ok: false, error: 'Ожидался объект ClueBook с массивами entries и links' });
      }
      data.folders = Array.isArray(data.folders) ? data.folders : [];
      data.tags = Array.isArray(data.tags) ? data.tags : [];
      const tmp = DATA_FILE + '.tmp';
      fs.writeFileSync(tmp, JSON.stringify(data, null, 2) + '\n', 'utf8');
      fs.renameSync(tmp, DATA_FILE);
      let rebuild = null;
      let rebuildError = null;
      try {
        rebuild = rebuildPublicSite();
      } catch (err) {
        rebuildError = err.message;
      }
      return sendJson(res, 200, {
        ok: true,
        savedAt: new Date().toISOString(),
        entries: data.entries.length,
        rebuild,
        rebuildError
      });
    } catch (err) {
      return sendJson(res, 500, { ok: false, error: err.message });
    }
  }

  if (req.method === 'POST' && url.pathname === '/api/upload') {
    try {
      const payload = JSON.parse((await readBody(req, MAX_UPLOAD_BODY)).toString('utf8'));
      const match = String(payload.dataUrl || '').match(/^data:image\/([a-z0-9.+-]+);base64,(.+)$/i);
      if (!match) return sendJson(res, 400, { ok: false, error: 'Ожидалось изображение в data URL' });
      const mimeSub = match[1].toLowerCase();
      const allowed = { png: 'png', jpeg: 'jpg', jpg: 'jpg', webp: 'webp', gif: 'gif', 'svg+xml': 'svg', bmp: 'bmp', avif: 'avif' };
      const ext = allowed[mimeSub];
      if (!ext) return sendJson(res, 400, { ok: false, error: 'Неподдерживаемый формат изображения' });
      const buffer = Buffer.from(match[2], 'base64');
      if (buffer.length > 25 * 1024 * 1024) return sendJson(res, 400, { ok: false, error: 'Файл больше 25 МБ' });

      const base = path.basename(String(payload.name || 'image')).replace(/\.[^.]*$/, '');
      const safeBase = base
        .normalize('NFKD')
        .replace(/[^\w.-]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .slice(0, 50) || 'image';
      const fileName = `${Date.now()}_${safeBase}.${ext}`;
      fs.mkdirSync(UPLOAD_DIR, { recursive: true });
      fs.writeFileSync(path.join(UPLOAD_DIR, fileName), buffer);
      return sendJson(res, 200, { ok: true, path: `uploads/${fileName}` });
    } catch (err) {
      return sendJson(res, 500, { ok: false, error: err.message });
    }
  }

  return sendJson(res, 404, { ok: false, error: 'Неизвестный API-маршрут' });
}

function serveStatic(req, res, url) {
  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch (err) {
    res.writeHead(400); res.end('Bad request'); return;
  }
  if (pathname === '/') pathname = '/index.html';
  if (pathname === '/editor') pathname = '/editor.html';

  const resolved = path.resolve(ROOT, '.' + pathname);
  if (resolved !== ROOT && !resolved.startsWith(ROOT + path.sep)) {
    res.writeHead(403); res.end('Forbidden'); return;
  }
  const baseName = path.basename(resolved);
  if (baseName === 'server.js' || baseName === 'cluebook.json' || baseName.endsWith('.tmp')) {
    res.writeHead(403); res.end('Forbidden'); return;
  }
  fs.stat(resolved, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }
    const ext = path.extname(resolved).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Content-Length': stat.size,
      'Cache-Control': 'no-cache'
    });
    if (req.method === 'HEAD') { res.end(); return; }
    fs.createReadStream(resolved).pipe(res);
  });
}

const server = http.createServer(async (req, res) => {
  let url;
  try {
    url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  } catch (err) {
    res.writeHead(400); res.end('Bad request'); return;
  }

  if (url.pathname.startsWith('/api/')) {
    try {
      await handleApi(req, res, url);
    } catch (err) {
      if (!res.headersSent) sendJson(res, 500, { ok: false, error: err.message });
    }
    return;
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405); res.end('Method not allowed'); return;
  }
  serveStatic(req, res, url);
});

server.listen(PORT, HOST, () => {
  console.log(`ClueBook server запущен: http://${HOST}:${PORT}/`);
  console.log(`  Читатель: http://${HOST}:${PORT}/`);
  console.log(`  Редактор: http://${HOST}:${PORT}/editor.html`);
  console.log(`  Данные:   ${DATA_FILE}`);
});

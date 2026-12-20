#!/usr/bin/env node
/**
 * Собирает index.html из data.js, style.css и app.js.
 * Использование: node build.js
 *
 * Меняет только три встроенных блока в index.html:
 *   1) <style> ... </style>              <- style.css
 *   2) первый <script> с PORTO_DATA      <- data.js
 *   3) второй <script> (код приложения)  <- app.js
 * Разметка страницы (вкладки, фильтры, тексты) остаётся как есть.
 */
'use strict';

const fs = require('fs');
const path = require('path');

const root = __dirname;
const indexPath = path.join(root, 'index.html');

const dataSrc = fs.readFileSync(path.join(root, 'data.js'), 'utf8').trim();
const m = dataSrc.match(/^window\.PORTO_DATA\s*=\s*([\s\S]*);\s*$/);
if (!m) {
  throw new Error('data.js: ожидается строка вида "window.PORTO_DATA = {...};"');
}
const data = JSON.parse(m[1]); // заодно проверяем валидность JSON
const safeJson = JSON.stringify(data).replace(/</g, '\\u003c'); // </script> внутри строк не сломает HTML

const style = fs.readFileSync(path.join(root, 'style.css'), 'utf8').trim();
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8').trim();

let html = fs.readFileSync(indexPath, 'utf8');

// 1) CSS
const styleRe = /<style>[\s\S]*?<\/style>/;
if (!styleRe.test(html)) throw new Error('index.html: не найден блок <style>');
html = html.replace(styleRe, () => `<style>\n${style}\n</style>`);

// 2) Данные (первый <script>)
const dataRe = /<script>\s*window\.PORTO_DATA\s*=\s*[\s\S]*?<\/script>/;
if (!dataRe.test(html)) throw new Error('index.html: не найден встроенный PORTO_DATA');
html = html.replace(dataRe, () => `<script>\nwindow.PORTO_DATA = ${safeJson};\n</script>`);

// 3) Код приложения (второй <script>)
const firstScript = html.indexOf('<script>');
const secondScript = html.indexOf('<script>', firstScript + '<script>'.length);
if (firstScript === -1 || secondScript === -1) {
  throw new Error('index.html: ожидались два блока <script>');
}
const secondEnd = html.indexOf('</script>', secondScript);
if (secondEnd === -1) throw new Error('index.html: не закрыт второй <script>');
html = html.slice(0, secondScript + '<script>'.length)
  + '\n' + app + '\n'
  + html.slice(secondEnd);

fs.writeFileSync(indexPath, html, 'utf8');
console.log(`index.html собран: ${(Buffer.byteLength(html, 'utf8') / 1024).toFixed(1)} КБ (данные: ${data.characters.length} персонажей, ${data.handouts.length} материалов)`);

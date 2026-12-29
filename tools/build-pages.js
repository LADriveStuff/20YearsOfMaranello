// Writes one page per model and variant, so each shared link has its own preview.
// index.html is the template. Run after changing index.html, css or js: node tools/build-pages.js
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..'), read = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
global.window = {};
eval(read('js/data.js'));
eval(read('js/share.js'));
const DB = window.FERRARI, share = window.share, SITE = window.SITE;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const once = (s, re, to) => { if (!re.test(s)) throw new Error('index.html has no ' + re); return s.replace(re, () => to); };
const template = read('index.html');

function write(s) {
  const up = '../'.repeat(s.path.split('/').length - 1);
  const title = s.path ? s.title + ' | Twenty Years of Maranello' : 'Twenty Years of Maranello: every Ferrari road car, 2006–2026';
  const tags = `<!-- share -->
<title>${esc(title)}</title>
<meta name="description" content="${esc(s.text)}">
<meta property="og:type" content="website">
<meta property="og:url" content="${esc(SITE + s.path)}">
<meta property="og:title" content="${esc(s.title)}">
<meta property="og:description" content="${esc(s.text)}">
<meta property="og:image" content="${esc(s.image)}">
<meta property="og:image:alt" content="${esc(s.alt)}">
<meta name="twitter:card" content="summary_large_image">
<!-- /share -->`;
  let html = once(template, /<!-- share -->[\s\S]*<!-- \/share -->/, tags);
  html = once(html, /<html lang="en"[^>]*>/, `<html lang="en" data-root="${up || './'}">`);
  // The ?v= changes with the file, so visitors never get an old script with a new page.
  html = html.replace(/(href|src)="((?:css|js)\/[\w.-]+)(?:\?v=\w+)?"/g, (m, attr, file) =>
    `${attr}="${up}${file}?v=${crypto.createHash('md5').update(read(file)).digest('hex').slice(0, 8)}"`);
  const dir = path.join(ROOT, s.path);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), html);
}

const pages = [share(), share(null, null, true)];
DB.forEach(f => { pages.push(share(f)); f.v.forEach(v => pages.push(share(f, v))); });
pages.forEach(write);
console.log(pages.length + ' pages written');

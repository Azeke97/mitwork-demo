/* Сборка прототипов: берёт блоки каждого дизайна из src/<дизайн>/*.html,
   структуру и тексты из assets/content.js и assets/pages.js, пишет страницы в designs/<дизайн>/.
   Запуск: node tools/build.mjs */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(import.meta.dirname, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const ctx = { window: {} };
vm.createContext(ctx);
vm.runInContext(read('assets/content.js') + '\n' + read('assets/pages.js'), ctx);
const MW = ctx.window.MW;

/* Оформление выпадающего меню и меню раздела — в цветах дизайна. */
const DESIGNS = {
  'a-zapechatano': { dd: ['#101715', '1px solid #22302b', '0', '#e8efe9'] },
  'c1-zhivoy-protokol': { dd: ['#fff', '2px solid #13201d', '0', '#13201d', '6px 6px 0 #c6ecd9'] },
  'c2-skhema-liniy': { dd: ['#fff', '1px solid #e4e4dc', '20px', '#1a1c22', '0 10px 28px rgba(26,28,34,.1)'] },
  'c3-vypiska': { dd: ['#fff', '1px solid #dcd8cd', '0', '#1f2624'] },
  'c4-vestnik': { dd: ['#fffaf0', '1px solid #222', '0', '#222'] },
  'c-protokol': { dd: ['#f3f1ea', '2px solid #1a1d1c', '0', '#1a1d1c'] },
  'd2-puls-sistem': { dd: ['#fff', '1px solid #e1e4dd', '12px', '#111613', '0 10px 28px rgba(17,22,19,.08)'] },
  't1-klassicheskiy': { dd: ['#fff', '1px solid #e2e8f0', '12px', '#0f172a', '0 12px 32px rgba(15,23,42,.12)'] },
  't2-s-vkladkami': { dd: ['#fff', '1px solid #e3ebe9', '8px', '#1c2b28', '0 8px 24px rgba(0,0,0,.08)'] }
};

function must(s, re, to, what) {
  const out = s.replace(re, to);
  if (out === s) throw new Error('Не найдено: ' + what);
  return out;
}

function parse(file) {
  const s = read(file);
  const h1 = s.indexOf('<header'), h2 = s.indexOf('</header>') + 9, f = s.lastIndexOf('<footer');
  const body = s.slice(h2, f);
  const sections = body.split(/(?=<section[\s>])/).filter((x) => x.startsWith('<section')).map((x) => x.trim());
  const root = s.slice(s.indexOf('id="dc-tpl">') + 12, h1).trim();
  return {
    head: s.slice(s.indexOf('<link'), s.indexOf('</head>')),
    root, header: s.slice(h1, h2), footer: s.slice(f, s.indexOf('</footer>', f) + 9),
    logic: s.match(/<script type="text\/x-dc"[\s\S]*?<\/script>/)[0], sections
  };
}
const idOf = (x) => (x.match(/^<section[^>]*\bid="([^"]+)"/) || [])[1];

function kit(name) {
  const home = parse(`src/${name}/home.html`), eep = parse(`src/${name}/eep.html`), ad = parse(`src/${name}/advertisement.html`);
  const H = {}, E = {};
  home.sections.forEach((x, i) => { H[idOf(x) || (i ? 'u' + i : 'hero')] = x; });
  const es = eep.sections, at = (id) => es.findIndex((x) => idOf(x) === id);
  const iC = at('customers'), iT = at('tariffs'), iD = at('docs');
  E.hero = es[0]; if (iC === 2) E.stats = es[1];
  E.customers = es[iC]; E.trust = es[iT - 1]; if (iT - iC === 3) E.kinds = es[iC + 1];
  E.tariffs = es[iT]; E.support = es[iD - 1]; E.accr = iD - iT === 3 ? es[iT + 1] : null;
  E.docs = es[iD]; E.contacts = es[at('contacts')];

  /* Шапка: меню с подпунктами и вход в ЕЭП. */
  let header = must(home.header, /<sc-for list="\{\{ nav \}\}"[\s\S]*?<\/sc-for>/,
    '<sc-for list="{{ nav }}" as="n"><span class="dd"><a href="{{n.h}}" style="{{n.st}}">{{n.t}}</a><sc-if value="{{ n.has }}"><span class="dd-menu"><sc-for list="{{ n.kids }}" as="k"><a href="{{k.h}}">{{k.t}}</a></sc-for></span></sc-if></span></sc-for>', name + ': меню');
  header = must(header, /<a href="\{\{vacancies\}\}"[\s\S]*?<\/a>\n?/, '', name + ': вакансии');
  header = must(header, /<a href="\{\{base\}\}#contacts"([^>]*)>[^<]*<\/a>/, '<a href="{{eep.links.login}}" target="_blank" rel="noopener"$1>Войти в ЕЭП</a>', name + ': кнопка');
  if (!/РУС|Рус|RU/.test(header)) header = must(header, /<a href="\{\{eep\.links\.login\}\}"/, '<span style="font-size:13px"><b>РУС</b> · ҚАЗ</span>\n$&', name + ': язык');

  /* Подвал: добавляем ссылки теми же стилями, что у порталов. */
  const footer = must(home.footer.replace(/<a href="\{\{vacancies\}\}"[^>]*>[^<]*<\/a>/, ''), /(<sc-for list="\{\{ portals \}\}"[^>]*><a [^>]*?)(\sstyle="[^"]*")?>\{\{p\.\w+\}\}<\/a><\/sc-for>/,
    (m, a, st) => m + `<sc-for list="{{ footLinks }}" as="l"><a href="{{l.h}}" target="{{l.tg}}" rel="noopener"${st || ''}>{{l.t}}</a></sc-for>`, name + ': подвал');

  /* Заголовок внутренней страницы из первого экрана ЕЭП. */
  let hero = E.hero.replaceAll('{{eep.title}}', '{{pg.title}}').replaceAll('{{eep.lead}}', '{{pg.lead}}');
  hero = must(hero, /порталы \/ еэп|Порталы \/ ЕЭП|ПОРТАЛЫ \/ ЕЭП|Порталы · ЕЭП/, '{{pg.crumb}}', name + ': крошки');
  hero = hero.replace(/<a href="\{\{eep\.links\.(portal|login)\}\}" target="_blank" rel="noopener"([^>]*)>[^<]*<\/a>/g,
    (m, k, st) => { const b = k === 'portal' ? 'b1' : 'b2'; return `<a href="{{pg.${b}.h}}" target="{{pg.${b}.tg}}" rel="noopener"${st}>{{pg.${b}.t}}</a>`; });
  const sideIdx = { buys: 0, lots: 1, plans: 2, rnu: 3 };
  hero = hero.replace(/<a href="\{\{eep\.links\.(buys|lots|plans|rnu)\}\}" target="_blank" rel="noopener"([^>]*)>([\s\S]*?)<\/a>/g, (m, k, st, inner) => {
    const p = `pg.side.${sideIdx[k]}`;
    const t = inner.replace(/Объявления( о закупках)?|Лоты|Планы закупок|Реестр недобросовестных участников|РНУ/, `{{${p}.t}}`).replace('↗', '→');
    return `<a href="{{${p}.h}}"${st}>${t}</a>`;
  });
  hero = hero.replace(/ОТКРЫТЫЕ РАЗДЕЛЫ( ПОРТАЛА)?/, 'СМОТРИТЕ ТАКЖЕ');
  if (name === 'c-protokol') {
    hero = hero.replace('ОФИЦИАЛЬНЫЙ ОПЕРАТОР · ЗАКУПКИ КВАЗИГОССЕКТОРА · ', 'ЭЛЕКТРОННЫЕ СИСТЕМЫ ДЛЯ БИЗНЕСА · MITWORK · ').replace('>ЕЭП</text>', '>MW</text>').replace('>MITWORK</text>', '>с 2015 года</text>')
      .replace(/aria-label="Печать:[^"]*"/, 'aria-label="Печать MITWORK"').replace('ПРОТОКОЛ ДЛЯ ЗАКАЗЧИКОВ И ПОСТАВЩИКОВ', 'ПРОТОКОЛ');
  }
  if (name === 'c2-skhema-liniy') hero = must(hero, 'Линия 01', '{{pg.kick}}', 'C2 линия');
  if (name === 'c3-vypiska') hero = must(must(hero, /<div style="margin-top:24px;display:grid;gap:14px[\s\S]*?<\/sc-for>\n<\/div>\n/, '', 'C3 показатели'), 'Выписка о портале', '{{pg.title}}', 'C3 выписка');
  if (name === 'd2-puls-sistem') hero = must(must(hero, ' · система работает', '', 'D2 статус'), /<div style="display:grid[^>]*>\n<sc-for list="\{\{ eep\.stats[\s\S]*?<\/sc-for>\n<\/div>\n/, '', 'D2 показатели');
  if (name === 't1-klassicheskiy') hero = must(hero, /Скриншот: [^<]*/, 'Иллюстрация: {{pg.title}}', 'T1 картинка');
  if (name === 'c4-vestnik') {
    hero = must(hero, /<div class="sans" style="display:flex;flex-wrap:wrap;gap:10px 24px[\s\S]*?<\/div>\n/, '', 'C4 ссылки');
    hero = must(hero, /<aside([^>]*)>[\s\S]*<\/aside>/, '<aside$1>\n<div style="border:3px double #222;padding:22px;background:#fffaf0">\n<div class="kick">Смотрите также</div>\n<sc-for list="{{ pg.side }}" as="l"><a href="{{l.h}}" style="display:flex;justify-content:space-between;font-size:17px;padding:10px 0;border-bottom:1px solid #cfc6b3;color:#222"><span>{{l.t}}</span><span class="sans">→</span></a></sc-for>\n</div>\n</aside>', 'C4 колонка');
  }
  if (/eep\./.test(hero)) throw new Error(name + ': в заголовке остались данные ЕЭП: ' + hero.match(/.{30}eep\..{30}/)[0]);

  /* Универсальные блоки: карточки, перечень, ссылки. B — путь к данным блока. */
  let cards = E.trust, items = E.kinds;
  if (name === 'c3-vypiska') {
    const row = cards.match(/<div style="display:flex;flex-wrap:wrap;gap:16px 40px;padding:30px 0;border-top:1px solid #dcd8cd"><div class="mono"[^>]*>Закупки<\/div>[\s\S]*?\{\{eep\.kindsNote\}\}<\/div><\/div>\n/)[0];
    cards = cards.replace(row, '<h2 class="h2" style="margin-bottom:24px">{{B.t}}</h2>\n');
    items = '<section>\n<div class="wrap" style="padding-top:96px">\n' + row.replace('>Закупки<', '>Перечень<') + '</div>\n</section>';
  }
  if (name === 'c4-vestnik') items = '<section>\n<div class="wrap" style="padding-top:64px">\n<div class="rule kick">{{B.t}}</div>\n<sc-for list="{{ kinds }}" as="k"><div style="font-size:18px;padding:12px 0;border-bottom:1px solid #cfc6b3">— {{k.t}}</div></sc-for>\n<div class="sans" style="font-size:13px;color:#555;margin-top:12px">{{eep.kindsNote}}</div>\n</div>\n</section>';
  cards = cards.replace('{{ trust }}', '{{ B.list }}').replace(/ЕЭП гарантирует честность торгов|как устроена честность|БЕЗОПАСНОСТЬ И ЧЕСТНОСТЬ/, '{{B.t}}').replace('Раздел 3. Гарантии', 'Раздел 3. {{B.t}}').replace('>ГАРАНТИИ<', '>{{pg.kick}}<')
    .replace('<rect x="4" y="10" width="16" height="10" rx="2"></rect><path d="M8 10V7a4 4 0 0 1 8 0v3"></path>', '<path d="M5 13l4 4L19 7"></path>');
  items = items.replace('{{ kinds }}', '{{ B.list }}').replace('{{eep.kindsNote}}', '{{B.note}}').replace(/На портале проводятся все виды закупок|Все виды закупок/, '{{B.t}}').replace('Раздел 2. Виды закупок', 'Раздел 2. {{B.t}}')
    .replace('// виды закупок', '// {{pg.kick}}').replace('>ВИДЫ ЗАКУПОК<', '>{{pg.kick}}<').replace('02 / ВИДЫ ЗАКУПОК', '02 / {{pg.kick}}');
  let links = E.docs.replace('{{ eep.docs }}', '{{ B.list }}').replace(/href="\{\{d\.h\}\}" target="_blank"/, 'href="{{d.h}}" target="{{d.tg}}"').replace('↗', '{{d.a}}')
    .replace(/Документы и инструкции|документы и инструкции|ДОКУМЕНТЫ И ИНСТРУКЦИИ/, '{{B.t}}').replace(/^<section id="docs"/, '<section');
  /* Сетка ссылок без закрашенных пустых ячеек, когда ряд неполный. */
  if (name === 'a-zapechatano') links = must(links, 'gap:1px;background:#22302b;border:1px solid #22302b', 'gap:1px', 'A сетка').replace('background:#0b0f0e;padding:20px 24px', 'box-shadow:0 0 0 1px #22302b;$&');
  if (name === 'd2-puls-sistem') links = must(links, 'gap:1px;background:#e1e4dd;border:1px solid #e1e4dd;border-radius:16px;overflow:hidden', 'gap:12px', 'D2 сетка').replace('background:#fff;padding:18px 22px', 'border:1px solid #e1e4dd;border-radius:12px;$&');
  E.ask = must(E.contacts, 'Стать заказчиком на Евразийском электронном портале', 'Остались вопросы по ЕЭП?', name + ': вопросы');

  for (const [n, t] of [['cards', cards], ['items', items], ['links', links]]) {
    if (!t.includes('{{B.t}}') || !t.includes('{{ B.list }}')) throw new Error(`${name}: блок ${n} собран не полностью`);
  }
  return { name, home, ad, H, E, header, footer, hero, gen: { cards, items, links } };
}

/* Сквозная нумерация разделов в дизайнах, где она часть стиля. */
function renumber(name, list) {
  let n = 0;
  return list.map((x) => {
    if (name === 'c1-zhivoy-protokol') return x.replace(/(class="serif out"[^>]*>)\d+(<\/span>)/, (m, a, b) => a + ++n + b);
    if (name === 'd2-puls-sistem') return x.replace(/(class="kick">)\d\d( \/ )/, (m, a, b) => a + String(++n).padStart(2, '0') + b);
    if (name === 'c-protokol' && /(Раздел|Приложение) \d+\./.test(x)) { n++; return x.replace(/(Раздел|Приложение) \d+\./, `Раздел ${n}.`).replace(/§ \d+\./g, `§ ${n}.`); }
    return x;
  });
}

function sectionsFor(k, p, page) {
  const { H, E } = k;
  if (page.home) return Object.keys(H).filter((x) => !['projects', 'feedback'].includes(x)).map((x) => H[x]);
  if (page.ad) return k.ad.sections;
  if (page.eepHome) return [E.hero, E.stats, E.customers, E.kinds, E.trust, E.contacts].filter(Boolean);
  let b = 0;
  const out = [k.hero];
  for (const s of page.s) {
    if (typeof s === 'object') {
      const type = s.cards ? 'cards' : s.items ? 'items' : 'links';
      out.push(k.gen[type].replace(/\bB\.(t|list|note)\b/g, `pg.blocks.${b++}.$1`));
    } else if (s === 'contacts') out.push(H.contacts);
    else if (s === 'eep.accr' && !E.accr) { /* C4: аккредитация стоит рядом с тарифами, берём только её врезку */
      const box = E.tariffs.match(/<div style="border:2px solid #222;padding:24px;background:#fffaf0">[\s\S]*?<\/sc-for><\/div>/)[0];
      out.push(`<section>\n<div class="wrap" style="padding-top:64px">\n${box}\n</div>\n</section>`);
    } else {
      const [src, id] = s.split('.');
      const x = (src === 'home' ? H : E)[id] || (id === 'portals' && H.u2); /* в C4 порталы идут блоком без id */
      if (!x) throw new Error(`${k.name}: нет блока ${s}`);
      out.push(x);
    }
  }
  return out;
}

const DESC = 'MITWORK — казахстанская IT-компания по разработке электронных систем для бизнеса. Евразийский электронный портал закупок, E-Doc, GetContract.';
let count = 0;
for (const [name, d] of Object.entries(DESIGNS)) {
  const k = kit(name);
  const label = read(`src/${name}/home.html`).match(/<title>(.*?)<\/title>/)[1];
  for (const [p, page] of Object.entries(MW.pages)) {
    const depth = p.split('/').filter(Boolean).length, base = '../'.repeat(depth), root = '../../' + base;
    let list = renumber(name, sectionsFor(k, p, page));
    /* Отступ перед контактами, если предыдущий блок его не содержит. */
    list = list.flatMap((x, i) => {
      const last = i === list.length - 2 && !page.home && !page.ad;
      const pad = /padding-bottom|padding:/.test((x.match(/<div class="wrap[^>]*>/) || [''])[0]) || /margin-bottom/.test(x.slice(0, x.indexOf('>')));
      return last && !pad ? [x, '<div class="page-end"></div>'] : [x];
    });
    let body = list.join('\n\n')
      .replace(/(<sc-if value="\{\{ (\w+)\.isEep \}\}"[\s\S]*?)\{\{eepPage\}\}/g, '$1{{$2.more}}')
      .replaceAll('раздел обновляется из админ-панели', 'раздел обновляется через редактор сайта')
      .replace(/href="#(projects|feedback)"/g, 'href="{{clientsPage}}"');
    const sub = p.startsWith('eep/') ? '\n<nav class="subnav" aria-label="Раздел ЕЭП"><div class="wrap"><sc-for list="{{ subnav }}" as="n"><a href="{{n.h}}" target="{{n.tg}}" rel="noopener" style="{{n.st}}">{{n.t}}</a></sc-for></div></nav>' : '';
    const [bg, line, r, ink, sh] = d.dd;
    const vars = `<style>:root{--dd-bg:${bg};--dd-line:${line};--dd-r:${r};--dd-ink:${ink};--dd-sh:${sh || 'none'}}</style>`;
    const html = `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${page.home ? label : page.title + ' — ' + label}</title>
<meta name="description" content="${(page.lead || DESC).replace(/"/g, '&quot;')}">
${k.home.head.trim()}
${vars}
<link rel="stylesheet" href="${root}assets/site.css">
</head>
<body>
<div id="dc-root"></div>
<nav class="demo-bar" aria-label="Демо"><a href="${root}index.html">← Все дизайны</a></nav>
<script>window.DC_BASE="${base}";window.DC_PATH="${p}";</script>
<script src="${root}assets/content.js"></script>
<script src="${root}assets/pages.js"></script>
<script src="${root}assets/base.js"></script>
<script type="text/x-template" id="dc-tpl">
${k.home.root}

${k.header}${sub}
${body}

${k.footer}
</div>
</script>
${k.home.logic}
<script src="${root}assets/dc-runtime.js"></script>
</body>
</html>
`;
    const out = path.join(ROOT, 'designs', name, p, 'index.html');
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, html);
    count++;
  }
}
console.log(`Собрано страниц: ${count}`);

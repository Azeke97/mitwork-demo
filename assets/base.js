/* Общие значения для шаблонов: меню с учётом текущей страницы, контент, год. */
window.mwVals = function (o) {
  var M = window.MW, base = window.DC_BASE || '', path = window.DC_PATH || '';
  var boxes = o.whyBoxes || ['', '', ''];
  var n2 = function (i) { return (i < 9 ? '0' : '') + (i + 1); };
  function link(l) {
    var h = l.h || (base + l.p) || './', ext = /^https?:/.test(h);
    return { t: l.t, h: h, tg: ext ? '_blank' : '_self', a: ext ? '↗' : '→' };
  }
  function under(p) { return p && (path === p || path.indexOf(p) === 0); }
  var nav = M.nav.map(function (n) {
    var cur = under(n.p) || (n.kids || []).some(function (k) { return under(k.p); });
    return Object.assign(link(n), { st: cur ? o.on : o.off, cur: cur, has: !!n.kids, kids: (n.kids || []).map(link) });
  });
  var subnav = M.subnav.map(function (n) { return Object.assign(link(n), { st: n.p === path ? o.on : o.off }); });
  var moreOf = { eep: 'eep/', edoc: 'products/edoc/', gc: 'products/getcontract/' };
  var portals = M.portals.map(function (p, i) { return Object.assign({}, p, { host: p.url.replace(/^https?:\/\//, ''), n: n2(i), isEep: true, more: base + moreOf[p.key] }); });
  var b = o.blocks || { line: '', short: '', filt: '', big: '', ban: '' };
  var shapes = [[b.short, b.big, b.line, b.short], [b.line, b.line, b.ban, b.line, b.line], [b.filt, b.ban, b.line, b.short]];
  var ad = Object.assign({}, M.ad, { slots: M.ad.slots.map(function (s, i) { return Object.assign({}, s, { blocks: shapes[i] }); }) });
  var src = M.pages[path] || {}, pg = { title: src.title, lead: src.lead, crumb: src.crumb };
  if (src.s) {
    pg.b1 = link(src.b1); pg.b2 = link(src.b2);
    pg.side = src.side.map(link);
    pg.kick = src.crumb.split(' / ').pop();
    pg.blocks = src.s.filter(function (x) { return typeof x === 'object'; }).map(function (x) {
      return { t: x.cards || x.items || x.links, note: x.note || '', list: x.list.map(function (it, i) {
        if (x.links) return link(it);
        if (x.items) return { n: n2(i), t: it };
        return { n: n2(i), t: it.t, d: it.d, st: boxes[i % 3] };
      }) };
    });
  }
  return Object.assign({}, M, {
    base: base || './', pg: pg, nav: nav, subnav: subnav, footLinks: M.footLinks.map(link),
    eepPage: base + 'eep/', clientsPage: base + 'clients/',
    why: M.ad.why.map(function (w, i) { return Object.assign({}, w, { st: boxes[i % 3] }); }),
    accr: M.eep.accreditation.items.map(function (a, i) { return Object.assign({}, a, { st: i ? (o.hot || '') : (o.plain || '') }); }),
    kinds: M.eep.kinds.map(function (t, i) { return { n: n2(i), t: t }; }),
    trust: M.eep.trust.map(function (t, i) { return Object.assign({}, t, { n: n2(i), st: boxes[i % 3] }); }),
    nums: M.ad.numbers.map(function (n, i) { return Object.assign({}, n, { c: (o.cols || ['', '', ''])[i % 3] }); }),
    eepTariffs: M.eep.tariffs.map(function (t) { return Object.assign({}, t, { st: t.hot ? (o.tariffHot !== undefined ? o.tariffHot : (o.hot || '')) : (o.tariffPlain !== undefined ? o.tariffPlain : (o.plain || '')) }); }),
    portals: portals,
    ad: ad,
    geo: M.ad.geo.map(function (t, i) { return { n: n2(i), t: t, st: i === 0 ? (o.geoFirst || '') : (o.geoRest || '') }; }).concat([{ n: '', t: 'и другие страны', st: o.geoRest || '' }]),
    whoLine: M.eep.customers.who.join(' · '),
    areasLine: M.eep.suppliers.areas.join(' · '),
    adFirst: M.ad.desc.charAt(0),
    adRest: M.ad.desc.slice(1),
    geoLine: M.ad.geo.join(' · ') + ' и другие страны',
    adPhones: M.ad.phones.map(function (t) { return { t: t, h: 'tel:' + t.replace(/[^\d+]/g, '') }; }),
    vacancies: M.company.vacancies,
    support: M.company.support,
    social: M.company.social,
    year: new Date().getFullYear()
  });
};

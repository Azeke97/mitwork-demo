/* Общие значения для шаблонов: навигация с учётом текущей страницы, контент, год. */
window.mwVals = function (o) {
  var M = window.MW, base = window.DC_BASE || '', onAd = window.DC_PAGE === 'ad';
  var nav = M.nav.map(function (n) { return { t: n.t, h: base + n.a, st: o.off, cur: false }; });
  nav.splice(2, 0, { t: 'Реклама', h: onAd ? './' : base + 'advertisement/', st: onAd ? o.on : o.off, cur: onAd });
  var eepPage = base + 'eep/';
  var portals = M.portals.map(function (p, i) { return Object.assign({}, p, { host: p.url.replace(/^https?:\/\//, ''), n: '0' + (i + 1), isEep: p.key === 'eep', more: p.key === 'eep' ? eepPage : '' }); });
  var onEep = window.DC_PAGE === 'eep';
  var b = o.blocks || { line: '', short: '', filt: '', big: '', ban: '' };
  var shapes = [[b.short, b.big, b.line, b.short], [b.line, b.line, b.ban, b.line, b.line], [b.filt, b.ban, b.line, b.short]];
  var ad = Object.assign({}, M.ad, { slots: M.ad.slots.map(function (s, i) { return Object.assign({}, s, { blocks: shapes[i] }); }) });
  return Object.assign({}, M, {
    base: base || './',
    eepPage: onEep ? './' : eepPage,
    onEep: onEep,
    why: M.ad.why.map(function (w, i) { return Object.assign({}, w, { st: (o.whyBoxes || ['', '', ''])[i % 3] }); }),
    accr: M.eep.accreditation.items.map(function (a, i) { return Object.assign({}, a, { st: i ? (o.hot || '') : (o.plain || '') }); }),
    kinds: M.eep.kinds.map(function (t, i) { return { n: '0' + (i + 1), t: t }; }),
    trust: M.eep.trust.map(function (t, i) { return Object.assign({}, t, { n: '0' + (i + 1), st: (o.whyBoxes || ['', '', ''])[i % 3] }); }),
    nums: M.ad.numbers.map(function (n, i) { return Object.assign({}, n, { c: (o.cols || ['', '', ''])[i % 3] }); }),
    eepTariffs: M.eep.tariffs.map(function (t) { return Object.assign({}, t, { st: t.hot ? (o.tariffHot !== undefined ? o.tariffHot : (o.hot || '')) : (o.tariffPlain !== undefined ? o.tariffPlain : (o.plain || '')) }); }),
    onAd: onAd,
    nav: nav,
    about: M.about.map(function (n) { return { t: n.t, h: base + n.a, st: o.off }; }),
    aboutSt: o.off,
    ddm: o.dd || 'background:#fff;border:1px solid #e5e5e5;box-shadow:0 12px 30px rgba(0,0,0,.12)',
    portals: portals,
    ad: ad,
    geo: M.ad.geo.map(function (t, i) { return { n: (i < 9 ? '0' : '') + (i + 1), t: t, st: i === 0 ? (o.geoFirst || '') : (o.geoRest || '') }; }).concat([{ n: '', t: 'и другие страны', st: o.geoRest || '' }]),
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

(function () {
  'use strict';
  var TPL = document.getElementById('dc-tpl').textContent;
  var SRC = document.getElementById('dc-logic').textContent;
  var root = document.getElementById('dc-root');
  var handlers = [];
  var inst;

  window.DCLogic = function DCLogic(props) { this.props = props || {}; this.state = this.state || {}; };
  DCLogic.prototype.setState = function (p) {
    Object.assign(this.state, typeof p === 'function' ? p(this.state) : p);
    render();
  };
  DCLogic.prototype.forceUpdate = function () { render(); };

  function esc(v) {
    return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function lookup(path, scope) {
    path = path.trim();
    if (path === 'true') return true;
    if (path === 'false') return false;
    if (path === 'null') return null;
    if (/^-?\d+(\.\d+)?$/.test(path)) return Number(path);
    var parts = path.split('.'), v = scope;
    for (var i = 0; i < parts.length; i++) { if (v == null) return undefined; v = v[parts[i]]; }
    return v;
  }
  function attr(tag, name) {
    var m = new RegExp(name + '\\s*=\\s*"([^"]*)"').exec(tag);
    return m ? m[1] : null;
  }
  function holeVal(s, scope) {
    var m = /^\s*\{\{([^}]*)\}\}\s*$/.exec(s || '');
    return m ? lookup(m[1], scope) : s;
  }

  // Expand <sc-for>/<sc-if> blocks, then fill holes.
  function expand(tpl, scope) {
    var re = /<(\/?)(sc-for|sc-if)\b([^>]*)>/g, out = '', pos = 0, m;
    while ((m = re.exec(tpl))) {
      if (m[1]) continue;
      var open = m[0], kind = m[2], depth = 1, start = re.lastIndex, m2;
      var re2 = /<(\/?)(sc-for|sc-if)\b[^>]*>/g;
      re2.lastIndex = start;
      while ((m2 = re2.exec(tpl))) {
        if (m2[2] !== kind) continue;
        depth += m2[1] ? -1 : 1;
        if (!depth) break;
      }
      var inner = tpl.slice(start, m2.index);
      out += fill(tpl.slice(pos, m.index), scope);
      if (kind === 'sc-for') {
        var list = holeVal(attr(open, 'list'), scope) || [];
        var as = attr(open, 'as') || 'item';
        for (var i = 0; i < list.length; i++) {
          var s = Object.create(scope); s[as] = list[i]; s.$index = i;
          out += expand(inner, s);
        }
      } else if (holeVal(attr(open, 'value'), scope)) {
        out += expand(inner, scope);
      }
      pos = re2.lastIndex;
      re.lastIndex = pos;
    }
    return out + fill(tpl.slice(pos), scope);
  }
  function fill(s, scope) {
    s = s.replace(/\son([A-Z]\w*)\s*=\s*"\{\{([^}]*)\}\}"/g, function (_, ev, p) {
      var fn = lookup(p, scope);
      if (typeof fn !== 'function') return '';
      handlers.push(fn);
      return ' data-dc-ev="' + ev.toLowerCase() + ':' + (handlers.length - 1) + '"';
    });
    return s.replace(/\{\{([^}]*)\}\}/g, function (_, p) { return esc(lookup(p, scope)); });
  }
  function render() {
    handlers = [];
    var vals = inst.renderVals ? inst.renderVals() : {};
    root.innerHTML = expand(TPL, vals);
  }
  ['click', 'input', 'change'].forEach(function (type) {
    root.addEventListener(type, function (e) {
      var el = e.target.closest('[data-dc-ev]');
      if (!el) return;
      var spec = el.getAttribute('data-dc-ev').split(':');
      if (spec[0] === type && handlers[+spec[1]]) handlers[+spec[1]](e);
    });
  });

  var Component = new Function(SRC + '\n;return Component;')();
  inst = new Component({});
  if (!inst.state) inst.state = {};
  render();
  if (inst.componentDidMount) inst.componentDidMount();
})();

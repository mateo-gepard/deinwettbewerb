#!/usr/bin/env python3
"""Build a self-contained index.html from the Claude Design .dc.html sources,
wired to the generated competition dataset (competitions.js).

The .dc.html files use a React-based template language (support.js runtime):
  {{ expr }}  interpolation | <sc-if> conditional | <sc-for as=x> repeat
  <dc-import> embed component | onClick="{{fn}}" | style-hover="..."
We reuse the original templates + logic, swap React iconFor -> string ICON(),
replace the inline data with window.COMPS_DATA/CATS_DATA, and make the display
logic tolerant of derived fields (null deadlines, count-less funnels).
"""
import json, re, time

def inner_xdc(src):
    o = re.search(r'<x-dc(?:\s[^>]*)?>', src)
    return src[o.end():src.rindex('</x-dc>')]

def extract_helmet(frag):
    m = re.search(r'<helmet>(.*?)</helmet>', frag, re.S)
    helmet = m.group(1) if m else ''
    return helmet, (frag[:m.start()] + frag[m.end():] if m else frag)

def extract_script_body(src):
    i = src.index('data-dc-script'); gt = src.index('>', i)
    return src[gt+1:src.index('</script>', gt)].strip()

def cut(s, start_anchor, end_anchor, replacement):
    a = s.index(start_anchor); b = s.index(end_anchor, a)
    return s[:a] + replacement + s[b:]

def must_replace(s, old, new):
    assert old in s, "anchor not found: " + old[:60]
    return s.replace(old, new)

def load_generated_counts(path):
    src = open(path).read()
    comps_m = re.search(r'window\.COMPS_DATA\s*=\s*(\[.*?\]);\s*window\.CATS_DATA\s*=', src, re.S)
    cats_m = re.search(r'window\.CATS_DATA\s*=\s*(\{.*?\});\s*$', src, re.S)
    if not comps_m or not cats_m:
        raise ValueError('Could not parse generated dataset counts from ' + path)
    comps = json.loads(comps_m.group(1))
    cats = json.loads(cats_m.group(1))
    return len(comps), len(cats)

DATA_COUNT, CAT_COUNT = load_generated_counts('competitions.js')

# ---------- theming (build layer): map the neutral "chrome" palette -> CSS vars ----------
# Only CSS-context colors are themed. Colors that sit in SVG presentation attributes
# (fill="#.."/stroke="#..") are skipped via a quote lookbehind, since var() is invalid
# there — so the logo + category icon colors stay literal. Category/identity hues are
# never in the map, so they remain constant across themes.
_HEX_VARS = [
    ('181612', 'var(--ink)'),  ('5a554a', 'var(--ink2)'), ('8c8676', 'var(--muted)'),
    ('f2eee4', 'var(--bg)'),   ('ece6d6', 'var(--bg2)'),  ('fbf9f2', 'var(--card)'),
    ('2438d6', 'var(--accent)'), ('e0a52c', 'var(--gold)'),
]
_RGBA_VARS = {
    (24, 22, 18): 'var(--ink)',   (242, 238, 228): 'var(--bg)',
    (236, 230, 214): 'var(--bg2)', (251, 249, 242): 'var(--card)',
    (36, 56, 214): 'var(--accent)', (224, 165, 44): 'var(--gold)',
}
def _rgba_repl(m):
    var = _RGBA_VARS.get((int(m.group(1)), int(m.group(2)), int(m.group(3))))
    if not var:
        return m.group(0)
    pct = '%g' % (float(m.group(4)) * 100)
    return 'color-mix(in srgb, %s %s%%, transparent)' % (var, pct)
def themeify(s):
    s = re.sub(r'(?<![\"\'])rgba\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*([0-9.]+)\s*\)', _rgba_repl, s)
    for hx, var in _HEX_VARS:
        s = re.sub('(?i)(?<![\"\'])#' + hx, var, s)
    return s

pod = open('Podium.dc.html').read()
card = open('CompetitionCard.dc.html').read()

pod_helmet, pod_tmpl = extract_helmet(inner_xdc(pod))
_, card_tmpl = extract_helmet(inner_xdc(card))

# ---------- template fixes (derived-data tolerance + real counts) ----------
pod_tmpl = must_replace(pod_tmpl,
    '{{ dc.daysLeft }} <span style="font-size:14px; font-weight:700;">Tage</span>',
    '{{ dc.daysBig }}<span style="font-size:14px; font-weight:700;">{{ dc.daysUnit }}</span>')
pod_tmpl = re.sub(r'(>)\d+(</span><span [^>]*>Themenfelder<)', r'\g<1>%s\g<2>' % CAT_COUNT, pod_tmpl)
pod_tmpl = re.sub(r'\b\d+\+?(?=\s+Wettbewerbe)', str(DATA_COUNT), pod_tmpl)
pod_tmpl = must_replace(pod_tmpl,
    'Wie viele Teilnehmende es je Stufe gibt — und wie weit du kommen kannst.',
    'Der typische Weg durch die Runden — von der ersten Stufe bis zum Finale.')

# ---------- logic: swap React iconFor -> ICON(), wire dataset, harden ----------
logic = extract_script_body(pod)
i1 = logic.index('iconFor(key,color){'); i2 = logic.index('go(s){', i1)
logic = logic[:i1] + 'iconFor(key,color){ return ICON(key,color); }\n\n  ' + logic[i2:]
assert 'React' not in logic

logic = cut(logic, 'CATS = {', 'PROJECT_TYPES = [', 'CATS = window.CATS_DATA;\n\n  ')
logic = cut(logic, 'COMPS = [', 'SCAN_LABELS =', 'COMPS = window.COMPS_DATA;\n\n  ')

logic = must_replace(logic,
    "    savedIds: ['jufo','startupteens'],\n    phaseProgress: { jufo:1, startupteens:0 },",
    "    savedIds: ['jugend-forscht','bundeswettbewerb-informatik'],\n    phaseProgress: { 'jugend-forscht':1, 'bundeswettbewerb-informatik':0 },")

# urgencyColor null-guard + makeDisplay daysBig/daysUnit are baked into the source now.

# detail funnel null-safety is baked into the source now.


# dashboard null-safety (dayVals, null-last sort, filtered pins) is baked into the source now.

logic = re.sub(r'\b\d+\+?(?=\s+Wettbewerbe)', str(DATA_COUNT), logic)
logic = logic.replace('aus acht Themenfeldern', 'aus %d Themenfeldern' % CAT_COUNT)

PODIUM_TEMPLATE = json.dumps(themeify(pod_tmpl))
CARD_TEMPLATE = json.dumps(themeify(card_tmpl))
HEAD_EXTRA = themeify(pod_helmet) + "\n<style>@keyframes pdmCardRing{from{stroke-dashoffset:150.8;}}</style>"

RUNTIME = r'''
function ICON(key, color){
  var c = color || '#181612';
  function p(d){ return '<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>'; }
  function svg(inner){ return '<svg width="20" height="20" viewBox="0 0 24 24" style="display:block">'+inner+'</svg>'; }
  switch(key){
    case 'forschung': return svg('<circle cx="12" cy="12" r="2.2" fill="'+c+'"/><ellipse cx="12" cy="12" rx="10" ry="4.2" fill="none" stroke="'+c+'" stroke-width="1.7"/><ellipse cx="12" cy="12" rx="10" ry="4.2" fill="none" stroke="'+c+'" stroke-width="1.7" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4.2" fill="none" stroke="'+c+'" stroke-width="1.7" transform="rotate(120 12 12)"/>');
    case 'mathematik': return svg(p('M6 8h12')+p('M9.5 8v9')+p('M15 8v9'));
    case 'informatik': return svg(p('M9 7l-4 5 4 5')+p('M15 7l4 5-4 5')+p('M13.2 6l-2.4 12'));
    case 'technik': return svg('<circle cx="12" cy="12" r="3" fill="none" stroke="'+c+'" stroke-width="1.8"/>'+p('M12 3.5v2.2M12 18.3v2.2M3.5 12h2.2M18.3 12h2.2M6 6l1.6 1.6M16.4 16.4L18 18M18 6l-1.6 1.6M7.6 16.4L6 18'));
    case 'wirtschaft': return svg(p('M4 18l5-5 3 3 7.5-7.5')+p('M16 8h3.5V11.5'));
    case 'sprache': return svg(p('M4 5h11a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H9l-4 3v-3a2 2 0 0 1-1-1.7V7a2 2 0 0 1 2-2z'));
    case 'gesellschaft': return svg('<circle cx="9" cy="8.5" r="2.6" fill="none" stroke="'+c+'" stroke-width="1.8"/>'+p('M3.5 19v-1a5.5 5.5 0 0 1 11 0v1')+'<circle cx="17" cy="9.5" r="2" fill="none" stroke="'+c+'" stroke-width="1.7"/>'+p('M15.5 13.4A4.6 4.6 0 0 1 20.5 18v1'));
    case 'umwelt': return svg(p('M5 19C5 11 11 5 19 5c0 8-6 14-14 14z')+p('M7.5 16.5C10 13 13 10.5 16.5 8.5'));
    case 'kunst': return svg('<circle cx="8" cy="16.5" r="2.4" fill="'+c+'"/><circle cx="16.5" cy="14" r="2.4" fill="'+c+'"/>'+p('M10.4 16.5V6l8.5-2v10'));
    default: return svg('<circle cx="12" cy="12" r="7" fill="none" stroke="'+c+'" stroke-width="1.9"/>');
  }
}

var _renderQueued = false;
function scheduleRender(){
  if(_renderQueued) return;
  _renderQueued = true;
  requestAnimationFrame(function(){ _renderQueued = false; render(); });
}
class DCLogic {
  setState(patch){
    var next = (typeof patch === 'function') ? patch(this.state) : patch;
    this.state = Object.assign({}, this.state, next);
    if(this.state && this.state.savedIds){ try{ localStorage.setItem('podium_saved', JSON.stringify({ids:this.state.savedIds, phases:this.state.phaseProgress||{}})); }catch(e){} }
    if(next && next.answers){ try{ localStorage.setItem('podium_profile', JSON.stringify(next.answers)); }catch(e){} }
    if(this._mounted) scheduleRender();
  }
}

__LOGIC__

function toArray(nl){ return Array.prototype.slice.call(nl); }
function braceExpr(v){ if(v==null) return null; var m=/\{\{([^}]+)\}\}/.exec(v); return m ? m[1] : v; }
function resolve(expr, scope){
  expr = (expr||'').trim();
  if(expr === 'true') return true;
  if(expr === 'false') return false;
  var parts = expr.split('.'), v = scope;
  for(var i=0;i<parts.length;i++){ if(v==null) return undefined; v = v[parts[i]]; }
  return v;
}
function interp(str, scope){
  return str.replace(/\{\{([^}]+)\}\}/g, function(_, e){ var v = resolve(e, scope); return v==null ? '' : String(v); });
}
function renderText(text, scope, parent){
  var re = /\{\{([^}]+)\}\}/g, last = 0, m;
  while((m = re.exec(text))){
    if(m.index > last) parent.appendChild(document.createTextNode(text.slice(last, m.index)));
    var v = resolve(m[1], scope);
    if(typeof v === 'string' && v.charAt(0) === '<'){
      var tmp = document.createElement('span');
      tmp.style.cssText = 'display:inline-flex;align-items:center;justify-content:center;';
      tmp.innerHTML = v;
      parent.appendChild(tmp);
    } else {
      parent.appendChild(document.createTextNode(v==null ? '' : String(v)));
    }
    last = re.lastIndex;
  }
  if(last < text.length) parent.appendChild(document.createTextNode(text.slice(last)));
}
function attachHover(el, scope){
  var hover = interp(el.__hover, scope), base = el.getAttribute('style') || '';
  el.addEventListener('mouseenter', function(){ el.setAttribute('style', base + ';' + hover); });
  el.addEventListener('mouseleave', function(){ el.setAttribute('style', base); });
}
function renderNodes(nodes, scope, out){
  for(var n=0;n<nodes.length;n++){
    var node = nodes[n];
    if(node.nodeType === 3){
      if(node.textContent.indexOf('{{') >= 0) renderText(node.textContent, scope, out);
      else out.appendChild(document.createTextNode(node.textContent));
      continue;
    }
    if(node.nodeType !== 1) continue;
    var tag = node.tagName.toLowerCase();
    if(tag === 'helmet') continue;
    if(tag === 'sc-if'){
      if(resolve(braceExpr(node.getAttribute('value')), scope))
        renderNodes(toArray(node.childNodes), scope, out);
      continue;
    }
    if(tag === 'sc-for'){
      var list = resolve(braceExpr(node.getAttribute('list')), scope) || [];
      var as = node.getAttribute('as');
      for(var li=0; li<list.length; li++){
        var child = Object.assign({}, scope); child[as] = list[li];
        renderNodes(toArray(node.childNodes), child, out);
      }
      continue;
    }
    if(tag === 'dc-import'){
      var comp = resolve(braceExpr(node.getAttribute('comp')), scope);
      renderNodes(CARD_NODES, { comp: comp, icon: ICON(comp.catKey, comp.catColor) }, out);
      continue;
    }
    var el = document.createElement(tag), attrs = node.attributes;
    for(var a=0;a<attrs.length;a++){
      var name = attrs[a].name, val = attrs[a].value;
      if(name.indexOf('hint-') === 0) continue;
      if(name === 'onclick' || name === 'oninput' || name === 'onchange' || name === 'onkeyup'){
        var _evt = name.slice(2);
        (function(fn){ if(typeof fn === 'function') el.addEventListener(_evt, function(ev){ fn(ev); }); })(resolve(braceExpr(val), scope));
        continue;
      }
      if(name === 'style'){ el.setAttribute('style', interp(val, scope)); continue; }
      if(name === 'style-hover'){ el.__hover = val; continue; }
      if(name === 'value' && (tag === 'input' || tag === 'textarea')){ continue; }
      el.setAttribute(name, interp(val, scope));
    }
    if(tag === 'input' || tag === 'textarea'){ var _vx = node.getAttribute('value'); if(_vx != null) el.value = interp(_vx, scope); }
    if(el.__hover != null) attachHover(el, scope);
    renderNodes(toArray(node.childNodes), scope, el);
    out.appendChild(el);
  }
}
function parseTemplate(html){
  var doc = new DOMParser().parseFromString('<div id="__r">' + html + '</div>', 'text/html');
  return toArray(doc.getElementById('__r').childNodes);
}
var PODIUM_NODES = parseTemplate(__PODIUM_TEMPLATE__);
var CARD_NODES = parseTemplate(__CARD_TEMPLATE__);

var app = new Component();
app.state = app.state || {};
try{
  var _hy = JSON.parse(localStorage.getItem('podium_saved') || 'null');
  if(_hy && _hy.ids){ app.state.savedIds = _hy.ids; if(_hy.phases) app.state.phaseProgress = _hy.phases; }
}catch(e){}
try{
  var _pf = JSON.parse(localStorage.getItem('podium_profile') || 'null');
  if(_pf && typeof _pf === 'object') app.state.answers = Object.assign({}, app.state.answers, _pf);
}catch(e){}
// ---------- motion runtime: view transitions, one-shot reveals, toasts, confetti ----------
var _lastViewKey = null, _hadPalette = false, _inVT = false, _reduced = false;
try{ _reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){}

function viewKeyOf(st){ return [st.screen, st.quizStep, st.activeId, st.browseFilter].join('|'); }

function runCountUps(root){
  if(_reduced) return;
  toArray(root.querySelectorAll('[data-countup]')).forEach(function(el){
    var m = /^\s*(\d+)([\s\S]*)$/.exec(el.textContent || '');
    if(!m) return;
    var target = parseInt(m[1], 10), suffix = m[2] || '';
    if(!target) return;
    var dur = Math.min(1100, 420 + target * 2), t0 = null;
    function frame(t){
      if(t0 == null) t0 = t;
      var p = Math.min(1, (t - t0) / dur);
      el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3))) + suffix;
      if(p < 1 && el.isConnected) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  });
}

function wireIO(root){
  var els = toArray(root.querySelectorAll('[data-io]'));
  if(!els.length) return;
  if(_reduced || !('IntersectionObserver' in window)){ els.forEach(function(el){ el.classList.add('io-on'); }); return; }
  var obs = new IntersectionObserver(function(entries){
    entries.forEach(function(en){ if(en.isIntersecting){ en.target.classList.add('io-on'); obs.unobserve(en.target); } });
  }, { rootMargin: '0px 0px -8% 0px' });
  els.forEach(function(el){ obs.observe(el); });
}

window.PDM_TOAST = function(msg, kind){
  var host = document.getElementById('pdmToasts');
  if(!host){ host = document.createElement('div'); host.id = 'pdmToasts'; document.body.appendChild(host); }
  while(host.children.length >= 3) host.removeChild(host.firstChild);
  var t = document.createElement('div'); t.className = 'pdmToast';
  var ic = document.createElement('span'); ic.className = 'pdmToastIc' + (kind === 'remove' ? ' pdmToastNeutral' : '');
  ic.textContent = (kind === 'remove') ? '–' : '✓';
  var tx = document.createElement('span'); tx.textContent = msg;
  t.appendChild(ic); t.appendChild(tx); host.appendChild(t);
  setTimeout(function(){ t.classList.add('out'); }, 2300);
  setTimeout(function(){ if(t.parentNode) t.parentNode.removeChild(t); }, 2750);
};

function PDM_BURST(cx, cy){
  if(_reduced || !document.body.animate) return;
  var colors = ['#2438D6', '#E0A52C', '#1F8A5B', '#D8431F', '#7A3CC9', '#1D9AA8'];
  var wrap = document.createElement('div');
  wrap.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;z-index:96;pointer-events:none;';
  document.body.appendChild(wrap);
  for(var i = 0; i < 26; i++){
    var p = document.createElement('div');
    var sz = 5 + Math.random() * 6;
    p.style.cssText = 'position:absolute;width:' + sz + 'px;height:' + (sz * 1.4) + 'px;border-radius:2px;left:' + cx + 'px;top:' + cy + 'px;background:' + colors[i % colors.length] + ';';
    wrap.appendChild(p);
    var ang = (-Math.PI / 2) + (Math.random() - 0.5) * 1.9;
    var v = 110 + Math.random() * 150;
    var dx = Math.cos(ang) * v, dy = Math.sin(ang) * v;
    p.animate([
      { transform: 'translate(0,0) rotate(0deg)', opacity: 1 },
      { transform: 'translate(' + (dx * 0.7) + 'px,' + (dy * 0.8) + 'px) rotate(' + (180 + Math.random() * 180) + 'deg)', opacity: 1, offset: 0.55 },
      { transform: 'translate(' + dx + 'px,' + (dy + 170) + 'px) rotate(' + (360 + Math.random() * 220) + 'deg)', opacity: 0 }
    ], { duration: 950 + Math.random() * 450, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' });
  }
  setTimeout(function(){ if(wrap.parentNode) wrap.parentNode.removeChild(wrap); }, 1700);
}

function paint(entered){
  var root = document.getElementById('app');
  var ae = document.activeElement;
  var fk = (ae && ae.getAttribute) ? ae.getAttribute('data-focus-key') : null;
  var selS = (fk && ae.selectionStart != null) ? ae.selectionStart : null;
  var selE = (fk && ae.selectionEnd != null) ? ae.selectionEnd : null;
  root.innerHTML = '';
  renderNodes(PODIUM_NODES, app.renderVals(), root);
  if(!entered){
    // Re-Render ohne Screen-Wechsel: Eintritts-Animationen nicht wiederholen.
    toArray(root.querySelectorAll('.rv, .rvp')).forEach(function(el){ el.classList.remove('rv'); el.classList.remove('rvp'); });
    toArray(root.querySelectorAll('.pdmStagger')).forEach(function(el){ el.classList.remove('pdmStagger'); });
    toArray(root.querySelectorAll('.pdmFitFill')).forEach(function(el){ el.classList.remove('pdmFitFill'); });
    toArray(root.querySelectorAll('.pdmDrawPath')).forEach(function(el){ el.classList.remove('pdmDrawPath'); });
    toArray(root.querySelectorAll('.pdmPed.anim')).forEach(function(el){ el.classList.remove('anim'); });
    toArray(root.querySelectorAll('[data-io]')).forEach(function(el){ el.classList.add('io-on'); });
  }
  if(fk){ var fe = root.querySelector('[data-focus-key="'+fk+'"]'); if(fe){ try{ fe.focus(); if(selS != null && fe.setSelectionRange) fe.setSelectionRange(selS, selE); }catch(e){} } }
  var pal = root.querySelector('.pdmPalettePanel');
  if(pal && !_hadPalette){
    pal.classList.add('in');
    var pw = root.querySelector('.pdmPaletteWrap'); if(pw) pw.classList.add('in');
  }
  _hadPalette = !!pal;
  if(entered){
    runCountUps(root);
    wireIO(root);
    if(app.state.screen === 'results'){
      setTimeout(function(){
        var el = root.querySelector('[data-burst]');
        if(el && parseInt(el.getAttribute('data-burst'), 10) > 0){
          var r = el.getBoundingClientRect();
          if(r.width || r.height) PDM_BURST(r.left + Math.min(240, r.width / 2), Math.max(30, r.top + r.height / 2));
        }
      }, 400);
    }
  }
}

function render(){
  var vk = viewKeyOf(app.state || {});
  var entered = (vk !== _lastViewKey);
  _lastViewKey = vk;
  if(entered && !_reduced && !_inVT && document.startViewTransition){
    _inVT = true;
    try{
      var vt = document.startViewTransition(function(){ paint(true); });
      vt.finished.then(function(){ _inVT = false; }, function(){ _inVT = false; });
    }catch(e){ _inVT = false; paint(true); }
  } else {
    paint(entered);
  }
}
app._mounted = true;
document.getElementById('app').setAttribute('data-enter', '');
render();
if(app.componentDidMount) app.componentDidMount();
'''

runtime = (RUNTIME
           .replace('__LOGIC__', logic)
           .replace('__PODIUM_TEMPLATE__', PODIUM_TEMPLATE)
           .replace('__CARD_TEMPLATE__', CARD_TEMPLATE))

ver = str(int(time.time()))
html = """<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>DeinWettbewerb — Finde den Wettbewerb, der dich gewinnen lässt</title>
__HEAD_EXTRA__
<style>
  /* ---- base color tokens ---- */
  :root{
    --bg:#F2EEE4; --bg2:#ECE6D6; --card:#FBF9F2;
    --ink:#181612; --ink2:#5A554A; --muted:#8C8676;
    --accent:#2438D6; --gold:#E0A52C; --accent-ink:#FBF9F2;
  }
  *{ -webkit-tap-highlight-color:transparent; }
  body{ color:var(--ink); -moz-osx-font-smoothing:grayscale; }
  #app{ min-height:100vh; }
  a{ color:inherit; }
  input, textarea, button{ font-family:inherit; }
  input:focus, textarea:focus{ outline:2px solid var(--accent); outline-offset:1px; }
</style>
</head>
<body>
<div id="app"></div>
<script src="competitions.js?v=__VER__"></script>
<script>
__RUNTIME__
</script>
</body>
</html>
"""
html = (html.replace('__HEAD_EXTRA__', HEAD_EXTRA)
            .replace('__VER__', ver)
            .replace('__RUNTIME__', runtime))

open('index.html', 'w').write(html)
print('Wrote index.html (%d bytes)' % len(html))

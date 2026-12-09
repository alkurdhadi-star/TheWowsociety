/* WOW Studio — the private editing portal.
   Loaded only for people who can edit this artifact. Public visitors never receive it.
   It hides the public page, shows the site's pages in a live preview with the editor,
   and publishes every change as a new version of the website. */
(function () {
  if (window.wowStudio || document.getElementById('wow-studio')) return;
  var doc = document, root = doc.documentElement;
  var MAIN = !!doc.getElementById('pg-uni');           /* theWOWsociety site (with WOW UNI inside) or the WOW UNI site */
  var UNI_PAGES = [
    { r: '', l: 'WOW UNI page' }, { r: 'become-a-partner', l: 'WOW UNI partners' }, { r: 'communities', l: 'Community board' },
    { r: 'capsules', l: 'Capsules' }, { r: 'internships', l: 'Internships' }
  ];
  var GROUPS = MAIN ? [
    { kind: 'main', src: 'index.html', title: 'theWOWsociety', pages: [
      { r: '', l: 'Home' }, { r: 'communities', l: 'Communities' }, { r: 'capsules', l: 'Capsules' },
      { r: 'become-a-partner', l: 'Partners' }, { r: 'wow-story', l: 'The WOW Story' }] },
    { kind: 'uni', src: 'wowuni/index.html', title: 'Communities · WOW UNI', sub: true, pages: UNI_PAGES }
  ] : [
    { kind: 'main', src: 'index.html', title: 'WOW UNI', pages: UNI_PAGES }
  ];
  var KEY = 'wow-studio-page';
  var HOST = window.wowStudioHost || null;              /* set by the live Studio page (studio/index.html); absent inside Claude */

  /* ---------- styles ---------- */
  var css = doc.createElement('style');
  css.textContent = [
    'html.wst-on,html.wst-on body{overflow:hidden!important;height:100%}',
    'html.wst-on body>*:not(#wow-studio):not(script):not(style){display:none!important}',
    '#wow-studio{position:fixed;inset:0;z-index:2147483000;display:grid;grid-template-columns:260px 1fr;grid-template-rows:60px 1fr;background:#1A1D21;color:#F4F5F7;font-family:"Archivo",system-ui,sans-serif;-webkit-font-smoothing:antialiased}',
    'html:not(.wst-on) #wow-studio{display:none}',
    '#wow-studio *{box-sizing:border-box;text-transform:none;letter-spacing:normal}',
    '#wow-studio button{appearance:none;-webkit-appearance:none;margin:0;min-height:0;box-shadow:none;text-decoration:none}',
    '.wst-top{grid-column:1/-1;display:flex;align-items:center;gap:14px;padding:0 16px 0 20px;border-bottom:1px solid rgba(244,245,247,.08)}',
    '.wst-brand{display:flex;align-items:center;gap:10px;font-size:15px;letter-spacing:-.01em;white-space:nowrap}',
    '.wst-name{font-style:normal}',
    '.wst-brand b{font-weight:900}.wst-brand i{width:8px;height:8px;border-radius:50%;background:#FFC20D;display:inline-block}',
    '.wst-brand span{text-transform:uppercase!important;letter-spacing:.16em!important;font-family:"Geist Mono",ui-monospace,monospace;font-size:11px;letter-spacing:.16em;color:#9AA0A8;text-transform:uppercase;margin-left:4px}',
    '.wst-sp{flex:1}',
    '.wst-seg{display:flex;background:rgba(244,245,247,.06);border-radius:999px;padding:3px}',
    '.wst-seg button{border:0;background:none;color:#9AA0A8;font:600 13px/1 inherit;font-family:inherit;padding:9px 14px;border-radius:999px;cursor:pointer}',
    '.wst-seg button[aria-pressed=true]{background:#F4F5F7;color:#1A1D21}',
    '.wst-btn{border:1px solid rgba(244,245,247,.18);background:none;color:#F4F5F7;font:600 13px/1 inherit;font-family:inherit;padding:11px 16px;border-radius:999px;cursor:pointer;white-space:nowrap}',
    '.wst-btn:hover{background:rgba(244,245,247,.08)}',
    '.wst-side{overflow:auto;padding:18px 12px 24px;border-right:1px solid rgba(244,245,247,.08)}',
    '.wst-g{margin-bottom:22px}',
    '.wst-side .wst-gt{text-transform:uppercase!important;letter-spacing:.16em!important;font-family:"Geist Mono",ui-monospace,monospace;font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:#7D838B;padding:0 12px 8px}',
    '.wst-side .wst-p{display:flex!important;flex-direction:row!important;grid-template-columns:none;justify-content:flex-start;align-items:center;gap:10px;width:100%;text-align:left;border:0;background:none;color:#D5D8DD;font:500 14px/1.2 inherit;font-family:inherit;padding:11px 12px;border-radius:10px;cursor:pointer}',
    '.wst-p:hover{background:rgba(244,245,247,.06)}',
    '.wst-p[aria-current=true]{background:#F4F5F7;color:#1A1D21;font-weight:600}',
    '.wst-p i{width:6px;height:6px;border-radius:50%;background:currentColor;opacity:.35;flex:none}',
    '.wst-p[aria-current=true] i{background:#FFC20D;opacity:1}',
    '.wst-side .wst-sub{margin:-12px 0 22px 14px;padding-left:8px;border-left:1px solid rgba(244,245,247,.12)}',
    '.wst-side .wst-help{font-family:inherit;text-transform:none;letter-spacing:normal;margin:8px 12px 0;padding:14px;border-radius:12px;background:rgba(244,245,247,.05);font-size:12.5px;line-height:1.55;color:#9AA0A8}',
    '.wst-help b{color:#F4F5F7;font-weight:600}',
    '.wst-stage{position:relative;overflow:hidden;background:#24272B;display:flex;justify-content:center}',
    '.wst-stage iframe{border:0;width:100%;height:100%;background:#F4F5F7;display:none}',
    '.wst-stage iframe.on{display:block}',
    '.wst-stage.mob{padding:18px 0}',
    '.wst-stage.mob iframe{width:390px;max-width:100%;border-radius:22px;box-shadow:0 30px 80px rgba(0,0,0,.45)}',
    '.wst-sel{display:none;flex:1;min-width:0;background:rgba(244,245,247,.06);color:#F4F5F7;border:0;border-radius:999px;padding:10px 14px;font:600 13px inherit;font-family:inherit}',
    '.wst-sel option,.wst-sel optgroup{color:#1A1D21}',
    '.wst-site{display:none;background:rgba(244,245,247,.06);border-radius:999px;padding:3px}',
    '.wst-site button{flex:1;border:0;background:none;color:#9AA0A8;font:500 14px/1 inherit;font-family:inherit;padding:11px 10px;border-radius:999px;cursor:pointer;white-space:nowrap}',
    '.wst-site button b{font-weight:900}',
    '.wst-site button[aria-pressed=true]{background:#F4F5F7;color:#1A1D21}',
    '#wow-studio-back{position:fixed;left:16px;bottom:16px;z-index:2147483000;display:none;align-items:center;gap:9px;border:0;border-radius:999px;background:#1A1D21;color:#F4F5F7;font:600 13px/1 "Archivo",system-ui,sans-serif;padding:13px 16px 13px 13px;box-shadow:0 14px 40px rgba(0,0,0,.35);cursor:pointer}',
    '#wow-studio-back i{width:8px;height:8px;border-radius:50%;background:#FFC20D}',
    'html.wst-view #wow-studio-back{display:inline-flex}',
    '@media (max-width:820px){#wow-studio{grid-template-columns:1fr;grid-template-rows:auto 1fr}.wst-top{flex-wrap:wrap;padding:10px 12px;gap:10px}.wst-side,.wst-seg{display:none}.wst-site:not(:empty){display:flex;order:2;flex-basis:100%}.wst-sel{display:block;order:3;flex-basis:100%}.wst-brand span{display:none}}'
  ].join('\n');
  doc.head.appendChild(css);

  /* ---------- layout ---------- */
  var box = doc.createElement('div'); box.id = 'wow-studio'; box.setAttribute('role', 'application'); box.setAttribute('aria-label', 'WOW Studio');
  box.innerHTML =
    '<div class="wst-top"><div class="wst-brand"><i></i><em class="wst-name">' + (MAIN ? 'the<b>WOW</b>society' : '<b>WOW</b> UNI') + '</em><span>Studio</span></div>' +
    '<div class="wst-sp"></div>' +
    '<div class="wst-seg" role="group" aria-label="Preview size"><button type="button" data-dev="d" aria-pressed="true">Desktop</button><button type="button" data-dev="m" aria-pressed="false">Mobile</button></div>' +
    '<button type="button" class="wst-btn" data-view>View public site</button>' +
    '<div class="wst-site" role="group" aria-label="Site to edit"></div>' +
    '<select class="wst-sel" aria-label="Page to edit"></select></div>' +
    '<div class="wst-side" role="navigation" aria-label="Pages"></div>' +
    '<div class="wst-stage"></div>';
  doc.body.appendChild(box);
  var back = doc.createElement('button'); back.id = 'wow-studio-back'; back.type = 'button'; back.innerHTML = '<i></i>Back to Studio'; doc.body.appendChild(back);

  var side = box.querySelector('.wst-side'), stage = box.querySelector('.wst-stage'), sel = box.querySelector('.wst-sel');
  var siteEl = box.querySelector('.wst-site'), lastPage = {};
  siteEl.innerHTML = GROUPS.length > 1 ? GROUPS.map(function (g) { return '<button type="button" data-kind="' + g.kind + '" aria-pressed="false">' + (g.kind === 'uni' ? '<b>WOW</b> UNI' : 'the<b>WOW</b>society') + '</button>'; }).join('') : '';
  function fillSel(kind) {
    var g = GROUPS.filter(function (x) { return x.kind === kind; })[0]; if (!g) return;
    if (sel.getAttribute('data-kind') !== kind) { sel.innerHTML = g.pages.map(function (p) { return '<option value="' + g.kind + ':' + p.r + '">' + p.l + '</option>'; }).join(''); sel.setAttribute('data-kind', kind); }
    [].forEach.call(siteEl.querySelectorAll('button'), function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-kind') === kind ? 'true' : 'false'); });
  }
  siteEl.addEventListener('click', function (e) { var b = e.target.closest('button[data-kind]'); if (b) show(lastPage[b.getAttribute('data-kind')] || b.getAttribute('data-kind') + ':'); });
  var html = '', opts = '';
  GROUPS.forEach(function (g, gi) {
    html += '<div class="wst-g' + (g.sub ? ' wst-sub' : '') + '"><div class="wst-gt">' + g.title + '</div>';
    opts += '<optgroup label="' + g.title + '">';
    g.pages.forEach(function (p) {
      var id = g.kind + ':' + p.r;
      html += '<button type="button" class="wst-p" data-id="' + id + '"><i></i>' + p.l + '</button>';
      opts += '<option value="' + id + '">' + p.l + '</option>';
    });
    html += '</div>'; opts += '</optgroup>';
  });
  html += '<div class="wst-help"><b>Only you see this.</b> Visitors get the public website with no editing tools. Click any text or photo in the preview to edit it, then press <b>Publish</b> in the panel.</div>';
  side.innerHTML = html;

  /* ---------- previews (one live frame per site area, so unpublished edits survive page switches) ---------- */
  var frames = {};
  function frameFor(kind) {
    if (frames[kind]) return frames[kind];
    var g = GROUPS.filter(function (x) { return x.kind === kind; })[0];
    var f = doc.createElement('iframe'); f.title = g.title + ' preview'; f.setAttribute('data-kind', kind);
    stage.appendChild(f); frames[kind] = { el: f, g: g, loaded: false, want: '' };
    f.addEventListener('load', function () { frames[kind].loaded = true; go(frames[kind]); });
    f.src = g.src;
    return frames[kind];
  }
  function go(fr) {
    if (!fr.loaded) return;
    try { var w = fr.el.contentWindow; if ((w.location.hash || '').slice(1) !== fr.want) w.location.hash = fr.want; if (!fr.want) w.scrollTo(0, 0); } catch (e) {}
  }
  function show(id) {
    var parts = String(id || '').split(':'), kind = parts[0], r = parts.slice(1).join(':');
    if (!GROUPS.some(function (g) { return g.kind === kind && g.pages.some(function (p) { return p.r === r; }); })) { kind = GROUPS[0].kind; r = ''; id = kind + ':'; }
    var fr = frameFor(kind);
    fr.want = r; go(fr);
    Object.keys(frames).forEach(function (k) { frames[k].el.classList.toggle('on', k === kind); });
    [].forEach.call(side.querySelectorAll('.wst-p'), function (b) { b.setAttribute('aria-current', b.getAttribute('data-id') === id ? 'true' : 'false'); });
    fillSel(kind); sel.value = id; lastPage[kind] = id;
    try { sessionStorage.setItem(KEY, id); } catch (e) {}
  }
  side.addEventListener('click', function (e) { var b = e.target.closest('.wst-p'); if (b) show(b.getAttribute('data-id')); });
  sel.addEventListener('change', function () { show(sel.value); });
  box.querySelector('.wst-seg').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-dev]'); if (!b) return;
    [].forEach.call(this.querySelectorAll('button'), function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
    stage.classList.toggle('mob', b.getAttribute('data-dev') === 'm');
  });
  box.querySelector('[data-view]').addEventListener('click', function () { if (HOST) { window.open('/', '_blank', 'noopener'); return; } root.classList.remove('wst-on'); root.classList.add('wst-view'); window.scrollTo(0, 0); });
  back.addEventListener('click', function () { root.classList.remove('wst-view'); root.classList.add('wst-on'); });

  /* ---------- publishing ---------- */
  function ownContent() {
    try { var el = doc.getElementById('wow-content'); return JSON.parse(el.textContent) || {}; } catch (e) { return {}; }
  }
  function workOf(kind) {
    var fr = frames[kind]; if (!fr) return null;
    try { var w = fr.el.contentWindow; return w && typeof w.wowStudioWork === 'function' ? w.wowStudioWork() : null; } catch (e) { return null; }
  }
  var nsP = {};
  function ns(name) { if (!nsP[name]) nsP[name] = window.claude && window.claude.use ? window.claude.use(name) : Promise.resolve(null); return nsP[name]; }
  function swap(obj, map) {
    var s = JSON.stringify(obj);
    Object.keys(map).forEach(function (p) { s = s.split(JSON.stringify(p)).join(JSON.stringify(map[p])); });
    return JSON.parse(s);
  }
  function uploadAll(files) {
    var paths = Object.keys(files); if (!paths.length) return Promise.resolve({});
    if (HOST && HOST.uploadAll) return HOST.uploadAll(files);
    return ns('assets').then(function (a) {
      if (!a) throw new Error('Photo uploads are not available here — remove the new photo or try again later.');
      var map = {};
      return paths.reduce(function (p, path) {
        return p.then(function () { return a.upload(files[path]).then(function (res) { map[path] = res.url; }); });
      }, Promise.resolve()).then(function () { return map; });
    });
  }
  function publish() {
    var cur = ownContent();
    var mw = workOf('main'), uw = MAIN ? workOf('uni') : null;
    var mainP = mw ? mw.payload : cur;
    var uniP = MAIN ? (uw ? uw.payload : (cur.uni || null)) : null;
    var files = {};
    /* on the live site a WOW UNI photo is a real file beside the WOW UNI page */
    [mw, uw].forEach(function (w) { if (w && w.pending) Object.keys(w.pending).forEach(function (k) { files[(HOST && w === uw ? 'wowuni/' : '') + k] = w.pending[k]; }); });
    return uploadAll(files).then(function (map) {
      var full = swap(mainP, map); delete full.uni;
      if (uniP) full.uni = swap(uniP, map);
      full.updated = new Date().toISOString();
      return Promise.all([HOST ? Promise.resolve(HOST) : ns('artifact'), fetch('template.html', { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('template'); return r.text(); })])
        .then(function (r) {
          var art = r[0], tpl = r[1], MARK = '__WOW_' + 'CONTENT__';
          if (!art) throw new Error('Publishing is not available in this view.');
          if (tpl.indexOf(MARK) < 0) throw new Error('The page template could not be loaded. Reload and try again.');
          var json = JSON.stringify(full).replace(/</g, '\\u003c');
          var page = tpl.replace(MARK, function () { return json; });
          return HOST ? HOST.publishHtml(page, full) : art.publish(page);
        });
    }).catch(function (e) {
      var c = e && e.code;
      if (c === 'conflict') throw new Error('A newer version was just published — the Studio is reloading.');
      if (c === 'not_writer' || c === 'not_granted') throw new Error('You can view this site but not publish changes to it.');
      if (c === 'rate_limited') throw new Error('Publishing too often — wait a minute and try again.');
      if (e && e.message === 'template') throw new Error('The page template could not be loaded. Reload and try again.');
      throw e;
    });
  }

  window.wowStudio = { host: 'claude', publish: function () { return publish(); }, show: function (id) { show(id); } };
  root.classList.add('wst-on');
  var start = ''; try { start = sessionStorage.getItem(KEY) || ''; } catch (e) {}
  show(start || GROUPS[0].kind + ':');
})();

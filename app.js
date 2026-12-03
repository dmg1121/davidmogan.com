// Shared header/footer, grids, project page, and edit mode on every page (local only).
const EMAIL = 'contact@davidmogan.com';
const IG = 'https://www.instagram.com/davidmogan_/';
const page = document.body.dataset.page;
const LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname);
const RENT_LIVE = true; // set true when dmg.rent is online, so the footer link never points to an empty page

const NAV = [['index.html', 'Selected work', 'selected'], ['commercials.html', 'Commercials', 'commercial'],
  ['music-videos.html', 'Music Video', 'music-video'], ['info.html', 'Info', 'info']];
document.body.insertAdjacentHTML('afterbegin', `<header>
  <a class="logo" href="index.html"><span class="nm">David Mogan</span></a>
  <nav>${NAV.map(([h, t, k]) => `<a href="${h}"${k === page ? ' aria-current="page"' : ''}>${t}</a>`).join('')}
  <a class="ig" href="${IG}" target="_blank" rel="noopener" aria-label="Instagram"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3"><rect x="1.5" y="1.5" width="13" height="13" rx="4"/><circle cx="8" cy="8" r="3"/><circle cx="11.8" cy="4.2" r=".6" fill="currentColor" stroke="none"/></svg></a></nav>
</header>`);
document.body.insertAdjacentHTML('beforeend', `<footer>${page === 'info' ? '' : `<a href="mailto:${EMAIL}">${EMAIL}</a>`}<p>© ${new Date().getFullYear()} David Mogan · DMG FILM${LOCAL ? '' : ' · <button class="cklink" type="button">Cookies</button>'}</p>${RENT_LIVE ? '<p class="rent">Equipment rental: <a href="https://dmg.rent">dmg.rent</a></p>' : ''}</footer>`);

// Microsoft Clarity (visits, heatmaps), live site only, loaded only after the visitor accepts (EU consent rules)
const CLARITY = 'zmrhz74jln';
const choice = v => { try { return v === undefined ? localStorage.getItem('cookies') : localStorage.setItem('cookies', v); } catch { return null; } };
function startClarity() {
  window.clarity = window.clarity || function () { (window.clarity.q = window.clarity.q || []).push(arguments); };
  clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'granted' });
  const s = document.createElement('script');
  s.async = true; s.src = 'https://www.clarity.ms/tag/' + CLARITY;
  document.head.append(s);
}
function cookieBar() {
  document.querySelector('.ck')?.remove();
  document.body.insertAdjacentHTML('beforeend', `<div class="ck" role="region" aria-label="Cookies"><p>This site uses cookies to see how visitors use it (Microsoft Clarity).</p><button data-v="no">Decline</button><button data-v="yes" class="pri">Accept</button></div>`);
  document.querySelector('.ck').onclick = e => {
    const v = e.target.dataset.v;
    if (!v) return;
    const was = choice();
    choice(v);
    document.querySelector('.ck').remove();
    if (v === 'yes' && was !== 'yes') startClarity();
    if (v === 'no' && was === 'yes') { clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'denied' }); location.reload(); } // Clarity clears its cookies on denied
  };
}
if (!LOCAL) {
  if (choice() === 'yes') startClarity(); else if (choice() !== 'no') cookieBar();
  document.querySelector('.cklink').onclick = cookieBar;
}

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ytId = u => (String(u || '').match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/) || [])[1];
const vimeoId = u => (String(u || '').match(/vimeo\.com\/(?:video\/)?(\d+)/) || [])[1];
console.assert(ytId('https://youtu.be/gcSW0Gldh3I') === 'gcSW0Gldh3I' && ytId('https://www.youtube.com/watch?v=gcSW0Gldh3I&t=3') === 'gcSW0Gldh3I' && vimeoId('https://vimeo.com/12345') === '12345');
const thumb = p => p.thumb || (ytId(p.youtube) ? `https://i.ytimg.com/vi/${ytId(p.youtube)}/maxresdefault.jpg` : '');
const getJSON = f => fetch(`data/${f}.json`, { cache: 'no-store' }).then(r => r.json());
const main = document.querySelector('main');
const fail = () => { main.innerHTML = '<p class="empty">Could not load this page. Refresh to try again.</p>'; };

// ---- grids ----
// live: the crawlable page publish.py builds in p/; local: the JS page, so projects added in edit mode open before publishing
const projectURL = id => LOCAL ? `project.html?id=${encodeURIComponent(id)}` : `p/${encodeURIComponent(id)}.html`;
const tileHTML = p => `<a class="tile" href="${projectURL(p.id)}" data-id="${esc(p.id)}">
  <img src="${esc(thumb(p))}" alt="" loading="lazy" onerror="if(!this.dataset.f&&this.src.includes('maxres')){this.dataset.f=1;this.src=this.src.replace('maxresdefault','hqdefault')}">
  <span class="tt">${esc(p.title)}</span></a>`;

const YT_START = 20, YT_UI_SECONDS = 3;
// reveal a YouTube preview only once it has played long enough for the player UI to fade out
addEventListener('message', e => {
  if (!/^https:\/\/www\.youtube(-nocookie)?\.com$/.test(e.origin)) return;
  let t; try { t = JSON.parse(e.data)?.info?.currentTime; } catch { return; }
  if (!(t >= YT_START + YT_UI_SECONDS)) return;
  [...document.querySelectorAll('.tile iframe')].find(f => f.contentWindow === e.source)?.classList.add('live');
});

// hover preview: the short local clip (p.preview), else the spot file from its start point, else YouTube as a last resort
const clipSrc = p => p?.preview || (p?.file ? `${p.file}#t=${p.start || 0}` : '');
function ensureVideo(tile, p) { // created before the hover, so the first frames are already loaded and play starts at once
  let v = tile.querySelector('video');
  if (!v && clipSrc(p)) { v = document.createElement('video'); Object.assign(v, { src: clipSrc(p), muted: true, loop: true, playsInline: true, preload: 'auto' }); tile.append(v); }
  return v;
}

const FADE = 1500; // ms of the ease out, same as the .tile video transition in style.css
function hoverPlay(tile, p, yes) {
  if (!p) return;
  if (yes) {
    tile._leave = 0; // cancels a fade-out still running
    const v = ensureVideo(tile, p);
    if (v) { v.playbackRate = 1; v.play().catch(() => {}); }
    else if (ytId(p.youtube) && !tile.querySelector('iframe')) { // no local clip: muted YouTube embed, removed on leave
      const id = ytId(p.youtube), f = document.createElement('iframe');
      f.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&mute=1&controls=0&loop=1&playlist=${id}&playsinline=1&start=${YT_START}&rel=0&enablejsapi=1&origin=${location.origin}`;
      f.allow = 'autoplay'; f.tabIndex = -1; tile.append(f);
      f.onload = () => f.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 1 }), '*'); // ask the player to report its time
    }
    requestAnimationFrame(() => tile.classList.add('on'));
  } else {
    tile.classList.remove('on');
    tile.querySelector('iframe')?.remove();
    const v = tile.querySelector('video');
    if (!v) return;
    // ease out: the clip slows down while it fades, then pauses
    const t0 = tile._leave = performance.now();
    const slow = now => {
      if (tile._leave !== t0) return; // hovered again
      const k = (now - t0) / FADE;
      if (k >= 1) { v.pause(); v.playbackRate = 1; return; }
      v.playbackRate = Math.max(.25, 1 - k * k);
      requestAnimationFrame(slow);
    };
    requestAnimationFrame(slow);
  }
}

function bindHover(grid, byId) {
  const tiles = grid.querySelectorAll('.tile');
  // load clips of tiles on or near the screen ahead of time
  const near = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && ensureVideo(e.target, byId(e.target.dataset.id))), { rootMargin: '400px 0px' });
  tiles.forEach(t => near.observe(t));
  if (matchMedia('(hover: none)').matches) { // touch: local clips play while the tile is in view
    const io = new IntersectionObserver(es => es.forEach(e => clipSrc(byId(e.target.dataset.id)) && hoverPlay(e.target, byId(e.target.dataset.id), e.isIntersecting)), { threshold: .6 });
    tiles.forEach(t => io.observe(t));
  } else {
    // idle: after IDLE ms with no tile hovered, random tiles on screen play one after another until the mouse is on one
    const shown = new Set();
    const vis = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? shown.add(e.target) : shown.delete(e.target)), { threshold: .6 });
    tiles.forEach(t => vis.observe(t));
    let auto = null;
    const played = new Set();
    const stopAuto = () => {
      clearTimeout(idleTimer);
      if (auto) hoverPlay(auto, byId(auto.dataset.id), false);
      auto = null;
    };
    const next = () => {
      const prev = auto;
      stopAuto();
      // rounds: a tile plays again only after every tile on screen has had its turn
      let pool = [...shown].filter(t => !played.has(t) && clipSrc(byId(t.dataset.id)));
      if (!pool.length) { played.clear(); pool = [...shown].filter(t => t !== prev && clipSrc(byId(t.dataset.id))); }
      if (pool.length && !document.hidden && !document.body.classList.contains('editing') && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        auto = pool[Math.floor(Math.random() * pool.length)];
        played.add(auto);
        hoverPlay(auto, byId(auto.dataset.id), true);
      }
      idleTimer = setTimeout(next, AUTO_EACH);
    };
    clearTimeout(idleTimer); // the grid was redrawn: drop the old loop
    idleTimer = setTimeout(next, IDLE);
    tiles.forEach(t => {
      t.onmouseenter = t.onfocus = () => { stopAuto(); if (!document.body.classList.contains('editing')) hoverPlay(t, byId(t.dataset.id), true); };
      t.onmouseleave = t.onblur = () => { hoverPlay(t, byId(t.dataset.id), false); clearTimeout(idleTimer); idleTimer = setTimeout(next, IDLE); };
    });
  }
}
const IDLE = 5000, AUTO_EACH = 5000; // ms before the random play starts; how long each random clip plays
let idleTimer;

// ---- project page ----
function renderProject({ projects }) {
  const p = projects.find(x => x.id === (new URLSearchParams(location.search).get('id') || decodeURIComponent(location.pathname.match(/\/p\/([^/]+?)(?:\.html)?$/)?.[1] || '')));
  if (!p) { main.innerHTML = '<p class="empty">Project not found. <a href="index.html">Back to Selected work</a></p>'; return; }
  document.title = `${p.title} | David Mogan`;
  const yt = ytId(p.youtube), vm = vimeoId(p.vimeo);
  const player = p.file ? `<video class="film" src="${esc(p.file)}" poster="${esc(thumb(p))}" controls playsinline></video>`
    : yt ? `<iframe class="film" src="https://www.youtube-nocookie.com/embed/${yt}?rel=0" title="${esc(p.title)}" allow="fullscreen" allowfullscreen></iframe>`
    : vm ? `<iframe class="film" src="https://player.vimeo.com/video/${vm}" title="${esc(p.title)}" allow="fullscreen" allowfullscreen></iframe>` : '';
  const links = [p.youtube && `<a href="${esc(p.youtube)}" target="_blank" rel="noopener">YouTube</a>`, p.vimeo && `<a href="${esc(p.vimeo)}" target="_blank" rel="noopener">Vimeo</a>`].filter(Boolean);
  main.innerHTML = `${player}<div class="cred"><h1>${esc(p.title)}</h1>${p.cat === 'music-video' ? 'Music video' : 'Commercial'}${p.year ? ', ' + esc(p.year) : ''}
    <p class="links">${links.length ? 'Watch on ' + links.join(' · ') : 'Distribution link coming soon'}</p>${creditsHTML(p.credits)}</div>`;
}

// ---- edit mode ----
// saves a whole data file; returns the HTTP status (0 = server not reachable)
async function post(name, data) {
  const r = await fetch(`/api/${name}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }).catch(() => null);
  if (r?.ok) data.rev = (data.rev || 0) + 1; // the server counts saves; keep in step so the next save is accepted
  return r?.status ?? 0;
}

// in-page yes/no box: native confirm()/alert() are suppressed by some browsers and by the app's preview pane
function ask(text, yes = 'OK', no = 'Cancel') {
  return new Promise(resolve => {
    const d = document.createElement('dialog');
    d.innerHTML = `<form method="dialog" class="addf"><p>${esc(text)}</p><div class="row2">${no ? `<button value="">${no}</button>` : ''}<button value="y" class="pri">${yes}</button></div></form>`;
    document.body.append(d); d.showModal();
    d.addEventListener('close', () => { d.remove(); resolve(d.returnValue === 'y'); });
  });
}

// toolbar shared by every page: Edit/Done, optional Add, Save, status line
function toolbar({ onToggle, onSave, onAdd, addLabel = 'Add project' }) {
  if (!LOCAL) return null;
  const bar = document.createElement('div');
  bar.className = 'editbar';
  bar.innerHTML = `<button data-a="toggle">Edit</button><span class="tools">${onAdd ? `<button data-a="add">${addLabel}</button>` : ''}<button data-a="save">Save</button><span class="msg" role="status"></span></span>`;
  document.body.append(bar);
  const msg = bar.querySelector('.msg');
  const ui = { dirty: false, set: t => { msg.textContent = t; }, change: () => { ui.dirty = true; msg.textContent = 'Unsaved changes'; } };
  bar.addEventListener('click', async e => {
    const a = e.target.closest('button')?.dataset.a;
    if (a === 'toggle') { const on = document.body.classList.toggle('editing'); e.target.textContent = on ? 'Done' : 'Edit'; onToggle(on); }
    if (a === 'add') onAdd();
    if (a === 'save') {
      ui.set('Saving…');
      const st = await onSave(); ui.dirty = !(st >= 200 && st < 300);
      ui.set(!ui.dirty ? 'Saved' : st === 409 ? 'Not saved: another tab saved first. Reload this page and redo the change.' : 'Not saved: the local server did not accept it');
    }
  });
  addEventListener('beforeunload', e => { if (ui.dirty) e.preventDefault(); });
  return ui;
}

// drag to reorder any grid of [data-id] or [data-src] children
function sortable(grid, ui) {
  let dragged = null;
  grid.addEventListener('dragstart', e => { dragged = e.target.closest('[draggable=true]'); dragged?.classList.add('dragging'); });
  grid.addEventListener('dragend', () => { dragged?.classList.remove('dragging'); dragged = null; });
  grid.addEventListener('dragover', e => {
    const over = e.target.closest('[draggable=true]'); if (!dragged || !over || over === dragged) return;
    e.preventDefault();
    const r = over.getBoundingClientRect();
    e.clientX < r.left + r.width / 2 ? over.before(dragged) : over.after(dragged);
    ui.change();
  });
}

const uploadImage = f => fetch(`/api/upload?name=${encodeURIComponent(f.name)}`, { method: 'POST', body: f })
  .then(r => r.ok ? r.json() : null).then(j => j?.path ?? null).catch(() => null);

// "Name @handle" links the name to that Instagram profile; names are comma-separated (same rule in seo.py)
const people = s => s.split(/(,\s*)/).map(x => { const m = x.match(/^(.*?)\s*@([A-Za-z0-9._]+)$/);
  return m ? `<a href="https://www.instagram.com/${m[2]}/" target="_blank" rel="noopener">${esc(m[1] || '@' + m[2])}</a>` : esc(x); }).join('');
console.assert(people('Ana Pop @ana.pop, Ion') === '<a href="https://www.instagram.com/ana.pop/" target="_blank" rel="noopener">Ana Pop</a>, Ion', 'people');
// credits: one "Role: Name" per line; a line without ":" shows as a plain line
const creditsHTML = c => c?.trim() ? `<dl class="credits">${c.trim().split('\n').filter(l => l.trim()).map(l => {
  const [role, ...name] = l.split(':');
  return name.length ? `<dt>${esc(role.trim())}</dt><dd>${people(name.join(':').trim())}</dd>` : `<dd class="full">${esc(l.trim())}</dd>`;
}).join('')}</dl>` : '';
console.assert(creditsHTML('Director: David Mogan\nDOP: A: B') === '<dl class="credits"><dt>Director</dt><dd>David Mogan</dd><dt>DOP</dt><dd>A: B</dd></dl>' && creditsHTML(' ') === '', 'creditsHTML');
function projectDialog(p, { title, existing }) {
  return new Promise(resolve => {
    const d = document.createElement('dialog');
    d.innerHTML = `<form method="dialog" class="addf"><h2>${title}</h2>
      ${existing?.length ? `<label>Existing project<select name="existing"><option value="">None, add a new one below</option>${existing.map(x => `<option value="${esc(x.id)}">${esc(x.title)}</option>`).join('')}</select></label><p class="or">New project</p>` : ''}
      <label>Title<input name="title" value="${esc(p.title)}" placeholder="“Song” Artist"></label>
      <label>Category<select name="cat"><option value="commercial"${p.cat === 'commercial' ? ' selected' : ''}>Commercial</option><option value="music-video"${p.cat === 'music-video' ? ' selected' : ''}>Music video</option></select></label>
      <label>Year<input name="year" value="${esc(p.year)}" inputmode="numeric" placeholder="2025"></label>
      <label>YouTube link<input name="youtube" type="url" value="${esc(p.youtube)}" placeholder="https://www.youtube.com/watch?v=…"></label>
      <label>Vimeo link<input name="vimeo" type="url" value="${esc(p.vimeo)}" placeholder="https://vimeo.com/…"></label>
      <label>Credits<textarea name="credits" rows="6" placeholder="Director: David Mogan&#10;DOP: …">${esc(p.credits)}</textarea><span>One per line, Role: Name @instagram</span></label>
      <label>Thumbnail${thumb(p) ? ` <img class="thp" src="${esc(thumb(p))}" alt="Current thumbnail">` : ''}<input name="thumbfile" type="file" accept="image/jpeg,image/png,image/webp"><span>Leave empty to keep the current one</span></label>
      <p class="err" role="alert"></p>
      <div class="row2"><button value="cancel" formnovalidate>Cancel</button><button value="ok" class="pri">Save</button></div></form>`;
    document.body.append(d); d.showModal();
    let out = null;
    d.querySelector('form').addEventListener('submit', e => {
      if (e.submitter?.value !== 'ok') return;
      const f = Object.fromEntries(new FormData(e.target));
      if (f.existing) { out = { existing: f.existing }; return; }
      if (!f.title.trim() || !(ytId(f.youtube) || vimeoId(f.vimeo) || p.file)) { e.preventDefault(); d.querySelector('.err').textContent = 'Add a title and a YouTube or Vimeo link.'; return; }
      out = { title: f.title.trim(), cat: f.cat, year: f.year.trim() || undefined, youtube: f.youtube.trim() || undefined, vimeo: f.vimeo.trim() || undefined, credits: f.credits?.trim() || undefined };
      if (f.thumbfile?.size) out.thumbFile = f.thumbfile;
    });
    d.addEventListener('close', async () => {
      d.remove();
      if (out?.thumbFile) { // upload the new thumbnail; on failure keep the old one
        const path = await uploadImage(out.thumbFile);
        if (path) out.thumb = path; else await ask(`Thumbnail not uploaded: ${out.thumbFile.name} (jpg, png or webp under 30MB). The old one stays.`, 'OK', null);
        delete out.thumbFile;
      }
      resolve(out);
    });
  });
}

async function vimeoThumb(p) {
  if (p.thumb || ytId(p.youtube) || !vimeoId(p.vimeo)) return;
  const o = await fetch(`https://vimeo.com/api/oembed.json?url=${encodeURIComponent(p.vimeo)}&width=1280`).then(r => r.json()).catch(() => null);
  if (o?.thumbnail_url) p.thumb = o.thumbnail_url;
}

// put one category's projects back into that category's places in the full list, in the order shown on screen
function mergeOrder(projects, cat, ids) {
  const queue = ids.map(id => projects.find(p => p.id === id));
  if (queue.length !== projects.filter(p => p.cat === cat).length || queue.includes(undefined)) return projects; // screen and data disagree: change nothing
  return projects.map(p => p.cat === cat ? queue.shift() : p);
}
console.assert(mergeOrder([{ id: 'a', cat: 'x' }, { id: 'b', cat: 'y' }, { id: 'c', cat: 'x' }], 'x', ['c', 'a']).map(p => p.id).join() === 'c,b,a'
  && mergeOrder([{ id: 'a', cat: 'x' }], 'x', []).length === 1, 'mergeOrder');

// Selected work, Commercials, Music Video
function gridPage(data) {
  const { projects } = data;
  const byId = id => projects.find(p => p.id === id);
  const isSel = page === 'selected';
  const list = () => isSel ? data.selected.map(byId).filter(Boolean) : projects.filter(p => p.cat === page);
  const grid = document.getElementById('grid');
  const draw = () => {
    const l = list();
    grid.innerHTML = l.length ? l.map(tileHTML).join('') : '<p class="empty">Projects coming soon.</p>';
    bindHover(grid, byId);
    if (document.body.classList.contains('editing')) decorate(true);
  };
  const decorate = on => grid.querySelectorAll('.tile').forEach(t => {
    t.draggable = on;
    t.querySelector('.ctl')?.remove();
    if (!on) return;
    const star = data.selected.includes(t.dataset.id);
    t.insertAdjacentHTML('beforeend', `<span class="ctl">
      ${isSel ? '' : `<button data-c="star" class="${star ? 'is' : ''}" aria-pressed="${star}" title="Show in Selected work">★</button>`}
      <button data-c="edit" title="Edit title, category, links">✎</button>
      <button data-c="del" title="${isSel ? 'Remove from Selected work' : 'Delete project'}">×</button></span>`);
  });
  draw();
  // copy the on-screen order (drag & drop) into the data, before saving or redrawing
  const syncOrder = () => {
    const ids = [...grid.querySelectorAll('.tile')].map(t => t.dataset.id);
    if (isSel) data.selected = ids; else projects.splice(0, projects.length, ...mergeOrder(projects, page, ids));
  };
  const ui = toolbar({
    onToggle: decorate,
    onSave: () => { syncOrder(); return post('projects', data); },
    onAdd: async () => {
      syncOrder();
      const others = isSel ? projects.filter(p => !data.selected.includes(p.id)) : null;
      const r = await projectDialog({ cat: isSel ? 'commercial' : page }, { title: isSel ? 'Add to Selected work' : 'New project', existing: others });
      if (!r) return;
      let p = r.existing && byId(r.existing);
      if (!p) {
        p = { id: r.title.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + Date.now().toString(36), ...r };
        await vimeoThumb(p);
        projects.unshift(p);
      }
      if (isSel) data.selected.unshift(p.id);
      draw(); ui.change();
    },
  });
  if (!ui) return;
  sortable(grid, ui);
  grid.addEventListener('click', async e => {
    if (!document.body.classList.contains('editing')) return;
    e.preventDefault();
    const b = e.target.closest('.ctl button'); if (!b) return;
    const t = b.closest('.tile'), id = t.dataset.id, p = byId(id);
    if (b.dataset.c === 'star') {
      const on = !data.selected.includes(id);
      data.selected = on ? [...data.selected, id] : data.selected.filter(x => x !== id);
      b.classList.toggle('is', on); b.setAttribute('aria-pressed', on); ui.change();
    }
    if (b.dataset.c === 'del') {
      if (isSel) { data.selected = data.selected.filter(x => x !== id); t.remove(); ui.change(); }
      else { // no confirmation: nothing is final until Save, and reloading the page undoes it
        projects.splice(projects.indexOf(p), 1); data.selected = data.selected.filter(x => x !== id); t.remove(); ui.change();
      }
    }
    if (b.dataset.c === 'edit') {
      const r = await projectDialog(p, { title: 'Edit project' });
      if (!r) return;
      Object.assign(p, r); await vimeoThumb(p);
      if (!isSel && p.cat !== page) t.remove(); else { t.querySelector('.tt').textContent = p.title; t.querySelector('img').src = thumb(p); }
      ui.change();
    }
  });
}

// Stills: reorder and remove
function stillsPage(data) {
  const grid = document.getElementById('grid');
  const draw = on => {
    grid.innerHTML = data.stills.map(s => `<figure class="still" data-src="${esc(s)}"${on ? ' draggable="true"' : ''}><img src="${esc(s)}" alt="" loading="lazy">${on ? '<span class="ctl"><button data-c="del" title="Remove still">×</button></span>' : ''}</figure>`).join('') || '<p class="empty">No stills yet.</p>';
  };
  draw(false);
  const order = () => { data.stills = [...grid.querySelectorAll('.still')].map(f => f.dataset.src); };
  const ui = toolbar({
    onToggle: draw,
    onSave: () => { order(); return post('stills', data); },
    addLabel: 'Add photo',
    onAdd: () => { // pick images, upload each to img/s/, put them first in the grid
      const inp = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/jpeg,image/png,image/webp', multiple: true });
      inp.onchange = async () => {
        order();
        for (const [i, f] of [...inp.files].entries()) {
          ui.set(`Uploading ${i + 1}/${inp.files.length}…`);
          const path = await uploadImage(f);
          if (!path) { ui.set(`Not uploaded: ${f.name} (jpg, png or webp under 30MB)`); continue; }
          data.stills.unshift(path);
        }
        draw(true); ui.change();
      };
      inp.click();
    },
  });
  if (!ui) return;
  sortable(grid, ui);
  grid.addEventListener('click', e => { const b = e.target.closest('[data-c=del]'); if (b) { b.closest('.still').remove(); ui.change(); } });
}

// Info: edit the text in place
function infoPage(data) {
  const box = document.getElementById('info');
  box.innerHTML = data.html;
  const ui = toolbar({
    onToggle: on => { box.contentEditable = on; if (on) box.focus(); },
    onSave: () => { data.html = box.innerHTML; return post('info', data); },
  });
  if (ui) box.addEventListener('input', ui.change);
}

const routes = {
  selected: ['projects', gridPage], commercial: ['projects', gridPage], 'music-video': ['projects', gridPage],
  project: ['projects', renderProject], stills: ['stills', stillsPage], info: ['info', infoPage],
};
if (routes[page]) getJSON(routes[page][0]).then(routes[page][1]).catch(fail);
